// force EDS refresh

export const DEFAULT_PRODUCTS_SOURCE = '/query-index.json';

export function extractProductRows(payload) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

export function getEntryPathname(path = '') {
  try {
    return new URL(String(path || ''), window.location.origin).pathname;
  } catch {
    return String(path || '');
  }
}

export function resolveProductsSource(sourceLink, metadataSource = '') {
  const href = String(sourceLink?.getAttribute('href') || sourceLink?.href || metadataSource || '').trim();
  if (!href) return DEFAULT_PRODUCTS_SOURCE;
  if (/\/products\.json(?:$|[?#])/i.test(href)) return DEFAULT_PRODUCTS_SOURCE;

  try {
    const url = new URL(href, window.location.origin);
    if (url.origin === window.location.origin) return `${url.pathname}${url.search || ''}`;
    if (/\.aem\.(live|page)$/i.test(url.hostname)) return `${url.pathname}${url.search || ''}`;
    return url.href;
  } catch {
    return href;
  }
}

export function getProductEntries(rows = []) {
  return rows.filter((entry) => getEntryPathname(entry?.path || '').includes('/products/'));
}

export async function loadProductRows(sourcePath) {
  try {
    const response = await fetch(sourcePath);
    if (!response.ok) return [];
    const json = await response.json();
    return extractProductRows(json);
  } catch {
    return [];
  }
}
