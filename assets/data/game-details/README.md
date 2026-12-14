# Bundled Database details

The browser reads same-origin, gzip-compressed snapshots of public game metadata, one
bucket at a time. This does not depend on the player database, Cloud Supabase or the current
Enka showcase response. The base list still includes some Enka metadata entries without a
corresponding game record; their page cannot show unpublished details.

Source: [genshin-db](https://github.com/theBowja/genshin-db) npm 5.2.15 (Genshin 7.2).
Traveler appearance IDs: EnkaNetwork/API-docs commit 9d65ef057a72afdc2f66f93fc793af5faf21e23f.
Manekin/Manekina configurations use the matching base character's published progression with
the selected appearance's identity and element; do not infer element-specific talents.

To regenerate (from repository root, Node 22+):

```sh
work=$(mktemp -d)
npm --prefix "$work" install --ignore-scripts --save-exact genshin-db@5.2.15
curl -fsSLo "$work/avatars.json" 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/9d65ef057a72afdc2f66f93fc793af5faf21e23f/store/gi/avatars.json'
node scripts/prepare-game-data.mjs "$work" - "$work/avatars.json" - assets/data/game-details/5.2.15
node --test tests/game-details.test.mjs
```

When updating the snapshot, update the version in the file path, the loader and the test,
and bump the frontend cache keys. Keep the Enka snapshot and matching game version in sync.
The upstream code license is included next to this file.
