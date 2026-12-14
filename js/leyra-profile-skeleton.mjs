const block = (kind = 'line') => `<span class="skeleton-shape skeleton-${kind}"></span>`;
const repeat = (count, render) => Array.from({ length: count }, render).join('');
const shell = (className, content) => `<div class="skeleton-shell ${className}" aria-hidden="true">${content}</div>`;

export function leyraProfileLoading() {
  return shell('', `<section class="user-profile leyra-profile">
    <header class="panel leyra-profile-hero"><div class="leyra-profile-banner leyra-profile-banner--empty skeleton-shape"></div>
      <div class="leyra-profile-main"><div class="leyra-profile-avatar"><span class="user-profile-avatar skeleton-shape"></span></div>
        <div class="leyra-profile-name"><div class="leyra-profile-kicker">${block('route-short-line')}</div><h1>${block('route-title')}</h1><div class="leyra-profile-badges">${block('route-chip')}</div>
          <p class="leyra-profile-meta">${block('route-short-line')}</p></div>
        <div class="leyra-profile-actions">${block('route-action')}</div>
      </div></header>
    <section class="leyra-profile-section leyra-profile-accounts-panel"><div class="leyra-profile-section-heading"><h2>${block('route-card-title')}</h2></div>
      <ul class="leyra-genshin-accounts"><li><div class="leyra-genshin-card">
        <div class="leyra-genshin-top"><span class="leyra-genshin-avatar skeleton-shape"></span><div class="leyra-genshin-name">${block('route-short-line')}</div></div>
        <div class="leyra-genshin-stats">${repeat(3, () => '<div>' + block('route-chip') + '</div>')}</div>
        <div class="leyra-genshin-profile-metrics"><div class="leyra-overview-stats">${repeat(6, () => '<div class="leyra-overview-tile skeleton-shape"></div>')}</div></div>
      </div></li></ul></section>
    <section class="leyra-profile-section leyra-profile-showcase"><div class="leyra-profile-section-heading"><h2>${block('route-card-title')}</h2>${block('route-action')}</div>
      <div class="leyra-profile-showcase-filter">${block('route-chip')}</div>
      <div class="profile-character-strip"><div class="character-selector">${repeat(6,()=> '<span class="portrait-choice"><span class="leyra-profile-portrait-placeholder skeleton-shape"></span></span>')}</div></div></section>
  </section>`);
}
