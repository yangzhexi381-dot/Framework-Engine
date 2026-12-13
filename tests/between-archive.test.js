import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MANUSCRIPT_BYTES, readManuscript, migrateLegacy, validateBackup, validateLibrary } from '../site/between/archive.js';

test('imports UTF-8 text without modifying the paragraphs or interpreting markup', async () => {
  const text = '# 虚构测试\r\n\r\n<em>字面原稿</em>\n';
  const file = new File([text], '虚构测试.md');
  const record = await readManuscript(file);
  assert.equal(record.version, 1);
  assert.equal(record.title, '虚构测试.md');
  assert.equal(record.text, text);
  assert.notEqual((await readManuscript(file)).id, record.id);
});

test('rejects unsupported, empty, oversized and malformed inputs', async () => {
  for (const file of [
    new File(['text'], 'test.pdf'),
    new File([], 'test.txt'),
    new File([' '.repeat(MAX_MANUSCRIPT_BYTES + 1)], 'test.txt'),
    new File([' \n '], 'test.txt'),
    new File([Uint8Array.of(255)], 'test.txt')
  ]) await assert.rejects(readManuscript(file));
});

import { archiveWorks, validateArchiveWorks } from '../site/between/archive-catalog.js';
import { spaces } from '../site/between/network.js';

const legacy = { version: 1, id: 'legacy-1', title: '虚构旧稿.txt', text: '仅供测试' };
const position = { id: legacy.id, progress: 210 };

test('migrates the same prior text, id and reading position without keeping a second published entry', () => {
  const moved = migrateLegacy(legacy, position);
  assert.equal(moved.state.active, legacy.id);
  assert.equal(moved.state.entries[0].text, legacy.text);
  assert.equal(moved.positions[legacy.id], 210);
  assert.deepEqual(migrateLegacy(legacy, { ...position, id: 'other' }).positions, {});
});

test('validates all backup entries before restore and rejects duplicated content and invalid progress', () => {
  const { state, positions } = migrateLegacy(legacy, position);
  const data = { format: 'FE-local-narrative', version: 1, library: state, positions };
  assert.deepEqual(validateBackup(data), { state, positions });
  assert.throws(() => validateBackup({ ...data, positions: { [legacy.id]: -1 } }));
  assert.throws(() => validateLibrary({ ...state, entries: [...state.entries, { ...state.entries[0], id: 'new' }] }));
  assert.throws(() => validateLibrary({ ...state, active: 'missing' }));
});

test('connects only public adaptations to existing portal destinations with unique IDs', () => {
  const apps = new Map([['traitor', './playground/story.html']]);
  assert.doesNotThrow(() => validateArchiveWorks(archiveWorks, spaces, apps));
  const endless = archiveWorks.find(work => work.id === 'NA-005');
  assert.deepEqual(
    [endless.title, endless.author, endless.date, endless.href, endless.kind],
    ['《无尽》', 'HCHO.x', '2024.06.28', './between/endless/index.html', 'spatial-literature']
  );
  assert.throws(() => validateArchiveWorks([...archiveWorks, ...archiveWorks], spaces, apps));
  assert.throws(() => validateArchiveWorks(archiveWorks, spaces, new Map()));
  assert.throws(() => validateArchiveWorks([{ ...archiveWorks[0], access: 'private' }], spaces, apps));
  assert.throws(() => validateArchiveWorks([{ ...endless, href: './private/index.html' }], spaces, apps));
});
