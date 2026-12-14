import { createDemoApi } from './demo-owner.mjs?v=20261214.dev-owner-auto';
import { isDevWriteLocation } from './dev-supabase.mjs?v=20261206.isolated-dev';

function storage(name) { try { return globalThis[name]; } catch { return undefined; } }
// This only selects the local simulator on the exact Dev project URL.
export function demoActive() { return isDevWriteLocation(globalThis.location ?? {}); }
const local = createDemoApi({storage:storage('localStorage'),isActive:demoActive});
export function resetDemo() { if (demoActive()) local.reset(); }
export function setApiSessionProvider() {
  // The demo cannot accept a real session or an access token.
}
export async function api(action,options={}) {
  if (!isDevWriteLocation(globalThis.location ?? {})) throw new Error('This demo is only available on the Leyra Dev site.');
  return local.api(action,options);
}
