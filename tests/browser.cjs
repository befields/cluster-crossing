// Headless browser tests for the built game (index.html, the only edition):
//  1. normal play: loads with no page errors and no network requests, and real key presses
//     drive the menu, dismiss the level card, hop the robot left, right and forward, pause and toggle music;
//  2. ?selftest=1: every step of the game's built-in self-test passes;
//  3. ?shot=1&play: the 3D board renders (the canvas is not blank) in the playing state.
// WebGL runs on SwiftShader (software rendering), so no GPU is needed.
// Usage: node tests/browser.cjs   (CHROME_PATH overrides /usr/bin/google-chrome; pictures go to shots/)
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const GAME = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = path.resolve(__dirname, '..', 'shots');
const SELFTEST_STEPS = ['start', 'move', 'act', 'hud', 'answer', 'wrong-answer', 'audio', 'scores'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The game clamps each frame to 0.05 s, so when software rendering manages only a few frames a
// second, game time runs several times slower than the clock: waits on game events get 60 s.
const GAME_WAIT = 60000;

async function open(browser, query, size = { width: 960, height: 540 }) {
  const page = await browser.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!/^(file|data|blob):/.test(u)) requests.push(u); });
  await page.setViewport(size);
  await page.goto(GAME + query);
  await page.bringToFront();
  await page.waitForFunction(() => window.game && window.game.state, { timeout: 30000 });
  return { page, errors, requests };
}

async function finish(name, { page, errors, requests }, fails) {
  await page.screenshot({ path: path.join(SHOTS, name + '.png') }).catch(() => {});
  await page.close();
  if (errors.length) fails.push('page errors: ' + errors.join(' | '));
  if (requests.length) fails.push('network requests: ' + requests.join(', '));
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${name}`);
  return fails.map((f) => `${name}: ${f}`);
}

const get = (page) => page.evaluate(() => {
  const g = window.game;
  return { state: g.state, menuSel: g.menuSel, x: g.ppos.x, row: g.playerRow, score: g.score, lives: g.lives, hopping: g.hopping, music: g.sound.musicOn };
});
const waitFor = (page, fn, arg, timeout = GAME_WAIT) => page.waitForFunction(fn, { timeout, polling: 50 }, arg);
const press = async (page, key, settle = 400) => { await page.keyboard.press(key); await sleep(settle); };

async function realInput(browser) {
  const t = await open(browser, '', { width: 640, height: 360 }); // small, for more frames a second
  const { page } = t;
  const fails = [];
  const check = (ok, msg) => { if (!ok) fails.push(msg); return ok; };
  try {
    await sleep(1000);
    let s = await get(page);
    check(s.state === 'title', `starts on the title screen (state ${s.state})`);
    await press(page, 'ArrowDown');
    s = await get(page);
    check(s.menuSel === 1, `Arrow Down moves the title menu to item 2 (menuSel ${s.menuSel})`);
    await press(page, 'ArrowUp');
    s = await get(page);
    check(s.menuSel === 0, `Arrow Up moves it back to PLAY (menuSel ${s.menuSel})`);
    await press(page, 'Enter', 800);
    s = await get(page);
    check(s.state === 'levelcard', `Enter on PLAY opens the level 1 card with its goals (state ${s.state})`);
    await waitFor(page, () => window.game.stateT > 0.9);
    await press(page, 'Enter', 400);
    s = await get(page);
    if (!check(s.state === 'playing' && s.lives > 0, `Enter on the level card starts play (state ${s.state}, lives ${s.lives})`)) return await finish('real input', t, fails);

    const x0 = s.x;
    await press(page, 'ArrowLeft');
    await waitFor(page, () => !window.game.hopping);
    const xl = (await get(page)).x;
    check(Math.abs(xl - (x0 - 1)) < 0.01, `Arrow Left hops one cell left (x ${x0} -> ${xl})`);
    await press(page, 'ArrowRight');
    await waitFor(page, () => !window.game.hopping);
    await press(page, 'd');
    await waitFor(page, () => !window.game.hopping);
    const xr = (await get(page)).x;
    check(Math.abs(xr - (x0 + 1)) < 0.01, `Arrow Right then D hop two cells right (x ${xl} -> ${xr})`);

    // Hop forward onto the first traffic lane, preferably when it looks clear (software rendering
    // draws few frames a second, so a clear gap can be missed: then hop anyway and retry if hit).
    let forward = false, detail = '';
    for (let attempt = 0; attempt < 6 && !forward; attempt++) {
      await page.waitForFunction(() => window.game.state === 'playing', { timeout: GAME_WAIT, polling: 50 });
      await page.waitForFunction(() => window.game.roadClearNear(1, window.game.ppos.x, 2.2), { timeout: 5000, polling: 'raf' }).catch(() => {});
      const before = await get(page);
      if (before.lives <= 1 && attempt > 0) break; // keep the last life for the pause and music checks
      await page.keyboard.press('ArrowUp');
      await waitFor(page, () => !window.game.hopping || window.game.state !== 'playing');
      const after = await get(page);
      forward = after.row === before.row + 1 && after.score > before.score;
      detail = `row ${before.row} -> ${after.row}, score ${before.score} -> ${after.score}, state ${after.state}`;
    }
    check(forward, `Arrow Up hops forward a row and scores (${detail})`);

    await page.waitForFunction(() => window.game.state === 'playing', { timeout: GAME_WAIT, polling: 50 });
    await press(page, 'p');
    s = await get(page);
    check(s.state === 'paused', `P pauses (state ${s.state})`);
    await press(page, 'p');
    s = await get(page);
    check(s.state === 'playing', `P again resumes (state ${s.state})`);
    const m0 = s.music;
    await press(page, 'm');
    s = await get(page);
    check(s.music === !m0, `M switches music ${m0 ? 'off' : 'on'} (music ${s.music})`);
    await press(page, 'm');
  } catch (e) {
    fails.push(String(e && e.stack || e));
  }
  return finish('real input', t, fails);
}

async function selfTest(browser) {
  const t = await open(browser, '?selftest=1');
  const fails = [];
  try {
    await t.page.waitForFunction(() => document.getElementById('selftest-result'), { timeout: 180000, polling: 250 });
    const data = JSON.parse(await t.page.$eval('#selftest-result', (el) => el.textContent));
    for (const s of data.steps) {
      console.log(`     ${s.passed ? 'PASS' : 'FAIL'} ${s.step}: ${s.detail}`);
      if (!s.passed) fails.push(`self-test step "${s.step}" failed: ${s.detail}`);
    }
    const seen = data.steps.map((s) => s.step);
    for (const step of SELFTEST_STEPS) if (!seen.includes(step)) fails.push(`self-test step "${step}" did not run`);
  } catch (e) {
    fails.push('the self-test did not report: ' + String(e && e.message || e));
  }
  return finish('self-test', t, fails);
}

async function shot(browser) {
  const t = await open(browser, '?shot=1&play');
  const fails = [];
  try {
    await t.page.waitForFunction(() => window.game.time >= 1.99, { timeout: 60000, polling: 100 }); // 120 frames at 60 fps
    await sleep(500);
    const r = await t.page.evaluate(() => {
      const src = document.getElementById('view');
      const c = document.createElement('canvas');
      c.width = 160; c.height = 90;
      const ctx = c.getContext('2d');
      ctx.drawImage(src, 0, 0, c.width, c.height);
      const px = ctx.getImageData(0, 0, c.width, c.height).data;
      const cols = new Set();
      for (let i = 0; i < px.length; i += 4) cols.add((px[i] >> 3) << 10 | (px[i + 1] >> 3) << 5 | (px[i + 2] >> 3));
      return { state: window.game.state, colours: cols.size };
    });
    if (r.state !== 'playing') fails.push(`?shot=1&play is not in the playing state (state ${r.state})`);
    if (r.colours < 50) fails.push(`the 3D board looks blank (${r.colours} colours on the canvas)`);
    console.log(`     board drawn with ${r.colours} colours, state ${r.state}`);
  } catch (e) {
    fails.push(String(e && e.stack || e));
  }
  return finish('screenshot mode', t, fails);
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required', '--window-size=960,540'],
  });
  const fails = [];
  try {
    fails.push(...await realInput(browser));
    fails.push(...await selfTest(browser));
    fails.push(...await shot(browser));
  } finally { await browser.close(); }
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
  console.log('browser tests passed');
})();
