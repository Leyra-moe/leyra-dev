import { api, demoActive, startDemo, endDemo, resetDemo } from './api.mjs?v=20261214.dev-owner-demo';
import { demoOwner } from './demo-owner.mjs?v=20261214.dev-owner-demo';
import { connectAccountMenu } from './account-menu.mjs?v=20261209.uid-picker-portraits';
import { icon } from './icons.mjs?v=20261206.release-v2';

export let suggestedProfileAvatar;
export let accountSettings;
export async function accessToken() { return undefined; }
export async function connectAccount(mobile) {
  const button=document.querySelector('#discord-account');
  const notice=document.querySelector('#auth-status');
  const reset=document.querySelector('#demo-reset');
  const user=demoActive()?demoOwner:null;
  const identity=user?{ name:demoOwner.name, joinedAt:'2026-12-01T12:00:00Z' }:null;
  const report=message=>{if(notice)notice.textContent=message;};
  const begin=()=>{
    if(user)return;
    if(startDemo())location.reload();
    else report('The demo needs session storage on the Leyra Dev site.');
  };
  accountSettings={
    currentUser:()=>user?.id, identity:()=>identity,
    leaderboardSyncEnabled:false,
    fetchLeaderboardFavorites:async()=>({}),
    setHeaderName(name,owner,username){ if(user&&owner===user.id)renderMenu(user,identity,name||demoOwner.name,username||demoOwner.username); },
    async update(){ throw new Error('External account settings are disabled in this demo.'); },
    async privacyRequest(operation, options, owner){
      if(!user||owner!==user.id)throw new Error('Start the local demo first.');
      const result=await api('account',{operation,...options});
      if(['verify','unlink','remove','restore'].includes(operation))window.dispatchEvent(new Event('leyra:ownership'));
      return result;
    },
    reauthenticate:begin,
    async accountDeleted(){resetDemo();endDemo();location.reload();},
  };
  const renderMenu=connectAccountMenu({mobile,loadProfiles:async()=> (await api('account',{operation:'state'})).owned,loadProfileAvatar:id=>api('profile',{id}),async signOut(){ endDemo();location.reload(); }});
  if(button){
    button.textContent='Start Demo';
    button.setAttribute('aria-label','Start Demo');
    button.disabled=false;
    button.addEventListener('click',begin);
  }
  const status=document.querySelector('#demo-state');
  if(status)status.textContent=user?'Demo Owner · changes stay in this browser.':'No login required. Start the demo to try the Owner controls.';
  if(reset){reset.hidden=!user;reset.addEventListener('click',()=>{
    if(!confirm('Reset the fictional demo data in this browser?'))return;
    resetDemo();location.reload();
  });}
  renderMenu(user,identity);
  if(user){
    for(const avatar of document.querySelectorAll('#account-nav [data-account-avatar]'))avatar.innerHTML=icon('users');
  }
}
