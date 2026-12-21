import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const app = readFileSync(new URL('../js/app.mjs',import.meta.url),'utf8');

function fixture(section, progressSection, databasePage) {
  const selector = app.match(/  const overviewWithoutTabs =[\s\S]*?(?=  let databaseView;)/)?.[0];
  const attach = app.match(/  const attachSectionNav = \(\) => \{[\s\S]*?^  \};/m)?.[0];
  assert.ok(selector && attach,'route section switch must be testable');
  let present = true, removed = 0;
  const switcher = { remove(){present=false;removed++;},querySelector(){return null;},querySelectorAll(){return [];} };
  const ctx = {section,progressSection,databasePage,page:section,rawId:undefined,
    databaseSwitch:()=>'database tabs',progressSwitch:()=>'tools tabs',
    content:{querySelector:()=>present?switcher:null}};
  runInNewContext(selector+attach+';result={markup:sectionNav(true),attachSectionNav};',ctx);
  ctx.result.attachSectionNav();
  return { markup:ctx.result.markup, removed };
}

test('overview routes omit tabs during loading and remove stale switchers when returning from a subpage',()=>{
  assert.deepEqual(fixture('database','',true),{markup:'',removed:1});
  assert.deepEqual(fixture('tools','progress',false),{markup:'',removed:1});
});

test('Database category and actual tool pages keep tabs; unrelated Guides navigation is untouched',()=>{
  assert.deepEqual(fixture('characters','',true),{markup:'database tabs',removed:0});
  assert.deepEqual(fixture('tools','wish',false),{markup:'tools tabs',removed:0});
  assert.deepEqual(fixture('guides','',false),{markup:'',removed:0});
});
