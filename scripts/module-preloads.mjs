// Lists every module app.mjs loads at start-up and writes them as <link rel="modulepreload">
// into index.html, so the browser fetches them in parallel instead of one import level at a time.
// Run `node scripts/module-preloads.mjs` after changing an import or a ?v= version.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const staticImport = /^\s*(?:import|export)\b[^'"]*?(?:from\s*)?'\.\/([\w-]+\.mjs)(\?v=[\w.-]+)?'/gm;
const start = '<!-- module-preloads:start -->';
const end = '<!-- module-preloads:end -->';

export function startupModules() {
  const seen = new Map();
  const visit = file => {
    const source = readFileSync(new URL('js/' + file, root), 'utf8');
    for (const [, name, version = ''] of source.matchAll(staticImport)) {
      if (seen.has(name)) continue;
      seen.set(name, `js/${name}${version}`);
      visit(name);
    }
  };
  visit('app.mjs');
  return [...seen.values()];
}

export function preloadBlock() {
  return [start, ...startupModules().map(href => `  <link rel="modulepreload" href="${href}">`), `  ${end}`].join('\n');
}

export function withPreloads(html) {
  const from = html.indexOf(start), to = html.indexOf(end);
  if (from < 0 || to < 0) throw new Error('index.html has no module-preloads block');
  return html.slice(0, from) + preloadBlock() + html.slice(to + end.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('index.html', root);
  writeFileSync(file, withPreloads(readFileSync(file, 'utf8')));
  console.log(`index.html: ${startupModules().length} module preloads`);
}
