import test from 'node:test';
import assert from 'node:assert/strict';
import { pageSkeleton, pageSkeletonKind, collectionGridSkeleton, achievementPageSkeleton, profileBuildSkeleton } from '../js/skeleton.mjs';

test('calculator mirrors portrait, levels, talents, and materials panels', () => {
  const page = pageSkeleton('calculator', {withBack:false});
  assert.match(page, /<h1>Upgrade Calculator<\/h1>/);
  assert.match(page, /planner-portrait.*planner-progression.*planner-talent-plan.*planner-result/s);
});

test('Database detail reflects the category without duplicating section navigation', () => {
  const chars = pageSkeleton(pageSkeletonKind('characters', true, true), {withBack:false,gameCategory:'characters'});
  const sets = pageSkeleton(pageSkeletonKind('artifacts', true, true), {withBack:false,gameCategory:'artifacts'});
  assert.match(chars, /game-banner-art.*game-facts.*game-section/s);
  assert.equal((chars.match(/<dt>/g)||[]).length, 5);
  assert.doesNotMatch(sets, /<dt>|skeleton-route-back/);
});

test('announcement list and detail loaders use their real containers', () => {
  assert.match(pageSkeleton('announcements'), /home-announcement-list.*home-news-card/s);
  assert.match(pageSkeleton(pageSkeletonKind('announcements',true,false)), /panel details prose.*announcement-body/s);
  assert.match(pageSkeleton('announcements'), /skeleton-route-back/);
  assert.doesNotMatch(pageSkeleton('announcements',{withBack:false}), /skeleton-route-back/);
});

test('Support distinguishes the signed-in ticket list and guest cards', () => {
  assert.match(pageSkeleton('support',{settingsGuest:true}), /guest-settings-layout/);
  assert.match(pageSkeleton('support',{settingsGuest:false}), /route-support-tickets/);
});

test('progress tabs do not show an extra Back placeholder or guest sign-in for members', () => {
  const markup = pageSkeleton('achievements',{withBack:false,settingsGuest:false,achievementsPreview:true});
  assert.doesNotMatch(markup,/achievement-skeleton-back|>Sign in</);
  assert.match(markup,/Account sync is unavailable/);
});

test('public profile loader matches the profile identity rather than obsolete user-cover', () => {
  const markup = pageSkeleton('public-profile');
  assert.match(markup,/leyra-profile-hero.*leyra-profile-banner.*leyra-profile-avatar.*user-profile-avatar/s);
  assert.doesNotMatch(markup,/user-cover/);
});

test('collection and achievements reserve the controls unique to each view', () => {
  assert.match(collectionGridSkeleton('weapons'),/collection-weapon-portrait/);
  assert.doesNotMatch(collectionGridSkeleton('characters'),/collection-weapon-portrait/);
  assert.match(achievementPageSkeleton(false),/achievement-toolbar/);
  assert.doesNotMatch(achievementPageSkeleton(true),/achievement-toolbar/);
});
test('embedded Showcase build skips the analyzer placeholder but standalone retains it', () => {
  assert.doesNotMatch(profileBuildSkeleton(),/skeleton-build-analysis/);
  assert.match(pageSkeleton('build'),/skeleton-build-analysis/);
});
