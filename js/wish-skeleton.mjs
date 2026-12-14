import { databaseCategoryHero } from './database-category-hero.mjs?v=20261208.public-skeleton-parity';
const bar = (width, height) => `<span class="skeleton-shape" style="width:${width};height:${height}"></span>`;
const repeat = (count, f) => Array.from({ length:count }, (_, i) => f(i)).join('');

export function wishAccountSkeleton() {
  return repeat(3, () => `<div class="wish-account-card skeleton-shell wish-account-placeholder" aria-hidden="true"><div class="wish-account-identity">${bar('clamp(3.65rem, 7vw, 6rem)','clamp(3.65rem, 7vw, 6rem)')}
    <div class="wish-skeleton-copy">${bar('6rem','.75rem')}${bar('min(13rem, 45vw)','1.8rem')}${bar('8rem','1.35rem')}</div></div></div>`);
}

export function wishDashboardSkeleton() {
  return `<div class="skeleton-shell wish-skeleton" aria-hidden="true">
    <div class="wish-banners">${repeat(4, () => `<div class="panel wish-banner">
      ${bar('83%','1.35rem')}<div class="wish-metrics">${bar('100%','2.05rem')}${repeat(2, () => `<span class="wish-pity-metric"><span class="wish-pity-copy">${bar('3.5rem','.76rem')}${bar('7.1rem','.65rem')}${bar('3.2rem','.6rem')}</span>${bar('2.2rem','1.28rem')}</span>`)}</div>
      <span class="wish-last">${bar('42%','.76rem')}<span class="wish-last-item">${bar('2rem','2rem')}${bar('55%','.8rem')}</span></span>
    </div>`)}</div>
    <div class="wish-breakdown">
      <header class="wish-breakdown-heading"><div class="wish-skeleton-copy">${bar('11rem','1.35rem')}${bar('14rem','.78rem')}</div><div class="wish-gap-legend">${repeat(4, () => bar('2rem','1.25rem'))}</div></header>
      <div class="wish-breakdown-grid">${repeat(4, () => `<div class="panel wish-breakdown-card wish-breakdown-skeleton-card">
        ${bar('72%','1.46rem')}${repeat(5, () => bar('100%','1rem'))}
        ${bar('38%','.84rem')}${repeat(3, () => bar('100%','1.42rem'))}
      </div>`)}</div>
      <p class="wish-breakdown-foot">${bar('min(28rem,100%)','.72rem')}</p>
    </div>
    <section class="panel wish-activity"><div class="wish-activity-heading"><div class="wish-skeleton-copy">
      ${bar('7rem','1rem')}${bar('min(18rem,65vw)','.8rem')}</div>${bar('9rem','2.4rem')}</div>
      <div class="wish-chart-scroll"><ol class="wish-chart" style="--wish-buckets:7">${repeat(7, i => `<li>${bar('1.2rem','.75rem')}
        <span class="wish-chart-track">${bar('100%',(26 + (i*37)%70)+'%')}</span>${bar('75%','.7rem')}</li>`)}</ol></div></section>
  </div>`;
}

export function wishPageSkeleton() {
  return `${databaseCategoryHero('wish')}
    <section class="wish-account-section wish-account-toolbar" aria-hidden="true">
      <div class="wish-account-strip">${wishAccountSkeleton()}</div>
      <div class="wish-actions wish-account-actions skeleton-shell">${repeat(4, () => `<span class="button">${bar('1.1rem','1.1rem')}${bar('min(2.4rem,100%)','.65rem')}</span>`)}</div>
    </section>
    ${wishDashboardSkeleton()}`;
}
