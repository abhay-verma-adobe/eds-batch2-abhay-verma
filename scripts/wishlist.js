// force EDS refresh

import { resolveProductId } from './cart.js';

export const WISHLIST_STORAGE_KEY = 'booknest-wishlist-items';
export const WISHLIST_UPDATED_EVENT = 'wishlist:updated';

function isStorageAvailable() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeWishlistItem(product = {}) {
  const id = resolveProductId(product);
  if (!id) return null;

  return {
    id,
    title: `${product.title || product.name || ''}`.trim(),
    author: `${product.author || ''}`.trim(),
    category: `${product.category || ''}`.trim(),
    image: `${product.image || ''}`.trim(),
    price: Math.max(0, toNumber(product.price)),
    path: `${product.path || ''}`.trim(),
    description: `${product.description || ''}`.trim(),
    rating: Math.max(0, toNumber(product.rating)),
  };
}

function dispatchWishlistUpdate(items) {
  if (typeof document === 'undefined') return;
  document.dispatchEvent(new CustomEvent(WISHLIST_UPDATED_EVENT, {
    detail: {
      count: items.length,
      items,
    },
  }));
}

function readRawWishlistItems() {
  if (!isStorageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistWishlistItems(items) {
  if (!isStorageAvailable()) return false;
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
    dispatchWishlistUpdate(items);
    return true;
  } catch {
    return false;
  }
}

export function getWishlistItems() {
  const normalizedById = new Map();
  readRawWishlistItems().forEach((item) => {
    const normalized = normalizeWishlistItem(item);
    if (normalized) normalizedById.set(normalized.id, normalized);
  });
  return [...normalizedById.values()];
}

export function isWishlisted(product = {}) {
  const id = resolveProductId(product);
  if (!id) return false;
  return getWishlistItems().some((item) => item.id === id);
}

export function addToWishlist(product = {}) {
  const normalized = normalizeWishlistItem(product);
  if (!normalized) return false;

  const existingItems = getWishlistItems();
  const alreadyExists = existingItems.some((item) => item.id === normalized.id);
  if (alreadyExists) return true;

  return persistWishlistItems([normalized, ...existingItems]);
}

export function removeFromWishlist(product = {}) {
  const id = resolveProductId(product);
  if (!id) return false;

  const existingItems = getWishlistItems();
  const updatedItems = existingItems.filter((item) => item.id !== id);
  if (updatedItems.length === existingItems.length) return true;

  return persistWishlistItems(updatedItems);
}

export function toggleWishlistItem(product = {}) {
  const currentlyWishlisted = isWishlisted(product);
  const didUpdate = currentlyWishlisted
    ? removeFromWishlist(product)
    : addToWishlist(product);

  if (!didUpdate) return currentlyWishlisted;
  return !currentlyWishlisted;
}
