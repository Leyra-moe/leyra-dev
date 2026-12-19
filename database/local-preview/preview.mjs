import {inspectBundle,inspectExport} from './reader.mjs';
const q=id=>document.getElementById(id);
const folder=q('folder'), bundle=q('bundle'), status=q('status'), content=q('data'), category=q('category'), search=q('search'), list=q('results'), detail=q('detail'), matches=q('matches');
let catalogue=null, generation=0;
const label=entry=>entry.row.name??entry.file;
const labels={characters:'Characters',weapons:'Weapons',artifacts:'Artifacts',talents:'Talents',constellations:'Constellations',materials:'Materials',achievements:'Achievements',achievementgroups:'Achievement groups'};
function make(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function show(entry){
  const row=entry.row;
  const props=[row.elementText,row.weaponText,row.rarity ? String(row.rarity)+'★' : '',row.region].filter(Boolean).join(' · ');
  detail.replaceChildren(make('h2',label(entry)));
  if(props) detail.append(make('p',props));
  for (const [heading, key] of Object.entries({'Description':'description','2-piece effect':'effect2Pc','4-piece effect':'effect4Pc'}))
    if(typeof row[key]==='string') detail.append(make('h3',heading),make('p',row[key]));
  const raw=make('details','');
  raw.append(make('summary','Inspect export fields'),make('pre',JSON.stringify(row,null,2)));
  detail.append(raw);
  detail.hidden=false;
}
function render(){
  detail.replaceChildren();detail.hidden=true;list.replaceChildren();
  const term=search.value.trim().toLowerCase();
  const found=(catalogue?.records.get(category.value)??[]).filter(entry=>[label(entry),entry.row.id,entry.file].some(value=>String(value??'').toLowerCase().includes(term)));
  matches.textContent=String(found.length)+' result(s)'+(found.length>100?' · showing first 100':'');
  for(const entry of found.slice(0,100)){
    const item=make('li',''), button=make('button',label(entry)+' · '+String(entry.row.id??entry.file));
    button.type='button';button.addEventListener('click',()=>show(entry));item.append(button);list.append(item);
  }
}
async function load(files,read){
  const current=++generation;content.hidden=true;catalogue=null;
  if(!files.length){status.textContent='No export loaded.';return;}
  status.textContent='Checking local files…';
  try{
    const data=await read(files);if(current!==generation)return;
    catalogue=data;
    category.replaceChildren(...Array.from(data.records.keys(),kind=>{const el=make('option',labels[kind]??kind);el.value=kind;return el;}));
    category.value='characters';search.value='';
    status.textContent='Version '+String(data.manifest.gameVersion)+' · English · '+String(data.manifest.missingTextCount??'?')+' missing text(s)'+(data.manifest.productionReady?'':' · Development export');
    content.hidden=false;render();
  }catch(e){if(current!==generation)return;status.textContent=e.message;}
}
folder.addEventListener('change',()=>{bundle.value='';load(folder.files,inspectExport);});
bundle.addEventListener('change',()=>{folder.value='';load(bundle.files,files=>inspectBundle(files[0]));});
category.addEventListener('change',render);search.addEventListener('input',render);
