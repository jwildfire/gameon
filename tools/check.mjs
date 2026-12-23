// Checks the arcade in real browsers. Nothing is installed: say where Playwright already is.
//   PLAYWRIGHT_DIR=<folder with node_modules/playwright> node tools/check.mjs [chromium firefox webkit]
//   node tools/check.mjs --live      only asks the real addresses for a 200 (needs the internet, no Playwright)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { forwards } from './make-forwards.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = 'https://jwildfire.github.io';
const games = JSON.parse(readFileSync(path.join(ROOT, 'games.json'), 'utf8'));
const args = process.argv.slice(2);
let bad = 0, good = 0;
function check(ok, what, detail) {
  if (ok) { good++; return; }
  bad++;
  console.log(`  FAIL  ${what}${detail ? `: ${detail}` : ''}`);
}
const read = f => readFileSync(path.join(ROOT, f), 'utf8');

if (args.includes('--live')) {
  const urls = [`${LIVE}/gameon/`, `${LIVE}/gameon/share.png`, ...games.map(g => g.url), ...games.map(g => g.repo), ...forwards.map(f => `${LIVE}/gameon/${f.file.replace('index.html', '')}`)];
  for (const url of [...new Set(urls)]) {
    let status = 'no answer';
    try { status = (await fetch(url)).status; } catch (e) { /* reported below */ }
    check(status === 200, url, String(status));
  }
  console.log(`live: ${good} good, ${bad} bad`);
  process.exit(bad ? 1 : 0);
}

// ---------- Files ----------
const urls = games.map(g => g.url);
check(new Set(games.map(g => g.slug)).size === games.length, 'every slug is used once');
for (const g of games) {
  for (const k of ['slug', 'title', 'blurb', 'credit', 'color', 'cover', 'url', 'repo']) check(g[k], `${g.slug} has ${k}`);
  check(existsSync(path.join(ROOT, g.cover)), `${g.slug} cover exists`, g.cover);
  check(/^https:\/\/jwildfire\.github\.io\/[a-z0-9-]+\/([a-z0-9-]+\/)?$/.test(g.url), `${g.slug} address`, g.url);
}
// Width and height of a jpg, from its frame header.
function jpgSize(b) {
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if ([0xc0, 0xc1, 0xc2].includes(b[i + 1])) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`;
  return 'unknown';
}
games.forEach((g, i) => {
  const size = jpgSize(readFileSync(path.join(ROOT, g.cover)));
  check(size === (i === 0 || i === 7 ? '1170x780' : '800x450'), `${g.slug} cover size`, size);
});
const covers = readdirSync(path.join(ROOT, 'covers')).filter(f => !f.startsWith('.'));
for (const f of covers) check(games.some(g => g.cover === `covers/${f}`), `covers/${f} is used`);
for (const f of forwards) {
  check(existsSync(path.join(ROOT, f.file)), `${f.file} exists`);
  if (!existsSync(path.join(ROOT, f.file))) continue;
  const html = read(f.file);
  check(html.includes(`content="0; url=${f.url}"`) && html.includes(`location.replace('${f.url}'`) && html.includes(`href="${f.url}"`), `${f.file} goes to ${f.url}`);
  check(f.file === 'new/index.html' ? f.url === `${LIVE}/gameon/` : urls.includes(f.url), `${f.file} points at a game in games.json`, f.url);
}
for (const f of readdirSync(path.join(ROOT, 'games'), { recursive: true })) {
  if (statSync(path.join(ROOT, 'games', f)).isFile()) check(forwards.some(x => x.file === `games/${f}`), `games/${f} is a forward`);
}
const png = readFileSync(path.join(ROOT, 'share.png'));
check(png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630, 'share.png is 1200x630');
for (const i of JSON.parse(read('manifest.webmanifest')).icons) check(existsSync(path.join(ROOT, i.src)), `icon ${i.src}`);

// ---------- Browsers ----------
if (!process.env.PLAYWRIGHT_DIR) {
  console.log('Set PLAYWRIGHT_DIR to a folder whose node_modules has Playwright to run the browser checks.');
  process.exit(1);
}
const pw = createRequire(path.join(path.resolve(process.env.PLAYWRIGHT_DIR), 'package.json'))('playwright');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };

// What GitHub Pages would answer for an address on jwildfire.github.io.
function pages(pathname) {
  let file = path.join(ROOT, decodeURIComponent(pathname).replace(/^\/gameon\//, '/'));
  if (pathname.startsWith('/gameon/') && file.startsWith(ROOT + path.sep) || file === ROOT) {
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (existsSync(file)) return { status: 200, contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: readFileSync(file) };
  }
  if (urls.some(u => new URL(u).pathname === pathname)) return { status: 200, contentType: 'text/html', body: '<title>a game</title>' };
  return { status: 404, contentType: 'text/html', body: read('404.html') };
}
const server = createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  // The optional family list: an empty one here, so its absence is not an error in the console.
  const a = p.endsWith('/games.local.json') ? { status: 200, contentType: 'application/json', body: '[]' } : pages(p);
  res.writeHead(a.status, { 'content-type': a.contentType });
  res.end(a.body);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const BASE = `http://127.0.0.1:${server.address().port}/gameon/`;

async function run(engine) {
  const browser = await pw[engine].launch();
  const say = what => `${engine}: ${what}`;
  try {
    const errors = [], foreign = [];
    // A page that notes console errors, and requests to any other host.
    const open = async (options, home) => {
      const context = await browser.newContext(options);
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', r => { if (/^http/.test(r.url()) && new URL(r.url()).host !== new URL(home).host) foreign.push(r.url()); });
      return page;
    };

    // Three sizes, light and dark
    for (const [width, height, across] of [[390, 844, 2], [820, 1180, 3], [1280, 800, 4]]) {
      for (const colorScheme of ['light', 'dark']) {
        const page = await open({ viewport: { width, height }, colorScheme }, BASE);
        await page.goto(BASE);
        await page.waitForSelector('.tile');
        const size = `${width}x${height} ${colorScheme}`;
        const got = await page.evaluate(async () => {
          const tiles = [...document.querySelectorAll('.tile')];
          for (const t of tiles) { t.scrollIntoView(); await new Promise(r => setTimeout(r, 30)); }
          await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
          scrollTo(0, 0);
          const box = e => e.getBoundingClientRect();
          const sw = [...document.querySelectorAll('body *, html > *')].filter(e => e.shadowRoot);
          const gh = document.querySelector('.gh'), g = box(gh);
          return {
            links: tiles.map(t => t.href), titles: tiles.map(t => t.querySelector('h2').textContent),
            pictures: [...document.querySelectorAll('.cover img')].filter(i => i.naturalWidth > 0).length,
            small: tiles.filter(t => box(t).width < 140 || box(t).height < 44).length,
            across: new Set(tiles.slice(1).map(t => Math.round(box(t).left))).size,
            wide: document.documentElement.scrollWidth - innerWidth,
            theme: document.documentElement.dataset.theme,
            gh: gh.getAttribute('aria-label') + ' ' + gh.href,
            ghClear: gh.contains(document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2)) && innerWidth - g.right < 60,
            shadow: sw.length, font: document.fonts.check('20px "Lilita One"'),
          };
        });
        check(JSON.stringify(got.links) === JSON.stringify(urls), say(`${size} all ${games.length} tiles, in order, to the right address`));
        check(JSON.stringify(got.titles) === JSON.stringify(games.map(g => g.title)), say(`${size} titles`));
        check(got.pictures === games.length, say(`${size} covers load`), `${got.pictures} of ${games.length}`);
        check(got.small === 0 && got.wide <= 0, say(`${size} tiles are big enough and nothing runs off the side`), JSON.stringify([got.small, got.wide]));
        check(got.across >= across, say(`${size} at least ${across} columns`), String(got.across));
        check(got.theme === colorScheme, say(`${size} follows the device's light or dark setting`));
        check(got.gh === 'GitHub repository https://github.com/jwildfire/gameon' && got.ghClear, say(`${size} GitHub icon at the right, nothing over it`), got.gh);
        check(got.font, say(`${size} title font loads`));
        await page.context().close();
      }
    }

    // The switch sits in the header and covers no words, in normal and in weird
    const overlaps = () => {
      const words = e => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; };
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const sw = document.querySelector('weirdmode-switch'), look = sw.getBoundingClientRect(), gh = document.querySelector('.gh').getBoundingClientRect();
      const out = [];
      if (!sw.closest('.top') || document.querySelectorAll('weirdmode-switch').length !== 1) out.push('the switch is not in the header');
      if (gh.right < look.right - 1 || hit(look, gh)) out.push('the GitHub icon is not the far right one');
      if (look.left < 0 || gh.right > innerWidth) out.push('the header runs off the side');
      for (const e of document.querySelectorAll('.logo, .tag, .pick, .words h2, .words p')) if (words(e).some(r => hit(r, look) || hit(r, gh))) out.push(`over "${e.textContent}"`);
      for (const t of document.querySelectorAll('.tile')) {
        const play = t.querySelector('.play').getBoundingClientRect(), title = t.querySelector('h2');
        if (words(title).some(r => hit(r, play) || r.right > t.getBoundingClientRect().right)) out.push(`play button over "${title.textContent}"`);
        title.scrollIntoView({ block: 'center' });
        const b = words(title)[0], top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        if (!t.contains(top)) out.push(`something is over "${title.textContent}"`);
      }
      return out;
    };
    // Rows with no gap: the tiles and the space between them add up to the whole shelf.
    const holes = () => {
      const s = getComputedStyle(document.querySelector('.shelf')), gap = parseFloat(s.columnGap);
      const all = [...document.querySelectorAll('.shelf li')].map(e => e.getBoundingClientRect());
      const [l, r, t, b] = [Math.min(...all.map(x => x.left)), Math.max(...all.map(x => x.right)), Math.min(...all.map(x => x.top)), Math.max(...all.map(x => x.bottom))];
      return Math.abs(1 - all.reduce((sum, x) => sum + (x.width + gap) * (x.height + gap), 0) / ((r - l + gap) * (b - t + gap)));
    };
    const extra = n => Array.from({ length: n }, (_, i) => ({ ...games[1], slug: `extra-${i}`, title: i ? 'Extra' : 'Supercalifragilisticexpialidocious' }));
    for (const [width, height] of [[320, 568], [390, 844], [844, 390], [820, 1180], [1100, 800], [1280, 800], [1600, 1000]]) {
      const page = await open({ viewport: { width, height } }, BASE);
      await page.route('**/games.local.json', r => r.fulfill({ json: extra(1) }));
      for (const mode of ['normal', 'weird']) {
        await page.goto(BASE);
        await page.waitForSelector('.tile');
        await page.evaluate(m => weirdmode.set(m), mode);
        await page.waitForTimeout(400);
        const bad = await page.evaluate(overlaps);
        check(!bad.length, say(`${width}x${height} ${mode}: no words are covered`), bad.join(', '));
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), say(`${width}x${height} ${mode}: nothing runs off the side`));
      }
      for (let n = 0; n < 6; n++) {
        await page.unroute('**/games.local.json');
        await page.route('**/games.local.json', r => r.fulfill({ json: extra(n) }));
        await page.goto(BASE);
        await page.waitForSelector('.tile');
        const gap = await page.evaluate(holes);
        check(gap < 0.002, say(`${width}x${height}: ${games.length + n} games fill every row`), gap.toFixed(3));
      }
      await page.context().close();
    }

    // Weird on, off, remembered; Dark remembered
    let page = await open({ viewport: { width: 1280, height: 800 } }, BASE);
    await page.goto(BASE);
    await page.waitForSelector('.tile');
    const before = await page.evaluate(() => document.querySelector('.top').innerHTML);
    await page.getByRole('button', { name: 'Weird mode', exact: true }).click();
    await page.waitForTimeout(700);
    const weird = await page.evaluate(() => [document.documentElement.dataset.weirdmode, weirdmode.version, !!weirdmode.current(), [...document.querySelectorAll('.tile')].length]);
    check(weird[0] === 'weird' && weird[1] === '1.0.0' && weird[2] && weird[3] === games.length, say('weird mode switches on'), String(weird));
    const cover = await page.evaluate(() => { const g = document.querySelector('.gh'), b = g.getBoundingClientRect(); return g.contains(document.elementFromPoint(b.left + 24, b.top + 24)); });
    check(cover, say('nothing over the GitHub icon in weird mode'));
    await page.reload();
    await page.waitForSelector('.tile');
    check(await page.evaluate(() => weirdmode.get()) === 'weird', say('weird mode is remembered'));
    await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    await page.waitForTimeout(300);
    check(await page.evaluate(() => weirdmode.get() + document.documentElement.dataset.theme) === 'normaldark', say('the Dark button gives the dark look'));
    check(await page.evaluate(() => document.querySelector('.top').innerHTML) === before, say('normal mode puts the header back'));
    await page.reload();
    check(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark', say('the dark look is remembered'));
    await page.context().close();

    // Keyboard and controller
    page = await open({ viewport: { width: 1280, height: 800 } }, BASE);
    await page.addInitScript(() => {
      window.pad = { index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      window.padOn = false;
      navigator.getGamepads = () => (window.padOn ? [window.pad] : []);
      document.addEventListener('click', e => { const a = e.target.closest('a.tile'); if (a) { e.preventDefault(); window.opened = a.dataset.slug; } });
    });
    await page.goto(BASE);
    await page.waitForSelector('.tile');
    const on = () => page.evaluate(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.slug || '' : ''; });
    const slug = i => games[i].slug;
    for (const [key, want] of [['ArrowRight', 0], ['ArrowRight', 1], ['ArrowRight', 2], ['ArrowDown', 4], ['ArrowLeft', 3], ['ArrowLeft', 0]]) {
      await page.keyboard.press(key);
      check(await on() === slug(want), say(`${key} goes to ${slug(want)}`), await on());
    }
    await page.keyboard.press('Enter');
    check(await page.evaluate(() => window.opened) === slug(0), say('Enter opens the game'));

    // The arrows still work after a click on the switch, but not while its settings panel is open.
    for (const name of ['Dark mode', 'Light mode', 'Weird mode']) {
      await page.getByRole('button', { name, exact: true }).click();
      await page.keyboard.press('ArrowDown');
      check(await on() === slug(0), say(`arrows reach the tiles after a click on ${name}`), await on());
    }
    await page.getByRole('button', { name: 'Weird mode settings', exact: true }).click();
    check(await page.evaluate(() => weirdmode.controls.level) === 'sidebar', say('the settings panel opens'));
    await page.keyboard.press('ArrowDown');
    check(!(await on()), say('arrows leave the tiles alone while the settings panel is open'), await on());
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowDown');
    check(await on() === slug(0), say('arrows reach the tiles again once the panel is closed'), await on());
    await page.evaluate(() => weirdmode.set('normal'));

    await page.evaluate(() => { document.activeElement.blur(); window.opened = null; sessionStorage.clear(); padOn = true; dispatchEvent(new Event('gamepadconnected')); });
    const wait = ms => page.waitForTimeout(ms);
    await wait(150);
    check(await page.isVisible('#hints'), say('controller hints show'));
    const press = async i => { await page.evaluate(n => { pad.buttons[n] = { pressed: true, value: 1 }; }, i); await wait(120); await page.evaluate(n => { pad.buttons[n] = { pressed: false, value: 0 }; }, i); await wait(120); };
    const stick = async (x, y) => { await page.evaluate(v => { pad.axes = v; }, [x, y, 0, 0]); await wait(120); await page.evaluate(() => { pad.axes = [0, 0, 0, 0]; }); await wait(120); };
    await press(0);
    check(await on() === slug(0) && !(await page.evaluate(() => window.opened)), say('the first A lands on the first tile and opens nothing'), await on());
    await press(15);
    check(await on() === slug(1), say('d-pad right'), await on());
    await stick(1, 0.1);
    check(await on() === slug(2), say('stick right'), await on());
    await stick(0, 1);
    check(await on() === slug(4), say('stick down'), await on());
    await press(13);
    const ring = await page.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a), b = a.getBoundingClientRect(); return [s.outlineStyle, parseFloat(s.outlineWidth), b.top >= 0 && b.bottom <= innerHeight, a.dataset.slug]; });
    check(ring[0] === 'solid' && ring[1] >= 4 && ring[2], say('d-pad down: a clear ring, and the tile is on screen'), String(ring));
    await press(0);
    check(await page.evaluate(() => window.opened) === ring[3], say('A opens the game'));
    await press(3);
    check(await page.evaluate(() => weirdmode.get()) === 'weird', say('Y switches weird mode on'));
    // Every tile can be reached from the first one.
    const lost = await page.evaluate(() => {
      const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      const all = [...document.querySelectorAll('.tile')], seen = new Set([all[0]]), todo = [all[0]];
      while (todo.length) { const t = todo.pop(); for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) { t.focus(); key(k); const n = document.activeElement; if (!seen.has(n)) { seen.add(n); todo.push(n); } } }
      return all.filter(t => !seen.has(t)).map(t => t.dataset.slug);
    });
    check(!lost.length, say('every tile can be reached with the arrows'), lost.join(' '));
    await page.context().close();
    check(!errors.length, say('no console errors'), [...new Set(errors)].slice(0, 4).join(' | '));
    check(!foreign.length, say('no request to another host'), [...new Set(foreign)].slice(0, 4).join(' '));

    // As on GitHub Pages: the real addresses, answered from this folder
    errors.length = 0;
    const context = await browser.newContext();
    const asked = [];
    await context.route('**/*', r => { asked.push(r.request().url()); return r.fulfill(pages(new URL(r.request().url()).pathname)); });
    page = await context.newPage();
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const goes = async (from, to) => {
      await page.goto('about:blank');
      await page.goto(LIVE + from).catch(() => {}); // a forward can cut the first load short
      const there = await page.waitForURL(LIVE + to, { timeout: 5000 }).then(() => true, () => false);
      check(there, say(`${from} goes to ${to}`), page.url());
    };
    await page.goto(`${LIVE}/gameon/`);
    await page.waitForSelector('.tile');
    check(!errors.length && !asked.some(u => u.includes('games.local.json')), say('no errors on GitHub Pages, and the family list is not asked for'), errors.join(' | '));
    await goes('/gameon/#claw-of-cool', '/claw-of-cool/');
    await goes('/gameon/#claw-of-cool@jeremy.v2', '/claw-of-cool/');
    await goes('/gameon/#pet-wash-payback@kiki.v1', '/pet-wash-payback/kiki/');
    for (const f of forwards) await goes(`/gameon/${f.file.replace('index.html', '')}?a=1`, `${f.url.slice(LIVE.length)}?a=1`);
    await goes('/gameon/dev/', '/gameon/');
    await goes('/gameon/dev/#mazeathon', '/mazeathon/');
    await goes('/gameon/dev/games/delve-squad/jeremy.v2/?a=1', '/delve-squad/?a=1');
    await page.goto(`${LIVE}/gameon/nothing/here/`);
    check(await page.getByRole('link', { name: 'Back to the arcade' }).getAttribute('href') === '/gameon/', say('a missing page links back to the arcade'));
    await context.close();
  } finally {
    await browser.close();
  }
}

const engines = args.filter(a => !a.startsWith('--'));
try {
  for (const e of engines.length ? engines : ['chromium', 'firefox', 'webkit']) {
    const was = [good, bad];
    await run(e);
    console.log(`${e}: ${good - was[0]} good, ${bad - was[1]} bad`);
  }
} finally {
  server.close();
}
console.log(`all: ${good} good, ${bad} bad`);
process.exit(bad ? 1 : 0);
