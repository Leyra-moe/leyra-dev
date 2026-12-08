import { customBadgeSettings, connectCustomBadgeSettings } from './badge-admin.mjs?v=20261208.custom-badges';
import { connectDiscordInviteSettings, discordInviteSettings } from './discord-invite.mjs?v=20261208.discord-short-links';
import { connectDiscordWebhookSettings, discordWebhookSettings } from './discord-webhook-settings.mjs?v=20261208.registration-webhook';
import { sectionSwitch } from './section-switch.mjs?v=20261205.settings-switch';
import { listSkeleton } from './skeleton.mjs?v=20261208.leyra-profile-showcase';
import { consoleAccessTtl, consolePageSkeleton } from './console-skeleton.mjs?v=20261208.skeleton-parity';
export { consoleAccessTtl, consolePageSkeleton };
import { connectGameAdmin } from './game-admin.mjs?v=20261208.build-card-beta';
import { connectAnnouncementsAdmin } from './announcement-admin.mjs?v=20261208.build-card-beta';
import { connectLeaderboardAdmin } from './leaderboard-admin.mjs?v=20261208.build-card-beta';
import { escapeText as e } from './views.mjs?v=20261208.showcase-archive';
import { isGameAsset } from './game.mjs?v=20261207.tier-icons';
import { maskedUid, publicUid, release } from './data.mjs?v=20261205.alpha-031';
import { regions, regionLabel } from './regions.mjs';

import { icon } from './icons.mjs?v=20261205.achievement-checklist';
import { defaultRankingProfiles } from './ranking-profiles-v2.mjs?v=20261206.reviewed';

// Display order only. This catalogue does not grant or assign permissions.
const displayRoleHierarchy = Object.freeze(['Owner','Developer','Supporter','Member']);
// Roles the Owner can hand out in User Management; Owner itself is never assignable here.
// Supporter is not stored by the server yet; offering it would silently reset the account to Member.
const assignableRoles = Object.freeze(['Member','Developer']);
const sections = { dashboard:'Dashboard',users:'User Management',roles:'Roles & Permissions',
  data:'Showcase Profiles',reports:'Reports',support:'Support',announcements:'Announcements',leaderboards:'Leaderboards',game:'Game Data',audit:'Audit Logs',system:'System Settings' };
const sectionAppearance = {
  dashboard: ['nav-tiers','Review recent activity and system health.'],
  users: ['users','Find accounts, review linked profiles and manage roles.'],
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
// Closed tickets are deleted 90 days after their last change (pg_cron job leyra-purge-closed-tickets).
const ticketRetentionMs = 90 * 86400000;
export function purgeCountdown(status, updatedAt, now = Date.now()) {
  if (status !== 'Closed' || !updatedAt) return '';
  const left = Math.max(0, Date.parse(updatedAt) + ticketRetentionMs - now);
  const days = Math.floor(left / 86400000), hours = Math.floor(left / 3600000) % 24;
  return left < 3600000 ? 'Deleted within the hour' : `Deleted in ${days}d ${hours}h`;
}
const purgeTag = (status, updatedAt) => status === 'Closed' && updatedAt
  ? `<span class="ticket-purge" data-purge-at="${e(updatedAt)}" title="Closed tickets are deleted automatically after 90 days">${purgeCountdown(status, updatedAt)}</span>` : '';
// Keep visible countdowns current while the page stays open.
const ticking = new WeakSet();
function tickPurgeCountdowns(root) {
  if (!root || ticking.has(root)) return;
  ticking.add(root);
  const timer = setInterval(() => {
    if (!root.isConnected) { clearInterval(timer); ticking.delete(root); return; }
    for (const tag of root.querySelectorAll('[data-purge-at]')) tag.textContent = purgeCountdown('Closed', tag.dataset.purgeAt);
  }, 60000);
}
const formatOutcome = value => value ? String(value).replaceAll('_',' ') : 'Unavailable';

function panel(title,content) {
  return `<section class="panel details admin-card"><h3>${e(title)}</h3>${content}</section>`;
}
const attentionItems = [
  ['reports','Open reports','Waiting for a moderator'],
  ['support','Open tickets','Waiting for a reply'],
  ['leaderboards','Leaderboards to check','Drafts or values not reviewed yet'],
];
function attentionSection(counts={},preview=false) {
  return `<section class="admin-attention" aria-labelledby="admin-attention-title">
    <h2 id="admin-attention-title">Needs attention</h2>
    <div class="admin-attention-grid">${attentionItems.map(([id,label,hint])=>{
      const count=counts[id];
      return `<a class="admin-attention-card" href="${adminHref(id,preview)}" data-attention="${id}" data-state="${count?'open':count===0?'clear':'unknown'}">
        <span class="admin-attention-icon">${icon(sectionAppearance[id][0],18)}</span>
        <strong data-attention-count="${id}">${count ?? '—'}</strong><span>${label}</span><small data-attention-hint="${e(hint)}">${count===0?'All clear':hint}</small></a>`;
    }).join('')}</div></section>`;
}
function overviewLayout(attention, metrics, sidebar) {
  return `${attention}
    ${metrics?`<div class="admin-overview-metrics admin-metrics">${metrics}</div>`:''}
    <section class="admin-overview-section" aria-labelledby="admin-overview-activity">
      <h2 id="admin-overview-activity">Activity &amp; status</h2><div class="admin-overview-activity">${sidebar}</div>
    </section>`;
}
const isAttentionMetric = label => /report|ticket|support/i.test(label);
function metricTiles(entries) {
  return entries.map(([label,count])=>`<div class="admin-metric"><span>${e(label)}</span><strong>${e(count)}</strong></div>`).join('');
}

function dashboard(data,counts) {
  const metrics = metricTiles(Object.entries(data.metrics ?? {}).filter(([label])=>!isAttentionMetric(label)));
  const activity = panel('System health',`<p>Supabase · Connected</p>
    <p>Enka · ${data.enkaPause ? 'Cooldown until '+date(data.enkaPause) : data.imports.length ? 'Latest recorded attempt: '+e(formatOutcome(data.imports[0].outcome)) : 'Unavailable'}</p>
    <p>Last successful synchronization · ${date(data.lastSync)}</p>`) +
    panel('Recent registrations',data.recentUsers.map(x=>`<p>${e(x.display_name??x.username??'Profile not set up')} · ${date(x.created_at)}</p>`).join('') || empty('No registrations.')) +
    panel('Recent administration',data.recentActivity.map(x=>`<p>${e(x.action)} · ${date(x.created_at)}</p>`).join('') || empty('No activity recorded.')) +
    panel('Recent import attempts',data.imports.map(x=>`<p>${link('players',x.profile_id,formatOutcome(x.outcome))} · ${date(x.created_at)}</p>`).join('') || empty('Import history unavailable.'));
  return overviewLayout(attentionSection(counts),metrics,activity);
}
function betaMembership(data) {
  if (!data) return panel('Beta Membership', '<p>Beta membership is unavailable right now.</p>');
  const members = Array.isArray(data.testers) ? data.testers.filter(account => typeof account === 'string') : [];
  return panel('Beta Membership', `<p>Beta membership is independent of Member, Supporter and staff roles. It stays assigned when Closed Beta ends and can be used for future previews.</p>
    <div class="actions"><button class="button primary" type="button" data-beta-operation="grant">Add Beta member</button></div>
    ${members.length ? `<ul class="beta-testers">${members.map(account => `<li><span>${e(account)}</span>
      <button class="button" type="button" data-beta-operation="revoke" data-beta-account="${e(account)}">Remove Beta</button></li>`).join('')}</ul>`
      : '<p>No Beta members yet.</p>'}`);
}

function system(data, owner) {
  return panel('Maintenance Mode',`<p>${data.maintenance?'Enabled':'Disabled'} · ${e(data.message)}</p>
    ${button('maintenance','maintenance',data.maintenance?'Disable maintenance':'Enable maintenance',String(!data.maintenance))}`) +
    (owner ? discordInviteSettings() + discordWebhookSettings() + customBadgeSettings() : '') + `<div class="admin-columns">${Object.entries(features).map(([key,[label,summary,locked]]) => panel(label,
      `<p>${summary}</p><p>${key==='leaderboards' ? 'Disabled' : locked ? 'Not Implemented' : data.flags[key] ? 'Enabled' : 'Disabled'}</p>
      ${locked ? '' : button('feature',key,data.flags[key]?'Disable':'Enable',String(!data.flags[key]))}`)).join('')}</div>`;
}

const canManageAccount = (actorRole, targetRole) => targetRole !== 'Owner' && (actorRole === 'Owner' || targetRole === 'Member');

// One slim line per account; details and actions open in the profile dialog.
// Roles live in User Management: filter by role there and change a role in the profile dialog.
const roleNote = `<details class="admin-role-note"><summary>How roles work</summary>
  <p><strong>Role order:</strong> ${displayRoleHierarchy.join(' › ')}</p>
  <p>Owner manages roles and global settings. Developers moderate Member accounts and handle reports and support.
  Supporter is planned and cannot be assigned yet. Members have no administrative access.</p>
  <p>Beta is a separate membership. Owners can manage it under System Settings → Beta Membership.</p>
  <p>Use the Role filter to list staff. As Owner, open an account and choose Change role.</p></details>`;

// Audit entries as one readable line plus the fields that changed.
const auditValue = value => value === null || value === undefined || value === '' ? '—'
  : typeof value === 'boolean' ? (value ? 'on' : 'off') : typeof value === 'object' ? JSON.stringify(value) : String(value);
const auditLabel = key => String(key).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
export function auditChanges(previous, next) {
  const before = previous && typeof previous === 'object' ? previous : {}, after = next && typeof next === 'object' ? next : {};
  if (typeof previous !== 'object' || typeof next !== 'object') return previous === next ? [] : [['value', auditValue(previous), auditValue(next)]];
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .map(key => [auditLabel(key), auditValue(before[key]), auditValue(after[key])]);
}
function auditEntry(x) {
  const who = x.administrator ?? x.actor ?? 'Former administrator';
  const action = auditLabel(x.action ?? 'change');
  const changes = auditChanges(x.previous ?? null, x.next ?? null);
  return `<article class="panel details admin-card admin-audit-entry">
    <p class="admin-audit-line"><strong>${e(who)}</strong> ${e(action)}${x.target ? ` · <span>${e(x.target)}</span>` : ''}<time>${date(x.created_at)}</time></p>
    ${changes.length ? `<ul class="admin-audit-changes">${changes.map(([key, from, to]) => `<li><span>${e(key)}</span> ${e(from)} → <strong>${e(to)}</strong></li>`).join('')}</ul>` : ''}
    ${x.reason ? `<p class="admin-message">Reason · ${e(x.reason)}</p>` : ''}</article>`;
}

function personRow({id,name,tag,avatar:source,role,state,accounts,note,demo=false}) {
  return `<button type="button" class="admin-list-row admin-profile-trigger" aria-haspopup="dialog" data-tone="${e(String(role).toLowerCase())}"
      ${demo?'data-demo-console-user':'data-console-user'}="${e(demo?tag:id)}">
    ${profilePortrait(name,source)}
    <span class="admin-person-name"><strong>${e(name)}</strong>${tag ? `<small>@${e(tag)}</small>` : '<small>No Leyra username yet</small>'}</span>
    <span class="admin-person-role">${icon('shield',13)} ${e(role)}</span>
    <span class="admin-list-meta">${icon('builds',13)} ${e(accounts)} ${Number(accounts)===1?'UID':'UIDs'}</span>
    <span class="admin-list-meta admin-list-note">${e(note??'')}</span>
    <span class="admin-person-status" data-status="${e(String(state).toLowerCase())}">${e(state)}</span>
    <span class="admin-list-chevron" aria-hidden="true">›</span>
  </button>`;
}

export function consoleUidLabel({uid,last_four}) {
  const full = publicUid(uid);
  return full === '—' ? maskedUid(last_four) : full;
}

function row(section,x,role) {
  const canManage = canManageAccount(role, x.role);
  if (section==='users' || section==='roles') return personRow({
    id:x.id,name:x.display_name??x.username??'Profile not set up',tag:x.username??'',avatar:x.avatar,role:x.role,
    state:x.suspended?'Suspended':'Active',accounts:x.accounts,
    note:x.suspended&&x.expires_at?'Until '+date(x.expires_at):'Joined '+date(x.created_at)});

  if (section==='linked' || section==='data') {
    const permitted = section==='data' || canManage;
    return panel(x.display_name??'Showcase unavailable',`<div class="admin-row-avatar">${avatar(x.avatar)}
      <p>${e(consoleUidLabel(x))} · ${e(regionLabel(x.region))}${section==='linked'?' · AR '+e(x.adventure_rank):''}</p></div>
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
  if(section==='support') return panel(x.subject,`<p>${e(x.category)} · ${e(x.status)} · ${date(x.created_at)} ${purgeTag(x.status,x.updated_at)}</p>
    <p class="admin-message">${e(x.latest_reply)}</p><p>Last reply · ${date(x.updated_at)} · Assigned ${e(x.assigned??'Unassigned')}</p>
    <div class="actions">${button('view-ticket',x.id,'Open ticket')}${button('ticket-update',x.id,'Update ticket',x.status)}</div>`);
  return auditEntry(x);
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

const routineReasons = {
  'ticket-reply':'Replied to support ticket', 'ticket-note':'Added internal ticket note',
  'ticket-update':'Updated support ticket', 'report-review':'Reviewed report',
  'manual-refresh':'Manual showcase refresh',
};

function adminForm(root,trigger,sectionData,api,refresh) {
  const { operation:change,id,value }=trigger.dataset;
  const assignment=picker('assigned','Assignment',[['keep','Keep assignment'],['me','Assign to me'],['none','Unassign'],...(sectionData.staff ?? [])]);
  let fields='';
  if (change==='unlink') fields='<p>The Genshin account will be unlinked and lose its verified badge. Its public showcase and imported builds will stay available.</p>';
  if (change==='delete-uid-profile') fields='<p>This permanently deletes the public UID profile and its automatic and saved builds. The UID may be imported again.</p><label>Type DELETE<input name="deleteConfirmation" pattern="DELETE" required></label>';
  if (change==='ban-uid-profile') fields='<p>This deletes the UID profile and its builds and blocks future imports and restoration.</p><label>Type BAN<input name="deleteConfirmation" pattern="BAN" required></label>';
  if (change==='account-removal') fields='<p>The account holder requested deletion. Processing the request permanently deletes the Leyra account. Public UID profiles and current Showcase builds stay available.</p>';
  if (change==='delete-account') fields=`<p>This permanently deletes the Leyra account and unlinks its Genshin UIDs. Public UID profiles and current Showcase builds stay available.</p>
    <p>For a UID takedown, use the separate Showcase Profiles action. A recent Discord sign-in is required.</p>
    <label>Type the Leyra account ID <code>${e(id)}</code><input name="deleteConfirmation" pattern="${e(id)}" spellcheck="false" autocomplete="off" required></label>`;
  if (change==='role') fields=picker('value','New role',assignableRoles)+'<p>Developer can open the Console and moderate Member accounts.</p>';
  if (change==='restore') fields='<p>Lift this account’s Leyra suspension? This does not change Genshin UID bans or Wish data.</p>';
  if (change==='suspend') fields='<label>Expiration (optional, local time)<input type="datetime-local" name="expiresAt"></label><p>Leave empty for a permanent suspension.</p>';
  if (change==='moderate') fields=picker('value','Field to reset',[['username','Username'],['displayName','Display name'],['picture','Profile picture'],['banner','Banner'],['bio','Biography']]);
  if (change==='report-review') fields=picker('value','Status',reportStates)+assignment+textArea('Internal note',1000,false);
  if (change==='ticket-update') fields=picker('value','Status',ticketStates)+assignment;
  if (['ticket-note','ticket-reply'].includes(change)) fields=textArea(change==='ticket-note'?'Private note':'Reply to user',1600);
  if (change==='maintenance') fields=`<label>Public message<textarea name="message" minlength="5" maxlength="240" required>${e(sectionData.message)}</textarea></label>`;
  // Routine support work gets an automatic audit reason; risky actions still ask for one.
  const routine=routineReasons[change];
  const form=openForm(root,trigger.textContent,fields+(routine?'':
    '<label>Administrative reason<textarea name="reason" minlength="5" maxlength="320" required></textarea></label><label class="account-checkbox"><input type="checkbox" required>Confirm this action</label>'),
    async data=>{
      if (routine) data.reason=routine;
      if (data.assigned==='keep') delete data.assigned;
      else if (data.assigned==='none') data.assigned=null;
      if (data.expiresAt !== undefined) data.expiresAt=data.expiresAt?new Date(data.expiresAt).toISOString():null;
      if (data.message === '' && change === 'report-review') delete data.message;
      await api('admin',{operation:'change',change,id,value,feature:id,enabled:value==='true',...data,confirm:true});
      await refresh();
    });
  if (change==='delete-account') {
    const submit = form.querySelector('button[type=submit]');
    submit.classList.remove('primary');
    submit.classList.add('destructive');
    submit.textContent='Permanently delete account';
  }
  if (['report-review','ticket-update','role'].includes(change)) form.elements.value.value=value;
}

function messageList(ticket) {
  return `<p>${e(ticket.category)} · ${e(ticket.status)} · ${date(ticket.created_at)}</p>
    <ol class="admin-thread">${ticket.messages.map(m=>`<li><strong>${m.internal?'Internal note':m.staff?'Leyra Support':'User'}</strong>
      <time>${date(m.created_at)}</time><p class="admin-message">${e(m.message)}</p></li>`).join('')}</ol>`;
}

const adminGroups = [
  ['Overview',['dashboard']],['Accounts',['users']],['Moderation',['reports','support']],
  ['Content',['data','announcements','leaderboards','game']],['System',['audit','system']],
];
const adminHref = (id,preview) => '#admin/'+id+(preview?'?view=preview':'');
function adminNavigation(section,preview,owner) {
  const groups = adminGroups.map(([label,ids])=>[label,ids.filter(id=>id!=='system'||owner||preview)]);
  const group = groups.find(([,ids])=>ids.includes(section)) ?? groups[0];
  return {groups,group};
}

// Every section stays visible in the sidebar, grouped, so nothing hides behind a second tab row.
function consoleNavLinks(section,preview,owner) {
  const {groups}=adminNavigation(section,preview,owner);
  return groups.map(([label,ids])=>`<div class="console-nav-group"><p>${e(label)}</p>${ids.map(id=>
    `<a href="${adminHref(id,preview)}" data-console-nav="${id}"${id===section?' aria-current="page"':''}>${icon(sectionAppearance[id][0],16)}<span>${sections[id]}</span><span class="console-count" data-console-count="${id}" hidden></span></a>`).join('')}</div>`).join('');
}

function adminSectionHeader(section,{preview=false}={}) {
  const [glyph,description]=sectionAppearance[section];
  return `<header class="admin-section-heading">
    <span class="settings-section-icon">${icon(glyph,20)}</span>
    <div><h1 id="admin-heading">${sections[section]}</h1><p>${description}${preview?' · Fictional records, actions disabled.':''}</p></div>
  </header>`;
}

function adminSidebar(section,{preview=false,owner=false,name,role,accountAvatar}={}) {
  const links=consoleNavLinks(section,preview,owner);
  const [glyph]=sectionAppearance[section];
  return `<aside class="console-sidebar">
    <div class="console-brand"><span class="console-brand-mark">${icon('shield',16)}</span>
      <div><strong>Leyra Console</strong><span>${preview?'Dev preview · read only':'Staff workspace'}</span></div></div>
    <details class="console-menu"><summary><span data-console-current-icon>${icon(glyph,16)}</span><span data-console-current>${sections[section]}</span></summary>
      <nav aria-label="Console sections">${links}</nav></details>
    <nav class="console-nav" aria-label="Console sections">${links}</nav>
    <div class="console-identity">${avatar(accountAvatar)||`<span class="settings-section-icon">${icon('users',16)}</span>`}
      <div><strong>${e(preview?'Dev preview':name??'Administrator')}</strong><span>${e(preview?'Read only':role??'')}</span></div></div>
  </aside>`;
}
// Keep the navigation and hero mounted while replacing a single console panel.

const consoleAccess = new WeakMap();
function mountConsole(root, section, options, panel, reuse) {
  const mode = options.preview ? 'preview' : options.owner ? 'owner' : 'developer';
  const shell = root.querySelector(':scope > .console-layout > .admin-workspace-shell');
  for (const dialog of root.querySelectorAll(':scope > dialog')) {
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  if (!reuse || !shell || shell.dataset.consoleShell !== mode) {
    root.innerHTML = '<div class="console-layout">' + adminSidebar(section, options) +
      '<div class="settings-redesign admin-redesign admin-workspace-shell" data-console-shell="' + mode + '">' + panel + '</div></div>';
    return;
  }
  const sidebar = root.querySelector(':scope > .console-layout > .console-sidebar');
  for (const link of sidebar?.querySelectorAll('[data-console-nav]') ?? []) {
    if (link.dataset.consoleNav === section) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const menu = sidebar?.querySelector('.console-menu');
  if (menu) {
    menu.open = false;
    menu.querySelector('[data-console-current]').textContent = sections[section];
    menu.querySelector('[data-console-current-icon]').innerHTML = icon(sectionAppearance[section][0],16);
  }
  shell.innerHTML = panel;
}

// Open work per section, shown as small counters in the sidebar and on the dashboard.
const attentionCache = new WeakMap();
const metricCount = (metrics, pattern) => {
  const entry = Object.entries(metrics ?? {}).find(([label]) => pattern.test(label));
  const value = entry ? Number(String(entry[1]).replace(/[^0-9.]/g, '')) : NaN;
  return Number.isFinite(value) ? value : null;
};
const reviewSlugs = new Set(defaultRankingProfiles.filter(entry => entry.review).map(entry => entry.slug));
// Server rows carry no review flag: a built-in profile that was never re-saved still needs its manual check.
export const needsReview = row => Boolean(row.review ?? (reviewSlugs.has(row.slug) && Number(row.version ?? 1) <= 1));
const previewCounts = () => ({reports:1, support:1, leaderboards:defaultRankingProfiles.filter(needsReview).length});
export function attentionCounts(dashboardData, rankings = []) {
  const metrics = dashboardData?.metrics;
  return {
    reports: metricCount(metrics, /open.*report|report.*open|^reports?$/i),
    support: metricCount(metrics, /open.*(ticket|support)|(ticket|support).*open|^(tickets?|support)$/i),
    leaderboards: rankings.length ? rankings.filter(row => needsReview(row) || row.status === 'draft').length : null,
  };
}
const mergeCounts = (...sets) => Object.fromEntries(['reports','support','leaderboards'].map(key =>
  [key, sets.map(set => set?.[key]).filter(value => value !== null && value !== undefined).at(-1) ?? null]));
function showCounts(root, counts) {
  for (const badge of root.querySelectorAll('[data-console-count]')) {
    const value = counts[badge.dataset.consoleCount];
    badge.hidden = !value;
    badge.textContent = value ? String(value) : '';
  }
  for (const number of root.querySelectorAll('[data-attention-count]')) {
    const value = counts[number.dataset.attentionCount];
    if (value === null || value === undefined) continue;
    number.textContent = String(value);
    const card = number.closest('[data-attention]');
    card.dataset.state = value ? 'open' : 'clear';
    const hint = card.querySelector('[data-attention-hint]');
    hint.textContent = value ? hint.dataset.attentionHint : 'All clear';
  }
}
async function loadAttention(root, api, active) {
  const cached = attentionCache.get(root);
  if (cached && Date.now() - cached.at < 60_000) { showCounts(root, cached.counts); return cached.counts; }
  const [dash, rankings] = await Promise.all([
    api('admin',{operation:'read',section:'dashboard'}).catch(() => null),
    api('admin',{section:'rankings',operation:'list'}).then(data => data?.rows ?? []).catch(() => []),
  ]);
  if (!active()) return null;
  const counts = attentionCounts(dash, rankings);
  attentionCache.set(root, {at: Date.now(), counts});
  showCounts(root, counts);
  return counts;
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
    ? (role==='Owner' && assignableRoles.includes(user.role)
        ? button('role',user.id,'Change role',user.role) : '')+
      (section==='users' ? button(user.suspended?'restore':'suspend',user.id,user.suspended?'Lift suspension':'Suspend account')+
        (user.username ? button('moderate',user.id,'Moderate profile')+button('hide-profile',user.id,'Hide public profile') : '')+
        (role==='Owner' && user.role!=='Owner' ? button('delete-account',user.id,'Delete Leyra account') : '') : '')
    : '';
  return {navigation:publicLink+review, management};
}

function openConsoleProfile(root,user,actions,{preview=false,onAction,extra='',onOpen}={}) {
  const name=user.display_name??user.name??user.username??'Profile not set up';
  const displayTag=user.username??user.tag??'';
  const state=user.state??(user.suspended?'Suspended':'Active');
  const presentDate=value=>value&&Number.isFinite(Date.parse(value))?date(value):'Not available';
  const dialog=document.createElement('dialog');
  dialog.className='admin-dialog admin-profile-dialog';
  dialog.setAttribute('aria-labelledby','console-user-dialog-title');
  dialog.innerHTML=`<header class="admin-profile-dialog-header">
      ${profilePortrait(name,user.avatar)}
      <div><h2 id="console-user-dialog-title">${e(name)}</h2><p>${displayTag && displayTag!=='unknown' ? `@${e(displayTag)}` : 'Discord sign-in recorded; no Leyra profile yet.'}</p>
        <div class="admin-profile-badges"><span>${e(user.role)}</span><span>${e(state)}</span></div></div>
      <button type="button" class="button admin-profile-close" aria-label="Close profile actions" data-console-profile-close autofocus>×</button>
    </header>
    <div class="admin-profile-dialog-body">
      ${preview?'<p class="admin-profile-preview-note">Fictional account and activity. Actions are shown for preview only.</p>':''}
      <dl class="admin-profile-facts"><div><dt>Registered</dt><dd>${e(presentDate(user.created_at))}</dd></div>
        <div><dt>Last seen</dt><dd>${e(presentDate(user.last_seen_at))}</dd></div></dl>
      <section><h3>Profile</h3><div class="admin-profile-actions">${actions.navigation||'<p>No public profile is available.</p>'}</div></section>
      <section><h3>Manage account</h3><div class="admin-profile-actions">${actions.management||'<p>No actions available for your role.</p>'}</div></section>
      ${extra}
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
  onOpen?.(dialog);
}

function demoConsoleUserCard(item) {
  return personRow({name:item.name,tag:item.tag,role:item.role,state:item.state,accounts:item.accounts,note:'Demo account',demo:true});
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
  const section = requested === 'roles' ? 'users' : Object.hasOwn(sections,requested) ? requested : 'dashboard';
  const content = section === 'users'
    ? `<form class="filters admin-search admin-user-filter" data-demo-admin-filter><label>Search <input name="query" type="search" placeholder="Search examples"></label>
        ${userRoleFilter('role',displayRoleHierarchy)}${userStatusFilter()}
      </form><div class="admin-list" data-demo-admin-results aria-live="polite"></div>`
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
      ? overviewLayout(attentionSection(previewCounts(),true),
        metricTiles([['Example accounts',demoAdminUsers.length],['Example showcases',demoShowcases.length]]),
        panel('Preview session','<p>Read only · No live services are queried by this dashboard.</p>')+
        panel('Example activity','<p>Account · Example member created</p><p>Moderation · Example report opened</p><p>Support · Example import ticket received</p>')+
        panel('Cloud Wish history','<p>Cloud storage is not enabled. The admin controls are in each account’s profile.</p>'))
      : panel(demoPanels[section][0],`<p>${demoPanels[section][1]}</p>${demoPanels[section][2]?`<button type="button" class="button" disabled>${demoPanels[section][2]}</button>`:''}`);
  mountConsole(root,section,{preview:true},`
      <section class="settings-workspace admin-main" aria-labelledby="admin-heading">
        ${adminSectionHeader(section,{preview:true})}${section==='users'?roleNote:''}
        <div class="admin-results">${content}</div>
      </section>`,reuse);
  showCounts(root,previewCounts());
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
        management:disabled('Change role')+disabled(item.state==='Suspended'?'Lift suspension':'Suspend account')+disabled('Moderate profile')},{preview:true,
        extra:`<section><h3>Linked Genshin accounts (${item.accounts})</h3><p>No real accounts are loaded in this preview.</p></section>
          <section><h3>Cloud Wish history</h3><p>No real Wish histories are loaded in this preview.</p>
          <div class="admin-profile-actions"><button type="button" class="button destructive" data-preview-cloud-delete="${e(item.tag)}">Preview delete dialog</button></div></section>`});
      root.querySelector('dialog.admin-profile-dialog:last-of-type [data-preview-cloud-delete]')?.addEventListener('click',()=>{
        root.querySelector('dialog.admin-profile-dialog')?.close();
        confirmCloudWishDeletion(root,{name:item.name,uid:'Demo',preview:true});
      });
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
  tickPurgeCountdowns(root);
  const [requested,search]=String(route??'').split('?');
  const section=['linked','roles'].includes(requested) ? 'users' : Object.hasOwn(sections,requested)?requested:'dashboard';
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
    ${adminSectionHeader(section)}${section==='users'?roleNote:''}
    <div class="admin-filter"></div><div class="admin-results${['users','roles'].includes(section)?' admin-list':section==='data'?' admin-user-grid':''}" aria-live="polite"></div><div class="admin-pagination actions"></div></section>`,reuse);
  const main=root.querySelector('.admin-main');
  const results=main.querySelector('.admin-results');
  void loadAttention(root,api,active);
  if(section==='announcements') { connectAnnouncementsAdmin(results,api,active);return; }
  if(section==='game') { connectGameAdmin(results,api,active,account.role);return; }
  if(section==='leaderboards') { connectLeaderboardAdmin(results,{api,active});return; }
  const pager=main.querySelector('.admin-pagination');
  let offset=0, data, requestId=0;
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
      const [current,beta] = await Promise.all([
        api('admin',{operation:'read',section:readSection,...filter,offset}),
        section==='system' && account.role==='Owner' ? api('admin',{operation:'read',section:'beta'}).catch(()=>null) : null,
      ]);
      if(!active()||version!==requestId)return;
      data=current;
      results.innerHTML=section==='dashboard'?dashboard(data,mergeCounts(attentionCache.get(root)?.counts,attentionCounts(data))):section==='system'?((account.role==='Owner'?betaMembership(beta):'')+system(data,account.role==='Owner')):
        (data.rows.slice(0,20).map(item=>row(section,item,account.role)).join('')||empty('No results.'));
      if (section==='system' && account.role==='Owner') {
        connectDiscordInviteSettings(results,api,active);
        connectDiscordWebhookSettings(results,api,active);
        connectCustomBadgeSettings(results,api,active);
      }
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
  main.addEventListener('click',async event=>{
    const trigger=event.target.closest('button');
    if(!trigger)return;
    if(trigger.dataset.consoleUser && ['users','roles'].includes(section)){
      const user=data?.rows?.find(item=>item.id===trigger.dataset.consoleUser);
      const cloud=section==='users' && account.role==='Owner' && canManageAccount(account.role,user?.role)
        ? `<section><h3>Cloud Wish history</h3><p>Cloud storage is not available yet. This will only affect wishes stored on Leyra.org, never local browser history.</p>
            <div class="admin-profile-actions"><button type="button" class="button destructive" disabled>Delete cloud wishes</button></div></section>` : '';
      if(user)openConsoleProfile(root,user,consoleProfileActions(section,user,account.role),{
        onAction: action=>{if(active())adminForm(root,action,data,api,load);},
        extra: section==='users' ? `<section><h3>Linked Genshin accounts (${e(user.accounts)})</h3><div class="admin-profile-linked" data-linked-results>${Number(user.accounts)===0 ? empty('No linked Genshin accounts.') : '<p>Loading linked accounts…</p>'}</div></section>${cloud}` : '',
        onOpen: section==='users' && Number(user.accounts)!==0 ? async dialog=>{
          const output=dialog.querySelector('[data-linked-results]');
          try{
            const {rows}=await api('admin',{operation:'read',section:'linked',query:user.id});
            if(!active()||!dialog.isConnected)return;
            output.innerHTML=rows.filter(entry=>entry.user_id===user.id).map(entry=>row('linked',entry,account.role)).join('')||empty('No linked Genshin accounts.');
          }catch(error){if(active()&&dialog.isConnected)output.textContent=error.message;}
        } : undefined,
      });
      return;
    }
    if(trigger.dataset.page){offset+=20*Number(trigger.dataset.page);void load();return;}
    const {betaOperation,betaAccount}=trigger.dataset;
    if (section==='system' && account.role==='Owner' && ['grant','revoke'].includes(betaOperation)) {
      const grant=betaOperation==='grant';
      const fields=(grant
        ? '<label>Leyra username or Discord user ID<input name="account" required maxlength="24" autocomplete="off"></label><p>The member must sign in at least once first.</p>'
        : `<p>Remove Beta membership for ${e(betaAccount)}? Their main role stays unchanged.</p>`)
        + '<label>Reason<textarea name="reason" minlength="5" maxlength="320" required></textarea></label><label class="account-checkbox"><input type="checkbox" required> Confirm this change</label>';
      openForm(root,grant?'Add Beta member':'Remove Beta membership',fields,async values=>{
        await api('admin',{section:'beta',operation:betaOperation,account:betaAccount??values.account,reason:values.reason,confirm:true});
        await load();
      });
      return;
    }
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
          `<p>${e(consoleUidLabel(entry))} · ${e(regionLabel(entry.region))}${entry.is_primary?' · Primary':''}</p>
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

// Topics map to ticket categories; picking one opens the form with it preselected.
const supportTopics = [
  ['Bug Report','Report a bug','Something is broken, wrong or looks off','target','bug'],
  ['Import Issues','Import or refresh','UID not found or showcase not updating','download','import'],
  ['Genshin Verification','Verification','Linking or verifying your Genshin UID','shield','verification'],
  ['Account Issues','Account','Sign-in, profile or username','users','account'],
  ['Privacy & Data Removal','Privacy & data','Remove data or delete your account','eye','privacy'],
  ['Other','Idea or feedback','Suggest a feature or tell us what you think','spark','idea'],
  ['General Question','Something else','Any other question','notes','question'],
];
// Where a bug happened, guessed from the page the visitor came from.
const bugPages = [
  ['#home','Home'],['#events','Events'],['#tier-list','Tier List'],['#players','Showcase'],['#builds','Showcase'],
  ['#build-score','Leaderboards'],['#tools','Progress'],['#achievements','Progress'],['#my-collection','Progress'],
  ['#database','Database'],['#characters','Database'],['#weapons','Database'],['#artifacts','Database'],
  ['#users','Profile or settings'],['#myprofile','Profile or settings'],['#settings/profile','Profile or settings'],['#settings','Profile or settings'],
  ['#admin','Console'],
];
const bugPageNames = ['Home','Events','Tier List','Showcase','Leaderboards','Progress','Database','Profile or settings','Console','Other'];
const bugPageFor = route => bugPages.find(([prefix]) => route === prefix || route?.startsWith(prefix + '/') || route?.startsWith(prefix + '?'))?.[1] ?? (route ? 'Other' : 'Home');
export function deviceSummary(nav = globalThis.navigator, view = globalThis) {
  const ua = nav?.userAgent ?? '';
  const browser = /Edg\/(\d+)/.exec(ua) ? 'Edge ' + /Edg\/(\d+)/.exec(ua)[1] : /OPR\/(\d+)/.exec(ua) ? 'Opera ' + /OPR\/(\d+)/.exec(ua)[1]
    : /Firefox\/(\d+)/.exec(ua) ? 'Firefox ' + /Firefox\/(\d+)/.exec(ua)[1] : /Chrome\/(\d+)/.exec(ua) ? 'Chrome ' + /Chrome\/(\d+)/.exec(ua)[1]
    : /Version\/(\d+).*Safari/.exec(ua) ? 'Safari ' + /Version\/(\d+).*Safari/.exec(ua)[1] : 'Unknown browser';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown OS';
  return `${browser} · ${os} · ${view?.innerWidth ?? '?'}×${view?.innerHeight ?? '?'} · Leyra ${release.version}`;
}
export function bugMessage({page, happened, expected = ''}, device) {
  return [`Page: ${page}`, `What happened: ${happened.trim()}`, ...(expected.trim() ? [`Expected: ${expected.trim()}`] : []),
    ...(device ? [`Device: ${device}`] : [])].join('\n\n').slice(0,1600);
}
const ticketTone = status => ({'Open':'open','In Progress':'progress','Awaiting User Response':'waiting'})[status] ?? 'done';
const ticketLabel = status => status === 'Awaiting User Response' ? 'Waiting for you' : status;
const ticketRow = t => `<li><button type="button" class="support-ticket" data-ticket="${e(t.id)}">
  <span class="support-ticket-copy"><strong>${e(t.subject)}</strong>
    <span>${e(t.category)} · ${date(t.updated_at ?? t.created_at)} ${purgeTag(t.status,t.updated_at)}</span>
    ${t.latest_reply ? `<span class="support-ticket-reply">${e(t.latest_reply)}</span>` : ''}</span>
  <span class="support-status support-status--${ticketTone(t.status)}">${e(ticketLabel(t.status))}</span>
</button></li>`;

export async function showSupport(root,api,active,canWrite=true,{signedIn=true,signIn,topic='',from=''}={}) {
  const topics = canWrite || !signedIn ? supportTopics : supportTopics.filter(([category])=>category==='Privacy & Data Removal');
  root.innerHTML=`<div class="support-page">
    <header class="support-hero">
      <span class="support-hero-icon" aria-hidden="true">${icon('heart',26)}</span>
      <div><p class="support-eyebrow">Leyra Support</p><h1>How can we help?</h1>
        <p>${signedIn ? 'Pick a topic to open a ticket. Our replies show up under Your tickets.' : 'Sign in with Discord to open a ticket. Our replies show up right here.'}</p></div>
    </header>
    <p class="support-thanks" role="status" hidden></p>
    <div class="support-layout">
    <section class="support-topics" aria-labelledby="support-topics-title">
      <h2 id="support-topics-title">Start a ticket</h2>
      <ul role="list">${topics.map(([category,title,text,glyph,key])=>`<li${key==='bug'?' class="support-topic-wide"':''}><button type="button" class="support-topic${key==='bug'?' support-topic--bug':''}" data-topic="${e(category)}">
        <span class="support-topic-icon" aria-hidden="true">${icon(glyph,20)}</span>
        <span><strong>${e(title)}</strong><span>${e(text)}</span></span></button></li>`).join('')}</ul>
    </section>
    ${signedIn ? `<section class="support-tickets" aria-labelledby="support-tickets-title">
      <header><h2 id="support-tickets-title">Your tickets</h2></header>
      <div class="support-ticket-list" aria-live="polite"></div>
    </section>` : `<section class="support-signin"><p>You need a Leyra account to open and follow tickets.</p>
      <button class="button primary" type="button" data-support-sign-in>${icon('discord',18)} Sign in with Discord</button></section>`}
    </div>
    <p class="support-more">Looking for something else? <a href="#about">About Leyra</a><a href="#settings/appearance">Browser settings</a><a href="#about?privacy">Privacy</a></p>
  </div>`;
  root.querySelector('[data-support-sign-in]')?.addEventListener('click',()=>signIn?.());
  tickPurgeCountdowns(root.querySelector('.support-page'));
  const openBug=()=>{
    const device=deviceSummary();
    const form=openForm(root,'Report a bug',
      `<label>Where did it happen?<select name="page">${options(bugPageNames)}</select></label>`+
      '<label>Short title<input name="subject" required minlength="3" maxlength="80" placeholder="e.g. Leaderboard search shows no results"></label>'+
      '<label>What happened?<textarea name="happened" rows="4" maxlength="900" required placeholder="What did you do, and what went wrong? Add your UID or character if it matters."></textarea></label>'+
      '<label>What did you expect? <small>(optional)</small><textarea name="expected" rows="2" maxlength="400"></textarea></label>'+
      `<label class="account-checkbox"><input type="checkbox" name="device" checked>Include device info <small class="support-device">${e(device)}</small></label>`,
      async data=>{
        const message=bugMessage(data, data.device==='on' ? device : '');
        await api('support',{operation:'create',category:'Bug Report',subject:data.subject,message});
        await load();
        showThanks('Thanks! Your bug report was sent. We will reply under Your tickets.');
      });
    form.closest('dialog').classList.add('support-dialog');
    form.querySelector('[type=submit]').textContent='Send bug report';
    form.elements.page.value=bugPageFor(from);
    form.elements.subject.focus();
  };
  const showThanks=text=>{
    const note=root.querySelector('.support-thanks');
    if (!note) return;
    note.textContent=text; note.hidden=false;
  };
  const openTicket=category=>{
    if (!signedIn) { signIn?.(); return; }
    if (category==='Bug Report' && canWrite) { openBug(); return; }
    const choices = canWrite ? ticketCategories : ['Privacy & Data Removal'];
    const form=openForm(root,'New support ticket',picker('category','Topic',choices)+
      '<label>Subject<input name="subject" required minlength="3" maxlength="80" placeholder="Short summary"></label>'+
      '<label>Message<textarea name="message" rows="5" maxlength="1600" required placeholder="What happened? Add your UID or the page if it helps."></textarea></label>'+
      '<fieldset data-removal-request hidden><legend>Account deletion request</legend><p>To request permanent account deletion, type DELETE. Leave this blank for other privacy requests.</p>'+
      '<p>Public UID profiles and Showcase builds stay available after account deletion.</p>'+
      '<label>Type DELETE<input name="deleteConfirmation" pattern="DELETE"></label></fieldset>',
      async data=>{
        const {deleteConfirmation,...ticket}=data;
        if (deleteConfirmation) Object.assign(ticket,{deleteConfirmation,removeShowcases:false});
        await api('support',{operation:'create',...ticket});
        await load();
        showThanks('Thanks! Your ticket was sent. We will reply under Your tickets.');
      });
    form.closest('dialog').classList.add('support-dialog');
    form.querySelector('[type=submit]').textContent='Send ticket';
    const select=form.elements.category;
    if (choices.includes(category)) select.value=category;
    const fieldset=form.querySelector('[data-removal-request]');
    const showRemoval=()=>{
      fieldset.hidden=select.value!=='Privacy & Data Removal';
      fieldset.disabled=fieldset.hidden;
    };
    select.addEventListener('change',showRemoval);
    showRemoval();
    form.elements.subject.focus();
  };
  root.querySelector('.support-topics').onclick=event=>{
    const topic=event.target.closest('[data-topic]');
    if (topic) openTicket(topic.dataset.topic);
  };
  const list=root.querySelector('.support-ticket-list');
  let offset=0;
  async function load() {
    if (!list) return;
    list.setAttribute('aria-busy','true');
    list.innerHTML='<ul class="support-ticket-rows" role="list">'+'<li class="skeleton-shape support-ticket-skeleton"></li>'.repeat(2)+'</ul>';
    try{
      const {rows}=await api('support',{operation:'list',offset});
      if(!active())return;
      list.innerHTML=rows.length ? `<ul class="support-ticket-rows" role="list">${rows.map(ticketRow).join('')}</ul>
        <div class="actions">${offset?'<button class="button" data-support-page="-1">Previous</button>':''}${rows.length===20?'<button class="button" data-support-page="1">Next</button>':''}</div>`
        : '<p class="support-empty">No tickets yet. Pick a topic above if you need help.</p>';
    }catch(error){if(active())list.innerHTML=`<p class="support-empty">${e(error.message)}</p>`;}
    finally{if(active())list.removeAttribute('aria-busy');}
  }
  if (list) list.onclick=async event=>{
    const page=event.target.closest('[data-support-page]');
    if(page){offset+=20*Number(page.dataset.supportPage);await load();return;}
    const trigger=event.target.closest('[data-ticket]');
    if(!trigger)return;
    try{
      const ticket=await api('support',{operation:'get',id:trigger.dataset.ticket});
      if(!active())return;
      const reply=(canWrite || ticket.category==='Privacy & Data Removal')&&!['Closed','Resolved'].includes(ticket.status);
      const form=openForm(root,ticket.subject,messageList(ticket)+(reply?textArea('Reply',1600):''),async data=>{
        await api('support',{operation:'reply',id:ticket.id,...data});
        await load();
      });
      form.closest('dialog').classList.add('support-dialog');
      const submit=form.querySelector('[type=submit]');
      submit.hidden=!reply; submit.textContent='Send reply';
      form.querySelector('[data-cancel]').textContent='Close';
    }catch(error){if(active())list.insertAdjacentHTML('afterbegin',`<p role="status">${e(error.message)}</p>`);}
  };
  await load();
  // #support?topic=bug opens the matching form directly (footer "Report a bug" link).
  const direct=supportTopics.find(entry=>entry[4]===topic);
  if (direct && signedIn && active() && topics.includes(direct)) openTicket(direct[0]);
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
