import test from 'node:test';
import assert from 'node:assert/strict';
import {createShowcaseRefreshBadges,paintShowcaseRefreshBadges} from '../js/showcase-refresh-badges.mjs';
import {createDemoApi,demoUid} from '../js/demo-owner.mjs';

const memory = () => {
  const values = new Map();
  return {getItem:key => values.get(key),setItem:(key,value) => values.set(key,value)};
};

test('refresh badges expire after 30 minutes, not 30 minutes after a no-op refresh', () => {
  let now = 10000;
  const storage = memory();
  const state = createShowcaseRefreshBadges({storage,now:()=>now});
  state.record('one',[{id:'a',kind:'updated'},{id:'b',kind:'new'}]);
  assert.equal(state.read('another').size,0);
  now += 29 * 60000;
  state.record('one',[]);
  assert.equal(state.read('one').get('b').kind,'new');
  now += 60000;
  assert.equal(createShowcaseRefreshBadges({storage,now:()=>now}).read('one').size,0);
});

test('opening one build clears just its own badge across same-tab navigation', () => {
  const storage = memory();
  const state = createShowcaseRefreshBadges({storage});
  state.record('one',[{id:'a',kind:'updated'},{id:'b',kind:'new'},{id:'c',kind:'bogus'}]);
  state.markSeen('one','a');
  assert.deepEqual([...createShowcaseRefreshBadges({storage}).read('one').keys()],['b']);
});

test('only changed portraits receive badges; removal preserves other accessible descriptions', () => {
  function portrait(id, label) {
    let badge;
    const link = {dataset:{portraitBuild:id},ownerDocument:{createElement:()=>({
      dataset:{},setAttribute(){},remove(){badge=undefined;},
    })},querySelector(key){ return key === '.portrait-frame' ? {append(el){badge=el;}} : badge; },
    setAttribute(_,value){label=value;},getAttribute(){return label;}};
    return link;
  }
  const changed=portrait('a','Kaeya · Private build'),same=portrait('b','Amber');
  const root={querySelectorAll:()=>[changed,same]};
  assert.equal(paintShowcaseRefreshBadges(root,new Map([['a',{kind:'updated',expiresAt:200}]])),200);
  assert.equal(changed.querySelector('.showcase-refresh-badge').textContent,'Updated');
  assert.equal(changed.getAttribute('aria-label'),'Kaeya · Private build · Updated build');
  assert.equal(same.querySelector('.showcase-refresh-badge'),undefined);
  assert.equal(paintShowcaseRefreshBadges(root,new Map()),Infinity);
  assert.equal(changed.getAttribute('aria-label'),'Kaeya · Private build');
});

test('Dev fixtures show one updated and one new build once; repeat refresh is unchanged',async () => {
  const {api}=createDemoApi({storage:memory(),isActive:()=>true});
  const {id}=await api('import',{uid:demoUid});
  const before=await api('profile',{id});
  const {buildChanges}=await api('refresh',{id});
  const after=await api('profile',{id});
  assert.equal(after.showcase.length,before.showcase.length+1);
  assert.equal((await api('build',{id:buildChanges[0].id})).constellations,1);
  assert.equal((await api('build',{id:buildChanges[1].id})).name,'Kaeya');
  assert.deepEqual(buildChanges.map(x=>x.kind),['updated','new']);
  assert.deepEqual((await api('refresh',{id})).buildChanges,[]);
});
