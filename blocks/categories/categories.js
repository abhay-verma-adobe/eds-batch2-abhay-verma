const categoryIcons = {
  Fiction: '/icons/book.svg',
  'Non-Fiction': '/icons/bulb.svg',
  'Self-Help': '/icons/leaf.svg',
  Academic: '/icons/cap.svg',
  Children: '/icons/teddy.svg',
  // Comics: '/icons/comic.svg',
  Biography: '/icons/user.svg',
  Romance: '/icons/heart.svg',
  // 'Science & Tech': '/icons/atom.svg',
  Business: '/icons/chart.svg',
};

function normalizeCategory(value = '') {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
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

  const allCard = document.createElement('div');
  allCard.className = 'category-card';
  allCard.dataset.category = '';
  allCard.dataset.normalizedCategory = '';
  allCard.setAttribute('role', 'button');
  allCard.tabIndex = 0;

  const allIconCircle = document.createElement('div');
  allIconCircle.className = 'category-icon-circle';

  const allIcon = document.createElement('img');
  allIcon.className = 'category-icon';
  allIcon.src = '/icons/star.svg';
  allIcon.alt = 'All categories';

  const allLabel = document.createElement('span');
  allLabel.className = 'category-name';
  allLabel.textContent = 'All';

  allIconCircle.append(allIcon);
  allCard.append(allIconCircle, allLabel);
  allCard.addEventListener('click', (event) => {
    event.preventDefault();
    selectCategory(allCard);
  });
  allCard.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    selectCategory(allCard);
  });
  grid.append(allCard);

  [...block.children].forEach((row) => {
    const link = row.querySelector('a[href]');
    const categoryName = (link ? link.textContent : row.textContent).trim();
    const iconPath = categoryIcons[categoryName];
    if (!categoryName || !iconPath) return;

    const card = document.createElement(link ? 'a' : 'div');
    card.className = 'category-card';
    card.dataset.category = categoryName;
    card.dataset.normalizedCategory = normalizeCategory(categoryName);
    if (link) card.href = link.href;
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
  });

  wrapper.append(title, grid);

  block.textContent = '';
  block.append(wrapper);
  selectCategory(allCard);
}
