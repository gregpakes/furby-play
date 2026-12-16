import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../worker.js';
import { source } from '../public/usage.js';

const origin = 'https://furby-play.com';
const sample = {browser: 'a'.repeat(64), pairing: 'b'.repeat(64)};

function report(env, data = sample, headers = {}, path = '/api/connected', country) {
  const body = JSON.stringify(data);
  const request = new Request(origin + path, {
    method: 'POST', body,
    headers: {Origin:origin, 'Content-Type':'application/json', 'Content-Length':String(body.length), ...headers}
  });
  request.cf = {country};
  return worker.fetch(request, env);
}

function counters(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../migrations/0002_connection_counts.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0003_daily_usage.sql', import.meta.url), 'utf8'));
  const points = [];
  const env = {
    SAVES: {prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...args) => ({
          run: () => ({meta:stmt.run(...args)}),
          all: () => ({results:stmt.all(...args)})
        }),
        first: () => stmt.get()
      };
    }},
    CONNECTION_LIMIT: {limit: () => ({success:true})},
    USAGE_LIMIT: {limit: () => ({success:true})},
    CONNECTION_TOTALS: {writeDataPoint: p => points.push(p)}
  };
  return {env,points,db};
}

test('D1 deduplicates browsers and toys across retries and republishes lifetime counts after inactivity', async t => {
  const {env,points} = counters(t);
  await worker.scheduled({scheduledTime:Date.now()},env);
  for (const data of [sample, sample, {...sample, pairing:'c'.repeat(64)}, {browser:'d'.repeat(64), pairing:'e'.repeat(64)}]) {
    assert.equal((await report(env,data)).status,204);
  }
  await worker.scheduled({scheduledTime:Date.now()},env);
  assert.deepEqual(points.filter(p=>p.indexes[0]==='lifetime'),
    [[0,0],[1,1],[1,2],[2,3],[2,3]].map(doubles => ({indexes:['lifetime'], doubles})));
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

test('referrals use fixed categories without URL, search or account details', () => {
  for (const [url,category] of [
    ['', 'Direct or unknown'], [origin + '/#movies','Direct or unknown'],
    ['https://www.google.co.uk/search?q=private', 'Search'],
    ['https://github.com/someone/a-project', 'GitHub'],
    ['https://old.reddit.com/r/something', 'Reddit'],
    ['https://www.youtube.com/watch?v=123', 'YouTube'],
    ['https://m.facebook.com/profile', 'Social'],
    ['https://notgithub.com/private', 'Other website'],
    ['https://github.com.example.org/', 'Other website']
  ]) assert.equal(source(url, origin), category);
});

test('two browsers export separate daily categories including counts of one after the UTC day ends', async t => {
  const {env,points,db} = counters(t);
  const today = new Date().toISOString().slice(0,10);
  const epoch = Date.parse(today) / 1000;
  const usage = (data, country='GB', ua='Mozilla/5.0 (iPad) Private/2 Safari/605.1') =>
    report(env,data,{'User-Agent':ua, 'CF-Connecting-IP':'192.0.2.45'},'/api/usage',country);
  assert.equal((await usage({visit:'Search',active:true,feature:'cinema'})).status,204);
  assert.equal((await usage({connected:true})).status,204);
  assert.equal((await usage({visit:'Reddit',active:true,feature:'cinema'}, 'US', 'Android Chrome/97')).status,204);
  assert.equal((await usage({feature:'bath'}, 'US', 'Android Chrome/97')).status,204);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM connection_keys').get().n,0);
  const rows = db.prepare('SELECT * FROM daily_usage').all();
  assert.equal(rows.length,13);
  assert.deepEqual(Object.keys(rows[0]),['day','metric','label','total']);
  assert.doesNotMatch(JSON.stringify(rows),/192\.0|Private|Chrome\/|605\.1/);
  await worker.scheduled({scheduledTime:Date.now()},env);
  assert.deepEqual(db.prepare('SELECT * FROM daily_usage').all(),rows);
  assert.deepEqual(points.filter(p=>p.indexes[0]==='daily'),[
    {indexes:['daily'],blobs:['summary',new Date((epoch-86400)*1000).toISOString().slice(0,10)],doubles:[epoch-86400,0,0,0]}
  ]);
  points.length = 0;
  await worker.scheduled({scheduledTime:Date.now()+86400000},env);
  assert.deepEqual(points.filter(p=>p.indexes[0]==='daily'),[
    {indexes:['daily'],blobs:['feature','Movie Theatre'],doubles:[epoch,2]},
    ...[['browser','Chrome family'],['browser','Safari'],['country','GB'],['country','US'],
      ['feature','Bath'],['platform','Android'],['platform','iOS or iPadOS'],['source','Reddit'],['source','Search']]
      .map(blobs=>({indexes:['daily'],blobs,doubles:[epoch,1]})),
    {indexes:['daily'],blobs:['summary',today],doubles:[epoch,2,2,1]}
  ]);
  assert.deepEqual(db.prepare('SELECT * FROM daily_usage').all(),[]);
});

test('the daily endpoint accepts only bounded same-origin reports and honours browser privacy headers', async t => {
  const {env,db} = counters(t);
  const usage = (data,headers) => report(env,data,headers,'/api/usage');
  assert.equal((await worker.fetch(new Request(origin+'/api/usage'),env)).status,405);
  for (const invalid of [null,{},[],sample,{feature:'constructor'},{feature:['game']},
    {active:1},{connected:'yes'},{visit:'https://example.com'},{visit:'Search',id:'anything'}]) {
    assert.equal((await usage(invalid)).status,400);
  }
  assert.equal((await usage({active:true},{Origin:'https://elsewhere.example'})).status,403);
  assert.equal((await usage({feature:'x'.repeat(256)})).status,413);
  assert.equal((await usage({active:true},{DNT:'1'})).status,204);
  assert.equal((await usage({active:true},{'Sec-GPC':'1'})).status,204);
  env.USAGE_LIMIT.limit = () => ({success:false});
  assert.equal((await usage({active:true})).status,429);
  assert.deepEqual(db.prepare('SELECT * FROM daily_usage').all(),[]);
});
