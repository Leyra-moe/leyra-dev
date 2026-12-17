# Leyra-GenshinDB 7.3 supplement

The site's bundled Genshin-DB snapshot remains the base. This experiment supplies
seven missing or incomplete Archive records: Anastasya (10000149), Danica (10000147),
Silverdawn (15517), Torrents of Spring (12517), Blazing Lionfang (12438),
Epochal Advent (15049) and Empyrean Sojourn (15050).

The [official 7.3 patch notes](https://genshin.hoyoverse.com/en/news/detail/168359)
are the source for kit, weapon-effect and set-bonus summaries. The [official
weapon overview](https://www.hoyolab.com/article/47722989) confirms the event
reward and its December 31 availability. IDs/icons are matched to published
Enka metadata and assets. Unverified progression, exact rank scaling, character
talents, material counts and individual set pieces are not invented.

Standard Archive browsing reads the same-origin catalogue and applies the
supplement by game ID. Advanced stat, ATK and old set-bonus lookups still use
the existing API. All seven direct detail routes use the bundled supplement
without the previous data shard or catalogue API. This does not alter player
data, leaderboard scoring, Guide Studio, or Debian.

**Compare (read-only):** install a specific genshin-db version outside the
checkout, then run `node scripts/compare-catalogue-pilot.mjs /path/to/node_modules/genshin-db`.
Missing IDs and structured differences are printed; equipment effect wording
is shown side-by-side for review. The command never writes files. After verifying
a new packaged snapshot, review and retire redundant entries rather than
overwriting confirmed local facts blindly.
