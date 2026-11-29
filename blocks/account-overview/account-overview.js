import {
  ACCOUNT_PROFILE,
  formatCurrency,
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

function getStatusKey(status) {
  return `${status || ''}`
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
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
  homeItem.append(homeLink);

  const accountItem = document.createElement('li');
  accountItem.textContent = 'My Account';

  list.append(homeItem, accountItem);
  nav.append(list);
  return nav;
}

function getOrderPreviewImages(orders) {
  return orders
    .flatMap((order) => order.items || [])
    .map((item) => item.image)
    .filter((image, index, list) => image && list.indexOf(image) === index)
    .slice(0, 3);
}

function createHeroSection(images) {
  const hero = document.createElement('section');
  hero.className = 'account-hero';

  const text = document.createElement('div');
  text.className = 'account-hero-text';

  const heading = document.createElement('h1');
  heading.className = 'account-title';
  heading.textContent = 'My Account';

  const subtitle = document.createElement('p');
  subtitle.className = 'account-subtitle';
  subtitle.textContent = 'Manage your profile, orders and more.';

  text.append(heading, subtitle);

  const visual = document.createElement('div');
  visual.className = 'account-hero-visual';

  images.forEach((image) => {
    const preview = document.createElement('img');
    preview.className = 'account-hero-book';
    preview.src = image;
    preview.alt = 'Book cover';
    preview.loading = 'lazy';
    preview.decoding = 'async';
    visual.append(preview);
  });

  if (!images.length) {
    const fallback = document.createElement('span');
    fallback.className = 'account-hero-fallback';
    fallback.textContent = '📚';
    visual.append(fallback);
  }

  hero.append(text, visual);
  return hero;
}

function createProfileCard() {
  const card = document.createElement('section');
  card.className = 'account-card account-profile';

  const title = document.createElement('h2');
  title.className = 'account-card-title';
  title.textContent = 'Profile Information';

  const header = document.createElement('div');
  header.className = 'account-profile-header';

  const avatar = document.createElement('span');
  avatar.className = 'account-avatar';
  avatar.textContent = getInitials(ACCOUNT_PROFILE.name);

  const details = document.createElement('div');
  details.className = 'account-profile-details';

  const name = document.createElement('p');
  name.className = 'account-profile-name';
  name.textContent = ACCOUNT_PROFILE.name;

  const email = document.createElement('p');
  email.className = 'account-profile-email';
  email.textContent = ACCOUNT_PROFILE.email;

  details.append(name, email);

  const editButton = document.createElement('a');
  editButton.className = 'account-edit-btn';
  editButton.href = '#';
  editButton.textContent = 'Edit';

  header.append(avatar, details, editButton);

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

  card.append(title, header, list);
  return card;
}

function createQuickLinksCard(ordersUrl) {
  const card = document.createElement('section');
  card.className = 'account-card account-quick-links';

  const title = document.createElement('h2');
  title.className = 'account-card-title';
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

function createOrderSummaryCard(orders, ordersUrl) {
  const card = document.createElement('section');
  card.className = 'account-card account-summary';

  const header = document.createElement('div');
  header.className = 'account-summary-header';

  const title = document.createElement('h2');
  title.className = 'account-card-title';
  title.textContent = 'Order Summary';

  const description = document.createElement('p');
  description.textContent = 'A quick overview of your activity';

  header.append(title, description);

  const totalOrders = orders.length;
  const activeOrders = orders.filter((order) => {
    const statusKey = getStatusKey(order.status);
    return !['delivered', 'cancelled', 'canceled', 'canclled'].includes(statusKey);
  }).length;
  const totalSpent = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);

  const stats = document.createElement('div');
  stats.className = 'account-summary-stats';
  [
    ['Total Orders', String(totalOrders)],
    ['Active Orders', String(activeOrders)],
    ['Total Spent', formatCurrency(totalSpent)],
  ].forEach(([label, value]) => {
    const stat = document.createElement('div');
    stat.className = 'account-summary-stat';
    const statValue = document.createElement('p');
    statValue.className = 'account-summary-value';
    statValue.textContent = value;
    const statLabel = document.createElement('p');
    statLabel.className = 'account-summary-label';
    statLabel.textContent = label;
    stat.append(statValue, statLabel);
    stats.append(stat);
  });

  const viewAll = document.createElement('a');
  viewAll.className = 'account-summary-btn';
  viewAll.href = ordersUrl;
  viewAll.textContent = 'View All Orders →';

  card.append(header, stats, viewAll);
  return card;
}

export default function decorate(block) {
  const prefix = getAccountBasePrefix();
  const ordersUrl = `${prefix}/account-orders`;
  const orders = getAccountOrders();
  const previewImages = getOrderPreviewImages(orders);

  block.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'account-overview-view';

  const topGrid = document.createElement('div');
  topGrid.className = 'account-top-grid';
  topGrid.append(createProfileCard(), createQuickLinksCard(ordersUrl));

  wrapper.append(
    createBreadcrumb(prefix),
    createHeroSection(previewImages),
    topGrid,
    createOrderSummaryCard(orders, ordersUrl),
  );

  block.append(wrapper);
}
