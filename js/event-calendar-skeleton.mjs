import { databaseCategoryHero } from './database-category-hero.mjs?v=20261208.banner-bg2';
import { databaseCategoryHero } from './database-category-hero.mjs?v=20261208.banner-bg2';
const shape = cls => `<span class="skeleton-shape ${cls ?? ''}"></span>`;
const copy = () => `${shape('calendar-skeleton-tag')}${shape('calendar-skeleton-line')}${shape('calendar-skeleton-meta')}`;
const repeat = (size, fn) => Array.from({length:size},fn).join('');
function wishPlaceholder() {
  return `<article class="calendar-card calendar-event-card calendar-wish-card"><div class="calendar-event-media">${shape('calendar-skeleton-image')}</div>
    <div class="calendar-card-copy calendar-skeleton-copy">${copy()}<div class="calendar-wish-roster calendar-wish-roster-loading">${repeat(4,()=>shape('calendar-wish-portrait'))}</div></div>
    <div class="calendar-card-foot">${shape('calendar-skeleton-meta')}</div></article>`;
}
export function eventCalendarSkeleton() {
  return `<div class="skeleton-shell calendar-route-loading" aria-hidden="true" inert>
    <div class="calendar-page">
    <div class="calendar-switch"><button type="button" disabled>Current events</button><button type="button" disabled>Upcoming</button><button type="button" disabled>Archive</button><button type="button" disabled>Patch news</button></div>
    ${databaseCategoryHero('events', { extra:'<div class="calendar-hero-meta"><label class="calendar-server calendar-server--inline"><span>Game server</span><select disabled><option>Automatic · Europe</option></select></label></div>' })}
    <section class="calendar-section"><h2>Endgame</h2><div class="calendar-grid calendar-endgame-grid">${['blue','mint','rose'].map(tone=>`<article class="calendar-card calendar-${tone} calendar-endgame-card">
      <div class="calendar-endgame-top"><div class="calendar-endgame-media">${shape('calendar-skeleton-image')}</div>
      <div class="calendar-endgame-copy">${shape('calendar-endgame-icon')}<div class="calendar-skeleton-copy">${copy()}</div></div></div>
      <div class="calendar-card-foot">${shape('calendar-skeleton-line')}</div></article>`).join('')}</div></section>
    <section class="calendar-section"><h2>Event Wishes</h2><div class="calendar-grid calendar-wish-grid">${repeat(3,wishPlaceholder)}</div></section>
  </div></div>`;
}
function newsPlaceholder(featured=false) {
  return `<article class="calendar-news-card${featured ? ' calendar-news-featured' : ''}">
    <div class="calendar-news-link"><div class="calendar-event-media calendar-news-media">${shape('calendar-skeleton-image')}</div>
      <div class="calendar-news-copy calendar-skeleton-copy">${copy()}</div></div>
  </article>`;
}
export function patchNewsSkeleton(titles = ['Current patch','Upcoming patch'], { upcoming = false } = {}) {
  return `<div class="skeleton-shell calendar-news-loading calendar-news-columns${titles.length === 1 ? ' calendar-news-single' : ''}" aria-hidden="true" inert>
    ${titles.map(title=>`<section class="calendar-news-group">
      <header class="calendar-news-group-title"><h3>${title}</h3>${shape('calendar-skeleton-tag')}</header>
      ${upcoming ? '<div class="calendar-upcoming-layout has-stories">' : ''}${newsPlaceholder(true)}<div class="calendar-news-grid">${repeat(2,()=>newsPlaceholder())}</div>${upcoming ? '</div>' : ''}
    </section>`).join('')}
  </div>`;
}    ${databaseCategoryHero('events',{extra:`<div class="calendar-hero-meta"><ul class="calendar-summary"><li>${shape('calendar-skeleton-tag')}</li><li>${shape('calendar-skeleton-tag')}</li></ul>
      <label class="calendar-server calendar-server--inline"><span>Game server</span><select disabled><option>Automatic</option></select></label></div>`})}
    <section class="calendar-resets">${repeat(3,()=>`<div class="calendar-reset">${shape('calendar-reset-icon')}<div>${copy()}</div></div>`)}</section>
    <section class="calendar-section"><h2>Endgame</h2><div class="calendar-grid calendar-endgame-grid">${['blue','mint','rose'].map(tone=>`<article class="calendar-card calendar-${tone} calendar-endgame-card">
      <div class="calendar-endgame-top"><div class="calendar-endgame-media">${shape('calendar-skeleton-image')}</div>
      <div class="calendar-endgame-copy">${shape('calendar-endgame-icon')}<div class="calendar-skeleton-copy">${copy()}</div></div></div>
      <div class="calendar-card-foot">${shape('calendar-skeleton-line')}</div></article>`).join('')}</div></section>
    <section class="calendar-section"><h2>Event Wishes</h2><div class="calendar-grid calendar-wish-grid">${repeat(3,wishPlaceholder)}</div></section>
  </div></div>`;
}
function newsPlaceholder(featured=false) {
  return `<article class="calendar-news-card${featured ? ' calendar-news-featured' : ''}">
    <div class="calendar-news-link"><div class="calendar-event-media calendar-news-media">${shape('calendar-skeleton-image')}</div>
      <div class="calendar-news-copy calendar-skeleton-copy">${copy()}</div></div>
  </article>`;
}
export function patchNewsSkeleton(titles = ['Current patch','Upcoming patch'], { upcoming = false } = {}) {
  return `<div class="skeleton-shell calendar-news-loading calendar-news-columns${titles.length === 1 ? ' calendar-news-single' : ''}" aria-hidden="true" inert>
    ${titles.map(title=>`<section class="calendar-news-group">
      <header class="calendar-news-group-title"><h3>${title}</h3>${shape('calendar-skeleton-tag')}</header>
      ${upcoming ? '<div class="calendar-upcoming-layout has-stories">' : ''}${newsPlaceholder(true)}<div class="calendar-news-grid">${repeat(2,()=>newsPlaceholder())}</div>${upcoming ? '</div>' : ''}
    </section>`).join('')}
  </div>`;
}
