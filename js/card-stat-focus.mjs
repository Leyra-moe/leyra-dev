import { rankingBoards, boardForKey, firstModeKey, rankingTitle } from './build-score.mjs?v=20261224.leaderboard-landing';
import { statName } from './scoring-v2.mjs?v=20261206.scoring-v2';

// Stats that count at least this much on the character's leaderboard are highlighted on the Build Card.
const usefulWeight = 0.6;
const critOnly = { 'CRIT Rate':1, 'CRIT DMG':1 };

// Always read from the active boards, so a changed leaderboard changes the card as well.
export function boardWeights(title) {
  const board = boardForKey(firstModeKey(title)) ?? rankingBoards().find(row => row.character === title);
  const weights = board?.profile?.weights;
  if (!weights || !Object.keys(weights).length) return critOnly;
  return Object.fromEntries(Object.entries(weights).map(([stat, weight]) => [statName(stat), Number(weight)]));
}
// Totals (Max HP, ATK, DEF) follow the percentage stat; flat substats keep their own, lower weight.
export function focusStat(label, value, total = false) {
  const name = String(label ?? '').replace(/^Max /, '');
  return statName(name, total || /%\s*$/.test(String(value ?? '')));
}
export const isUsefulStat = (weights, stat) => (weights[stat] ?? 0) >= usefulWeight;
export const cardRankingTitle = build => rankingTitle(build?.name, build?.element, build?.characterId ?? build?.id);

// Boards can arrive after the card was drawn.
export function refreshStatFocus(root) {
  for (const card of root.querySelectorAll('.personal-card[data-ranking-title]')) {
    const weights = boardWeights(card.dataset.rankingTitle);
    for (const row of card.querySelectorAll('[data-stat]')) row.classList.toggle('card-stat-useful', isUsefulStat(weights, row.dataset.stat));
  }
}
