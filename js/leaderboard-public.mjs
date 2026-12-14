export const leaderboardPath = '/leaderboard';
export const leaderboardHeading = 'Genshin Impact Leaderboards';
export const leaderboardTitle = 'Leyra | Leaderboards';
export const leaderboardDescription = 'Compare Genshin Impact artifact builds by character and role. See Roll Value (RV), Crit Value (CV), and equipped artifact sets.';
export const leaderboardPreview = 'leaderboards-v1.jpg';
export const leaderboardPreviewAlt = 'Leyra Leaderboards with a fictional Raiden Shogun ranking, showing artifact Roll Value and Crit Value.';

// Public copy only. Neither this markup nor the share image contains account or ranking data.
export function leaderboardPublicIntro({ image = false, secondary = false } = {}) {
  const heading = secondary ? 'h2' : 'h1';
  return `<section class="panel details leaderboard-public-intro" aria-labelledby="leaderboard-public-heading">
    <div class="page-heading"><${heading} id="leaderboard-public-heading">${secondary ? 'How the rankings work' : leaderboardHeading}</${heading}>
    <p>${leaderboardDescription}</p></div>
    <p>Roll Value measures artifact quality for a specific build role. Crit Value is shown separately so you can compare builds beyond crit alone.</p>
    ${image ? `<img src="/assets/share/${leaderboardPreview}" width="1200" height="630" loading="lazy"
      style="display:block;width:100%;max-width:760px;height:auto;margin:1rem auto 0;border-radius:12px"
      alt="${leaderboardPreviewAlt}">` : ''}
  </section>`;
}
