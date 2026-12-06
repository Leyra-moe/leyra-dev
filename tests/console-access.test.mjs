import test from 'node:test';
import assert from 'node:assert/strict';
import { canOpenConsole } from '../js/console-access.mjs';
test('Console allows only a verified, signed-in, unsuspended Dev Owner or Developer', () => {
  const valid = {session:true, suspended:false, role:'Owner'};
  assert.equal(canOpenConsole(valid,'viewer','viewer',true), true);
  assert.equal(canOpenConsole({...valid,role:'Developer'},'viewer','viewer',true), true);
  for (const role of ['Member','Beta','Supporter',null]) assert.equal(canOpenConsole({...valid,role},'viewer','viewer',true), false);
  assert.equal(canOpenConsole({...valid,suspended:true},'viewer','viewer',true), false);
  assert.equal(canOpenConsole({...valid,session:false},'viewer','viewer',true), false);
  assert.equal(canOpenConsole(valid,'viewer','other',true), false);
  assert.equal(canOpenConsole(valid,undefined,'viewer',true), false);
  assert.equal(canOpenConsole(valid,'viewer','viewer',false), false);
});
