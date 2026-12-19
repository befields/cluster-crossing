// Attract demo tests for the built game (index.html):
//  1. ?demo=1 starts the demo after about 2 s of title: the level card, then real gameplay (the robot hops
//     forward off the start row), the DEMO label shown, and the game silent;
//  2. a full demo run plays well (at least one right gate), ends on the title after about 38 s of game time
//     and, with ?demo=1, loops into the next demo;
//  3. a key press (Enter) ends the demo at once and returns to the title without starting a game, and the
//     title then stays put (a player took over, so the loop stops);
//  4. ?demo=1&label=0 hides the label, and a click ends the demo without pressing a menu item;
//  5. idle: no demo before 20 s on the title (counted from the first drawn frame), a demo soon after; never
//     by itself with prefers-reduced-motion, while ?demo=1 still works with it;
//  6. storage is the same after every demo run, and there are no page errors or network requests.
// Each page gets its own browser so it stays the visible tab (a hidden tab ends the demo). WebGL runs on
// SwiftShader, so game time can run far slower than the clock (on a busy test machine about a tenth: the game
// caps a frame at 0.05 s and software rendering may manage 2 frames a second). The demo's length is game time,
// so waits on game events get 4 minutes and the full run up to 20 minutes; timing checks read game time.
// Usage: node tests/demo.cjs   (CHROME_PATH overrides /usr/bin/google-chrome)
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const GAME = 'file://' + path.resolve(__dirname, '..', 'index.html');
const GAME_WAIT = 240000, RUN_WAIT = 1200000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(query = '', media = []) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required', '--window-size=640,360'],
  });
  const page = (await browser.pages())[0] || await browser.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!/^(file|data|blob):/.test(u)) requests.push(u); });
  // The idle timing is watched inside the page, on its own clock, so a busy machine can't shift it: a slow launch
  // or a page.evaluate held up for seconds while SwiftShader compiles shaders. Time 0 is when the game's first
  // frame has been drawn (main.js asks for that frame first; on SwiftShader it can take seconds). Then, every
  // frame, right after the game's own, the page notes the last time it showed the title and when a demo began.
  await page.evaluateOnNewDocument(() => {
    const raf = window.requestAnimationFrame, w = window.__idle = { titleAt: -1, demoAt: -1 };
    window.requestAnimationFrame = (cb) => {
      window.requestAnimationFrame = raf;
      return raf.call(window, (ts) => {
        try { cb(ts); } finally {
          const t0 = performance.now();
          const watch = () => {
            const t = (performance.now() - t0) / 1000;
            if (window.CCDemo && window.CCDemo.on()) w.demoAt = t;
            else if (window.game && window.game.state === 'title') w.titleAt = t;
            if (w.demoAt < 0) raf.call(window, watch);
          };
          raf.call(window, watch);
        }
      });
    };
  });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }, ...media]);
  await page.setViewport({ width: 640, height: 360 }); // small, for more frames a second
  await page.goto(GAME + query);
  await page.bringToFront();
  await page.waitForFunction(() => window.game && window.game.state && window.CCDemo, { timeout: 30000 });
  return { browser, page, errors, requests };
}
const get = (page) => page.evaluate(() => {
  const g = window.game, tag = document.getElementById('demotag');
  return { idle: window.__idle, state: g.state, row: g.playerRow, score: g.score, lives: g.lives, right: g.correctTotal, played: window.CCDemo.played(), on: window.CCDemo.on(), hushed: !!g.sound.hushed, tag: !!tag && !tag.hidden && getComputedStyle(tag).display !== 'none' };
});
const storage = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const until = async (page, fn, ms, step = 250) => {
  const end = Date.now() + ms;
  for (;;) { const s = await get(page); if (fn(s)) return s; if (Date.now() > end) return null; await sleep(step); }
};

async function run(name, body) {
  const fails = [];
  const check = (ok, msg) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(`${name}: ${msg}`); };
  let t = null;
  try {
    t = await body(check, async (...a) => (t = await open(...a)));
    if (t) {
      check(!t.errors.length, `no page errors${t.errors.length ? ': ' + t.errors.join(' | ') : ''}`);
      check(!t.requests.length, `no network requests${t.requests.length ? ': ' + t.requests.join(', ') : ''}`);
    }
  } catch (e) { check(false, 'threw: ' + (e && e.stack || e)); }
  if (t) await t.browser.close().catch(() => {});
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${name}`);
  return fails;
}

const quick = () => run('?demo=1, then a key', async (check, openPage) => {
  const t = await openPage('?demo=1');
  const p = t.page;
  const before = await storage(p);
  let s = await until(p, (x) => x.on, 8000);
  check(!!s, `the demo starts within 8 s (state ${s ? s.state : (await get(p)).state})`);
  if (!s) return t;
  check(s.tag, 'the DEMO label shows');
  check(s.hushed, 'the demo plays silently');
  s = await until(p, (x) => x.state === 'playing' && x.row >= 1, GAME_WAIT);
  check(!!s, `real gameplay: the robot hops forward off the start row${s ? ` (row ${s.row}, lives ${s.lives})` : ''}`);
  await p.keyboard.press('Enter');
  await sleep(500);
  s = await get(p);
  check(s.state === 'title' && !s.on, `Enter returns to the title (state ${s.state})`);
  check(!s.tag && !s.hushed, 'the label is gone and sound is back to the player\'s setting');
  await sleep(2600);
  s = await get(p);
  check(s.state === 'title' && !s.on, `the title stays after a player takes over (state ${s.state} after 2.6 s)`);
  check(await storage(p) === before, 'storage is unchanged');
  return t;
});

const full = () => run('a full demo run', async (check, openPage) => {
  const t = await openPage('?demo=1');
  const p = t.page;
  const before = await storage(p);
  let s = await until(p, (x) => x.on, 8000);
  check(!!s, 'the demo starts');
  if (!s) return t;
  let last = s;
  s = await until(p, (x) => { if (x.on) last = x; return !x.on; }, RUN_WAIT, 500);
  check(!!s && s.state === 'title', `the demo ends on the title (state ${s ? s.state : last.state})`);
  check(last.played >= 36 && last.played <= 40, `it runs about 38 s of game time (${last.played.toFixed(1)} s)`);
  check(last.right >= 1, `it plays well: ${last.right} right gate(s), score ${last.score}, ${last.lives} lives left`);
  s = await until(p, (x) => x.on, 8000);
  check(!!s, '?demo=1 loops into the next demo');
  check(await storage(p) === before, 'storage is unchanged after a full run');
  return t;
});

const nolabel = () => run('?demo=1&label=0, then a click', async (check, openPage) => {
  const t = await openPage('?demo=1&label=0');
  const p = t.page;
  let s = await until(p, (x) => x.on, 8000);
  check(!!s, 'the demo starts');
  if (!s) return t;
  check(!s.tag, 'label=0 hides the label');
  await p.mouse.click(320, 180);
  await sleep(600);
  s = await get(p);
  check(s.state === 'title' && !s.on, `a click returns to the title and presses nothing (state ${s.state})`);
  return t;
});

const idle = () => run('idle on the title', async (check, openPage) => {
  let t = await openPage();
  const before = await storage(t.page);
  // the same 25 s as a 15 s look and then up to 10 s more; the times checked are the page's (see open)
  let s = await until(t.page, (x) => x.idle.demoAt >= 0, 25000);
  const w = (s || await get(t.page)).idle, at = (x) => (x < 0 ? 'never' : `${x.toFixed(1)} s`);
  check(w.titleAt >= 15 && (w.demoAt < 0 || w.demoAt >= 15), `no demo after 15 s (title last seen at ${at(w.titleAt)}, demo at ${at(w.demoAt)})`);
  // 20 s from the game's idle clock, which starts in the same frame as the page's time 0, a moment earlier
  check(w.demoAt >= 20 - 0.01 && w.demoAt <= 25, `a demo after 20 s of no input (at ${at(w.demoAt)})`);
  if (s) {
    await t.page.keyboard.press('Space');
    await sleep(500);
    s = await get(t.page);
    check(s.state === 'title' && !s.on, `a key ends the idle demo (state ${s.state})`);
  }
  check(await storage(t.page) === before, 'storage is unchanged');
  await t.browser.close();
  t = await openPage('', [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await sleep(24000);
  s = await get(t.page);
  check(s.state === 'title' && !s.on, `reduced motion: no demo by itself after 24 s (state ${s.state})`);
  await t.browser.close();
  t = await openPage('?demo=1', [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  s = await until(t.page, (x) => x.on, 8000);
  check(!!s, '?demo=1 still starts the demo with reduced motion');
  return t;
});

(async () => {
  const groups = await Promise.all([
    (async () => [...await quick(), ...await nolabel()])(),
    full(),
    idle(),
  ]);
  const fails = groups.flat();
  console.log(fails.length ? `\n${fails.length} failed:\n- ${fails.join('\n- ')}` : '\nall demo tests passed');
  process.exit(fails.length ? 1 : 0);
})();
