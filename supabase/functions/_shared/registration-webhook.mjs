const discordWebhook = /^https:\/\/discord\.com\/api\/webhooks\/[0-9]{15,22}\/[A-Za-z0-9_-]{20,200}$/;
const discordId = /^[0-9]{15,22}$/;

export const isRecentRegistration = (createdAt, now = Date.now()) => {
  const age = now - Date.parse(createdAt);
  return age >= 0 && age <= 86_400_000;
};

export function registrationPayload(entry) {
  if (typeof entry?.url !== 'string' || !discordWebhook.test(entry.url) ||
      typeof entry.discordId !== 'string' || !discordId.test(entry.discordId)) return null;
  let name = typeof entry.discordName === 'string'
    ? entry.discordName.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim() : '';
  if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(name)) name = '';
  name = Array.from(name).slice(0, 80).join('').replace(/[\\`*_{}\[\]<>|~]/g, '\\$&');
  return {
    allowed_mentions: { parse: [] },
    embeds: [{ title: 'New Leyra registration', fields: [
      { name: 'Discord name', value: name || 'Unavailable' },
      { name: 'Discord ID', value: entry.discordId },
    ] }],
  };
}

export async function publishRegistration(rpc, identity, fetcher = fetch) {
  try {
    const entry = await rpc('claim_registration_webhook', identity);
    const payload = registrationPayload(entry);
    if (!payload) return false;
    const result = await fetcher(entry.url, {
      method: 'POST', redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4500),
    });
    return result.ok;
  } catch {
    // Registration and sign-in always continue if Discord or Vault is unavailable.
    // Never log the webhook URL, Discord identity, or provider response.
    return false;
  }
}
