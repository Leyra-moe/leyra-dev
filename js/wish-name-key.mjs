// Fold spelling/punctuation without erasing non-Latin item names.
export const wishNameKey = value => String(value ?? '').normalize('NFKD').toLowerCase()
  .replaceAll('ß','ss').replace(/[^\p{L}\p{N}]+/gu,'');
