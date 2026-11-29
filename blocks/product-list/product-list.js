import { addToCart, LAST_LIST_URL_KEY, resolveProductId } from '../../scripts/cart.js';

const PAGE_SIZE = 8;
const CATEGORY_PREVIEW_SIZE = 4;
const DEFAULT_RATING = 4.7;
const RATING_FILTER_OPTIONS = [4, 3, 2, 1];

function normalizeCategory(value = '') {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function createButton(label, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = label;
  return button;
}

function getProductPrice(product) {
  const value = Number(product?.price);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function getProductRating(product) {
  const value = Number(product?.rating);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_RATING;
}

function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function clampQuantity(value) {
  const numericValue = Number.parseInt(value, 10);
  if (Number.isNaN(numericValue)) return 1;
  return Math.min(99, Math.max(1, numericValue));
}

function getProductId(product = {}) {
  return resolveProductId(product);
}

function createDetailMetaField(label, value) {
  const row = document.createElement('div');
  row.className = 'product-detail-meta-row';

  const labelNode = document.createElement('span');
  labelNode.className = 'product-detail-meta-label';
  labelNode.textContent = label;

  const valueNode = document.createElement('span');
  valueNode.className = 'product-detail-meta-value';
  valueNode.textContent = value;

  row.append(labelNode, valueNode);
  return row;
}

function renderProductDetailsView(block, product, backHref) {
  block.textContent = '';
  block.classList.add('product-list-details-page');

  const view = document.createElement('article');
  view.className = 'product-detail-view';

  const backLink = document.createElement('a');
  backLink.className = 'product-detail-back';
  backLink.href = backHref;
  backLink.textContent = backHref.endsWith('/cart') ? '\u2190 Back to cart' : '\u2190 Back to products';

  const layout = document.createElement('div');
  layout.className = 'product-detail-layout';

  const media = document.createElement('div');
  media.className = 'product-detail-media';

  const image = document.createElement('img');
  image.className = 'product-detail-image';
  image.src = product.image || '';
  image.alt = product.title || 'Product image';
  image.loading = 'eager';
  image.decoding = 'async';
  media.append(image);

  const content = document.createElement('div');
  content.className = 'product-detail-content';

  const title = document.createElement('h1');
  title.className = 'product-detail-title';
  title.textContent = product.title || 'Product details';

  const rating = document.createElement('p');
  rating.className = 'product-detail-rating';
  rating.innerHTML = `&#9733; ${getProductRating(product).toFixed(1)}`;

  const price = document.createElement('p');
  price.className = 'product-detail-price';
  price.textContent = formatCurrency(getProductPrice(product));

  const description = document.createElement('p');
  description.className = 'product-detail-description';
  description.textContent = product.description || `${product.title || 'This book'} by ${product.author || 'Unknown Author'}.`;

  const meta = document.createElement('div');
  meta.className = 'product-detail-meta';
  const productId = getProductId(product);
  if (product.author) meta.append(createDetailMetaField('Author', product.author));
  if (product.category) meta.append(createDetailMetaField('Category', product.category));
  if (productId) meta.append(createDetailMetaField('ID', productId));

  const actions = document.createElement('div');
  actions.className = 'product-detail-actions';

  const quantityLabel = document.createElement('label');
  quantityLabel.className = 'product-detail-quantity-label';
  quantityLabel.textContent = 'Quantity';
  quantityLabel.setAttribute('for', 'product-detail-quantity');

  const quantityControls = document.createElement('div');
  quantityControls.className = 'product-detail-quantity-controls';

  const decreaseButton = createButton('\u2212', 'product-detail-qty-button');
  decreaseButton.setAttribute('aria-label', 'Decrease quantity');

  const quantityInput = document.createElement('input');
  quantityInput.className = 'product-detail-quantity-input';
  quantityInput.id = 'product-detail-quantity';
  quantityInput.type = 'number';
  quantityInput.min = '1';
  quantityInput.max = '99';
  quantityInput.step = '1';
  quantityInput.value = '1';
  quantityInput.inputMode = 'numeric';
  quantityInput.setAttribute('aria-label', 'Book quantity');

  const increaseButton = createButton('+', 'product-detail-qty-button');
  increaseButton.setAttribute('aria-label', 'Increase quantity');

  const cartFeedback = document.createElement('p');
  cartFeedback.className = 'product-detail-cart-feedback';
  cartFeedback.setAttribute('role', 'status');

  const addToCartButton = createButton('Add to Cart', 'product-detail-add-to-cart');
  addToCartButton.addEventListener('click', () => {
    const quantity = clampQuantity(quantityInput.value);
    quantityInput.value = String(quantity);
    addToCart(product, quantity);
    const cartHref = window.location.pathname.startsWith('/capstone') ? '/capstone/cart' : '/cart';
    cartFeedback.textContent = `Added ${quantity} to cart. `;
    const viewCartLink = document.createElement('a');
    viewCartLink.href = cartHref;
    viewCartLink.textContent = 'View cart';
    cartFeedback.append(viewCartLink);
  });

  decreaseButton.addEventListener('click', () => {
    quantityInput.value = String(clampQuantity(quantityInput.value) - 1);
  });

  increaseButton.addEventListener('click', () => {
    quantityInput.value = String(clampQuantity(quantityInput.value) + 1);
  });

  quantityInput.addEventListener('change', () => {
    quantityInput.value = String(clampQuantity(quantityInput.value));
  });

  quantityControls.append(decreaseButton, quantityInput, increaseButton);
  actions.append(quantityLabel, quantityControls, addToCartButton, cartFeedback);
  content.append(title, rating, price, description, meta, actions);
  layout.append(media, content);
  view.append(backLink, layout);
  block.append(view);
}

function createProductItem(product) {
  const item = document.createElement('li');
  item.className = 'product-list-item';

  if (product.image) {
    const image = document.createElement('img');
    image.className = 'product-list-image';
    image.src = product.image;
    image.alt = product.title || 'Product image';
    image.loading = 'lazy';
    image.decoding = 'async';
    item.append(image);
  }

  const content = document.createElement('div');
  content.className = 'product-list-content';

  const title = document.createElement('h3');
  title.textContent = product.title || 'Untitled Product';

  const author = document.createElement('p');
  author.className = 'product-list-author';
  author.textContent = product.author || 'Unknown Author';

  const category = document.createElement('p');
  category.className = 'product-list-category';
  category.textContent = product.category || 'General';

  const rating = document.createElement('div');
  rating.className = 'product-list-rating';
  rating.innerHTML = '&#9733;&#9733;&#9733;&#9733;&#9734; <span>4.7 (6.8K)</span>';

  const price = document.createElement('p');
  price.className = 'product-list-price';
  price.textContent = product.price
    ? `\u20B9${Number(product.price).toLocaleString('en-IN')}`
    : '';

  content.append(
    title,
    author,
    category,
    rating,
    price,
  );

  item.append(content);

  const checkoutButton = createButton(
    'Add to Cart',
    'product-list-checkout',
  );

  item.append(checkoutButton);

  const productId = getProductId(product);
  item.dataset.productId = productId;
  item.dataset.productTitle = product.title || '';
  item.dataset.productAuthor = product.author || '';
  item.dataset.productCategory = product.category || '';
  item.dataset.productImage = product.image || '';
  item.dataset.productPrice = product.price || '';

  return item;
}

export default async function decorate(block) {
  const sourceLink = block.querySelector('a');

  const jsonPath = sourceLink
    ? sourceLink.href
    : '/capstone/products.json';

  block.textContent = '';

  const status = document.createElement('p');
  status.className = 'product-list-status';
  status.textContent = 'Loading products...';

  block.append(status);

  try {
    const response = await fetch(jsonPath);

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const json = await response.json();

    const products = Array.isArray(json.data?.data)
      ? json.data.data
      : [];
    const allProducts = [...products];
    const normalizedPath = window.location.pathname.replace(/\/+$/, '');
    const isProductDetailsPage = normalizedPath.endsWith('/product-details');
    const backToListPath = sessionStorage.getItem(LAST_LIST_URL_KEY) || (normalizedPath.startsWith('/capstone')
      ? '/capstone/product-list'
      : '/product-list');
    const searchQuery = (new URLSearchParams(window.location.search).get('q') || '').trim();
    const searchTerm = searchQuery.toLowerCase();

    if (isProductDetailsPage) {
      const requestedId = (new URLSearchParams(window.location.search).get('id') || '').trim();

      if (!requestedId) {
        status.textContent = 'Product id is missing in the URL.';
        status.classList.add('product-list-error');
        return;
      }

      const matchedProduct = allProducts.find((product) => (
        getProductId(product).toLowerCase() === requestedId.toLowerCase()
      ));

      if (!matchedProduct) {
        status.textContent = `No product found for id "${requestedId}".`;
        status.classList.add('product-list-error');
        return;
      }

      renderProductDetailsView(block, matchedProduct, backToListPath);
      return;
    }

    const productsByCategory = new Map();
    const categoryLabelByKey = new Map();
    const itemTemplateCache = new Map();
    const productKeyByRef = new WeakMap();

    allProducts.forEach((product, index) => {
      const normalizedCategory = normalizeCategory(product.category);
      if (!productsByCategory.has(normalizedCategory)) {
        productsByCategory.set(normalizedCategory, []);
      }
      productsByCategory.get(normalizedCategory).push(product);
      if (normalizedCategory && !categoryLabelByKey.has(normalizedCategory)) {
        categoryLabelByKey.set(normalizedCategory, product.category);
      }
      productKeyByRef.set(
        product,
        `${normalizedCategory}::${product.title || ''}::${product.author || ''}::${product.price || ''}::${index}`,
      );
    });

    block.textContent = '';

    if (products.length === 0) {
      status.textContent = 'No products are available.';
      block.append(status);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'product-list-items';

    const layout = document.createElement('div');
    layout.className = 'product-list-layout';

    const filtersPanel = document.createElement('aside');
    filtersPanel.className = 'product-list-filters';

    const listHeader = document.createElement('div');
    listHeader.className = 'product-list-header';

    const categoryHeading = document.createElement('h2');
    categoryHeading.className = 'product-list-heading';

    const pagination = document.createElement('nav');
    pagination.className = 'product-list-pagination';
    const detailsPath = normalizedPath.startsWith('/capstone')
      ? '/capstone/product-details'
      : '/product-details';
    const hasProductListPagination = normalizedPath.endsWith('/product-list');
    const viewAllLink = document.createElement('a');
    viewAllLink.className = 'product-list-view-all';
    viewAllLink.textContent = 'View all >';
    viewAllLink.hidden = true;
    viewAllLink.style.display = 'block';
    viewAllLink.style.marginTop = '0';
    viewAllLink.style.textAlign = 'right';
    viewAllLink.style.fontWeight = '600';

    const previousButton = createButton(
      '\u2039',
      'product-list-page-nav product-list-page-nav-prev',
    );
    previousButton.setAttribute('aria-label', 'Previous page');

    const paginationTrack = document.createElement('div');
    paginationTrack.className = 'product-list-pagination-track';

    const nextButton = createButton(
      '\u203A',
      'product-list-page-nav product-list-page-nav-next',
    );
    nextButton.setAttribute('aria-label', 'Next page');

    pagination.append(previousButton, paginationTrack, nextButton);

    const allPrices = allProducts.map(getProductPrice);
    const maxDetectedPrice = Math.max(...allPrices, 0);
    const sliderMaxPrice = Math.max(1000, Math.ceil(maxDetectedPrice / 100) * 100);
    const sliderMidPrice = Math.round(sliderMaxPrice / 2);

    const priceTitle = document.createElement('h3');
    priceTitle.className = 'product-list-filter-title';
    priceTitle.textContent = 'Price Range';

    const priceRangeSummary = document.createElement('p');
    priceRangeSummary.className = 'product-list-price-summary';

    const priceSlider = document.createElement('input');
    priceSlider.className = 'product-list-price-slider';
    priceSlider.type = 'range';
    priceSlider.min = '0';
    priceSlider.max = String(sliderMaxPrice);
    priceSlider.step = '50';
    priceSlider.value = String(sliderMaxPrice);
    priceSlider.setAttribute('aria-label', 'Maximum price');

    const priceTicks = document.createElement('div');
    priceTicks.className = 'product-list-price-ticks';
    priceTicks.innerHTML = `
      <span>${formatCurrency(0)}</span>
      <span>${formatCurrency(sliderMidPrice)}</span>
      <span>${formatCurrency(sliderMaxPrice)}</span>
    `;

    const ratingTitle = document.createElement('h3');
    ratingTitle.className = 'product-list-filter-title';
    ratingTitle.textContent = 'Rating';

    const ratingOptions = document.createElement('div');
    ratingOptions.className = 'product-list-rating-options';
    const ratingInputs = [];
    RATING_FILTER_OPTIONS.forEach((value) => {
      const id = `product-list-rating-${value}`;
      const row = document.createElement('label');
      row.className = 'product-list-rating-option';
      row.setAttribute('for', id);
      row.innerHTML = `
        <input id="${id}" type="checkbox" value="${value}">
        <span class="product-list-rating-stars" aria-hidden="true">${'★'.repeat(value)}${'☆'.repeat(5 - value)}</span>
        <span class="product-list-rating-label">${value} & above</span>
      `;
      const input = row.querySelector('input');
      ratingInputs.push(input);
      ratingOptions.append(row);
    });

    filtersPanel.append(
      priceTitle,
      priceRangeSummary,
      priceSlider,
      priceTicks,
      ratingTitle,
      ratingOptions,
    );

    let currentPage = 1;
    let filteredProducts = [...allProducts];
    let categoryProducts = [...allProducts];
    let selectedCategory = null;
    let selectedMaxPrice = sliderMaxPrice;
    const selectedRatingThresholds = new Set();

    const updatePriceSummary = () => {
      priceRangeSummary.textContent = `${formatCurrency(0)} - ${formatCurrency(selectedMaxPrice)}`;
    };

    const getProductItemNode = (product) => {
      const key = productKeyByRef.get(product);
      let cachedTemplate = itemTemplateCache.get(key);
      if (!cachedTemplate) {
        cachedTemplate = createProductItem(product);
        itemTemplateCache.set(key, cachedTemplate);
      }
      return cachedTemplate.cloneNode(true);
    };

    const getActiveCategoryLabel = () => {
      if (searchQuery) return `Results for "${searchQuery}"`;
      if (!selectedCategory) return 'All Books';

      const normalizedSelected = normalizeCategory(selectedCategory);
      return categoryLabelByKey.get(normalizedSelected) || selectedCategory;
    };

    const renderPaginationNumbers = (totalPages, onPageSelect) => {
      const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);

      if (currentPage <= 3) [1, 2, 3, 4].forEach((page) => pages.add(page));
      if (currentPage >= totalPages - 2) {
        [totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
          .forEach((page) => pages.add(page));
      }

      const orderedPages = [...pages]
        .filter((page) => page >= 1 && page <= totalPages)
        .sort((a, b) => a - b);

      paginationTrack.textContent = '';
      let lastPage = 0;
      orderedPages.forEach((page) => {
        if (lastPage && page - lastPage > 1) {
          const ellipsis = document.createElement('span');
          ellipsis.className = 'product-list-page-ellipsis';
          ellipsis.textContent = '\u2026';
          paginationTrack.append(ellipsis);
        }

        const pageButton = createButton(String(page), 'product-list-page-number');
        if (page === currentPage) {
          pageButton.classList.add('is-active');
          pageButton.setAttribute('aria-current', 'page');
        }

        pageButton.addEventListener('click', () => {
          currentPage = page;
          onPageSelect();
        });

        paginationTrack.append(pageButton);
        lastPage = page;
      });
    };

    const renderPage = () => {
      const showPreviewOnly = !hasProductListPagination;
      const currentProducts = showPreviewOnly
        ? filteredProducts.slice(0, CATEGORY_PREVIEW_SIZE)
        : filteredProducts.slice(
          (currentPage - 1) * PAGE_SIZE,
          ((currentPage - 1) * PAGE_SIZE) + PAGE_SIZE,
        );
      const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));

      list.textContent = '';
      const listFragment = document.createDocumentFragment();

      currentProducts.forEach((product) => {
        listFragment.append(getProductItemNode(product));
      });

      if (currentProducts.length === 0) {
        const emptyState = document.createElement('li');
        emptyState.className = 'product-list-status';
        emptyState.textContent = 'No books found for this category.';
        listFragment.append(emptyState);
      }
      list.append(listFragment);

      categoryHeading.textContent = getActiveCategoryLabel();

      previousButton.disabled = currentPage === 1;
      nextButton.disabled = currentPage >= totalPages;
      const showPagination = hasProductListPagination && filteredProducts.length > 0;
      pagination.hidden = !showPagination;
      pagination.style.display = showPagination ? 'flex' : 'none';
      if (showPagination) {
        renderPaginationNumbers(totalPages, renderPage);
      } else {
        paginationTrack.textContent = '';
      }

      const showViewAllLink = !hasProductListPagination && filteredProducts.length > 0;
      viewAllLink.hidden = !showViewAllLink;
      viewAllLink.style.display = showViewAllLink ? 'block' : 'none';
      if (showViewAllLink) {
        const params = new URLSearchParams();
        if (selectedCategory) {
          params.set('category', selectedCategory);
          viewAllLink.href = `/capstone/product-list?${params.toString()}`;
        } else {
          viewAllLink.href = '/capstone/product-list';
        }
      }
    };

    const applyCategoryFilter = (category) => {
      selectedCategory = category || null;
      if (!selectedCategory) {
        categoryProducts = [...allProducts];
      } else {
        const normalizedSelected = normalizeCategory(selectedCategory);
        categoryProducts = productsByCategory.get(normalizedSelected) || [];
      }
      const minimumSelectedRating = selectedRatingThresholds.size
        ? Math.min(...selectedRatingThresholds)
        : 0;
      filteredProducts = categoryProducts.filter((product) => {
        const productPrice = getProductPrice(product);
        const productRating = getProductRating(product);
        const matchesSearch = !searchTerm || [product.title, product.author, product.category]
          .some((value) => String(value || '').toLowerCase().includes(searchTerm));
        return productPrice <= selectedMaxPrice
          && productRating >= minimumSelectedRating
          && matchesSearch;
      });
      currentPage = 1;
      renderPage();
    };

    list.addEventListener('click', (event) => {
      const checkoutButton = event.target.closest('.product-list-checkout');
      if (!checkoutButton || !list.contains(checkoutButton)) return;
      const productCard = checkoutButton.closest('.product-list-item');
      if (!productCard) return;
      addToCart({
        id: productCard.dataset.productId,
        title: productCard.dataset.productTitle,
        author: productCard.dataset.productAuthor,
        category: productCard.dataset.productCategory,
        image: productCard.dataset.productImage,
        price: Number(productCard.dataset.productPrice) || 0,
      }, 1);
    });

    list.addEventListener('click', (event) => {
      const { target } = event;
      if (!(target instanceof HTMLElement)) return;
      if (target.closest('button, a, input, label')) return;

      const productCard = target.closest('.product-list-item');
      if (!productCard || !list.contains(productCard)) return;

      const { productId } = productCard.dataset;
      if (!productId) return;

      sessionStorage.setItem(LAST_LIST_URL_KEY, `${window.location.pathname}${window.location.search}`);
      window.location.href = `${detailsPath}?id=${encodeURIComponent(productId)}`;
    });

    previousButton.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage -= 1;
        renderPage();
      }
    });

    nextButton.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
      if (currentPage < totalPages) {
        currentPage += 1;
        renderPage();
      }
    });

    document.addEventListener('category-filter-change', (event) => {
      applyCategoryFilter(event.detail?.category);
    });

    priceSlider.addEventListener('input', () => {
      selectedMaxPrice = Number(priceSlider.value);
      updatePriceSummary();
      applyCategoryFilter(selectedCategory);
    });

    ratingInputs.forEach((input) => {
      input.addEventListener('change', () => {
        const value = Number(input.value);
        if (input.checked) selectedRatingThresholds.add(value);
        else selectedRatingThresholds.delete(value);
        applyCategoryFilter(selectedCategory);
      });
    });

    const listContent = document.createElement('div');
    listContent.className = 'product-list-main';
    listContent.append(
      listHeader,
      list,
      pagination,
    );

    if (hasProductListPagination) layout.append(filtersPanel);
    else layout.classList.add('product-list-layout-no-filters');
    layout.append(listContent);
    block.append(layout);

    listHeader.append(categoryHeading, viewAllLink);
    updatePriceSummary();

    const categoryFromQuery = new URLSearchParams(window.location.search).get('category');
    if (categoryFromQuery || searchTerm) applyCategoryFilter(categoryFromQuery);
    else renderPage();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    status.textContent = 'Unable to load the products. Please try again later.';

    status.classList.add('product-list-error');
  }
}
