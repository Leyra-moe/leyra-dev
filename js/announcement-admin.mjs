import { escapeText as e } from './views.mjs?v=20261206.directory-achievements-live';

export function connectAnnouncementsAdmin(root, api, active) {
  const request = (operation, data = {}) => api('admin',{ section:'announcements',operation,...data });
  root.innerHTML = `<button class="button primary" id="announcement-new">New announcement</button>
    <p id="announcement-admin-status" role="status"></p><div id="announcement-admin-list"></div><div class="actions" id="announcement-admin-pages"></div>
    <dialog id="announcement-editor" aria-labelledby="announcement-editor-title">
      <h3 id="announcement-editor-title">Announcement editor</h3>
      <form class="account-form" id="announcement-form">
        <label>Title<input name="title" minlength="3" maxlength="100" required></label>
        <label>Version<input name="version" maxlength="32" required></label>
        <label>Short description<textarea name="summary" minlength="5" maxlength="240" required></textarea></label>
        <label>Full announcement<textarea name="body" minlength="5" maxlength="6000" rows="5" required></textarea></label>
        <div class="actions"><button type="button" class="button" data-preview>Preview</button><button type="submit" class="button primary">Save</button><button type="button" class="button" data-close>Cancel</button></div>
        <div id="announcement-preview" class="prose" hidden></div><p data-editor-status role="status"></p>
      </form>
    </dialog>`;
  const editor = root.querySelector('#announcement-editor');
  const form = editor.querySelector('form');
  const preview = editor.querySelector('#announcement-preview');
  const editorStatus = editor.querySelector('[data-editor-status]');
  const list = root.querySelector('#announcement-admin-list');
  const pages = root.querySelector('#announcement-admin-pages');
  const status = root.querySelector('#announcement-admin-status');
  let offset = 0, entries = [], editing;
  const labels = { publish:'Publish',unpublish:'Unpublish',pin:'Pin to homepage',unpin:'Unpin',archive:'Archive' };
  const button = (operation,label) => `<button class="button" type="button" data-operation="${operation}">${label}</button>`;
  function open(entry) {
    editing = entry?.id;
    for (const field of ['title','version','summary','body']) form.elements[field].value = entry?.[field] ?? '';
    form.querySelector('[type=submit]').textContent = entry ? 'Save changes' : 'Save draft';
    editorStatus.textContent = '';
    preview.hidden = true;
    editor.showModal();
  }
  async function load() {
    try {
      const {rows} = await request('read',{offset});
      if(!active()) return;
      entries = rows.slice(0,20);
      list.innerHTML = entries.length ? entries.map(entry=>`<article class="panel details admin-card" data-announcement="${e(entry.id)}">
        <h3>${e(entry.title)}</h3><p>v${e(entry.version)} · ${e(entry.status)}${entry.pinned?' · Pinned':''}</p><p>${e(entry.summary)}</p>
        <div class="actions">${button('edit','Edit / preview')}${(entry.status==='published'
          ? ['unpublish',entry.pinned?'unpin':'pin','archive']
          : entry.status==='archived' ? ['publish'] : ['publish','archive']).map(action=>button(action,labels[action])).join('')}</div>
      </article>`).join('') : '<p>No announcements yet.</p>';
      pages.innerHTML = (offset ? button('previous','Previous') : '') + (rows.length>20 ? button('next','Next') : '');
    } catch (error) {
      if(active()) status.textContent = error.message;
    }
  }
  root.querySelector('#announcement-new').onclick = ()=>open();
  form.querySelector('[data-close]').onclick = ()=>editor.close();
  form.querySelector('[data-preview]').onclick = ()=>{
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    preview.innerHTML = `<p>Preview · v${e(values.version)}</p><h4>${e(values.title)}</h4><p>${e(values.summary)}</p><p class="announcement-body">${e(values.body)}</p>`;
    preview.hidden = false;
  };
  form.onsubmit = async event=>{
    event.preventDefault();
    const save = event.submitter;
    save.disabled = true;
    try {
      await request('save',{id:editing,...Object.fromEntries(new FormData(form))});
      if(active()) {
        editor.close();
        status.textContent = editing ? 'Changes saved.' : 'Draft saved.';
        await load();
      }
    } catch(error) {
      if(active()) editorStatus.textContent = error.message;
    } finally { save.disabled = false; }
  };
  list.onclick = async event=>{
    const action = event.target.closest('button[data-operation]');
    if (!action) return;
    const entry = entries.find(item=>item.id===action.closest('[data-announcement]').dataset.announcement);
    if (!entry) return;
    const operation = action.dataset.operation;
    if (operation==='edit') { open(entry);return; }
    action.disabled = true;
    try {
      await request(operation,{id:entry.id});
      if(active()) { status.textContent = 'Announcement updated.';await load(); }
    } catch(error) {
      if(active()) status.textContent = error.message;
    } finally { action.disabled = false; }
  };
  pages.onclick = event=>{
    const button = event.target.closest('button[data-operation]');
    if(!button) return;
    offset += button.dataset.operation==='next' ? 20 : -20;
    void load();
  };
  void load();
}
