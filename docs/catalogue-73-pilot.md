# Leyra's 7.3 catalogue pilot (Dev)

The existing bundled Genshin-DB snapshot remains the base. This experiment supplies
only two missing public Archive records/details from our own versioned module:
Anastasya (10000149) and Epochal Advent (15049). The [official 7.3 patch notes](https://genshin.hoyoverse.com/en/news/detail/168359)
are the source for the kit summary and set effects; IDs/icons match published Enka
metadata and assets already in this repository. Talent values, materials and
individual set pieces have not been independently verified and are not invented.

These records supplement the remote directory, including empty search responses from
the older 7.2 API. Direct links use the bundled supplement without fetching a data
shard. Nothing changes in Guide Studio, player data, leaderboard scoring, or Debian.

**Compare (read-only):** install a specific genshin-db version outside the
checkout, then run `node scripts/compare-catalogue-pilot.mjs /path/to/node_modules/genshin-db`.
Missing IDs and structured differences are printed; set wording is shown side-by-side
for human review. The command never writes files. After verifying a new packaged
snapshot, review and retire redundant entries rather than replacing local facts blindly.
