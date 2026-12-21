import { createDemoApi } from './demo-owner.mjs?v=20261221.showcase-refresh-demo';
import { isDevWriteLocation } from './dev-supabase.mjs?v=20261220.moe-host';

function storage(name) { try { return globalThis[name]; } catch { return undefined; } }
// This only selects the local simulator on the exact Dev project URL.
export const demoAvailable = () => isDevWriteLocation(globalThis.location ?? {});
const signedOutKey = 'leyra-dev.signed-out.v1';
export function demoActive() {
  if (!demoAvailable()) return false;
  try { return storage('sessionStorage')?.getItem(signedOutKey) !== '1'; }
  catch { return true; }
}
export function setDemoSignedIn(signedIn) {
  if (!demoAvailable()) return false;
  const session = storage('sessionStorage');
  try {
    if (!session) return false;
    if (signedIn) session.removeItem(signedOutKey);
    else session.setItem(signedOutKey, '1');
    return demoActive() === Boolean(signedIn);
  } catch { return false; }
}
const local = createDemoApi({storage:storage('localStorage'),isActive:demoActive});
export function resetDemo() { if (demoActive()) local.reset(); }
export function setApiSessionProvider() {
  // The demo cannot accept a real session or an access token.
}
export async function api(action,options={}) {
  if (!isDevWriteLocation(globalThis.location ?? {})) throw new Error('This demo is only available on the Leyra Dev site.');
  return local.api(action,options);
}
