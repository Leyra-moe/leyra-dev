# Discord registration notifications

On Dev, only the Owner can set or remove a Discord webhook URL under Console → System.
Choose a private staff channel. Use the normal Discord webhook URL, not a server
invite. The saved URL is never displayed again. Saving does not post a test.

The Dev Edge Function checks new, authenticated Leyra sessions. A first Discord
registration made while the current webhook was configured receives at most
one attempt on its first qualifying site request, within 24 hours. Old accounts
are not backfilled. The notification sends the Discord display name and Discord
ID, not email or Genshin data. It cannot ping anyone. A failed Discord send
must not prevent login. A failed send is not retried automatically.

## Backend wiring

Apply the matching migration and include
`supabase/functions/_shared/registration-webhook.mjs` as
`registration-webhook.mjs` in the Leyra Edge bundle. Preserve the environment's
existing files, CORS allowlist, and JWT validation behavior.

- The authenticated Owner-only `admin / discord` operations `webhook-read`
  and `webhook-save` call the service-only `leyra_admin_registration_webhook`
  RPC with the current verified session. A blank save removes the secret.
- Pass the authenticated provider's account creation time internally (not as
  RPC arguments). On validated session-backed availability or profile
  initialization/read requests, recent accounts call `publishRegistration`
  in `EdgeRuntime.waitUntil` after the availability check. Its internal
  `leyra_claim_registration_webhook` RPC limits claims to new Discord accounts
  and prevents duplicate deliveries.
- Keep production independently configured. Do not copy the Dev webhook.
