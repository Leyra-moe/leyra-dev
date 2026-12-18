import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildEditorContext, listView, statsView, studioCatalogueChoices, talentView } from '../js/guide-editor-fields.mjs';

test('Studio suggests only the chosen character’s weapon type without erasing old recommendations', () => {
  const weapons = [{name:'Silverdawn',weapon:'Bow'}, {name:'Earth Shaker',type:'WEAPON_CLAYMORE'}, {name:'Legacy entry'}];
  const ctx = { ...buildEditorContext({weapons,artifacts:[{name:'Obsidian Codex'}]}), weaponType:'Claymore' };
  assert.deepEqual(studioCatalogueChoices(ctx,'weapons').map(row=>row.name),['Earth Shaker']);
  assert.deepEqual(studioCatalogueChoices(ctx,'artifacts').map(row=>row.name),['Obsidian Codex']);
  assert.equal(ctx.catalog.weapons.length,3);
  assert.match(listView('weapons',[{name:'Silverdawn'}],ctx),/data-val="name" value="Silverdawn"/);
});

test('artifact stats and talent targets render in separate Studio sections', () => {
  const ctx = buildEditorContext({});
  const talents = {order:{list:['Elemental Burst']},targets:[{talent:'Elemental Burst',level:10}]};
  assert.match(statsView({main:{sands:'ATK% = Elemental Mastery'}},talents,ctx,false),/data-edit-list="sands"/);
  assert.doesNotMatch(statsView({},talents,ctx,false),/data-priority-fields/);
  assert.match(talentView(talents,ctx),/data-edit-list="targets"/);
  const css = readFileSync(new URL('../assets/guides.css',import.meta.url),'utf8');
  assert.match(css,/\.studio-editor-next \[data-studio-view\]\[hidden\]/);
});

test('recommendation cards offer both order controls and keep draft values', () => {
  const html = listView('sets',[{name:'Obsidian Codex',pieces:4,rank:'Best',note:'On-field'}],buildEditorContext({}));
  assert.match(html,/data-row-up[^>]+aria-label="Move up"/);
  assert.match(html,/data-row-down[^>]+aria-label="Move down"/);
  assert.match(html,/data-val="note">On-field/);
});

test('Studio prefers local icon copies, and legacy artifacts get a local placeholder', async () => {
  const { editorIconSources } = await import('../js/guide-editor-fields.mjs');
  const normal = editorIconSources({icon:'UI_RelicIcon_15049_1'});
  assert.match(normal[0],/assets\/game\/UI_RelicIcon_15049_1\.webp$/);
  for(const icon of ['UI_RelicIcon_15004_1','UI_RelicIcon_15012_3']) {
    assert.equal(editorIconSources({icon}).length,1);
    assert.match(editorIconSources({icon})[0],/assets\/guide-icons\/artifact-sands\.png$/);
  }
  assert.ok(normal.some(url=>url.includes('enka.network')));
});
