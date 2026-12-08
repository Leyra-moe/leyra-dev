const snowflake = value => typeof value === 'string' && /^[1-9][0-9]{16,19}$/.test(value);
const staff = new Set(['Owner', 'Developer']);

// GoTrue's server-verified identities[].id is the OAuth provider ID, not user_metadata.
export function verifiedDiscordId(user) {
  const ids = [...new Set((Array.isArray(user?.identities) ? user.identities : [])
    .filter(identity => identity.provider === 'discord' && identity.user_id === user.id && snowflake(identity.id))
    .map(identity => identity.id))];
  return ids.length === 1 ? ids[0] : null;
}

export function createDiscordBetaGate({enabled, guildId, token, fetcher = fetch, now = Date.now} = {}) {
  const configured = enabled === 'true' && snowflake(guildId) && typeof token === 'string' && Boolean(token.trim());
  const checks = new Map();
  let cooldown = 0, pending = 0;
  async function check(id) {
    if (!configured || !snowflake(id)) return false;
    const time = now();
    const previous = checks.get(id);
    if (previous && previous.until > time) return previous.result;
    if (pending >= 8 || time < cooldown) return false;
    if (checks.size >= 512) checks.delete(checks.keys().next().value);
    const entry = {until:Infinity, result:null};
    checks.set(id,entry);
    pending++;
    entry.result = (async () => {
      let ttl = 15_000;
      try {
        const response = await fetcher(`https://discord.com/api/v10/guilds/${guildId}/members/${id}`, {
          headers:{Authorization:`Bot ${token}`}, redirect:'error', signal:AbortSignal.timeout(2500),
        });
        if (response.status === 429) {
          const value = Number(response.headers.get('Retry-After'));
          const ms = Number.isFinite(value) && value > 0 ? Math.min(value * 1000, 60_000) : 15_000;
          cooldown = Math.max(cooldown, now() + ms);
          return false;
        }
        if (response.status === 401 || response.status === 403) cooldown = Math.max(cooldown, now() + 30_000);
        if (!response.ok) return false;
        const member = await response.json();
        if (member?.user?.id !== id || member.pending === true || member.user.bot === true) return false;
        ttl = 60_000;
        return true;
      } catch {
        return false;
      } finally {
        pending--;
        entry.until = now() + ttl;
      }
    })();
    return entry.result;
  }
  return async (state, discordId) => {
    if (!state?.betaMode || !state.session || !state.role || state.suspended || state.maintenance ||
        state.betaTester === true || staff.has(state.role)) return state;
    return await check(discordId) ? {...state,betaTester:true} : state;
  };
}
