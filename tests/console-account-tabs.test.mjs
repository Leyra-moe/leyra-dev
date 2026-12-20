import test from 'node:test';
import assert from 'node:assert/strict';
import { accountTabMarkup, connectAccountTabs } from '../js/console-account-tabs.mjs';

test('tab panels start on overview and optional sections stay absent', () => {
  const html = accountTabMarkup({overview:'Summary', genshin:'UID', permissions:'Change role'});
  assert.equal((html.match(/role="tab"/g)||[]).length,3);
  assert.equal((html.match(/aria-selected="true"/g)||[]).length,1);
  assert.match(html,/aria-controls="console-account-panel-overview" aria-selected="true"/);
  assert.match(html,/id="console-account-panel-genshin"[^>]+ hidden>UID/);
  assert.match(html,/id="console-account-panel-permissions"[^>]+ hidden>Change role/);
  assert.doesNotMatch(accountTabMarkup({overview:'Summary',permissions:'Read only'}),/tab-genshin/);
});

test('click, arrow keys and Home select only one panel and move keyboard focus', () => {
  const panels = [0,1,2].map(i=>({hidden:i!==0}));
  let focused;
  const buttons = panels.map((_,i)=>({events:{}, attrs:{'aria-controls':String(i)}, tabIndex:i===0?0:-1,
    getAttribute(key){return this.attrs[key];}, setAttribute(key,val){this.attrs[key]=val;},
    addEventListener(key,fn){this.events[key]=fn;}, focus(){focused=i;}
  }));
  connectAccountTabs({querySelector:selector=>selector==='.admin-profile-tabs'?{querySelectorAll:()=>buttons}:panels[Number(selector.slice(1))]});
  buttons[1].events.click();
  assert.deepEqual(panels.map(x=>x.hidden),[true,false,true]);
  assert.deepEqual(buttons.map(x=>x.tabIndex),[-1,0,-1]);
  buttons[1].events.keydown({key:'ArrowRight',preventDefault(){}});
  assert.equal(focused,2);
  assert.deepEqual(panels.map(x=>x.hidden),[true,true,false]);
  buttons[2].events.keydown({key:'Home',preventDefault(){}});
  assert.equal(focused,0);
  assert.deepEqual(panels.map(x=>x.hidden),[false,true,true]);
});
