import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const routes = JSON.parse(readFileSync('content/pages.json','utf8'));
const fragments = JSON.parse(readFileSync('content/fragments.json','utf8'));
assert.equal(Object.keys(routes).length,126);
assert.equal(Object.keys(routes).filter(r=>r.startsWith('/blog-')&&r.endsWith('.html')).length,88);
assert.equal(Object.keys(routes).filter(r=>!r.endsWith('.html')).length,38);
assert.ok(routes['/']&&routes['/booking/']&&routes['/fleet/']&&routes['/blog/']);
for (const [route,page] of Object.entries(routes)) {
  assert.ok(page.title && page.description,route);
  for (const part of page.parts) assert.ok(fragments[part.fragment],route);
  for (const script of page.scripts) assert.ok(existsSync('public/scripts/'+script),script);
}
console.log('PASS: 38 core pages + 88 blog previews, metadata, markup references and interaction assets.');
