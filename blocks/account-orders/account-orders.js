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

function createOrderCard(order) {
  const card = document.createElement('article');
  card.className = 'account-order-card';
  card.id = order.orderId;

  const statusKey = getStatusKey(order.status);
  card.dataset.status = statusKey;

  const top = document.createElement('div');
  top.className = 'account-order-top';

  const title = document.createElement('h3');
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
  statusZone.append(createStatusBadge(order.status), createProgressTracker(statusKey));

  const actions = document.createElement('div');
  actions.className = 'account-order-actions';

  const viewButton = document.createElement('button');
  viewButton.type = 'button';
  viewButton.className = 'account-order-view-btn';
  viewButton.textContent = 'View details';

  const details = document.createElement('div');
  details.className = 'account-order-details';
  details.hidden = true;
  details.append(createItemsList(order.items));

  viewButton.addEventListener('click', () => {
    const isHidden = details.hidden;
    details.hidden = !isHidden;
    viewButton.textContent = isHidden ? 'Hide details' : 'View details';
  });

  actions.append(viewButton);

  card.append(top, middle, statusZone, actions, details);
  return card;
}

function sortOrders(orders, sortBy) {
  const list = [...orders];
  if (sortBy === 'oldest') {
    return list.sort((first, second) => new Date(first.date) - new Date(second.date));
  }
  if (sortBy === 'amount-high') {
    return list.sort((first, second) => second.total - first.total);
  }
  if (sortBy === 'amount-low') {
    return list.sort((first, second) => first.total - second.total);
  }
  return list.sort((first, second) => new Date(second.date) - new Date(first.date));
}

function filterOrders(orders, { searchTerm, statusFilter }) {
  return orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || getStatusKey(order.status) === statusFilter;
    if (!matchesStatus) return false;

    if (!searchTerm) return true;

    const query = searchTerm.toLowerCase();
    const inOrderId = `${order.orderId}`.toLowerCase().includes(query);
    const inItems = (order.items || []).some((item) => `${item.title || ''}`.toLowerCase().includes(query));
    return inOrderId || inItems;
  });
}

export default function decorate(block) {
  const renderedBlock = document.querySelector('.account-orders.block[data-orders-rendered="true"]');
  if (renderedBlock && renderedBlock !== block) {
    block.textContent = '';
    block.style.display = 'none';
    return;
  }
  block.dataset.ordersRendered = 'true';

  const prefix = getAccountBasePrefix();
  const orders = getAccountOrders();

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
    ['all', 'All statuses'],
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

  const renderCards = () => {
    const filtered = filterOrders(orders, {
      searchTerm: search.value.trim(),
      statusFilter: statusFilter.value,
    });
    const sorted = sortOrders(filtered, sort.value);

    list.textContent = '';
    if (!sorted.length) {
      const noResult = document.createElement('p');
      noResult.className = 'account-empty';
      noResult.textContent = 'No orders match your filters.';
      list.append(noResult);
      return;
    }

    sorted.forEach((order) => {
      list.append(createOrderCard(order));
    });
  };

  search.addEventListener('input', renderCards);
  statusFilter.addEventListener('change', renderCards);
  sort.addEventListener('change', renderCards);

  renderCards();
  wrapper.append(controls, card);
  block.append(wrapper);
}
