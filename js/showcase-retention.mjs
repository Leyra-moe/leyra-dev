import { icon } from './icons.mjs?v=20261224.standard-color';

const modeName = { automatic: 'Automatic (default)', manual: 'Manual' };
export const defaultRetentionLimit = 30;
const buildId = /^b-[a-zA-Z0-9_-]{1,100}$/;
const profileId = /^p-[0-9a-f]{32}$/;

export const supportsShowcaseRetention = row => Boolean(
  profileId.test(row?.id ?? '') && !row.removed && !row.banned && Object.hasOwn(modeName, row.retentionMode ?? '')
);

export function retentionCapacity(row) {
  const count = Array.isArray(row?.retainedBuilds)
    ? new Set(row.retainedBuilds.filter(id => typeof id === 'string' && buildId.test(id))).size
    : null;
  const limit = Number.isSafeInteger(row?.retentionLimit) && row.retentionLimit > 0
    ? row.retentionLimit : defaultRetentionLimit;
  return { count, limit };
}

// A single authenticated state read can serve rapid character selections.
export function createShowcaseRetention({ currentUser, request, now = Date.now }) {
  let snapshot;
  const invalidate = () => { snapshot = undefined; };
  function load(owner) {
    if (snapshot?.owner === owner && snapshot.expires > now()) return snapshot.promise;
    const pending = { owner, expires: now() + 20000 };
    pending.promise = Promise.resolve().then(() => request('state', {}, owner)).catch(error => {
      if (snapshot === pending) invalidate();
      throw error;
    });
    snapshot = pending;
    return pending.promise;
  }
  async function inspect(build) {
    const owner = currentUser();
    if (!owner || !buildId.test(build?.id ?? '') || !profileId.test(build.playerId ?? '')) return null;
    const state = await load(owner);
    if (currentUser() !== owner || !Array.isArray(state?.owned)) return null;
    const row = state.owned.find(entry => entry?.id === build.playerId);
    if (!supportsShowcaseRetention(row) || row.published !== true) return null;
    return { owner, mode: row.retentionMode,
      retained: Array.isArray(row.retainedBuilds) && row.retainedBuilds.includes(build.id),
      ...retentionCapacity(row) };
  }
  async function retain(build, owner) {
    if (!owner || currentUser() !== owner || !buildId.test(build?.id ?? '') || !profileId.test(build.playerId ?? '')) {
      throw new Error('Sign in again to save this Showcase build.');
    }
    const result = await request('retain-build', { id: build.playerId, build: build.id }, owner);
    if (result?.retained !== true) throw new Error('Leyra could not confirm that the build was saved. Try again.');
    invalidate();
  }
  return { inspect, retain, invalidate, currentUser };
}

export function createRetentionSetting(row, onChange, doc = document) {
  if (!supportsShowcaseRetention(row)) return null;
  const section = doc.createElement('div');
  section.className = 'showcase-retention-setting';
  const label = doc.createElement('label');
  label.append('Showcase build retention');
  const select = doc.createElement('select');
  select.dataset.retentionProfile = row.id;
  const details = doc.createElement('small');
  details.id = 'showcase-retention-' + row.id;
  select.setAttribute('aria-describedby', details.id);
  for (const [mode, title] of Object.entries(modeName)) {
    const option = doc.createElement('option');
    option.value = mode;
    option.textContent = title;
    select.append(option);
  }
  const original = row.retentionMode;
  select.value = original;
  select.addEventListener('change', () => {
    const mode = select.value;
    select.value = original; // Show the stored setting until the server confirms.
    if (mode !== original && Object.hasOwn(modeName, mode)) onChange(select, mode);
  });
  label.append(select);
  details.textContent = 'Automatic keeps builds public after they leave your in-game Showcase. In Manual, use Save to Leyra. Each refresh replaces the previous build for that character (Traveler elements are kept separately). Switching modes does not delete already kept builds.';
  section.append(label, details);
  const { count, limit } = retentionCapacity(row);
  if (count !== null) {
    const capacity = doc.createElement('small');
    capacity.textContent = `${count}/${limit} retained. Active Showcase previews do not count unless you save them.` +
      (count >= limit ? ' The retention limit is reached; existing builds are kept.' : '');
    section.append(capacity);
  }
  return section;
}

export async function connectRetentionAction(anchor, status, build, retention, isCurrent) {
  const state = await retention.inspect(build);
  const active = () => isCurrent() && anchor.isConnected && retention.currentUser() === state?.owner;
  if (!state || state.mode !== 'manual' || state.retained || !active()) return null;

  const doc = anchor.ownerDocument;
  const fullNotice = () => `Retention limit reached: ${state.limit} saved builds per UID. Active builds still show.`;
  if (state.count !== null && state.count >= state.limit) {
    const notice = doc.createElement('small');
    notice.className = 'showcase-retain-limit';
    notice.textContent = fullNotice();
    anchor.before(notice);
    return null;
  }
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'button showcase-retain-button';
  button.innerHTML = icon('bookmark', 16) + '<span></span>';
  button.title = 'Save to Leyra: use one retention slot for this character. Refreshing replaces the previous build.';
  button.setAttribute('aria-label', 'Save to Leyra');
  button.querySelector('span').textContent = 'Save to Leyra';
  anchor.before(button);
  button.addEventListener('click', async () => {
    if (!active() || button.disabled) return;
    button.disabled = true;
    if (status) status.textContent = 'Saving build…';
    try {
      await retention.retain(build, state.owner);
      if (!active()) return;
      const hadFocus = doc.activeElement === button;
      button.remove();
      if (status) {
        status.textContent = 'Saved in this Showcase. It will stay in the same character list after leaving Genshin.';
        if (hadFocus) {
          status.tabIndex = -1;
          status.focus({ preventScroll: true });
        }
      }
    } catch (error) {
      if (!active()) return;
      if (error?.code === 'retention_limit') {
        const hadFocus = doc.activeElement === button;
        retention.invalidate();
        button.remove();
        if (status) {
          status.textContent = fullNotice();
          if (hadFocus) {
            status.tabIndex = -1;
            status.focus({ preventScroll: true });
          }
        }
      } else {
        button.disabled = false;
        if (status) status.textContent = error?.message || 'Could not save this build. Try again.';
      }
    }
  });
  return button;
}
