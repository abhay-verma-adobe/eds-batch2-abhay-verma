import { getAccountBasePrefix } from '../../scripts/account.js';

function createBreadcrumb(prefix) {
  const nav = document.createElement('nav');
  nav.className = 'account-breadcrumb';
  nav.setAttribute('aria-label', 'Breadcrumb');

  const list = document.createElement('ol');

  const homeItem = document.createElement('li');
  const homeLink = document.createElement('a');
  homeLink.href = `${prefix}/`;
  homeLink.textContent = 'Home';
  homeItem.append(homeLink);

  const accountItem = document.createElement('li');
  accountItem.textContent = 'My Account';

  list.append(homeItem, accountItem);
  nav.append(list);
  return nav;
}

function getOverviewContent(block) {
  const heading = block.querySelector('h1, h2, h3');
  const summary = block.querySelector('p');
  return {
    heading: heading?.textContent?.trim() || 'My Account',
    summary: summary?.textContent?.trim() || 'Manage your profile and view your orders.',
  };
}

export default function decorate(block) {
  document.body.classList.add('account-overview-page');

  const prefix = getAccountBasePrefix();
  const { heading, summary } = getOverviewContent(block);

  block.textContent = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'account-overview-view';

  const hero = document.createElement('section');
  hero.className = 'account-hero';

  const text = document.createElement('div');
  text.className = 'account-hero-text';

  const headingNode = document.createElement('h1');
  headingNode.className = 'account-title';
  headingNode.textContent = heading;

  const summaryNode = document.createElement('p');
  summaryNode.className = 'account-subtitle';
  summaryNode.textContent = summary;

  text.append(headingNode, summaryNode);
  hero.append(text);

  wrapper.append(createBreadcrumb(prefix), hero);
  block.append(wrapper);
}
// sync
