// force deploy

import { getMetadata } from '../../scripts/aem.js';

const FALLBACK_PRODUCTS_SOURCE = '/query-index.json';

function ensureSourceLink(block) {
  const metadataSource = getMetadata('query-index')
    || getMetadata('products-source')
    || getMetadata('product-data-source');
  const preferredSource = `${metadataSource || ''}`.trim() || FALLBACK_PRODUCTS_SOURCE;

  let sourceLink = block.querySelector('a[href]');
  if (!sourceLink) {
    sourceLink = document.createElement('a');
    const row = document.createElement('div');
    const col = document.createElement('div');
    col.append(sourceLink);
    row.append(col);
    block.append(row);
  }

  sourceLink.href = preferredSource;
  sourceLink.textContent = sourceLink.href;
}

export default async function decorate(block) {
  ensureSourceLink(block);
  block.classList.add('product-list');
  const { default: decorateProductList } = await import('../product-list/product-list.js');
  await decorateProductList(block);
}
