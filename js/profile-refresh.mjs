import { api } from './api.mjs?v=20261225.build-comparison';

function countdown(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const tail = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${tail}` : `${minutes}:${tail}`;
}

const relativeTime = new Intl.RelativeTimeFormat('en-GB', { numeric: 'always', style: 'short' });
export function profileUpdateAge(stamp, now = Date.now()) {
  const age = Math.max(0, Math.floor((now - stamp) / 60000));
  if (age < 1) return 'Updated just now';
  if (age < 60) return `Updated ${relativeTime.format(-age, 'minute')}`;
  if (age < 1440) return `Updated ${relativeTime.format(-Math.floor(age / 60), 'hour')}`;
  return `Updated ${relativeTime.format(-Math.floor(age / 1440), 'day')}`;
}

function setRefreshStatus(form, state, message) {
  const status = form.querySelector('[data-refresh-status]');
  status.dataset.state = state;
  status.querySelector('[data-refresh-message]').textContent = message;
}

export function createRefreshToast(toast) {
  const message = toast.querySelector('[data-toast-message]');
  let timer;
  function hide() {
    clearTimeout(timer);
    toast.removeAttribute('data-visible');
    message.textContent = '';
  }
  function show() {
    clearTimeout(timer);
    message.textContent = 'Refreshed';
    toast.setAttribute('data-visible', '');
    timer = setTimeout(hide, 3200);
  }
  return { show, hide };
}

export function connectProfileRefresh(form, player, updated) {
  const field = form.querySelector('[data-legacy-uid]');
  const age = form.querySelector('[data-updated-age]');
  const stamp = Date.parse(age?.dateTime);
  const uid = form.elements.uid;
  const button = form.elements.namedItem('refresh-profile');
  const label = button.querySelector('[data-refresh-label]');
  const cooldown = form.querySelector('[data-refresh-cooldown]');
  let needsUid = player.requiresUid === true;
  let retry = Date.parse(player.nextRefreshAt);
  let busy = false;
  let mounted = true;

  function remaining() {
    return Math.max(0, Math.ceil((retry - Date.now()) / 1000)) || 0;
  }

  function render() {
    if (age && Number.isFinite(stamp)) {
      const text = profileUpdateAge(stamp);
      if (age.textContent !== text) age.textContent = text;
    }
    const seconds = remaining();
    field.hidden = !needsUid;
    uid.disabled = !needsUid;
    uid.required = needsUid;
    button.disabled = busy || seconds > 0;
    const time = seconds ? countdown(seconds) : '';
    label.textContent = time ? `Refresh · ${time}` : 'Refresh';
    cooldown.hidden = !time;
    cooldown.textContent = time ? `Refresh available in ${time}` : '';
  }

  if (needsUid) setRefreshStatus(form, 'info', 'Enter the matching Genshin UID to refresh this older profile.');
  render();
  const interval = setInterval(render, 1000);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || remaining()) return;
    busy = true;
    button.setAttribute('aria-busy', 'true');
    const feedback = form.querySelector('[data-refresh-status]');
    delete feedback.dataset.state;
    feedback.querySelector('[data-refresh-message]').textContent = '';
    render();
    try {
      const result = await api('refresh', { id: player.id, ...(needsUid ? { uid: uid.value.trim() } : {}) });
      if (mounted) await updated(result);
    } catch (error) {
      if (!mounted) return;
      if (typeof error.requiresUid === 'boolean') needsUid = error.requiresUid;
      if (!needsUid) uid.value = '';
      if (error.retryAt) retry = Date.parse(error.retryAt);
      setRefreshStatus(form, 'error', error.message);
    } finally {
      busy = false;
      if (mounted) {
        button.removeAttribute('aria-busy');
        render();
      }
    }
  });
  return () => {
    mounted = false;
    clearInterval(interval);
  };
}

