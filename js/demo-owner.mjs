// Dev-only fixtures. This module has no network client and never issues tokens.
export const demoOwner = Object.freeze({ id:'00000000-0000-4000-8000-000000000001', name:'Akame', username:'akame' });
export const demoStorageKey = 'leyra-dev.owner-demo.v1';
export const demoUid = '700000001';
const exampleId = 'p-00000000000000000000000000000001';
const buildId = 'b-demo-vodyanitsa';
const archivedId = 'b-demo-archived';
const sampleSnapshotId = 's-demo-snapshot';
const portrait = 'https://enka.network/ui/UI_AvatarIcon_Vodyanitsa.png';
const build = {id:buildId,playerId:exampleId,uid:demoUid,playerName:'Mira Vale [Demo]',name:'Vodyanitsa',characterId:'c-10000140',element:'Hydro',portrait,level:90,constellations:0,weaponType:'Catalyst',weapon:{itemId:14406,name:'Prototype Amber',icon:'https://enka.network/ui/UI_EquipIcon_Catalyst_Proto.png',level:90,refinement:5},stats:[['HP',34000],['ATK',1076],['DEF',735],['CRIT Rate','28%'],['CRIT DMG','83%'],['Energy Recharge','175%']],talents:[['Normal Attack',1,null,0],['Elemental Skill',8,null,1],['Elemental Burst',8,null,2]],artifacts:{},setBonuses:[]};
const refreshDemoBuild = {...build,id:'b-demo-new-kaeya',name:'Kaeya',characterId:'c-10000015',element:'Cryo',
  portrait:'https://enka.network/ui/UI_AvatarIcon_Kaeya.png',weaponType:'Sword',weapon:{
    itemId:11401,name:'Favonius Sword',icon:'https://enka.network/ui/UI_EquipIcon_Sword_Zephyrus.png',level:90,refinement:5,
  },stats:[['HP',18500],['ATK',1540],['Energy Recharge','190%']]};
// A ranked character, so the leaderboard comparison under the Build Card can be checked on the demo profile.
const furinaBuild = {...build,id:'b-demo-furina',name:'Furina',characterId:'c-10000089',element:'Hydro',portrait:'https://enka.network/ui/UI_AvatarIcon_Furina.png',artwork:'https://enka.network/ui/UI_Gacha_AvatarImg_Furina.png',
  constellations:2,weaponType:'Sword',weapon:{itemId:11513,name:'Splendor of Tranquil Waters',icon:'https://enka.network/ui/UI_EquipIcon_Sword_Regalis_Awaken.png',level:90,refinement:1},
  talents:[['Normal Attack',1,null,0],['Elemental Skill',11,null,1],['Elemental Burst',10,null,2]],
  stats:[["Max HP", 38012], ["ATK", 1230], ["DEF", 812], ["Elemental Mastery", 103], ["Energy Recharge", "123.3%"], ["CRIT Rate", "82.1%"], ["CRIT DMG", "235.3%"], ["Hydro DMG Bonus", "0%"]],
  artifacts:{"Flower": {"setId": 15032, "name": "Flower", "icon": "https://enka.network/ui/UI_RelicIcon_15032_4.png", "rarity": 5, "level": 20, "mainStat": "HP 4780", "substats": [["CRIT Rate", "6.6%"], ["CRIT DMG", "27.2%"], ["Energy Recharge", "11.0%"], ["DEF", "5.8%"]]}, "Plume": {"setId": 15032, "name": "Plume", "icon": "https://enka.network/ui/UI_RelicIcon_15032_2.png", "rarity": 5, "level": 20, "mainStat": "ATK 311", "substats": [["CRIT Rate", "3.5%"], ["CRIT DMG", "21.8%"], ["Elemental Mastery", 40], ["HP", "8.7%"]]}, "Sands": {"setId": 15032, "name": "Sands", "icon": "https://enka.network/ui/UI_RelicIcon_15032_5.png", "rarity": 5, "level": 20, "mainStat": "HP 46.6%", "substats": [["CRIT Rate", "6.2%"], ["CRIT DMG", "28.0%"], ["DEF", "10.9%"], ["ATK", 18]]}, "Goblet": {"setId": 15032, "name": "Goblet", "icon": "https://enka.network/ui/UI_RelicIcon_15032_1.png", "rarity": 5, "level": 20, "mainStat": "HP 46.6%", "substats": [["CRIT Rate", "10.5%"], ["CRIT DMG", "7.0%"], ["ATK", "10.5%"], ["Elemental Mastery", 63]]}, "Circlet": {"setId": 15032, "name": "Circlet", "icon": "https://enka.network/ui/UI_RelicIcon_15032_3.png", "rarity": 5, "level": 20, "mainStat": "CRIT Rate 31.1%", "substats": [["CRIT DMG", "13.2%"], ["Energy Recharge", "12.3%"], ["HP", "15.2%"], ["ATK", 33]]}}};
const furinaSummary = {id:furinaBuild.id,name:'Furina',characterId:furinaBuild.characterId,element:'Hydro',portrait:furinaBuild.portrait,level:90,constellations:2,current:true};
const buildSummary = (id,current) => ({id,name:build.name,characterId:build.characterId,element:'Hydro',portrait,level:90,constellations:0,current});
const joined = '2026-12-01T12:00:00Z';
const memberId = '00000000-0000-4000-8000-000000000002';
const newId = () => 'demo-' + globalThis.crypto.randomUUID();
const txt = (x, max = 180) => typeof x === 'string' ? x.trim().slice(0,max) : '';
const player = { id:exampleId, uid:demoUid, name:'Mira Vale [Demo]', display_name:'Mira Vale [Demo]', region:'europe', rank:60, adventure_rank:60, worldLevel:9, achievements:420, updated_at:joined, outcome:'success', current:0, retained:0, saved:0, builds:[], characters:[], showcase:[buildSummary(buildId,true),furinaSummary,buildSummary(archivedId,false)] };
const membership = { ...player, user_id:demoOwner.id, username:demoOwner.username, is_primary:true, primary:true, verified_at:joined, role:'Owner', published:true, retentionMode:'manual', retentionLimit:50, retainedBuilds:[archivedId] };
const clone = value => JSON.parse(JSON.stringify(value));
function baseline() {
  const profile = { id:demoOwner.id, userId:demoOwner.id, username:demoOwner.username, displayName:demoOwner.name, bio:'Fictional account for testing Leyra Dev.', isPublic:true, public:true, isOwner:true, role:'Owner', badges:[], featured:[], favoriteCharacters:[], accounts:[membership], linkedAccounts:[membership] };
  return { profile, linked:[membership], players:[player], flags:{}, maintenance:false, message:'Demo only. Changes stay in your browser.', testers:[], tickets:[], reports:[], saved:[{...build,id:sampleSnapshotId,savedName:'Example snapshot',public:false,updatedAt:joined}], archivedPrivate:false, archivedExists:true, audits:[], badges:[], rankings:[], announcements:[], users:[
    { id:demoOwner.id, username:demoOwner.username, display_name:demoOwner.name, role:'Owner', accounts:1, created_at:joined },
    { id:memberId, username:'demo-mira', display_name:'Mira Vale [Demo]', role:'Member', accounts:0, created_at:joined },
  ] };
}
function refusal(message='This action is not available in the local demo.', code='demo_unavailable') { return Object.assign(new Error(message), {code}); }
export function createDemoApi({storage, isActive=()=>false}={}) {
  let state = baseline();
  try { const raw=storage?.getItem(demoStorageKey); if(raw) {
    state={...state,...JSON.parse(raw)};
    if(state.profile?.displayName==='Demo Owner')state.profile.displayName=demoOwner.name;
    if(state.profile?.username==='demo_owner')state.profile.username=demoOwner.username;
    const owner=state.users.find(row=>row.id===demoOwner.id);
    if(owner){owner.display_name=demoOwner.name;owner.username=demoOwner.username;}
    const showcase=state.players.find(row=>row.id===exampleId)?.showcase;
    if(showcase && !showcase.some(row=>row.id===furinaSummary.id))showcase.splice(1,0,clone(furinaSummary));
  } } catch {}
  const persist = () => { try { storage?.setItem(demoStorageKey,JSON.stringify(state)); } catch {} };
  const reset = () => { state=baseline(); persist(); };
  const done = (data={}) => { persist(); return {ok:true,...clone(data)}; };
  const mustOwn = () => { if (!isActive()) throw refusal('Start the local demo first.', 'authentication_required'); };
  const page = (rows, o={}) => { const q=txt(o.query).toLowerCase(), off=Math.max(0,Number(o.offset)||0);
    const found=rows.filter(x => (!q||[x.id,x.uid,x.name,x.title,x.username,x.display_name,x.subject].some(y=>String(y??'').toLowerCase().includes(q))) &&
      (!o.filter || [x.role,x.status,x.visibility].includes(o.filter)) &&
      (!o.userStatus || (o.userStatus==='Suspended'?x.suspended:!x.suspended)));
    return {rows:clone(found.slice(off,off+21)),total:found.length,hasMore:found.length>off+20};
  };
  const ticket = id => state.tickets.find(x=>x.id===id);
  const ownProfile = () => ({...state.profile, isOwner:isActive(), accounts:state.linked, linkedAccounts:state.linked});
  function audit(action,id) { state.audits.unshift({ id:newId(), action, target_id:txt(id), actor_name:demoOwner.name, created_at:new Date().toISOString() }); }
  function admin(o) {
    mustOwn();
    const {operation,section,id}=o;
    if(section==='access')return {role:'Owner',name:demoOwner.name,username:demoOwner.username};
    if(section==='dashboard')return {metrics:{'Demo accounts':state.users.length,'Demo showcases':state.players.length},imports:[],recentUsers:clone(state.users),recentActivity:clone(state.audits.slice(0,5))};
    if(section==='system')return {flags:clone(state.flags),maintenance:state.maintenance,message:state.message};
    if(section==='beta') {
      if(operation==='read')return {testers:clone(state.testers)};
      const who=txt(o.account,24);
      if(!['grant','revoke'].includes(operation)||!who)throw refusal();
      state.testers=state.testers.filter(x=>x!==who); if(operation==='grant')state.testers.push(who);
      audit('beta-'+operation,who);return done({testers:state.testers});
    }
    if(section==='discord') {
      if(operation==='read')return {url:''};
      if(operation==='webhook-read')return {configured:false};
      throw refusal('External Discord integrations are disabled in this demo.');
    }
    if(section==='game') {
      if(operation==='read')return {rows:[],jobs:[],releases:[],history:[],configuration:{},status:'demo'};
      throw refusal('External game synchronisation is disabled in this demo.');
    }
    if(section==='builds')return page(state.saved,o);
    if(section==='ticket') { const found=ticket(id);if(found)return clone(found);throw refusal('Demo ticket not found.','not_found'); }
    if(section==='announcements' && operation==='save') {
      const row={...(state.announcements.find(x=>x.id===id)??{}),id:id||newId(),title:txt(o.title,120),body:txt(o.body||o.message,6000),status:txt(o.status,24)||'Draft',pinned:o.pinned==='on'||o.pinned===true,updated_at:new Date().toISOString()};
      state.announcements=[row,...state.announcements.filter(x=>x.id!==row.id)]; audit('announcement-save',row.id);return done({announcement:row});
    }
    if(section==='rankings') {
      const row=state.rankings.find(x=>x.slug===o.slug);
      if(operation==='get')return {row:clone(row??null)};
      if(operation==='versions')return {rows:[]};
      if(operation==='save') {
        const profile={slug:txt(o.slug,80),character:txt(o.character,80),mode:txt(o.mode,80),status:txt(o.status,30),profile:clone(o.profile??{}),version:(row?.version??0)+1};
        if(!profile.slug)throw refusal('A demo ranking needs a slug.');
        state.rankings=[profile,...state.rankings.filter(x=>x.slug!==profile.slug)];audit('ranking-save',profile.slug);return done({row:profile,version:profile.version});
      }
    }
    if(operation==='change') {
      const {change,value}=o;
      if(change==='feature') state.flags[txt(o.feature||id,80)]=Boolean(o.enabled);
      else if(change==='maintenance') { state.maintenance=value==='true';state.message=txt(o.message,240); }
      else if(['role','suspend','restore','moderate','delete-account','account-removal'].includes(change)) {
        const user=state.users.find(x=>x.id===id && x.role!=='Owner');
        if(!user)throw refusal('The demo Owner is protected.');
        if(change==='role' && ['Member','Supporter','Developer'].includes(value))user.role=value;
        else if(change==='suspend')user.suspended=true;
        else if(change==='restore')user.suspended=false;
        else if(change==='moderate')user.display_name='Demo Member';
        else if(['delete-account','account-removal'].includes(change))state.users=state.users.filter(x=>x.id!==id);
        else throw refusal('Choose a supported demo role.');
      } else if(['delete-uid-profile','ban-uid-profile','approve-removal'].includes(change)) { state.players=state.players.filter(x=>x.id!==id);state.linked=state.linked.filter(x=>x.id!==id); }
      else if(['unlink','revoke'].includes(change))state.linked=state.linked.filter(x=>x.id!==id);
      else if(change==='manual-refresh') {const found=state.players.find(x=>x.id===id);if(!found)throw refusal();found.updated_at=new Date().toISOString();}
      else if(change==='ticket-update' && ticket(id))ticket(id).status=txt(value,24);
      else if(['ticket-note','ticket-reply'].includes(change) && ticket(id))ticket(id).messages.push({message:txt(o.message||o.note,1600),author:demoOwner.name,created_at:new Date().toISOString()});
      else if(change==='report-review'){const found=state.reports.find(x=>x.id===id);if(!found)throw refusal();found.status=txt(value,24);}
      else throw refusal();
      audit(change,id); return done();
    }
    const lists={users:state.users,roles:state.users,linked:state.linked,data:state.players,reports:state.reports,support:state.tickets,audit:state.audits,announcements:state.announcements,rankings:state.rankings,badges:state.badges};
    if ((operation==='read'||operation==='list') && Object.hasOwn(lists,section)) return page(lists[section],o);
    throw refusal();
  }
  async function api(action,o={}) {
    const {operation,id,uid}=o;
    switch(action) {
      case 'availability': return {flags:{...state.flags},session:isActive(),role:isActive()?'Owner':null,maintenance:false,betaMode:false,suspended:false};
      case 'discord-invite':return {url:''};
      case 'announcements':return page(state.announcements.filter(x=>/^(published|public)$/i.test(x.status)),o);
      case 'admin':return admin(o);
      case 'players':return page(state.players,o);
      case 'profile': { const p=state.players.find(x=>x.id===id || x.uid===String(uid??id));if(p)return clone({...p,showcase:p.showcase.filter(row=>row.current || state.archivedExists && (!state.archivedPrivate || isActive())).map(row=>({...row,private:!row.current&&state.archivedPrivate,visibility:!row.current&&state.archivedPrivate?'private':'public'}))});throw refusal('This demo only uses fictional showcases. Try '+demoUid+'.','not_found'); }
      case 'import': mustOwn();if(String(uid)!==demoUid)throw refusal('Only fictional demo UID '+demoUid+' can be imported here.','profile_not_found');if(!state.players.some(x=>x.id===exampleId))state.players.push(clone(player));return done({id:exampleId,uid:demoUid});
      case 'refresh': {
        mustOwn();
        const index = state.players.findIndex(row => row.id === id && id === exampleId);
        if (index < 0) throw refusal('This fictional showcase is not available.','not_found');
        const previous = state.players[index];
        const stamp = new Date().toISOString();
        const player = {...previous,updatedAt:stamp,updated_at:stamp};
        const buildChanges = [];
        if (!player.showcase.some(row => row.id === refreshDemoBuild.id)) {
          player.showcase = [...player.showcase.map(row => row.id === buildId ? {...row,constellations:1} : row),
            {id:refreshDemoBuild.id,name:refreshDemoBuild.name,characterId:refreshDemoBuild.characterId,
              element:refreshDemoBuild.element,portrait:refreshDemoBuild.portrait,level:90,constellations:0,current:true}];
          buildChanges.push({id:buildId,kind:'updated'},{id:refreshDemoBuild.id,kind:'new'});
        }
        state.players = state.players.map((row,i) => i === index ? player : row);
        return done({id,buildChanges});
      }
      case 'build': {
        const showcase = state.players.find(row => row.id === exampleId)?.showcase;
        if (id === furinaBuild.id) return clone(furinaBuild);
        if (id === refreshDemoBuild.id && showcase?.some(row => row.id === id)) return clone(refreshDemoBuild);
        if(id===buildId || id===archivedId && state.archivedExists && (!state.archivedPrivate||isActive()))
          return clone({...build,id,constellations:id === buildId ? showcase?.find(row => row.id === id)?.constellations ?? 0 : 0,public:id===buildId||!state.archivedPrivate});
        throw refusal('This fictional build is not available.','not_found');
      }
      case 'showcase-endgame':return {};
      case 'rankings':return {rows:[],boards:[]};
      case 'leaderboard':return {rows:[]};
      case 'achievements':
        if(operation==='catalogue')return {groups:[{id:'demo',name:'Demo Achievements'}],achievements:[{id:900001,group:'demo',name:'First Steps',description:'Toggle an example achievement in Leyra Dev.',primogems:5}]};
        if(operation==='read')return {completed:[],rows:[]};
        throw refusal('Use the browser-only achievement tracker.');
      case 'user':
        if(operation==='get')return {profile:clone(ownProfile())};
        mustOwn();
        if(['me','initialize','options','availability'].includes(operation))return {profile:clone(ownProfile()),characters:[],builds:[],available:true};
        if(operation==='patch') {
          for(const [k,max] of Object.entries({username:24,displayName:48,bio:320}))if(typeof o[k]==='string')state.profile[k]=txt(o[k],max);
          for(const k of ['public','isPublic','showAccounts','showFeatured'])if(typeof o[k]==='boolean')state.profile[k]=o[k];
          return done({profile:ownProfile()});
        }
        throw refusal();
      case 'account':
        if(operation==='state')return {accounts:isActive()?clone(state.linked):[],linkedAccounts:isActive()?clone(state.linked):[],owned:isActive()?clone(state.linked):[]};
        mustOwn();
        if(operation==='primary'){const found=state.linked.find(x=>x.id===id);if(!found)throw refusal();state.linked.forEach(x=>{x.primary=x.is_primary=x.id===id;});return done();}
        if(['unlink','remove'].includes(operation)){state.linked=state.linked.filter(x=>x.id!==id&&String(x.uid)!==String(uid));return done();}
        if(['verify','link'].includes(operation)&&String(uid)===demoUid){state.linked=[clone(membership)];return done({id:exampleId,uid:demoUid,verified:true});}
        if(['retention','retention-mode','set-retention'].includes(operation) && state.linked[0] && ['manual','automatic'].includes(o.mode||o.retentionMode)) {
          state.linked[0].retentionMode=o.mode||o.retentionMode;return done({mode:state.linked[0].retentionMode});
        }
        if(operation==='retain-build' && id===exampleId && [buildId,archivedId].includes(o.build) && state.linked[0]){
          state.linked[0].retainedBuilds=[...new Set([...state.linked[0].retainedBuilds,o.build])];return done({retained:true});
        }
        if(operation==='export')return {demo:true,profile:clone(ownProfile()),accounts:clone(state.linked)};
        throw refusal('Real account verification, removal and cloud operations are disabled in the demo.');
      case 'saved': {
        const key=o.build||id;
        const row=state.saved.find(x=>x.id===key && (x.public||isActive()));
        if(operation==='list')return {builds:clone(state.saved.filter(x=>x.public||isActive())),canManage:isActive()};
        if(operation==='get'){if(row)return clone(row);throw refusal('Demo snapshot unavailable.','not_found');}
        mustOwn();
        if(!row)throw refusal('Demo snapshot unavailable.','not_found');
        if(operation==='delete'){state.saved=state.saved.filter(x=>x.id!==key);return done();}
        if(operation==='rename'){row.savedName=txt(o.name,60);return done({build:row});}
        if(operation==='visibility'){row.public=o.public===true;return done({build:row});}
        throw refusal();
      }
      case 'archive-build':
        mustOwn();
        if(operation==='list')return {rows:state.archivedExists?[{id:archivedId,private:state.archivedPrivate}]:[],builds:[],canManage:true};
        if((o.build||id)!==archivedId)throw refusal('Only the archived demo build can be changed.');
        if(['delete','remove'].includes(operation)){state.archivedExists=false;return done();}
        if(['visibility','private','public'].includes(operation)){state.archivedPrivate=operation==='private'||operation==='visibility'&&o.public!==true;return done();}
        throw refusal();
      case 'support':
        mustOwn();
        if(operation==='list')return page(state.tickets,o);
        if(operation==='create'){const row={id:newId(),subject:txt(o.subject,120),category:txt(o.category,80),status:'Open',message:txt(o.message,1600),messages:[],created_at:new Date().toISOString()};row.messages.push({message:row.message,author:demoOwner.name,created_at:row.created_at});state.tickets.unshift(row);return done({id:row.id,ticket:row});}
        if(operation==='get'&&ticket(id))return clone(ticket(id));
        if(operation==='reply'&&ticket(id)){ticket(id).messages.push({message:txt(o.message,1600),author:demoOwner.name,created_at:new Date().toISOString()});return done({ticket:ticket(id)});}
        throw refusal();
      case 'report':mustOwn();state.reports.unshift({id:newId(),target:txt(o.username),category:txt(o.category),status:'Open',created_at:new Date().toISOString()});return done();
      default: throw refusal();
    }
  }
  return {api,reset};
}
