import test from 'node:test';
import assert from 'node:assert/strict';
import { isShowcaseDemoHost, showcaseDemoRows, showcaseDemoShelves } from '../js/showcase-demo.mjs';

test('Demo mode is scoped to the Dev Pages project', () => {
  assert.equal(isShowcaseDemoHost({hostname:'leyra-moe.github.io',pathname:'/leyra-dev/showcase'}), true);
  assert.equal(isShowcaseDemoHost({hostname:'leyraindex.github.io',pathname:'/leyra-dev/showcase'}), true);
  assert.equal(isShowcaseDemoHost({hostname:'leyra-moe.github.io',pathname:'/leyra-dev-other/showcase'}), false);
  assert.equal(isShowcaseDemoHost({hostname:'leyraindex.github.io',pathname:'/leyra-dev-other/showcase'}), false);
  assert.equal(isShowcaseDemoHost({hostname:'leyra.org',pathname:'/showcase'}), false);
});

test('Stable sample rows are paginated and contain no real account references', () => {
  const page = showcaseDemoRows();
  const next = showcaseDemoRows('', 20);
  assert.deepEqual(page, showcaseDemoRows());
  assert.equal(page.total, 36);
  assert.equal(page.rows.length, 20);
  assert.equal(next.rows.length, 16);
  assert.equal(page.hasMore, true);
  assert.equal(next.hasMore, false);
  assert.equal(new Set([...page.rows, ...next.rows].map(row => row.demoId)).size, page.total);
  assert([...page.rows, ...next.rows].every(row => /^DEMO-\d{3}$/.test(row.demoId) && !('uid' in row) && !('id' in row)));
});

test('The local search matches name, demo ID and server but never a live UID', () => {
  assert.equal(showcaseDemoRows('  Moonlace ').rows[0].demoId, 'DEMO-002');
  assert.equal(showcaseDemoRows('demo-035').rows[0].demoId, 'DEMO-035');
  assert(showcaseDemoRows('europe').rows.length > 0);
  assert(showcaseDemoRows('europe').rows.every(row => row.region === 'europe'));
  assert(showcaseDemoRows('a').rows.every(row => row.name.toLowerCase().includes('a')));
  assert.equal(showcaseDemoRows('742000001').total, 0);
});

test('Demo shelves have four favorites and eight recent entries without real ids', () => {
  const {favorites,recent} = showcaseDemoShelves();
  assert.equal(favorites.length,4);
  assert.equal(recent.length,8);
  assert.equal(new Set(recent.map(row=>row.demoId)).size,8);
  assert([...favorites,...recent].every(row=>row.demoId.startsWith('DEMO-') && !row.uid && !row.id));
});
