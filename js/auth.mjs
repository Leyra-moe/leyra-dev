import { api, demoActive, demoAvailable, resetDemo, setDemoSignedIn } from './api.mjs?v=20261215.one-version';
import { demoOwner } from './demo-owner.mjs?v=20261221.showcase-refresh-demo';
import { connectAccountMenu } from './account-menu.mjs?v=20261221.moe-texts';
import { canOpenGuideStudio, currentGuideActor } from './guide-access.mjs?v=20261218.studio-draft-import';
import { icon } from './icons.mjs?v=20261224.standard-color';

export let suggestedProfileAvatar;
export let accountSettings;
export async function accessToken() { return undefined; }
export async function connectAccount(mobile) {
  const notice=document.querySelector('#auth-status');
  const user=demoActive()?demoOwner:null;
  const identity=user?{ name:demoOwner.name, joinedAt:'2026-12-01T12:00:00Z' }:null;
  const report=message=>{if(notice)notice.textContent=message;};
  const login = document.querySelector('#discord-account');
  const begin = () => {
    if (user) return report('The local demo is already active.');
    if (setDemoSignedIn(true)) location.reload();
    else report('This browser could not start the local demo.');
  };
  if (login) {
    login.disabled = !demoAvailable();
    login.innerHTML = icon('users', 20) + '<span class="demo-login-label">Start Demo</span>';
    login.addEventListener('click', begin);
  }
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
    async accountDeleted(){resetDemo();location.reload();},
  };
  const renderMenu=connectAccountMenu({mobile,canUseGuideStudio:()=>canOpenGuideStudio(currentGuideActor()),loadProfiles:async()=> (await api('account',{operation:'state'})).owned,loadProfileAvatar:id=>api('profile',{id}),async signOut(){
    if (setDemoSignedIn(false)) location.reload();
    else report('This browser could not sign out of the local demo.');
  }});

  const status=document.querySelector('#demo-state');
  if(status)status.textContent=user?'Akame · Demo Owner. Changes stay in this browser.':'This demo is only available on the Leyra Dev site.';
  renderMenu(user,identity);
  if(user){
    for(const avatar of document.querySelectorAll('#account-nav [data-account-avatar]'))avatar.innerHTML=icon('users');
  }
}
