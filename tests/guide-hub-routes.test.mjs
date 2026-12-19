import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { currentRoute, routeHref } from '../js/routes.mjs';

const root='https://leyra-org.github.io/leyra-dev';
test('guide routes separate the hub, roster and character guides and preserve legacy links', () => {
  globalThis.location=new URL(root+'/');
  const cases=[
    ['/guide','#guides','/guide'],
    ['/guide/stygian-onslaught/','#guides/stygian-onslaught','/guide/stygian-onslaught'],
    ['/guide/spiral-abyss?published=1','#guides/spiral-abyss?published=1','/guide/spiral-abyss?published=1'],
    ['/guide/characters/','#guides/characters','/guide/characters'],
    ['/guide/characters/zibai?style=double-geo','#guides/zibai?style=double-geo','/guide/characters/zibai?style=double-geo'],
    ['/guides/zibai?style=double-geo','#guides/zibai?style=double-geo','/guide/characters/zibai?style=double-geo'],
    ['/#guides/zibai','#guides/zibai','/guide/characters/zibai'],
    ['/studio/guide/?edit=draft-1','#guide-studio?edit=draft-1','/studio/guide/?edit=draft-1'],
  ];
  for (const [incoming,key,path] of cases) {
    assert.equal(currentRoute(new URL(root+incoming)),key);
    assert.equal(routeHref(key),'/leyra-dev'+path);
  }
});
test('hub and roster have static entries; direct character URLs still work',async()=>{
  for (const [file,key] of [['guide/index.html','guides'],['guide/characters/index.html','guides/characters'],['guide/stygian-onslaught/index.html','guides/stygian-onslaught'],['guide/spiral-abyss/index.html','guides/spiral-abyss']]) {
    const source=await readFile(new URL('../'+file,import.meta.url),'utf8');
    let target;
    runInNewContext(source.match(/<script>([\s\S]*?)<\/script>/)[1],{location:{search:'?published=1',replace:v=>{target=v}}});
    assert.equal(target,'/leyra-dev/#'+key+'?published=1');
  }
  const fallback=await readFile(new URL('../404.html',import.meta.url),'utf8');
  assert.match(fallback,/"guide","guides"/);
});
