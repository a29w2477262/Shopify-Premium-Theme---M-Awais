# ZUPLEX MART — ENHANCED SHOPIFY OS 2.0 MASTER CONTROL PROMPT (v2.0)

**Project:** Zuplex Mart (`https://ZuplexMart.shop`)  
**Platform:** Shopify Online Store 2.0 (OS 2.0)  
**Primary Contact:** `Canadiannasirali@gmail.com`  

---

## Why This Enhanced Prompt Exists (Audit of v1 Prompt Pack)
Inspecting the original 64-file prompt library revealed four structural issues that caused ambiguity and missing production files:
1. **Boilerplate Padding:** Each ~29.8k-char prompt repeated the same 15 engineering controls and 15 rules three times across Workstreams 1–3 instead of specifying concrete Shopify files, Liquid objects, and acceptance criteria.
2. **Missing Required Shopify Templates:** The original specs omitted `layout/password.liquid`, `templates/password.json`, `templates/customers/order.liquid`, `templates/customers/addresses.liquid`, `templates/customers/reset_password.liquid`, and `templates/customers/activate_account.liquid`, as well as password recovery (`recover_customer_password`) and guest checkout handling.
3. **Missing Liquid/Schema Edge Cases:** No explicit contracts were stated for `filter.type == 'price_range'`, `unit_price_measurement`, `store_availabilities` pickup, chained filter bugs (such as `'now' | date: '%Y'` inside `| t:`), `noindex` meta tags on search/filtered pages, or consent-gated pixel loading.
4. **Missing Verification Gates:** No automated checks were defined for missing `locales/en.default.json` keys, `t:...` schema translation validation, or responsive `<img srcset>` sizing.

---

## Authoritative Engineering Contract (Use Across All 32 Modules)
1. **Native Shopify OS 2.0 First:** Use JSON templates, section groups (`header-group.json`, `footer-group.json`), sections with valid `{% schema %}` presets/limits, snippets, and `locales/en.default.json`.
2. **Zero Invented Backend or Claims:** Never fabricate checkout/payment forms, reviews, countdowns, stock scarcity, addresses, phone numbers, or Admin API tokens in theme code.
3. **Required File & Locale Completeness:** Every `t:` key in `settings_schema.json`, section groups, and `| t` filter calls must exist in `locales/en.default.json`. Every standard Shopify template (`index`, `collection`, `list-collections`, `product`, `search`, `cart`, `page`, `blog`, `article`, `404`, `gift_card`, `password`, and all `customers/*` templates) must be present and valid.
4. **Performance, A11y & Anti-AI Visual Standard:**
   - Responsive `srcset`/`sizes` images with `fetchpriority="high"` on LCP hero/PDP media and `loading="lazy"` below the fold.
   - Keyboard-trapped drawers/modals, `44px` minimum touch targets, `prefers-reduced-motion: reduce`, ARIA live status announcements, and zero horizontal overflow from `320px` to `1600px+`.
   - Editorial hierarchy, warm neutral surfaces, hairline borders, and zero generic AI gradients, glassmorphism, or decorative clutter.
5. **Verification Gate:** Validate 100% JSON & `{% schema %}` syntax, 100% `en.default.json` key resolution, `shopify theme check`, and full-route rendering on an unpublished theme before any production publish.
