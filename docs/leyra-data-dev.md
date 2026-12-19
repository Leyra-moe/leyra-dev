# Leyra-Genshin-Data on Dev

Version 7.3, English. The normal Dev Database, Collection catalogue and Achievement Tracker use the checked-in same-origin release views. Genshin-DB and the old published API are not a runtime fallback for these catalogue reads. The compact directory index is shared; full detail is fetched by shard. Existing progress stays in its current browser storage with the same achievement IDs. This does not publish or alter anything on Main.

Source: [Leyra-Genshin-Data exporter](https://github.com/Akvme/leyra-genshin-data/tree/ebb91b11177c9967779f794fff281362a4c685cb/tools/catalogue-import), derived from [Dimbreath's public data](https://gitlab.com/Dimbreath/animegamedata2), revision `6e217d1791464f5ed4b1d821aa4ab61018dbb3ce`. Game data belongs to HoYoverse. Only UI-required release views are shipped here, not source dumps, lore, voice paths or media. Existing valid IDs, sort metadata, and historical achievement visibility and version are preserved. 7.3 achievements from the released snapshot are additive.

Validate with `node --test tests/leyra-catalogue-dev.test.mjs`.
