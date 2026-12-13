import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

test('redirects the production home page to HTTPS and keeps query parameters', () => {
  const response = worker.fetch(new Request('http://furby-play.com/?test=1'));
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('Location'), 'https://furby-play.com/?test=1');
});

test('serves the controller on HTTPS and local development origins', () => {
  for (const url of ['https://furby-play.com/', 'http://127.0.0.1:8787/']) {
    const request = new Request(url);
    const env = { ASSETS: { fetch: req => req } };
    assert.equal(worker.fetch(request, env), request);
  }
});
