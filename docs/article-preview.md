# Public article previews

Enable this optional editor panel on selected public posts or pages. Keep the full article in a separate protected document. All approved preview text is public, including any paragraph with a visual fade. The panel does not grant reader access or copy text from the protected document.

## Configure a test page

Choose a published, password-free post or page. Give one paragraph the class `lead`. Put the preview in a Group block with the class `article-body`, followed immediately by a sibling Group with the classes `offer plus` or `offer archive`. The latter holds your existing sign-in and subscription links. Use one lead and one body per page.

Check the site and post IDs first. This example uses public page 701 and protected article 901. The optional source mapping triggers a new review when the source content or publication status changes. Keep public and source IDs separate.

```bash
wp option get smartcloud_commerce_article_preview --format=json
```

If the option is absent, substitute your own IDs and add it on the intended site. If it exists, preserve the current configuration when editing it.

```bash
wp option add smartcloud_commerce_article_preview --format=json '{
  "enabled": true,
  "defaults": {"mode": "paragraphs", "count": 1, "fade": false},
  "pages": {"701": "plus"},
  "sources": {"901": [701]}
}'
```

## Review and publish

1. Open the public page with permission to edit and publish. Save other edits and reload the editor.
2. In **Commerce · Public preview**, choose the lead alone, up to two paragraphs, two to four topics, or a combination. Enter one plain-text item per line. Use only material approved for public distribution.
3. Compare the proposed text with the current preview. Check the reader scenarios, then approve and publish. Changing a field requires another comparison.
4. Verify the public page and refresh any static copies, search indexes and caches.

A mapped source update removes the extra preview text and keeps the lead and offer. Check the page if the `smartcloud_commerce_article_preview_revoke_failed` action fires. Previously published copies may still be accessible. To disable the panel and automatic removal while keeping existing content, run `wp option patch update smartcloud_commerce_article_preview enabled false --format=json`.
