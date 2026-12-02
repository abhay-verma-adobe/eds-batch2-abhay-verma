import { decorateIcons } from '../../scripts/aem.js';
import { getAccountBasePrefix } from '../../scripts/account.js';
import { normalizeKey, toTitleCase } from '../../scripts/text.js';

const DEFAULT_NAV_PATHS = {
  profile: '/account',
  orders: '/account-orders',
  wishlist: '/wishlist',
  addresses: '/addresses',
  signout: '/',
};

const DEFAULT_ICON_NAMES = {
  profile: 'account',
  orders: 'cart',
  wishlist: 'heart',
  addresses: 'book',
  signout: 'user',
};

function resolveHref(label, prefix, authoredHref = '') {
  const configuredHref = `${authoredHref || ''}`.trim();
  if (configuredHref) {
    try {
      const url = new URL(configuredHref, window.location.origin);
      return `${url.pathname}${url.search || ''}${url.hash || ''}`;
    } catch {
      return configuredHref;
    }
  }

  const key = normalizeKey(label);
  const route = DEFAULT_NAV_PATHS[key];
  if (!route) return '#';
  return `${prefix}${route}`.replace(/\/{2,}/g, '/');
}

function getIconNode(cell, label) {
  const icon = cell.querySelector('.icon');
  if (icon) return icon;

  const iconName = DEFAULT_ICON_NAMES[normalizeKey(label)] || 'account';
  const fallback = document.createElement('span');
  fallback.className = `icon icon-${iconName}`;
  return fallback;
}

function getRows(block) {
  return [...block.querySelectorAll(':scope > div')]
    .map((row) => {
      const cells = [...row.querySelectorAll(':scope > div')];
      if (cells.length < 2) return null;
      const label = cells[0].textContent.trim();
      if (!label) return null;
      const authoredLink = row.querySelector('a[href]');
      return {
        label,
        iconNode: getIconNode(cells[1], label),
        authoredHref: authoredLink?.getAttribute('href') || '',
      };
    })
    .filter(Boolean);
}

export default function decorate(block) {
  const prefix = getAccountBasePrefix();
  const rows = getRows(block);

  block.textContent = '';

  const card = document.createElement('nav');
  card.className = 'account-nav-card';
  card.setAttribute('aria-label', 'Account navigation');

  const title = document.createElement('h2');
  title.className = 'account-nav-title';
  title.textContent = 'Account Navigation';

  const list = document.createElement('ul');
  list.className = 'account-nav-list';

  rows.forEach(({ label, iconNode, authoredHref }) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'account-nav-link';
    link.href = resolveHref(label, prefix, authoredHref);

    const iconWrap = document.createElement('span');
    iconWrap.className = 'account-nav-icon';
    iconWrap.append(iconNode.cloneNode(true));

    const text = document.createElement('span');
    text.className = 'account-nav-text';
    text.textContent = toTitleCase(label);

    const chevron = document.createElement('span');
    chevron.className = 'account-nav-chevron';
    chevron.textContent = '›';

    link.append(iconWrap, text, chevron);
    item.append(link);
    list.append(item);
  });

  card.append(title, list);
  block.append(card);
  decorateIcons(block);
}

