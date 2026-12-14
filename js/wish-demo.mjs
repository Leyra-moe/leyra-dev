import { bannerOrder } from './wish-data.mjs?v=20261208.wish-names';

// Synthetic local-only preview. Complete spans refer only to this generated history.
const examples = {
  '301': ['Raiden Shogun', 'Gaming', 'Slingshot'],
  '302': ['Staff of Homa', 'Favonius Lance', 'Magic Guide'],
  '200': ['Jean', 'Xingqiu', 'Cool Steel'],
  '500': ['Klee', 'Sucrose', 'Thrilling Tales of Dragon Slayers'],
  '100': ['Diluc', 'Noelle', 'Bloodtainted Greatsword'],
};
function demoAccount(account) {
  const pools = new Map(bannerOrder.map(key=>[key, []]));
  const pulls = [];
  for (let month=0;month<8;month++) for(const [index,banner] of bannerOrder.entries()) {
    const pool=pools.get(banner);
    const count = banner === '100' ? (month === 0 ? 20 : 0) : 5 + ((month*7 + index*4 + account*9) % 18);
    for(let i=0;i<count;i++){
      const n=pool.length+1;
      const rank=n===1 || n % (26 + index*2)===0 ? 5 : n % 8===0 ? 4 : 3;
      const id='900'+String(account).padStart(3,'0')+String(pulls.length+1).padStart(12,'0');
      const time='2026-'+String(month+5).padStart(2,'0')+'-'+String(i+1).padStart(2,'0')+' 18:00:00';
      const record={id,banner,rank,time,name:examples[banner][5-rank],itemId:null};
      pool.push(record);pulls.push(record);
    }
  }
  return {uid:String(100000000+account),pulls,coverage:[...pools].map(([banner,rows])=>({
    banner,first:rows[0].id,last:rows.at(-1).id,count:rows.length
  }))};
}
export function demoWishes(){
  return {format:'leyra.wishes',version:1,accounts:[demoAccount(1),demoAccount(2)]};
}
