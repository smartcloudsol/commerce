<?php
/** Opt-in editorial control for a separate, public Gutenberg article preview.
 *
 * @package smartcloud-commerce
 */

namespace SmartCloud\WPSuite\Commerce;

if (!defined('ABSPATH')) {
    exit;
}

final class ArticlePreview {
    private const OPTION = 'smartcloud_commerce_article_preview';
    private const META = '_smartcloud_commerce_article_preview';
    private const ACTION = 'smartcloud_commerce_article_preview';
    private const DEFAULTS = ['mode' => 'paragraphs', 'count' => 1, 'fade' => true];
    private const MODES = ['excerpt', 'paragraphs', 'topics', 'combined'];
    private static array $approving = [];

    public static function register(): void {
        add_action('init', [self::class, 'init'], 21);
    }

    public static function init(): void {
        if (!self::pages()) return;
        add_action('add_meta_boxes', [self::class, 'boxes'], 10, 2);
        add_action('wp_ajax_' . self::ACTION, [self::class, 'review']);
        add_action('admin_enqueue_scripts', [self::class, 'scripts']);
        add_action('post_updated', [self::class, 'sourceChanged'], 10, 3);
        add_action('smartcloud_commerce_article_preview_invalidate', [self::class, 'invalidate']);
        add_filter('wp_insert_post_data', [self::class, 'protect'], 99, 2);
        foreach (['page', 'post'] as $type) add_filter('rest_pre_insert_' . $type, [self::class, 'restGuard'], 99, 2);
    }

    private static function pages(): array {
        $site = get_option(self::OPTION, []);
        return ($site['enabled'] ?? false) === true && is_array($site['pages'] ?? null) ? $site['pages'] : [];
    }

    private static function defaults(): array {
        $defaults = get_option(self::OPTION, [])['defaults'] ?? [];
        return is_array($defaults) ? array_intersect_key($defaults, self::DEFAULTS) + self::DEFAULTS : self::DEFAULTS;
    }

    private static function available($post): bool {
        return $post instanceof \WP_Post && $post->post_status === 'publish' && $post->post_password === ''
            && in_array($post->post_type, ['page', 'post'], true)
            && in_array(self::pages()[$post->ID] ?? null, ['plus', 'archive'], true);
    }

    private static function editor($post): bool {
        return self::available($post) && current_user_can('edit_post', $post->ID)
            && current_user_can(get_post_type_object($post->post_type)->cap->publish_posts);
    }

    private static function label(string $hu, string $en): string {
        return str_starts_with(determine_locale(), 'hu') ? $hu : $en;
    }

    /** Walk only ordinary groups. Never render, resolve references or follow a private page. */
    private static function locate(array $blocks, string $tier, array &$found): void {
        foreach ($blocks as $index => $block) {
            $name = $block['blockName'];
            $class = $block['attrs']['className'] ?? '';
            if (!is_string($class)) throw new \InvalidArgumentException('group');
            if ($name === 'core/paragraph' && $class === 'lead') {
                $found['lead'][] = self::plainBlock($block, 'lead');
            }
            if ($name !== 'core/group') continue;
            if ($class === 'article-body') {
                $next = $blocks[$index + 1] ?? [];
                if (($next['blockName'] ?? '') !== 'core/group' || ($next['attrs']['className'] ?? '') !== 'offer ' . $tier) {
                    throw new \InvalidArgumentException('offer');
                }
                $found['body'][] = $block;
            } elseif (!str_starts_with($class, 'offer ')) {
                self::locate($block['innerBlocks'], $tier, $found);
            }
        }
    }

    private static function line(string $s, int $max = 1200): string {
        $s = trim($s);
        if ($s === '' || !preg_match('/\A[^<>\[\]\p{Cc}]{1,' . $max . '}\z/u', $s) ||
            html_entity_decode($s, ENT_QUOTES | ENT_HTML5, 'UTF-8') !== $s ||
            preg_match('~(?:https?://|www\.)~i', $s)) {
            throw new \InvalidArgumentException('text');
        }
        return $s;
    }

    private static function plainBlock(array $block, string $class): string {
        $attrs = $class === '' ? [] : ['className' => $class];
        $tag = $class === '' ? '<p>' : '<p class="' . $class . '">';
        $html = trim($block['innerHTML']);
        if ($block['blockName'] !== 'core/paragraph' || $block['attrs'] !== $attrs || $block['innerBlocks'] ||
            !str_starts_with($html, $tag) || !str_ends_with($html, '</p>')) {
            throw new \InvalidArgumentException('paragraph');
        }
        return self::line(html_entity_decode(substr($html, strlen($tag), -4), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    /** Read previously published, plain-text material only. Unsupported body blocks are never suggestions. */
    private static function document(string $content, string $tier): array {
        $found = ['body' => [], 'lead' => []];
        self::locate(parse_blocks($content), $tier, $found);
        if (count($found['body']) !== 1 || count($found['lead']) !== 1) throw new \InvalidArgumentException('layout');
        $body = $found['body'][0];
        $original = serialize_block($body);
        if (substr_count($content, $original) !== 1) throw new \InvalidArgumentException('serialization');
        $paragraphs = $topics = [];
        $fade = false;
        foreach ($body['innerBlocks'] as $b) {
            $class = $b['attrs']['className'] ?? '';
            if ($b['blockName'] === 'core/group' && $class === 'topics') {
                foreach ($b['innerBlocks'] as $child) {
                    if ($child['blockName'] !== 'core/paragraph') continue;
                    $topics[] = self::plainBlock($child, '');
                }
            } elseif (count($paragraphs) < 2 && in_array($class, ['', 'soft-end'], true) && $b['blockName'] === 'core/paragraph') {
                $paragraphs[] = self::plainBlock($b, $class);
                $fade = $class === 'soft-end';
            }
        }
        return ['original' => $original, 'lead' => $found['lead'][0], 'paragraphs' => $paragraphs,
            'topics' => array_slice($topics, 0, 4), 'fade' => $fade];
    }

    private static function body(array $paragraphs, array $topics, bool $fade, bool $hu): string {
        $paragraph = static function (string $s, bool $f): string {
            return get_comment_delimited_block_content('core/paragraph', $f ? ['className' => 'soft-end'] : [],
                "\n" . ($f ? '<p class="soft-end">' : '<p>') . esc_html($s) . "</p>\n");
        };
        $group = static fn(string $class, string $children): string => get_comment_delimited_block_content('core/group',
            ['className' => $class], "\n" . '<div class="wp-block-group ' . $class . '">' . trim($children) . "</div>\n");
        $content = '';
        foreach ($paragraphs as $i => $p) $content .= $paragraph($p, $fade && $i === count($paragraphs) - 1) . "\n";
        if ($topics) {
            $title = $hu ? 'Erről szól még a cikk' : 'What else is in this story';
            $list = get_comment_delimited_block_content('core/heading', [], "\n" . '<h2 class="wp-block-heading">' . $title . "</h2>\n");
            foreach ($topics as $topic) $list .= "\n" . $paragraph($topic, false);
            $content .= $group('topics', $list);
        }
        return $group('article-body', $content);
    }

    /** The caller supplies only reviewed text. A count is a ceiling, never a request to fetch more. */
    public static function compose(string $content, string $tier, array $settings, bool $hu): array {
        $doc = self::document($content, $tier);
        $mode = $settings['mode'] ?? null;
        $count = $settings['count'] ?? null;
        if (!in_array($tier, ['plus', 'archive'], true) || !in_array($mode, self::MODES, true)
            || !in_array($count, [0, 1, 2], true) || !is_bool($settings['fade'] ?? null)) {
            throw new \InvalidArgumentException('settings');
        }
        $read = static function ($lines, int $max, int $length): array {
            if (!is_array($lines) || !array_is_list($lines) || count($lines) > $max) throw new \InvalidArgumentException('count');
            $out = [];
            foreach ($lines as $line) {
                if (!is_string($line)) throw new \InvalidArgumentException('line');
                $out[] = self::line($line, $length);
            }
            if (count(array_unique($out)) !== count($out)) throw new \InvalidArgumentException('duplicate');
            return $out;
        };
        $paragraphs = $topics = [];
        if (in_array($mode, ['paragraphs', 'combined'], true)) {
            $paragraphs = array_slice($read($settings['paragraphs'] ?? [], 2, 1200), 0, $count);
        }
        if (in_array($mode, ['topics', 'combined'], true)) {
            $topics = $read($settings['topics'] ?? [], 4, 180);
            if (count($topics) < 2) throw new \InvalidArgumentException('topics');
        }
        if (in_array($doc['lead'], array_merge($paragraphs, $topics), true)) throw new \InvalidArgumentException('lead');
        $fade = (bool) $paragraphs && $settings['fade'];
        $replacement = self::body($paragraphs, $topics, $fade, $hu);
        return ['content' => str_replace($doc['original'], $replacement, $content),
            'before' => array_merge($doc['paragraphs'], $doc['topics']), 'lead' => $doc['lead'],
            'paragraphs' => $paragraphs, 'topics' => $topics, 'fade' => $fade];
    }

    /** Return a visible error instead of reporting a successful block editor update. */
    public static function restGuard($prepared, $request) {
        $id = (int) ($request['id'] ?? 0);
        if (!isset($prepared->post_content, self::pages()[$id])) return $prepared;
        $candidate = wp_slash($prepared->post_content);
        $safe = self::protect(['post_content' => $candidate, 'post_status' => 'publish'], ['ID' => $id]);
        if ($safe['post_content'] !== $candidate) return new \WP_Error('commerce_preview_approval_required', self::label(
            'A kivonatot a beleolvasó védi. A bekezdéseket és a témákat a Commerce panelen hagyd jóvá.',
            'The lead is locked. Approve public paragraphs and topics in the Commerce panel.'), ['status' => 409]);
        return $prepared;
    }

    /** Prevent a regular Gutenberg/REST save from bypassing the separate approval. */
    public static function protect(array $data, array $input): array {
        $id = (int) ($input['ID'] ?? 0);
        $tier = self::pages()[$id] ?? null;
        if (!$tier || !isset($data['post_content']) || ($data['post_status'] ?? '') !== 'publish') return $data;
        $post = get_post($id);
        if (!self::available($post)) return $data;
        $candidate = wp_unslash($data['post_content']);
        if ($candidate === $post->post_content || (self::$approving[$id] ?? null) === $candidate) return $data;
        try {
            $old = self::document($post->post_content, $tier);
            $new = self::document($candidate, $tier);
            if ($old['original'] !== $new['original'] || $old['lead'] !== $new['lead']) {
                // Refuse the new candidate. Retain the approved lead and all its surrounding blocks.
                $data['post_content'] = wp_slash($post->post_content);
            }
        } catch (\InvalidArgumentException $invalid) {
            $data['post_content'] = wp_slash($post->post_content);
        }
        return $data;
    }

    /** Source edits signal staleness only. No private page is loaded, rendered or copied. */
    public static function sourceChanged(int $id, \WP_Post $post, \WP_Post $prior): void {
        if ($post->post_content === $prior->post_content && $post->post_status === $prior->post_status) return;
        $targets = get_option(self::OPTION, [])['sources'][$id] ?? [];
        if (isset(self::pages()[$id]) || !is_array($targets)) return;
        foreach ($targets as $publicId) if (is_int($publicId)) self::invalidate($publicId);
    }

    public static function invalidate(int $id): void {
        $tier = self::pages()[$id] ?? null;
        if (!$tier || !self::available($post = get_post($id))) return;
        update_post_meta($id, self::META . '_stale', wp_generate_uuid4());
        try {
            $doc = self::document($post->post_content, $tier);
            $content = str_replace($doc['original'], self::body([], [], false, false), $post->post_content);
            if ($content !== $post->post_content && !self::write($id, $content)) {
                do_action('smartcloud_commerce_article_preview_revoke_failed', $id);
            }
        } catch (\InvalidArgumentException $invalid) {
            do_action('smartcloud_commerce_article_preview_revoke_failed', $id);
        }
    }

    private static function write(int $id, string $content): bool {
        self::$approving[$id] = $content;
        try {
            $result = wp_update_post(wp_slash(['ID' => $id, 'post_content' => $content]), true);
            return $result === $id && get_post($id)->post_content === $content;
        } finally {
            unset(self::$approving[$id]);
        }
    }

    private static function revision(\WP_Post $post): string {
        return hash('sha256', wp_json_encode([get_current_blog_id(), $post->ID, $post->post_content,
            self::pages()[$post->ID], self::defaults(), get_post_meta($post->ID, self::META, true),
            get_post_meta($post->ID, self::META . '_stale', true)]));
    }

    public static function boxes(string $type, $post): void {
        if (self::editor($post)) add_meta_box('smartcloud-commerce-preview',
            self::label('Commerce · Nyilvános beleolvasó', 'Commerce · Public preview'),
            [self::class, 'box'], $type, 'normal', 'high');
    }

    public static function box(\WP_Post $post): void {
        if (!self::editor($post)) return;
        $id = $post->ID;
        $tier = self::pages()[$id];
        try {
            $doc = self::document($post->post_content, $tier);
        } catch (\InvalidArgumentException $invalid) {
            echo esc_html(self::label('A nyilvános blokkszerkezet nem támogatott.', 'Unsupported public block structure.'));
            return;
        }
        $old = get_post_meta($id, self::META, true);
        $stale = get_post_meta($id, self::META . '_stale', true);
        $paragraphs = $stale && isset($old['paragraphs']) ? $old['paragraphs'] : $doc['paragraphs'];
        $topics = $stale && isset($old['topics']) ? $old['topics'] : $doc['topics'];
        $current = $old['choices'] ?? ['mode' => $topics ? ($paragraphs ? 'combined' : 'topics') : ($paragraphs ? 'paragraphs' : 'excerpt'),
            'count' => (string) count($paragraphs), 'fade' => $doc['fade'] ? '1' : '0'];
        $select = static function ($key, $label, $items) use ($current): void {
            echo '<label>' . esc_html($label) . ' <select data-field="' . esc_attr($key) . '">';
            foreach ($items as $value => $title) {
                echo '<option value="' . esc_attr($value) . '" ' . selected($current[$key] ?? '', (string) $value, false) . '>' . esc_html($title) . '</option>';
            }
            echo '</select></label> ';
        };
        $inherit = ['' => self::label('Webhely alapértéke', 'Site default')];
        // Optional, manually cleared public heading suggestions. Never mine a private article.
        $suggestions = get_option(self::OPTION, [])['suggestions'][$id] ?? [];
        ?>
        <div id="sc-commerce-preview" data-id="<?php echo esc_attr($id); ?>" data-revision="<?php echo esc_attr(self::revision($post)); ?>"
             data-nonce="<?php echo esc_attr(wp_create_nonce(self::ACTION . $id)); ?>">
            <p><?php echo esc_html(self::label('Előbb mentsd el az oldal egyéb módosításait. Itt csak közlésre szánt, önálló szöveget adj meg. A halványított rész is nyilvános.', 'Save other edits first. Enter only approved public copy. Faded text is public too.')); ?></p>
            <?php if ($stale) : ?><p><strong><?php echo esc_html(self::label('A forrás megváltozott. A beleolvasót újra jóvá kell hagyni.', 'Source changed. Review and approve the preview again.')); ?></strong></p><?php endif; ?>
            <p><?php echo esc_html($doc['lead']); ?></p>
            <?php
            $select('mode', self::label('Mód', 'Mode'), $inherit + [
                'excerpt' => self::label('Csak kivonat', 'Excerpt only'), 'paragraphs' => self::label('Bekezdések', 'Paragraphs'),
                'topics' => self::label('Témák', 'Topics'), 'combined' => self::label('Bekezdések és témák', 'Paragraphs and topics')]);
            $select('count', self::label('Bekezdések száma', 'Paragraph limit'), $inherit + [0, 1, 2]);
            $select('fade', self::label('Halványítás', 'Fade'), $inherit + [self::label('Ki', 'Off'), self::label('Be', 'On')]);
            ?>
            <p><label><?php echo esc_html(self::label('Nyilvános bekezdések, soronként egy, legfeljebb kettő', 'Public paragraphs, one per line, up to two')); ?>
                <textarea class="widefat" data-field="paragraphs" rows="5"><?php echo esc_textarea(implode("\n", $paragraphs)); ?></textarea></label></p>
            <p><label><?php echo esc_html(self::label('2–4 kérdés a megjelenés sorrendjében, soronként egy', '2–4 questions in display order, one per line')); ?>
                <textarea class="widefat" data-field="topics" rows="4"><?php echo esc_textarea(implode("\n", $topics)); ?></textarea></label></p>
            <?php if (is_array($suggestions) && $suggestions) : ?>
                <details><summary><?php echo esc_html(self::label('Címsorjavaslatok, kézi átvétellel', 'Suggested headings, copy manually')); ?></summary>
                    <?php foreach (array_slice($suggestions, 0, 4) as $suggestion) if (is_string($suggestion)) : ?>
                        <p><?php echo esc_html($suggestion); ?></p>
                    <?php endif; ?>
                </details>
            <?php endif; ?>
            <p><?php echo esc_html(self::label('Az ajánlatot a következő blokkban szerkesztheted. Az olvasói próba nem ad hozzáférést.', 'Edit the offer in its own block. The simulation grants no access.')); ?></p>
            <?php $select('audience', self::label('Olvasói próba', 'Simulate reader'), [
                'guest' => self::label('Vendég', 'Guest'), 'registered' => self::label('Regisztrált', 'Registered'),
                'plus' => 'Plus', 'archive' => self::label('Archívum', 'Archive')]); ?>
            <button type="button" class="button" data-review><?php echo esc_html(self::label('Összevetés', 'Compare')); ?></button>
            <pre data-diff style="white-space:pre-wrap;overflow-wrap:anywhere" aria-live="polite"></pre>
            <button type="button" class="button button-primary" disabled data-approve><?php echo esc_html(self::label('Jóváhagyom és közzéteszem', 'Approve and publish')); ?></button>
        </div>
        <?php
    }

    public static function scripts(string $hook): void {
        if ($hook !== 'post.php' || !self::editor($GLOBALS['post'] ?? null)) return;
        wp_enqueue_script('jquery');
        wp_add_inline_script('jquery-core', <<<'JS'
(function(){
    const root='#sc-commerce-preview';
    let ticket='', seq=0;
    document.addEventListener('input',e=>{
        const panel=e.target.closest(root);
        if(!panel)return;
        ++seq; ticket='';
        panel.querySelector('[data-approve]').disabled=true;
        panel.querySelector('[data-diff]').textContent='';
    });
    document.addEventListener('click',async e=>{
        const panel=e.target.closest(root);
        if(!panel||!e.target.matches('[data-review],[data-approve]'))return;
        const commit=e.target.hasAttribute('data-approve');
        const diff=panel.querySelector('[data-diff]'),approve=panel.querySelector('[data-approve]');
        const dirty=()=>window.wp?.data?.select('core/editor')?.isEditedPostDirty?.() || window.wp?.data?.select('core/editor')?.isSavingPost?.();
        if(dirty()){diff.textContent=document.documentElement.lang.startsWith('hu')?'Előbb mentsd az oldalt.':'Save the page first.';return;}
        const params=new URLSearchParams({action:'smartcloud_commerce_article_preview',...panel.dataset,commit:commit?'1':'0',ticket});
        panel.querySelectorAll('[data-field]').forEach(x=>params.set(x.dataset.field,x.value));
        const request=++seq;
        approve.disabled=true;
        panel.querySelector('[data-review]').disabled=commit;
        if(commit)panel.querySelectorAll('[data-field]').forEach(x=>x.disabled=true);
        try{
            const r=await fetch(window.ajaxurl,{method:'POST',body:params,credentials:'same-origin'});
            const result=await r.json();
            if(seq!==request)return;
            if(!result.success)throw Error(typeof result.data==='string'?result.data:'');
            if(commit){
                if(!dirty())window.location.reload();
                else diff.textContent=document.documentElement.lang.startsWith('hu')?'Közzétéve. Újabb módosításaidat őrizd meg az újratöltés előtt.':'Published. Keep a copy of recent edits before reloading.';
                return;
            }
            ticket=result.data.ticket;
            diff.textContent=result.data.diff;
            approve.disabled=false;
        }catch(error){
            diff.textContent=error.message || (document.documentElement.lang.startsWith('hu')?'Töltsd újra az oldalt.':'Reload the page.');
            panel.querySelector('[data-review]').disabled=false;
            panel.querySelectorAll('[data-field]').forEach(x=>x.disabled=false);
        }
    });
})();
JS
        );
    }

    public static function review(): void {
        $raw = wp_unslash($_POST);
        $id = is_string($raw['id'] ?? null) ? absint($raw['id']) : 0;
        check_ajax_referer(self::ACTION . $id, 'nonce');
        if (!$id || !isset(self::pages()[$id]) || !self::editor($post = get_post($id))) {
            wp_send_json_error(self::label('Nincs közzétételi jog.', 'Publishing permission required.'), 403);
        }
        $revision = self::revision($post);
        if (($raw['revision'] ?? null) !== $revision || (function_exists('wp_check_post_lock') && wp_check_post_lock($id))) {
            wp_send_json_error(self::label('Az oldal megváltozott. Töltsd újra.', 'The page changed. Reload it.'), 409);
        }
        $tier = self::pages()[$id];
        $language = function_exists('pll_get_post_language') ? pll_get_post_language($id) : get_locale();
        $settings = self::defaults();
        $choices = [];
        try {
            foreach (['mode' => self::MODES, 'count' => ['0', '1', '2'], 'fade' => ['0', '1']] as $name => $values) {
                $choice = $raw[$name] ?? null;
                if ($choice !== '' && !in_array($choice, $values, true)) throw new \InvalidArgumentException('choice');
                $choices[$name] = $choice;
                if ($choice !== '') $settings[$name] = match ($name) {
                    'count' => (int) $choice, 'fade' => $choice === '1', default => $choice
                };
            }
            foreach (['paragraphs', 'topics'] as $name) {
                if (!is_string($raw[$name] ?? null) || strlen($raw[$name]) > 12000) throw new \InvalidArgumentException('input');
                $settings[$name] = preg_split('/\R/u', trim($raw[$name]), -1, PREG_SPLIT_NO_EMPTY);
            }
            $result = self::compose($post->post_content, $tier, $settings, str_starts_with((string) $language, 'hu'));
            $action = match ($raw['audience'] ?? '') {
                'guest' => self::label('Csomagajánlat és belépés', 'Offer and sign in'),
                'registered' => self::label('Csomagajánlat', 'Offer'),
                'plus' => $tier === 'archive' ? self::label('Csomagváltás áttekintése', 'Review upgrade') : self::label('Folytatom az olvasást', 'Continue reading'),
                'archive' => self::label('Folytatom az olvasást', 'Continue reading'),
                default => throw new \InvalidArgumentException('audience')
            };
        } catch (\InvalidArgumentException $invalid) {
            wp_send_json_error(self::label(
                'Ellenőrizd a kivonatot, a legfeljebb két önálló bekezdést és a 2–4 rövid kérdést. Csak egyszerű, ismétlés nélküli szöveget használj.',
                'Check the excerpt, up to two paragraphs and 2–4 short questions. Use plain, distinct text.'), 400);
        }
        $approval = self::ACTION . $id . hash('sha256', wp_json_encode([$revision, $choices, $result['content']]));
        if (($raw['commit'] ?? null) === '0') {
            $diff = implode("\n", [
                self::label('Most látható', 'Current'), ...$result['before'], '',
                self::label('Jóváhagyás után', 'After approval'), $result['lead'], ...$result['paragraphs'], ...$result['topics'],
                $result['fade'] ? self::label('Az utolsó bekezdés vége halványul.', 'The final paragraph fades.') : '',
                $tier . ' · ' . $action,
            ]);
            wp_send_json_success(['diff' => $diff, 'ticket' => wp_create_nonce($approval)]);
        }
        if (($raw['commit'] ?? null) !== '1' || !is_string($raw['ticket'] ?? null) || !wp_verify_nonce($raw['ticket'], $approval)) {
            wp_send_json_error(self::label('Előbb hasonlítsd össze a két változatot.', 'Compare the two versions first.'), 403);
        }
        $stale = get_post_meta($id, self::META . '_stale', true);
        if ($post->post_content !== $result['content'] && !self::write($id, $result['content'])) {
            wp_send_json_error(self::label('A mentést a WordPress elutasította.', 'WordPress rejected the update.'), 409);
        }
        update_post_meta($id, self::META, wp_slash(['choices' => $choices, 'paragraphs' => $result['paragraphs'],
            'topics' => $result['topics'], 'approvedBy' => get_current_user_id(), 'approvedAt' => time()]));
        if ($stale) delete_post_meta($id, self::META . '_stale', $stale);
        wp_send_json_success();
    }
}
