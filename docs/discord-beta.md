# Discord membership and Closed Beta

The Dev Leyra Edge Function checks membership for the authenticated Discord identity in one configured server. It does not change Discord or Leyra roles, request additional OAuth scopes, or enumerate server members. It runs only in Closed Beta; manual testers, Owner/Developer, maintenance, suspension, and existing feature permissions are unchanged. A genuine Discord member gets the existing Beta eligibility flag for the current request, not a stored badge or permanent role. Positive checks are cached per Edge instance for 60 seconds. An unavailable Discord API never grants new access.

## Activate on Dev

1. Install **Leyra System** in the Leyra Discord server (Guild Install, scope `bot`, no Administrator permission).
2. In **Leyra Dev** Supabase → Edge Functions → Secrets, set `LEYRA_DISCORD_GUILD_ID` to **Copy Server ID** in Discord and `LEYRA_DISCORD_BOT_TOKEN` to the bot token from the Developer Portal. Keep the token out of GitHub, website code, and chat. Set `LEYRA_DISCORD_BETA_ENABLED=true` to enable the check.
3. Separately enable Closed Beta on Dev for the acceptance test. Verify a signed-in regular member can enter, a signed-in non-member and guest cannot, and a manual Beta tester can still enter. Recheck a membership removal after the cache interval. Restore the desired Dev Closed Beta setting after the test. Do not copy Dev secrets or Debug settings to Main.

## Edge integration

Add the shared module as `discord-beta.mjs` next to the Edge entry point. In `accountIdentity`, after Supabase's authenticated `/auth/v1/user` response is verified against the session user, set a **non-enumerable** `discordId` to `verifiedDiscordId(user)`, preserving existing non-enumerable registration metadata. After `leyra_availability` and before any response or feature gate, use `await discordBetaGate(state, identity?.discordId)`. Instantiate the gate once per isolate from the three environment variables above. On Main, separately verify every backend route and any Cloudflare access checks; never overwrite Main's gate with the Dev implementation.
