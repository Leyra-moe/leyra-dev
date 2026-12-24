import {personalCard} from '../js/personal-card.mjs';
import {gameAsset} from '../js/game.mjs';
import {builds,ownBuild,makeArtworkState,updateArtwork,readArtwork,validHostedImage,validDeleteLink,sharePayload,readShared} from './model.mjs';
const $=id=>document.getElementById(id);
const state=makeArtworkState();const pending=new Map();let busy=false;
const fixture=(actor,i)=>({id:builds[actor],playerId:'test-profile-'+actor,characterId:'c-10000096',uid:'70000000'+i,playerName:'Traveler '+actor.toUpperCase(),name:'Arlecchino',element:'Pyro',weaponType:'Polearm',level:90,constellations:i===1?2:0,
  portrait:gameAsset('UI_AvatarIcon_Arlecchino'),weapon:{name:'Crimson Moon’s Semblance',itemId:'13512',level:90,refinement:1,icon:gameAsset('UI_EquipIcon_Pole_BloodMoon')},
  stats:[['Max HP',19000+i*1200],['ATK',2100+i*200],['DEF',780],['Elemental Mastery',42],['Energy Recharge','120%'],['CRIT Rate',i===1?'76.2%':'69.4%'],['CRIT DMG',i===1?'211.4%':'198.8%'],['Pyro DMG Bonus','46.6%']],
  artifacts:Object.fromEntries(['Flower','Plume','Sands','Goblet','Circlet'].map((slot,index)=>[slot,{name:slot,level:20,icon:gameAsset('UI_RelicIcon_15035_'+[4,2,5,1,3][index]),mainStat:['HP 4780','ATK 311','ATK 46.6%','Pyro DMG Bonus 46.6%','CRIT DMG 62.2%'][index],substats:[['CRIT Rate',7.8],['CRIT DMG',20.2],['ATK',5.8],['Energy Recharge',5.2]]}]))});
const fixtures={a:fixture('a',1),b:fixture('b',2)};
const baseURL=new URL(location.href);baseURL.hash='';
const shared=readShared(location.hash);
if(shared){const actor=shared.buildId===builds.a?'a':'b';updateArtwork(state,actor,shared.buildId,{...shared,public:true,hosted:true});$('actor').value='visitor';$('actor').disabled=true;$('identity-note').textContent='Temporary shared visitor link · read only';}
function artworkFor(actor){return readArtwork(state,$('actor').value,builds[actor]);}
function render(){
  const actor=$('actor').value;$('editor').hidden=actor==='visitor';
  for(const key of ['a','b']){
    const card=$('card-'+key);card.innerHTML=personalCard(fixtures[key],{showUid:true,showName:true,showCv:true},false,'test-title-'+key);
    const art=card.querySelector('.card-character');const image=art.querySelector('.card-splash')??document.createElement('img');image.classList.add('card-splash');image.alt='';if(!image.parentNode)art.prepend(image);image.src='assets/character-art/10000096.webp';
    const artwork=artworkFor(key);
    if(artwork){image.src=artwork.src;image.classList.add('test-custom');image.style.objectPosition=artwork.position+'% 50%';image.style.transform='scale('+(artwork.zoom/100)+')';image.addEventListener('error',()=>{image.classList.remove('test-custom');image.style.removeProperty('object-position');image.style.removeProperty('transform');image.src='assets/character-art/10000096.webp'},{once:true});if(artwork.credit){const credit=document.createElement('span');credit.className='art-credit';credit.textContent=artwork.credit;art.append(credit);}}
    document.querySelector('[data-state="'+key+'"]').textContent=artwork?(artwork.public?(artwork.hosted?'Public · ImgBB':'Public · simulated'):'Private · only owner'):'Default artwork';
  }
  $('save').disabled=busy;$('remove').disabled=busy;
}
function resetEditor(){
  const actor=$('actor').value;const row=Object.hasOwn(builds,actor)?state.get(builds[actor]):null;
  $('file').value='';$('credit').value=row?.credit??'';$('position').value=row?.position??50;$('zoom').value=row?.zoom??100;$('public').checked=row?.public??false;$('key').value='';$('status').textContent='';showShare(row,actor);render();
}
function showShare(row,actor){
  const data=sharePayload(builds[actor],row);
  $('share').hidden=!data;$('delete-host').hidden=true;$('open-share').hidden=false;if(!data)return;
  const url=new URL(baseURL);url.hash=new URLSearchParams({art:JSON.stringify(data)}).toString();$('share-url').value=url.href;$('open-share').href=url.href;
  const del=validDeleteLink(row.deleteUrl);if(del){$('delete-host').href=del;$('delete-host').hidden=false;}
}
async function normalize(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>25*1024*1024)throw new Error('Use PNG, JPEG or WebP under 25 MB.');
  const bitmap=await createImageBitmap(file);try{
    if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw new Error('Image dimensions are too large.');
    const ratio=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.72,.60,.45]){const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',quality));if(blob&&blob.type==='image/webp'&&blob.size<=1024*1024)return blob;}throw new Error('Could not compress the test artwork under 1 MB.');
  }finally{bitmap.close();}
}
async function host(blob,key){
  const endpoint=new URL('https://api.imgbb.com/1/upload');endpoint.searchParams.set('key',key);endpoint.searchParams.set('expiration','600');const form=new FormData();form.append('image',blob,'leyra-dev-test.webp');
  const response=await fetch(endpoint,{method:'POST',body:form,referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000),credentials:'omit'});
  const data=await response.json().catch(()=>null);const src=validHostedImage(data?.data?.url);
  if(!response.ok||data?.success!==true||!src)throw new Error('ImgBB did not confirm the upload. Check your test key, network or CORS.');
  return {src,deleteUrl:validDeleteLink(data.data.delete_url),hosted:true};
}
$('actor').addEventListener('change',()=>{if(!busy)resetEditor();else $('actor').value='visitor';});
$('save').addEventListener('click',async()=>{
  const actor=$('actor').value;const id=builds[actor];if(busy||!ownBuild(actor,id))return;
  const file=$('file').files[0];const old=state.get(id);const isPublic=$('public').checked;const key=$('key').value.trim();const position=Number($('position').value);const zoom=Number($('zoom').value);const credit=$('credit').value.trim();
  if(!file&&!old){$('status').textContent='Choose a test image first.';return;}
  if(key&&!isPublic){$('status').textContent='Private artwork never gets uploaded. Enable Public Artwork to test ImgBB.';return;}
  busy=true;$('actor').disabled=true;render();$('status').textContent='Preparing test artwork…';
  let url;
  try{
    if(key&&!file)throw new Error('Choose a new test file for the real ImgBB upload.');
    let artwork=old;
    if(file){const blob=await normalize(file);if(key){artwork=await host(blob,key);}else{url=URL.createObjectURL(blob);artwork={src:url,hosted:false};}}
    if(!isPublic&&artwork.hosted)throw new Error('Remove the hosted artwork, then select a local image to keep it private. The old remote URL cannot be made private.');
    updateArtwork(state,actor,id,{...artwork,public:isPublic,credit,position,zoom});
    if(old?.src.startsWith('blob:')&&old.src!==artwork.src)URL.revokeObjectURL(old.src);
    $('status').textContent=artwork.hosted?'Published test image to ImgBB for 10 minutes.':'Saved in test simulation. No image was uploaded to a server.';showShare(state.get(id),actor);
  }catch(error){if(url)URL.revokeObjectURL(url);$('status').textContent=error instanceof Error?error.message:'Test upload failed.';}
  finally{$('key').value='';busy=false;$('actor').disabled=false;render();}
});
$('remove').addEventListener('click',()=>{
  const actor=$('actor').value;const id=builds[actor];if(busy||!ownBuild(actor,id))return;const old=state.get(id);if(!old)return;const del=validDeleteLink(old.deleteUrl);updateArtwork(state,actor,id,null);if(old.src.startsWith('blob:'))URL.revokeObjectURL(old.src);resetEditor();$('status').textContent=old.hosted?'Removed from this test showcase. The ImgBB file is temporary; use its deletion link to remove it earlier.':'Removed from this test showcase.';if(del){$('share').hidden=false;$('open-share').hidden=true;$('share-url').value='';$('delete-host').href=del;$('delete-host').hidden=false;}
});
resetEditor();
