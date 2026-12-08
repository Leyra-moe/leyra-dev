import assert from 'node:assert/strict';
import test from 'node:test';
import { connectLeyraProfileBuildPreview } from '../js/leyra-profile-build-preview.mjs';

const playerId = 'p-' + 'e'.repeat(32);
const currentId = 'b-' + 'a'.repeat(32);
const nextId = 'b-' + 'b'.repeat(32);
const archivedId = 'b-' + 'c'.repeat(32);
const privateId = 'b-' + 'd'.repeat(32);
const unknownId = 'b-' + 'f'.repeat(32);
const player = {id:playerId,showcase:[
  {id:currentId,current:true}, {id:nextId,current:true}, {id:archivedId,current:false},
  {id:privateId,current:false,archivePrivate:true}, {id:unknownId},
]};
const build = (id,name = 'Amber') => ({id,playerId,current:true,name,element:'Pyro',artifacts:{}});

function node() {
  const attrs = new Map();
  return {attrs,
    setAttribute: (key,value) => attrs.set(key,value),
    removeAttribute: key => attrs.delete(key),
    replaceChildren(...children) { this.children = children; },
  };
}

function fixture() {
  let preview = node();
  const choices = [currentId,nextId,archivedId,privateId,unknownId].map(id => ({
    ...node(), dataset:{ profileBuildChoice:id }, closest: () => choices.find(choice => choice.dataset.profileBuildChoice === id),
  }));
  const root = {
    isConnected:true,
    ownerDocument:{createElement:node},
    querySelector: () => preview,
    querySelectorAll: () => choices,
    contains: choice => choices.includes(choice),
    addEventListener(type, handler) { this[type] = handler; },
  };
  return {root, choices,
    get preview() { return preview; },
    replacePreview() { preview = node(); },
    async click(index, options) {
      const evt = {target:choices[index],button:0,preventDefault() { this.defaultPrevented = true; },...options};
      await root.click(evt);
      return evt.defaultPrevented === true;
    },
  };
}

test('normal links stay native for modifier navigation; private and unknown builds are never requested', async () => {
  const h = fixture();
  const requests = [];
  connectLeyraProfileBuildPreview(h.root,player,async (op,{id}) => {
    requests.push([op,id]); return {...build(id),uid:'123456789',playerName:'not-repeated'};
  });
  assert.equal(requests.length,0);
  assert.equal(await h.click(0,{ctrlKey:true}), false);
  assert.equal(await h.click(0,{button:1}), false);
  assert.equal(await h.click(3), false);
  assert.equal(await h.click(4), false);
  assert.equal(requests.length,0);
  assert.equal(await h.click(0), true);
  assert.deepEqual(requests,[['build',currentId]]);
  assert.equal(h.choices[0].attrs.get('aria-current'),'true');
  assert.match(h.preview.children[1].innerHTML, /leyra-profile-inline-card-title/);
  assert.match(h.preview.children[1].innerHTML, /Amber/);
  assert.doesNotMatch(h.preview.children[1].innerHTML, /data-card-detail|123456789|not-repeated/);
  assert.equal(h.preview.attrs.has('aria-busy'),false);
  await h.click(0);
  assert.equal(requests.length,1);
});

test('out-of-order responses never overwrite the newly selected card', async () => {
  const h = fixture();
  const resolvers = new Map();
  connectLeyraProfileBuildPreview(h.root,player,(_, {id}) => new Promise(resolve => resolvers.set(id,resolve)));
  const old = h.click(0);
  const recent = h.click(1);
  resolvers.get(nextId)(build(nextId,'Hu Tao'));
  await recent;
  resolvers.get(currentId)(build(currentId));
  await old;
  assert.match(h.preview.children[1].innerHTML,/Hu Tao/);
  assert.equal(h.choices[0].attrs.has('aria-current'),false);
  assert.equal(h.choices[1].attrs.get('aria-current'),'true');
});

test('a different account, private build or failed request leaves only a retryable status', async () => {
  const h = fixture();
  const answers = [ {...build(currentId),playerId:'p-'+'f'.repeat(32)}, {...build(currentId),current:undefined},
    {...build(currentId),archivePrivate:true}, new Error(),build(currentId)];
  connectLeyraProfileBuildPreview(h.root,player,async () => {
    const next = answers.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  for (let i=0;i<4;i++) {
    await h.click(0);
    assert.equal(h.preview.children.length,1);
    assert.match(h.preview.children[0].textContent,/again to retry/);
    assert.equal(h.preview.attrs.has('aria-busy'),false);
  }
  await h.click(0);
  assert.match(h.preview.children[1].innerHTML,/Amber/);
});

test('replacing the profile or deactivating the route invalidates a request', async () => {
  for (const useActive of [true,false]) {
    const h = fixture();
    let resolve;
    let active = true;
    const old = h.preview;
    connectLeyraProfileBuildPreview(h.root,player,() => new Promise(r => { resolve = r; }), () => active);
    const pending = h.click(0);
    if (useActive) active = false;
    else h.replacePreview();
    resolve(build(currentId));
    await pending;
    assert.equal(old.children.length,2);
    assert.match(old.children[1].innerHTML,/skeleton-personal-card/);
  }
});

test('callers can select the first or a focused public build, including an archived build', async () => {
  const h = fixture();
  const requests = [];
  const preview = connectLeyraProfileBuildPreview(h.root, player, async (_, {id}) => {
    requests.push(id);
    return id === archivedId ? {...build(id,'Xiangling'),current:false} : build(id);
  });
  await preview.select(currentId);
  assert.match(h.preview.children[1].innerHTML, /Amber/);
  await preview.select(archivedId);
  assert.match(h.preview.children[1].innerHTML, /Xiangling/);
  assert.equal(h.choices[2].attrs.get('aria-current'),'true');
  await preview.select(privateId);
  await preview.select(unknownId);
  assert.deepEqual(requests,[currentId,archivedId]);
});

test('an empty current-only filter cancels a late archived preview', async () => {
  const h = fixture();
  let resolve;
  const controller = connectLeyraProfileBuildPreview(h.root, player, () => new Promise(r => { resolve = r; }));
  const pending = controller.select(archivedId);
  controller.clear();
  resolve({...build(archivedId,'Xiangling'),current:false});
  await pending;
  assert.equal(h.preview.children.length,0);
  assert.equal(h.preview.attrs.has('aria-busy'),false);
});
