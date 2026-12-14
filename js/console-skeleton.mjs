// Kept apart from administration.mjs so the Console placeholder and access timeout
// are available without loading the whole Console.
import { listSkeleton } from './skeleton.mjs?v=20261208.public-skeleton-parity';

export const consoleAccessTtl = 12_000;
export function consolePageSkeleton(section) {
  const shape = (size='') => '<span class="skeleton-shape '+size+'"></span>';
  const people = ['users','roles','linked','data'].includes(section);
  const rows = people
    ? '<div class="admin-list">'+Array.from({length:6},()=>'<div class="admin-list-row admin-skeleton-row">'+shape('skeleton-short')+shape()+'</div>').join('')+'</div>'
    : listSkeleton();
  return '<div class="console-skeleton-shell console-layout skeleton-shell" aria-hidden="true" inert>'+
    '<aside class="console-sidebar console-skeleton-nav"><div class="console-brand">'+shape('skeleton-icon')+
    '<div class="skeleton-copy">'+shape()+shape('skeleton-short')+'</div></div>'+
    '<details class="console-menu"><summary>'+shape('skeleton-filter')+'</summary></details>'+
    '<nav class="console-nav">'+Array.from({length:3},()=>'<div class="console-nav-group">'+shape('skeleton-short')+
    Array.from({length:3},()=>shape()).join('')+'</div>').join('')+'</nav>'+
    '<div class="console-identity">'+shape('skeleton-avatar')+'<div class="skeleton-copy">'+shape()+shape('skeleton-short')+'</div></div></aside>'+
    '<div class="settings-redesign admin-redesign admin-skeleton-content"><header class="admin-section-heading">'+shape('skeleton-icon')+
    '<div class="skeleton-copy">'+shape('skeleton-title')+shape('skeleton-short')+'</div></header>'+rows+'</div></div>';
}

