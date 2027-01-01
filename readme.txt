=== SmartCloud Commerce ===
Contributors: smartcloud
Tags: stripe, payments, subscriptions, ecommerce, access control
Requires at least: 6.9
Tested up to: 7.2
Requires PHP: 8.1
Stable tag: 1.0.9
License: MIT
License URI: https://mit-license.org/
Text Domain: smartcloud-commerce

Sell products and subscriptions with Stripe in WordPress. Add pricing tables, checkout buttons and optional member access.

== Description ==

SmartCloud Commerce brings your Stripe offers into the WordPress block editor. Use existing Stripe Pricing Tables and Buy Buttons, or install and authorize [Commerce by WP Suite](https://wpsuite.io/commerce/), an approved app available on the Stripe App Marketplace, to build sales pages with your own Stripe catalog. Customers pay through Stripe.

= Sell with Stripe in Gutenberg =

* Save existing Stripe Pricing Table and Buy Button IDs and reuse them across pages.
* Connect your Stripe account to browse products, prices, Payment Links and product features from WordPress.
* Build a sales presentation with one-time or recurring prices. Choose existing products and prices or create supported products and prices during setup. Preview and save a draft, then confirm publication to create the Stripe resources required by your offer.
* Add a **Sales presentation** block for a button or pricing table, or use a **Checkout button** block with a Stripe Payment Link or a configured Commerce checkout offer.
* Enable automatic tax calculation for supported sales flows when Stripe Tax is configured in your account.

= Add subscriptions and member access =

With the optional Commerce backend and compatible Gatey and Amazon Cognito configuration, you can:

* Offer sign-in-based Stripe Checkout, a Customer Portal button and an in-page subscription management block. Group related plans into subscription families and let customers preview and confirm supported upgrades, downgrades and cancellations under your rules.
* Map Stripe Product Features to Cognito groups and automatically update access as purchases and subscriptions change. Use those groups to protect WordPress articles, including pages with public teasers and private full articles. Optionally use the same groups for Site Guardian-protected static routes or AI Kit knowledge audiences.
* Show signed-in customers their current entitlements and links to resources they can access.
* Configure subscription lifecycle emails and edit their templates when an email provider is configured, such as Amazon SES.

Commerce is part of the WP Suite product family by Smart Cloud Solutions, Inc. WP Suite keeps WordPress as the CMS and editing layer. Optional integrations add services for identity, content access, workflows, AI and static publishing, including services you can deploy in your own AWS account.

For documentation and setup guidance, visit [WP Suite Docs](https://wpsuite.io/docs/).

== Free and Premium Usage Notice ==

**Free manual embeds.** Use the Stripe Pricing Table and Stripe Buy Button blocks with a publishable key and embed IDs from your own Stripe account. This workflow requires no WP Suite account, paid licence, Stripe App or AWS deployment. Stripe manages the embedded components and hosted payment pages. Stripe's terms and fees apply.

**Free connected catalog.** Link your site through the included WP Suite Hub and authorize the free **Commerce by WP Suite** Stripe App. Catalog browsing and supported Payment Link sales presentations are available with a free site connection.

**Free local protection.** WordPress protection rules can use manually managed Cognito groups with a compatible Gatey identity configuration. This local protection does not require a Commerce backend or paid WP Suite licence. Protect alternate URLs and media copies separately.

**Service-backed features.** Automatic entitlement synchronization, authenticated checkout, self-service billing and lifecycle email use a Commerce backend deployed in your AWS account. These services require WP Suite Pro or Agency and the appropriate Gatey and Cognito configuration. Email delivery also requires a configured provider. See [WP Suite pricing](https://wpsuite.io/pricing/) and the [AWS Marketplace deployment access product](https://aws.amazon.com/marketplace/pp/prodview-6co4ozyovp2qg) for the commercial requirements. AWS usage and Stripe charges may also apply.

== Installation ==

1. In WordPress, go to **Plugins → Add New** and install SmartCloud Commerce. For a ZIP installation, use **Upload Plugin**, select the ZIP and activate the plugin.
2. To use your Stripe catalog, link your site in **SmartCloud → Overview**. Open **Commerce → Stripe connection → Connected Stripe catalog** and authorize **Commerce by WP Suite** in Stripe. Open **Sales setup** to select prices and prepare a sales presentation. After publishing the presentation, select it in a **Sales presentation** block.
3. To use Stripe embeds, choose **Manual embeds** under **Commerce → Stripe connection** and save your Stripe publishable key. Add the matching IDs from your Stripe Dashboard under **Pricing tables** or **Buy buttons**. Use a key and IDs from the same Stripe account and mode.
4. Insert the relevant block from the **SmartCloud Commerce** category in Gutenberg. Preview the page to check the offer or embed, then publish the page in WordPress.
5. To sell access, configure the Commerce API and Gatey, then map product features in **Feature access** and choose the Cognito groups that can open the protected content.

== Machine-readable resources ==

* WP Suite AI plugin manifest: https://wpsuite.io/.well-known/ai-plugin.json
* WP Suite OpenAPI description: https://wpsuite.io/.well-known/openapi.json

These resources describe the WP Suite platform. A customer-deployed Commerce API uses the endpoint configured by that site's administrator.

== Frequently Asked Questions ==

= Do manual Stripe embeds require a paid licence or connection? =

No. Manual Pricing Table and Buy Button embeds are free and do not require the WP Suite site connection or Stripe App. Stripe's own terms and fees apply.

= Is the Stripe App free? =

Yes. The **Commerce by WP Suite** app is available on the Stripe App Marketplace. Both the app and the WP Suite site connection used for catalog browsing and Payment Link sales presentations are free. Stripe's terms and fees apply.

= Can I connect a Stripe sandbox? =

Yes. The Stripe App supports sandbox installations for testing. Authorize the Stripe account and mode you want to use, and use pricing and embed IDs from that same account and mode.

= What does a Stripe Product Feature control? =

A Stripe Product Feature can grant access through a mapped Cognito group once the Commerce backend verifies the entitlement. The marketing feature list on a sales presentation is descriptive text.

= Does hiding a link protect a file or page? =

No. The resource server must enforce access. Configure a supported protected destination and ensure that alternate URLs and media copies are also protected.

== External Services ==

1. **Stripe embeds, Checkout and Customer Portal**
   - **When it applies:** Opening a page with a configured Stripe Pricing Table or Buy Button loads the Stripe embed. Selecting a purchase or billing action opens the relevant Stripe-hosted page.
   - **Data sent:** Embeds use the merchant's publishable key and the selected pricing table or buy button ID. Stripe can receive browser, device and connection information when its scripts load. Customers enter their contact, billing and payment details on Stripe's interface. The plugin does not collect or store card numbers.
   - **Endpoints:** `https://js.stripe.com/v3/pricing-table.js` and `https://js.stripe.com/v3/buy-button.js` for embeds. Payment Links, Checkout, Customer Portal and hosted invoices can open `buy.stripe.com`, `checkout.stripe.com`, `billing.stripe.com` and `invoice.stripe.com`, respectively.
   - **Links:** [Stripe Services Agreement](https://stripe.com/legal/ssa), [Consumer terms](https://stripe.com/legal/consumer), [Privacy policy](https://stripe.com/privacy).

2. **WP Suite platform connection**
   - **When it applies:** An administrator links the WordPress installation to a WP Suite workspace site through the Hub. The linked site then uses the platform to obtain its licence and configuration, and to read or save connected settings.
   - **Data sent:** The platform receives site and workspace identifiers, site URL or domain where needed to link the site, authentication data for the selected linking method, and the scoped site key for authorized site settings requests. Settings saves can include configuration values and revision identifiers. The platform may return licence information and encrypted configuration.
   - **Endpoints:** The configured WP Suite platform over HTTPS, normally `wpsuite.io` and `api.wpsuite.io`. Manual Stripe embed settings are saved in WordPress.
   - **Public platform configuration:** The Hub uses public JSON from the configured WP Suite endpoint under `https://wpsuite.io/static/config/` to identify the platform API and Cognito configuration. On the WP Suite development CMS, an administrator can explicitly configure a backend profile. Validating that profile may also fetch JSON from `https://prod.wpsuite.io/static/config/foundation/`. The server-side configuration fetch sends an HTTPS GET without a site key, tokens, or cookies. These profile requests are not part of plugin activation.
   - **Deployment recommendations:** After an administrator connects a workspace site, the Hub can read pending deployment settings on its review page and relevant WP Suite admin screens. It sends the workspace ID, site ID and scoped site key to the configured platform API at `/workspace/{workspaceId}/site/{siteId}/settings?view=deployment-candidates` and receives proposed settings for the connected site. Applying selected settings requires administrator confirmation.
   - **Links:** [WP Suite Terms of Use](https://wpsuite.io/terms-of-use/), [Privacy Policy](https://wpsuite.io/privacy-policy/).

3. **Commerce by WP Suite Stripe App and connected catalog**
   - **When it applies:** The administrator starts an optional Stripe connection from a linked WP Suite site and authorizes the app in Stripe. Opening connected settings or running a catalog action can then query the connected account. Confirmed product, price or sales presentation operations may create Stripe objects such as Payment Links.
   - **Data sent:** Site administration sends the workspace ID, site ID, scoped site key, selected catalog resource, and any product, price, feature or sales presentation definitions involved in the action. Stripe sends an OAuth authorization code to the WP Suite service after the administrator authorizes the App. WP Suite exchanges the code server-side and stores the OAuth credentials encrypted. WordPress receives the connection status and public account information such as the Stripe account ID, mode and publishable key. Stripe OAuth credentials stay outside WordPress and its frontend configuration.
   - **Endpoints:** The configured WP Suite Commerce platform endpoint, the Stripe authorization page on `marketplace.stripe.com`, and server-to-server requests from the WP Suite service to `api.stripe.com` within the granted Stripe permissions.
   - **Links:** [Stripe Services Agreement](https://stripe.com/legal/ssa), [Stripe Privacy Policy](https://stripe.com/privacy), [WP Suite Terms of Use](https://wpsuite.io/terms-of-use/), [WP Suite Privacy Policy](https://wpsuite.io/privacy-policy/).

4. **Customer-configured Commerce API and AWS services**
   - **When it applies:** The administrator enables a Commerce backend and configures authenticated checkout, automatic entitlements or subscription management. Local WordPress protection with manually managed Cognito groups does not require this backend. Optional services include AWS EventBridge for Stripe events, Amazon Cognito for identity and group membership, and Amazon SES or a configured adapter for customer email.
   - **Data sent:** Signed-in visitors' requests can send a Gatey/Cognito access token, offer or subscription identifiers, a site-defined subject identifier, and an allowed return URL to the configured API. The backend uses those values to authorize the operation and, when needed, sends purchase or subscription references to Stripe. Stripe events can supply customer, product, price, subscription and entitlement identifiers to the backend for access updates. Where email delivery is enabled, the configured provider receives the customer's email address and rendered notification content.
   - **Endpoints:** The administrator's HTTPS Commerce API, selected by direct URL or a named Gatey API. An AWS deployment can also call the operator's regional AWS endpoints and services. The operator controls its backend, data handling and privacy notices.
   - **Links:** [AWS Customer Agreement](https://aws.amazon.com/agreement/), [AWS Service Terms](https://aws.amazon.com/service-terms/), [AWS Privacy Notice](https://aws.amazon.com/privacy/).

5. **Amazon Cognito identity**
   - **When it applies:** An administrator explicitly uses WP Suite Hub sign-in, Gatey, or configured customer identity. Manual Stripe embeds do not automatically invoke Cognito.
   - **Data sent:** Sign-in and registration can send credentials, authentication challenge responses and requested user attributes to the configured identity service. The browser receives tokens and group claims for authenticated operations; tokens may be sent to configured protected APIs. Server-side token verification fetches public signing keys from Cognito, not user credentials.
   - **Endpoints:** The configured regional `cognito-idp` and `cognito-identity` AWS endpoints and, when configured, the managed login domain such as `*.auth.<region>.amazoncognito.com`. The bundled AWS SDK contains endpoint and partition metadata for many regions; this list is not a record of network requests.
   - **Links:** [Amazon Cognito](https://aws.amazon.com/cognito/), [AWS Customer Agreement](https://aws.amazon.com/agreement/), [AWS Service Terms](https://aws.amazon.com/service-terms/), [AWS Privacy Notice](https://aws.amazon.com/privacy/).

6. **Google reCAPTCHA**
   - **When it applies:** If the shared WP Suite settings enable reCAPTCHA and a plugin requests its frontend provider, the browser loads Google’s reCAPTCHA service. This is optional and is not required for manual Stripe embeds.
   - **Data sent:** Google receives browser and connection information and the configured site key; interactions can request a verification token.
   - **Endpoints and links:** Google reCAPTCHA or, if configured, `recaptcha.net`; [About reCAPTCHA](https://www.google.com/recaptcha/about/), [Google Terms](https://policies.google.com/terms), [Google Privacy](https://policies.google.com/privacy).

7. **Administrator-configured stylesheets**
   - **When it applies:** If an administrator configures validated HTTP(S) or site-relative stylesheet URLs in shared WP Suite settings, the browser requests those URLs as stylesheet links where the configured styles are loaded.
   - **Data sent:** The stylesheet host receives the browser’s connection information, including its IP address. The destination and its terms and privacy policy depend on the URL chosen by the administrator.

== Trademark Notice ==

Stripe is a trademark of Stripe, Inc. WordPress is a trademark of the WordPress Foundation. Amazon Web Services, AWS, Amazon Cognito, and Amazon SES are trademarks of Amazon.com, Inc. or its affiliates. This plugin is not affiliated with or endorsed by Stripe, Amazon Web Services, or the WordPress Foundation.

== Screenshots ==

1. Commerce setup in the WordPress admin.
2. Manage Stripe Pricing Table IDs for reusable embeds.
3. Configure a Commerce block in the Gutenberg editor.

== Source & Build ==

**Commerce frontend build source.** The [SmartCloud Commerce source](https://github.com/smartcloudsol/commerce) contains the readable JavaScript and TypeScript source, dependency manifests, lockfile and build tools. From the repository root, use Node 24 and npm 11 and run `npm ci --ignore-scripts` followed by `WPSUITE_PREMIUM=true npm run build`. The build produces the assets in `main/dist`, `admin/dist` and `blocks/dist` used by the installable plugin. The installable ZIP includes the readable PHP source.

**Shared WP Suite Hub.** The Hub handles site connections, licence and configuration delivery, and shared WordPress admin components. Its [source and build tools are on GitHub](https://github.com/smartcloudsol/hub-for-wpsuiteio). WordPress loads the bundled Hub from `smartcloud-wpsuite/`.

== Changelog ==

= 1.0.9 =
* Translate purchase dialogs through WordPress and support site-provided contract details.

= 1.0.8 =
* Update the shared sign-in components in WP Suite Hub 2.7.22.

= 1.0.7 =
* Support separate Stripe portals for subscription changes and billing details.
* Collect versioned order declarations before checkout.

= 1.0.6 =
* Add an optional review and approval panel for public article previews on configured posts and pages. Editors can publish selected paragraphs and topics while keeping the full article in a separate document.

= 1.0.5 =
* WP Suite Hub 2.7.21 checks the current workspace before opening subscription plans. If billing details cannot be loaded, you can retry safely without starting a second customer record.

= 1.0.4 =
* Let authorized Admin MCP clients propose changes to Stripe feature-to-Cognito group mappings. A WordPress administrator reviews the additions and removals before saving.
* Report the installed Commerce version in MCP capabilities and update the bundled WP Suite Hub to 2.7.20.

= 1.0.3 =
* Update the shared WP Suite Hub with category controls for the Public Flow catalog.

= 1.0.2 =
* Document the published Commerce by WP Suite Stripe App and the connected catalog, sales, subscription and member-access workflows.

= 1.0.1 =
* Include Commerce service settings in the standard release and distinguish active Stripe features from archived features.

= 1.0.0 =
* Initial release.
* Includes the Commerce MCP guide and deployment configuration support.

== Upgrade Notice ==

= 1.0.4 =
Update alongside Agent Composer 1.5.25 to review entitlement mapping proposals in WordPress. Grant the Commerce proposal permission explicitly to the roles that need it.
