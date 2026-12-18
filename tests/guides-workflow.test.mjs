import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuideStore, GuidePermissionError, guideProblems, safeUrl, can } from '../js/guide-store.mjs';
import { publishedGuides } from '../js/guide-data.mjs';

const memory = () => { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }; };
const reader = { id: null, role: 'reader', name: 'Guest' };
const creator = { id: 'demo-creator', role: 'creator', name: 'Demo Creator' };
const reviewer = { id: 'demo-reviewer', role: 'reviewer', name: 'Demo Reviewer' };
const owner = { id: 'demo-owner', role: 'owner', name: 'Akame' };
const validContent = character => ({
  character, tagline: 'Test summary.', patch: '7.2',
  weapons: [{ name: 'Test Blade', rank: 'Best', note: '', src: 's1' }],
  sources: [{ id: 's1', label: 'Example', url: 'https://example.com/guide', version: '7.2' }],
  constellations: [],
  playstyles: [{ id: 'main', name: 'Main', summary: '', teams: [{ name: 'Core', members: [character, 'Bennett', 'Xingqiu', 'Kazuha'] }],
    artifacts: { sets: [], main: {}, subs: { list: [] } }, talents: { order: { list: [] }, targets: [] }, er: [], rotation: [], why: [] }],
});

test('published guides are readable without an account', () => {
  const store = createGuideStore({ storage: memory(), seed: publishedGuides });
  assert.equal(store.published('zibai').character, 'Zibai');
  assert.equal(store.published('linnea'), null);
  assert.ok(can.readPublished(reader));
});

test('only Guide Creators and the Owner can create drafts', () => {
  const store = createGuideStore({ storage: memory(), seed: publishedGuides });
  assert.throws(() => store.createDraft(reader, { character: 'Linnea' }), GuidePermissionError);
  assert.throws(() => store.createDraft(reviewer, { character: 'Linnea' }), GuidePermissionError);
  assert.equal(store.createDraft(creator, { character: 'Linnea' }).status, 'draft');
});

test('draft → review → changes requested → resubmit → published', () => {
  const store = createGuideStore({ storage: memory(), seed: publishedGuides });
  const draft = store.createDraft(creator, { character: 'Linnea' });
  assert.throws(() => store.submit(creator, draft.id), /one-line summary/);
  store.updateDraft(creator, draft.id, validContent('Linnea'));
  assert.equal(store.submit(creator, draft.id).status, 'in_review');
  assert.throws(() => store.updateDraft(creator, draft.id, validContent('Linnea')), GuidePermissionError);
  assert.throws(() => store.publish(creator, draft.id), GuidePermissionError);
  assert.throws(() => store.requestChanges(reviewer, draft.id, ' '), /feedback/);
  const returned = store.requestChanges(reviewer, draft.id, 'Please add the rotation source.');
  assert.equal(returned.status, 'changes_requested');
  assert.equal(store.draft(creator, draft.id).feedback, 'Please add the rotation source.');
  assert.equal(store.published('linnea'), null);
  store.submit(creator, draft.id);
  const guide = store.publish(reviewer, draft.id);
  assert.equal(guide.slug, 'linnea');
  assert.equal(guide.revision, 1);
  assert.equal(store.published('linnea').reviewedBy, 'Demo Reviewer');
  assert.equal(store.drafts(creator).length, 0);
});

test('a revision keeps the published version live until it is approved', () => {
  const store = createGuideStore({ storage: memory(), seed: publishedGuides });
  const draft = store.createDraft(creator, { character: 'Zibai' });
  assert.equal(draft.baseRevision, 1);
  const content = { ...draft.content, tagline: 'Revised summary.' };
  store.updateDraft(creator, draft.id, content);
  store.submit(creator, draft.id);
  assert.notEqual(store.published('zibai').tagline, 'Revised summary.');
  store.publish(owner, draft.id);
  assert.equal(store.published('zibai').tagline, 'Revised summary.');
  assert.equal(store.published('zibai').revision, 2);
  assert.deepEqual(store.previousVersions('zibai').map(item => item.revision), [1]);
});

test('reviewers cannot see or decide on private drafts or approve their own work', () => {
  const store = createGuideStore({ storage: memory(), seed: publishedGuides });
  const draft = store.createDraft(creator, { character: 'Linnea' });
  assert.throws(() => store.draft(reviewer, draft.id), GuidePermissionError);
  assert.equal(store.reviewQueue(reviewer).length, 0);
  assert.equal(can.decide(reviewer, { status: 'in_review', authorId: reviewer.id }), false);
  assert.equal(can.decide(owner, { status: 'in_review', authorId: owner.id }), true);
});

test('guides can be submitted without sources; unsafe legacy links remain non-clickable', () => {
  const store = createGuideStore();
  const draft = store.createDraft(owner, { character: 'Linnea' });
  const content = validContent('Linnea');
  delete content.sources;
  assert.deepEqual(guideProblems(content), []);
  store.updateDraft(owner, draft.id, content);
  assert.equal(store.submit(owner, draft.id).status, 'in_review');
  assert.equal(safeUrl('javascript:alert(1)'), '');
});

test('the shipped Zibai guide cites a versioned source for every recommendation', () => {
  const guide = publishedGuides.find(item => item.slug === 'zibai');
  const ids = new Set(guide.sources.map(source => source.id));
  assert.ok(guide.sources.every(source => source.version && source.url.startsWith('https://')));
  const cited = [];
  const walk = value => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      if ('src' in value) cited.push(value.src);
      Object.values(value).forEach(walk);
    }
  };
  walk({ weapons: guide.weapons, constellations: guide.constellations, playstyles: guide.playstyles });
  assert.ok(cited.length > 30);
  assert.ok(cited.every(id => ids.has(id)));
  for (const style of guide.playstyles) {
    assert.ok(style.teams.every(team => team.src), style.id);
    assert.ok(style.er.every(row => row.src), style.id);
  }
});

test('Guides banners follow the Events calendar and switch at the phase change', async () => {
  const { guideBanners } = await import('../js/guide-banners.mjs');
  const { parseCalendarFeed } = await import('../js/event-calendar-feed.mjs');
  const during = guideBanners([], 'europe', Date.parse('2026-12-14T12:00:00Z'));
  assert.equal(during.state, 'live');
  assert.deepEqual(during.leads.map(lead => lead.name), ['Zibai', 'Linnea']);
  const after = Date.parse('2026-12-16T12:00:00Z');
  assert.equal(guideBanners([], 'europe', after).state, 'none');
  const icon = 'https://act-webstatic.hoyoverse.com/hk4e/e20200928calculate/item_icon/test/a.png';
  const start = Date.parse('2026-12-15T07:00:00Z') / 1000, end = Date.parse('2027-01-06T07:00:00Z') / 1000;
  const feed = parseCalendarFeed({ events: [], banners: [
    { id: 990001, name: 'Character Event Wish "Test I"', version: '7.3', start_time: start, end_time: end,
      characters: [{ id: '10000136', name: 'Mitya', rarity: 5, icon }, { id: '10000148', name: 'Alyosha', rarity: 4, icon }] },
    { id: 990002, name: 'Character Event Wish "Test II"', version: '7.3', start_time: start, end_time: end,
      characters: [{ id: '10000143', name: 'Vesna', rarity: 5, icon }] },
  ] });
  const next = guideBanners(feed, 'asia', after);
  assert.equal(next.state, 'live');
  assert.deepEqual(next.leads.map(lead => lead.name), ['Mitya', 'Vesna']);
  assert.equal(guideBanners(feed, 'asia', Date.parse('2026-12-14T12:00:00Z')).leads[0].name, 'Zibai');
});

test('every team needs four different characters', () => {
  const content = validContent('Linnea');
  assert.deepEqual(guideProblems(content), []);
  content.playstyles[0].teams[0].members = ['Linnea', 'Bennett', 'Xingqiu'];
  assert.match(guideProblems(content).join(' '), /4 different characters/);
  content.playstyles[0].teams[0].members = ['Linnea', 'Bennett', 'Xingqiu', 'Bennett'];
  assert.match(guideProblems(content).join(' '), /4 different characters/);
});

test('the shipped guides use four-member teams', () => {
  for (const guide of publishedGuides) for (const style of guide.playstyles)
    for (const team of style.teams) assert.equal(new Set(team.members).size, 4, `${guide.slug} ${team.name}`);
});


test('only the Owner can edit another author’s draft and keep its place in review', () => {
  const store = createGuideStore({ storage: memory() });
  const teammate = {id:'another-creator',role:'creator',name:'Another creator'};
  const draft = store.createDraft(creator, {character:'Mavuika'});
  const content = validContent('Mavuika');
  for(const actor of [reader, reviewer, teammate, {role:'owner'}]){
    assert.throws(()=>store.updateDraft(actor,draft.id,content),GuidePermissionError);
  }
  assert.equal(store.updateDraft(owner,draft.id,content).authorId,creator.id);
  assert.throws(()=>store.submit(owner,draft.id),GuidePermissionError);
  assert.throws(()=>store.discard(owner,draft.id),GuidePermissionError);
  const submitted = store.submit(creator,draft.id);
  const revised = store.updateDraft(owner,draft.id,{...content,tagline:'Owner review correction.'});
  assert.equal(revised.status,'in_review');
  assert.equal(revised.submittedAt,submitted.submittedAt);
  assert.equal(revised.authorName,creator.name);
  assert.throws(()=>store.updateDraft(reviewer,draft.id,content),GuidePermissionError);
  assert.equal(store.published('mavuika'),null);
  const published = store.publish(owner,draft.id);
  assert.equal(published.author,creator.name);
  assert.equal(published.tagline,'Owner review correction.');
});

test('owner revision keeps the existing publication and its original credit', () => {
  const seed = [{...validContent('Mavuika'),slug:'mavuika',author:'Original Writer',revision:2}];
  const store=createGuideStore({storage:memory(),seed});
  const draft=store.createDraft(owner,{character:'Mavuika'});
  store.updateDraft(owner,draft.id,{...draft.content,tagline:'Revised'});
  store.submit(owner,draft.id);
  assert.equal(store.published('mavuika').revision,2);
  assert.equal(store.published('mavuika').tagline,seed[0].tagline);
  assert.equal(store.publish(owner,draft.id).author,'Original Writer');
});
