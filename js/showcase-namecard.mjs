export function showcaseNamecard(value) {
  return typeof value === 'string' &&
    /^https:\/\/enka\.network\/ui\/UI_NameCardPic_[a-z\d_]+\.(?:png|jpe?g)$/i.test(value) ? value : null;
}

// The namecard twice: blurred as the colour of the whole card, and sharp at the top right.
export function showcaseCardArt(candidate) {
  const namecard = showcaseNamecard(candidate);
  if (!namecard) return '';
  const image = name => `<img class="${name}" src="${namecard}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  return `<span class="showcase-card-art" aria-hidden="true">${image('showcase-card-tint')}${image('showcase-card-namecard')}</span>`;
}

export function paintShowcaseNamecard(card, candidate) {
  const namecard = showcaseNamecard(candidate);
  if (!card || !namecard) return;
  const art = card.querySelector('.showcase-card-art');
  if (art?.querySelector('img')?.getAttribute('src') === namecard) return;
  art?.remove();
  card.insertAdjacentHTML('afterbegin', showcaseCardArt(namecard));
}
