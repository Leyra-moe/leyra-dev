const RECORD = /^data\/English\/[a-z][a-z0-9_-]*\/[\w.-]+\.json$/u;
const categories=['characters','weapons','artifacts'];
const maxSize=32*1024*1024;
const json=(raw, file)=>{try{return JSON.parse(raw);}catch{throw Error('Invalid JSON: '+file);}};
function relative(file) {
  const match=/(?:^|\/)(manifest\.json|data\/English\/[a-z][a-z0-9_-]*\/[\w.-]+\.json)$/u.exec(file.webkitRelativePath||file.name);
  return match?.[1];
}
async function inspect(manifest, getBytes) {
  if(manifest?.format!=='leyra-genshin-data/v1'||manifest?.languages?.EN!=='English'||
    !manifest.counts?.EN||!manifest.filesSha256) throw Error('Not an English Leyra-Genshin-Data export.');
  const counts=manifest.counts.EN, records=new Map();
  for(const kind of categories)
    if(!Number.isInteger(counts[kind])||counts[kind]<1) throw Error('Invalid or empty category: '+kind);
  for(const [kind,count] of Object.entries(counts)) {
    if(!/^[a-z][a-z0-9_-]*$/.test(kind)||!Number.isInteger(count)||count<0||count>12000)
      throw Error('Invalid manifest category: '+kind);
    const prefix='data/English/'+kind+'/';
    const paths=Object.keys(manifest.filesSha256).filter(path=>path.startsWith(prefix));
    if(paths.length!==count) throw Error('Manifest count mismatch: '+kind);
    const rows=[];
    for(const path of paths){
      const sha=manifest.filesSha256[path];
      if(!RECORD.test(path)||typeof sha!=='string'||!/^[a-f0-9]{64}$/.test(sha)) throw Error('Invalid manifest record: '+path);
      const bytes=await getBytes(path);
      if(bytes.byteLength>16*1024*1024) throw Error('File is too large: '+path);
      const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
      if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==sha)
        throw Error('Digest mismatch: '+path);
      const row=json(new TextDecoder().decode(bytes),path);
      if(!row||Array.isArray(row)||typeof row!=='object') throw Error('Invalid row: '+path);
      if(categories.includes(kind)&&(!row.name||typeof row.name!=='string'||row.id==null))
        throw Error('Missing name or ID: '+path);
      rows.push({row,file:path.split('/').pop().replace(/\.json$/,'')});
    }
    records.set(kind,rows.sort((a,b)=>String(a.row.name??a.file).localeCompare(String(b.row.name??b.file),'en')));
  }
  return {manifest,records};
}
export async function inspectExport(files) {
  const local=new Map();
  for(const file of files) {
    const path=relative(file);
    if(!path) continue;
    if(local.has(path)) throw Error('Duplicate file: '+path);
    local.set(path,file);
  }
  const manifest=local.get('manifest.json');
  if(!manifest||manifest.size>maxSize) throw Error('Missing or invalid manifest.json');
  return inspect(json(await manifest.text(),'manifest.json'),async path=>{
    const f=local.get(path);
    if(!f) throw Error('Missing file: '+path);
    if(f.size>maxSize) throw Error('File is too large: '+path);
    return f.arrayBuffer();
  });
}
export async function inspectBundle(bundle) {
  if(!bundle||bundle.size>maxSize) throw Error('The local bundle must be smaller than 32 MiB.');
  const parsed=json(await bundle.text(),'bundle');
  if(!parsed?.manifest||!parsed.files||typeof parsed.files!=='object'||Array.isArray(parsed.files))
    throw Error('This is not a Leyra test bundle.');
  return inspect(parsed.manifest,path=>{
    const raw=Object.hasOwn(parsed.files,path)&&parsed.files[path];
    if(typeof raw!=='string') throw Error('Missing file: '+path);
    return new TextEncoder().encode(raw);
  });
}
