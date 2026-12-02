const MAX_CATEGORIES = 5;

function normalizeCategory(value = '') {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function getIconPathFromCell(cell) {
  if (!cell) return null;

  const iconLink = cell.querySelector('a[href]');
  if (iconLink) return iconLink.href;

  const iconSpan = cell.querySelector('.icon');
  if (iconSpan) {
    const iconClass = [...iconSpan.classList].find((className) => className.startsWith('icon-'));
    if (iconClass) return `/icons/${iconClass.replace('icon-', '')}.svg`;
  }

  const iconToken = cell.textContent.trim().match(/^:([a-z0-9-]+):$/i);
  if (iconToken) return `/icons/${iconToken[1].toLowerCase()}.svg`;

  return null;
}

export default function decorate(block) {
  const wrapper = document.createElement('div');
  wrapper.className = 'categories-wrapper';

  const title = document.createElement('h2');
  title.className = 'categories-title';
  title.textContent = 'Shop by Category';

  const grid = document.createElement('div');
  grid.className = 'categories-grid';
  let selectedCard = null;
  let renderedCount = 0;

  const selectCategory = (card) => {
    const isSameCard = selectedCard === card;
    if (selectedCard) selectedCard.classList.remove('is-selected');
    selectedCard = isSameCard ? null : card;
    if (selectedCard) selectedCard.classList.add('is-selected');

    document.dispatchEvent(new CustomEvent('category-filter-change', {
      detail: selectedCard
        ? { category: selectedCard.dataset.category }
        : { category: null },
    }));
  };

  [...block.children].forEach((row) => {
    if (renderedCount >= MAX_CATEGORIES) return;

    const cells = [...row.children];
    const hasAuthoredIconColumn = cells.length > 1;
    const iconCell = hasAuthoredIconColumn ? cells[0] : null;
    const categoryCell = hasAuthoredIconColumn ? cells[1] : cells[0];
    const categoryLink = categoryCell?.querySelector('a[href]');
    const legacyLink = hasAuthoredIconColumn ? null : row.querySelector('a[href]');

    const categorySource = categoryLink
      ? categoryLink.textContent
      : (categoryCell || row).textContent;
    const categoryName = categorySource.trim();
    const iconPath = getIconPathFromCell(iconCell);
    if (!categoryName || !iconPath) return;

    const cardHref = categoryLink?.href || legacyLink?.href;
    const card = document.createElement(cardHref ? 'a' : 'div');
    card.className = 'category-card';
    card.dataset.category = categoryName;
    card.dataset.normalizedCategory = normalizeCategory(categoryName);
    if (cardHref) card.href = cardHref;
    else {
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
    }

    const iconCircle = document.createElement('div');
    iconCircle.className = 'category-icon-circle';

    const icon = document.createElement('img');
    icon.className = 'category-icon';
    icon.src = iconPath;
    icon.alt = categoryName;

    const label = document.createElement('span');
    label.className = 'category-name';
    label.textContent = categoryName;

    iconCircle.append(icon);
    card.append(iconCircle, label);
    card.addEventListener('click', (event) => {
      event.preventDefault();
      selectCategory(card);
    });
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      selectCategory(card);
    });
    grid.append(card);
    renderedCount += 1;
  });

  wrapper.append(title, grid);

  block.textContent = '';
  block.append(wrapper);
}
// sync
