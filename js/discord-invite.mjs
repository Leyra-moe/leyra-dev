const officialInvite = /^https:\/\/(?:discord\.gg\/|discord\.com\/invite\/)([a-z0-9_-]{1,64})\/?$/i;

export function normalizeDiscordInvite(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return '';
  const match = officialInvite.exec(text);
  return match ? 'https://discord.gg/' + match[1] : null;
}

// Only this owner-input boundary accepts a short invite. Public reads and the
// server still require the same validated, canonical HTTPS URL.
export function normalizeDiscordInviteInput(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return normalizeDiscordInvite(/^(?:discord\.gg\/|discord\.com\/invite\/)/i.test(text) ? 'https://' + text : text);
}

let invite = '';
let revision = 0;
let loading;

export function paintDiscordInvites(root = document) {
  for (const link of root.querySelectorAll('[data-discord-invite]')) {
    if (invite) link.setAttribute('href', invite);
    else link.removeAttribute('href');
    link.hidden = !invite;
  }
}

function setInvite(value, root) {
  invite = normalizeDiscordInvite(value) ?? '';
  paintDiscordInvites(root);
}

export function refreshDiscordInvite(api, root = document) {
  if (loading) return loading;
  const version = revision;
  // An empty string tells the existing API client not to attach a session to this public read.
  loading = Promise.resolve().then(() => api('discord-invite', {}, ''))
    .then(value => { if (version === revision) setInvite(value?.url, root); })
    .catch(() => {})
    .finally(() => { loading = undefined; });
  return loading;
}

export function discordInviteSettings() {
  return `<article class="panel details admin-card">
    <h2>Discord community link</h2>
    <form class="account-form admin-discord-invite-form" data-discord-invite-form>
      <p>The link appears in the header and footer. Leave it blank to hide it.</p>
      <label class="select-label">Discord invite URL
        <input type="text" inputmode="url" name="invite" maxlength="128" autocapitalize="off" spellcheck="false" placeholder="discord.gg/…" disabled>
      </label>
      <div class="actions"><button class="button primary" type="submit" disabled>Save Discord link</button></div>
      <p role="status" data-discord-invite-status>Loading Discord link…</p>
    </form>
  </article>`;
}

export function connectDiscordInviteSettings(container, api, active) {
  const form = container.querySelector('[data-discord-invite-form]');
  if (!form) return;
  const input = form.elements.invite;
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[data-discord-invite-status]');
  const alive = () => active() && form.isConnected;
  const enable = on => { input.disabled = submit.disabled = !on; };
  void api('admin', { section:'discord', operation:'read' }).then(value => {
    if (!alive()) return;
    input.value = normalizeDiscordInvite(value?.url) ?? '';
    status.textContent = '';
    enable(true);
  }).catch(error => {
    if (alive()) status.textContent = error?.message || 'Could not load the Discord link.';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!alive() || submit.disabled) return;
    const url = normalizeDiscordInviteInput(input.value);
    if (url === null) {
      status.textContent = 'Enter a Discord invite URL from discord.gg or discord.com/invite.';
      input.focus();
      return;
    }
    enable(false);
    status.textContent = 'Saving…';
    try {
      const value = await api('admin', { section:'discord', operation:'save', url });
      revision++;
      setInvite(value?.url, form.ownerDocument);
      if (!alive()) return;
      input.value = invite;
      status.textContent = invite ? 'Discord link saved.' : 'Discord link hidden.';
    } catch (error) {
      if (alive()) status.textContent = error?.message || 'Could not save the Discord link.';
    } finally {
      if (alive()) enable(true);
    }
  });
}
