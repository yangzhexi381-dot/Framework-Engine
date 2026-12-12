import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MANUSCRIPT_BYTES, readManuscript } from '../site/between/archive.js';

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
