import { getMetadata } from '../../scripts/aem.js';
import { addToCart, resolveProductId } from '../../scripts/cart.js';
import {
  extractProductRows,
  getProductEntries,
  resolveProductsSource,
} from '../../scripts/products.js';
import { getWishlistItems, toggleWishlistItem } from '../../scripts/wishlist.js';

function getProductId(product = {}) {
  return resolveProductId(product);
}

function createButton(text, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  return button;
}

function setWishlistButtonState(button, isActive) {
  button.classList.toggle('is-active', isActive);
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  button.setAttribute('aria-label', isActive ? 'Remove from wishlist' : 'Add to wishlist');
  button.textContent = isActive ? '♥' : '♡';
}

function createWishlistItem(product) {
  const item = document.createElement('li');
  item.className = 'wishlist-item';

  if (product.image) {
    const image = document.createElement('img');
    image.className = 'wishlist-item-image';
    image.src = product.image;
    image.alt = product.title || 'Product image';
    image.loading = 'lazy';
    image.decoding = 'async';
    item.append(image);
  }

  const content = document.createElement('div');
  content.className = 'wishlist-item-content';

  const title = document.createElement('h3');
  title.textContent = product.title || 'Untitled Product';

  const author = document.createElement('p');
  author.className = 'wishlist-item-author';
  author.textContent = product.author || 'Unknown Author';

  const category = document.createElement('p');
  category.className = 'wishlist-item-category';
  category.textContent = product.category || 'General';

  const price = document.createElement('p');
  price.className = 'wishlist-item-price';
  price.textContent = product.price
    ? `₹${Number(product.price).toLocaleString('en-IN')}`
    : '';

  const actions = document.createElement('div');
  actions.className = 'wishlist-item-actions';

  const wishlistToggle = createButton('', 'wishlist-item-toggle');
  setWishlistButtonState(wishlistToggle, true);

  const addToCartButton = createButton('Add to Cart', 'wishlist-item-add-to-cart');

  actions.append(wishlistToggle, addToCartButton);
  content.append(title, author, category, price, actions);
  item.append(content);

  item.dataset.productId = getProductId(product);
  item.dataset.productTitle = product.title || '';
  item.dataset.productAuthor = product.author || '';
  item.dataset.productCategory = product.category || '';
  item.dataset.productImage = product.image || '';
  item.dataset.productPrice = product.price || '';
  item.dataset.productPath = product.path || '';
  item.dataset.productDescription = product.description || '';
  item.dataset.productRating = product.rating || '';

  return item;
}

function buildProductFromDataset(dataset = {}) {
  return {
    id: dataset.productId,
    title: dataset.productTitle,
    author: dataset.productAuthor,
    category: dataset.productCategory,
    image: dataset.productImage,
    price: Number(dataset.productPrice) || 0,
    path: dataset.productPath,
    description: dataset.productDescription,
    rating: dataset.productRating,
  };
}

export default async function decorate(block) {
  const sourceLink = block.querySelector('a');
  const metadataSource = getMetadata('query-index')
    || getMetadata('products-source')
    || getMetadata('product-data-source');
  const jsonPath = resolveProductsSource(sourceLink, metadataSource);
  const detailsPath = '/product-details';

  block.textContent = '';

  const backLink = document.createElement('a');
  backLink.className = 'wishlist-back';
  backLink.href = '/account';
  backLink.textContent = '← Back to Account';

  const heading = document.createElement('h2');
  heading.className = 'wishlist-heading';
  heading.textContent = 'My Wishlist';

  const list = document.createElement('ul');
  list.className = 'wishlist-items';

  const emptyState = document.createElement('p');
  emptyState.className = 'wishlist-empty-state';
  emptyState.textContent = 'Your wishlist is empty.';
  emptyState.hidden = true;

  block.append(backLink, heading, list, emptyState);

  try {
    const response = await fetch(jsonPath);
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);

    const json = await response.json();
    const rows = extractProductRows(json);
    const allProducts = getProductEntries(rows);
    const productsById = new Map(allProducts.map((product) => [getProductId(product), product]));

    const renderWishlist = () => {
      const wishlistedItems = getWishlistItems();
      const products = wishlistedItems.map((item) => productsById.get(item.id) || item);

      list.textContent = '';
      emptyState.hidden = products.length > 0;

      const fragment = document.createDocumentFragment();
      products.forEach((product) => {
        fragment.append(createWishlistItem(product));
      });
      list.append(fragment);
    };

    renderWishlist();

    list.addEventListener('click', (event) => {
      const { target } = event;
      if (!(target instanceof HTMLElement)) return;

      const card = target.closest('.wishlist-item');
      if (!card || !list.contains(card)) return;

      if (target.closest('.wishlist-item-toggle')) {
        const product = buildProductFromDataset(card.dataset);
        const isActive = toggleWishlistItem(product);
        if (!isActive) renderWishlist();
        return;
      }

      if (target.closest('.wishlist-item-add-to-cart')) {
        addToCart(buildProductFromDataset(card.dataset), 1);
        return;
      }

      if (target.closest('button, a, input, label')) return;

      const product = buildProductFromDataset(card.dataset);
      if (!product.id) return;
      window.location.href = product.path || `${detailsPath}?id=${encodeURIComponent(product.id)}`;
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    list.textContent = '';
    emptyState.hidden = false;
    emptyState.textContent = 'Unable to load wishlist right now. Please try again later.';
  }
}
