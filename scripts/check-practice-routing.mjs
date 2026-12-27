import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { practiceHref } from '../website/lib/practice-routing.mjs';
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)));
assert.equal(config.rewrites.find(r => r.has?.some(h => h.type === 'host' && h.value === 'dev.oceanheart.ai')).destination, '/dev');
assert.deepEqual(config.rewrites.at(-1), {source: '/', destination: '/home'});
// A physical root index silently overrides Vercel's hostname rewrite.
assert.ok(!(await readdir(new URL('../public/', import.meta.url))).some(name => /^index\./.test(name)), 'Vercel treats any index.* file as a root document');
await access(new URL('../public/dev.html', import.meta.url));
for (const route of ['practice','breathwork','deep-tissue-massage','events','privacy','terms']) {
 assert.equal(practiceHref('/'+route,'localhost'),'/'+route);
 assert.equal(practiceHref('/'+route,'dev.oceanheart.ai'),'https://www.oceanheart.ai/'+route);
 const html=await readFile(new URL(`../public/${route}.html`,import.meta.url),'utf8');
 assert.ok(html.includes('https://www.oceanheart.ai/'+route));
}
const retired = ['/sessions', '/act', '/human-work'];
for (const route of retired) {
 for (const source of [route, route + '/']) {
  assert.deepEqual(config.redirects.find(r => r.source === source),
   { source, destination: 'https://www.oceanheart.ai/', permanent: true });
 }
 for (const suffix of ['.html', '.rsc', '/index.html']) {
  await assert.rejects(access(new URL('../public' + route + suffix, import.meta.url)), {code:'ENOENT'});
 }
}
for (const route of ['systems-work','conversations-with-ai','selected-work','selected-work/the-pit','engineering','cv']) {
 assert.equal(practiceHref('/'+route,'www.oceanheart.ai'),'https://dev.oceanheart.ai/'+route);
 assert.equal(practiceHref('/'+route,'preview.vercel.app'),'/'+route);
}
assert.equal(practiceHref('/dev','www.oceanheart.ai'),'https://dev.oceanheart.ai/');
assert.equal(practiceHref('#book','www.oceanheart.ai'),'#book');
assert.equal(practiceHref('mailto:rick@oceanheart.ai','dev.oceanheart.ai'),'mailto:rick@oceanheart.ai');
const home=await readFile(new URL('../public/home.html',import.meta.url),'utf8');
assert.ok(home.includes('rel="canonical" href="https://www.oceanheart.ai/"'));
assert.ok(home.includes('<title>oceanheart.ai'));
assert.ok(home.includes('Rick Hallett. Therapist. AI&nbsp;engineer.'));
assert.ok(!home.includes('noindex'));
assert.ok(home.includes('an hour together is £80'));
assert.equal(home.match(/href="\/book"/g).length, 2, 'Booking is in the navigation and the closing section');
assert.ok(!home.includes('target="_blank"'));
for (const name of ['index', 'cancel']) {
 const page=await readFile(new URL(`../public/book/${name}.html`,import.meta.url),'utf8');
 assert.ok(page.includes('</svg> oceanheart.ai</a>'));
 for (const [, file] of page.matchAll(/(?:src|href)="(\/book\/[^"]+)"/g)) await access(new URL('../public' + file, import.meta.url));
}
assert.ok(!home.includes('London average'));
for (const link of ['/privacy', '/terms', 'https://www.policybee.co.uk/professional-indemnity-insurance']) {
 assert.ok(home.slice(home.indexOf('<footer>')).includes(`href="${link}"`), 'Missing footer link ' + link);
}
const assets = [...home.matchAll(/(?:src|href|poster)="(\/assets\/(?:home|daybreak)\/[^"]+)"/g)];
assert.ok(assets.length > 0);
for (const [, file] of assets) await access(new URL('../public' + file, import.meta.url));
const flagship=await readFile(new URL('../public/flagship.html',import.meta.url),'utf8');
const studio=await readFile(new URL('../public/studio.html',import.meta.url),'utf8');
assert.ok(flagship.includes('Put the power'));
assert.ok(flagship.includes('to change things'));
assert.ok(flagship.includes('rel="canonical" href="https://www.oceanheart.ai"'));
assert.ok(studio.includes('Put the power'));
assert.ok(studio.includes('https://www.oceanheart.ai/studio'));
assert.ok(!flagship.includes('aria-label="Studio possibilities"'));
assert.ok(!studio.includes('aria-label="Studio possibilities"'));
assert.ok(flagship.includes('href="/the-technical-bit"'));
for (const route of retired) assert.ok(!flagship.includes(`href="${route}"`));
assert.ok(!flagship.includes('href="/dev"'));
assert.ok(!flagship.includes('href="/systems-work"'));
const technical=await readFile(new URL('../public/the-technical-bit.html',import.meta.url),'utf8');
assert.ok(technical.includes('Studio system architecture'));
assert.ok(technical.includes('Workflow execution'));
assert.ok(technical.includes('real-client billing remains a separate milestone'));
const navigation=await readFile(new URL('../website/app/components/practice.ts',import.meta.url),'utf8');
const headerNavigation=navigation.match(/flagshipNavigation = (\[[^;]+\])/s)?.[1] ?? '';
const footerNavigation=navigation.match(/flagshipFooterNavigation = (\[[^;]+\])/s)?.[1] ?? '';
for (const route of ['/consulting', '/about']) {
 assert.ok(!headerNavigation.includes(`'${route}'`), `${route} stays out of the flagship header`);
 assert.ok(footerNavigation.includes(`'${route}'`), `${route} remains in the flagship footer`);
}
console.log('Homepage, booking page, Studio, technical page and dev routing verified.');
