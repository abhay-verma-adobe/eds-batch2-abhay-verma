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
    const title = document.createElement('h3');
    title.className = 'footer-heading';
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
}
