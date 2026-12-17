// Learning-standard tests for the built game (index.html). They drive the game's own logic in the page
// (no hopping needed) and check what the player is taught:
//  1. the question bank: four different answers, a why line and a read-more pointer for every question,
//     enough first-look and harder questions in every level, no joke answers, no people trivia;
//  2. prompts alone don't win: nothing on screen marks the right gate while playing, the right answer
//     lands on every gate, and fixed-gate, longest-label, shortest-label and random pickers can't clear
//     a round (an answer-reading picker can);
//  3. a wrong gate costs no life, its why card holds for 10 s until the player moves on, and the missed
//     question comes back for a second try before the round ends (once, with the answers reshuffled);
//  4. the title and every level card say what you'll learn;
//  5. the end screen teaches after a loss, a quit and a clear: "you can now" lines, every miss with the
//     player's pick, the answer, why and where to read more, and Pod Hopper as the next step;
//  6. Quick Five (the booth mode) keeps the level card, a miss that comes back and the teaching end screen;
//  7. reduced motion turns off the camera shake.
// Usage: node tests/learning.cjs   (CHROME_PATH overrides /usr/bin/google-chrome)
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const GAME = 'file://' + path.resolve(__dirname, '..', 'index.html');

async function open(browser, { reduced = false } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.setViewport({ width: 960, height: 540 });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(GAME);
  await page.waitForFunction(() => window.game && window.game.state === 'title' && window.CC, { timeout: 30000 });
  // Helpers inside the page: step the game by hand and play whole rounds with a picking policy.
  await page.evaluate(() => {
    const g = window.game;
    window.step = (s) => { for (let t = 0; t < s; t += 0.05) g.update(0.05); };
    window.policies = {
      fixedA: () => 0,
      fixedD: () => 3,
      longest: () => { const a = g.current.answers; return a.indexOf(a.slice().sort((x, y) => y.length - x.length)[0]); },
      shortest: () => { const a = g.current.answers; return a.indexOf(a.slice().sort((x, y) => x.length - y.length)[0]); },
      random: () => Math.floor(Math.random() * 4),
      knows: () => g.current.answers.indexOf(g.current.q.answers[0]),
    };
    window.playRound = (policy, mode = 'play') => {
      g.startGame(mode);
      for (let guard = 0; guard < 200 && g.state !== 'review'; guard++) {
        if (g.state === 'levelcard') { g.stateT = 1; g.confirmStep(); } else if (g.state === 'playing') g.enterGate(window.policies[policy]());
        else if (g.state === 'feedback') { g.stateT = 2; g.confirmStep(); } else break;
      }
      const r = g.roundSummary();
      return { state: g.state, endKind: g.endKind, cleared: r.cleared, firstRight: r.firstRight, size: r.size, asked: g.asked };
    };
  });
  return { page, errors };
}

const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' (' + detail + ')' : ''}`); };

async function bank(page) {
  const r = await page.evaluate(() => {
    const { QUESTIONS, LEVELS } = window.CC;
    const bad = [];
    const joke = /\b(excel|printer|nothing|assembly|bluetooth|spreadsheet|email|logo)\b/i;
    const people = /torvalds|lovelace|hopper|van rossum|stallman/i;
    let longestRight = 0, shortestRight = 0;
    const ids = new Set();
    for (const q of QUESTIONS) {
      if (ids.has(q.id)) bad.push(q.id + ': duplicate id'); ids.add(q.id);
      if (new Set(q.answers.map((a) => a.toLowerCase())).size !== 4) bad.push(q.id + ': answers not four different ones');
      if (!q.why || q.why.length < 60) bad.push(q.id + ': why line too short to say why it matters');
      if (q.why && q.why.trim().toLowerCase().replace(/\W/g, '') === q.answers[0].toLowerCase().replace(/\W/g, '')) bad.push(q.id + ': why only restates the answer');
      if (!q.more) bad.push(q.id + ': no read-more pointer');
      if (!LEVELS[q.level] || ![1, 2].includes(q.tier)) bad.push(q.id + ': bad level or tier');
      if (q.answers.some((a) => joke.test(a))) bad.push(q.id + ': joke answer');
      if (people.test(q.text + q.answers.join(' ') + q.why)) bad.push(q.id + ': names a real person');
      const lens = q.answers.map((a) => a.length);
      if (lens[0] === Math.max(...lens) && lens.filter((l) => l === lens[0]).length === 1) longestRight++;
      if (lens[0] === Math.min(...lens) && lens.filter((l) => l === lens[0]).length === 1) shortestRight++;
    }
    const perLevel = [1, 2, 3].map((l) => [1, 2].map((t) => QUESTIONS.filter((q) => q.level === l && q.tier === t).length));
    for (let l = 1; l <= 3; l++) for (const t of [0, 1]) if (perLevel[l - 1][t] < 5) bad.push(`level ${l} tier ${t + 1} has only ${perLevel[l - 1][t]} questions`);
    for (let l = 1; l <= 3; l++) if (LEVELS[l].goals.length < 2 || !LEVELS[l].canNow) bad.push(`level ${l} lacks goals or a "you can now" line`);
    return { n: QUESTIONS.length, bad, longestRight, shortestRight, perLevel };
  });
  check('question bank: every question has 4 real answers, a why that says why, and a read-more pointer', r.bad.length === 0, r.bad.join('; ') || `${r.n} questions, per level/tier ${JSON.stringify(r.perLevel)}`);
  check('question bank: the right answer is not given away by being the longest or shortest label', r.longestRight / r.n < 0.4 && r.shortestRight / r.n < 0.4, `longest is right in ${r.longestRight}/${r.n}, shortest in ${r.shortestRight}/${r.n}`);
}

async function promptsDontWin(page) {
  const leak = await page.evaluate(() => {
    const g = window.game;
    const counts = [0, 0, 0, 0];
    let leaks = 0;
    for (let i = 0; i < 300; i++) {
      g.startGame('play'); g.stateT = 1; g.confirmStep(); window.step(0.1);
      counts[g.current.correct]++;
      const gates = [...document.querySelectorAll('#gates .gate')];
      const sig = gates.map((el) => el.className + '|' + el.querySelector('b').getAttribute('style'));
      const right = sig[g.current.correct];
      if (gates.some((el) => el.classList.contains('right') || el.classList.contains('wrong'))) leaks++;
      if (sig.filter((s) => s.split('|')[0] === right.split('|')[0]).length !== 4) leaks++;
    }
    return { counts, leaks };
  });
  check('while playing, no gate is marked as the right one', leak.leaks === 0, `${leak.leaks} leaks in 300 questions`);
  check('the right answer lands on every gate (no position to learn)', leak.counts.every((c) => c > 40), `right answer on A-D: ${leak.counts.join(', ')}`);
  for (const p of ['fixedA', 'fixedD', 'longest', 'shortest', 'random']) {
    const r = await page.evaluate((pol) => { const out = []; for (let i = 0; i < 60; i++) out.push(window.playRound(pol)); return out; }, p);
    const clears = r.filter((x) => x.cleared).length;
    const rate = r.reduce((a, x) => a + x.firstRight / x.size, 0) / r.length;
    check(`a "${p}" picker that ignores the question cannot clear the round`, clears <= 6 && rate < 0.45, `${clears}/60 rounds cleared, ${(rate * 100).toFixed(0)}% right first time`);
  }
  const k = await page.evaluate(() => { const out = []; for (let i = 0; i < 10; i++) out.push(window.playRound('knows')); return out; });
  check('a player who knows the answers clears every round', k.every((x) => x.cleared && x.endKind === 'clear'), `${k.filter((x) => x.cleared).length}/10`);
}

async function wrongGate(page) {
  const r = await page.evaluate(() => {
    const g = window.game;
    g.startGame('play'); g.stateT = 1; g.confirmStep();
    const lives = g.lives, missed = g.current.q, order0 = g.current.answers.join('|');
    g.enterGate((g.current.correct + 1) % 4);
    window.step(0.5); g.confirmStep(); // too early: the why card must stay
    const early = g.state === 'feedback';
    window.step(10);
    const held = g.state === 'feedback';
    const why = (document.querySelector('.feedback .why') || {}).textContent || '';
    const pick = (document.querySelector('.feedback .pick') || {}).textContent || '';
    const livesAfter = g.lives;
    g.confirmStep();
    let back = -1, second = false, reshuffled = 0, again = 0;
    for (let i = 1; i <= 12 && g.state !== 'review'; i++) {
      if (g.state === 'levelcard') { g.stateT = 1; g.confirmStep(); }
      if (g.current.q === missed) {
        if (back < 0) { back = i; second = g.current.second; }
        again++;
        if (g.current.answers.join('|') !== order0) reshuffled++;
      }
      g.enterGate(g.current.answers.indexOf(g.current.q.answers[0])); g.stateT = 4; g.confirmStep();
    }
    const m = g.roundSummary().misses.find((x) => x.q === missed);
    return { lives, livesAfter, early, held, whyOk: why === missed.why, pick, back, second, again, reshuffled, again2: m && m.again };
  });
  check('a wrong gate costs no life', r.livesAfter === r.lives, `lives ${r.lives} -> ${r.livesAfter}`);
  check('the why card shows the pick, the answer and why, and holds 10 s until the player moves on', r.early && r.held && r.whyOk && /You picked/.test(r.pick));
  check('the missed question comes back for a second try before the round ends', r.back > 0 && r.back <= 4 && r.second, `came back ${r.back} questions later, marked second try ${r.second}`);
  check('it comes back once and the end review records the second try', r.again === 1 && r.again2 === 'right', `asked again ${r.again}x, review says "${r.again2}"`);
}

async function learnCards(page) {
  const r = await page.evaluate(() => {
    const g = window.game;
    g.toTitle(); window.step(0.1);
    const title = (document.querySelector('.learn') || {}).textContent || '';
    g.startGame('play');
    const cards = {};
    for (let guard = 0; guard < 100 && g.state !== 'review'; guard++) {
      if (g.state === 'levelcard') { window.step(0.1); cards[g.level] = [...document.querySelectorAll('.card .goals li')].map((li) => li.textContent); g.stateT = 1; g.confirmStep(); }
      else if (g.state === 'playing') g.enterGate(window.policies.knows());
      else { g.stateT = 4; g.confirmStep(); }
    }
    return { title, cards, goals: window.CC.LEVELS.map((l) => l && l.goals) };
  });
  check('the title screen says what you will learn', /You'll learn/.test(r.title) && r.title.length > 80, r.title.slice(0, 80));
  check('every level card shows its learning goals', [1, 2, 3].every((l) => r.cards[l] && r.cards[l].length >= 2 && r.cards[l].join() === r.goals[l].join()), Object.keys(r.cards).join(','));
}

async function endScreen(page, how) {
  const r = await page.evaluate((how) => {
    const g = window.game;
    g.startGame('play'); g.stateT = 1; g.confirmStep();
    const missed = g.current.q;
    g.enterGate((g.current.correct + 2) % 4); g.stateT = 2; g.confirmStep();
    if (how === 'lost') {
      for (let i = 0; i < 10 && g.state !== 'review'; i++) { if (g.state === 'levelcard') { g.stateT = 1; g.confirmStep(); } g.die('TEST'); window.step(2); }
    } else if (how === 'quit') {
      g.setState('paused'); g.pauseAction(4);
    } else {
      for (let guard = 0; guard < 100 && g.state !== 'review'; guard++) {
        if (g.state === 'levelcard') { g.stateT = 1; g.confirmStep(); } else if (g.state === 'playing') g.enterGate(window.policies.knows()); else { g.stateT = 4; g.confirmStep(); }
      }
    }
    window.step(1.2);
    const text = document.getElementById('screen').innerText;
    return { state: g.state, kind: g.endKind, text, missed: { text: missed.text, answer: missed.answers[0], why: missed.why, more: missed.more } };
  }, how);
  const t = r.text;
  const has = (s) => t.includes(s);
  check(`end screen after a ${how}: you-can-now lines, the miss with pick, answer, why and read-more, and Pod Hopper next`,
    r.state === 'review' && has('AFTER THIS ROUND YOU CAN') && has(r.missed.text) && has('You picked') && has(r.missed.answer) && has(r.missed.why) && has(r.missed.more) && has('Pod Hopper') && !/^\s*$/.test(t),
    `state ${r.state}, kind ${r.kind}`);
}

async function quickFive(page) {
  const r = await page.evaluate(() => {
    const g = window.game;
    g.startGame('quick');
    const card = g.state === 'levelcard';
    window.step(0.1);
    const goals = document.querySelectorAll('.card .goals li').length;
    g.stateT = 1; g.confirmStep();
    const missed = g.current.q;
    g.enterGate((g.current.correct + 1) % 4); g.stateT = 2; g.confirmStep();
    let back = false;
    for (let guard = 0; guard < 50 && g.state !== 'review'; guard++) {
      if (g.state === 'levelcard') { g.stateT = 1; g.confirmStep(); } else if (g.state === 'playing') { if (g.current.q === missed) back = true; g.enterGate(window.policies.knows()); } else { g.stateT = 4; g.confirmStep(); }
    }
    window.step(1.2);
    const text = document.getElementById('screen').innerText;
    return { card, goals, back, size: g.mode.slots.length, state: g.state, teaches: text.includes(missed.why) && text.includes('Pod Hopper') };
  });
  check('Quick Five keeps the level card, a miss that comes back and the teaching end screen', r.card && r.goals >= 2 && r.back && r.state === 'review' && r.teaches && r.size === 5, JSON.stringify(r));
}

async function reducedMotion(browser) {
  const { page, errors } = await open(browser, { reduced: true });
  const r = await page.evaluate(() => {
    const g = window.game;
    g.startGame('play'); g.stateT = 1; g.confirmStep();
    g.enterGate((g.current.correct + 1) % 4);
    return { reduced: g.reduced, shake: g.shake };
  });
  check('reduced motion: no camera shake on a wrong gate', r.reduced && r.shake === 0, JSON.stringify(r));
  await page.close();
  return errors;
}

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=960,540'],
  });
  let errors = [];
  try {
    const { page, errors: e1 } = await open(browser);
    await bank(page);
    await promptsDontWin(page);
    await wrongGate(page);
    await learnCards(page);
    for (const how of ['lost', 'quit', 'clear']) await endScreen(page, how);
    await quickFive(page);
    await page.close();
    errors = e1.concat(await reducedMotion(browser));
  } catch (e) {
    check('learning tests ran to the end', false, String(e && e.stack || e));
  } finally { await browser.close(); }
  check('no page errors', errors.length === 0, errors.join(' | '));
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed} of ${results.length} learning checks passed`);
  process.exit(failed ? 1 : 0);
})();
