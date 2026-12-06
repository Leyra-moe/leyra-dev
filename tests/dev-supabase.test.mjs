import test from 'node:test';
import assert from 'node:assert/strict';
import { devProject, devSite, isDevWriteLocation } from '../js/dev-supabase.mjs';
import { api } from '../js/api.mjs';

test('writes are only enabled from the exact staging site', () => {
  assert.equal(isDevWriteLocation(new URL(devSite)), true);
  assert.equal(isDevWriteLocation(new URL('./showcase', devSite)), true);
  assert.equal(isDevWriteLocation(new URL('https://leyra.org/leyra-dev/')), false);
  assert.equal(isDevWriteLocation(new URL('https://leyra-org.github.io/leyra-dev-other/')), false);
  assert.equal(isDevWriteLocation(), false);
});

test('a Dev mutation uses the isolated API, never Production', async (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis,'location');
  t.after(() => descriptor ? Object.defineProperty(globalThis,'location',descriptor) : delete globalThis.location);
  Object.defineProperty(globalThis, 'location', { configurable: true, value: new URL(devSite) });
  const spy = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, devProject + '/functions/v1/leyra');
    assert.equal(JSON.parse(opts.body).operation, 'save');
    return Response.json({ ok: true });
  });
  assert.deepEqual(await api('achievements', { operation:'save' }, 'test-token'), { ok: true });
  assert.equal(spy.mock.callCount(),1);
});
