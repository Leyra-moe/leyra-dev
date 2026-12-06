import test from 'node:test';
import assert from 'node:assert/strict';
import { consoleUidLabel } from '../js/administration.mjs';

test('Console shows a complete UID when eligible and masks legacy rows', () => {
  assert.equal(consoleUidLabel({uid:'123450406', last_four:'0406'}),'123450406');
  assert.equal(consoleUidLabel({uid:'1800000406', last_four:'0406'}),'1800000406');
  assert.equal(consoleUidLabel({uid:null, last_four:'0406'}),'XXXXX0406');
  assert.equal(consoleUidLabel({uid:'<invalid>', last_four:null}),'—');
});
