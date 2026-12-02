import { getCartItems, removeCartItem, resolveProductId } from '../../scripts/cart.js';
import { addAccountOrder } from '../../scripts/account.js';
import {
  getProductEntries,
  loadProductRows,
  resolveProductsSource,
} from '../../scripts/products.js';

const FALLBACK_PRODUCTS_SOURCE = '/query-index.json';

function getProductPrice(product = {}) {
  const value = Number(product.price);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

function formatCurrency(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

function normalizeText(value = '') {
  return `${value}`.trim();
}

function parseOptions(raw = '') {
  return normalizeText(raw)
    .split('|')
    .map((option) => option.trim())
    .filter(Boolean);
}

function parseBlockConfiguration(block) {
  const rows = [...block.children];
  const config = {
    title: 'Checkout',
    subtitle: '',
    sections: [],
    submitLabel: 'Place Order',
  };

  let activeSection = null;
  rows.forEach((row) => {
    const heading = row.querySelector('h1, h2, h3');
    const paragraph = row.querySelector('p');
    if (heading) {
      const headingText = normalizeText(heading.textContent);
      if (heading.tagName === 'H1') {
        config.title = headingText || config.title;
        if (paragraph) config.subtitle = normalizeText(paragraph.textContent);
      } else {
        activeSection = {
          title: headingText || 'Details',
          fields: [],
        };
        config.sections.push(activeSection);
      }
      return;
    }

    const cells = [...row.children].map((cell) => normalizeText(cell.textContent));
    const [name, label, type, rawHint, requirement] = cells;
    if (!name || !label || !type) return;

    if (!activeSection) {
      activeSection = { title: 'Details', fields: [] };
      config.sections.push(activeSection);
    }

    const field = {
      name,
      label,
      type: type.toLowerCase(),
      hint: rawHint || '',
      required: requirement.toLowerCase() === 'required',
    };

    if (field.type === 'select') {
      field.options = parseOptions(field.hint);
    }

    if (field.type === 'submit') {
      config.submitLabel = label || config.submitLabel;
      return;
    }

    activeSection.fields.push(field);
  });

  config.sections = config.sections.filter((section) => section.fields.length);
  return config;
}

function buildInput(field) {
  if (field.type === 'textarea') {
    const textarea = document.createElement('textarea');
    textarea.id = field.name;
    textarea.name = field.name;
    textarea.rows = 4;
    textarea.placeholder = field.hint;
    textarea.required = field.required;
    return textarea;
  }

  if (field.type === 'select') {
    const select = document.createElement('select');
    select.id = field.name;
    select.name = field.name;
    select.required = field.required;

    const placeholderOption = document.createElement('option');
    placeholderOption.value = '';
    placeholderOption.textContent = `Select ${field.label}`;
    placeholderOption.disabled = true;
    placeholderOption.selected = true;
    select.append(placeholderOption);

    field.options.forEach((optionText) => {
      const option = document.createElement('option');
      option.value = optionText;
      option.textContent = optionText;
      select.append(option);
    });

    return select;
  }

  const input = document.createElement('input');
  const type = field.type === 'submit' ? 'text' : field.type;
  input.type = type;
  input.id = field.name;
  input.name = field.name;
  input.required = field.required;
  input.placeholder = field.hint;

  if (field.name === 'phone') {
    input.inputMode = 'tel';
    input.pattern = '[0-9+\\-\\s]{8,}';
  }

  if (field.name === 'pincode') {
    input.inputMode = 'numeric';
    input.pattern = '[0-9]{6}';
  }

  if (field.name === 'card-number') {
    input.inputMode = 'numeric';
    input.autocomplete = 'cc-number';
  }

  if (field.name === 'card-expiry') {
    input.inputMode = 'numeric';
    input.autocomplete = 'cc-exp';
  }

  if (field.name === 'card-cvv') {
    input.inputMode = 'numeric';
    input.autocomplete = 'cc-csc';
  }

  if (
    field.name === 'country'
    && field.required
    && field.hint
    && !field.hint.toLowerCase().includes('enter')
  ) {
    input.value = field.hint;
  }

  return input;
}

function buildField(field) {
  const wrapper = document.createElement('div');
  wrapper.className = 'checkout-form-field';
  wrapper.dataset.fieldName = field.name;

  if (['card-number', 'card-expiry', 'card-cvv'].includes(field.name)) {
    wrapper.dataset.paymentCardField = 'true';
  }

  const label = document.createElement('label');
  label.htmlFor = field.name;
  label.textContent = field.label;

  if (field.required) {
    const requiredMark = document.createElement('span');
    requiredMark.className = 'checkout-form-required';
    requiredMark.textContent = ' *';
    label.append(requiredMark);
  }

  const input = buildInput(field);
  wrapper.append(label, input);
  return wrapper;
}

function buildCartSummary() {
  const summary = document.createElement('aside');
  summary.className = 'checkout-form-card checkout-form-summary';
  return summary;
}

function renderCartSummary(summary, cartLines) {
  summary.textContent = '';

  const title = document.createElement('h2');
  title.textContent = 'Order Summary';
  summary.append(title);

  if (!cartLines.length) {
    const empty = document.createElement('p');
    empty.className = 'checkout-form-empty';
    empty.textContent = 'Your cart is empty. Add books before placing an order.';
    summary.append(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'checkout-form-item-list';
  let subtotal = 0;

  cartLines.forEach((line) => {
    subtotal += line.lineTotal;
    const item = document.createElement('li');
    item.className = 'checkout-form-item';
    item.innerHTML = `
      <span class="checkout-form-item-title">${line.title}</span>
      <span class="checkout-form-item-qty">Qty ${line.quantity}</span>
      <span class="checkout-form-item-total">${formatCurrency(line.lineTotal)}</span>
    `;
    list.append(item);
  });

  const totals = document.createElement('div');
  totals.className = 'checkout-form-totals';
  totals.innerHTML = `
    <p><span>Subtotal</span><strong>${formatCurrency(subtotal)}</strong></p>
    <p><span>Shipping</span><strong class="checkout-form-free">FREE</strong></p>
    <p class="checkout-form-grand-total"><span>Total</span><strong>${formatCurrency(subtotal)}</strong></p>
  `;

  summary.append(list, totals);
}

function buildConfirmation() {
  const confirmation = document.createElement('section');
  confirmation.className = 'checkout-form-confirmation';
  confirmation.innerHTML = `
    <h2>Order placed successfully!</h2>
    <p>Thank you for shopping with BookNest. You can track your order from your account.</p>
    <div class="checkout-form-confirmation-actions">
      <a href="/account-orders" class="checkout-form-action-link">View Orders</a>
      <a href="/" class="checkout-form-action-link checkout-form-action-link-secondary">Continue Shopping</a>
    </div>
  `;
  return confirmation;
}

function getSourcePath(block) {
  const sourceLink = block.querySelector('a[href]');
  return resolveProductsSource(sourceLink, FALLBACK_PRODUCTS_SOURCE);
}

function buildCartLines(productsById) {
  const cartItems = getCartItems();
  return cartItems.map((item) => {
    const product = productsById.get(item.id) || item.product || {};
    const price = getProductPrice(product);
    return {
      id: item.id,
      title: product.title || item.product?.title || item.id,
      quantity: item.quantity,
      price,
      lineTotal: price * item.quantity,
      author: product.author || item.product?.author || '',
      image: product.image || item.product?.image || '',
    };
  });
}

function setupPaymentMethodBehavior(form) {
  const methodSelect = form.querySelector('[name="payment-method"]');
  const cardFieldWrappers = [...form.querySelectorAll('[data-payment-card-field="true"]')];
  if (!methodSelect || !cardFieldWrappers.length) return;

  const update = () => {
    const selected = normalizeText(methodSelect.value).toLowerCase();
    const showCardFields = selected.includes('card');
    cardFieldWrappers.forEach((wrapper) => {
      const input = wrapper.querySelector('input, textarea, select');
      if (!input) return;
      wrapper.hidden = !showCardFields;
      wrapper.classList.toggle('is-hidden', !showCardFields);
      wrapper.style.display = showCardFields ? '' : 'none';
      wrapper.setAttribute('aria-hidden', String(!showCardFields));
      input.required = showCardFields;
      if (!showCardFields) input.value = '';
    });
  };

  methodSelect.addEventListener('change', update);
  update();
}

export default async function decorate(block) {
  const config = parseBlockConfiguration(block);
  const sourcePath = getSourcePath(block);
  const products = getProductEntries(await loadProductRows(sourcePath));
  const productsById = new Map();
  products.forEach((product) => {
    const id = resolveProductId(product);
    if (id) productsById.set(id, product);
  });

  const cartLines = buildCartLines(productsById);
  const subtotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);

  block.textContent = '';

  const wrapper = document.createElement('section');
  wrapper.className = 'checkout-form-view';

  const heading = document.createElement('h1');
  heading.className = 'checkout-form-title';
  heading.textContent = config.title;

  const subtitle = document.createElement('p');
  subtitle.className = 'checkout-form-subtitle';
  subtitle.textContent = config.subtitle;

  const layout = document.createElement('div');
  layout.className = 'checkout-form-layout';

  const formCard = document.createElement('div');
  formCard.className = 'checkout-form-card';

  const form = document.createElement('form');
  form.className = 'checkout-form-element';
  form.noValidate = true;

  config.sections.forEach((section) => {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'checkout-form-section';

    const legend = document.createElement('legend');
    legend.textContent = section.title;
    fieldset.append(legend);

    const fieldsGrid = document.createElement('div');
    fieldsGrid.className = 'checkout-form-fields';
    section.fields.forEach((field) => fieldsGrid.append(buildField(field)));
    fieldset.append(fieldsGrid);

    form.append(fieldset);
  });

  const submitButton = document.createElement('button');
  submitButton.type = 'submit';
  submitButton.className = 'checkout-form-submit';
  submitButton.textContent = config.submitLabel || 'Place Order';
  submitButton.disabled = !cartLines.length;

  const submitHint = document.createElement('p');
  submitHint.className = 'checkout-form-submit-hint';
  submitHint.textContent = cartLines.length
    ? 'Your order details will be saved in account orders.'
    : 'Add books to your cart to place an order.';

  form.append(submitButton, submitHint);
  formCard.append(form);

  const summary = buildCartSummary();
  renderCartSummary(summary, cartLines);

  layout.append(formCard, summary);
  wrapper.append(heading, subtitle, layout);
  block.append(wrapper);

  setupPaymentMethodBehavior(form);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity() || !cartLines.length) return;

    const placed = addAccountOrder({
      status: 'Processing',
      total: subtotal,
      items: cartLines.map((line) => ({
        title: line.title,
        author: line.author,
        image: line.image,
        quantity: line.quantity,
        price: line.price,
      })),
    });

    if (!placed) return;

    getCartItems().forEach((item) => removeCartItem(item.id));
    block.textContent = '';
    block.append(buildConfirmation());
  });
}
