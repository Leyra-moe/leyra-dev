// Kept apart from administration.mjs so the Console placeholder and access timeout
// are available without loading the whole Console.
import { listSkeleton } from './skeleton.mjs?v=20261207.in-game-showcase-filter';

export const consoleAccessTtl = 12_000;
export function consolePageSkeleton(section) {
  const shape = (size='') => '<span class="skeleton-shape '+size+'"></span>';
  const people = ['users','roles','linked','data'].includes(section);
  const rows = people
    ? '<div class="admin-list">'+Array.from({length:6},()=>'<div class="admin-list-row admin-skeleton-row">'+shape('skeleton-short')+shape()+'</div>').join('')+'</div>'
    : listSkeleton();
  return '<div class="console-skeleton-shell console-layout skeleton-shell" aria-hidden="true" inert>'+
    '<div class="console-sidebar console-skeleton-nav">'+Array.from({length:8},()=>shape()).join('')+'</div>'+
    '<div class="admin-skeleton-content"><div class="skeleton-copy">'+shape('skeleton-title')+shape('skeleton-short')+'</div>'+rows+'</div></div>';
}
