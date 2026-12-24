import test from 'node:test';
import assert from 'node:assert/strict';
import { devEnkaEndpoint, loadEnkaUid, openedEnkaBuild, openedEnkaProfile } from '../js/dev-enka.mjs';
import { handle } from '../supabase/functions/enka-showcase/index.mjs';

const origin = 'https://leyra-moe.github.io', uid = '618285856';
const ask = (body, from = origin) => handle(new Request('https://dev.test/', { method:'POST', headers:{ origin:from }, body:JSON.stringify(body) }));

const metadata = {
  avatars: { 10000002:{ Element:'Ice', WeaponType:'WEAPON_SWORD_ONE_HAND', QualityType:'QUALITY_ORANGE', NameTextMapHash:1, SideIconName:'UI_AvatarIcon_Side_Ayaka', SkillOrder:[], Consts:[] } },
  locs: { en:{ 1:'Kamisato Ayaka', 2:'Mistsplitter Reforged' } }, weapons:{}, relics:{}, pfps:{ 1:{ IconPath:'UI_AvatarIcon_Ayaka_Circle' } }, namecards:{ 5:{ Icon:'UI_NameCardPic_Ayaka_P' } },
};
const enka = { ttl:60, playerInfo:{ nickname:'Tester', level:60, nameCardId:5, profilePicture:{ id:1 }, towerFloorIndex:12, towerLevelIndex:3, towerStarIndex:36, stygianIndex:5, stygianSeconds:164 },
  avatarInfoList:[{ avatarId:10000002, propMap:{ 4001:{ val:'90' } }, talentIdList:[1,2], equipList:[{ itemId:11509, weapon:{ level:90, promoteLevel:6, affixMap:{ 1:0 } }, flat:{ itemType:'ITEM_WEAPON', nameTextHashMap:2, icon:'UI_EquipIcon_Sword_Narukami' } }] }] };

test('the Dev function only answers the Dev site and valid UIDs, and never stores anything', async t => {
  let lookups = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    const file = /gi\/(\w+)\.json$/.exec(url)?.[1];
    if (file) return Response.json(metadata[file]);
    assert.equal(url, `https://enka.network/api/uid/${uid}/`);
    lookups++;
    return Response.json(enka);
  });
  assert.equal((await ask({ uid }, 'https://example.org')).status, 403);
  assert.equal((await ask({ uid:'12' })).status, 400);
  const response = await ask({ uid });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  const player = await response.clone().json();
  assert.equal(player.name, 'Tester');
  assert.equal(player.stats.stygian.difficulty, 5);
  assert.equal(player.namecard, 'https://enka.network/ui/UI_NameCardPic_Ayaka_P.png');
  assert.equal(player.showcase[0].name, 'Kamisato Ayaka');
  await ask({ uid });
  assert.equal(lookups, 1);

  let calls = 0;
  const profile = await loadEnkaUid(uid, async (url, request) => {
    calls++;
    assert.equal(url, devEnkaEndpoint);
    assert.equal(request.credentials, 'omit');
    assert.deepEqual(JSON.parse(request.body), { uid });
    return response;
  });
  assert.equal(profile.devPublicReadOnly, true);
  assert.equal(profile.builds, undefined);
  assert.equal(openedEnkaProfile(profile.id).uid, uid);
  assert.equal(openedEnkaBuild(profile.showcase[0].id).playerId, profile.id);
  await loadEnkaUid(uid, () => assert.fail('a fresh profile is not requested twice'));
  assert.equal(calls, 1);
});

test('lookup errors are explained in plain words', async () => {
  await assert.rejects(loadEnkaUid('700000009', async () => Response.json({ error:'profile_not_found' }, { status:404 })), /could not find a player/);
  await assert.rejects(loadEnkaUid('700000009', async () => { throw new Error('down'); }), /can’t be reached/);
  assert.equal(await loadEnkaUid('12'), null);
});
