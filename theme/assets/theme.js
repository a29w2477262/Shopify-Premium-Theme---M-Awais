/* ==========================================================================
   ZUPLEX MART — THEME JAVASCRIPT (Progressive Enhancement, Zero Dependencies)
   Modules: Header/Drawer, Predictive Search, Cart AJAX, Quick View, Variants,
   Wishlist/Compare/Recently Viewed (local browser storage), Consent & Markets.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    wishlist: 'zuplex_wishlist_v1',
    compare: 'zuplex_compare_v1',
    recent: 'zuplex_recently_viewed_v1',
    consent: 'zuplex_consent_v1',
    announcement: 'zuplex_announcement_dismissed'
  };

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota / private browsing restrictions
    }
  }

  function formatMoney(cents) {
    const num = Number(cents || 0) / 100;
    const currency = window.ZUPLEX_CONFIG?.currency || 'USD';
    try {
      return new Intl.NumberFormat(document.documentElement.lang || 'en', {
        style: 'currency',
        currency
      }).format(num);
    } catch {
      return '$' + num.toFixed(2);
    }
  }

  function announce(message) {
    const region = document.getElementById('zm-live-region');
    if (region) {
      region.textContent = '';
      window.setTimeout(() => {
        region.textContent = message;
      }, 25);
    }
  }

  /* --------------------------------------------------------------------------
     Drawers & Modals (Focus Trap, Escape, Restore Focus)
     -------------------------------------------------------------------------- */
  let activeOverlay = null;
  let lastTrigger = null;

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openOverlay(id, triggerEl) {
    const el = document.getElementById(id);
    const backdrop = document.getElementById('zm-backdrop');
    if (!el) return;
    if (activeOverlay && activeOverlay !== el) {
      closeOverlays();
    }
    lastTrigger = triggerEl || document.activeElement;
    el.hidden = false;
    if (backdrop) backdrop.hidden = false;
    activeOverlay = el;
    document.body.style.overflow = 'hidden';
    const focusables = getFocusable(el);
    if (focusables.length > 0) {
      focusables[0].focus();
    }
  }

  function closeOverlays() {
    document.querySelectorAll('.zm-drawer, .zm-modal').forEach((el) => {
      el.hidden = true;
    });
    const backdrop = document.getElementById('zm-backdrop');
    if (backdrop) backdrop.hidden = true;
    document.body.style.overflow = '';
    activeOverlay = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-zm-open]');
    if (opener) {
      e.preventDefault();
      const targetId = opener.getAttribute('data-zm-open');
      openOverlay(targetId, opener);
      if (targetId === 'zm-cart-drawer') {
        refreshCartDrawer();
      }
      return;
    }

    if (e.target.closest('[data-zm-close]') || e.target.id === 'zm-backdrop') {
      e.preventDefault();
      closeOverlays();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!activeOverlay) return;
    if (e.key === 'Escape') {
      closeOverlays();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusable(activeOverlay);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* --------------------------------------------------------------------------
     Announcement Bar Dismissal
     -------------------------------------------------------------------------- */
  function initAnnouncementBar() {
    const bar = document.querySelector('[data-zm-announcement]');
    if (!bar) return;
    try {
      if (window.sessionStorage.getItem(STORAGE_KEYS.announcement) === '1') {
        bar.hidden = true;
      }
    } catch {
      // ignore
    }
    const closeBtn = bar.querySelector('[data-zm-announcement-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        bar.hidden = true;
        try {
          window.sessionStorage.setItem(STORAGE_KEYS.announcement, '1');
        } catch {
          // ignore
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     AJAX Cart & Cart Drawer Synchronization
     -------------------------------------------------------------------------- */
  async function refreshCartDrawer() {
    const body = document.getElementById('zm-cart-drawer-body');
    const footer = document.getElementById('zm-cart-drawer-footer');
    const countBadges = document.querySelectorAll('[data-zm-cart-count]');

    try {
      const res = await fetch('/cart.js', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Cart fetch failed');
      const cart = await res.json();

      countBadges.forEach((badge) => {
        badge.textContent = String(cart.item_count || 0);
      });

      if (!body || !footer) return;

      if (!cart.items || cart.items.length === 0) {
        body.innerHTML =
          '<div class="zm-empty-state" style="text-align:center;padding:32px 0;">' +
          '<p style="font-weight:600;margin-bottom:8px;">Your cart is currently empty</p>' +
          '<p class="zm-muted" style="font-size:14px;margin-bottom:20px;">Explore our catalog to find everyday essentials.</p>' +
          '<a href="/collections/all" class="zm-btn zm-btn--primary">Continue shopping</a>' +
          '</div>';
        footer.hidden = true;
        return;
      }

      const threshold = Number(window.ZUPLEX_CONFIG?.freeShippingThreshold || 0) * 100;
      let shippingHtml = '';
      if (threshold > 0) {
        const remaining = threshold - cart.total_price;
        if (remaining > 0) {
          shippingHtml = `<div class="zm-badge" style="width:100%;justify-content:center;padding:8px 10px;margin-bottom:12px;">Add ${formatMoney(remaining)} more for free shipping</div>`;
        } else {
          shippingHtml = `<div class="zm-badge" style="width:100%;justify-content:center;padding:8px 10px;margin-bottom:12px;border-color:var(--zm-success);color:var(--zm-success);">Eligible for free shipping</div>`;
        }
      }

      const itemsHtml = cart.items
        .map((item, idx) => {
          const line = idx + 1;
          const imgHtml = item.image
            ? `<img src="${item.image}" alt="${escapeHtml(item.title)}" width="76" height="92" style="width:100%;height:100%;object-fit:cover;">`
            : `<div class="zm-placeholder-svg" style="padding:8px;font-size:10px;">No image</div>`;
          const variantText =
            item.variant_title && item.variant_title !== 'Default Title'
              ? `<div class="zm-muted" style="font-size:12px;">${escapeHtml(item.variant_title)}</div>`
              : '';
          return `
            <div class="zm-cart-item">
              <div class="zm-cart-item__img">${imgHtml}</div>
              <div>
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                  <a href="${item.url}" style="font-weight:600;font-size:14px;text-decoration:none;">${escapeHtml(item.product_title)}</a>
                  <span style="font-weight:600;font-size:14px;">${formatMoney(item.final_line_price)}</span>
                </div>
                ${variantText}
                <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;">
                  <div class="zm-qty">
                    <button type="button" aria-label="Decrease quantity" data-zm-cart-qty="${line}" data-qty="${item.quantity - 1}">−</button>
                    <input type="number" min="0" value="${item.quantity}" aria-label="Quantity" data-zm-cart-input="${line}">
                    <button type="button" aria-label="Increase quantity" data-zm-cart-qty="${line}" data-qty="${item.quantity + 1}">+</button>
                  </div>
                  <button type="button" class="zm-btn zm-btn--ghost zm-btn--sm" data-zm-cart-qty="${line}" data-qty="0">Remove</button>
                </div>
              </div>
            </div>`;
        })
        .join('');

      body.innerHTML = shippingHtml + itemsHtml;
      footer.hidden = false;
      const subtotalEl = document.getElementById('zm-cart-drawer-subtotal');
      if (subtotalEl) subtotalEl.textContent = formatMoney(cart.total_price);
      const noteEl = document.getElementById('zm-drawer-note');
      if (noteEl && typeof cart.note === 'string') noteEl.value = cart.note;
    } catch {
      if (body) {
        body.innerHTML = '<p class="zm-muted">Unable to load cart. Please refresh the page.</p>';
      }
    }
  }

  async function updateCartLine(line, quantity) {
    try {
      const res = await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: Number(line), quantity: Math.max(0, Number(quantity)) })
      });
      if (!res.ok) throw new Error('Update failed');
      await refreshCartDrawer();
      announce('Cart updated');
    } catch {
      announce('Unable to update cart');
    }
  }

  document.addEventListener('click', (e) => {
    const qtyBtn = e.target.closest('[data-zm-cart-qty]');
    if (qtyBtn) {
      updateCartLine(qtyBtn.getAttribute('data-zm-cart-qty'), qtyBtn.getAttribute('data-qty'));
    }
  });

  document.addEventListener('change', (e) => {
    const qtyInput = e.target.closest('[data-zm-cart-input]');
    if (qtyInput) {
      updateCartLine(qtyInput.getAttribute('data-zm-cart-input'), qtyInput.value);
      return;
    }

    const noteInput = e.target.closest('[data-zm-cart-note]');
    if (noteInput) {
      fetch('/cart/update.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ note: noteInput.value })
      }).catch(() => {});
    }
  });

  /* Intercept Add-to-Cart Forms */
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('form[data-zm-product-form]');
    if (!form) return;
    if (window.ZUPLEX_CONFIG?.cartType === 'page') return;

    e.preventDefault();
    const submitBtn = form.querySelector('[type="submit"]');
    const statusEl = form.querySelector('[data-zm-form-status]');
    const formData = new FormData(form);

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.dataset.originalText = submitBtn.textContent || 'Add to cart';
      submitBtn.textContent = 'Adding...';
    }
    if (statusEl) statusEl.textContent = '';

    try {
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.description || 'Could not add item to cart');
      }
      await refreshCartDrawer();
      openOverlay('zm-cart-drawer', submitBtn);
      announce('Item added to cart');
    } catch (err) {
      if (statusEl) statusEl.textContent = err.message || 'Unable to add item';
      announce(err.message || 'Unable to add item');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.dataset.originalText || 'Add to cart';
      }
    }
  });

  /* --------------------------------------------------------------------------
     Product Variant Selection (PDP & Quick View)
     -------------------------------------------------------------------------- */
  function initVariantSelectors() {
    document.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-zm-option-pill]');
      if (!pill) return;
      const group = pill.closest('[data-zm-option-group]');
      const container = pill.closest('[data-zm-variant-container]');
      if (!group || !container) return;

      group.querySelectorAll('[data-zm-option-pill]').forEach((btn) => {
        btn.setAttribute('aria-checked', 'false');
        btn.classList.remove('is-selected');
      });
      pill.setAttribute('aria-checked', 'true');
      pill.classList.add('is-selected');
      updateSelectedVariant(container);
    });
  }

  function updateSelectedVariant(container) {
    const jsonEl = container.querySelector('script[data-zm-variants-json]');
    if (!jsonEl) return;
    let variants = [];
    try {
      variants = JSON.parse(jsonEl.textContent || '[]');
    } catch {
      return;
    }

    const selectedOptions = Array.from(container.querySelectorAll('[data-zm-option-group]')).map(
      (grp) => grp.querySelector('[aria-checked="true"]')?.getAttribute('data-value') || ''
    );

    const matched = variants.find((v) =>
      selectedOptions.every((opt, idx) => !opt || v.options[idx] === opt)
    );

    const idInput = container.querySelector('input[name="id"]');
    const priceEl = container.querySelector('[data-zm-pdp-price]');
    const compareEl = container.querySelector('[data-zm-pdp-compare]');
    const saleBadge = container.querySelector('[data-zm-pdp-sale-badge]');
    const skuEl = container.querySelector('[data-zm-pdp-sku]');
    const availEl = container.querySelector('[data-zm-pdp-availability]');
    const submitBtn = container.querySelector('[data-zm-atc-btn]');
    const stickyBtn = container.querySelector('[data-zm-sticky-atc-btn]');
    const stickyPrice = container.querySelector('[data-zm-sticky-price]');

    if (!matched) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Unavailable';
      }
      if (stickyBtn) {
        stickyBtn.disabled = true;
        stickyBtn.textContent = 'Unavailable';
      }
      if (availEl) {
        availEl.innerHTML = '<span style="color:var(--zm-sale);font-weight:600;">Unavailable</span>';
      }
      return;
    }

    if (idInput) idInput.value = String(matched.id);
    if (priceEl) priceEl.textContent = formatMoney(matched.price);
    if (stickyPrice) stickyPrice.textContent = formatMoney(matched.price);
    if (compareEl) {
      if (matched.compare_at_price && matched.compare_at_price > matched.price) {
        compareEl.textContent = formatMoney(matched.compare_at_price);
        compareEl.hidden = false;
      } else {
        compareEl.hidden = true;
      }
    }
    if (saleBadge) {
      saleBadge.hidden = !(matched.compare_at_price && matched.compare_at_price > matched.price);
    }
    if (skuEl) skuEl.textContent = matched.sku || '—';
    if (availEl) {
      availEl.innerHTML = matched.available
        ? '<span style="color:var(--zm-success);font-weight:600;">In stock</span>'
        : '<span style="color:var(--zm-sale);font-weight:600;">Currently out of stock</span>';
    }
    if (submitBtn) {
      submitBtn.disabled = !matched.available;
      submitBtn.textContent = matched.available ? 'Add to cart' : 'Sold out';
    }
    if (stickyBtn) {
      stickyBtn.disabled = !matched.available;
      stickyBtn.textContent = matched.available ? 'Add to cart' : 'Sold out';
    }

    if (matched.featured_image?.src) {
      const mainImg = container.querySelector('[data-zm-gallery-main]');
      if (mainImg) mainImg.src = matched.featured_image.src;
    }

    if (window.location.pathname.startsWith('/products/') && !container.closest('#zm-quick-view-modal')) {
      const url = new URL(window.location.href);
      url.searchParams.set('variant', String(matched.id));
      window.history.replaceState({}, '', url.toString());
    }
  }

  /* --------------------------------------------------------------------------
     Quick View Modal
     -------------------------------------------------------------------------- */
  document.addEventListener('click', async (e) => {
    const trigger = e.target.closest('[data-zm-quick-view]');
    if (!trigger) return;
    e.preventDefault();
    const handle = trigger.getAttribute('data-zm-quick-view');
    const container = document.getElementById('zm-quick-view-body');
    if (!handle || !container) return;

    container.innerHTML = '<p class="zm-muted">Loading product details...</p>';
    openOverlay('zm-quick-view-modal', trigger);

    try {
      const res = await fetch(`/products/${encodeURIComponent(handle)}.js`);
      if (!res.ok) throw new Error('Product not found');
      const product = await res.json();
      const firstVariant = product.variants?.[0];
      const imgHtml = product.featured_image
        ? `<img src="${product.featured_image}" alt="${escapeHtml(product.title)}" style="width:100%;height:100%;object-fit:cover;">`
        : `<div class="zm-placeholder-svg"><span>No product image</span></div>`;

      const optionsHtml = (product.options || [])
        .map((opt, optIdx) => {
          if (opt.name === 'Title' && opt.values?.length === 1 && opt.values[0] === 'Default Title') {
            return '';
          }
          const pills = (opt.values || [])
            .map(
              (val, valIdx) =>
                `<button type="button" class="zm-option-pill ${valIdx === 0 ? 'is-selected' : ''}" role="radio" aria-checked="${valIdx === 0 ? 'true' : 'false'}" data-zm-option-pill data-value="${escapeHtml(val)}">${escapeHtml(val)}</button>`
            )
            .join('');
          return `
            <div style="margin-bottom:14px;" data-zm-option-group data-option-index="${optIdx}">
              <div class="zm-label" style="margin-bottom:6px;">${escapeHtml(opt.name)}</div>
              <div class="zm-option-pills" role="radiogroup">${pills}</div>
            </div>`;
        })
        .join('');

      container.innerHTML = `
        <div class="zm-pdp" data-zm-variant-container>
          <div class="zm-pdp__main-media">${imgHtml}</div>
          <div>
            ${product.vendor ? `<p class="zm-eyebrow">${escapeHtml(product.vendor)}</p>` : ''}
            <h2 class="zm-h3" style="margin-bottom:8px;">${escapeHtml(product.title)}</h2>
            <div class="zm-price" style="font-size:18px;margin-bottom:16px;" data-zm-pdp-price>${formatMoney(firstVariant?.price ?? product.price)}</div>
            <p class="zm-muted" style="font-size:14px;margin-bottom:16px;">${stripHtml(product.description || '').slice(0, 220)}</p>
            <form method="post" action="/cart/add" data-zm-product-form>
              <input type="hidden" name="id" value="${firstVariant?.id || ''}">
              ${optionsHtml}
              <div style="display:flex;gap:10px;align-items:center;margin-top:16px;">
                <input type="number" name="quantity" value="1" min="1" class="zm-input" style="width:84px;" aria-label="Quantity">
                <button type="submit" class="zm-btn zm-btn--primary" style="flex:1;" data-zm-atc-btn ${firstVariant?.available ? '' : 'disabled'}>${firstVariant?.available ? 'Add to cart' : 'Sold out'}</button>
              </div>
              <p class="zm-muted" style="font-size:13px;margin-top:8px;" data-zm-form-status></p>
            </form>
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--zm-border);">
              <a href="${product.url}" class="zm-link-arrow">View full product details</a>
            </div>
          </div>
          <script type="application/json" data-zm-variants-json>${JSON.stringify(product.variants || [])}</script>
        </div>`;
    } catch {
      container.innerHTML = '<p class="zm-muted">Unable to load quick view. Please open the full product page.</p>';
    }
  });

  /* --------------------------------------------------------------------------
     Predictive Search
     -------------------------------------------------------------------------- */
  function initPredictiveSearch() {
    const input = document.getElementById('zm-predictive-input');
    const resultsEl = document.getElementById('zm-predictive-results');
    if (!input || !resultsEl) return;

    let timer = null;
    input.addEventListener('input', () => {
      window.clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) {
        resultsEl.innerHTML = '';
        return;
      }
      timer = window.setTimeout(async () => {
        try {
          const res = await fetch(
            `/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product,collection,page,article&resources[limit]=6`
          );
          if (!res.ok) return;
          const data = await res.json();
          const resources = data.resources?.results || {};
          const products = resources.products || [];
          const collections = resources.collections || [];
          const pages = resources.pages || [];

          if (products.length === 0 && collections.length === 0 && pages.length === 0) {
            resultsEl.innerHTML = `<div class="zm-predictive-panel"><p class="zm-muted">No matching results for "${escapeHtml(q)}".</p></div>`;
            return;
          }

          let html = '<div class="zm-predictive-panel">';
          if (products.length > 0) {
            html += '<p class="zm-eyebrow">Products</p><ul style="list-style:none;margin:0 0 14px;padding:0;display:grid;gap:8px;">';
            html += products
              .map(
                (p) =>
                  `<li><a href="${p.url}" style="display:flex;justify-content:space-between;gap:12px;text-decoration:none;padding:6px 0;"><span>${escapeHtml(p.title)}</span><span style="font-weight:600;">${formatMoney(p.price)}</span></a></li>`
              )
              .join('');
            html += '</ul>';
          }
          if (collections.length > 0) {
            html += '<p class="zm-eyebrow">Collections</p><ul style="list-style:none;margin:0 0 14px;padding:0;display:flex;flex-wrap:wrap;gap:8px;">';
            html += collections
              .map((c) => `<li><a href="${c.url}" class="zm-badge" style="text-decoration:none;">${escapeHtml(c.title)}</a></li>`)
              .join('');
            html += '</ul>';
          }
          html += `<a href="/search?q=${encodeURIComponent(q)}" class="zm-link-arrow">View all search results</a></div>`;
          resultsEl.innerHTML = html;
        } catch {
          // Graceful fallback to standard form submit
        }
      }, 220);
    });
  }

  /* --------------------------------------------------------------------------
     Wishlist, Compare & Recently Viewed (Guest Browser Storage)
     -------------------------------------------------------------------------- */
  function syncWishlistButtons() {
    const list = readStorage(STORAGE_KEYS.wishlist, []);
    document.querySelectorAll('[data-zm-wishlist-toggle]').forEach((btn) => {
      const handle = btn.getAttribute('data-zm-wishlist-toggle');
      const saved = list.some((item) => item.handle === handle);
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
    });
    document.querySelectorAll('[data-zm-wishlist-count]').forEach((el) => {
      el.textContent = String(list.length);
    });
  }

  function syncCompareButtons() {
    const list = readStorage(STORAGE_KEYS.compare, []);
    document.querySelectorAll('[data-zm-compare-toggle]').forEach((btn) => {
      const handle = btn.getAttribute('data-zm-compare-toggle');
      const saved = list.some((item) => item.handle === handle);
      btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
    });
  }

  document.addEventListener('click', (e) => {
    const wBtn = e.target.closest('[data-zm-wishlist-toggle]');
    if (wBtn) {
      e.preventDefault();
      const item = extractCardProduct(wBtn);
      let list = readStorage(STORAGE_KEYS.wishlist, []);
      const exists = list.some((x) => x.handle === item.handle);
      list = exists ? list.filter((x) => x.handle !== item.handle) : [item, ...list];
      writeStorage(STORAGE_KEYS.wishlist, list);
      syncWishlistButtons();
      renderSavedPageLists();
      announce(exists ? 'Removed from saved items' : 'Saved to browser wishlist');
      return;
    }

    const cBtn = e.target.closest('[data-zm-compare-toggle]');
    if (cBtn) {
      e.preventDefault();
      const item = extractCardProduct(cBtn);
      let list = readStorage(STORAGE_KEYS.compare, []);
      const exists = list.some((x) => x.handle === item.handle);
      if (exists) {
        list = list.filter((x) => x.handle !== item.handle);
      } else {
        if (list.length >= 4) list = list.slice(0, 3);
        list.push(item);
      }
      writeStorage(STORAGE_KEYS.compare, list);
      syncCompareButtons();
      renderSavedPageLists();
      announce(exists ? 'Removed from compare' : 'Added to compare');
    }
  });

  function extractCardProduct(btn) {
    return {
      handle: btn.getAttribute('data-zm-wishlist-toggle') || btn.getAttribute('data-zm-compare-toggle') || '',
      title: btn.getAttribute('data-title') || 'Product',
      price: btn.getAttribute('data-price') || '',
      vendor: btn.getAttribute('data-vendor') || '',
      type: btn.getAttribute('data-type') || '',
      url: btn.getAttribute('data-url') || '#',
      available: btn.getAttribute('data-available') !== 'false'
    };
  }

  function trackRecentlyViewed() {
    const pdpEl = document.querySelector('[data-zm-track-recent]');
    if (!pdpEl) return;
    try {
      const item = JSON.parse(pdpEl.getAttribute('data-zm-track-recent') || '{}');
      if (!item.handle) return;
      let list = readStorage(STORAGE_KEYS.recent, []);
      list = [item, ...list.filter((x) => x.handle !== item.handle)].slice(0, 8);
      writeStorage(STORAGE_KEYS.recent, list);
    } catch {
      // ignore
    }
  }

  function renderSavedPageLists() {
    const wishlistGrid = document.getElementById('zm-wishlist-grid');
    if (wishlistGrid) {
      const list = readStorage(STORAGE_KEYS.wishlist, []);
      if (list.length === 0) {
        wishlistGrid.innerHTML = '<p class="zm-muted">No saved items yet. Click the heart icon on any product to save it on this browser.</p>';
      } else {
        wishlistGrid.innerHTML = list
          .map(
            (p) => `
          <article class="zm-card">
            <div class="zm-card__body">
              ${p.vendor ? `<span class="zm-card__vendor">${escapeHtml(p.vendor)}</span>` : ''}
              <h3 class="zm-card__title"><a href="${p.url}">${escapeHtml(p.title)}</a></h3>
              <div class="zm-price">${escapeHtml(p.price)}</div>
              <div class="zm-card__actions">
                <a href="${p.url}" class="zm-btn zm-btn--primary zm-btn--sm" style="flex:1;">View product</a>
                <button type="button" class="zm-btn zm-btn--secondary zm-btn--sm" data-zm-wishlist-toggle="${escapeHtml(p.handle)}">Remove</button>
              </div>
            </div>
          </article>`
          )
          .join('');
      }
    }

    const compareMount = document.getElementById('zm-compare-table');
    if (compareMount) {
      const list = readStorage(STORAGE_KEYS.compare, []);
      if (list.length === 0) {
        compareMount.innerHTML = '<p class="zm-muted">Select up to 4 products using Compare to inspect them side by side.</p>';
      } else {
        compareMount.innerHTML = `
          <div class="zm-table-wrap">
            <table class="zm-table">
              <thead>
                <tr>
                  <th>Attribute</th>
                  ${list.map((p) => `<th><a href="${p.url}">${escapeHtml(p.title)}</a></th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr><td>Brand</td>${list.map((p) => `<td>${escapeHtml(p.vendor || '—')}</td>`).join('')}</tr>
                <tr><td>Category</td>${list.map((p) => `<td>${escapeHtml(p.type || '—')}</td>`).join('')}</tr>
                <tr><td>Price</td>${list.map((p) => `<td>${escapeHtml(p.price || '—')}</td>`).join('')}</tr>
                <tr><td>Availability</td>${list.map((p) => `<td>${p.available ? 'Available' : 'Sold out'}</td>`).join('')}</tr>
                <tr><td>Action</td>${list.map((p) => `<td><button type="button" class="zm-btn zm-btn--ghost zm-btn--sm" data-zm-compare-toggle="${escapeHtml(p.handle)}">Remove</button></td>`).join('')}</tr>
              </tbody>
            </table>
          </div>`;
      }
    }

    const recentMount = document.getElementById('zm-recently-viewed-grid');
    if (recentMount) {
      const list = readStorage(STORAGE_KEYS.recent, []);
      if (list.length === 0) {
        recentMount.innerHTML = '<p class="zm-muted">Products you view will appear here.</p>';
      } else {
        recentMount.innerHTML = list
          .map(
            (p) => `
          <article class="zm-card">
            <div class="zm-card__body">
              ${p.vendor ? `<span class="zm-card__vendor">${escapeHtml(p.vendor)}</span>` : ''}
              <h3 class="zm-card__title"><a href="${p.url}">${escapeHtml(p.title)}</a></h3>
              <div class="zm-price">${escapeHtml(p.price)}</div>
              <div class="zm-card__actions">
                <a href="${p.url}" class="zm-btn zm-btn--secondary zm-btn--sm zm-btn--full">View</a>
              </div>
            </div>
          </article>`
          )
          .join('');
      }
    }
  }

  /* --------------------------------------------------------------------------
     Privacy Consent Banner
     -------------------------------------------------------------------------- */
  function initConsentBanner() {
    const banner = document.getElementById('zm-consent-banner');
    if (!banner) return;
    const saved = readStorage(STORAGE_KEYS.consent, null);
    if (!saved) {
      banner.hidden = false;
    }
    banner.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-zm-consent-choice]');
      if (!btn) return;
      const choice = btn.getAttribute('data-zm-consent-choice');
      const accepted = choice === 'accept';
      writeStorage(STORAGE_KEYS.consent, { analytics: accepted, updatedAt: new Date().toISOString() });
      if (window.Shopify?.customerPrivacy?.setTrackingConsent) {
        window.Shopify.customerPrivacy.setTrackingConsent({ analytics: accepted, marketing: accepted }, () => {});
      }
      banner.hidden = true;
      announce('Privacy preferences saved');
      if (accepted) initConsentGatedAnalytics();
    });
  }

  function initConsentGatedAnalytics() {
    const cfg = window.ZUPLEX_CONFIG || {};
    const saved = readStorage(STORAGE_KEYS.consent, null);
    const shopifyAllowed =
      typeof window.Shopify?.customerPrivacy?.analyticsProcessingAllowed === 'function'
        ? window.Shopify.customerPrivacy.analyticsProcessingAllowed()
        : null;
    const consented = shopifyAllowed !== null ? shopifyAllowed : Boolean(saved?.analytics) || !cfg.consentBannerEnabled;
    if (!consented) return;

    if (cfg.ga4Id && !document.getElementById('zm-ga4-script')) {
      const s = document.createElement('script');
      s.id = 'zm-ga4-script';
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4Id)}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', cfg.ga4Id);
    }
  }

  document.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-zm-copy-link]');
    if (copyBtn) {
      e.preventDefault();
      const url = copyBtn.getAttribute('data-zm-copy-link') || window.location.href;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        }
        const label = copyBtn.querySelector('span');
        if (label) {
          const prev = label.textContent;
          label.textContent = 'Link copied';
          window.setTimeout(() => { label.textContent = prev || 'Share'; }, 1800);
        }
        announce('Link copied');
      } catch {
        // ignore clipboard denial
      }
      return;
    }

    const thumb = e.target.closest('[data-zm-gallery-thumb]');
    if (!thumb) return;
    const gallery = thumb.closest('[data-zm-gallery]');
    const mainImg = gallery?.querySelector('[data-zm-gallery-main]');
    const newSrc = thumb.getAttribute('data-src');
    if (mainImg && newSrc) {
      mainImg.src = newSrc;
      gallery.querySelectorAll('[data-zm-gallery-thumb]').forEach((t) => t.setAttribute('aria-current', 'false'));
      thumb.setAttribute('aria-current', 'true');
    }
  });

  document.addEventListener('change', (e) => {
    const select = e.target.closest('[data-zm-auto-submit]');
    if (select && select.form) {
      select.form.submit();
    }
  });

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  }

  document.addEventListener('DOMContentLoaded', () => {
    initAnnouncementBar();
    initVariantSelectors();
    initPredictiveSearch();
    trackRecentlyViewed();
    syncWishlistButtons();
    syncCompareButtons();
    renderSavedPageLists();
    initConsentBanner();
    initConsentGatedAnalytics();
  });
})();
