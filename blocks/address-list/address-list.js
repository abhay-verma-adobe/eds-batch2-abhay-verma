function getCellLines(cell) {
  const lines = [...cell.querySelectorAll('p, li')]
    .map((node) => node.textContent.trim())
    .filter(Boolean);

  if (lines.length) return lines;
  return cell.textContent
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function getAddressRows(block) {
  return [...block.querySelectorAll(':scope > div')]
    .map((row) => {
      const cells = [...row.querySelectorAll(':scope > div')];
      if (cells.length < 2) return null;

      const label = cells[0].textContent.trim();
      const tag = cells.length > 2 ? cells[1].textContent.trim() : '';
      const detailsCell = cells.length > 2 ? cells[2] : cells[1];
      const details = getCellLines(detailsCell);
      if (!label || !details.length) return null;

      return {
        label,
        tag,
        details,
      };
    })
    .filter(Boolean);
}

export default function decorate(block) {
  const rows = getAddressRows(block);
  block.textContent = '';

  const list = document.createElement('ul');
  list.className = 'address-list-cards';

  rows.forEach(({ label, tag, details }) => {
    const item = document.createElement('li');
    item.className = 'address-list-card';

    const top = document.createElement('div');
    top.className = 'address-list-top';

    const title = document.createElement('h3');
    title.className = 'address-list-title';
    title.textContent = label;
    top.append(title);

    if (tag) {
      const badge = document.createElement('span');
      badge.className = 'address-list-badge';
      badge.textContent = tag;
      top.append(badge);
    }

    const body = document.createElement('div');
    body.className = 'address-list-body';

    details.forEach((line, index) => {
      const row = document.createElement('p');
      row.className = index === 0 ? 'address-list-name' : 'address-list-line';
      row.textContent = line;
      body.append(row);
    });

    item.append(top, body);
    list.append(item);
  });

  block.append(list);
}

