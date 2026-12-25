import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { personalCard } from '../js/personal-card.mjs';
import { slots } from '../js/cv.mjs';
import { buildCardSkeleton } from '../js/skeleton.mjs';

const build = { name:'Raiden Shogun', element:'Electro', uid:'712345678', playerName:'Sample',
  setBonuses:['4-piece · Emblem of Severed Fate','2-piece · Noblesse Oblige'],
  artifacts: Object.fromEntries(slots.map((slot,i)=>[slot, {
    name:slot, level:20, mainStat:i===4 ? 'CRIT Rate 31.1%' : 'HP 100', substats:[['CRIT DMG',i===4 ? 6.2 : 40]],
  }])),
  talents:[['Talent',10]], stats:[['ATK',2248]], weapon:{ name:'Engulfing Lightning' },
};
test('showcase and PNG share a single UID and CV row inside the character art',()=>{
  for (const interactive of [true,false]) {
    const html=personalCard(build,{},interactive);
    const row=html.match(/<div class="card-character-meta">[\s\S]*?<\/div>/)?.[0];
    assert.match(row,/card-owner-uid">UID 712345678/);
    assert.match(row,/card-character-cv"[^>]*aria-label="Crit Value 228\.4"[^>]*><strong[^>]*>228\.4<\/strong><\/span>/);
    assert.equal((html.match(/card-total-cv-value/g)??[]).length,1);
    assert.equal((html.match(/class="card-artifact"/g)??[]).length,5);
    assert.doesNotMatch(html,/card-sets|card-loadout-summary|card-owner-divider|Emblem of Severed Fate|Noblesse Oblige|<button[^>]*copy/i);
    assert.ok(html.indexOf('card-talents') < html.indexOf('card-character-meta') && html.indexOf('card-character-meta') < html.indexOf('card-loadout'));
  }
  assert.match(buildCardSkeleton(),/card-character-meta/);
  const css=readFileSync(new URL('../assets/build-card.css',import.meta.url),'utf8');
  assert.match(css,/\.card-character-meta\s*\{[^}]*align-items: baseline/);
});
test('hidden UID, player name and CV are not rendered in the new row',()=>{
  const html=personalCard(build,{showUid:false,showName:false,showCv:false});
  assert.doesNotMatch(html,/712345678|Sample|card-character-meta|card-total-cv-value|data-rating=|228\.4/);
  assert.match(html,/card-character card-character--with-meta/);
  assert.equal((html.match(/card-artifact-cv card-cv-placeholder/g)??[]).length,5);
});

test('turning off CV keeps the UID slot and hides CV without changing the icon grid',()=>{
  const html=personalCard(build,{showCv:false},true);
  assert.match(html,/card-owner-uid">UID 712345678<\/span>/);
  assert.match(html,/card-character-cv card-cv-placeholder" aria-hidden="true"><strong>&nbsp;<\/strong><\/span>/);
  assert.doesNotMatch(html,/data-total-cv-rating|data-rating=|228\.4/);
  const css=readFileSync(new URL('../assets/build-card.css',import.meta.url),'utf8');
  assert.match(css,/\.card-character-cv\s*\{[^}]*inline-size:/);
  assert.match(css,/\.card-cv-placeholder\s*\{[^}]*visibility: hidden/);
  assert.match(css,/\.card-character-info h2\s*\{[^}]*inline-size: fit-content/);
});

test('Dev Build Cards and PNG markup display Beta right after the Leyra wordmark', () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'location');
  const at = (hostname, pathname) =>
    Object.defineProperty(globalThis, 'location', { configurable: true, value: { hostname, pathname } });
  try {
    for (const host of ['leyra-moe.github.io', 'leyraindex.github.io']) {
      at(host, '/leyra-dev/showcase/712345678');
      for (const interactive of [true, false]) {
        assert.match(personalCard(build, {}, interactive), /<span class="card-footer-brand"><img[^>]*> Leyra\.<span class="card-beta-badge">Beta<\/span><\/span>/);
      }
    }
    for (const [hostname, pathname] of [['leyra.org', '/showcase/712345678'], ['leyra-moe.github.io', '/other-site']]) {
      at(hostname, pathname);
      assert.doesNotMatch(personalCard(build, {}), /card-beta-badge/);
    }
  } finally {
    if (prior) Object.defineProperty(globalThis, 'location', prior);
    else delete globalThis.location;
  }
});

test('main stats keep their full accessible name',()=>{
  const html=personalCard({...build,artifacts:{Goblet:{name:'Goblet',level:20,mainStat:'Physical DMG Bonus 58.3%',substats:[['ATK',19]]}}},{});
  assert.match(html,/Physical DMG<span class="card-label-rest"> Bonus: <\/span>/);
});

test('the leaderboard placement sits on the card only for ranked builds and can be hidden', () => {
  const ranked={...build,leaderboardTop:17.3};
  assert.match(personalCard(ranked,{}),/class="card-rank"[^>]*aria-label="Leaderboard Top 17\.3%"[\s\S]*?<strong>17\.3%<\/strong><\/span>/);
  assert.doesNotMatch(personalCard(ranked,{}),/Example/);
  assert.match(personalCard({...ranked,leaderboardTopExample:true},{}),/title="Example placement"[\s\S]*?<strong>17\.3%<\/strong><\/span>/);
  assert.doesNotMatch(personalCard(ranked,{showRank:false}),/card-rank/);
  for(const rank of [undefined,0,-1,101,NaN,'19']) assert.doesNotMatch(personalCard({...build,leaderboardTop:rank},{}),/card-rank/);
});
