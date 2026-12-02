import { toTitleCase } from '../../scripts/text.js';

function getProfileRows(block) {
  return [...block.querySelectorAll(':scope > div')]
    .map((row) => {
      const cells = [...row.querySelectorAll(':scope > div')];
      if (cells.length < 2) return null;
      const label = cells[0].textContent.trim();
      const value = cells[1].textContent.trim();
      if (!label || !value) return null;
      return { label: toTitleCase(label), value };
    })
    .filter(Boolean);
}

export default function decorate(block) {
  const rows = getProfileRows(block);

  block.textContent = '';

  const card = document.createElement('section');
  card.className = 'account-profile-card';

  const title = document.createElement('h2');
  title.className = 'account-profile-title';
  title.textContent = 'Profile Information';

  const list = document.createElement('dl');
  list.className = 'account-profile-list';

  rows.forEach(({ label, value }) => {
    const term = document.createElement('dt');
    term.textContent = label;

    const detail = document.createElement('dd');
    detail.textContent = value;

    list.append(term, detail);
  });

  card.append(title, list);
  block.append(card);
}

