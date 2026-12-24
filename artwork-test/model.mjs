// Isolated Dev simulation: never connect to Main or real profile IDs.
export const builds = Object.freeze({a:'test-a-arlecchino',b:'test-b-arlecchino'});
export function ownBuild(actor, key){ return Object.hasOwn(builds,actor) && builds[actor]===key; }
export function makeArtworkState(){ return new Map(); }
export function updateArtwork(state,actor,buildId,artwork){
  if(!ownBuild(actor,buildId)) throw new Error('You can only edit your own test build.');
  if(artwork===null) state.delete(buildId);
  else state.set(buildId,Object.freeze({...artwork,public:artwork.public===true}));
}
export function readArtwork(state,actor,buildId){
  const row=state.get(buildId);return row && (ownBuild(actor,buildId)||row.public===true)?row:null;
}
export function validHostedImage(value){
  try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='i.ibb.co'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^\/[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+\.(?:png|webp|jpe?g)$/i.test(u.pathname)?u.href:null;}catch{return null;}
}
export function validDeleteLink(value){
  try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='ibb.co'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(u.pathname)?u.href:null;}catch{return null;}
}
export function sharePayload(buildId,artwork){
  if(!Object.values(builds).includes(buildId)||artwork?.public!==true||!validHostedImage(artwork.src))return null;
  return {buildId,src:validHostedImage(artwork.src),credit:String(artwork.credit??'').slice(0,80),position:clamp(artwork.position,0,100,50),zoom:clamp(artwork.zoom,100,180,100)};
}
export function clamp(value,min,max,fallback){const n=Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback;}
export function readShared(hash){
  try{const raw=JSON.parse(new URLSearchParams(hash.replace(/^#/,'')).get('art')??'null');return raw&&sharePayload(raw.buildId,{...raw,public:true});}catch{return null;}
}
