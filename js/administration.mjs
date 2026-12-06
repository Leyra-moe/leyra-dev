import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';
import { listSkeleton } from './skeleton.mjs?v=20261206.console-fast-tabs';
import { connectGameAdmin } from './game-admin.mjs?v=20261206.public-placement';
import { connectAnnouncementsAdmin } from './announcement-admin.mjs?v=20261206.public-placement';
import { connectLeaderboardAdmin } from './leaderboard-admin.mjs?v=20261206.public-placement';
import { escapeText as e } from './views.mjs?v=20261206.public-placement';
import { isGameAsset } from './game.mjs';
import { maskedUid } from './data.mjs?v=20261205.alpha-031';
import { regions, regionLabel } from './regions.mjs';

import { icon } from './icons.mjs?v=20261205.achievement-checklist';

// Display order only. This catalogue does not grant or assign permissions.
const displayRoleHierarchy = Object.freeze(['Owner','Developer','Supporter','Member']);
const sections = { dashboard:'Dashboard',users:'User Management',roles:'Roles & Permissions',
  data:'Showcase Profiles',reports:'Reports',support:'Support',announcements:'Announcements',leaderboards:'Leaderboards',game:'Game Data',audit:'Audit Logs',system:'System Settings' };
const sectionAppearance = {
  dashboard: ['nav-tiers','Review recent activity and system health.'],
  users: ['users','Find Leyra accounts and review their linked profiles.'],
  roles: ['shield','Review account roles and administrative permissions.'],
  data: ['builds','Manage Genshin UID showcases and linked build data.'],
  reports: ['notes','Review and resolve submitted reports.'],
  support: ['heart','Find support conversations and requests.'],
  announcements: ['notes','Manage Leyra announcements.'],
  leaderboards: ['nav-podium','Create rankings and tune how builds are scored.'],
  game: ['nav-book','Review and synchronize the game catalogue.'],
  audit: ['clock','Review recorded administrative actions.'],
  system: ['energy','Manage maintenance and available features.'],
};
const features = {
  registrations:['New account registrations','Allow new Discord accounts to register.'],
  imports:['Profile imports','Allow manual imports of public Genshin profiles.'],
  refresh:['Manual profile refresh','Allow updates within the existing Enka cooldown.'],
  verification:['Genshin account verification','Allow ownership challenges and verification.'],
  profiles:['Public Leyra profiles','Allow visitors to open public Leyra profile links.'],
  saved:['Saved Builds','Allow access to named build snapshots.'],
  cv:['Personal CV Ranking','Show the personal CV ranking computed from individual builds.'],
  leaderboards:['Global Leaderboards','Global cross-player rankings.',true],
  reports:['Reports','Allow users to report public profiles.'],
  support:['Support','Allow new support tickets and user replies.'],
  autoRefresh:['Automatic profile refresh','Scheduled upstream profile updates.',true],
  wishTracker:['Wish Tracker','Genshin wish history.',true],
  guides:['Character Guides','Character guide pages.',true],
};
const reportStates = ['Open','Under Review','Resolved','Dismissed'];
const ticketStates = ['Open','In Progress','Awaiting User Response','Resolved','Closed'];
const reportCategories = ['Username','Profile picture','Banner','Biography','Impersonation','Genshin ownership','Other'];
const ticketCategories = ['General Question','Account Issues','Genshin Verification','Import Issues','Bug Report','Privacy & Data Removal','Other'];
const date = value => value ? new Date(value).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}) : 'Unavailable';
const options = choices => choices.map(value => {
  const [key,label] = Array.isArray(value) ? value : [value,value];
  return `<option value="${e(key)}">${e(label)}</option>`;
}).join('');
const picker = (name,label,choices) => `<label>${label}<select name="${name}">${options(choices)}</select></label>`;
const textArea = (label,max=1000,required=true) => `<label>${label}<textarea name="message" rows="3" maxlength="${max}"${required?' required':''}></textarea></label>`;
const link = (route,id,label) => id ? `<a href="#${route}/${encodeURIComponent(id)}">${e(label)}</a>` : '';
const avatar = source => isGameAsset(source) || /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(source ?? '')
  ? `<img class="avatar" src="${e(source)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : '';
const button = (operation,id,label,value) => `<button type="button" class="button" data-operation="${operation}" data-id="${e(id)}"
  ${value !== undefined ? `data-value="${e(value)}"` : ''}>${label}</button>`;
const empty = label => `<p class="feedback">${label}</p>`;
const formatOutcome = value => value ? String(value).replaceAll('_',' ') : 'Unavailable';

function panel(title,content) {
  return `<section class="panel details admin-card"><h3>${e(title)}</h3>${content}</section>`;
}
function overviewLayout(metrics, links, sidebar) {
  return `<div class="admin-overview-metrics admin-metrics">${metrics}</div>
    <div class="admin-overview-layout">
      <section class="admin-overview-section" aria-labelledby="admin-overview-shortcuts">
        <h3 id="admin-overview-shortcuts">Workspace shortcuts</h3>${links}
      </section>
      <aside class="admin-overview-section" aria-labelledby="admin-overview-activity">
        <h3 id="admin-overview-activity">Activity &amp; status</h3><div class="admin-overview-activity">${sidebar}</div>
      </aside>
    </div>`;
}

function dashboard(data,owner) {
  const metrics = Object.entries(data.metrics).map(([label,count])=>panel(label,`<strong>${e(count)}</strong>`)).join('');
  const activity = panel('System health',`<p>Supabase · Connected</p>
    <p>Enka · ${data.enkaPause ? 'Cooldown until '+date(data.enkaPause) : data.imports.length ? 'Latest recorded attempt: '+e(formatOutcome(data.imports[0].outcome)) : 'Unavailable'}</p>
    <p>Last successful synchronization · ${date(data.lastSync)}</p>`) +
    panel('Recent registrations',data.recentUsers.map(x=>`<p>${e(x.display_name??x.username??'Profile pending')} · ${date(x.created_at)}</p>`).join('') || empty('No registrations.')) +
    panel('Recent administration',data.recentActivity.map(x=>`<p>${e(x.action)} · ${date(x.created_at)}</p>`).join('') || empty('No activity recorded.')) +
    panel('Recent import attempts',data.imports.map(x=>`<p>${link('players',x.profile_id,formatOutcome(x.outcome))} · ${date(x.created_at)}</p>`).join('') || empty('Import history unavailable.'));
  return overviewLayout(metrics,quickAdminLinks(false,owner),activity);
}
function system(data) {
  return panel('Maintenance Mode',`<p>${data.maintenance?'Enabled':'Disabled'} · ${e(data.message)}</p>
    ${button('maintenance','maintenance',data.maintenance?'Disable maintenance':'Enable maintenance',String(!data.maintenance))}`) +
    `<div class="admin-columns">${Object.entries(features).map(([key,[label,summary,locked]]) => panel(label,
      `<p>${summary}</p><p>${key==='leaderboards' ? 'Disabled' : locked ? 'Not Implemented' : data.flags[key] ? 'Enabled' : 'Disabled'}</p>
      ${locked ? '' : button('feature',key,data.flags[key]?'Disable':'Enable',String(!data.flags[key]))}`)).join('')}</div>`;
}

const canManageAccount = (actorRole, targetRole) => targetRole !== 'Owner' && (actorRole === 'Owner' || targetRole === 'Member');

function row(section,x,role,linksOpen=false) {
  const owner = role==='Owner';
  const canManage = canManageAccount(role, x.role);
  if (section==='users' || section==='roles') {
    const linkedAccounts = section==='users'
      ? `<details class="admin-user-links" data-user-links="${e(x.id)}"${linksOpen?' open':''}>
          <summary>Linked Genshin accounts (${e(x.accounts)})</summary><div data-linked-results></div></details>`
      : '';
    const cloudWishes = section==='users' && owner && canManage
      ? `<details class="admin-user-links">
          <summary>Cloud Wish history</summary>
          <div>
            <p>Cloud storage is not available yet. This action will only affect wishes stored on Leyra.org, never local browser history.</p>
            <button type="button" class="button destructive" disabled>Delete cloud wishes</button>
          </div>
        </details>`
      : '';
    const display=x.display_name??x.username??'Profile pending';
    return `<article class="panel details admin-card admin-person-card">
      <button class="admin-person-heading admin-profile-trigger" type="button" aria-haspopup="dialog" data-console-user="${e(x.id)}">
        ${profilePortrait(display,x.avatar)}
        <span class="admin-person-name"><strong>${e(display)}</strong><small>@${e(x.username??'unknown')}</small></span>
        <span class="admin-person-status" data-status="${x.suspended?'suspended':'active'}">${x.suspended?'Suspended':'Active'}</span>
      </button>
      <div class="admin-person-meta"><span class="admin-person-role">${icon('shield',14)} ${e(x.role)}</span>
        <span>${icon('builds',14)} ${e(x.accounts)} verified accounts</span></div>
      <p>Joined ${date(x.created_at)}${x.suspended&&x.expires_at?' · Until '+date(x.expires_at):''}</p>
      ${linkedAccounts}${cloudWishes}</article>`;
  }

  if (section==='linked' || section==='data') {
    const permitted = section==='data' || canManage;
    return panel(x.display_name??'Showcase unavailable',`<div class="admin-row-avatar">${avatar(x.avatar)}
      <p>${maskedUid(x.last_four)} · ${e(regionLabel(x.region))}${section==='linked'?' · AR '+e(x.adventure_rank):''}</p></div>
      <p>Last update · ${date(x.updated_at)}</p>
      ${section==='linked'? `<p>Verified · ${date(x.verified_at)}${x.is_primary?' · Primary':''} · ${link('users',x.username,x.username??'Leyra profile')}</p>`
       : `<p>Current ${x.current} · Retained ${x.retained} · Public saved ${x.saved}</p><p>Refresh available · ${date(x.refresh_after)} · Last attempt: ${e(formatOutcome(x.outcome))}</p>`}
      <div class="actions">${x.updated_at ? link('players',x.id,'Open showcase') : ''}
      ${section==='data'?button('view-builds',x.id,'View builds')+button('manage-links',x.id,'Manage linked accounts')+
        '<button type="button" class="button" disabled title="Showcase visibility is not available yet">Hide public showcase</button>'+button('delete-uid-profile',x.id,'Delete UID profile')+button('ban-uid-profile',x.id,'Ban UID profile'):''}
      ${permitted && x.updated_at?button('manual-refresh',x.id,'Manual refresh'):''}
      ${section==='linked'&&canManage?button('revoke',x.id,'Revoke verification')+button('unlink',x.id,'Remove linked account')+
        `<a href="#admin/reports?query=${encodeURIComponent(x.user_id)}">Ownership reports</a>`:''}
      ${x.removal&&permitted?button('approve-removal',x.id,'Approve removal')+button('dismiss-removal',x.id,'Dismiss request'):''}</div>`);
  }
  if(section==='reports') return panel(x.category,`<p>${e(x.display_name??x.username)} · ${e(x.status)} · ${date(x.created_at)}</p>
    <p class="admin-message">${e(x.message)}</p>${x.notes?`<p class="admin-message">Internal note · ${e(x.notes)}</p>`:''}
    <p>Assigned · ${e(x.assigned??'Unassigned')}</p><div class="actions">${link('users',x.username,'View profile')}
    <a href="#admin/users?query=${encodeURIComponent(x.target)}">Review account</a>${button('report-review',x.id,'Review report',x.status)}</div>`);
  if(section==='own-support') return panel(x.subject,`<p>${e(x.category)} · ${e(x.status)} · ${date(x.created_at)}</p>
    ${x.latest_reply ? `<p class="admin-message">${e(x.latest_reply)}</p>` : ''}<p>Last reply · ${date(x.updated_at)}</p>
    <div class="actions">${button('view-ticket',x.id,'Open ticket')}</div>`);
  if(section==='support') return panel(x.subject,`<p>${e(x.category)} · ${e(x.status)} · ${date(x.created_at)}</p>
    <p class="admin-message">${e(x.latest_reply)}</p><p>Last reply · ${date(x.updated_at)} · Assigned ${e(x.assigned??'Unassigned')}</p>
    <div class="actions">${button('view-ticket',x.id,'Open ticket')}${button('ticket-update',x.id,'Update ticket',x.status)}</div>`);
  return panel(x.action,`<p>${date(x.created_at)} · ${e(x.administrator??x.actor??'Former administrator')} · ${e(x.target)}</p>
    <p class="admin-message">${e(x.reason)}</p><p>${e(x.previous ? JSON.stringify(x.previous) : '—')} → ${e(x.next ? JSON.stringify(x.next) : '—')}</p>`);
}
const filters = {
  users:['Member','Developer','Owner','Suspended'],roles:['Member','Developer','Owner'],
  data:[...Object.entries(regions).filter(([id])=>id!=='global'),'Removal requests'],reports:reportStates,support:ticketStates,
};

function confirmCloudWishDeletion(root,{name,uid,preview=false},remove) {
  const title=preview?'Delete cloud wishes? · Preview':'Delete cloud wishes?';
  const fields=`<p><strong>${e(name)}</strong> · UID <strong>${e(uid)}</strong></p>
    <p>This permanently removes the selected UID’s Wish history stored on Leyra.org. Local browser history and other UIDs are not affected.</p>
    ${preview?'<p>This is a demo. No data will be deleted.</p>':
      `<label>Type the UID to confirm<input name="confirmation" inputmode="numeric" autocomplete="off" maxlength="10" required></label>`}`;
  const form=openForm(root,title,fields,async data=>{
    if(preview)return;
    if(data.confirmation!==uid)throw new Error('Type the selected UID exactly.');
    await remove(data.confirmation);
  });
  const button=form.querySelector('button[type="submit"]');
  button.textContent='Permanently delete cloud wishes';
  button.classList.remove('primary');
  button.classList.add('destructive');
  button.disabled=true;
  const input=form.elements.namedItem('confirmation');
  if(input)input.oninput=()=>{button.disabled=input.value!==uid;};
  return form;
}

function openForm(root,title,fields,submit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'admin-dialog';
  dialog.innerHTML = `<h2>${e(title)}</h2><form class="account-form">${fields}
    <p role="status"></p><div class="actions"><button type="submit" class="button primary">Submit</button>
    <button type="button" class="button" data-cancel>Cancel</button></div></form>`;
  root.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  const form=dialog.querySelector('form');
  form.onsubmit=async event=>{
    event.preventDefault();
    event.submitter.disabled=true;
    try {
      await submit(Object.fromEntries(new FormData(form)));
      if(dialog.open) dialog.close();
    } catch (error) { form.querySelector('[role=status]').textContent=error.message; }
    finally { event.submitter.disabled=false; }
  };
  dialog.showModal();
  return form;
}

function adminForm(root,trigger,sectionData,api,refresh) {
  const { operation:change,id,value }=trigger.dataset;
  const assignment=picker('assigned','Assignment',[['keep','Keep assignment'],['me','Assign to me'],['none','Unassign'],...(sectionData.staff ?? [])]);
  let fields='';
  if (change==='unlink') fields='<p>The Genshin account will be unlinked and lose its verified badge. Its public showcase and imported builds will stay available.</p>';
  if (change==='delete-uid-profile') fields='<p>This permanently deletes the public UID profile and its automatic and saved builds. The UID may be imported again.</p><label>Type DELETE<input name="deleteConfirmation" pattern="DELETE" required></label>';
  if (change==='ban-uid-profile') fields='<p>This deletes the UID profile and its builds and blocks future imports and restoration.</p><label>Type BAN<input name="deleteConfirmation" pattern="BAN" required></label>';
  if (change==='account-removal') fields='<p>The account holder requested deletion. Processing the request permanently deletes the account and follows their showcase-removal choice.</p>';
  if (change==='restore') fields='<p>Lift this account’s Leyra suspension? This does not change Genshin UID bans or Wish data.</p>';
  if (change==='suspend') fields='<label>Expiration (optional, local time)<input type="datetime-local" name="expiresAt"></label><p>Leave empty for a permanent suspension.</p>';
  if (change==='moderate') fields=picker('value','Field to reset',[['username','Username'],['displayName','Display name'],['picture','Profile picture'],['banner','Banner'],['bio','Biography']]);
  if (change==='report-review') fields=picker('value','Status',reportStates)+assignment+textArea('Internal note',1000,false);
  if (change==='ticket-update') fields=picker('value','Status',ticketStates)+assignment;
  if (['ticket-note','ticket-reply'].includes(change)) fields=textArea(change==='ticket-note'?'Private note':'Reply to user',1600);
  if (change==='maintenance') fields=`<label>Public message<textarea name="message" minlength="5" maxlength="240" required>${e(sectionData.message)}</textarea></label>`;
  const form=openForm(root,trigger.textContent,fields+
    '<label>Administrative reason<textarea name="reason" minlength="5" maxlength="320" required></textarea></label><label class="account-checkbox"><input type="checkbox" required>Confirm this action</label>',
    async data=>{
      if (data.assigned==='keep') delete data.assigned;
      else if (data.assigned==='none') data.assigned=null;
      if (data.expiresAt !== undefined) data.expiresAt=data.expiresAt?new Date(data.expiresAt).toISOString():null;
      if (data.message === '' && change === 'report-review') delete data.message;
      await api('admin',{operation:'change',change,id,value,feature:id,enabled:value==='true',...data,confirm:true});
      await refresh();
    });
  if (['report-review','ticket-update'].includes(change)) form.elements.value.value=value;
}

function messageList(ticket) {
  return `<p>${e(ticket.category)} · ${e(ticket.status)} · ${date(ticket.created_at)}</p>
    <ol class="admin-thread">${ticket.messages.map(m=>`<li><strong>${m.internal?'Internal note':m.staff?'Leyra Support':'User'}</strong>
      <time>${date(m.created_at)}</time><p class="admin-message">${e(m.message)}</p></li>`).join('')}</ol>`;
}

const adminGroups = [
  ['Overview',['dashboard']],['Accounts',['users','roles']],['Moderation',['reports','support']],
  ['Content',['data','announcements','leaderboards','game']],['System',['audit','system']],
];
const adminHref = (id,preview) => '#admin/'+id+(preview?'?view=preview':'');
function adminNavigation(section,preview,owner) {
  const groups = adminGroups.map(([label,ids])=>[label,ids.filter(id=>id!=='system'||owner||preview)]);
  const group = groups.find(([,ids])=>ids.includes(section)) ?? groups[0];
  return {groups,group};
}

function adminSwitcher(section,{preview=false,owner=false}={}) {
  const {groups,group}=adminNavigation(section,preview,owner);
  const tabs=groups.map(([label,ids])=>({key:label,title:label,to:adminHref(ids[0],preview)}));
  return sectionSwitch('Console',tabs,group[0],false,false,'console');
}

function adminSectionHeader(section,{preview=false,owner=false}={}) {
  const [glyph,description]=sectionAppearance[section];
  const {group}=adminNavigation(section,preview,owner);
  const tabs=group[1].map(id=>({key:id,title:sections[id],to:adminHref(id,preview)}));
  return `<header class="settings-section-heading admin-section-heading">
    <div class="admin-section-intro"><span class="settings-section-icon">${icon(glyph,22)}</span>
      <div><h2 id="admin-heading">${sections[section]}</h2><p>${description}</p></div></div>
    ${tabs.length>1 ? sectionSwitch(group[0],tabs,section,false,false,`console-sub console-sub-${tabs.length}`) : ''}
  </header>`;
}

function adminHeading(section,{preview=false,owner=false,name,role,accountAvatar}={}) {
  return `${adminSwitcher(section,{preview,owner})}<header class="admin-workspace-hero">
    <div><p class="admin-kicker">ADMIN WORKSPACE</p><h1>Leyra Console</h1>
      <p>${preview?'Dev preview only. All records are fictional and actions are disabled.':'Manage accounts, content and site settings in one workspace.'}</p></div>
    <div class="admin-workspace-identity">${avatar(accountAvatar)||`<span class="settings-section-icon">${icon('shield',20)}</span>`}
      <div><strong>${e(preview?'Dev preview':name??'Administrator')}</strong><span>${e(preview?'Read only':role)}</span></div></div>
    </header>`;
}
// Keep the navigation and hero mounted while replacing a single console panel.

export function consolePageSkeleton(section) {
  const shape = (size='') => '<span class="skeleton-shape '+size+'"></span>';
  const people = ['users','roles','linked','data'].includes(section);
  const rows = people
    ? '<div class="admin-user-grid">'+Array.from({length:6},()=>'<article class="admin-card admin-skeleton-card">'+shape('skeleton-short')+shape()+shape('skeleton-short')+'</article>').join('')+'</div>'
    : listSkeleton();
  return '<div class="console-skeleton-shell skeleton-shell" aria-hidden="true" inert>'+
    '<div class="console-skeleton-nav">'+Array.from({length:5},()=>shape()).join('')+'</div>'+
    '<div class="admin-workspace-hero"><div class="skeleton-copy">'+shape('skeleton-short')+shape('skeleton-title')+shape()+'</div></div>'+
    '<div class="settings-workspace admin-skeleton-content">'+shape('skeleton-short')+rows+'</div></div>';
}
const consoleAccess = new WeakMap();
export const consoleAccessTtl = 12_000;
function mountConsole(root, section, options, panel, reuse) {
  const mode = options.preview ? 'preview' : options.owner ? 'owner' : 'developer';
  const shell = root.querySelector(':scope > .admin-workspace-shell');
  for (const dialog of root.querySelectorAll(':scope > dialog')) {
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  if (!reuse || !shell || shell.dataset.consoleShell !== mode) {
    root.innerHTML = adminHeading(section, options) +
      '<div class="settings-redesign admin-redesign admin-workspace-shell" data-console-shell="' + mode + '">' + panel + '</div>';
    return;
  }
  const mainTab = adminNavigation(section, options.preview, options.owner).group[0];
  const nav = root.querySelector(':scope > .console-switch');
  for (const link of nav?.querySelectorAll('a') ?? []) {
    if (link.textContent.trim() === mainTab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const old = root.ownerDocument.activeElement;
  const wasSubtab = old && shell.contains(old) && old.matches('.admin-section-heading nav a');
  const label = wasSubtab ? old.textContent.trim() : null;
  shell.innerHTML = panel;
  if (label) {
    const next = [...shell.querySelectorAll('.admin-section-heading nav a')].find(link=>link.textContent.trim()===label)
      ?? nav?.querySelector('[aria-current]');
    next?.focus({preventScroll:true});
  }
}

function quickAdminLinks(preview=false,owner=false) {
  const links=['users','reports','support','data','announcements','audit',...(owner||preview?['system']:[])];
  return `<div class="admin-quick-grid" aria-label="Quick actions">${links.map(id=>
    `<a class="admin-quick-card" href="${adminHref(id,preview)}">${icon(sectionAppearance[id][0],18)}<strong>${sections[id]}</strong><span>${sectionAppearance[id][1]}</span></a>`).join('')}</div>`;
}
const demoAdminUsers = [
  {
    "name": "Mira Vale",
    "tag": "demo-mira",
    "role": "Member",
    "state": "Active",
    "accounts": 2
  },
  {
    "name": "Kael Orion",
    "tag": "demo-kael",
    "role": "Supporter",
    "state": "Active",
    "accounts": 1
  },
  {
    "name": "Nova Ash",
    "tag": "demo-nova",
    "role": "Developer",
    "state": "Active",
    "accounts": 0
  },
  {
    "name": "Ivy Sol",
    "tag": "demo-ivy",
    "role": "Owner",
    "state": "Active",
    "accounts": 1
  },
  {
    "name": "Ren Frost",
    "tag": "demo-ren",
    "role": "Member",
    "state": "Suspended",
    "accounts": 0
  },
  {
    "name": "Sora Finch",
    "tag": "demo-sora",
    "role": "Member",
    "state": "Active",
    "accounts": 3
  },
  {
    "name": "Eli Dawn",
    "tag": "demo-eli",
    "role": "Supporter",
    "state": "Active",
    "accounts": 2
  },
  {
    "name": "Lina Voss",
    "tag": "demo-lina",
    "role": "Member",
    "state": "Pending",
    "accounts": 0
  }
];
const demoPanels = {
  reports:['Example report','Open · Profile picture · Fictional case','Review report'],
  support:['Example ticket','Awaiting response · Import issue · Fictional case','Reply'],
  announcements:['Example announcement','Draft · Site update · Fictional content','Publish announcement'],
  game:['Game catalogue','Preview of character, weapon and artifact data management.','Synchronize catalogue'],
  audit:['Example audit entry','Demo owner · Reviewed a report · No actual event',''],
  system:['Maintenance mode','Preview of site-wide settings. Nothing can be changed here.','Toggle maintenance'],
};

function profilePortrait(name, source) {
  const initials=String(name??'').trim().split(/\s+/).slice(0,2).map(part=>part.charAt(0)).join('') || 'L';
  return avatar(source) || `<span class="admin-person-avatar" aria-hidden="true">${e(initials)}</span>`;
}

function consoleProfileActions(section,user,role) {
  const publicLink=user.is_public && user.username ? link('users',user.username,'Open public profile') : '';
  const review = `<a href="#admin/reports?query=${encodeURIComponent(user.id)}">View reports</a>`;
  const canManage=canManageAccount(role,user.role);
  const management=canManage
    ? (role==='Owner' && ['Member','Developer'].includes(user.role)
        ? button('role',user.id,user.role==='Member'?'Promote to Developer':'Revoke Developer',user.role==='Member'?'Developer':'Member') : '')+
      (section==='users' ? button(user.suspended?'restore':'suspend',user.id,user.suspended?'Lift suspension':'Suspend account')+
        button('moderate',user.id,'Moderate profile')+button('hide-profile',user.id,'Hide public profile') : '')
    : '';
  return {navigation:publicLink+review, management};
}

function openConsoleProfile(root,user,actions,{preview=false,onAction}={}) {
  const name=user.display_name??user.name??user.username??'Profile pending';
  const displayTag=user.username??user.tag??'unknown';
  const state=user.state??(user.suspended?'Suspended':'Active');
  const presentDate=value=>value&&Number.isFinite(Date.parse(value))?date(value):'Not available';
  const dialog=document.createElement('dialog');
  dialog.className='admin-dialog admin-profile-dialog';
  dialog.setAttribute('aria-labelledby','console-user-dialog-title');
  dialog.innerHTML=`<header class="admin-profile-dialog-header">
      ${profilePortrait(name,user.avatar)}
      <div><h2 id="console-user-dialog-title">${e(name)}</h2><p>@${e(displayTag)}</p>
        <div class="admin-profile-badges"><span>${e(user.role)}</span><span>${e(state)}</span></div></div>
      <button type="button" class="button admin-profile-close" aria-label="Close profile actions" data-console-profile-close autofocus>×</button>
    </header>
    <div class="admin-profile-dialog-body">
      ${preview?'<p class="admin-profile-preview-note">Fictional account and activity. Actions are shown for preview only.</p>':''}
      <dl class="admin-profile-facts"><div><dt>Registered</dt><dd>${e(presentDate(user.created_at))}</dd></div>
        <div><dt>Last seen</dt><dd>${e(presentDate(user.last_seen_at))}</dd></div></dl>
      <section><h3>Profile</h3><div class="admin-profile-actions">${actions.navigation||'<p>No public profile is available.</p>'}</div></section>
      <section><h3>Manage account</h3><div class="admin-profile-actions">${actions.management||'<p>No actions available for your role.</p>'}</div></section>
    </div>`;
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-console-profile-close]').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{
    const trigger=event.target.closest('button[data-operation],a[href]');
    if(!trigger||trigger.disabled||preview)return;
    if(trigger.tagName==='A'){dialog.close();return;}
    dialog.close();
    onAction?.(trigger);
  });
  root.append(dialog);
  dialog.showModal();
}

function demoConsoleUserCard(item) {
  return `<article class="panel details admin-card admin-person-card" data-tone="${e(item.role.toLowerCase())}">
    <button class="admin-person-heading admin-profile-trigger" type="button" aria-haspopup="dialog" data-demo-console-user="${e(item.tag)}">
      ${profilePortrait(item.name)}
      <span class="admin-person-name"><strong>${e(item.name)}</strong><small>@${e(item.tag)}</small></span>
      <span class="admin-person-status" data-status="${e(item.state.toLowerCase())}">${e(item.state)}</span>
    </button>
    <div class="admin-person-meta">
      <span class="admin-person-role">${icon('shield',14)} ${e(item.role)}</span>
      <span>${icon('builds',14)} ${item.accounts} linked ${item.accounts === 1 ? 'UID' : 'UIDs'}</span>
      <span class="admin-person-demo">Demo account</span>
    </div>
    <details class="admin-user-links admin-person-details">
      <summary>Cloud Wish history</summary>
      <div><p>No real Wish histories are loaded in this preview.</p>
        <div class="actions"><button type="button" class="button destructive" data-preview-cloud-delete="${e(item.tag)}">Preview delete dialog</button></div></div>
    </details>
    ${item.state==='Suspended'?'<div class="actions"><button type="button" class="button" disabled title="Preview only">Lift suspension</button></div>':''}
  </article>`;
}

function userRoleFilter(name,roles) {
  return `<fieldset class="admin-status-filter admin-role-filter" data-admin-role-filter><legend>Role</legend>
    <div>${[['','All roles'],...roles.map(role=>[role,role])].map(([value,label])=>
      `<label><input type="radio" name="${name}" value="${e(value)}"${value?'':' checked'}><span>${e(label)}</span></label>`).join('')}</div>
  </fieldset>`;
}

function userStatusFilter() {
  return `<fieldset class="admin-status-filter"><legend>Account status</legend>
    <div><label><input type="radio" name="userStatus" value="" checked><span>All accounts</span></label>
    <label><input type="radio" name="userStatus" value="Suspended"><span>Suspended</span></label></div>
  </fieldset>`;
}

function readUserFilter(form, roleName) {
  const suspended=form.elements.userStatus?.value==='Suspended';
  const role=form.elements[roleName];
  const fieldset=form.querySelector('[data-admin-role-filter]');
  if(fieldset)fieldset.disabled=suspended;
  return {query:form.elements.query.value.trim(),filter:suspended?'Suspended':role?.value||''};
}

const demoShowcases = [
  {name:'Mira’s showcase',tag:'demo-uid-a',region:'Europe',visibility:'Visible',builds:8},
  {name:'Kael’s showcase',tag:'demo-uid-b',region:'America',visibility:'Hidden',builds:5},
  {name:'Sora’s showcase',tag:'demo-uid-c',region:'Asia',visibility:'Visible',builds:11},
  {name:'Eli’s showcase',tag:'demo-uid-d',region:'Europe',visibility:'Visible',builds:3},
];

function demoShowcaseCard(item) {
  return `<article class="panel details admin-card admin-person-card">
    <header class="admin-person-heading">${profilePortrait(item.name)}
      <div><h3>${e(item.name)}</h3><span>${e(item.tag)} · ${e(item.region)}</span></div>
      <span class="admin-person-status" data-status="${item.visibility==='Hidden'?'pending':'active'}">${e(item.visibility)}</span>
    </header>
    <div class="admin-person-meta"><span>${icon('builds',14)} ${item.builds} example builds</span><span class="admin-person-demo">Demo showcase</span></div>
    <div class="actions">
      <button type="button" class="button" disabled>Open showcase</button>
      <button type="button" class="button" disabled>${item.visibility==='Hidden'?'Show publicly':'Hide public showcase'}</button>
    </div>
  </article>`;
}

function bindDemoShowcaseSearch(root) {
  const form=root.querySelector('[data-demo-showcase-filter]');
  const target=root.querySelector('[data-demo-showcase-results]');
  const render=()=>{
    const query=form.elements.query.value.trim().toLowerCase(), visibility=form.elements.visibility.value;
    target.innerHTML=demoShowcases.filter(item=>(!visibility||item.visibility===visibility)&&
      (!query||[item.name,item.tag,item.region].some(value=>value.toLowerCase().includes(query)))).map(demoShowcaseCard).join('') || empty('No examples match your search.');
  };
  form.addEventListener('input',render);
  form.onsubmit=event=>{event.preventDefault();render();};
  render();
}

export function showAdminPreview(root, route, {reuse=false} = {}) {
  const requested = String(route ?? '').split('?')[0];
  const section = Object.hasOwn(sections,requested) ? requested : 'dashboard';
  const content = section === 'users'
    ? `<form class="filters admin-search admin-user-filter" data-demo-admin-filter><label>Search <input name="query" type="search" placeholder="Search examples"></label>
        ${userRoleFilter('role',displayRoleHierarchy)}${userStatusFilter()}
      </form><div class="admin-user-grid" data-demo-admin-results aria-live="polite"></div>`
    : section === 'data'
      ? `<form class="filters admin-search admin-user-filter" data-demo-showcase-filter>
        <label>Search <input name="query" type="search" placeholder="Search showcase name or demo UID"></label>
        ${picker('visibility','Visibility',[['','All showcases'],'Visible','Hidden'])}
      </form><div class="admin-user-grid" data-demo-showcase-results aria-live="polite"></div>`
    : section === 'leaderboards'
      ? ''
    : section === 'roles'
      ? panel('Role order',`<p>${displayRoleHierarchy.join(' › ')}</p><p>Roles cannot be changed in the preview.</p>`)
    : section === 'dashboard'
      ? overviewLayout(
        [['Example accounts',demoAdminUsers.length],['Example reports','1'],['Example tickets','1']].map(([label,count])=>panel(label,`<strong>${count}</strong>`)).join(''),
        quickAdminLinks(true),
        panel('Preview session','<p>Read only · No live services are queried by this dashboard.</p>')+
        panel('Example activity','<p>Account · Example member created</p><p>Moderation · Example report opened</p><p>Support · Example import ticket received</p>')+
        panel('Cloud Wish history','<p>Cloud storage is not enabled. The admin controls are shown in User Management.</p>'))
      : panel(demoPanels[section][0],`<p>${demoPanels[section][1]}</p>${demoPanels[section][2]?`<button type="button" class="button" disabled>${demoPanels[section][2]}</button>`:''}`);
  mountConsole(root,section,{preview:true},`
      <section class="settings-workspace admin-main" aria-labelledby="admin-heading">
        ${adminSectionHeader(section,{preview:true})}
        <div class="admin-results">${content}</div>
      </section>`,reuse);
  if(section==='data'){bindDemoShowcaseSearch(root);return;}
  if(section==='leaderboards'){connectLeaderboardAdmin(root.querySelector('.admin-results'),{preview:true});return;}
  if(section!=='users')return;
  const form=root.querySelector('[data-demo-admin-filter]'),target=root.querySelector('[data-demo-admin-results]');
  const renderUsers=()=>{
    const {query,filter}=readUserFilter(form,'role');
    const searchTerm=query.toLowerCase();
    target.innerHTML=demoAdminUsers.filter(item=>(!filter||(filter==='Suspended'?item.state==='Suspended':item.role===filter))&&
      (!searchTerm||[item.name,item.tag].some(field=>field.toLowerCase().includes(searchTerm)))).map(demoConsoleUserCard).join('') || empty('No examples match your search.');
  };
  target.addEventListener('click',event=>{
    const open=event.target.closest('[data-demo-console-user]');
    if(open){
      const index=demoAdminUsers.findIndex(row=>row.tag===open.dataset.demoConsoleUser);
      if(index<0)return;
      const item=demoAdminUsers[index];
      const fakeProfile={...item,created_at:new Date(Date.UTC(2026,10,4+index,13)).toISOString(),
        last_seen_at:item.state==='Pending'?null:new Date(Date.UTC(2026,11,5-index%4,19)).toISOString()};
      const disabled=label=>`<button type="button" class="button" disabled>${label}</button>`;
      openConsoleProfile(root,fakeProfile,{navigation:disabled('Open public profile')+disabled('View reports'),
        management:disabled('Change role')+disabled(item.state==='Suspended'?'Lift suspension':'Suspend account')+disabled('Moderate profile')},{preview:true});
      return;
    }
    const trigger=event.target.closest('[data-preview-cloud-delete]');
    const account=trigger && demoAdminUsers.find(item=>item.tag===trigger.dataset.previewCloudDelete);
    if(account)confirmCloudWishDeletion(root,{name:account.name,uid:'Demo',preview:true});
  });
  form.addEventListener('input',renderUsers);
  form.onsubmit=event=>{event.preventDefault();renderUsers();};
  renderUsers();
}

export async function showAdmin(root,route,api,active,{viewer,role,reuse=false}={}) {
  const [requested,search]=String(route??'').split('?');
  const section=requested==='linked' ? 'users' : Object.hasOwn(sections,requested)?requested:'dashboard';
  const cached = consoleAccess.get(root);
  const mayReuse = reuse && viewer && cached?.viewer === viewer && cached.account.role === role
    && Date.now() - cached.checkedAt < consoleAccessTtl;
  let account;
  try {
    account = mayReuse ? cached.account : await api('admin',{operation:'read',section:'access'});
  } catch (error) {
    if (active()) consoleAccess.delete(root);
    throw error;
  }
  if(!active())return;
  if (!['Owner','Developer'].includes(account?.role)) {
    consoleAccess.delete(root);
    throw new Error('The Leyra Console is available only to authorized staff.');
  }
  if (viewer && !mayReuse) consoleAccess.set(root,{viewer,account,checkedAt:Date.now()});
  mountConsole(root,section,{owner:account.role==='Owner',name:account.name??account.username,role:account.role,accountAvatar:account.avatar},`
    <section class="settings-workspace admin-main" aria-labelledby="admin-heading">
    ${adminSectionHeader(section,{owner:account.role==='Owner'})}${section==='roles'?
      `<div class="admin-role-note">
      <strong>Role order:</strong> ${displayRoleHierarchy.join(' › ')}<br>
      Owner manages roles and global settings. Developers moderate Member accounts and handle reports and support.
      Supporter has no additional permissions and is not assignable yet.
      Members have no administrative access.
    </div>`:''}
    <div class="admin-filter"></div><div class="admin-results${['users','roles','data'].includes(section)?' admin-user-grid':''}" aria-live="polite"></div><div class="admin-pagination actions"></div></section>`,reuse);
  const main=root.querySelector('.admin-main');
  const results=main.querySelector('.admin-results');
  if(section==='announcements') { connectAnnouncementsAdmin(results,api,active);return; }
  if(section==='game') { connectGameAdmin(results,api,active,account.role);return; }
  if(section==='leaderboards') { connectLeaderboardAdmin(results,{api,active});return; }
  const pager=main.querySelector('.admin-pagination');
  let offset=0, data, requestId=0;
  const expandedUsers=new Set();
  let filter={query:new URLSearchParams(search??'').get('query')??''};
  if(!['dashboard','system'].includes(section)){
    main.querySelector('.admin-filter').innerHTML=`<form class="filters admin-search${section==='users'?' admin-user-filter':''}"><label>Search <input name="query" type="search" maxlength="80"${section==='data'?' placeholder="Showcase name or profile ID"':''} value="${e(filter.query)}"></label>
      ${section==='users'?userRoleFilter('filter',filters.users.filter(role=>role!=='Suspended'))+userStatusFilter():filters[section]?picker('filter','Filter',[['','All'],...filters[section]]):''}
      ${section==='audit'?'<label>Action<input name="filter"></label><label>Administrator<input name="admin"></label><label>From<input type="date" name="dateFrom"></label><label>To<input type="date" name="dateTo"></label>':''}
      <button class="button">Search</button></form>`;
    const filterForm=main.querySelector('.admin-search');
    const applyFilters=()=>{
      filter=section==='users'?readUserFilter(filterForm,'filter'):Object.fromEntries(new FormData(filterForm));
      offset=0;
      void load();
    };
    filterForm.onsubmit=event=>{event.preventDefault();applyFilters();};
    if(section==='users')filterForm.onchange=event=>{
      if(['userStatus','filter'].includes(event.target.name))applyFilters();
    };
  }
  async function load() {
    const version=++requestId;
    results.setAttribute('aria-busy','true');
    results.innerHTML=listSkeleton();
    try {
      const readSection=section==='roles' && filter.filter==='Member' ? 'users' : section;
      const current=await api('admin',{operation:'read',section:readSection,...filter,offset});
      if(!active()||version!==requestId)return;
      data=current;
      results.innerHTML=section==='dashboard'?dashboard(data,account.role==='Owner'):section==='system'?system(data):
        (data.rows.slice(0,20).map(item=>row(section,item,account.role,expandedUsers.has(item.id))).join('')||empty('No results.'));
      pager.innerHTML=(offset?'<button type="button" class="button" data-page="-1">Previous</button>':'')+
        (data.rows?.length>20?'<button type="button" class="button" data-page="1">Next</button>':'');
    }catch(error){
      if(active()&&version===requestId){
        consoleAccess.delete(root);
        results.textContent=error.message;
      }
    }
    finally{if(active()&&version===requestId)results.removeAttribute('aria-busy');}
  }
  results.addEventListener('toggle',async event=>{
    const details=event.target;
    if(!details.matches('[data-user-links]'))return;
    const userId=details.dataset.userLinks;
    if(!details.open){
      expandedUsers.delete(userId);
      return;
    }
    expandedUsers.add(userId);
    if(details.dataset.loaded)return;
    const output=details.querySelector('[data-linked-results]');
    output.textContent='Loading linked accounts…';
    try{
      const {rows}=await api('admin',{operation:'read',section:'linked',query:userId});
      if(!active()||!details.isConnected)return;
      const accounts=rows.filter(entry=>entry.user_id===userId);
      output.innerHTML=accounts.map(entry=>row('linked',entry,account.role)).join('')||empty('No linked Genshin accounts.');
      details.dataset.loaded='true';
    }catch(error){if(active()&&details.isConnected)output.textContent=error.message;}
  },true);
  main.addEventListener('click',async event=>{
    const trigger=event.target.closest('button');
    if(!trigger)return;
    if(trigger.dataset.consoleUser && ['users','roles'].includes(section)){
      const user=data?.rows?.find(item=>item.id===trigger.dataset.consoleUser);
      if(user)openConsoleProfile(root,user,consoleProfileActions(section,user,account.role),{
        onAction: action=>{if(active())adminForm(root,action,data,api,load);},
      });
      return;
    }
    if(trigger.dataset.page){offset+=20*Number(trigger.dataset.page);void load();return;}
    const {operation,id}=trigger.dataset;
    if(!operation)return;
    try{
      if(operation==='manage-links'){
        const {rows}=await api('admin',{operation:'read',section:'linked',query:id});
        if(!active())return;
        const accounts=rows.filter(entry=>entry.id===id);
        const form=openForm(root,'Manage linked accounts','',async()=>{});
        form.querySelector('[type=submit]').hidden=true;
        form.insertAdjacentHTML('afterbegin',accounts.map(entry=>panel(entry.display_name??'Genshin account',
          `<p>${maskedUid(entry.last_four)} · ${e(regionLabel(entry.region))}${entry.is_primary?' · Primary':''}</p>
          ${canManageAccount(account.role,entry.role) ? button('unlink',entry.id,'Remove linked account') : '<p>Protected account</p>'}`
        )).join('')||empty('No linked Genshin accounts.'));
        form.addEventListener('click',click=>{
          const remove=click.target.closest('[data-operation="unlink"]');
          if(remove)adminForm(root,remove,data,api,async()=>{
            form.closest('dialog').close();
            await load();
          });
        });
      }else if(operation==='view-builds'){
        const {rows}=await api('admin',{operation:'read',section:'builds',id});
        if(active()){
          const form=openForm(root,'Stored builds','',async()=>{});
          form.querySelector('[type=submit]').hidden=true;
          form.insertAdjacentHTML('afterbegin',rows.map(build=>`<p>${link(build.kind==='Saved'?'saved':'builds',build.id,build.name)} · ${e(build.kind)} · ${date(build.updated_at)}</p>`).join('')||empty('No visible builds.'));
        }
      }else if(operation==='view-ticket'){
        const ticket=await api('admin',{operation:'read',section:'ticket',id});
        if(!active())return;
        const form=openForm(root,ticket.subject,'',async()=>{});
        form.querySelector('[type=submit]').hidden=true;
        form.insertAdjacentHTML('afterbegin',messageList(ticket)+`<div class="actions">${button('ticket-reply',id,'Reply')}${button('ticket-note',id,'Add internal note')}${ticket.removal_requested && !['Closed','Resolved'].includes(ticket.status) ? button('account-removal',id,'Process account removal') : ''}</div>`);
        form.addEventListener('click',click=>{
          const reply=click.target.closest('[data-operation]');
          if(reply)adminForm(root,reply,data,async(...args)=>api(...args),async()=>{form.closest('dialog').close();await load();});
        });
      }else {
        if(['report-review','ticket-update'].includes(operation) && !data.staff) {
          const staff=await api('admin',{operation:'read',section:'roles'});
          if(!active())return;
          data.staff=staff.rows.map(row=>[row.id,row.display_name??row.username??row.role]);
        }
        adminForm(root,trigger,data,api,load);
      }
    }catch(error){if(active())results.insertAdjacentHTML('afterbegin',`<p role="status">${e(error.message)}</p>`);}
  });
  await load();
}

export async function showSupport(root,api,active,canWrite=true) {
  root.innerHTML='<div class="page-heading"><h1>Support</h1></div><button class="button primary" id="new-ticket" type="button">New ticket</button><div class="admin-results" aria-live="polite"></div>';
  const list=root.querySelector('.admin-results');
  const create=root.querySelector('#new-ticket');
  if (!canWrite) create.textContent='New privacy request';
  let offset=0;
  const load=async()=>{
    list.setAttribute('aria-busy','true');
    list.innerHTML=listSkeleton();
    try{
      const {rows}=await api('support',{operation:'list',offset});
      if(!active())return;
      list.innerHTML=rows.map(t=>row('own-support',t,'Member')).join('')||empty('No tickets yet.');
      list.insertAdjacentHTML('beforeend',`<div class="actions">${offset?'<button class="button" data-support-page="-1">Previous</button>':''}
        ${rows.length===20?'<button class="button" data-support-page="1">Next</button>':''}</div>`);
    }catch(error){if(active())list.textContent=error.message;}
    finally{if(active())list.removeAttribute('aria-busy');}
  };
  create.onclick=()=>{
    const form=openForm(root,'New support ticket',picker('category','Category',canWrite ? ticketCategories : ['Privacy & Data Removal'])+
      '<label>Subject<input name="subject" required minlength="3" maxlength="80"></label>'+textArea('Message',1600)+
      '<fieldset data-removal-request hidden><legend>Account deletion request</legend><p>To request permanent account deletion, type DELETE. Leave this blank for other privacy requests.</p>'+
      '<label>Type DELETE<input name="deleteConfirmation" pattern="DELETE"></label>'+
      '<label class="account-checkbox"><input type="checkbox" name="removeShowcases">Also remove my public Genshin showcases</label></fieldset>',
      async data=>{
        const {deleteConfirmation,removeShowcases,...ticket}=data;
        if (deleteConfirmation) Object.assign(ticket,{deleteConfirmation,removeShowcases:removeShowcases==='on'});
        await api('support',{operation:'create',...ticket});
        await load();
      });
    const category=form.elements.category;
    const fieldset=form.querySelector('[data-removal-request]');
    const showRemoval=()=>{
      fieldset.hidden=category.value!=='Privacy & Data Removal';
      fieldset.disabled=fieldset.hidden;
    };
    category.addEventListener('change',showRemoval);
    showRemoval();
  };
  list.onclick=async event=>{
    const trigger=event.target.closest('button');
    if(!trigger)return;
    if(trigger.dataset.supportPage){offset+=20*Number(trigger.dataset.supportPage);await load();return;}
    if(trigger.dataset.operation!=='view-ticket')return;
    try{
      const ticket=await api('support',{operation:'get',id:trigger.dataset.id});
      if(!active())return;
      const reply=(canWrite || ticket.category==='Privacy & Data Removal')&&!['Closed','Resolved'].includes(ticket.status);
      const form=openForm(root,ticket.subject,messageList(ticket)+(reply?textArea('Reply',1600):''),async data=>{
        await api('support',{operation:'reply',id:ticket.id,...data});
        await load();
      });
      form.querySelector('[type=submit]').hidden=!reply;
    }catch(error){if(active())list.insertAdjacentHTML('afterbegin',`<p role="status">${e(error.message)}</p>`);}
  };
  await load();
}

export function connectReport(root,profile,api) {
  const block=root.querySelector('.user-cover-content .actions');
  if(!block)return;
  block.insertAdjacentHTML('beforeend','<button class="button" id="report-profile" type="button">Report Profile</button>');
  root.querySelector('#report-profile').onclick=()=>openForm(root,'Report profile',picker('category','Category',reportCategories)+textArea('What happened?'),async data=>{
    await api('report',{username:profile.username,...data});
    root.querySelector('#user-share-status').textContent='Report submitted.';
  });
}
