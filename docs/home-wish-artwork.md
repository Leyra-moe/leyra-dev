# Homepage Event Wish artwork

The optional large character cutouts are original Genshin Impact character-site assets, served locally as size-optimized WebP. Artwork belongs to HoYoverse / COGNOSPHERE. The calendar decides whether a character appears; unlisted characters or unreadable local art fall back to the calendar portrait.

- `assets/home/zibai-artwork.webp`: [Zibai (official PNG)](https://fastcdn.hoyoverse.com/content-v2/hk4e/162095/4de8b39b400286763190d077773a9290_7963056347587967033.png)
- `assets/home/linnea-artwork.webp`: [Linnea (official character profile)](https://genshin.hoyoverse.com/en/character/snezhnaya?char=10), [official PNG](https://fastcdn.hoyoverse.com/content-v2/hk4e/163297/b67c74b1a8ae2d3b32c9e88db45dda51_3548519917584792884.png)

Add only artwork used by Leyra. Save it as `assets/home/<character-slug>-artwork.webp` (lowercase, hyphenated), add the character's in-game ID and slug to `localArt` in `js/home-wishes.mjs`, and list the official source above. Characters without a registered artwork use the standard calendar portrait.

## Guides and character archive

The shared character header uses locally optimized renders from [Genshin's official Snezhnaya roster](https://genshin.hoyoverse.com/en/character/snezhnaya). The website's public character list supplies the PC artwork and small portrait separately. Original HoYoverse assets:

- [Anastasya portrait](https://fastcdn.hoyoverse.com/content-v2/hk4e/167554/527db5e2a2a3808373ea71034f54a942_1508689892965226787.png)
- [Anastasya character artwork](https://fastcdn.hoyoverse.com/content-v2/hk4e/167554/16cbeb6a788155e26248cc71c1439d65_2326570089414433540.png)
- [Danica portrait](https://fastcdn.hoyoverse.com/content-v2/hk4e/167565/27199bdcb7187b0ca623397ef5542f2a_590521437423437863.png)
- [Danica character artwork](https://fastcdn.hoyoverse.com/content-v2/hk4e/167565/ea1e90d411d6433fbc65f232e8c6b9f3_5895308278535479249.png)
- [Valeriy character artwork](https://fastcdn.hoyoverse.com/content-v2/hk4e/167099/87a8d9958b80dfef89fca6e12ab81df6_2648012874711039942.png)
- [Mitya character artwork](https://fastcdn.hoyoverse.com/content-v2/hk4e/167060/a8aa47e5efa1f7c55826a739e18ddf09_5341700050775902449.png)

Character headers in Guides and LeyraDatabase use the English PC artwork from the official site's seven regional rosters, matched to game IDs. `js/official-character-website-sources.mjs` keeps the original CDN URL for each image. The compact header is used when the official roster has no verified artwork. The 256px Anastasya and Danica portraits are the standard in-game images, not the closer-cropped website icons. [Anastasya game asset](https://ghost.mwb.moe/en/genshin/first_meeting/1048) · [Danica game asset](https://ghost.mwb.moe/en/genshin/first_meeting/1049).
