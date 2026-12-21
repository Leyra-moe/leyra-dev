import { demoActive, demoAvailable } from './api.mjs?v=20261215.one-version';
import { demoOwner } from './demo-owner.mjs?v=20261221.showcase-refresh-demo';
import { can } from './guide-store.mjs?v=20261218.studio-draft-import';

const demoGuideOwner = Object.freeze({ id: demoOwner.id, role: 'owner', name: demoOwner.name });
export const guideReader = Object.freeze({ id: null, role: 'reader', name: 'Guest' });

// Dev preview only. A real deployment must resolve identity and guide roles on the server.
export function currentGuideActor() {
  return demoAvailable() && demoActive() ? demoGuideOwner : guideReader;
}
export function canOpenGuideStudio(actor) {
  return can.create(actor) || can.review(actor);
}
