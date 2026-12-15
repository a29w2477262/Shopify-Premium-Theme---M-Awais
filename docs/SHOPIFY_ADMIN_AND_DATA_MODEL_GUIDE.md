# Zuplex Mart — Shopify Admin, Data Model & Launch Guide

## 1. Uploading the Theme Safely
1. Compress the contents of `/theme` (`assets/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/`, `templates/`) into a `.zip` archive (the folders must be at the root of the ZIP).
2. In **Shopify Admin → Online Store → Themes**, choose **Add theme → Upload zip file**.
3. Keep the uploaded theme **unpublished** while configuring menus, collections, policies, and licensed imagery.
4. Run `shopify theme check` via Shopify CLI against `/theme` before publishing.

## 2. Demo Catalog Import (`ZuplexMart_Demo_Products_Import.csv`)
* **Validation summary:** 19 valid Shopify headers, 8 draft listings (`Status = draft`, `Published = FALSE`), `Variant Inventory Qty = 0`, blank `Variant Inventory Tracker`, **0 image URLs**.
* **Import steps:**
  1. Use a development or staging store.
  2. Go to **Shopify Admin → Products → Import** and upload `ZuplexMart_Demo_Products_Import.csv`.
  3. Keep imported demo listings unpublished until you replace demo titles, copy, pricing, inventory, and licensed product photography.
  4. Create automated or manual collections for tags: `electronics`, `apparel`, `home`, `beauty`, `sports`, `office`, `bags`, `kitchen`.
  5. Create navigation menus (`main-menu`, `footer`, `footer-support`) in **Shopify Admin → Content → Menus**.
  6. Disable **Demo content / preview mode** in **Theme Settings** and unpublish/delete all `DEMO —` products prior to production launch.

## 3. Recommended Metafields & Metaobjects (Modules 24 & 29)
Create these definitions in **Shopify Admin → Settings → Custom data** and connect them via Dynamic Sources in Theme Editor:
* **Product Metafields:**
  * `custom.specifications` (Rich text or Multi-line text) — Category-agnostic technical specifications.
  * `custom.materials_care` (Rich text) — Materials, dimensions, or care instructions.
  * `custom.warranty_summary` (Single-line text) — Only when backed by verified manufacturer/merchant terms.
* **Collection Metafields:**
  * `custom.editorial_intro` (Rich text) — Optional category buying guide copy.

## 4. Platform & App Boundaries (Modules 08, 09, 14, 15, 16, 17, 19, 25, 26)
* **Checkout (Module 08):** Checkout pages and payment collection are managed exclusively by Shopify. Configure logo, typography, and accent colors in **Settings → Checkout → Customize** (Checkout Extensibility extensions depend on Shopify plan).
* **Customer Accounts (Module 09):** Choose **New customer accounts** (passwordless one-time code, hosted by Shopify) or **Legacy customer accounts** in **Settings → Customer accounts**. Legacy Liquid templates are provided in `theme/templates/customers/`.
* **Reviews & Q&A (Module 14) / Loyalty (Module 17) / Order Tracking (Module 15):** Install your chosen Shopify App Store provider and insert its **App Block** into `main-product.liquid`, `loyalty-overview.liquid`, or `order-tracking-info.liquid`.
* **Wishlist & Compare (Module 10):** Built-in guest wishlist/compare uses browser `localStorage` and explicitly informs visitors that items are stored on the current browser. Upgrade to a Wishlist app for cross-device account sync.
* **Markets & Localization (Module 19):** Configure countries, currencies, and translations in **Shopify Admin → Settings → Markets** and **Translate & Adapt**.
* **Privacy & Consent (Module 25):** Configure region-specific cookie consent in **Shopify Admin → Settings → Customer privacy**, and optionally enable the theme consent banner in **Theme Settings → Privacy, Consent & Analytics**.

## 5. Pre-Launch Checklist & Rollback Plan (Module 31)
* **Rollback:** Keep your previous live theme intact in **Online Store → Themes** so you can re-publish in one click if any issue appears.
* **Pre-launch checks:**
  - [ ] Replace all `DEMO —` products, placeholder copy, and placeholder SVG slots with real commercial products and licensed photography.
  - [ ] Disable `Demo content / preview mode` in Theme Settings.
  - [ ] Publish verified Privacy, Terms, Refund, and Shipping policies in Shopify Admin.
  - [ ] Verify `Canadiannasirali@gmail.com` (and optional WhatsApp number if used) in Theme Settings.
  - [ ] Test a real Shopify checkout order using Shopify Bogus Gateway or test mode.
  - [ ] Verify mobile navigation, filter drawer, cart drawer, and predictive search across 320px–1440px viewports.
