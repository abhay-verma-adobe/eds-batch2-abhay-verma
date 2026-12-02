export const ACCOUNT_PROFILE = {
  name: 'Abhay Verma',
  email: 'abhay.verma@booknest.com',
  memberSince: 'Nov 2024',
  location: 'Pune, India',
};

const ACCOUNT_ADDRESS_STORAGE_KEY = 'booknest-account-addresses';
const ACCOUNT_ADDRESSES = [
  {
    label: 'home',
    type: 'Home',
    'full-name': 'Abhay Verma',
    street: '42, Koregaon Park Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    country: 'India',
    phone: '+91 98765 43210',
    default: 'Yes',
  },
  {
    label: 'office',
    type: 'Office',
    'full-name': 'Abhay Verma',
    street: 'Block B, Hinjewadi Phase 2',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411057',
    country: 'India',
    phone: '+91 91234 56789',
    default: 'No',
  },
];

const ACCOUNT_ORDER_STORAGE_KEYS = [
  'booknest-orders',
  'booknest-order-history',
  'booknest-recent-orders',
];
const PRIMARY_ACCOUNT_ORDER_STORAGE_KEY = ACCOUNT_ORDER_STORAGE_KEYS[0];

function safeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toIsoDate(value) {
  if (!value) return '';
  const raw = `${value}`.trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function normalizeOrderItem(item = {}) {
  const image = `${item.image || item.cover || ''}`.trim();
  return {
    title: `${item.title || item.name || item.productName || ''}`.trim(),
    author: `${item.author || ''}`.trim(),
    image,
    quantity: Math.max(1, Math.trunc(safeNumber(item.quantity, 1))),
    price: Math.max(0, safeNumber(item.price)),
  };
}

function getOrderAgeInDays(isoDate) {
  if (!isoDate) return 0;
  const orderTime = new Date(`${isoDate}T00:00:00`).getTime();
  if (Number.isNaN(orderTime)) return 0;
  const now = Date.now();
  const dayInMilliseconds = 24 * 60 * 60 * 1000;
  return Math.max(0, Math.floor((now - orderTime) / dayInMilliseconds));
}

function resolveOrderStatus(rawStatus, isoDate) {
  const normalizedStatus = `${rawStatus || ''}`.trim();
  if (!normalizedStatus) return 'Processing';
  if (!/^processing$/i.test(normalizedStatus)) return normalizedStatus;

  const orderAgeInDays = getOrderAgeInDays(isoDate);
  if (orderAgeInDays >= 3) return 'Delivered';
  if (orderAgeInDays >= 2) return 'Out for delivery';
  if (orderAgeInDays >= 1) return 'Shipped';
  return 'Processing';
}

function normalizeOrder(rawOrder = {}, index = 0) {
  const items = Array.isArray(rawOrder.items) ? rawOrder.items.map(normalizeOrderItem) : [];
  const computedItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const computedTotal = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
  const resolvedOrderId = rawOrder.orderId || rawOrder.orderID || rawOrder.id || `BN${index + 1}`;
  const resolvedDate = toIsoDate(rawOrder.date || rawOrder.orderDate || rawOrder.createdAt);
  const orderDate = resolvedDate || new Date().toISOString().slice(0, 10);

  return {
    orderId: `${resolvedOrderId}`.trim(),
    date: orderDate,
    status: resolveOrderStatus(rawOrder.status, orderDate),
    items,
    itemsCount: Math.max(0, Math.trunc(safeNumber(rawOrder.itemsCount, computedItemsCount))),
    total: Math.max(0, safeNumber(rawOrder.total, computedTotal)),
  };
}

function readOrdersFromStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return [];

  let parsedOrders = [];
  try {
    const foundEntry = ACCOUNT_ORDER_STORAGE_KEYS
      .map((key) => ({ key, value: window.localStorage.getItem(key) }))
      .find((entry) => entry.value);

    if (!foundEntry) return [];
    const parsed = JSON.parse(foundEntry.value);
    parsedOrders = Array.isArray(parsed) ? parsed : [];

    if (foundEntry.key !== PRIMARY_ACCOUNT_ORDER_STORAGE_KEY) {
      window.localStorage.setItem(PRIMARY_ACCOUNT_ORDER_STORAGE_KEY, JSON.stringify(parsedOrders));
    }
  } catch {
    return [];
  }

  return parsedOrders;
}

function readNormalizedOrders() {
  return readOrdersFromStorage().map(normalizeOrder);
}

function getNextOrderId(existingOrders) {
  const maxNumericId = existingOrders.reduce((maxId, order) => {
    const match = `${order.orderId || ''}`.match(/\d+/);
    if (!match) return maxId;
    const parsed = Number.parseInt(match[0], 10);
    if (Number.isNaN(parsed)) return maxId;
    return Math.max(maxId, parsed);
  }, 1000);

  return `BN${maxNumericId + 1}`;
}

/**
 * Creates and stores an order in local storage.
 * @param {{items: Array, total: number, status?: string, date?: string, orderId?: string}} payload
 * @returns {object|null}
 */
export function addAccountOrder(payload = {}) {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  const existingOrders = readNormalizedOrders();
  const normalizedItems = Array.isArray(payload.items) ? payload.items.map(normalizeOrderItem) : [];
  if (!normalizedItems.length) return null;

  const derivedTotal = normalizedItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
  const nextOrder = normalizeOrder({
    orderId: payload.orderId || getNextOrderId(existingOrders),
    date: payload.date || new Date().toISOString().slice(0, 10),
    status: payload.status || 'Processing',
    items: normalizedItems,
    total: safeNumber(payload.total, derivedTotal),
  }, existingOrders.length);

  const updatedOrders = [nextOrder, ...existingOrders];

  try {
    window.localStorage.setItem(PRIMARY_ACCOUNT_ORDER_STORAGE_KEY, JSON.stringify(updatedOrders));
  } catch {
    return null;
  }

  return nextOrder;
}

/**
 * Returns normalized orders from local storage.
 * @returns {Array<{orderId: string, date: string, status: string, total: number,
 *   itemsCount: number, items: Array}>}
 */
export function getAccountOrders() {
  const normalized = readNormalizedOrders();
  return normalized.sort((first, second) => new Date(second.date) - new Date(first.date));
}

export function formatOrderDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

export function getAccountAddresses() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(ACCOUNT_ADDRESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {
      // ignore malformed storage and use defaults
    }
  }

  return ACCOUNT_ADDRESSES;
}

export function getAccountBasePrefix() {
  return '';
}
// sync
