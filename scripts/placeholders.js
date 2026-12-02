let placeholdersPromise;

export default async function fetchPlaceholders(prefix = '') {
  if (!placeholdersPromise) {
    placeholdersPromise = (async () => {
      try {
        const response = await fetch(`${prefix}/placeholders.json`);
        if (!response.ok) return {};
        const json = await response.json();
        return (json?.data || []).reduce((acc, row) => {
          if (!row?.Key) return acc;
          acc[row.Key] = row.Text || '';
          return acc;
        }, {});
      } catch {
        return {};
      }
    })();
  }
  return placeholdersPromise;
}
// sync
