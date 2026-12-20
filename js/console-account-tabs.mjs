const tabs = [['overview','Overview'],['genshin','Genshin'],['permissions','Permissions']];
const prefix = 'console-account-';

export function accountTabMarkup(content) {
  const available = tabs.filter(([key]) => content[key]);
  return `<div class="admin-profile-tabs" role="tablist" aria-label="Account details">${available.map(([key,label],i) =>
    `<button type="button" role="tab" id="${prefix}tab-${key}" aria-controls="${prefix}panel-${key}" aria-selected="${i===0}" tabindex="${i===0 ? 0 : -1}">${label}</button>`
  ).join('')}</div>${available.map(([key],i) =>
    `<div class="admin-profile-tab-panel" role="tabpanel" id="${prefix}panel-${key}" aria-labelledby="${prefix}tab-${key}" tabindex="0"${i===0 ? '' : ' hidden'}>${content[key]}</div>`
  ).join('')}`;
}
export function connectAccountTabs(dialog) {
  const tablist = dialog.querySelector('.admin-profile-tabs');
  const buttons = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = buttons.map(button => dialog.querySelector('#'+button.getAttribute('aria-controls')));
  const select = (index, focus=false) => {
    buttons.forEach((button,i) => {
      button.setAttribute('aria-selected', String(i===index));
      button.tabIndex=i===index ? 0 : -1;
      panels[i].hidden=i!==index;
    });
    if (focus) buttons[index].focus();
  };
  buttons.forEach((button,index) => {
    button.addEventListener('click',()=>select(index));
    button.addEventListener('keydown',event=>{
      const next = event.key==='ArrowRight' ? (index+1)%buttons.length
        : event.key==='ArrowLeft' ? (index+buttons.length-1)%buttons.length
        : event.key==='Home' ? 0 : event.key==='End' ? buttons.length-1 : -1;
      if(next<0)return;
      event.preventDefault();
      select(next,true);
    });
  });
}
