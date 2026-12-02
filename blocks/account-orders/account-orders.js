import {
  formatCurrency,
  formatOrderDate,
  getAccountBasePrefix,
  getAccountOrders,
} from '../../scripts/account.js';

function getStatusKey(status) {
  return `${status || ''}`
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function createItemsList(items = []) {
  const list = document.createElement('ul');
  list.className = 'account-order-items';
  items.forEach((item) => {
    const row = document.createElement('li');
    const title = document.createElement('span');
    title.className = 'account-order-item-title';
    title.textContent = item.title;
    const meta = document.createElement('span');
    meta.className = 'account-order-item-meta';
    meta.textContent = `${item.author} · Qty ${item.quantity} × ${formatCurrency(item.price)}`;
    row.append(title, meta);
    list.append(row);
  });
  return list;
}

function createStatusBadge(status) {
  const badge = document.createElement('span');
  const statusKey = getStatusKey(status);
  badge.className = `account-status account-status-${statusKey}`;
  badge.textContent = status;
  return badge;
}

function getProgressStep(statusKey) {
  if (statusKey === 'processing') return 1;
  if (statusKey === 'shipped') return 2;
  if (statusKey === 'out-for-delivery' || statusKey === 'delivered') return 3;
  return 0;
}

function createProgressTracker(statusKey) {
  const steps = ['Placed', 'Shipped', 'Delivered'];
  const currentStep = getProgressStep(statusKey);

  const tracker = document.createElement('ol');
  tracker.className = 'account-order-progress';
  tracker.setAttribute('aria-label', 'Order progress');

  steps.forEach((step, index) => {
    const stepNode = document.createElement('li');
    const stepNumber = index + 1;
    const isComplete = stepNumber <= currentStep;
    stepNode.className = isComplete ? 'is-complete' : '';

    if (statusKey === 'cancelled' || statusKey === 'canceled' || statusKey === 'canclled') {
      stepNode.className = '';
    }

    const dot = document.createElement('span');
    dot.className = 'account-order-progress-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = ' ';

    const label = document.createElement('span');
    label.className = 'account-order-progress-label';
    label.textContent = step;

    stepNode.append(dot, label);
    tracker.append(stepNode);
  });

  return tracker;
}

function createItemPreviewCard(item) {
  const preview = document.createElement('div');
  preview.className = 'account-order-item-preview';
  preview.title = item.title;

  if (item.image) {
    const image = document.createElement('img');
    image.className = 'account-order-item-preview-image';
    image.src = item.image;
    image.alt = item.title || 'Book cover';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.width = 46;
    image.height = 64;
    preview.append(image);
    return preview;
  }

  const initials = document.createElement('span');
  initials.className = 'account-order-item-preview-text';
  initials.textContent = `${item.title || '?'}`
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  preview.append(initials);
  return preview;
}

function createItemsPreview(items = []) {
  const container = document.createElement('div');
  container.className = 'account-order-item-previews';

  items.slice(0, 3).forEach((item) => {
    container.append(createItemPreviewCard(item));
  });

  if (items.length > 3) {
    const extra = document.createElement('span');
    extra.className = 'account-order-item-extra';
    extra.textContent = `+${items.length - 3}`;
    container.append(extra);
  }

  return container;
}

function getDetailsId(orderId) {
  return `account-order-details-${`${orderId || ''}`.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}`;
}

function createOrderCard(order, detailsItemsMap) {
  const card = document.createElement('article');
  card.className = 'account-order-card';
  card.id = order.orderId;

  card.dataset.status = order.statusKey;

  const top = document.createElement('div');
  top.className = 'account-order-top';

  const title = document.createElement('h2');
  title.className = 'account-order-id';
  title.textContent = `Order #${order.orderId}`;

  const meta = document.createElement('p');
  meta.className = 'account-order-meta';
  meta.textContent = `${formatOrderDate(order.date)} · ${order.itemsCount} ${order.itemsCount === 1 ? 'item' : 'items'} · ${formatCurrency(order.total)}`;

  top.append(title, meta);

  const middle = document.createElement('div');
  middle.className = 'account-order-middle';
  middle.append(createItemsPreview(order.items || []));

  const statusZone = document.createElement('div');
  statusZone.className = 'account-order-status-zone';
  statusZone.append(createStatusBadge(order.status), createProgressTracker(order.statusKey));

  const actions = document.createElement('div');
  actions.className = 'account-order-actions';

  const viewButton = document.createElement('button');
  viewButton.type = 'button';
  viewButton.className = 'account-order-view-btn';
  viewButton.textContent = 'View details';
  viewButton.setAttribute('aria-expanded', 'false');

  const details = document.createElement('div');
  details.id = getDetailsId(order.orderId);
  details.className = 'account-order-details';
  details.hidden = true;
  detailsItemsMap.set(details, order.items || []);
  viewButton.setAttribute('aria-controls', details.id);

  actions.append(viewButton);

  card.append(top, middle, statusZone, actions, details);
  return card;
}

function sortOrders(orders, sortBy) {
  const list = [...orders];
  if (sortBy === 'oldest') {
    return list.sort((first, second) => first.dateSortValue - second.dateSortValue);
  }
  if (sortBy === 'amount-high') {
    return list.sort((first, second) => second.total - first.total);
  }
  if (sortBy === 'amount-low') {
    return list.sort((first, second) => first.total - second.total);
  }
  return list.sort((first, second) => second.dateSortValue - first.dateSortValue);
}

function filterOrders(orders, { searchTerm, statusFilter }) {
  return orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.statusKey === statusFilter;
    if (!matchesStatus) return false;

    if (!searchTerm) return true;

    const query = searchTerm.toLowerCase();
    return order.searchableText.includes(query);
  });
}

export default function decorate(block) {
  document.body.classList.add('account-orders-page');

  const renderedBlock = document.querySelector('.account-orders.block[data-orders-rendered="true"]');
  if (renderedBlock && renderedBlock !== block) {
    block.textContent = '';
    block.style.display = 'none';
    return;
  }
  block.dataset.ordersRendered = 'true';

  const prefix = getAccountBasePrefix();
  const orders = getAccountOrders().map((order) => {
    const dateSortValue = Date.parse(`${order.date}T00:00:00`);
    return {
      ...order,
      statusKey: getStatusKey(order.status),
      dateSortValue: Number.isNaN(dateSortValue) ? 0 : dateSortValue,
      searchableText: [
        `${order.orderId || ''}`,
        ...(order.items || []).map((item) => `${item.title || ''}`),
      ].join(' ').toLowerCase(),
    };
  });

  block.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'account-orders-view';

  const back = document.createElement('a');
  back.className = 'account-back-link';
  back.href = `${prefix}/account`;
  back.textContent = '← Back to account';

  const heading = document.createElement('h1');
  heading.className = 'account-title';
  heading.textContent = 'My Orders';

  const subtitle = document.createElement('p');
  subtitle.className = 'account-subtitle';
  subtitle.textContent = 'Select an order to see the books in it.';

  wrapper.append(back, heading, subtitle);

  if (!orders.length) {
    const empty = document.createElement('p');
    empty.className = 'account-empty';
    empty.textContent = 'You have not placed any orders yet.';
    wrapper.append(empty);
    block.append(wrapper);
    return;
  }

  const controls = document.createElement('div');
  controls.className = 'account-orders-controls';

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'account-orders-search';
  search.placeholder = 'Search orders or books';
  search.setAttribute('aria-label', 'Search orders');

  const statusFilter = document.createElement('select');
  statusFilter.className = 'account-orders-filter';
  statusFilter.setAttribute('aria-label', 'Filter by order status');
  [
    ['all', 'All'],
    ['processing', 'Processing'],
    ['shipped', 'Shipped'],
    ['out-for-delivery', 'Out for delivery'],
    ['delivered', 'Delivered'],
    ['cancelled', 'Cancelled'],
  ].forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    statusFilter.append(option);
  });

  const sort = document.createElement('select');
  sort.className = 'account-orders-sort';
  sort.setAttribute('aria-label', 'Sort orders');
  [
    ['newest', 'Newest first'],
    ['oldest', 'Oldest first'],
    ['amount-high', 'Amount high to low'],
    ['amount-low', 'Amount low to high'],
  ].forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    sort.append(option);
  });

  controls.append(statusFilter, search, sort);

  const card = document.createElement('section');
  card.className = 'account-card account-orders-card';

  const list = document.createElement('div');
  list.className = 'account-orders-list';
  card.append(list);
  const detailsItemsMap = new WeakMap();
  const noResult = document.createElement('p');
  noResult.className = 'account-empty';
  noResult.textContent = 'No orders match your filters.';

  const cardByOrderId = new Map();
  const orderModels = orders;
  let deferredRenderTimer = 0;

  const renderOrderCards = (sortedOrders) => {
    const fragment = document.createDocumentFragment();
    sortedOrders.forEach((order) => {
      let cardNode = cardByOrderId.get(order.orderId);
      if (!cardNode) {
        cardNode = createOrderCard(order, detailsItemsMap);
        cardByOrderId.set(order.orderId, cardNode);
      }
      fragment.append(cardNode);
    });
    list.replaceChildren(fragment);
  };

  const renderCards = ({ deferLargeList = false } = {}) => {
    window.clearTimeout(deferredRenderTimer);
    const filtered = filterOrders(orderModels, {
      searchTerm: search.value.trim(),
      statusFilter: statusFilter.value,
    });
    const sorted = sortOrders(filtered, sort.value);

    if (!sorted.length) {
      list.replaceChildren(noResult);
      return;
    }

    if (deferLargeList && sorted.length > 2) {
      renderOrderCards(sorted.slice(0, 2));
      deferredRenderTimer = window.setTimeout(() => {
        renderOrderCards(sorted);
      }, 0);
      return;
    }

    renderOrderCards(sorted);
  };

  list.addEventListener('click', (event) => {
    const button = event.target.closest('.account-order-view-btn');
    if (!button || !list.contains(button)) return;

    const detailsId = button.getAttribute('aria-controls');
    if (!detailsId) return;

    const details = document.getElementById(detailsId);
    if (!details) return;

    const willOpen = details.hidden;
    if (willOpen && !details.hasChildNodes()) {
      details.append(createItemsList(detailsItemsMap.get(details)));
    }

    details.hidden = !willOpen;
    button.textContent = willOpen ? 'Hide details' : 'View details';
    button.setAttribute('aria-expanded', `${willOpen}`);
  });

  let searchTimer = 0;
  search.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(renderCards, 120);
  });
  statusFilter.addEventListener('change', renderCards);
  sort.addEventListener('change', renderCards);

  renderCards({ deferLargeList: true });
  wrapper.append(controls, card);
  block.append(wrapper);
}
