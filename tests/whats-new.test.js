import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildNews } from '../scripts/build-whats-new.js';

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'whats-new-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return {
    add: (file, title) => writeFileSync(join(directory, file), `<section><div><h4>${title}</h4></div></section>`),
    build: () => buildNews(directory)
  };
}

test('parallel announcements share a date heading and change the read marker in either merge order', t => {
  const { add, build } = fixture(t);
  add('2026-12-14-0000-archive.html', 'Archive');
  assert.equal(build().revision, '');
  add('2026-12-15-1100-world.html', 'World');
  const first = build();
  assert.ok(first.revision);
  add('2026-12-15-0900-cottages.html', 'Cottages');
  const second = build();
  assert.notEqual(second.revision, first.revision);
  add('2026-12-15-0900-music.html', 'Music');
  const result = build();
  assert.notEqual(result.revision, second.revision);
  assert.deepEqual(build(), result);
  assert.deepEqual([...result.html.matchAll(/<h4>(.*?)<\/h4>/g)].map(m => m[1]),
    ['World', 'Music', 'Cottages', 'Archive']);
  assert.deepEqual([...result.html.matchAll(/<time datetime="(.*?)">(.*?)<\/time>/g)].map(m => m.slice(1)),
    [['2026-12-15', '15 December 2026'], ['2026-12-14', '14 December 2026']]);
});

test('the build reports invalid dates, times and missing headings before publishing', t => {
  for (const file of ['2026-02-29-0900-trip.html', '2026-12-15-2460-bath.html', 'news.html']) {
    const { add, build } = fixture(t);
    add(file, 'News');
    assert.throws(build, /Invalid What’s new filename or date/);
  }
  const { add, build } = fixture(t);
  add('2026-12-15-0900-trip.html', '');
  assert.throws(build, /Expected one section/);
});
