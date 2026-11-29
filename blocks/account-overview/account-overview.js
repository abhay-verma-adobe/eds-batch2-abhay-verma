import {
  ACCOUNT_PROFILE,
  formatCurrency,
  formatOrderDate,
  getAccountBasePrefix,
  getAccountOrders,
} from '../../scripts/account.js';

function getInitials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function createProfileCard() {
  const card = document.createElement('section');
  card.className = 'account-card account-profile';

  const header = document.createElement('div');
  header.className = 'account-profile-header';

  const avatar = document.createElement('span');
  avatar.className = 'account-avatar';
  avatar.textContent = getInitials(ACCOUNT_PROFILE.name);

  const details = document.createElement('div');
  details.className = 'account-profile-details';

  const name = document.createElement('h2');
  name.textContent = ACCOUNT_PROFILE.name;

  const email = document.createElement('p');
  email.textContent = ACCOUNT_PROFILE.email;

  details.append(name, email);

  header.append(avatar, details);

  const list = document.createElement('dl');
  list.className = 'account-meta-list';
  [
    ['Member since', ACCOUNT_PROFILE.memberSince],
    ['Email', ACCOUNT_PROFILE.email],
    ['Location', ACCOUNT_PROFILE.location],
  ].forEach(([label, value]) => {
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = value;
    list.append(term, detail);
  });

  card.append(header, list);
  return card;
}

function createQuickLinksCard(ordersUrl) {
  const card = document.createElement('section');
  card.className = 'account-card account-quick-links';

  const title = document.createElement('h2');
  title.textContent = 'Quick Links';

  const list = document.createElement('div');
  list.className = 'account-links-grid';

  const quickLinks = [
    {
      title: 'My Orders',
      description: 'View and track your orders',
      icon: '/icons/cart.svg',
      href: ordersUrl,
    },
    {
      title: 'Profile Settings',
      description: 'Update your information',
      icon: '/icons/account.svg',
      href: '#',
    },
  ];

  quickLinks.forEach((item) => {
    const link = document.createElement('a');
    link.className = 'account-quick-link';
    link.href = item.href;

    const icon = document.createElement('img');
    icon.className = 'account-quick-link-icon';
    icon.src = item.icon;
    icon.alt = '';

    const text = document.createElement('div');
    text.className = 'account-quick-link-text';

    const linkTitle = document.createElement('h3');
    linkTitle.textContent = item.title;

    const description = document.createElement('p');
    description.textContent = item.description;

    const chevron = document.createElement('span');
    chevron.className = 'account-quick-link-chevron';
    chevron.textContent = '›';

    text.append(linkTitle, description);
    link.append(icon, text, chevron);
    list.append(link);
  });

  card.append(title, list);
  return card;
}

function createStatusBadge(status) {
  const statusClassName = `${status || 'processing'}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const badge = document.createElement('span');
  badge.className = `account-status account-status-${statusClassName}`;
  badge.textContent = status;
  return badge;
}

function createRecentOrders(orders, ordersUrl) {
  const card = document.createElement('section');
  card.className = 'account-card account-recent-orders';

  const header = document.createElement('div');
  header.className = 'account-recent-orders-header';

  const title = document.createElement('h2');
  title.textContent = 'Recent Orders';

  const viewAll = document.createElement('a');
  viewAll.href = ordersUrl;
  viewAll.textContent = 'View All Orders';

  header.append(title, viewAll);

  if (!orders.length) {
    const empty = document.createElement('p');
    empty.className = 'account-orders-empty';
    empty.textContent = 'No recent orders found in local storage.';
    card.append(header, empty);
    return card;
  }

  const table = document.createElement('table');
  table.className = 'account-orders-table';

  const tableHead = document.createElement('thead');
  const headRow = document.createElement('tr');
  ['Order ID', 'Date', 'Items', 'Total', 'Status', 'Action'].forEach((label) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    headRow.append(th);
  });
  tableHead.append(headRow);

  const tableBody = document.createElement('tbody');
  orders.forEach((order) => {
    const row = document.createElement('tr');

    const action = document.createElement('a');
    action.href = `${ordersUrl}#${order.orderId}`;
    action.textContent = 'View Details';

    const statusCell = document.createElement('td');
    statusCell.append(createStatusBadge(order.status));

    row.append(
      Object.assign(document.createElement('td'), { textContent: order.orderId }),
      Object.assign(document.createElement('td'), { textContent: formatOrderDate(order.date) }),
      Object.assign(document.createElement('td'), { textContent: String(order.itemsCount) }),
      Object.assign(document.createElement('td'), { textContent: formatCurrency(order.total) }),
      statusCell,
      Object.assign(document.createElement('td'), { className: 'account-row-action' }),
    );

    row.lastElementChild.append(action);
    tableBody.append(row);
  });

  table.append(tableHead, tableBody);

  const mobileList = document.createElement('ul');
  mobileList.className = 'account-recent-orders-mobile';

  orders.forEach((order) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `${ordersUrl}#${order.orderId}`;

    const icon = document.createElement('img');
    icon.src = '/icons/book.svg';
    icon.alt = '';

    const details = document.createElement('div');
    details.className = 'account-mobile-order-details';

    const topLine = document.createElement('p');
    topLine.textContent = order.orderId;

    const meta = document.createElement('p');
    meta.textContent = `${formatOrderDate(order.date)} · ${order.itemsCount} items`;

    details.append(topLine, meta);

    const amount = document.createElement('div');
    amount.className = 'account-mobile-order-amount';

    const total = document.createElement('p');
    total.textContent = formatCurrency(order.total);

    amount.append(total, createStatusBadge(order.status));

    link.append(icon, details, amount);
    item.append(link);
    mobileList.append(item);
  });

  card.append(header, table, mobileList);
  return card;
}

function createBreadcrumb(prefix) {
  const nav = document.createElement('nav');
  nav.className = 'account-breadcrumb';
  nav.setAttribute('aria-label', 'Breadcrumb');

  const list = document.createElement('ol');
  const homeItem = document.createElement('li');
  const homeLink = document.createElement('a');
  homeLink.href = `${prefix}/home`;
  homeLink.textContent = 'Home';

  const accountItem = document.createElement('li');
  accountItem.textContent = 'My account';

  homeItem.append(homeLink);
  list.append(homeItem, accountItem);
  nav.append(list);
  return nav;
}

export default function decorate(block) {
  const prefix = getAccountBasePrefix();
  const ordersUrl = `${prefix}/account-orders`;
  const orders = getAccountOrders();

  block.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'account-overview-view';

  const heading = document.createElement('h1');
  heading.className = 'account-title';
  heading.textContent = 'My Account';

  const subtitle = document.createElement('p');
  subtitle.className = 'account-subtitle';
  subtitle.textContent = 'Manage your profile, orders and more.';

  const topGrid = document.createElement('div');
  topGrid.className = 'account-top-grid';
  topGrid.append(createProfileCard(), createQuickLinksCard(ordersUrl));

  wrapper.append(
    createBreadcrumb(prefix),
    heading,
    subtitle,
    topGrid,
    createRecentOrders(orders, ordersUrl),
  );

  block.append(wrapper);
}
