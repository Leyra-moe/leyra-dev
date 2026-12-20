// GitHub Pages hosts that serve this preview. The old user-site host is kept so
// links to it keep the preview behaviour if it is ever restored.
export const devPreviewHosts = ['leyra-moe.github.io', 'leyra-org.github.io', 'leyraindex.github.io'];
export const devPreviewRoot = '/leyra-dev';

export const isDevPreviewHost = hostname => devPreviewHosts.includes(hostname);
export function isDevPreview({ hostname = '', pathname = '' } = {}) {
  return isDevPreviewHost(hostname) && (pathname === devPreviewRoot || pathname.startsWith(devPreviewRoot + '/'));
}
