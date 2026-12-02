import { getAccountAddresses } from '../../scripts/account.js';
import { normalizeKey, toTitleCase } from '../../scripts/text.js';

function getAddressRows(container) {
  return [...container.querySelectorAll(':scope > div')]
    .map((row) => [...row.querySelectorAll(':scope > div')].map((cell) => cell.textContent.trim()))
    .filter((cells) => cells.length > 0);
}

function mapAddressRecords(rows) {
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => normalizeKey(header));
  return rows.slice(1).map((cells) => {
    const record = {};
    headers.forEach((key, index) => {
      if (!key) return;
      record[key] = cells[index] || '';
    });
    return record;
  });
}

function getAddressText(record = {}) {
  return [
    record.street,
    record.city,
    record.state,
    record.pincode,
    record.country,
  ]
    .filter(Boolean)
    .join(', ');
}

async function loadAuthoredAddressRows() {
  try {
    const response = await fetch('/account.plain.html');
    if (!response.ok) return [];
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const authoredBlock = doc.querySelector('.account-address');
    if (!authoredBlock) return [];
    return getAddressRows(authoredBlock);
  } catch {
    return [];
  }
}

export default async function decorate(block) {
  const normalizedPath = (window.location.pathname || '').replace(/\/+$/, '') || '/';
  const isAddressesPage = normalizedPath === '/addresses';
  if (!isAddressesPage) {
    block.remove();
    return;
  }

  const rows = getAddressRows(block);
  const fallbackRows = rows.length ? rows : await loadAuthoredAddressRows();
  const addresses = mapAddressRecords(fallbackRows);
  const resolvedAddresses = addresses.length ? addresses : getAccountAddresses();

  block.id = 'addresses';
  block.textContent = '';

  const card = document.createElement('section');
  card.className = 'account-address-card';

  const backLink = document.createElement('a');
  backLink.className = 'account-address-back';
  backLink.href = '/account';
  backLink.textContent = '← Back to Account';

  const title = document.createElement('h2');
  title.className = 'account-address-title';
  title.textContent = 'Saved Addresses';
  card.append(backLink, title);

  if (!resolvedAddresses.length) {
    const empty = document.createElement('p');
    empty.className = 'account-address-empty';
    empty.textContent = 'No addresses available.';
    card.append(empty);
    block.append(card);
    return;
  }

  const list = document.createElement('div');
  list.className = 'account-address-list';

  resolvedAddresses.forEach((address) => {
    const item = document.createElement('article');
    item.className = 'account-address-item';

    const header = document.createElement('div');
    header.className = 'account-address-item-header';

    const type = document.createElement('p');
    type.className = 'account-address-type';
    type.textContent = toTitleCase(address.type || address.label || 'Address');

    const isDefault = /^yes$/i.test(address.default || '');
    if (isDefault) {
      const badge = document.createElement('span');
      badge.className = 'account-address-default';
      badge.textContent = 'Default';
      header.append(type, badge);
    } else {
      header.append(type);
    }

    const name = document.createElement('p');
    name.className = 'account-address-name';
    name.textContent = address['full-name'] || address.fullname || '';

    const addressLine = document.createElement('p');
    addressLine.className = 'account-address-line';
    addressLine.textContent = getAddressText(address);

    const phone = document.createElement('p');
    phone.className = 'account-address-phone';
    phone.textContent = address.phone || '';

    item.append(header, name, addressLine, phone);
    list.append(item);
  });

  card.append(list);
  block.append(card);

  if (window.location.hash === '#addresses') {
    window.requestAnimationFrame(() => {
      block.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

