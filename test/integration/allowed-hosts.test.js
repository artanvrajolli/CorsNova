import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import nock from 'nock';
import { app } from '../helpers/load-app.js';

describe('ALLOWED_HOSTS', () => {
  beforeEach(() => {
    nock.cleanAll();
    process.env.ALLOWED_HOSTS = ' Example.com ';
  });
  afterEach(() => {
    nock.cleanAll();
    delete process.env.ALLOWED_HOSTS;
  });

  it('gives a listed host full access', async () => {
    nock('https://example.com').post('/api', { a: 1 }).reply(201, { ok: true });
    const res = await request(app).post('/https://example.com/api').send({ a: 1 }).expect(201);
    assert.deepEqual(res.body, { ok: true });
  });

  it('covers subdomains of a listed host', async () => {
    nock('https://www.example.com').get('/data').reply(200, { ok: true });
    await request(app).get('/https://www.example.com/data').expect(200);
  });

  it('serves images and videos from other hosts', async () => {
    nock('https://httpbin.org').get('/a').reply(200, 'img', { 'content-type': 'image/png' });
    nock('https://httpbin.org').get('/b').reply(200, 'vid', { 'content-type': 'video/mp4' });
    await request(app).get('/https://httpbin.org/a').expect(200);
    await request(app).get('/https://httpbin.org/b').expect(200);
  });

  it('gives the same answer for any other response, whatever its status', async () => {
    nock('https://httpbin.org').get('/found').reply(200, { secret: 'x' }, { 'x-powered-by': 'php' });
    nock('https://httpbin.org').get('/missing').reply(404, 'nope', { 'content-type': 'text/html' });
    const found = await request(app).get('/https://httpbin.org/found').expect(403);
    const missing = await request(app).get('/https://httpbin.org/missing').expect(403);
    assert.deepEqual(found.body, missing.body);
    assert.equal(found.headers['forward-x-powered-by'], undefined);
  });

  it('never sends a write to another host', async () => {
    const scope = nock('https://httpbin.org').post('/x').reply(200, 'img', { 'content-type': 'image/png' });
    await request(app).post('/https://httpbin.org/x').send('a=1').expect(403);
    assert.equal(scope.isDone(), false);
  });

  it('checks the host a redirect ends on', async () => {
    nock('https://example.com').get('/go').reply(302, '', { location: 'https://httpbin.org/page' });
    nock('https://httpbin.org').get('/page').reply(200, 'page', { 'content-type': 'text/html' });
    await request(app).get('/https://example.com/go').expect(403);
  });
});
