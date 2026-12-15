# Zuplex Mart — Enhanced 32-Module Production Prompt Specifications (v2.0)

Each module below replaces generic boilerplate with exact Shopify Online Store 2.0 file contracts, Liquid objects, edge cases, and acceptance tests.

---

### Phase 1 — Technical Foundation
* **00 — Brand Design System:**
  * *Contracts:* `theme/config/settings_schema.json`, `theme/config/settings_data.json`, `theme/assets/tokens.css`, `theme/assets/base.css`.
  * *Requirements:* Map every semantic color (`--zm-bg`, `--zm-surface`, `--zm-surface-subtle`, `--zm-ink`, `--zm-ink-muted`, `--zm-border`, `--zm-accent`, `--zm-accent-ink`, `--zm-sale`, `--zm-success`), typography font picker, container width, grid gap, radius (`0–12px`), and spacing token to `:root` CSS variables in `layout/theme.liquid`. Enforce `prefers-reduced-motion: reduce`.
* **30 — Anti-AI Polish (Ongoing Gate):**
  * *Contracts:* Audited across all `.css` and `.liquid` files.
  * *Requirements:* No gradients/blobs/glassmorphism, restrained `2px–6px` radii, hairline borders, authentic empty/demo labels, no fake reviews/countdowns/scarcity.
* **01 — Header, Navigation & Footer:**
  * *Contracts:* `sections/header-group.json`, `sections/footer-group.json`, `sections/announcement-bar.liquid`, `sections/header.liquid`, `sections/footer.liquid`.
  * *Requirements:* Dismissible announcement bar (`sessionStorage`), nested desktop menus + mobile drawer, search/wishlist/account/cart triggers, newsletter tag (`newsletter`), verified email/WhatsApp (only when configured), social icons (only when configured), pre-assigned `current_year` before `| t:` filter, Shopify Markets `localization` form.

### Phase 2 — Core Shopping
* **02 — Homepage:**
  * *Contracts:* `templates/index.json`, `sections/hero-banner.liquid`, `featured-categories.liquid`, `featured-collection.liquid`, `editorial-banner.liquid`, `newsletter.liquid`, `rich-text.liquid`, `image-with-text.liquid`, `multicolumn.liquid`, `featured-product.liquid`.
  * *Requirements:* Fully reorderable OS 2.0 JSON blocks, LCP priority on hero image, real collection/product pickers, empty collection fallbacks.
* **03 — Catalog & Collections:**
  * *Contracts:* `templates/collection.json`, `templates/list-collections.json`, `sections/main-collection.liquid`, `sections/main-list-collections.liquid`.
  * *Requirements:* Native `collection.filters` (both `list` and `price_range`), active filter chips (`filter.active_values`), `collection.sort_options`, mobile filter drawer, pagination, collection banner image, and `collection.metafields.custom.editorial_intro`.
* **04 — Product Detail Page:**
  * *Contracts:* `templates/product.json`, `sections/main-product.liquid`, `snippets/price.liquid`, `snippets/responsive-image.liquid`.
  * *Requirements:* Media gallery + thumbnails, arbitrary variant option selectors, URL `?variant=` sync, variant image switch, `compare_at_price`, `unit_price_measurement`, `store_availabilities` local pickup, `custom.specifications` & `custom.materials_care` metafields, `@app` block slot, dynamic checkout (`{{ form | payment_button }}`), and synchronized sticky mobile ATC.
* **05 — Product Cards & Quick View:**
  * *Contracts:* `snippets/product-card.liquid`, `snippets/quick-view-modal.liquid`.
  * *Requirements:* Configurable image ratio (`portrait`/`square`/`adapt`), secondary hover image, valid Sale/Sold-Out/Demo badges, Quick Add for single-variant products, Quick View modal for multi-variant selection, no-image SVG fallback.
* **06 — Search & Predictive Search:**
  * *Contracts:* `snippets/search-drawer.liquid`, `sections/main-search.liquid`, `templates/search.json`.
  * *Requirements:* Debounced `/search/suggest.json` for products/collections/pages, accessible live region, paginated search results, `search.sort_options`, and `<meta name="robots" content="noindex, follow">`.
* **07 — Cart:**
  * *Contracts:* `snippets/cart-drawer.liquid`, `sections/main-cart.liquid`, `templates/cart.json`, `assets/theme.js`.
  * *Requirements:* Synchronized `/cart.js`, `/cart/add.js`, `/cart/change.js`, `/cart/update.js` (order note), optional free-shipping threshold (`0` = disabled), line error feedback, Shopify Checkout submit button.

### Phase 3 — Checkout & Customer Experience
* **08 — Checkout & Post-Purchase:** Shopify-managed checkout handoff; branding via Settings → Checkout; Checkout Extensibility documented by plan.
* **09 — Customer Accounts:**
  * *Contracts:* `templates/customers/account.liquid`, `login.liquid` (with `recover_customer_password` & `guest_login`), `register.liquid`, `order.liquid`, `addresses.liquid`, `reset_password.liquid`, `activate_account.liquid`.
* **10 — Wishlist, Compare & Recently Viewed:**
  * *Contracts:* `sections/wishlist-compare.liquid`, `templates/page.wishlist.json`, `sections/related-products.liquid`.
  * *Requirements:* Honest `localStorage` persistence notice for guests; up to 4 products in comparison table; app upgrade path for cross-device sync.
* **14 — Reviews & Q&A:** `@app` block support in `sections/main-product.liquid`; zero fabricated `aggregateRating` JSON-LD.
* **15 — Support & Order Tracking:** `sections/contact-form.liquid`, `sections/order-tracking-info.liquid`, `templates/page.contact.json`, `templates/page.order-tracking.json`, optional WhatsApp link.

### Phase 4 — Content & Marketing
* **11 — Informational Pages:** `templates/page.json`, `page.faq.json`, `sections/main-page.liquid`, `faq-accordion.liquid`, `rich-text.liquid`, `multicolumn.liquid`.
* **12 — Blog & Editorial:** `templates/blog.json`, `article.json`, `sections/main-blog.liquid` (tag filter + pagination), `main-article.liquid` (share + prev/next + native Shopify comments).
* **13 — Promotions & Gift Cards:** `templates/gift_card.liquid`, `templates/page.promotions.json`, optional real campaign end date.
* **16 — Email Marketing:** Consent-aware `{% form 'customer' %}` in footer, newsletter section, and `sections/email-signup-banner.liquid`.
* **17 — Loyalty, Referral & Affiliate:** `sections/loyalty-overview.liquid`, `templates/page.loyalty.json` (`@app` block ready).

### Phases 5–8 — Operations, Quality, Configuration & Release
* **18 — Inventory & Shipping:** Real variant availability, tracked low-stock threshold (`<= 5`), store pickup availability, zero fake stock urgency.
* **19 — Markets & Localization:** Native Shopify `localization` form for countries/currencies/languages; Shopify money filters.
* **20 — Mobile Responsive:** `320px–1600px+` layout, 44px touch targets, drawers for mobile nav & filters, sticky mobile ATC.
* **21 — Accessibility & Performance:** Skip link, focus trapping, `aria-live`, `srcset`/`sizes`, `fetchpriority="high"`, zero external JS dependencies.
* **22 — SEO & Structured Data:** Canonical URLs, `noindex` on search/tagged views, single H1 per template, Organization & Product JSON-LD (`snippets/structured-data.liquid`).
* **23 — Theme Editor Control:** Presets, ranges, pickers, block limits across all 23 sections.
* **24 — Content Data Model:** `settings_schema.json` + custom metafield contracts (`custom.specifications`, `custom.materials_care`, `custom.editorial_intro`).
* **25 — Analytics & Consent:** `snippets/consent-banner.liquid` + `Shopify.customerPrivacy` + consent-gated GA4 loader.
* **26 — Security & Integrations:** Zero exposed secrets/Admin tokens; staff roles remain in Shopify Admin.
* **27 / 28 / 29 / 31 — QA, Planner, All-Category Architecture & Launch:** `templates/password.json` + `layout/password.liquid` for pre-launch staging, complete `docs/PROJECT_PROGRESS_REGISTER.md`, and `docs/SHOPIFY_ADMIN_AND_DATA_MODEL_GUIDE.md`.
