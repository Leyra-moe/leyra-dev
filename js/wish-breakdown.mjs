import { fiveStarGuarantee } from './wish-data.mjs?v=20261208.wish-pity-integrity';
import { wishItems, wishItemsById } from './wish-items.mjs?v=20261205.wish-item-ids';

const names = new Map();
for (const [key,[name]] of Object.entries(wishItems)) {
  const type = key.split(':')[0], slug = name.normalize('NFKC').trim().toLowerCase();
  if (names.has(slug) && names.get(slug) !== type) names.set(slug, null);
  else names.set(slug, type);
}
const itemType = wish => {
  const canonical = Object.hasOwn(wishItemsById, String(wish.itemId)) ? wishItemsById[String(wish.itemId)]?.[0] : null;
  const name = canonical ?? wish.name;
  return typeof name === 'string' ? names.get(name.normalize('NFKC').trim().toLowerCase()) ?? null : null;
};
const aggregate = () => ({ count:0, gapSum:0, gapCount:0 });
const add = (bucket, gap) => {
  bucket.count++;
  if (gap != null) { bucket.gapSum += gap; bucket.gapCount++; }
};
const metric = ({count,gapSum,gapCount},total) => ({
  count, share:total ? 100*count/total : 0, average:gapCount ? gapSum/gapCount : null,
});

export function wishBreakdown(pulls, banner = pulls[0]?.banner) {
  const five=aggregate(), four=aggregate(), three=aggregate(), characters=aggregate(), weapons=aggregate();
  const gaps=new Map(), latest=[];
  let previousFive=null, previousFour=null, unknown=0, unknownFour=0, inconsistentFive=0;
  const invalidFiveGaps=new Set();
  pulls.forEach((pull,i)=>{
    if (pull.rank===5) {
      let gap=previousFive===null?null:i-previousFive;
      if (gap!==null && gap>fiveStarGuarantee(banner)) {
        inconsistentFive++;
        invalidFiveGaps.add(pull.id);
        gap=null;
      }
      add(five,gap);
      gaps.set(pull.id,gap);
      latest.push({pull,gap});
      previousFive=i;
    } else if (pull.rank===4) {
      const gap=previousFour===null?null:i-previousFour;
      add(four,gap);
      gaps.set(pull.id,gap);
      const type=itemType(pull);
      if (type==='character') add(characters,gap);
      else if (type==='weapon') add(weapons,gap);
      else unknownFour++;
      previousFour=i;
    } else if (pull.rank===3) {
      add(three,null);
    } else {
      // An unknown rarity may have been a drop. Do not invent a gap across it.
      previousFive=null;
      previousFour=null;
      unknown++;
    }
  });
  const total=pulls.length;
  return {
    total, unknown, unknownFour, inconsistentFive, invalidFiveGaps, gaps, latest:latest.reverse(),
    five:metric(five,total), four:metric(four,total), three:metric(three,total),
    characters:metric(characters,total), weapons:metric(weapons,total),
  };
}

export function wishGapTone(gap,rank,banner) {
  if (!Number.isFinite(gap) || gap < 1) return 'unknown';
  const thresholds = rank===4 ? [3,6,8] : banner==='302' ? [30,49,62] : [35,59,73];
  return gap<=thresholds[0]?'early':gap<=thresholds[1]?'middle':gap<=thresholds[2]?'late':'high';
}
