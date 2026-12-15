import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Liquid, TagToken, Context, TopLevelToken, Template, Emitter, Tag } from 'liquidjs';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const ROOT_DIR = process.cwd();
const THEME_DIR = path.join(ROOT_DIR, 'theme');

interface DemoVariant {
  id: number;
  title: string;
  price: number;
  compare_at_price: number | null;
  sku: string;
  available: boolean;
  options: string[];
}

interface DemoProduct {
  id: number;
  handle: string;
  title: string;
  description: string;
  vendor: string;
  type: string;
  tags: string[];
  url: string;
  price: number;
  compare_at_price: number | null;
  available: boolean;
  featured_image: string | null;
  featured_media: unknown;
  media: unknown[];
  has_only_default_variant: boolean;
  options: Array<{ name: string; values: string[] }>;
  options_with_values: Array<{ name: string; selected_value: string; values: string[] }>;
  variants: DemoVariant[];
  selected_or_first_available_variant: DemoVariant;
}

interface DemoCollection {
  handle: string;
  title: string;
  description: string;
  url: string;
  image: unknown;
  products: DemoProduct[];
  products_count: number;
  sort_by: string;
  default_sort_by: string;
  sort_options: Array<{ value: string; name: string }>;
  filters: Array<{
    label: string;
    values: Array<{ param_name: string; value: string; label: string; count: number; active: boolean }>;
  }>;
}

interface CartItem {
  key: string;
  id: number;
  product_id: number;
  product_title: string;
  title: string;
  variant_title: string;
  quantity: number;
  price: number;
  final_line_price: number;
  url: string;
  url_to_remove: string;
  image: string | null;
  product: DemoProduct;
  variant: DemoVariant;
}

function readJson<T>(filePath: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

const LOCALES = readJson<Record<string, unknown>>(path.join(THEME_DIR, 'locales', 'en.default.json'), {});
const SETTINGS_DATA = readJson<{ current?: Record<string, unknown> }>(
  path.join(THEME_DIR, 'config', 'settings_data.json'),
  { current: {} }
);

function getNestedLocale(obj: unknown, keyPath: string): string {
  const parts = keyPath.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return keyPath;
    }
  }
  return typeof cur === 'string' ? cur : keyPath;
}

// Demo catalog derived directly from ZuplexMart_Demo_Products_Import.csv
// Variant Inventory Tracker is blank in CSV -> Shopify treats items as available unless tracked.
const DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: 1001,
    handle: 'sample-wireless-headphones',
    title: 'DEMO — Wireless Over-Ear Headphones',
    description: '<p>Sample demo listing. Replace all copy, specifications, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Audio',
    tags: ['demo', 'sample', 'electronics', 'audio'],
    url: '/products/sample-wireless-headphones',
    price: 7900,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Color', values: ['Black'] }],
    options_with_values: [{ name: 'Color', selected_value: 'Black', values: ['Black'] }],
    variants: [{ id: 100101, title: 'Black', price: 7900, compare_at_price: null, sku: 'ZM-DEMO-AUD-001', available: true, options: ['Black'] }],
    selected_or_first_available_variant: { id: 100101, title: 'Black', price: 7900, compare_at_price: null, sku: 'ZM-DEMO-AUD-001', available: true, options: ['Black'] }
  },
  {
    id: 1002,
    handle: 'sample-cotton-tshirt',
    title: 'DEMO — Everyday Cotton T-Shirt',
    description: '<p>Sample demo listing. Replace all copy, size information, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Clothing',
    tags: ['demo', 'sample', 'fashion', 'apparel'],
    url: '/products/sample-cotton-tshirt',
    price: 1900,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Size', values: ['M'] }],
    options_with_values: [{ name: 'Size', selected_value: 'M', values: ['M'] }],
    variants: [{ id: 100201, title: 'M', price: 1900, compare_at_price: null, sku: 'ZM-DEMO-APP-001', available: true, options: ['M'] }],
    selected_or_first_available_variant: { id: 100201, title: 'M', price: 1900, compare_at_price: null, sku: 'ZM-DEMO-APP-001', available: true, options: ['M'] }
  },
  {
    id: 1003,
    handle: 'sample-table-lamp',
    title: 'DEMO — Minimal Table Lamp',
    description: '<p>Sample demo listing. Replace all copy, dimensions, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Home Lighting',
    tags: ['demo', 'sample', 'home', 'lighting'],
    url: '/products/sample-table-lamp',
    price: 3900,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Color', values: ['Warm White'] }],
    options_with_values: [{ name: 'Color', selected_value: 'Warm White', values: ['Warm White'] }],
    variants: [{ id: 100301, title: 'Warm White', price: 3900, compare_at_price: null, sku: 'ZM-DEMO-HOM-001', available: true, options: ['Warm White'] }],
    selected_or_first_available_variant: { id: 100301, title: 'Warm White', price: 3900, compare_at_price: null, sku: 'ZM-DEMO-HOM-001', available: true, options: ['Warm White'] }
  },
  {
    id: 1004,
    handle: 'sample-skincare-set',
    title: 'DEMO — Daily Skincare Set',
    description: '<p>Sample demo listing. Replace all copy, ingredients, compliance details, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Beauty Set',
    tags: ['demo', 'sample', 'beauty', 'personal-care'],
    url: '/products/sample-skincare-set',
    price: 2900,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Set', values: ['Starter'] }],
    options_with_values: [{ name: 'Set', selected_value: 'Starter', values: ['Starter'] }],
    variants: [{ id: 100401, title: 'Starter', price: 2900, compare_at_price: null, sku: 'ZM-DEMO-BEA-001', available: true, options: ['Starter'] }],
    selected_or_first_available_variant: { id: 100401, title: 'Starter', price: 2900, compare_at_price: null, sku: 'ZM-DEMO-BEA-001', available: true, options: ['Starter'] }
  },
  {
    id: 1005,
    handle: 'sample-yoga-mat',
    title: 'DEMO — Fitness Exercise Mat',
    description: '<p>Sample demo listing. Replace all copy, dimensions, material details, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Fitness Equipment',
    tags: ['demo', 'sample', 'sports', 'fitness'],
    url: '/products/sample-yoga-mat',
    price: 2500,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Color', values: ['Charcoal'] }],
    options_with_values: [{ name: 'Color', selected_value: 'Charcoal', values: ['Charcoal'] }],
    variants: [{ id: 100501, title: 'Charcoal', price: 2500, compare_at_price: null, sku: 'ZM-DEMO-SPT-001', available: true, options: ['Charcoal'] }],
    selected_or_first_available_variant: { id: 100501, title: 'Charcoal', price: 2500, compare_at_price: null, sku: 'ZM-DEMO-SPT-001', available: true, options: ['Charcoal'] }
  },
  {
    id: 1006,
    handle: 'sample-desk-organizer',
    title: 'DEMO — Desktop Organizer',
    description: '<p>Sample demo listing. Replace all copy, dimensions, material details, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Office Accessory',
    tags: ['demo', 'sample', 'office', 'organization'],
    url: '/products/sample-desk-organizer',
    price: 1500,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Style', values: ['Standard'] }],
    options_with_values: [{ name: 'Style', selected_value: 'Standard', values: ['Standard'] }],
    variants: [{ id: 100601, title: 'Standard', price: 1500, compare_at_price: null, sku: 'ZM-DEMO-OFF-001', available: true, options: ['Standard'] }],
    selected_or_first_available_variant: { id: 100601, title: 'Standard', price: 1500, compare_at_price: null, sku: 'ZM-DEMO-OFF-001', available: true, options: ['Standard'] }
  },
  {
    id: 1007,
    handle: 'sample-travel-backpack',
    title: 'DEMO — Everyday Travel Backpack',
    description: '<p>Sample demo listing. Replace all copy, capacity, materials, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Backpack',
    tags: ['demo', 'sample', 'bags', 'travel'],
    url: '/products/sample-travel-backpack',
    price: 4900,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Color', values: ['Navy'] }],
    options_with_values: [{ name: 'Color', selected_value: 'Navy', values: ['Navy'] }],
    variants: [{ id: 100701, title: 'Navy', price: 4900, compare_at_price: null, sku: 'ZM-DEMO-BAG-001', available: true, options: ['Navy'] }],
    selected_or_first_available_variant: { id: 100701, title: 'Navy', price: 4900, compare_at_price: null, sku: 'ZM-DEMO-BAG-001', available: true, options: ['Navy'] }
  },
  {
    id: 1008,
    handle: 'sample-kitchen-storage',
    title: 'DEMO — Kitchen Storage Container Set',
    description: '<p>Sample demo listing. Replace all copy, capacity, food-contact details, images and pricing before publishing.</p>',
    vendor: 'Zuplex Mart Demo',
    type: 'Kitchen Storage',
    tags: ['demo', 'sample', 'kitchen', 'home'],
    url: '/products/sample-kitchen-storage',
    price: 2200,
    compare_at_price: null,
    available: true,
    featured_image: null,
    featured_media: null,
    media: [],
    has_only_default_variant: false,
    options: [{ name: 'Pack', values: ['Set of 3'] }],
    options_with_values: [{ name: 'Pack', selected_value: 'Set of 3', values: ['Set of 3'] }],
    variants: [{ id: 100801, title: 'Set of 3', price: 2200, compare_at_price: null, sku: 'ZM-DEMO-KIT-001', available: true, options: ['Set of 3'] }],
    selected_or_first_available_variant: { id: 100801, title: 'Set of 3', price: 2200, compare_at_price: null, sku: 'ZM-DEMO-KIT-001', available: true, options: ['Set of 3'] }
  }
];

const SORT_OPTIONS = [
  { value: 'manual', name: 'Featured' },
  { value: 'title-ascending', name: 'Alphabetically, A-Z' },
  { value: 'title-descending', name: 'Alphabetically, Z-A' },
  { value: 'price-ascending', name: 'Price, low to high' },
  { value: 'price-descending', name: 'Price, high to low' }
];

const COLLECTION_DEFS = [
  { handle: 'all', title: 'All Products', tag: null, description: 'Browse all sample catalog items across departments.' },
  { handle: 'electronics', title: 'Electronics', tag: 'electronics', description: 'Audio and everyday consumer electronics.' },
  { handle: 'apparel', title: 'Apparel', tag: 'apparel', description: 'Everyday wardrobe staples.' },
  { handle: 'home', title: 'Home', tag: 'home', description: 'Home lighting and living essentials.' },
  { handle: 'beauty', title: 'Beauty', tag: 'beauty', description: 'Personal care and daily skincare.' },
  { handle: 'sports', title: 'Sports & Fitness', tag: 'sports', description: 'Training and fitness essentials.' },
  { handle: 'office', title: 'Office', tag: 'office', description: 'Workspace organization and desk accessories.' },
  { handle: 'bags', title: 'Bags & Travel', tag: 'bags', description: 'Carry goods and travel backpacks.' },
  { handle: 'kitchen', title: 'Kitchen', tag: 'kitchen', description: 'Kitchen storage and dining organization.' }
];

function buildCollectionsMap(products: DemoProduct[], sortBy = 'manual', typeFilter?: string): Record<string, DemoCollection> {
  const map: Record<string, DemoCollection> = {};
  for (const def of COLLECTION_DEFS) {
    let items = def.tag ? products.filter((p) => p.tags.includes(def.tag!)) : [...products];
    if (typeFilter) {
      items = items.filter((p) => p.type.toLowerCase() === typeFilter.toLowerCase());
    }
    if (sortBy === 'title-ascending') items.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'title-descending') items.sort((a, b) => b.title.localeCompare(a.title));
    if (sortBy === 'price-ascending') items.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-descending') items.sort((a, b) => b.price - a.price);

    const uniqueTypes = Array.from(new Set((def.tag ? products.filter((p) => p.tags.includes(def.tag!)) : products).map((p) => p.type)));

    map[def.handle] = {
      handle: def.handle,
      title: def.title,
      description: def.description,
      url: `/collections/${def.handle}`,
      image: null,
      products: items,
      products_count: items.length,
      sort_by: sortBy,
      default_sort_by: 'manual',
      sort_options: SORT_OPTIONS,
      filters: [
        {
          label: 'Category',
          values: uniqueTypes.map((t) => ({
            param_name: 'filter.p.product_type',
            value: t,
            label: t,
            count: products.filter((p) => p.type === t).length,
            active: typeFilter?.toLowerCase() === t.toLowerCase()
          }))
        }
      ]
    };
  }
  return map;
}

// In-memory local preview cart
const cartState: { items: Array<{ variantId: number; quantity: number }>; note: string } = {
  items: [],
  note: ''
};

function getCartPayload() {
  const items: CartItem[] = [];
  let total_price = 0;
  let item_count = 0;

  cartState.items.forEach((entry, idx) => {
    const product = DEMO_PRODUCTS.find((p) => p.variants.some((v) => v.id === entry.variantId));
    const variant = product?.variants.find((v) => v.id === entry.variantId);
    if (!product || !variant) return;
    const linePrice = variant.price * entry.quantity;
    total_price += linePrice;
    item_count += entry.quantity;
    items.push({
      key: `${variant.id}:${idx}`,
      id: variant.id,
      product_id: product.id,
      product_title: product.title,
      title: `${product.title} - ${variant.title}`,
      variant_title: variant.title,
      quantity: entry.quantity,
      price: variant.price,
      final_line_price: linePrice,
      url: product.url,
      url_to_remove: `/cart/change?line=${idx + 1}&quantity=0`,
      image: product.featured_image,
      product,
      variant
    });
  });

  return {
    items,
    item_count,
    total_price,
    note: cartState.note,
    currency: { iso_code: 'USD', symbol: '$' }
  };
}

// Initialize LiquidJS with Shopify-compatible tags & filters
const engine = new Liquid({
  root: THEME_DIR,
  partials: path.join(THEME_DIR, 'snippets'),
  extname: '.liquid',
  strictFilters: false,
  strictVariables: false
});

engine.registerFilter('t', (key: string, ...args: Array<[string, unknown] | Record<string, unknown>>) => {
  const params: Record<string, unknown> = {};
  for (const arg of args) {
    if (Array.isArray(arg) && arg.length === 2) {
      params[String(arg[0])] = arg[1];
    } else if (arg && typeof arg === 'object') {
      Object.assign(params, arg);
    }
  }
  const parts = String(key).split('.');
  let cur: unknown = LOCALES;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) cur = (cur as Record<string, unknown>)[part];
    else { cur = key; break; }
  }
  let str = String(key);
  if (typeof cur === 'string') {
    str = cur;
  } else if (cur && typeof cur === 'object') {
    const obj = cur as Record<string, string>;
    const count = Number(params.count ?? 0);
    if (count === 0 && obj.zero) str = obj.zero;
    else if (count === 1 && obj.one) str = obj.one;
    else str = obj.other || obj.one || String(key);
  }
  for (const [k, v] of Object.entries(params)) {
    str = str.replace(new RegExp(`\\{\\{\\s*${k}\\s*\\}\\}`, 'g'), String(v ?? ''));
  }
  return str;
});
engine.registerFilter('money', (cents: number) => `$${(Number(cents || 0) / 100).toFixed(2)}`);
engine.registerFilter('asset_url', (filename: string) => `/assets/${filename}`);
engine.registerFilter('stylesheet_tag', (url: string) => `<link rel="stylesheet" href="${url}">`);
engine.registerFilter('image_url', (img: unknown) => (typeof img === 'string' ? img : ''));
engine.registerFilter('json', (val: unknown) => JSON.stringify(val ?? null));
engine.registerFilter('strip_html', (val: string) => String(val ?? '').replace(/<[^>]*>/g, ''));
engine.registerFilter('format_code', (val: string) => String(val ?? ''));
engine.registerFilter('format_address', (val: unknown) => (typeof val === 'string' ? val : ''));
engine.registerFilter('payment_button', () => '<button type="button" class="zm-btn zm-btn--secondary zm-btn--full" disabled title="Accelerated checkout renders on live Shopify stores">Dynamic checkout (Shopify Checkout)</button>');
engine.registerFilter('default_errors', (val: unknown) => (val ? String(val) : ''));

// Ignore {% schema %}...{% endschema %}
engine.registerTag('schema', class extends Tag {
  private tpl: TopLevelToken[] = [];
  constructor(tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid);
    while (remainTokens.length) {
      const token = remainTokens.shift()!;
      if ((token as TagToken).name === 'endschema') break;
      this.tpl.push(token);
    }
  }
  *render(): Generator<unknown, string> {
    return '';
  }
});

// Handle {% form '...' %} ... {% endform %}
engine.registerTag('form', class extends Tag {
  private formType: string;
  private tpl: Template[] = [];
  constructor(tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid);
    this.formType = tagToken.args.split(',')[0].replace(/['"]/g, '').trim();
    this.tpl = [];
    const stream = this.liquid.parser.parseStream(remainTokens);
    stream.on('tag:endform', () => stream.stop());
    stream.on('template', (tpl: Template) => this.tpl.push(tpl));
    stream.start();
  }
  *render(ctx: Context, emitter: Emitter): Generator<unknown, void> {
    const action = this.formType === 'product' ? '/cart/add' : this.formType === 'localization' ? '/localization' : this.formType === 'storefront_password' ? '/password' : '/contact';
    emitter.write(`<form method="post" action="${action}" ${this.formType === 'product' ? 'data-zm-product-form' : ''}>`);
    yield this.liquid.renderer.renderTemplates(this.tpl, ctx, emitter);
    emitter.write('</form>');
  }
});

// Handle {% paginate ... %} ... {% endpaginate %}
engine.registerTag('paginate', class extends Tag {
  private tpl: Template[] = [];
  constructor(tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid);
    const stream = this.liquid.parser.parseStream(remainTokens);
    stream.on('tag:endpaginate', () => stream.stop());
    stream.on('template', (tpl: Template) => this.tpl.push(tpl));
    stream.start();
  }
  *render(ctx: Context, emitter: Emitter): Generator<unknown, void> {
    ctx.push({ paginate: { pages: 1, current_page: 1, previous: null, next: null } });
    yield this.liquid.renderer.renderTemplates(this.tpl, ctx, emitter);
    ctx.pop();
  }
});

// Handle {% layout none %}
engine.registerTag('layout', class extends Tag {
  *render(): Generator<unknown, string> {
    return '';
  }
});

function parseSectionSchemaDefaults(liquidSource: string): Record<string, unknown> {
  const match = liquidSource.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[1]) as { settings?: Array<{ id: string; default?: unknown }> };
    const defaults: Record<string, unknown> = {};
    for (const s of parsed.settings || []) {
      if (s.id && s.default !== undefined) defaults[s.id] = s.default;
    }
    return defaults;
  } catch {
    return {};
  }
}

async function renderSection(sectionType: string, sectionData: { settings?: Record<string, unknown>; blocks?: Record<string, { type: string; settings?: Record<string, unknown> }>; block_order?: string[] }, baseContext: Record<string, unknown>): Promise<string> {
  const sectionFile = path.join(THEME_DIR, 'sections', `${sectionType}.liquid`);
  if (!fs.existsSync(sectionFile)) return '';
  const source = fs.readFileSync(sectionFile, 'utf8');
  const defaults = parseSectionSchemaDefaults(source);
  const blocks = (sectionData.block_order || Object.keys(sectionData.blocks || {})).map((id) => {
    const blk = sectionData.blocks?.[id] || { type: '', settings: {} };
    return { id, type: blk.type, settings: blk.settings || {}, shopify_attributes: '' };
  });

  const ctx = {
    ...baseContext,
    section: {
      id: sectionType,
      settings: { ...defaults, ...(sectionData.settings || {}) },
      blocks
    }
  };
  return engine.parseAndRender(source, ctx);
}

async function renderSectionGroup(groupName: string, baseContext: Record<string, unknown>): Promise<string> {
  const groupPath = path.join(THEME_DIR, 'sections', `${groupName}.json`);
  const group = readJson<{ sections?: Record<string, { type: string; settings?: Record<string, unknown>; blocks?: Record<string, { type: string; settings?: Record<string, unknown> }>; block_order?: string[] }>; order?: string[] }>(groupPath, {});
  const order = group.order || Object.keys(group.sections || {});
  const parts: string[] = [];
  for (const key of order) {
    const sec = group.sections?.[key];
    if (sec) {
      parts.push(await renderSection(sec.type, sec, baseContext));
    }
  }
  return parts.join('\n');
}

// Register {% sections 'header-group' %}
engine.registerTag('sections', class extends Tag {
  private groupName: string;
  constructor(tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid);
    this.groupName = tagToken.args.replace(/['"]/g, '').trim();
  }
  *render(ctx: Context, emitter: Emitter): Generator<unknown, void> {
    const env = ctx.getAll() as Record<string, unknown>;
    const html = (yield renderSectionGroup(this.groupName, env)) as string;
    emitter.write(html);
  }
});

// Register {% section 'main-password-header' %}
engine.registerTag('section', class extends Tag {
  private sectionName: string;
  constructor(tagToken: TagToken, remainTokens: TopLevelToken[], liquid: Liquid) {
    super(tagToken, remainTokens, liquid);
    this.sectionName = tagToken.args.replace(/['"]/g, '').trim();
  }
  *render(ctx: Context, emitter: Emitter): Generator<unknown, void> {
    const env = ctx.getAll() as Record<string, unknown>;
    const html = (yield renderSection(this.sectionName, {}, env)) as string;
    emitter.write(html);
  }
});

async function renderThemePage(templateName: string, extraContext: Record<string, unknown>, res: Response) {
  const collectionsMap = (extraContext.collections as Record<string, DemoCollection>) || buildCollectionsMap(DEMO_PRODUCTS);
  const baseContext: Record<string, unknown> = {
    request: { locale: { iso_code: 'en' } },
    canonical_url: `https://zuplexmart.shop`,
    page_title: String(extraContext.page_title || 'Zuplex Mart'),
    page_description: String(extraContext.page_description || 'Zuplex Mart — Everyday Essentials Across Every Category'),
    current_page: 1,
    template: { name: templateName.split('.')[0] },
    shop: {
      name: 'Zuplex Mart',
      url: 'https://zuplexmart.shop',
      currency: 'USD',
      description: 'Premium multi-category general e-commerce storefront',
      customer_accounts_enabled: true
    },
    routes: {
      root_url: '/',
      all_products_collection_url: '/collections/all',
      search_url: '/search',
      cart_url: '/cart',
      account_url: '/account',
      account_login_url: '/account/login',
      account_register_url: '/account/register',
      account_logout_url: '/account/login'
    },
    settings: { ...(SETTINGS_DATA.current || {}), demo_mode_enabled: true },
    cart: getCartPayload(),
    collections: collectionsMap,
    linklists: {
      'main-menu': {
        links: [
          { title: 'Shop All', url: '/collections/all', active: false, links: [] },
          {
            title: 'Categories',
            url: '/collections',
            active: false,
            links: COLLECTION_DEFS.filter((c) => c.handle !== 'all').map((c) => ({
              title: c.title,
              url: `/collections/${c.handle}`
            }))
          },
          { title: 'Promotions', url: '/pages/promotions', active: false, links: [] },
          { title: 'About', url: '/pages/about', active: false, links: [] },
          { title: 'Support', url: '/pages/contact', active: false, links: [] }
        ]
      }
    },
    localization: {
      country: { iso_code: 'US', name: 'United States', currency: { iso_code: 'USD', symbol: '$' } },
      language: { iso_code: 'en', endonym_name: 'English' },
      available_countries: [
        { iso_code: 'US', name: 'United States', currency: { iso_code: 'USD', symbol: '$' } },
        { iso_code: 'CA', name: 'Canada', currency: { iso_code: 'CAD', symbol: '$' } },
        { iso_code: 'GB', name: 'United Kingdom', currency: { iso_code: 'GBP', symbol: '£' } }
      ],
      available_languages: [{ iso_code: 'en', endonym_name: 'English' }]
    },
    content_for_header: '',
    ...extraContext
  };

  let contentHtml = '';
  const jsonTemplatePath = path.join(THEME_DIR, 'templates', `${templateName}.json`);
  const liquidTemplatePath = path.join(THEME_DIR, 'templates', `${templateName}.liquid`);

  if (fs.existsSync(jsonTemplatePath)) {
    const tpl = readJson<{ sections?: Record<string, { type: string; settings?: Record<string, unknown>; blocks?: Record<string, { type: string; settings?: Record<string, unknown> }>; block_order?: string[] }>; order?: string[] }>(jsonTemplatePath, {});
    const order = tpl.order || Object.keys(tpl.sections || {});
    const chunks: string[] = [];
    for (const key of order) {
      const sec = tpl.sections?.[key];
      if (sec) chunks.push(await renderSection(sec.type, sec, baseContext));
    }
    contentHtml = chunks.join('\n');
  } else if (fs.existsSync(liquidTemplatePath)) {
    const src = fs.readFileSync(liquidTemplatePath, 'utf8');
    contentHtml = await engine.parseAndRender(src, baseContext);
    if (templateName === 'gift_card') {
      res.type('html').send(contentHtml);
      return;
    }
  }

  const layoutSrc = fs.readFileSync(path.join(THEME_DIR, 'layout', 'theme.liquid'), 'utf8');
  const fullHtml = await engine.parseAndRender(layoutSrc, {
    ...baseContext,
    content_for_layout: contentHtml
  });
  res.type('html').send(fullHtml);
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static Shopify theme assets
app.use('/assets', express.static(path.join(THEME_DIR, 'assets')));

// Storefront Routes
app.get('/', async (_req, res) => {
  await renderThemePage('index', { page_title: 'Zuplex Mart — Everyday Essentials' }, res);
});

app.get('/collections', async (_req, res) => {
  await renderThemePage('list-collections', { page_title: 'All Categories' }, res);
});

app.get('/collections/:handle', async (req: Request, res: Response) => {
  const handle = String(req.params.handle || 'all');
  const sortBy = String(req.query.sort_by || 'manual');
  const typeFilter = req.query['filter.p.product_type'] ? String(req.query['filter.p.product_type']) : undefined;
  const collectionsMap = buildCollectionsMap(DEMO_PRODUCTS, sortBy, typeFilter);
  const collection = collectionsMap[handle] || collectionsMap.all;
  await renderThemePage(
    'collection',
    { page_title: collection.title, collection, collections: collectionsMap },
    res
  );
});

app.get('/products/:handle.js', (req: Request, res: Response) => {
  const product = DEMO_PRODUCTS.find((p) => p.handle === req.params.handle);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json(product);
});

app.get('/products/:handle', async (req: Request, res: Response) => {
  const product = DEMO_PRODUCTS.find((p) => p.handle === req.params.handle) || DEMO_PRODUCTS[0];
  await renderThemePage('product', { page_title: product.title, product }, res);
});

app.get('/search/suggest.json', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const products = q
    ? DEMO_PRODUCTS.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      ).slice(0, 6)
    : [];
  const collections = q
    ? COLLECTION_DEFS.filter((c) => c.title.toLowerCase().includes(q)).map((c) => ({
        title: c.title,
        url: `/collections/${c.handle}`
      }))
    : [];

  res.json({
    resources: {
      results: {
        products,
        collections,
        pages: []
      }
    }
  });
});

app.get('/search', async (req: Request, res: Response) => {
  const terms = String(req.query.q || '').trim();
  const q = terms.toLowerCase();
  const results = q
    ? DEMO_PRODUCTS.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      ).map((p) => ({ ...p, object_type: 'product' }))
    : [];

  await renderThemePage(
    'search',
    {
      page_title: terms ? `Search: ${terms}` : 'Search',
      search: { performed: Boolean(terms), terms, results, results_count: results.length }
    },
    res
  );
});

// Cart API + Cart Page
app.get('/cart.js', (_req, res) => {
  res.json(getCartPayload());
});

app.post('/cart/add.js', (req: Request, res: Response) => {
  const variantId = Number(req.body.id);
  const qty = Math.max(1, Number(req.body.quantity || 1));
  const product = DEMO_PRODUCTS.find((p) => p.variants.some((v) => v.id === variantId));
  if (!product) {
    res.status(404).json({ description: 'Variant not found' });
    return;
  }
  const existing = cartState.items.find((i) => i.variantId === variantId);
  if (existing) existing.quantity += qty;
  else cartState.items.push({ variantId, quantity: qty });
  res.json(getCartPayload());
});

app.post('/cart/change.js', (req: Request, res: Response) => {
  const line = Number(req.body.line);
  const qty = Math.max(0, Number(req.body.quantity ?? 0));
  if (line >= 1 && line <= cartState.items.length) {
    if (qty === 0) cartState.items.splice(line - 1, 1);
    else cartState.items[line - 1].quantity = qty;
  }
  res.json(getCartPayload());
});

app.get('/cart/change', (req: Request, res: Response) => {
  const line = Number(req.query.line);
  const qty = Math.max(0, Number(req.query.quantity ?? 0));
  if (line >= 1 && line <= cartState.items.length) {
    if (qty === 0) cartState.items.splice(line - 1, 1);
    else cartState.items[line - 1].quantity = qty;
  }
  res.redirect('/cart');
});

app.post('/cart/update.js', (req: Request, res: Response) => {
  if (typeof req.body.note === 'string') cartState.note = req.body.note;
  res.json(getCartPayload());
});

app.post('/cart', (req: Request, res: Response) => {
  if (typeof req.body.note === 'string') cartState.note = req.body.note;
  if (Array.isArray(req.body.updates)) {
    req.body.updates.forEach((val: string, idx: number) => {
      if (cartState.items[idx]) cartState.items[idx].quantity = Math.max(0, Number(val || 0));
    });
    cartState.items = cartState.items.filter((i) => i.quantity > 0);
  }
  res.redirect('/cart');
});

app.get('/cart', async (_req, res) => {
  await renderThemePage('cart', { page_title: 'Your Cart' }, res);
});

// Pages & Policies
const STATIC_PAGES: Record<string, { title: string; content: string; template?: string }> = {
  about: {
    title: 'About Zuplex Mart',
    content: '<p>Zuplex Mart is an adaptable multi-category retail storefront built on Shopify Online Store 2.0. Replace this copy with your verified brand story in Shopify Admin &rarr; Online Store &rarr; Pages.</p>'
  },
  contact: { title: 'Contact Support', content: '', template: 'page.contact' },
  faq: {
    title: 'Help & Frequently Asked Questions',
    content: '<p>Find answers about orders, shipping, and support below.</p>',
    template: 'page.faq'
  },
  wishlist: { title: 'Saved Items & Compare', content: '', template: 'page.wishlist' },
  'order-tracking': { title: 'Order Status & Tracking', content: '', template: 'page.order-tracking' },
  promotions: { title: 'Promotions', content: '', template: 'page.promotions' },
  loyalty: { title: 'Rewards & Referrals', content: '', template: 'page.loyalty' }
};

app.get('/pages/:handle', async (req: Request, res: Response) => {
  const handle = String(req.params.handle);
  const pageData = STATIC_PAGES[handle] || {
    title: handle.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    content: '<p>Merchant-editable Shopify page content.</p>'
  };
  await renderThemePage(pageData.template || 'page', { page_title: pageData.title, page: pageData }, res);
});

app.get('/policies/:handle', async (req: Request, res: Response) => {
  const handle = String(req.params.handle);
  const title = handle.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  await renderThemePage(
    'page',
    {
      page_title: title,
      page: {
        title,
        content: `<p>Configure your legal ${title} text in Shopify Admin &rarr; Settings &rarr; Policies. Do not publish placeholder policy text.</p>`
      }
    },
    res
  );
});

app.get('/blogs/:blog', async (req: Request, res: Response) => {
  const title = String(req.params.blog || 'Journal').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  await renderThemePage('blog', { page_title: title, blog: { title, url: `/blogs/${req.params.blog}`, articles: [] } }, res);
});

app.get('/account/login', async (_req, res) => {
  await renderThemePage('customers/login', { page_title: 'Sign in' }, res);
});

app.get('/account/register', async (_req, res) => {
  await renderThemePage('customers/register', { page_title: 'Create account' }, res);
});

app.get('/account', async (_req, res) => {
  await renderThemePage(
    'customers/account',
    {
      page_title: 'Account',
      customer: { name: 'Preview Customer', email: 'customer@example.com', orders: [], addresses_count: 0 }
    },
    res
  );
});

app.get('/account/addresses', async (_req, res) => {
  await renderThemePage(
    'customers/addresses',
    {
      page_title: 'Addresses',
      all_country_option_tags: '<option value="United States">United States</option><option value="Canada">Canada</option>',
      customer: { new_address: {}, addresses: [], default_address: null }
    },
    res
  );
});

app.get('/account/orders/:id', async (req: Request, res: Response) => {
  await renderThemePage(
    'customers/order',
    {
      page_title: `Order #${req.params.id}`,
      order: {
        name: `#${req.params.id}`,
        created_at: new Date().toISOString(),
        cancelled: false,
        line_items: [],
        shipping_methods: [],
        tax_lines: [],
        line_items_subtotal_price: 0,
        total_price: 0,
        financial_status_label: 'Paid',
        fulfillment_status_label: 'Unfulfilled',
        billing_address: '',
        shipping_address: ''
      }
    },
    res
  );
});

app.get('/account/reset', async (_req, res) => {
  await renderThemePage('customers/reset_password', { page_title: 'Reset password', email: 'customer@example.com' }, res);
});

app.get('/account/activate', async (_req, res) => {
  await renderThemePage('customers/activate_account', { page_title: 'Activate account' }, res);
});

app.get('/password', async (_req, res) => {
  const layoutSrc = fs.readFileSync(path.join(THEME_DIR, 'layout', 'password.liquid'), 'utf8');
  const tplJson = readJson<{ sections?: Record<string, { type: string; settings?: Record<string, unknown>; blocks?: Record<string, { type: string; settings?: Record<string, unknown> }>; block_order?: string[] }>; order?: string[] }>(path.join(THEME_DIR, 'templates', 'password.json'), {});
  const ctxBase = {
    request: { locale: { iso_code: 'en' } },
    shop: { name: 'Zuplex Mart', password_message: '' },
    settings: SETTINGS_DATA.current || {},
    routes: { root_url: '/', account_login_url: '/account/login' },
    form: { errors: null, posted_successfully: false }
  };
  const order = tplJson.order || Object.keys(tplJson.sections || {});
  const parts: string[] = [];
  for (const key of order) {
    const sec = tplJson.sections?.[key];
    if (sec) parts.push(await renderSection(sec.type, sec, ctxBase));
  }
  const html = await engine.parseAndRender(layoutSrc, {
    ...ctxBase,
    content_for_header: '',
    content_for_layout: parts.join('\n')
  });
  res.type('html').send(html);
});

app.get('/gift_cards', async (_req, res) => {
  await renderThemePage(
    'gift_card',
    {
      gift_card: {
        initial_value: 5000,
        balance: 5000,
        code: 'ZUPLEX-DEMO-GIFT-CARD',
        expires_on: null
      }
    },
    res
  );
});

app.post('/contact', (_req, res) => {
  res.redirect('/pages/contact');
});

app.post('/localization', (_req, res) => {
  res.redirect('/');
});

app.use(async (_req, res) => {
  res.status(404);
  await renderThemePage('404', { page_title: 'Page not found' }, res);
});

app.listen(PORT, HOST, () => {
  console.log(`Zuplex Mart Shopify OS 2.0 preview server listening on http://${HOST}:${PORT}`);
});
