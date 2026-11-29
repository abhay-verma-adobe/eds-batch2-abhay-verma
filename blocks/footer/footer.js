import { getMetadata } from '../../scripts/aem.js';

const LABEL_OVERRIDES = { faqs: 'FAQs' };

function getBasePrefix() {
  return window.location.pathname.startsWith('/capstone') ? '/capstone' : '';
}

function toLabel(path) {
  const slug = path.replace(/^\//, '');
  return LABEL_OVERRIDES[slug] || slug.charAt(0).toUpperCase() + slug.slice(1);
}

function getRows(source) {
  const container = source.querySelector('.footer') || source;
  return [...container.querySelectorAll(':scope > div')]
    .map((row) => {
      const cell = row.firstElementChild || row;
      return { text: cell.textContent.trim(), anchor: cell.querySelector('a') };
    })
    .filter((row) => row.text);
}

/**
 * Groups authored rows into columns. A plain-text row (no link, no leading slash)
 * starts a new column; following link rows belong to it. Copyright is handled separately.
 */
function groupRows(rows) {
  const groups = [];
  let group = null;
  rows.forEach(({ text, anchor }) => {
    if (/^copyright/i.test(text)) return;
    const isLinkRow = Boolean(anchor) || text.startsWith('/');
    if (!isLinkRow) {
      group = { heading: text, links: [] };
      groups.push(group);
      return;
    }
    if (!group) {
      group = { heading: '', links: [] };
      groups.push(group);
    }
    if (anchor) {
      group.links.push({ href: anchor.getAttribute('href'), label: anchor.textContent.trim() });
    } else {
      group.links.push({ href: `${getBasePrefix()}${text}`, label: toLabel(text) });
    }
  });
  return groups;
}

function buildColumn({ heading, links }) {
  const column = document.createElement('section');
  column.className = 'footer-column';
  if (heading) {
    const title = document.createElement('button');
    title.type = 'button';
    title.className = 'footer-heading footer-section-toggle';
    title.setAttribute('aria-expanded', 'true');
    title.textContent = heading;
    column.append(title);
  }
  const list = document.createElement('ul');
  list.className = 'footer-list';
  links.forEach(({ href, label }) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    if (/^https?:/.test(href)) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
    item.append(link);
    list.append(item);
  });
  column.append(list);
  return column;
}

function setupResponsiveAccordion(block) {
  const toggles = [...block.querySelectorAll('.footer-section-toggle')];
  if (!toggles.length) return;

  const mediaQuery = window.matchMedia('(width <= 767px)');

  toggles.forEach((toggle, index) => {
    const list = toggle.nextElementSibling;
    if (!list) return;

    toggle.addEventListener('click', () => {
      if (!mediaQuery.matches) return;
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      const nextExpanded = String(!expanded);
      toggle.setAttribute('aria-expanded', nextExpanded);
      toggle.dataset.mobileExpanded = nextExpanded;
      list.hidden = expanded;
    });

    if (index > 0) toggle.dataset.mobileExpanded = 'false';
  });

  const applyAccordionState = () => {
    const isMobile = mediaQuery.matches;
    toggles.forEach((toggle) => {
      const list = toggle.nextElementSibling;
      if (!list) return;

      if (isMobile) {
        const expanded = toggle.dataset.mobileExpanded || 'true';
        toggle.setAttribute('aria-expanded', expanded);
        list.hidden = expanded !== 'true';
      } else {
        toggle.setAttribute('aria-expanded', 'true');
        list.hidden = false;
      }
    });
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', applyAccordionState);
  } else {
    mediaQuery.addListener(applyAccordionState);
  }

  applyAccordionState();
}

function buildBranding() {
  const brand = document.createElement('div');
  brand.className = 'footer-branding';

  const brandLink = document.createElement('a');
  brandLink.href = `${getBasePrefix()}/home`;
  brandLink.className = 'footer-brand-link';

  const brandLogo = document.createElement('img');
  brandLogo.src = '/icons/booknest-logo.svg';
  brandLogo.alt = 'BookNest';
  brandLogo.width = 230;
  brandLogo.height = 72;

  brandLink.append(brandLogo);
  brand.append(brandLink);
  return brand;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : `${getBasePrefix()}/footer`;
  // Parse the raw fragment instead of loadFragment: the fragment's own footer table
  // is a footer block, so decorating it would recurse back into this function.
  const resp = await fetch(`${footerPath}.plain.html`);
  if (!resp.ok) return;
  const source = document.createElement('div');
  source.innerHTML = await resp.text();

  const rows = getRows(source);
  const copyrightRow = rows.find(({ text }) => /^copyright/i.test(text));

  block.textContent = '';
  const inner = document.createElement('div');
  inner.className = 'footer-inner';
  inner.append(buildBranding());

  const columns = document.createElement('div');
  columns.className = 'footer-columns';
  groupRows(rows).forEach((group) => columns.append(buildColumn(group)));
  inner.append(columns);

  if (copyrightRow) {
    const copyright = document.createElement('p');
    copyright.className = 'footer-copyright';
    copyright.textContent = copyrightRow.text;
    inner.append(copyright);
  }

  block.append(inner);
  setupResponsiveAccordion(block);
}
