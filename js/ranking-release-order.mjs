// Game catalogue introduction patches; phase breaks ties only where banner launches differ.
// Cryo Traveler uses the release of the Cryo form, not the original Traveler's introduction.
const release = {
  "Venti": [1, 0, 1],
  "Klee": [1, 0, 2],
  "Hu Tao": [1, 3, 1],
  "Kaedehara Kazuha": [1, 6, 1],
  "Kamisato Ayaka": [2, 0, 1],
  "Raiden Shogun": [2, 1, 1],
  "Yae Miko": [2, 5, 1],
  "Yelan": [2, 7, 1],
  "Cyno": [3, 1, 1],
  "Nahida": [3, 2, 1],
  "Neuvillette": [4, 1, 1],
  "Wriothesley": [4, 1, 2],
  "Furina": [4, 2, 1],
  "Arlecchino": [4, 6, 1],
  "Emilie": [4, 8, 1],
  "Mualani": [5, 0, 1],
  "Kinich": [5, 0, 2],
  "Mavuika": [5, 3, 1],
  "Yumemizuki Mizuki": [5, 4, 1],
  "Varesa": [5, 5, 1],
  "Escoffier": [5, 6, 1],
  "Skirk": [5, 7, 1],
  "Ineffa": [5, 8, 1],
  "Flins": [6, 0, 1],
  "Nefer": [6, 1, 1],
  "Durin": [6, 2, 1],
  "Columbina": [6, 3, 1],
  "Zibai": [6, 3, 2],
  "Varka": [6, 4, 1],
  "Linnea": [6, 5, 1],
  "Lohen": [6, 6, 1],
  "Sandrone": [6, 7, 1],
  "Cryo Traveler": [7, 0, 1],
  "Odette": [7, 0, 1],
  "Vesna": [7, 1, 1],
  "Vodyanitsa": [7, 1, 1],
  "Mitya": [7, 2, 1],
  "Anastasya": [7, 3, 1],
};

const newest = 10 * 10000 * 10;
// Leaderboards of characters that are not listed yet sort by themselves: by the patch in the game catalogue,
// otherwise an id above every character known today means a newer one.
const lastKnownId = 10000150;
function releaseOrder([name, , , , record]) {
  if (Object.hasOwn(release, name)) {
    const [major, minor, phase] = release[name];
    return 10000 * major + 10 * minor + phase;
  }
  const patch = /^(\d+)\.(\d+)$/.exec(record?.introduced ?? '');
  if (patch) return 10000 * patch[1] + 10 * patch[2] + 1;
  const id = Number(/^(?:c-)?(\d{8})(?:-|$)/.exec(record?.id ?? '')?.[1]);
  return id > lastKnownId ? newest + id - 10000000 : 0;
}
export function compareRankingRelease(first, second) {
  return releaseOrder(second) - releaseOrder(first) || first[0].localeCompare(second[0], 'en');
}
