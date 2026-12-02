import { decorateIcons, getMetadata } from '../../scripts/aem.js';
import {
  CART_COUNT_STORAGE_KEY,
  CART_ITEMS_STORAGE_KEY,
  getCartCount,
  getCartItems,
} from '../../scripts/cart.js';
import { loadFragment } from '../fragment/fragment.js';

// media query match that indicates mobile/tablet width
const isDesktop = window.matchMedia('(min-width: 900px)');
const isSmallScreen = window.matchMedia('(max-width: 599px)');
const SUPPORTED_CATEGORY_LINKS = [
  { label: 'Fiction', href: '/category/fiction' },
  { label: 'Non-Fiction', href: '/category/non-fiction' },
  { label: 'Self-Help', href: '/category/self-help' },
  { label: 'Children', href: '/category/children' },
  { label: 'Business', href: '/category/business' },
];

function normalizeInternalPath(path) {
  const normalizedPath = path.replace(/^\/capstone(?=\/|$)/, '') || '/';
  if (/^\/(?:home|index)\/?$/.test(normalizedPath)) return '/';
  return normalizedPath;
}

function normalizeInternalHref(href) {
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return href;
    return `${normalizeInternalPath(url.pathname)}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

/**
 * Closes the open nav dropdown (desktop) or the nav menu (mobile) on Escape
 * @param {KeyboardEvent} e keydown event
 */
function closeOnEscape(e) {
  if (e.code === 'Escape') {
    const nav = document.getElementById('nav');
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections);
      navSectionExpanded.focus();
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections);
      nav.querySelector('button').focus();
    }
  }
}

/**
 * Closes the open nav dropdown (desktop) or the nav menu (mobile) when focus leaves the nav
 * @param {FocusEvent} e focusout event
 */
function closeOnFocusLost(e) {
  const nav = e.currentTarget;
  if (!nav.contains(e.relatedTarget)) {
    const navSections = nav.querySelector('.nav-sections');
    if (!navSections) return;
    const navSectionExpanded = navSections.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(navSections, false);
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, navSections, false);
    }
  }
}

/**
 * Toggles all nav sections
 * @param {Element} sections The container element
 * @param {Boolean|string} expanded Whether the element should be expanded or collapsed
 */
function toggleAllNavSections(sections, expanded = false) {
  if (!sections) return;
  sections.querySelectorAll('.nav-drop > button').forEach((button) => {
    button.setAttribute('aria-expanded', expanded);
  });
}

function promoteStandaloneCategoryDropdown(navSections) {
  if (!navSections) return;
  const wrapper = navSections.querySelector(':scope .default-content-wrapper');
  if (!wrapper) return;

  const categoryTrigger = [...wrapper.children].find((node) => {
    if (node.tagName !== 'P') return false;
    return node.textContent.trim().toLowerCase() === 'categories';
  });

  if (!categoryTrigger) return;
  const categoryList = categoryTrigger.nextElementSibling;
  if (!categoryList || categoryList.tagName !== 'UL') return;

  const dropdown = document.createElement('div');
  dropdown.className = 'nav-drop nav-drop-standalone';

  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  button.textContent = categoryTrigger.textContent.trim();

  dropdown.append(button, categoryList);
  categoryTrigger.replaceWith(dropdown);
}

function bindNavDropdowns(navSections) {
  if (!navSections) return;
  navSections.querySelectorAll('.nav-drop > button').forEach((button) => {
    if (button.dataset.dropdownBound === 'true') return;
    button.dataset.dropdownBound = 'true';
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      if (isDesktop.matches) {
        button.focus();
        toggleAllNavSections(navSections);
      }
      button.setAttribute('aria-expanded', !expanded);
    });
  });
}

function normalizeStandaloneCategoryLinks(navSections) {
  const dropdownList = navSections?.querySelector(':scope .nav-drop-standalone > ul');
  if (!dropdownList) return;

  dropdownList.textContent = '';
  SUPPORTED_CATEGORY_LINKS.forEach((item) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = item.label;
    link.href = item.href;
    li.append(link);
    dropdownList.append(li);
  });
}

/**
 * Toggles the entire nav
 * @param {Element} nav The container element
 * @param {Element} navSections The nav sections within the container element
 * @param {*} forceExpanded Optional param to force nav expand behavior when not null
 */
function toggleMenu(nav, navSections, forceExpanded = null) {
  const expanded = forceExpanded !== null ? !forceExpanded : nav.getAttribute('aria-expanded') === 'true';
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = (expanded || isDesktop.matches) ? '' : 'hidden';
  // the desktop nav is always expanded, so aria-expanded only applies to the mobile menu
  if (isDesktop.matches) nav.removeAttribute('aria-expanded');
  else nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  toggleAllNavSections(navSections, expanded || isDesktop.matches ? 'false' : 'true');
  button.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');

  // enable menu collapse on escape keypress
  if (!expanded || isDesktop.matches) {
    // collapse menu on escape press
    window.addEventListener('keydown', closeOnEscape);
    // collapse menu on focus lost
    nav.addEventListener('focusout', closeOnFocusLost);
  } else {
    window.removeEventListener('keydown', closeOnEscape);
    nav.removeEventListener('focusout', closeOnFocusLost);
  }
}

function markActiveNavItem(navSections) {
  if (!navSections) return;
  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  navSections.querySelectorAll(':scope a[href]').forEach((link) => {
    const linkPath = new URL(link.href).pathname.replace(/\/$/, '') || '/';
    if (linkPath === currentPath) link.classList.add('active');
  });
}

function getToolType(text) {
  const normalized = text.toLowerCase();
  if (normalized.includes('search')) return 'search';
  if (normalized.includes('account')) return 'account';
  if (normalized.includes('cart')) return 'cart';
  return null;
}

function createNavSearchForm(actionPath) {
  const form = document.createElement('form');
  form.className = 'nav-search';
  form.setAttribute('role', 'search');
  form.action = actionPath;
  form.innerHTML = `<input type="search" name="q" placeholder="Search for books..." aria-label="Search for books">
    <button class="nav-search-button" type="submit" aria-label="Search"><span class="icon icon-search"></span></button>`;
  return form;
}

function setupMobileSearchOverlay(form, actionPath) {
  const overlay = document.createElement('div');
  overlay.className = 'nav-search-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `<div class="nav-search-overlay-panel">
      <div class="nav-search-overlay-topbar">
        <button class="nav-search-overlay-close" type="button" aria-label="Close search">←</button>
        <p class="nav-search-overlay-title">Search</p>
      </div>
      <form class="nav-search-overlay-form" role="search" action="${actionPath}">
        <span class="nav-search-overlay-icon icon icon-search"></span>
        <input type="search" name="q" placeholder="Search for products, books, authors..." aria-label="Search">
      </form>
    </div>`;
  document.body.append(overlay);
  decorateIcons(overlay);

  const overlayInput = overlay.querySelector('.nav-search-overlay-form input[type="search"]');
  const openOverlay = () => {
    overlay.hidden = false;
    document.body.classList.add('search-overlay-open');
    window.requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      overlayInput.focus();
    });
  };
  const closeOverlay = () => {
    overlay.classList.remove('is-open');
    overlay.hidden = true;
    document.body.classList.remove('search-overlay-open');
  };

  form.addEventListener('submit', (e) => {
    if (!isSmallScreen.matches) return;
    e.preventDefault();
    openOverlay();
  });
  form.querySelector('.nav-search-button').addEventListener('click', (e) => {
    if (!isSmallScreen.matches) return;
    e.preventDefault();
    openOverlay();
  });
  overlay.querySelector('.nav-search-overlay-close').addEventListener('click', closeOverlay);
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || overlay.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    closeOverlay();
  }, true);
  isSmallScreen.addEventListener('change', (e) => {
    if (e.matches) return;
    closeOverlay();
  });
}

function renderCartBadge(cartLink, count) {
  if (!cartLink) return;
  let badge = cartLink.querySelector(':scope > .nav-cart-badge');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'nav-cart-badge';
    badge.hidden = true;
    cartLink.append(badge);
  }

  if (count <= 0) {
    badge.hidden = true;
    cartLink.setAttribute('aria-label', 'Cart');
    return;
  }

  badge.hidden = false;
  badge.textContent = count > 99 ? '99+' : String(count);
  const itemLabel = count === 1 ? 'item' : 'items';
  cartLink.setAttribute('aria-label', `Cart (${count} ${itemLabel})`);
}

function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function buildMiniCartItem(item) {
  const row = document.createElement('li');
  row.className = 'nav-mini-cart-item';

  const title = document.createElement('span');
  title.className = 'nav-mini-cart-item-title';
  title.textContent = item.product?.title || item.id || 'Book';

  const meta = document.createElement('span');
  meta.className = 'nav-mini-cart-item-meta';
  const quantity = Number(item.quantity) || 1;
  const lineTotal = (Number(item.product?.price) || 0) * quantity;
  meta.textContent = `Qty ${quantity} · ${formatCurrency(lineTotal)}`;

  row.append(title, meta);
  return row;
}

function createMiniCartPanel() {
  const panel = document.createElement('div');
  panel.className = 'nav-mini-cart';
  panel.hidden = true;
  panel.innerHTML = `
    <p class="nav-mini-cart-title">Mini cart</p>
    <ul class="nav-mini-cart-items"></ul>
    <p class="nav-mini-cart-empty" hidden>Your cart is empty.</p>
    <div class="nav-mini-cart-summary">
      <span>Subtotal</span>
      <strong class="nav-mini-cart-subtotal"></strong>
    </div>
    <div class="nav-mini-cart-actions">
      <a class="nav-mini-cart-link nav-mini-cart-link-secondary" href="/cart">View cart</a>
      <a class="nav-mini-cart-link nav-mini-cart-link-primary" href="/checkout">Checkout</a>
    </div>
  `;
  return panel;
}

function renderMiniCart(panel) {
  if (!panel) return;
  const items = getCartItems();
  const list = panel.querySelector('.nav-mini-cart-items');
  const empty = panel.querySelector('.nav-mini-cart-empty');
  const subtotal = panel.querySelector('.nav-mini-cart-subtotal');
  if (!list || !empty || !subtotal) return;

  list.textContent = '';
  const visibleItems = items.slice(0, 3);
  visibleItems.forEach((item) => list.append(buildMiniCartItem(item)));
  empty.hidden = items.length > 0;
  list.hidden = items.length === 0;

  const total = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 1;
    const price = Number(item.product?.price) || 0;
    return sum + (quantity * price);
  }, 0);
  subtotal.textContent = formatCurrency(total);
}

function decorateNavTools(navTools) {
  if (!navTools) return;
  const toolLabels = {
    search: 'Search',
    account: 'Account',
    cart: 'Cart',
  };
  navTools.querySelectorAll(':scope a[href]').forEach((link) => {
    const toolType = getToolType(link.textContent.trim());
    if (!toolType) return;
    if (toolType === 'search') {
      const actionPath = '/product-list';
      const form = createNavSearchForm(actionPath);
      setupMobileSearchOverlay(form, actionPath);
      const container = link.closest('p');
      if (container) container.replaceWith(form);
      else link.replaceWith(form);
      return;
    }
    link.classList.add(`nav-tool-${toolType}`);
    link.classList.add('nav-tool-icon-only');
    link.setAttribute('aria-label', toolLabels[toolType]);
    link.textContent = '';
    if (!link.querySelector(':scope > span.icon')) {
      const icon = document.createElement('span');
      icon.className = `icon icon-${toolType}`;
      link.prepend(icon);
    }
  });
  decorateIcons(navTools);

  const cartLink = navTools.querySelector('.nav-tool-cart');
  if (!cartLink) return;
  cartLink.parentElement?.classList.add('nav-tool-cart-wrap');

  const miniCartPanel = createMiniCartPanel();
  cartLink.parentElement?.append(miniCartPanel);

  const closeMiniCart = () => {
    miniCartPanel.hidden = true;
    cartLink.setAttribute('aria-expanded', 'false');
  };
  const openMiniCart = () => {
    renderMiniCart(miniCartPanel);
    miniCartPanel.hidden = false;
    cartLink.setAttribute('aria-expanded', 'true');
  };

  cartLink.setAttribute('aria-haspopup', 'dialog');
  cartLink.setAttribute('aria-expanded', 'false');
  cartLink.addEventListener('click', (event) => {
    if (!isDesktop.matches) return;
    event.preventDefault();
    if (miniCartPanel.hidden) openMiniCart();
    else closeMiniCart();
  });

  document.addEventListener('click', (event) => {
    if (miniCartPanel.hidden) return;
    const { target } = event;
    if (!(target instanceof Node)) return;
    if (miniCartPanel.contains(target) || cartLink.contains(target)) return;
    closeMiniCart();
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape') closeMiniCart();
  });

  renderCartBadge(cartLink, getCartCount());
  renderMiniCart(miniCartPanel);
  window.addEventListener('cart-count-updated', (event) => {
    const updatedCount = Number.parseInt(event.detail?.count, 10);
    renderCartBadge(cartLink, Number.isNaN(updatedCount) ? getCartCount() : updatedCount);
    renderMiniCart(miniCartPanel);
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== CART_COUNT_STORAGE_KEY && event.key !== CART_ITEMS_STORAGE_KEY) return;
    renderCartBadge(cartLink, getCartCount());
    renderMiniCart(miniCartPanel);
  });
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  // load nav as fragment
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  // decorate nav DOM
  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  const classes = ['brand', 'sections', 'tools'];
  classes.forEach((c, i) => {
    const section = nav.children[i];
    if (section) section.classList.add(`nav-${c}`);
  });

  nav.querySelectorAll('a[href]').forEach((link) => {
    link.href = normalizeInternalHref(link.href);
  });

  const navBrand = nav.querySelector('.nav-brand');
  const brandLink = navBrand.querySelector('a[href]');
  if (brandLink) {
    if (brandLink.classList.contains('button')) {
      brandLink.className = '';
      const buttonContainer = brandLink.closest('.button-container');
      if (buttonContainer) buttonContainer.className = '';
    }
    brandLink.setAttribute('aria-label', 'BookNest');
    brandLink.innerHTML = '<img src="/icons/booknest-logo.svg" alt="BookNest" width="320" height="100">';
  }

  const navSections = nav.querySelector('.nav-sections');
  if (navSections) {
    promoteStandaloneCategoryDropdown(navSections);
    normalizeStandaloneCategoryLinks(navSections);

    navSections.querySelectorAll(':scope .default-content-wrapper > p > a').forEach((link) => {
      link.classList.add('nav-section-link');
    });
    navSections.querySelectorAll(':scope .default-content-wrapper > ul > li').forEach((navSection) => {
      const subList = navSection.querySelector(':scope > ul');
      if (!subList) return;
      navSection.classList.add('nav-drop');
      // wrap the dropdown label in a button so it is announced as expandable
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-expanded', false);
      [...navSection.childNodes].forEach((node) => {
        if (node !== subList) button.append(node);
      });
      navSection.prepend(button);
    });
    bindNavDropdowns(navSections);
  }
  markActiveNavItem(navSections);
  decorateNavTools(nav.querySelector('.nav-tools'));

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => toggleMenu(nav, navSections));
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');
  // prevent mobile nav behavior on window resize
  toggleMenu(nav, navSections, isDesktop.matches);
  isDesktop.addEventListener('change', () => toggleMenu(nav, navSections, isDesktop.matches));

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
