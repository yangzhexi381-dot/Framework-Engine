/** Only entries that already have a public, runnable adaptation are listed.
 * Manuscripts and unapproved entries must not be shipped in this catalog. */
export const archiveWorks = Object.freeze([
  Object.freeze({ id: 'NA-006', adaptation: 'traitor', kind: 'interactive-fiction', access: 'public-adaptation' })
]);

export function validateArchiveWorks(entries, spaces, routes) {
  const ids = new Set();
  for (const entry of entries) {
    const space = spaces[entry.adaptation];
    if (!/^NA-\d{3}$/.test(entry.id) || ids.has(entry.id) || entry.access !== 'public-adaptation' ||
        entry.kind !== 'interactive-fiction' || !space?.name || !routes.has(space.app)) {
      throw new Error('Invalid narrative archive reference');
    }
    ids.add(entry.id);
  }
}
