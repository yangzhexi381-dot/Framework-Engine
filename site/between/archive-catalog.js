/** Only entries that already have a public, runnable adaptation are listed.
 * Manuscripts and unapproved entries must not be shipped in this catalog. */
export const archiveWorks = Object.freeze([
  Object.freeze({ id: 'NA-005', title: '《无尽》', author: 'HCHO.x', date: '2024.06.28',
    href: './between/endless/index.html', kind: 'spatial-literature', access: 'public-adaptation' }),
  Object.freeze({ id: 'NA-006', adaptation: 'traitor', kind: 'interactive-fiction', access: 'public-adaptation' })
]);

export function validateArchiveWorks(entries, spaces, routes) {
  const ids = new Set();
  for (const entry of entries) {
    const space = entry.adaptation ? spaces[entry.adaptation] : null;
    const adapted = entry.kind === 'interactive-fiction' && space?.name && routes.has(space.app);
    const spatial = entry.kind === 'spatial-literature' && entry.href === './between/endless/index.html' &&
      typeof entry.title === 'string' && typeof entry.author === 'string' && typeof entry.date === 'string';
    if (!/^NA-\d{3}$/.test(entry.id) || ids.has(entry.id) || entry.access !== 'public-adaptation' ||
        !(adapted || spatial)) {
      throw new Error('Invalid narrative archive reference');
    }
    ids.add(entry.id);
  }
}
