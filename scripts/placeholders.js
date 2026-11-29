/**
 * Fetches placeholders from /placeholders.json.
 * @param {string} [prefix] Optional path prefix, defaults to the site root
 * @returns {Promise<object>} Placeholders as camelCased key/value pairs
 */
export async function fetchPlaceholders(prefix = '') {
  window.placeholders = window.placeholders || {};
  const key = prefix || 'default';
  if (!window.placeholders[key]) {
    window.placeholders[key] = new Promise((resolve) => {
      fetch(`${prefix}/placeholders.json`)
        .then((resp) => (resp.ok ? resp.json() : {}))
        .then((json) => {
          const placeholders = {};
          (json.data || []).forEach(({ Key, Text }) => {
            if (!Key) return;
            const camel = Key.replace(/-(.)/g, (_, c) => c.toUpperCase());
            placeholders[camel] = Text;
          });
          resolve(placeholders);
        })
        .catch(() => resolve({}));
    });
  }
  return window.placeholders[key];
}

export default fetchPlaceholders;
