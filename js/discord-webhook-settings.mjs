// The registration webhook is a secret, unrelated to the public Discord invite.
// The server returns only whether the webhook is configured.
const webhookInput = /^https:\/\/discord\.com\/api\/webhooks\/\d{15,22}\/[A-Za-z0-9_-]{20,200}$/i;

export function discordWebhookSettings() {
  return `<article class="panel details admin-card">
    <h2>Discord registration webhook</h2>
    <p>When a new Leyra account is created, send only its Discord name and Discord ID to the channel linked to the webhook. This does not change the public invite link.</p>
    <p data-discord-webhook-state>Checking webhook…</p>
    <form class="account-form admin-discord-invite-form" data-discord-webhook-form autocomplete="off">
      <label class="select-label">New webhook URL
        <input type="password" inputmode="url" maxlength="256" autocapitalize="off" autocomplete="off" spellcheck="false" data-discord-webhook-url required disabled>
      </label>
      <small>The saved URL is never displayed. Enter a new URL to replace it.</small>
      <div class="actions">
        <button class="button primary" type="submit" data-discord-webhook-save disabled>Save webhook</button>
        <button class="button destructive" type="button" data-discord-webhook-remove hidden disabled>Remove webhook</button>
      </div>
      <p role="status" data-discord-webhook-status></p>
    </form>
  </article>`;
}

export function connectDiscordWebhookSettings(container, api, active,
  confirmRemove = () => window.confirm('Remove the registration webhook? New Leyra account notifications will stop.')) {
  const form = container.querySelector('[data-discord-webhook-form]');
  if (!form) return;
  const state = container.querySelector('[data-discord-webhook-state]');
  const input = form.querySelector('[data-discord-webhook-url]');
  const save = form.querySelector('[data-discord-webhook-save]');
  const remove = form.querySelector('[data-discord-webhook-remove]');
  const status = form.querySelector('[data-discord-webhook-status]');
  const alive = () => active() && form.isConnected;
  let configured = false, busy = true;
  function paint(enabled) {
    input.disabled = save.disabled = !enabled;
    remove.disabled = !enabled || !configured;
    remove.hidden = !configured;
    state.textContent = configured ? 'Webhook configured' : 'No webhook configured';
  }
  async function update(url) {
    busy = true;
    input.value = '';
    paint(false);
    status.textContent = url ? 'Saving webhook…' : 'Removing webhook…';
    try {
      const result = await api('admin', { section:'discord', operation:'webhook-save', url });
      if (!alive()) return;
      if (typeof result?.configured !== 'boolean') throw new Error('Invalid response');
      configured = result.configured;
      status.textContent = configured ? 'Webhook saved.' : 'Webhook removed.';
    } catch {
      // Do not surface response text which could repeat a submitted URL.
      if (alive()) status.textContent = url ? 'Could not save the webhook.' : 'Could not remove the webhook.';
    } finally {
      busy = false;
      if (alive()) paint(true);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!alive() || busy) return;
    const url = input.value.trim();
    if (!webhookInput.test(url)) {
      status.textContent = 'Enter a Discord webhook URL starting with https://discord.com/api/webhooks/.';
      input.focus();
      return;
    }
    void update(url);
  });
  remove.addEventListener('click', () => {
    if (!alive() || busy || !configured || !confirmRemove() || !alive()) return;
    void update('');
  });
  void Promise.resolve().then(() => api('admin', { section:'discord', operation:'webhook-read' })).then(result => {
    if (!alive()) return;
    if (typeof result?.configured !== 'boolean') throw new Error('Invalid response');
    configured = result.configured;
    busy = false;
    paint(true);
  }).catch(() => {
    if (alive()) state.textContent = 'Could not check the webhook. Reopen System to try again.';
  });
}
