// Guides workflow for the Leyra Dev demo: draft → in review → published.
// Every mutation checks the acting role and ownership here, in the data layer,
// so a hidden button is never the only guard. A live backend must enforce the
// same rules on the server (see docs/guides-server.md).

export const roles = Object.freeze(['reader', 'creator', 'reviewer', 'owner']);
export const roleLabels = Object.freeze({
  reader: 'Reader', creator: 'Guide Creator', reviewer: 'Reviewer', owner: 'Owner',
});
const storageKey = 'leyra-dev.guides.v1';
const statuses = new Set(['draft', 'in_review', 'changes_requested']);

export class GuidePermissionError extends Error {
  constructor(message) { super(message); this.name = 'GuidePermissionError'; }
}
const deny = message => { throw new GuidePermissionError(message); };
const clone = value => JSON.parse(JSON.stringify(value));
const text = (value, max = 4000) => String(value ?? '').trim().slice(0, max);
const isRole = role => roles.includes(role);

const ownOpenDraft = (actor, draft) => Boolean(actor?.id) && ['creator', 'owner'].includes(actor.role) &&
  draft?.authorId === actor.id && ['draft', 'changes_requested'].includes(draft.status);

export const can = {
  readPublished: () => true,
  create: actor => Boolean(actor?.id) && ['creator', 'owner'].includes(actor.role),
  review: actor => Boolean(actor?.id) && ['reviewer', 'owner'].includes(actor.role),
  edit: (actor, draft) => ownOpenDraft(actor, draft) ||
    Boolean(actor?.id && actor.role === 'owner' && statuses.has(draft?.status)),
  submit: ownOpenDraft,
  discard: ownOpenDraft,
  view: (actor, draft) => Boolean(actor?.id) && Boolean(draft) && (draft.authorId === actor.id ||
    actor.role === 'owner' || (actor.role === 'reviewer' && draft.status === 'in_review')),
  // Reviewers never approve their own work; only the Owner may.
  decide: (actor, draft) => can.review(actor) && draft?.status === 'in_review' &&
    (draft.authorId !== actor.id || actor.role === 'owner'),
};

export function slugify(name) {
  return text(name, 80).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const safeUrl = value => {
  try {
    const url = new URL(String(value));
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
};

// Problems that block submission. Reviewers still check the facts themselves.
export function guideProblems(content) {
  const problems = [];
  if (!text(content?.character)) problems.push('Choose a character.');
  if (!text(content?.tagline)) problems.push('Add a one-line summary.');
  const playstyles = Array.isArray(content?.playstyles) ? content.playstyles : [];
  if (!playstyles.length || playstyles.some(style => !text(style?.name))) problems.push('Every playstyle needs a name.');
  if (!playstyles.some(style => style?.teams?.length)) problems.push('Add at least one team.');
  if (playstyles.some(style => (style?.teams ?? []).some(team => new Set((team?.members ?? []).map(name => text(name, 80)).filter(Boolean)).size !== 4)))
    problems.push('Every team needs 4 different characters.');
  if (!content?.weapons?.length) problems.push('Add at least one weapon.');
  return problems;
}

function emptyState() { return { published: {}, history: {}, drafts: [], seq: 0 }; }

export function createGuideStore({ storage, seed = [], now = () => new Date().toISOString() } = {}) {
  let state = emptyState();
  try {
    const saved = JSON.parse(storage?.getItem(storageKey) ?? 'null');
    if (saved && typeof saved === 'object' && Array.isArray(saved.drafts)) state = { ...emptyState(), ...saved };
  } catch { /* A broken demo record starts fresh. */ }
  const seeded = new Map(seed.map(guide => [guide.slug, guide]));
  const persist = () => { try { storage?.setItem(storageKey, JSON.stringify(state)); } catch {} };
  const findDraft = id => state.drafts.find(draft => draft.id === id);

  const published = slug => clone(state.published[slug] ?? seeded.get(slug) ?? null);
  const allPublished = () => {
    const slugs = new Set([...seeded.keys(), ...Object.keys(state.published)]);
    return [...slugs].map(published).filter(Boolean);
  };

  return {
    published,
    allPublished,
    previousVersions: slug => clone(state.history[slug] ?? []),
    draft(actor, id) {
      const draft = findDraft(id);
      if (!draft) return null;
      if (!can.view(actor, draft)) deny('You cannot open this draft.');
      return clone(draft);
    },
    // Drafts the actor may see: their own, plus the review queue for reviewers.
    drafts(actor) {
      if (!actor?.id) return [];
      return clone(state.drafts.filter(draft => can.view(actor, draft)));
    },
    reviewQueue(actor) {
      if (!can.review(actor)) return [];
      return clone(state.drafts.filter(draft => draft.status === 'in_review'));
    },
    createDraft(actor, { character, slug, importedContent } = {}) {
      if (!can.create(actor)) deny('Only Guide Creators can create guides.');
      const key = slugify(slug ?? character);
      if (!key) deny('Choose a character.');
      const open = state.drafts.find(draft => draft.slug === key && draft.authorId === actor.id);
      if (open && importedContent) deny('You already have a draft for this character. The existing draft was not changed.');
      if (open) return clone(open);
      if (importedContent && importedContent.character !== character) deny('Choose a draft for the selected character.');
      const base = published(key);
      const content = importedContent ? clone(importedContent) : base ? clone(base) : {
        character: text(character, 80), tagline: '', patch: '', weapons: [], constellations: [], sources: [],
        playstyles: [{ id: 'main', name: 'Main', summary: '', teams: [], artifacts: { sets: [], main: {}, subs: { list: [] } },
          talents: { order: { list: [] }, targets: [] }, er: [], rotation: [], why: [] }],
      };
      for (const field of ['id', 'slug', 'author', 'updatedAt', 'revision', 'title']) delete content[field];
      const draft = {
        id: 'draft-' + (++state.seq), slug: key, authorId: actor.id, authorName: text(actor.name, 80),
        status: 'draft', baseRevision: base?.revision ?? 0, content, feedback: '', createdAt: now(), updatedAt: now(),
        ...(actor.role === 'owner' && base?.author ? { originalAuthor: base.author } : {}),
      };
      state.drafts.push(draft);
      persist();
      return clone(draft);
    },
    updateDraft(actor, id, content) {
      const draft = findDraft(id);
      if (!can.edit(actor, draft)) deny('Only the author or Owner can edit this draft.');
      draft.content = clone(content);
      draft.content.character = text(draft.content.character, 80) || draft.content.character;
      draft.updatedAt = now();
      persist();
      return clone(draft);
    },
    submit(actor, id) {
      const draft = findDraft(id);
      if (!can.submit(actor, draft)) deny('You can only submit your own open drafts.');
      const problems = guideProblems(draft.content);
      if (problems.length) deny(problems.join(' '));
      draft.status = 'in_review';
      draft.submittedAt = draft.updatedAt = now();
      persist();
      return clone(draft);
    },
    requestChanges(actor, id, feedback) {
      const draft = findDraft(id);
      if (!can.decide(actor, draft)) deny('Only an authorized reviewer can return this draft.');
      const note = text(feedback, 2000);
      if (!note) deny('Write feedback for the creator.');
      draft.status = 'changes_requested';
      draft.feedback = note;
      draft.reviewerName = text(actor.name, 80);
      draft.updatedAt = now();
      persist();
      return clone(draft);
    },
    publish(actor, id) {
      const draft = findDraft(id);
      if (!can.decide(actor, draft)) deny('Only the Owner or an authorized reviewer can publish.');
      const problems = guideProblems(draft.content);
      if (problems.length) deny(problems.join(' '));
      const current = published(draft.slug);
      if (current) (state.history[draft.slug] ??= []).unshift({ revision: current.revision, updatedAt: current.updatedAt });
      state.published[draft.slug] = {
        ...clone(draft.content), id: 'guide-' + draft.slug, slug: draft.slug,
        title: `${text(draft.content.character, 80)} Guide`, author: draft.originalAuthor || draft.authorName,
        reviewedBy: text(actor.name, 80), updatedAt: now().slice(0, 10), revision: (current?.revision ?? 0) + 1,
      };
      state.drafts = state.drafts.filter(item => item.id !== id);
      persist();
      return published(draft.slug);
    },
    discard(actor, id) {
      const draft = findDraft(id);
      if (!can.discard(actor, draft)) deny('You can only discard your own open drafts.');
      state.drafts = state.drafts.filter(item => item.id !== id);
      persist();
    },
    reset() { state = emptyState(); persist(); },
  };
}

export { isRole, statuses as draftStatuses, safeUrl };
