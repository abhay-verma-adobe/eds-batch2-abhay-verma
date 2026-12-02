export const CART_ITEMS_STORAGE_KEY = 'booknest-cart-items';
export const CART_COUNT_STORAGE_KEY = 'booknest-cart-count';
export const LAST_LIST_URL_KEY = 'booknest-last-list-url';
const CART_UPDATED_EVENT = 'cart-count-updated';

function toSafeQuantity(value) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return 1;
  return Math.min(99, Math.max(1, parsed));
}

export function resolveProductId(product = {}) {
  const directCandidates = [
    product.id,
    product.productId,
    product.productID,
    product.sku,
    product.code,
  ];
  const directMatch = directCandidates.find((value) => value !== undefined && value !== null && `${value}`.trim());
  if (directMatch !== undefined) return `${directMatch}`.trim();

  const dynamicMatch = Object.entries(product).find(([key, value]) => {
    const normalizedKey = `${key}`.toLowerCase();
    const hasValue = value !== undefined && value !== null && `${value}`.trim();
    return hasValue && (normalizedKey === 'id' || normalizedKey.endsWith('id'));
  });
  if (dynamicMatch) return `${dynamicMatch[1]}`.trim();

  const title = `${product.title || ''}`.trim();
  if (!title) return '';
  return `name:${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function sanitizeProductSnapshot(product = {}) {
  const priceValue = Number(product.price);
  return {
    id: resolveProductId(product),
    title: `${product.title || ''}`.trim(),
    author: `${product.author || ''}`.trim(),
    category: `${product.category || ''}`.trim(),
    image: `${product.image || ''}`.trim(),
    path: `${product.path || ''}`.trim(),
    price: Number.isFinite(priceValue) ? priceValue : 0,
  };
}

export function getCartItems() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_ITEMS_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const quantity = toSafeQuantity(item?.quantity);
        const product = sanitizeProductSnapshot(item?.product || item || {});
        const id = `${item?.id || product.id || ''}`.trim();
        if (!id) return null;
        return {
          id,
          quantity,
          product: { ...product, id },
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function getCartCount() {
  const total = getCartItems().length;
  if (total > 0) return total;
  try {
    const storedValue = Number.parseInt(localStorage.getItem(CART_COUNT_STORAGE_KEY), 10);
    if (Number.isNaN(storedValue) || storedValue < 0) return 0;
    return storedValue;
  } catch {
    return 0;
  }
}

function persistCart(items) {
  const safeItems = items.filter((item) => item && item.id);
  const count = safeItems.length;
  try {
    localStorage.setItem(CART_ITEMS_STORAGE_KEY, JSON.stringify(safeItems));
    localStorage.setItem(CART_COUNT_STORAGE_KEY, String(count));
  } catch {
    // Keep runtime cart state even when storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT, {
    detail: { count },
  }));
  return count;
}

export function addToCart(product, quantity = 1) {
  const id = resolveProductId(product);
  if (!id) return 0;

  const safeQuantity = toSafeQuantity(quantity);
  const items = getCartItems();
  const productSnapshot = sanitizeProductSnapshot(product);
  const index = items.findIndex((item) => item.id === id);

  if (index >= 0) {
    items[index] = {
      id,
      quantity: Math.min(99, toSafeQuantity(items[index].quantity) + safeQuantity),
      product: { ...items[index].product, ...productSnapshot, id },
    };
  } else {
    items.push({
      id,
      quantity: safeQuantity,
      product: { ...productSnapshot, id },
    });
  }

  return persistCart(items);
}

export function setCartItemQuantity(id, quantity) {
  const safeId = `${id || ''}`.trim();
  if (!safeId) return getCartCount();

  const items = getCartItems();
  const index = items.findIndex((item) => item.id === safeId);
  if (index < 0) return getCartCount();

  const numericQuantity = Number.parseInt(quantity, 10);
  if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
    items.splice(index, 1);
  } else {
    items[index].quantity = Math.min(99, Math.max(1, numericQuantity));
  }

  return persistCart(items);
}

export function removeCartItem(id) {
  const safeId = `${id || ''}`.trim();
  if (!safeId) return getCartCount();
  const items = getCartItems().filter((item) => item.id !== safeId);
  return persistCart(items);
}
// sync
