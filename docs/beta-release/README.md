# Closed Beta release handoff

Changes on Dev only. Do not publish to leyra.org or change its Closed Beta mode without release approval.

- The Account badge reads `betaTester` from the existing server-managed membership. Beta can coexist with Supporter or staff, and membership persists when Closed Beta is switched off. Console → System Settings → Beta Membership controls it on Dev; the older Main Console has its own Beta management. Do not move Beta into the single primary-role column.
- Apply the additive migration and the narrowly scoped Edge changes to each target's own project and source, in that order. The Dev Edge patch is under this directory for reference; never replace Main's Edge bundle with Dev's. Keep all other functions and existing authentication settings. Check the public read returns only the configured invite; writes must require a valid Owner session. Leave an unset link hidden.
- Dev's `?preview=closed-beta` is just a UI preview. On Main, port the exact About/Privacy exception to the actual beta gate and its visibility refresh, and show the configured Discord link on the splash. Keep ticket writes and other gated areas protected. Test both as a guest and a fresh normal Beta account.
- Fresh tester on Main: sign in with Discord first; send numeric Discord ID privately or use existing Leyra username; Owner grants membership; reload. Try Showcase/PNG on iPhone, two-UID local JSON restore/reimport, then a separate Google Drive test when configured. Staff bypass the beta gate and are not valid test accounts.
- Wishes: the client converts Paimon imports to native Leyra data before preview and matches overlapping pulls conservatively across formats. Keep true repeated pulls and separate UIDs. If recorded pity is impossible, flag inconsistent history; don't cap the number silently or delete history.
- Main preflight had the same fourteen older automated failures as the baseline. Review separately, don't mark them fixed by this Dev release. Don't enable a private-build control until direct links, ranking results, and share previews enforce the same visibility.

## Calculator, public UID and decorative badge additions

- Include the refreshed Calculator catalogue, the three bundled material icons, and the standalone Weapon Calculator with its checked-in catalogue. The weapon tool shows XP, ore equivalent, ascension materials and ascension Mora; enhancement Mora is not included.
- On Leyra profiles display only the existing validated public UID, or a dash when none is available; keep hidden linked accounts hidden.
- For decorative badges, apply the separate SQL migration and admin Edge hunk to the target's own sources after the Beta/Discord migration. Add the Owner-only Profile badges form under System Settings and render the account's validated badges alongside existing role chips. No role is granted; manual badges can be assigned or removed by exact username. Anniversary badges use whole calendar years in UTC from the account's server registration date.

## Account deletion is separate from Genshin UID deletion

- These migrations do not delete users or change existing visibility. Future profile initialization always uses a generated public Leyra alias, without publishing Discord identity or linked showcases by default. Admin moderation can still remove a profile from public view.
- Self deletion and support-account deletion preserve public UID profiles and current Showcase builds, including for legacy combined requests. The existing **Request removal** action still queues requests; only the separate Showcase Profiles admin action deletes a UID profile.
- The direct Console account deletion action is for a freshly signed-in Owner, requires the exact account ID, confirmation and an audit reason, and protects Owner accounts. It also refuses to destroy legacy public named builds and does not let a client supply the UID-removal flag.
- The account list now distinguishes a Discord login with no Leyra profile from an existing public profile. On Main's Closed Beta, a newly registered Discord user can be pending until approved by numeric Discord ID and then opening My Profile; old account roles and links are not restored.
- Port the three audited migrations and the Edge handlers to Main's own current source, only with release approval. Do not execute any account deletion as a smoke test on live data.

## Wish import and icon follow-up

- Paimon.moe is an input only. The browser converts identifiable items to native Genshin item IDs and exports only the active UID's Leyra-format JSON. Keep unmatched pulls; never infer an item from an unidentified entry.
- Include the local Mitya/Valeriy portrait handling in Wish and Calculator, along with the catalogue and module cache version changes. Confirm the Weapon Calculator is included on Main before testing its portraits.
