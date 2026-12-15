import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { theatreMedia } from '../public/theatre-media.js';
import { fetchPack } from '../public/pack-transfer.js';

test('the browser permits only same-site requests and the versioned theatre library',()=>{
  assert.match(theatreMedia,/^https:\/\/media\.furby-play\.com\/[a-f0-9]{40}\/$/);
  const headers = readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
  assert.equal(headers.match(/connect-src ([^;]+);/)[1],"'self' "+theatreMedia);
});

test('pack downloads omit credentials and reject incorrect media before transfer',async t=>{
  const fetch = t.mock.method(globalThis,'fetch',async()=>new Response('wrong file'));
  await assert.rejects(fetchPack('TU011010',new AbortController().signal),/wrong size/);
  assert.equal(fetch.mock.callCount(),1);
  const [url,options] = fetch.mock.calls[0].arguments;
  assert.equal(url,theatreMedia+'tu011010.dlc');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');
});
