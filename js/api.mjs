import { createDemoApi } from './demo-owner.mjs?v=20261214.dev-owner-demo';
import { isDevWriteLocation } from './dev-supabase.mjs?v=20261206.isolated-dev';

const sessionKey = 'leyra-dev.owner-demo.enabled';
function storage(name) { try { return globalThis[name]; } catch { return undefined; } }
export function demoActive() {
  try { return isDevWriteLocation(globalThis.location ?? {}) && storage('sessionStorage')?.getItem(sessionKey)==='yes'; }
  catch { return false; }
}
const local = createDemoApi({storage:storage('localStorage'),isActive:demoActive});
export function startDemo() {
  if (!isDevWriteLocation(globalThis.location ?? {})) return false;
  try { storage('sessionStorage')?.setItem(sessionKey,'yes');return demoActive(); } catch { return false; }
}
export function endDemo() { try { storage('sessionStorage')?.removeItem(sessionKey); } catch {} }
export function resetDemo() { if (demoActive()) local.reset(); }
export function setApiSessionProvider() {
  // The demo cannot accept a real session or an access token.
}
export async function api(action,options={}) {
  if (!isDevWriteLocation(globalThis.location ?? {})) throw new Error('This demo is only available on the Leyra Dev site.');
  return local.api(action,options);
}
