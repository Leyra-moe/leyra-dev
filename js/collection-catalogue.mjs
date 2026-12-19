// English catalogue from the same-origin Dev snapshot.
import { leyraRows } from './leyra-catalogue-preview.mjs?v=20261219.leyra-dev';
export async function publishedCatalogue(category){
  if(!['characters','weapons','artifacts'].includes(category)) throw Error('Unsupported collection category.');
  return leyraRows(category);
}
