/**
 * Convert the previous static demo's HTML into data consumed by React server components.
 * Run: node scripts/import-legacy.mjs /absolute/path/to/legacy/dist
 */
import { parse } from 'parse5';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';

const dist = resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('Pass the original demo dist/ directory.');
const output = resolve('content');
mkdirSync(output, { recursive: true });

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith('.html') ? [join(dir, entry.name)] : []
  );
}
function attr(node, name) { return node.attrs?.find(a => a.name === name)?.value; }
function descendants(node, tag) {
  return [ ...(node.tagName === tag ? [node] : []), ...(node.childNodes ?? []).flatMap(n => descendants(n, tag)) ];
}
function text(node) {
  return node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(text).join('');
}
function serializeNode(node) {
  if (node.nodeName === '#text') return node.value;
  if (!node.tagName || node.tagName === 'script') return null;
  const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.value]));
  const preserve = !['table','thead','tbody','tfoot','tr','colgroup'].includes(node.tagName);
  const children = (node.childNodes ?? []).map(serializeNode).filter(n =>
    n !== null && (preserve || typeof n !== 'string' || n.trim())
  );
  return { tag: node.tagName, attrs, children };
}
const fragments = {};
const pages = {};
function store(node) {
  const value = serializeNode(node);
  const hash = createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 20);
  fragments[hash] ??= value;
  return hash;
}
for (const file of files(dist).sort()) {
  const rel = relative(dist, file).split(sep).join('/');
  const route = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -'index.html'.length) : '/' + rel;
  const document = parse(readFileSync(file, 'utf8'));
  const head = descendants(document, 'head')[0];
  const body = descendants(document, 'body')[0];
  const title = text(descendants(head, 'title')[0]);
  const description = attr(descendants(head, 'meta').find(n => attr(n, 'name') === 'description') ?? {}, 'content') ?? '';
  const scripts = descendants(head, 'script').map(n => attr(n,'src')?.split('/').pop()).filter(Boolean);
  const parts = [];
  for (const node of body.childNodes ?? []) {
    if (!node.tagName || node.tagName === 'script') continue;
    parts.push({ kind: node.tagName, fragment: store(node) });
  }
  if (pages[route]) throw new Error('Duplicate route: ' + route);
  pages[route] = { title, description, scripts, parts };
}
writeFileSync(join(output, 'pages.json'), JSON.stringify(pages, null, 2) + '\n');
writeFileSync(join(output, 'fragments.json'), JSON.stringify(fragments) + '\n');
console.log('Imported', Object.keys(pages).length, 'routes; distinct markup fragments:', Object.keys(fragments).length);
