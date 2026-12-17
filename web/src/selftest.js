// ?selftest=1 — plays the core loop with scripted input and writes results into <pre id="selftest-result">.
import * as Scores from './scores.js';
import { T, LETTERS } from './game.js';

const wait = (game, s) => new Promise((res) => {
  const end = game.time + s;
  const tick = () => (game.time >= end ? res() : setTimeout(tick, 0));
  setTimeout(tick, 0);
});

export async function runSelfTest(game, sound) {
  const steps = [];
  const add = (step, passed, detail) => steps.push({ step, passed: !!passed, detail });
  Scores.useKey('cc.selftest');
  try {
    await wait(game, 0.5);
    game.startGame('play');
    await wait(game, 1.0);
    const card = game.state === 'levelcard' && document.querySelector('.card .goals') !== null;
    game.confirmStep();
    await wait(game, 0.3);
    add('start', card && game.state === 'playing' && game.lives === T.StartLives && game.current, `level card with goals ${card}, then state ${game.state}, lives ${game.lives}, question: ${game.current ? game.current.q.text : 'none'}`);

    const x0 = game.ppos.x;
    game.inject([-1, 0]); await wait(game, 0.3);
    const xl = game.ppos.x;
    game.inject([1, 0]); await wait(game, 0.3);
    game.inject([1, 0]); await wait(game, 0.3);
    const x1 = game.ppos.x;
    add('move', Math.abs(xl - (x0 - 1)) < 0.01 && Math.abs(x1 - (x0 + 1)) < 0.01, `hopped left to x=${xl}, then right twice to x=${x1} (start x=${x0})`);

    let acted = false, detail = '';
    for (let attempt = 0; attempt < 3 && !acted; attempt++) {
      let waited = 0;
      while (!game.roadClearNear(1, game.ppos.x, 2.2) && waited < 8) { await wait(game, 0.05); waited += 0.05; }
      const s0 = game.score, r0 = game.playerRow;
      game.inject([0, 1]); await wait(game, 0.3);
      acted = game.playerRow === r0 + 1 && game.score >= s0 + T.PtsRow && game.maxHopY > 0.3;
      detail = `hopped forward from row ${r0} to row ${game.playerRow}, jump height ${game.maxHopY.toFixed(2)}, score ${s0} -> ${game.score}`;
      if (!acted && game.state === 'dying') await wait(game, 1.6);
    }
    add('act', acted, detail);

    await wait(game, 0.05);
    const d = game.ui.drawn;
    const hudEls = ['score', 'lives', 'level', 'qtext', 'tbar'].every((id) => {
      const el = document.getElementById(id); const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
    add('hud', d.score && d.lives && d.level && d.timer && d.question && d.gates && hudEls,
      `score "${document.getElementById('score').textContent}", lives ${game.lives}, level ${game.level}, timer ${Math.ceil(game.timer)} s, question shown ${d.question}, gate answers shown ${d.gates}`);

    const q0 = game.current.q.text, sc0 = game.score, c0 = game.correctTotal;
    game.enterGate(game.current.correct);
    const fb = game.state === 'feedback' && game.lastCorrect;
    await wait(game, T.RightHold + 0.5);
    add('answer', fb && game.correctTotal === c0 + 1 && game.score >= sc0 + T.PtsCorrect && game.state === 'playing' && game.current.q.text !== q0,
      `right gate: correct ${c0} -> ${game.correctTotal}, score ${sc0} -> ${game.score}, next question: ${game.current.q.text}`);

    const l0 = game.lives, wrong = (game.current.correct + 1) % 4, missed = game.current.q;
    game.enterGate(wrong);
    const showed = game.state === 'feedback' && !game.lastCorrect;
    await wait(game, 6.0);
    const held = game.state === 'feedback';
    game.confirmStep();
    await wait(game, 0.3);
    const queued = game.comebacks.some((c) => c.q === missed);
    add('wrong-answer', showed && held && game.lives === l0 && queued && game.state === 'playing',
      `wrong gate ${LETTERS[wrong]}: why card shown ${showed}, still held after 6 s ${held}, lives ${l0} -> ${game.lives}, comes back later ${queued}`);

    const m0 = sound.musicOn, f0 = sound.sfxOn;
    sound.setMusic(false); sound.setSfx(true); const i1 = !sound.musicOn && sound.sfxOn;
    sound.setMusic(true); sound.setSfx(false); const i2 = sound.musicOn && !sound.sfxOn;
    sound.setMusic(m0); sound.setSfx(f0);
    add('audio', sound.musicReady && i1 && i2 && sound.sfxPlayed > 0, `music loops made ${sound.musicReady}, sound effects triggered ${sound.sfxPlayed}, music off + sfx on ${i1}, music on + sfx off ${i2}`);

    const rank = Scores.add({ name: 'TESTER', score: 1234, level: 1, correct: 1, asked: 2 });
    const exp = JSON.parse(Scores.exportJson());
    add('scores', rank >= 0 && Scores.list().some((e) => e.name === 'TESTER') && exp.scores.length > 0, `saved TESTER 1234 at rank ${rank + 1}; export has ${exp.scores.length} entries`);
  } catch (e) {
    add('error', false, String(e && e.stack || e));
  }
  Scores.clear();
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.style.display = 'none';
  pre.textContent = JSON.stringify({ version: 1, steps });
  document.body.appendChild(pre);
  game.testDone = true;
}
