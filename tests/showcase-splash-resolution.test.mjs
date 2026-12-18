import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { isBuildCardAsset, isBuildCardSplash, portraitSources, personalCard } from '../js/personal-card.mjs';

const ui = name => 'https://enka.network/ui/'+name+'.png';
test('standard Showcase builds prefer the local full-size art, with gacha then portrait fallback',async()=>{
 const b={name:'Zibai',characterId:'c-10000126',portrait:ui('UI_AvatarIcon_Zibai'),artwork:ui('UI_AvatarIcon_Side_Zibai')};
 const [src,gacha,portrait]=portraitSources(b);
 assert.ok(src.endsWith('/assets/character-art/10000126.webp'));
 await access(new URL(src));
 assert.equal(gacha,ui('UI_Gacha_AvatarImg_Zibai'));
 assert.equal(portrait,b.portrait);
 assert.equal(isBuildCardSplash(src),true);
 assert.equal(isBuildCardSplash(gacha),true);
 assert.equal(isBuildCardSplash(portrait),false);
 assert.match(personalCard(b,{}),/class="card-splash"[^>]+src="[^"]+10000126\.webp"/);
});
test('costume and Traveler art keep the correct identity',()=>{
 const costume={characterId:'c-10000002',portrait:ui('UI_AvatarIcon_AyakaCostumeFruhling'),artwork:ui('UI_AvatarIcon_Side_Ayaka')};
 assert.equal(portraitSources(costume)[0],ui('UI_Gacha_AvatarImg_AyakaCostumeFruhling'));
 assert.equal(portraitSources(costume).some(src=>src.includes('/assets/character-art/')),false);
 for(const [id,name] of [['05','PlayerBoy'],['07','PlayerGirl']]) {
  const sources=portraitSources({characterId:'c-100000'+id+'-507',portrait:ui('UI_AvatarIcon_'+name)});
  assert.equal(sources[0],ui('UI_Gacha_AvatarImg_'+name));
 }
});
test('fallback portrait style starts only when no splash exists; arbitrary image URLs stay excluded',()=>{
 const card=personalCard({name:'Unknown',portrait:ui('UI_Fallback')},{});
 assert.match(card,/class="card-splash card-portrait-fallback"/);
 for(const src of ['https://other.invalid/assets/character-art/10000126.webp','https://enka.network/ui/../foo.png','data:image/png;base64,abc']) assert.equal(isBuildCardAsset(src),false);
});
