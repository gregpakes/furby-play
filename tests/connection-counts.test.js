import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../worker.js';

const origin = 'https://furby-play.com';
const sample = {browser: 'a'.repeat(64), pairing: 'b'.repeat(64)};

function report(env, data = sample, headers = {}) {
  const body = JSON.stringify(data);
  return worker.fetch(new Request(origin + '/api/connected', {
    method: 'POST', body,
    headers: {Origin:origin, 'Content-Type':'application/json', 'Content-Length':String(body.length), ...headers}
  }), env);
}

test('D1 deduplicates browsers and toys across retries and republishes lifetime counts after inactivity', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../migrations/0002_connection_counts.sql', import.meta.url), 'utf8'));
  const points = [];
  const env = {
    SAVES: {prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...args) => ({run: () => ({meta:stmt.run(...args)})}),
        first: () => stmt.get()
      };
    }},
    CONNECTION_LIMIT: {limit: () => ({success:true})},
    CONNECTION_TOTALS: {writeDataPoint: p => points.push(p)}
  };
  await worker.scheduled({},env);
  for (const data of [sample, sample, {...sample, pairing:'c'.repeat(64)}, {browser:'d'.repeat(64), pairing:'e'.repeat(64)}]) {
    assert.equal((await report(env,data)).status,204);
  }
  await worker.scheduled({},env);
  assert.deepEqual(points, [[0,0],[1,1],[1,2],[2,3],[2,3]].map(doubles => ({indexes:['lifetime'], doubles})));
});

test('connection counts reject invalid requests and cannot be read publicly', async () => {
  const env = {CONNECTION_LIMIT: {limit: () => ({success:true})}};
  assert.equal((await worker.fetch(new Request(origin + '/api/connected'),env)).status,405);
  assert.equal((await report(env,sample,{Origin:'https://other.example'})).status,403);
  assert.equal((await report(env,sample,{'Content-Type':'text/plain'})).status,415);
  assert.equal((await report(env,{...sample,pairing:'raw bluetooth device name'})).status,400);
  assert.equal((await report(env,{browser:'x'.repeat(300)})).status,413);
  env.CONNECTION_LIMIT.limit = () => ({success:false});
  assert.equal((await report(env)).status,429);
});
