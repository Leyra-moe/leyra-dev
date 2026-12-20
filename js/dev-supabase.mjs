// GitHub Pages staging only. Never copy these settings into production.
export const devProject = 'https://mgqvdjxvbgzlqejzbqhg.supabase.co';
export const devPublishableKey = 'sb_publishable_BEkiff2CJLcKqnNvHRPj8A_EB_p5Rzw';
export const devSite = 'https://leyra-moe.github.io/leyra-dev/';
export function isDevWriteLocation({ origin = '', pathname = '' } = {}) {
  const site = new URL(devSite);
  return origin === site.origin && (pathname === site.pathname.slice(0, -1) || pathname.startsWith(site.pathname));
}
