import { getMetadata } from '../../scripts/aem.js';
import { addToCart, LAST_LIST_URL_KEY, resolveProductId } from '../../scripts/cart.js';
import {
  extractProductRows,
  getEntryPathname,
  getProductEntries,
  resolveProductsSource,
} from '../../scripts/products.js';
import { getWishlistItems, isWishlisted, toggleWishlistItem } from '../../scripts/wishlist.js';

const PAGE_SIZE = 8;
const CATEGORY_PREVIEW_SIZE = 4;
const DEFAULT_RATING = 4.7;
const RATING_FILTER_OPTIONS = [4, 3, 2, 1];
const DEFAULT_LISTING_PATH = '/category/all';
const routeAvailabilityCache = new Map();

function normalizeCategory(value = '') {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function normalizePath(path = '') {
  return String(path || '').replace(/\/+$/, '') || '/';
}

function getCategoryFromPath(pathname = window.location.pathname) {
  const match = normalizePath(pathname).match(/^\/category\/([^/]+)$/);
  if (!match) return '';
  const value = decodeURIComponent(match[1] || '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return normalizeCategory(value) === 'all' ? '' : value;
}

function normalizeLink(value = '') {
  const href = String(value || '').trim();
  if (!href) return '';
  return href.startsWith('/') ? href : `/${href.replace(/^\/+/, '')}`;
}

function getCategorySlugFromProduct(product = {}) {
  const path = getEntryPathname(product.path || '');
  const pathMatch = path.match(/^\/products\/([^/]+)\/[^/]+$/);
  if (pathMatch) return decodeURIComponent(pathMatch[1] || '').trim();

  return String(product.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildCategoryRecordsFromProducts(products = []) {
  const recordsByCategory = new Map();

  products.forEach((product) => {
    const categoryName = String(product.category || '').trim();
    const slug = getCategorySlugFromProduct(product);
    if (!slug || !categoryName) return;

    const record = { name: categoryName, slug };
    const normalizedName = normalizeCategory(categoryName);
    if (normalizedName && !recordsByCategory.has(normalizedName)) {
      recordsByCategory.set(normalizedName, record);
    }

    const normalizedSlug = normalizeCategory(slug);
    if (normalizedSlug && !recordsByCategory.has(normalizedSlug)) {
      recordsByCategory.set(normalizedSlug, record);
    }
  });

  return { recordsByCategory, allRecord: null };
}

async function doesRouteExist(path) {
  const normalizedPath = normalizeLink(path);
  if (!normalizedPath) return false;
  if (routeAvailabilityCache.has(normalizedPath)) return routeAvailabilityCache.get(normalizedPath);

  const availabilityPromise = (async () => {
    try {
      const headResponse = await fetch(normalizedPath, { method: 'HEAD' });
      if (headResponse.ok) return true;
      if (headResponse.status !== 405) return false;
    } catch {
      // Fallback to GET below.
    }

    try {
      const getResponse = await fetch(normalizedPath);
      return getResponse.ok;
    } catch {
      return false;
    }
  })();

  routeAvailabilityCache.set(normalizedPath, availabilityPromise);
  return availabilityPromise;
}

function getCategoryHref(record) {
  const slug = String(record?.slug || '').trim();
  if (!slug || slug.toLowerCase() === 'all') return '';
  return `/category/${slug}`;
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

function setWishlistButtonState(button, isActive) {
  if (!button) return;
  const isDetailToggle = button.classList.contains('product-detail-wishlist-toggle');
  button.classList.toggle('is-active', isActive);
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  button.setAttribute('aria-label', isActive ? 'Remove from wishlist' : 'Add to wishlist');
  if (isDetailToggle) {
    button.textContent = isActive ? '♥ Wishlisted' : '♡ Add to wishlist';
  } else {
    button.textContent = isActive ? '♥' : '♡';
  }
}

function buildProductFromDataset(dataset = {}) {
  return {
    id: dataset.productId,
    title: dataset.productTitle,
    author: dataset.productAuthor,
    category: dataset.productCategory,
    image: dataset.productImage,
    price: Number(dataset.productPrice) || 0,
    path: dataset.productPath,
    description: dataset.productDescription,
    rating: dataset.productRating,
  };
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

  const wishlistButton = createButton('', 'product-detail-wishlist-toggle');
  setWishlistButtonState(wishlistButton, isWishlisted(product));
  wishlistButton.addEventListener('click', () => {
    const isActive = toggleWishlistItem(product);
    setWishlistButtonState(wishlistButton, isActive);
  });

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
    const cartHref = '/cart';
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
  actions.append(wishlistButton, quantityLabel, quantityControls, addToCartButton, cartFeedback);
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

  const wishlistButton = createButton('', 'product-list-wishlist-toggle');
  setWishlistButtonState(wishlistButton, isWishlisted(product));

  item.append(wishlistButton, checkoutButton);

  const productId = getProductId(product);
  item.dataset.productId = productId;
  item.dataset.productTitle = product.title || '';
  item.dataset.productAuthor = product.author || '';
  item.dataset.productCategory = product.category || '';
  item.dataset.productImage = product.image || '';
  item.dataset.productPrice = product.price || '';
  item.dataset.productPath = product.path || '';
  item.dataset.productDescription = product.description || '';
  item.dataset.productRating = product.rating || '';

  return item;
}

export default async function decorate(block) {
  if (!document.contains(block)) {
    block.remove();
    return;
  }

  if (block.closest('header')) {
    const section = block.closest('.section');
    if (section) section.remove();
    else block.remove();
    return;
  }

  const sourceLink = block.querySelector('a');
  const metadataSource = getMetadata('query-index')
    || getMetadata('products-source')
    || getMetadata('product-data-source');

  const jsonPath = resolveProductsSource(sourceLink, metadataSource);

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
    const rows = extractProductRows(json);
    const products = getProductEntries(rows);
    const allProducts = [...products];
    const normalizedPath = normalizePath(window.location.pathname);
    const isWishlistPage = normalizedPath === '/wishlist';
    const wishlistedItems = getWishlistItems();
    const wishlistedById = new Map(
      wishlistedItems.map((item) => [getProductId(item), item]),
    );
    const wishlistedProducts = isWishlistPage
      ? [
        ...allProducts.filter((product) => wishlistedById.has(getProductId(product))),
        ...wishlistedItems.filter(
          (item) => !allProducts.some((product) => getProductId(product) === item.id),
        ),
      ]
      : [];
    const catalogProducts = isWishlistPage ? wishlistedProducts : allProducts;
    const { recordsByCategory, allRecord } = buildCategoryRecordsFromProducts(catalogProducts);
    const isProductDetailsPage = normalizedPath.endsWith('/product-details');
    const backToListPath = sessionStorage.getItem(LAST_LIST_URL_KEY) || DEFAULT_LISTING_PATH;
    const searchQuery = (new URLSearchParams(window.location.search).get('q') || '').trim();
    const searchTerm = searchQuery.toLowerCase();
    const matchedProductByPath = allProducts.find((product) => (
      normalizePath(getEntryPathname(product.path)) === normalizedPath
    ));

    if (matchedProductByPath) {
      renderProductDetailsView(block, matchedProductByPath, backToListPath);
      return;
    }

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

    catalogProducts.forEach((product, index) => {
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

    if (catalogProducts.length === 0) {
      status.textContent = isWishlistPage ? 'Your wishlist is empty.' : 'No products are available.';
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
    const detailsPath = '/product-details';
    const hasProductListPagination = !isWishlistPage
      && normalizedPath.startsWith('/category/');
    const viewAllLink = document.createElement('a');
    viewAllLink.className = 'product-list-view-all';
    viewAllLink.textContent = 'View all >';
    viewAllLink.hidden = true;
    viewAllLink.style.display = 'block';
    viewAllLink.style.marginTop = '0';
    viewAllLink.style.textAlign = 'right';
    viewAllLink.style.fontWeight = '600';
    viewAllLink.addEventListener('click', async (event) => {
      const href = viewAllLink.getAttribute('href');
      if (!href) return;
      const routeExists = await doesRouteExist(href);
      if (routeExists) return;
      event.preventDefault();
      viewAllLink.hidden = true;
      viewAllLink.style.display = 'none';
    });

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

    const allPrices = catalogProducts.map(getProductPrice);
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

    const paginationParams = new URLSearchParams(window.location.search);
    const parsedOffset = Number.parseInt(paginationParams.get('offset') || '', 10);
    const parsedLimit = Number.parseInt(paginationParams.get('limit') || '', 10);
    let currentOffset = Number.isNaN(parsedOffset) || parsedOffset < 0 ? 0 : parsedOffset;
    const currentLimit = Number.isNaN(parsedLimit) || parsedLimit <= 0 ? PAGE_SIZE : parsedLimit;
    let filteredProducts = [...catalogProducts];
    let categoryProducts = [...catalogProducts];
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
      if (isWishlistPage) return 'My Wishlist';
      if (!selectedCategory) {
        const allCategoryLabel = `${allRecord?.name || ''}`.trim();
        if (!allCategoryLabel || /^all\b/i.test(allCategoryLabel)) return 'Featured Books';
        return allCategoryLabel;
      }

      const normalizedSelected = normalizeCategory(selectedCategory);
      const categoryRecord = recordsByCategory.get(normalizedSelected);
      if (categoryRecord?.name) return categoryRecord.name;
      return categoryLabelByKey.get(normalizedSelected) || selectedCategory;
    };

    const getTotalPages = () => Math.max(1, Math.ceil(filteredProducts.length / currentLimit));
    const getCurrentPage = () => Math.floor(currentOffset / currentLimit) + 1;
    const syncPaginationParams = (persistParams) => {
      if (!window.history.replaceState) return;
      const currentUrl = new URL(window.location.href);
      if (!persistParams) {
        currentUrl.searchParams.delete('offset');
        currentUrl.searchParams.delete('limit');
      } else {
        currentUrl.searchParams.set('offset', String(currentOffset));
        currentUrl.searchParams.set('limit', String(currentLimit));
      }
      window.history.replaceState({}, '', currentUrl.toString());
    };

    const renderPaginationNumbers = (totalPages, activePage, onPageSelect) => {
      const pages = new Set([1, totalPages, activePage - 1, activePage, activePage + 1]);

      if (activePage <= 3) [1, 2, 3, 4].forEach((page) => pages.add(page));
      if (activePage >= totalPages - 2) {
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
        if (page === activePage) {
          pageButton.classList.add('is-active');
          pageButton.setAttribute('aria-current', 'page');
        }

        pageButton.addEventListener('click', () => {
          currentOffset = (page - 1) * currentLimit;
          onPageSelect();
        });

        paginationTrack.append(pageButton);
        lastPage = page;
      });
    };

    const renderPage = () => {
      const showPreviewOnly = !hasProductListPagination;
      const totalPages = getTotalPages();
      const maxOffset = Math.max(0, (totalPages - 1) * currentLimit);
      if (currentOffset > maxOffset) currentOffset = maxOffset;
      const activePage = getCurrentPage();
      const currentProducts = showPreviewOnly
        ? filteredProducts.slice(0, CATEGORY_PREVIEW_SIZE)
        : filteredProducts.slice(
          currentOffset,
          currentOffset + currentLimit,
        );

      list.textContent = '';
      const listFragment = document.createDocumentFragment();

      currentProducts.forEach((product) => {
        listFragment.append(getProductItemNode(product));
      });

      if (currentProducts.length === 0) {
        const emptyState = document.createElement('li');
        emptyState.className = 'product-list-status';
        emptyState.textContent = isWishlistPage
          ? 'Your wishlist is empty.'
          : 'No books found for this category.';
        listFragment.append(emptyState);
      }
      list.append(listFragment);

      categoryHeading.textContent = getActiveCategoryLabel();

      previousButton.disabled = currentOffset === 0;
      nextButton.disabled = activePage >= totalPages;
      const showPagination = hasProductListPagination && filteredProducts.length > 0;
      pagination.hidden = !showPagination;
      pagination.style.display = showPagination ? 'flex' : 'none';
      if (showPagination) {
        renderPaginationNumbers(totalPages, activePage, renderPage);
      } else {
        paginationTrack.textContent = '';
      }
      syncPaginationParams(showPagination);

      const currentCategoryKey = normalizeCategory(selectedCategory || '');
      const currentCategoryRecord = currentCategoryKey
        ? recordsByCategory.get(currentCategoryKey)
        : allRecord;
      let viewAllHref = '';
      if (!searchQuery) {
        if (currentCategoryKey) {
          viewAllHref = getCategoryHref(currentCategoryRecord);
        }
      }
      const showViewAllLink = !hasProductListPagination
        && filteredProducts.length > 0
        && Boolean(viewAllHref);
      viewAllLink.hidden = !showViewAllLink;
      viewAllLink.style.display = showViewAllLink ? 'block' : 'none';
      if (showViewAllLink) {
        viewAllLink.href = viewAllHref;
      }
    };

    const applyCategoryFilter = (category) => {
      const normalizedSelection = normalizeCategory(category || '');
      selectedCategory = normalizedSelection === 'all' ? null : category || null;
      if (isWishlistPage) {
        categoryProducts = [...catalogProducts];
      } else if (!selectedCategory) {
        categoryProducts = [...catalogProducts];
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
        const matchesSearch = !searchTerm || [
          product.title,
          product.name,
          product.author,
          product.category,
        ]
          .some((value) => String(value || '').toLowerCase().includes(searchTerm));
        return productPrice <= selectedMaxPrice
          && productRating >= minimumSelectedRating
          && matchesSearch;
      });
      currentOffset = 0;
      renderPage();
    };

    list.addEventListener('click', (event) => {
      const wishlistButton = event.target.closest('.product-list-wishlist-toggle');
      if (wishlistButton && list.contains(wishlistButton)) {
        event.preventDefault();
        event.stopPropagation();
        const productCard = wishlistButton.closest('.product-list-item');
        if (!productCard) return;
        const product = buildProductFromDataset(productCard.dataset);
        const isActive = toggleWishlistItem(product);
        setWishlistButtonState(wishlistButton, isActive);
        if (isWishlistPage && !isActive) {
          const nextWishlistedItems = getWishlistItems();
          const nextWishlistedById = new Map(nextWishlistedItems.map((item) => [item.id, item]));
          const nextCatalogProducts = [
            ...allProducts.filter((entry) => nextWishlistedById.has(getProductId(entry))),
            ...nextWishlistedItems.filter(
              (item) => !allProducts.some((entry) => getProductId(entry) === item.id),
            ),
          ];
          filteredProducts = [...nextCatalogProducts];
          categoryProducts = [...nextCatalogProducts];
          currentOffset = 0;
          renderPage();
        }
        return;
      }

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
        path: productCard.dataset.productPath,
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

      const currentPath = `${window.location.pathname}${window.location.search}`;
      sessionStorage.setItem(LAST_LIST_URL_KEY, currentPath);
      const { productPath } = productCard.dataset;
      window.location.href = productPath || `${detailsPath}?id=${encodeURIComponent(productId)}`;
    });

    previousButton.addEventListener('click', () => {
      if (currentOffset > 0) {
        currentOffset = Math.max(0, currentOffset - currentLimit);
        renderPage();
      }
    });

    nextButton.addEventListener('click', () => {
      const totalPages = getTotalPages();
      const maxOffset = Math.max(0, (totalPages - 1) * currentLimit);
      if (currentOffset < maxOffset) {
        currentOffset = Math.min(maxOffset, currentOffset + currentLimit);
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

    const categoryFromPath = getCategoryFromPath(normalizedPath);
    const categoryFromQuery = new URLSearchParams(window.location.search).get('category');
    const initialCategory = categoryFromPath || categoryFromQuery;
    if (initialCategory || searchTerm) applyCategoryFilter(initialCategory);
    else renderPage();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    status.textContent = 'Unable to load the products. Please try again later.';

    status.classList.add('product-list-error');
  }
}
