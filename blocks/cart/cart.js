import {
  getCartItems,
  LAST_LIST_URL_KEY,
  removeCartItem,
  resolveProductId,
  setCartItemQuantity,
} from '../../scripts/cart.js';

function getProductPrice(product = {}) {
  const value = Number(product.price);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function getBasePathPrefix() {
  return window.location.pathname.startsWith('/capstone') ? '/capstone' : '';
}

function renderEmptyState(block, shopPath) {
  const emptyState = document.createElement('div');
  emptyState.className = 'cart-empty-state';
  emptyState.innerHTML = `
    <h2>Your cart is empty</h2>
    <p>Add books from the product list to see them here.</p>
    <a class="cart-continue-shopping" href="${shopPath}">Continue shopping</a>
  `;
  block.append(emptyState);
}

function getSourcePath(block) {
  const sourceLink = block.querySelector('a[href]');
  return sourceLink ? sourceLink.href : '/capstone/products.json';
}

export default async function decorate(block) {
  const sourcePath = getSourcePath(block);
  const basePrefix = getBasePathPrefix();
  const productListPath = `${basePrefix}/product-list`;
  const detailsPath = `${basePrefix}/product-details`;
  const cartItems = getCartItems();

  block.textContent = '';

  if (!cartItems.length) {
    renderEmptyState(block, productListPath);
    return;
  }

  let allProducts = [];
  try {
    const response = await fetch(sourcePath);
    if (response.ok) {
      const json = await response.json();
      allProducts = Array.isArray(json.data?.data) ? json.data.data : [];
    }
  } catch {
    // Fall back to cart-stored product data when source lookup fails.
  }

  const productsById = new Map();
  allProducts.forEach((product) => {
    const id = resolveProductId(product);
    if (!id) return;
    productsById.set(id, product);
  });

  const resolveCartProduct = (item) => {
    const productFromSource = productsById.get(item.id);
    return productFromSource || item.product || {};
  };

  const render = () => {
    const latestItems = getCartItems();
    block.textContent = '';

    if (!latestItems.length) {
      renderEmptyState(block, productListPath);
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'cart-view';

    const totalItems = latestItems.length;
    const heading = document.createElement('h1');
    heading.className = 'cart-title';
    heading.textContent = `Your Cart (${totalItems})`;

    const tagline = document.createElement('p');
    tagline.className = 'cart-tagline';
    tagline.textContent = 'Good books. A better you.';

    const layout = document.createElement('div');
    layout.className = 'cart-layout';

    const main = document.createElement('div');
    main.className = 'cart-main';

    const list = document.createElement('ul');
    list.className = 'cart-items';

    let subtotal = 0;

    latestItems.forEach((item) => {
      const product = resolveCartProduct(item);
      const title = product.title || item.product?.title || item.id;
      const author = product.author || item.product?.author || '';
      const price = getProductPrice(product);
      const lineTotal = price * item.quantity;
      subtotal += lineTotal;
      const productHref = `${detailsPath}?id=${encodeURIComponent(item.id)}`;

      const row = document.createElement('li');
      row.className = 'cart-item';
      row.dataset.productId = item.id;

      const rememberCartOrigin = () => {
        sessionStorage.setItem(LAST_LIST_URL_KEY, `${window.location.pathname}${window.location.search}`);
      };

      const imageLink = document.createElement('a');
      imageLink.className = 'cart-item-image-link';
      imageLink.href = productHref;
      imageLink.addEventListener('click', rememberCartOrigin);

      const image = document.createElement('img');
      image.className = 'cart-item-image';
      image.src = product.image || item.product?.image || '';
      image.alt = title;
      image.loading = 'lazy';
      image.decoding = 'async';
      imageLink.append(image);

      const info = document.createElement('div');
      info.className = 'cart-item-info';

      const titleLink = document.createElement('a');
      titleLink.className = 'cart-item-title';
      titleLink.href = productHref;
      titleLink.addEventListener('click', rememberCartOrigin);
      titleLink.textContent = title;

      const authorText = document.createElement('p');
      authorText.className = 'cart-item-author';
      authorText.textContent = author;

      const unitPrice = document.createElement('p');
      unitPrice.className = 'cart-item-price';
      unitPrice.textContent = formatCurrency(price);

      info.append(titleLink, authorText, unitPrice);

      const total = document.createElement('p');
      total.className = 'cart-item-total';
      total.textContent = formatCurrency(lineTotal);

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';

      const stepper = document.createElement('div');
      stepper.className = 'cart-qty-stepper';

      const decrease = document.createElement('button');
      decrease.type = 'button';
      decrease.className = 'cart-qty-btn';
      decrease.textContent = '−';
      decrease.setAttribute('aria-label', `Decrease quantity of ${title}`);
      decrease.disabled = item.quantity <= 1;
      decrease.addEventListener('click', () => {
        setCartItemQuantity(item.id, item.quantity - 1);
        render();
      });

      const qty = document.createElement('span');
      qty.className = 'cart-qty-value';
      qty.textContent = String(item.quantity);
      qty.setAttribute('aria-label', `Quantity of ${title}: ${item.quantity}`);

      const increase = document.createElement('button');
      increase.type = 'button';
      increase.className = 'cart-qty-btn';
      increase.textContent = '+';
      increase.setAttribute('aria-label', `Increase quantity of ${title}`);
      increase.disabled = item.quantity >= 99;
      increase.addEventListener('click', () => {
        setCartItemQuantity(item.id, item.quantity + 1);
        render();
      });

      stepper.append(decrease, qty, increase);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-remove-btn';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => {
        removeCartItem(item.id);
        render();
      });

      controls.append(stepper, remove);
      row.append(imageLink, info, total, controls);
      list.append(row);
    });

    const continueLink = document.createElement('a');
    continueLink.className = 'cart-continue-shopping';
    continueLink.href = productListPath;
    continueLink.textContent = '← Continue shopping';

    main.append(list, continueLink);

    const aside = document.createElement('aside');
    aside.className = 'cart-summary';

    const summaryTitle = document.createElement('h2');
    summaryTitle.className = 'cart-summary-title';
    summaryTitle.textContent = 'Order Summary';

    const itemsRow = document.createElement('div');
    itemsRow.className = 'cart-summary-line';
    itemsRow.innerHTML = `<span>Items (${totalItems})</span><span>${formatCurrency(subtotal)}</span>`;

    const deliveryRow = document.createElement('div');
    deliveryRow.className = 'cart-summary-line';
    deliveryRow.innerHTML = '<span>Delivery</span><span class="cart-summary-free">FREE</span>';

    const totalRow = document.createElement('div');
    totalRow.className = 'cart-summary-line cart-summary-grand';
    totalRow.innerHTML = `<span>Total</span><span>${formatCurrency(subtotal)}</span>`;

    const checkoutButton = document.createElement('button');
    checkoutButton.type = 'button';
    checkoutButton.className = 'cart-checkout-btn';
    checkoutButton.textContent = 'Proceed to Checkout →';
    checkoutButton.addEventListener('click', () => {
      window.location.href = `${basePrefix}/checkout`;
    });

    const perks = document.createElement('ul');
    perks.className = 'cart-perks';
    ['Free shipping on orders above ₹499', 'Secure & trusted payment', 'Easy 7-day returns'].forEach((text) => {
      const perk = document.createElement('li');
      perk.textContent = text;
      perks.append(perk);
    });

    aside.append(summaryTitle, itemsRow, deliveryRow, totalRow, checkoutButton, perks);
    layout.append(main, aside);
    wrapper.append(heading, tagline, layout);
    block.append(wrapper);
  };

  render();
}
