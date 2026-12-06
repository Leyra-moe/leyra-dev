import assert from 'node:assert/strict';
import test from 'node:test';
import { attentionCounts, needsReview } from '../js/administration.mjs';

test('open reports and tickets come from the dashboard metrics', () => {
  const counts = attentionCounts({ metrics: { Accounts: 12, 'Open reports': 3, 'Open tickets': '2' } });
  assert.equal(counts.reports, 3);
  assert.equal(counts.support, 2);
  assert.equal(counts.leaderboards, null);
});

test('leaderboards to check count drafts and unreviewed built-in profiles', () => {
  const rows = [{ slug: 'x', status: 'draft' }, { slug: 'y', status: 'active', review: true }, { slug: 'z', status: 'active', review: false }];
  assert.equal(attentionCounts({}, rows).leaderboards, 2);
  assert.equal(needsReview({ slug: 'unknown', version: 1 }), false);
});

import { auditChanges } from '../js/administration.mjs';
test('audit changes list only the fields that differ', () => {
  assert.deepEqual(auditChanges({ role: 'Member', suspended: false }, { role: 'Supporter', suspended: false }), [['role', 'Member', 'Supporter']]);
  assert.deepEqual(auditChanges(null, { maintenance: true }), [['maintenance', '—', 'on']]);
});
