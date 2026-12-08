import { CATEGORIES, Product } from '../types';

export type ParsedRoute =
  | { type: 'home' }
  | { type: 'category'; categorySlug: string }
  | { type: 'product'; productKey: string }
  | { type: 'store'; handle: string }
  | { type: 'free-apps'; appKey?: string }
  | { type: 'sell-zone'; itemKey?: string }
  | { type: 'reseller-zone' }
  | { type: 'vip-library' }
  | { type: 'vip-membership' }
  | { type: 'track-order' }
  | { type: 'agent-dashboard' }
  | { type: 'seller-dashboard' }
  | { type: 'admin' };

/**
 * Converts any string into a clean, dot-free URL path segment.
 * Dots are intentionally replaced so SPA fallback routes never look like static file requests.
 */
export function slugifySegment(value: string, maxLength = 48): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

/**
 * Encodes an ID safely for a clean path segment without dots.
 */
function safeIdSegment(id: string): string {
  return encodeURIComponent(String(id || '').trim());
}

/**
 * Extracts the unique ID from a `<slug>--<id>` segment or returns the decoded segment as-is.
 */
export function extractIdFromSlug(segment: string): string {
  if (!segment) return '';
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    decoded = segment;
  }
  const sepIndex = decoded.lastIndexOf('--');
  if (sepIndex !== -1 && sepIndex + 2 < decoded.length) {
    return decoded.slice(sepIndex + 2).trim();
  }
  return decoded.trim();
}

export function buildProductPath(product: { id: string; name?: string }): string {
  const slug = slugifySegment(product.name || '');
  const idPart = safeIdSegment(product.id);
  return slug ? `/product/${slug}--${idPart}` : `/product/${idPart}`;
}

export function buildProductShareUrl(product: { id: string; name?: string }): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${buildProductPath(product)}`;
}

export function buildCategoryPath(category: string): string {
  if (!category || category === 'All') return '/';
  const slug = slugifySegment(category);
  return `/category/${slug || encodeURIComponent(category.trim())}`;
}

export function buildSellItemPath(item: { id: string; accountType?: string }): string {
  const slug = slugifySegment(item.accountType || '');
  const idPart = safeIdSegment(item.id);
  return slug ? `/sell-zone/${slug}--${idPart}` : `/sell-zone/${idPart}`;
}

export function buildSellItemShareUrl(item: { id: string; accountType?: string }): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${buildSellItemPath(item)}`;
}

export function buildFreeAppPath(app: { id: string; name?: string }): string {
  const slug = slugifySegment(app.name || '');
  const idPart = safeIdSegment(app.id);
  return slug ? `/free-apps/${slug}--${idPart}` : `/free-apps/${idPart}`;
}

export function buildFreeAppShareUrl(app: { id: string; name?: string }): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${buildFreeAppPath(app)}`;
}

export function buildStorePath(handle: string): string {
  const cleanHandle = (handle || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, '');
  return cleanHandle ? `/store/${cleanHandle}` : '/';
}

export function buildStoreShareUrl(handle: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${buildStorePath(handle)}`;
}

/**
 * Resolves a URL category slug (e.g., "ebook", "course", "Software") back to the exact display Category string.
 */
export function resolveCategoryFromSlug(
  slug: string,
  extraCategories: string[] = []
): string | null {
  if (!slug) return null;
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    decoded = slug;
  }
  const normalizedTarget = decoded.trim().toLowerCase();
  if (!normalizedTarget || normalizedTarget === 'all') return 'All';

  const slugTarget = slugifySegment(decoded);
  const pool = Array.from(new Set([...CATEGORIES, ...extraCategories].filter(Boolean)));

  for (const cat of pool) {
    if (cat.toLowerCase() === normalizedTarget) return cat;
    if (slugifySegment(cat) === slugTarget) return cat;
  }

  return decoded.trim();
}

/**
 * Matches a product by its URL key (`<slug>--<id>`, raw `id`, or slugified name).
 */
export function matchProductByRouteKey(
  items: Product[],
  routeKey: string
): Product | undefined {
  if (!routeKey || !items.length) return undefined;
  const extractedId = extractIdFromSlug(routeKey);
  let decoded = routeKey;
  try {
    decoded = decodeURIComponent(routeKey);
  } catch {
    decoded = routeKey;
  }
  const lowerKey = decoded.trim().toLowerCase();

  return (
    items.find((item) => item.id === extractedId || item.id === decoded) ||
    items.find((item) => slugifySegment(item.name || '') === lowerKey)
  );
}

function parsePathSegments(segments: string[]): ParsedRoute | null {
  if (segments.length === 0) return null;
  const first = segments[0].toLowerCase();
  const second = segments[1] || '';

  if (first === 'product' && second) {
    return { type: 'product', productKey: second };
  }
  if (first === 'category' && second) {
    return { type: 'category', categorySlug: second };
  }
  if ((first === 'store' || first === 'merchant' || first === 'agent') && second) {
    return { type: 'store', handle: decodeURIComponent(second).toLowerCase().trim() };
  }
  if (first === 'free-apps' || first === 'freeapps') {
    return second ? { type: 'free-apps', appKey: second } : { type: 'free-apps' };
  }
  if (first === 'sell-zone' || first === 'sell-library' || first === 'sell') {
    return second ? { type: 'sell-zone', itemKey: second } : { type: 'sell-zone' };
  }
  if (first === 'reseller-zone' || first === 'reseller') {
    return { type: 'reseller-zone' };
  }
  if (first === 'vip-member' || first === 'vip-library' || first === 'vip') {
    return { type: 'vip-library' };
  }
  if (first === 'vip-membership' || first === 'vip-plan') {
    return { type: 'vip-membership' };
  }
  if (first === 'track-order' || first === 'track') {
    return { type: 'track-order' };
  }
  if (first === 'agent-dashboard' || first === 'agent-account' || first === 'merchant-dashboard') {
    return { type: 'agent-dashboard' };
  }
  if (first === 'seller-dashboard') {
    return { type: 'seller-dashboard' };
  }
  if (first === 'admin') {
    return { type: 'admin' };
  }
  if (first === 'section' && second) {
    const sec = second.toLowerCase();
    if (sec === 'free-apps' || sec === 'freeapps' || sec === 'free') {
      return { type: 'free-apps', appKey: segments[2] || undefined };
    }
    if (sec === 'sell-library' || sec === 'sell-zone' || sec === 'sell') {
      return { type: 'sell-zone', itemKey: segments[2] || undefined };
    }
    if (sec === 'reseller-zone' || sec === 'reseller') {
      return { type: 'reseller-zone' };
    }
    if (sec === 'vip-member' || sec === 'vip-library' || sec === 'vip') {
      return { type: 'vip-library' };
    }
    if (sec === 'vip-membership') {
      return { type: 'vip-membership' };
    }
    if (sec === 'track-order') {
      return { type: 'track-order' };
    }
    if (sec === 'admin') {
      return { type: 'admin' };
    }
  }

  return null;
}

/**
 * Parses the current browser URL (clean pathname first, then legacy query params and hash routes).
 */
export function parseCurrentRoute(): ParsedRoute {
  if (typeof window === 'undefined') return { type: 'home' };

  // 1. Clean Pathname routing: https://domain.com/<section-or-entity>
  const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (rawPath && rawPath !== 'index.html') {
    const pathSegments = rawPath.split('/').filter(Boolean);
    const parsedFromPath = parsePathSegments(pathSegments);
    if (parsedFromPath) return parsedFromPath;
  }

  // 2. Legacy query parameter fallback (?product=, ?category=, ?section=, ?store=, ?app=, ?sellItem=)
  const searchParams = new URLSearchParams(window.location.search);
  const productParam = searchParams.get('product');
  if (productParam) return { type: 'product', productKey: productParam };

  const appParam = searchParams.get('app') || searchParams.get('freeApp');
  if (appParam) return { type: 'free-apps', appKey: appParam };

  const sellItemParam = searchParams.get('sellItem');
  if (sellItemParam) return { type: 'sell-zone', itemKey: sellItemParam };

  const storeParam = searchParams.get('store');
  if (storeParam) return { type: 'store', handle: storeParam.toLowerCase().trim() };

  const sectionParam = searchParams.get('section');
  if (sectionParam) {
    const lower = sectionParam.toLowerCase();
    if (lower === 'freeapps' || lower === 'free-apps' || lower === 'free') return { type: 'free-apps' };
    if (lower === 'sellzone' || lower === 'sell-zone' || lower === 'sell-library' || lower === 'sell') return { type: 'sell-zone' };
    if (lower === 'resellerzone' || lower === 'reseller-zone' || lower === 'reseller') return { type: 'reseller-zone' };
    if (lower === 'vipmember' || lower === 'vip-member' || lower === 'vip') return { type: 'vip-library' };
    if (lower === 'vipmembership' || lower === 'vip-membership') return { type: 'vip-membership' };
    if (lower === 'trackorder' || lower === 'track-order') return { type: 'track-order' };
    if (lower === 'admin') return { type: 'admin' };
  }

  const categoryParam = searchParams.get('category');
  if (categoryParam) return { type: 'category', categorySlug: categoryParam };

  if (searchParams.get('admin') === 'true') return { type: 'admin' };

  // 3. Legacy hash route fallback (#/product/..., #/category/..., #/store/..., #/section/..., #admin)
  const rawHash = window.location.hash;
  if (rawHash && rawHash !== '#' && rawHash !== '#/') {
    const cleanHash = rawHash.replace(/^#\/?/, '').replace(/\/+$/, '');
    const hashSegments = cleanHash.split('/').filter(Boolean);
    const parsedFromHash = parsePathSegments(hashSegments);
    if (parsedFromHash) return parsedFromHash;
  }

  return { type: 'home' };
}

/**
 * Updates the browser address bar to a clean root-relative path right after the domain.
 * Preserves unrelated tracking params (like fbclid, utm_*) only if needed? No — clean unique shareable URL!
 */
export function updateBrowserPath(targetPath: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (currentFull === normalizedPath) return;

  try {
    if (replace) {
      window.history.replaceState(null, '', normalizedPath);
    } else {
      window.history.pushState(null, '', normalizedPath);
    }
  } catch (err) {
    console.warn('History update skipped:', err);
  }
}
