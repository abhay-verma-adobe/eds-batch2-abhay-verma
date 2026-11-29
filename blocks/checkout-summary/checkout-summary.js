import {
  getCartItems,
  removeCartItem,
  resolveProductId,
} from '../../scripts/cart.js';
import { addAccountOrder } from '../../scripts/account.js';

function getBasePathPrefix() {
  return window.location.pathname.startsWith('/capstone') ? '/capstone' : '';
}

function getProductPrice(product = {}) {
  const value = Number(product.price);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function getSourcePath(block) {
  const sourceLink = block.querySelector('a[href]');
  return sourceLink ? sourceLink.href : '/capstone/products.json';
}

async function loadProducts(sourcePath) {
  try {
    const response = await fetch(sourcePath);
    if (!response.ok) return [];
    const json = await response.json();
    return Array.isArray(json.data?.data) ? json.data.data : [];
  } catch {
    return [];
  }
}

function createLink(href, text, className) {
  const link = document.createElement('a');
  link.href = href;
  link.className = className;
  link.textContent = text;
  return link;
}

function createItemRow(line) {
  const row = document.createElement('li');
  row.className = 'checkout-item';

  const image = document.createElement('img');
  image.className = 'checkout-item-image';
  image.src = line.image;
  image.alt = line.title;
  image.loading = 'lazy';
  image.decoding = 'async';

  const info = document.createElement('div');
  info.className = 'checkout-item-info';

  const title = document.createElement('p');
  title.className = 'checkout-item-title';
  title.textContent = line.title;

  const author = document.createElement('p');
  author.className = 'checkout-item-author';
  author.textContent = line.author;

  const qty = document.createElement('p');
  qty.className = 'checkout-item-qty';
  qty.textContent = `Qty: ${line.quantity} × ${formatCurrency(line.price)}`;

  info.append(title, author, qty);

  const total = document.createElement('p');
  total.className = 'checkout-item-total';
  total.textContent = formatCurrency(line.lineTotal);

  row.append(image, info, total);
  return row;
}

function createTotalRow(label, value, className = '') {
  const row = document.createElement('div');
  row.className = `checkout-total-line ${className}`.trim();
  const labelNode = document.createElement('span');
  labelNode.textContent = label;
  const valueNode = document.createElement('span');
  valueNode.textContent = value;
  row.append(labelNode, valueNode);
  return row;
}

function renderEmptyState(block, productListPath) {
  const emptyState = document.createElement('div');
  emptyState.className = 'checkout-empty-state';
  emptyState.innerHTML = `
    <h2>Your cart is empty</h2>
    <p>Add some books before checking out.</p>
  `;
  emptyState.append(createLink(productListPath, 'Browse books', 'checkout-link-btn'));
  block.append(emptyState);
}

function renderConfirmation(block, productListPath) {
  const confirmation = document.createElement('div');
  confirmation.className = 'checkout-confirmation';
  confirmation.innerHTML = `
    <h2>Thank you! Your order is confirmed.</h2>
    <p>Your books are on their way.</p>
  `;
  confirmation.append(createLink(productListPath, 'Continue shopping', 'checkout-link-btn'));
  block.append(confirmation);
}

export default async function decorate(block) {
  const productListPath = `${getBasePathPrefix()}/product-list`;
  const products = await loadProducts(getSourcePath(block));
  const productsById = new Map();
  products.forEach((product) => {
    const id = resolveProductId(product);
    if (id) productsById.set(id, product);
  });

  const render = (confirmed = false) => {
    block.textContent = '';

    if (confirmed) {
      renderConfirmation(block, productListPath);
      return;
    }

    const items = getCartItems();
    if (!items.length) {
      renderEmptyState(block, productListPath);
      return;
    }

    const lines = items.map((item) => {
      const product = productsById.get(item.id) || item.product || {};
      const price = getProductPrice(product);
      return {
        id: item.id,
        title: product.title || item.product?.title || item.id,
        author: product.author || item.product?.author || '',
        image: product.image || item.product?.image || '',
        price,
        quantity: item.quantity,
        lineTotal: price * item.quantity,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

    const wrapper = document.createElement('div');
    wrapper.className = 'checkout-view';

    const heading = document.createElement('h1');
    heading.className = 'checkout-title';
    heading.textContent = 'Checkout';

    const subtitle = document.createElement('p');
    subtitle.className = 'checkout-subtitle';
    subtitle.textContent = 'Review your order before confirming';

    const grid = document.createElement('div');
    grid.className = 'checkout-grid';

    const itemsCard = document.createElement('section');
    itemsCard.className = 'checkout-card checkout-items-card';
    const itemsTitle = document.createElement('h2');
    itemsTitle.textContent = 'Order Items (Read Only)';
    const itemList = document.createElement('ul');
    itemList.className = 'checkout-item-list';
    lines.forEach((line) => itemList.append(createItemRow(line)));
    itemsCard.append(itemsTitle, itemList);

    const totalsCard = document.createElement('aside');
    totalsCard.className = 'checkout-card checkout-totals-card';
    const totalsTitle = document.createElement('h2');
    totalsTitle.textContent = 'Order Summary';
    totalsCard.append(
      totalsTitle,
      createTotalRow('Subtotal', formatCurrency(subtotal)),
      createTotalRow('Shipping', 'FREE', 'checkout-total-free'),
      createTotalRow('Total', formatCurrency(subtotal), 'checkout-total-grand'),
    );

    const sideColumn = document.createElement('div');
    sideColumn.className = 'checkout-side';
    sideColumn.append(totalsCard);
    grid.append(itemsCard, sideColumn);

    const nextSteps = document.createElement('section');
    nextSteps.className = 'checkout-card checkout-next-steps';
    const nextTitle = document.createElement('h2');
    nextTitle.textContent = 'Next Steps';
    const stepList = document.createElement('ul');
    stepList.className = 'checkout-step-list';
    ['Review your order', 'Confirm purchase', 'View confirmation page'].forEach((text) => {
      const step = document.createElement('li');
      step.textContent = text;
      stepList.append(step);
    });

    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'checkout-confirm-btn';
    confirmButton.textContent = 'Confirm Order';
    confirmButton.addEventListener('click', () => {
      addAccountOrder({
        status: 'Processing',
        total: subtotal,
        items: lines.map((line) => ({
          title: line.title,
          author: line.author,
          image: line.image,
          quantity: line.quantity,
          price: line.price,
        })),
      });
      getCartItems().forEach((item) => removeCartItem(item.id));
      render(true);
    });

    nextSteps.append(nextTitle, stepList, confirmButton);
    sideColumn.append(nextSteps);

    wrapper.append(heading, subtitle, grid);
    block.append(wrapper);
  };

  render();
}
