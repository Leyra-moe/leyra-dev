# Leyra Dev

Staging front end for Leyra. Production is [leyra.org](https://leyra.org/). GitHub Pages uses a separate Leyra Dev project for account sessions and application data. No production user records are copied. The public game catalogue may still be read from its original public endpoint until Dev has its own catalogue snapshot.

Discord sign-in requires the Discord provider to be configured in the Dev project. The site and return URL are https://leyra-org.github.io/leyra-dev/. The Console requires a signed-in Dev Owner or Developer, just like production. Permissions are enforced by the Dev backend. Fictional player profiles can be viewed separately in Showcase.

## Leaderboard scoring v2

`js/scoring-v2.mjs` scores artifacts against a realistic top build (score 100). Profiles per character and mode live in `js/ranking-profiles-v2.mjs` (starting values) and are edited in Console › Content › Leaderboards. On this preview, saves stay as browser drafts and can be exported as JSON. Server setup: `docs/rankings-server.md`.

## Tests

Run all unit tests with `node --test tests/*.test.mjs` (passing the `tests/` folder alone does not work). GitHub Actions runs a syntax check and the same tests on every push and pull request.

When moving approved layout changes back to the production repository, apply the frontend design diff only. Do not copy the Pages base path, noindex rules, external asset substitutions, or preview-only auth and API rules back to production.

## Upgrade Calculator

**Progress → Upgrade Calculator** (/progress/calculator on GitHub Pages) covers character levels 1–90 and ascension stages 0–6. It stores one plan per character and a shared stock list in the current browser. My Collection supplies the starting level for a new plan when available. Choose the stage explicitly at an ascension cap. EXP is measured from the beginning of the starting level. The Mora total includes ascension and EXP conversion before EXP-item overflow.

The static planner catalogue projects character IDs and ascension costs from Genshin-DB 5.2.15 (game version 7.2), the same public source as Leyra’s game catalogue. Traveler variant IDs come from Enka. The level-to-level EXP curve is sourced from the numeric AvatarLevel data. Updating the static catalogue requires a source refresh. The planner loads this data from the test site itself.

### Verify locally

- Run `node --test tests/material-planner.test.mjs`.
- From the parent of a checkout named `leyra-dev`, run `python3 -m http.server 3000` and open [Upgrade Calculator locally](http://localhost:3000/leyra-dev/#tools/calculator). Choose Amber and plan 1 → 90. Expect 8,362,650 EXP, 2,092,530 Mora before item overflow, and 168 Small Lamp Grass. Enter 120 Small Lamp Grass and expect 48 missing.
- Set Amber to level 40 and target level 40, stage 2. At current stage 1 expect the 40,000 Mora ascension and zero EXP. At current stage 2 expect zero costs. Both stage fields should ask for a choice at level 40.
- Save level 40 for Amber in My Collection before making a new Amber plan. Verify that Tools suggests level 40, lets you edit it, and asks for the stage. Reload Tools and check that the plan and stock return.
- To check incomplete data, temporarily remove Amber’s stage 2 from the local planner catalogue, then plan an ascension that crosses it. EXP should still be exact and missing costs should appear as unknown or as known minimums. Check the mobile menu and narrow layout. On desktop, Tools should use the Tier List content width.

### Regenerate the catalogue

Run `node scripts/prepare-material-planner.mjs <directory-with-genshin-db-installed> <avatars.json> <AvatarLevelExcelConfigData.json> assets/data/material-planner.json`. The current snapshot uses [Genshin-DB 5.2.15](https://www.npmjs.com/package/genshin-db/v/5.2.15), [Enka avatar metadata](https://github.com/EnkaNetwork/API-docs/blob/a688237beea2c3ebb7ffbe1462016709d32dee96/store/gi/avatars.json), and [AvatarLevel EXP](https://github.com/DimbreathBot/AnimeGameData/blob/433284d22ef1a704e9d49ae22fb96cf7a245828e/ExcelBinOutput/AvatarLevelExcelConfigData.json).

Planner talent costs use the same pinned Genshin-DB package as the ascension catalogue. Regenerate the separate asset with:
`node scripts/prepare-planner-talents.mjs <package-directory> assets/data/material-planner.json assets/data/material-planner-talents.json`.
Generic Traveler entries do not guess an element; select an elemental variant to calculate its talent costs.

## Guides

**Guides** (/guides on GitHub Pages) shows the current 5★ banner characters from the Events calendar, New This Patch, and All Guides with search and Element and Role filters. Published guides live in `js/guide-data.mjs`. Every recommendation cites a source and the game version it was checked against.

Creating, reviewing and publishing are simulated on Dev only. Switch roles with the Dev demo bar on the Guides page, and the work stays in this browser's localStorage. The rules are checked in `js/guide-store.mjs`, not only in the interface. Server-side permissions for a live launch are described in `docs/guides-server.md`; nothing there is deployed.

To preview a banner change on Dev, open `/guides?bannerTime=2026-12-16T12:00:00Z`.

## Wish Counter

Open **Progress → Wish Counter** (/progress/wish) on the GitHub preview. The dashboard starts at zero until you import real wishes. Import a Leyra Wish Counter v1 backup, a Paimon.moe Settings JSON export, a CSV with original Wish IDs, or [UIGF v4.0–4.2](https://uigf.org/en/standards/uigf.html) JSON containing Genshin (`hk4e`) records. Review how many wishes will be added for each UID before applying the import. Reimports retain older wishes. Formats that supply an original decimal Wish ID deduplicate by UID plus that ID. Export a Leyra JSON backup to move all accounts to another browser. The browser stores history in IndexedDB; opening a previous preview migrates its old localStorage data only after the new copy is committed. Leyra does not upload wish data or require sign-in. Storage is per browser and site; export a backup before clearing site data or changing domains.

### Importing from Paimon.moe

On Paimon.moe, go to Settings → Export & Import Data → Download Data and choose the downloaded JSON in Leyra. Only wish counters and their account UIDs are read. If a Paimon.moe account has no UID stored, enter its Genshin UID before the import preview. No account is inferred from a name or selected automatically.

Paimon.moe's flat Settings backup saves item identifiers rather than original HoYo wish IDs. Leyra creates separate local identities from the banner pool, timestamp, item and its occurrence within that group. That keeps identical pulls in the same 10-pull batch while preventing a repeated import of the same Paimon.moe history from adding duplicates. An original-ID history from another format that overlaps the same UID and banner's date range is rejected instead of guessed or double-counted. Imported Paimon fields and ordering were verified against the public [Settings exporter](https://github.com/MadeBaruna/paimon-moe/blob/main/src/stores/saveManager.js) and [Wish Counter import format](https://github.com/MadeBaruna/paimon-moe/blob/main/src/routes/wish/import.svelte). English item names and rarities come from the pinned Genshin-DB 5.2.15 dataset (MIT); generate the lookup with `node scripts/prepare-wish-items.mjs <directory-with-genshin-db-installed>`. Unrecognized item rarities are not guessed.

Character Event banners 301 and 400 share one counter. Weapon Event, Standard, Chronicled and Beginner each have their own. Pity counts the wishes after the banner’s last recorded 5★ through the newest imported wish. It displays **Unknown** if that interval is missing a confirmed continuous range or a known rarity. UIGF files do not establish completeness on their own. In the import preview, only confirm continuity for a banner when you can establish that the file has every wish between its first and last record for that banner. A Leyra export preserves the previously confirmed ranges.

### Windows wish-history link

Open for validation. A successful export from a user-supplied link has yet to be verified on Windows with the current game client. The preview accepts JSON files and does not ask users to paste a wish-history URL. No link helper is distributed.

### Test locally

Run `node --test tests/wish-counter.test.mjs`. Serve the parent folder of a checkout named `leyra-dev` with `python3 -m http.server 3000` and open [Wish Counter locally](http://localhost:3000/leyra-dev/#tools/wish). Try [the synthetic JSON fixture](docs/wish-counter/sample-wishes.json), reopen it to check the duplicate counts, switch between the two UIDs, and export a backup. Also try [the synthetic Paimon.moe-format fixture](docs/wish-counter/sample-paimon-export.json): enter a distinct UID for its second account and confirm that reimporting adds zero new wishes. Check that the dashboard fits a phone viewport and remains visible after reload.
