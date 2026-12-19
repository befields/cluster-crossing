// Attract demo: idle on the title for 20 s and the game plays itself, like an arcade cabinet.
// A demo player reads each question, then crosses the traffic and the data stream and jumps into the gate with
// the right answer. It plans its hops ahead with the same rules the game uses (hazards move at known speeds),
// so it plays like a careful player. Any key, click, tap or gamepad button ends the demo at once and returns to
// the title; that input does nothing else. ?demo=1 starts it at once and loops it (2 s of title between runs);
// &label=0 hides the DEMO label. The demo is silent and saves nothing.
import { T, GATE_X } from './game.js';

// the idle wait is on the clock; the demo's length is game time, so a slow machine still shows the whole run
const IDLE_MS = 20000, LOOP_MS = 2000, DEMO_S = 38;
const STEP = 0.24;          // seconds of game time between the demo player's decisions (about four hops a second at most)
const READ = 1.1;           // a moment to read each new question before the first hop
const CARD = 2.4;           // how long a level card stays up before the demo player moves on
const ROAD_MARGIN = 0.22, RIDE_MARGIN = 0.2, EDGE = 6.8, NODES = 6000, MAX_STEPS = 42;

export function attachDemo(game, sound, params) {
  const D = {
    on: false, loop: params.get('demo') === '1', label: params.get('label') !== '0',
    // the idle clock starts at the first tick, which main.js calls after the first frame is drawn: on a slow
    // machine compiling the shaders for that frame takes seconds, and the title isn't on screen until it's done
    started: 0, idleFrom: performance.now(), drawn: false, lastState: game.state, nextAt: 0, pads: '', swallow: 0, plan: null,
  };
  const tag = document.getElementById('demotag');
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function start() {
    if (D.on || game.state !== 'title') return;
    D.on = true; D.started = game.time; D.nextAt = 0;
    sound.hush(true);
    tag.hidden = !D.label;
    game.startGame('play');
    game.demo = true;
  }
  function stop(byPlayer) {
    if (!D.on) return;
    D.on = false; game.demo = false;
    if (byPlayer) D.loop = false; // a player took over: back to the normal 20 s idle
    tag.hidden = true;
    sound.hush(false);
    game.toTitle();
    D.idleFrom = performance.now();
  }

  // ---------------------------------------------------------------- the demo player's look-ahead
  const wrap = (x) => { const w = T.Wrap * 2; while (x > T.Wrap) x -= w; while (x < -T.Wrap) x += w; return x; };
  function lanes() {
    const mult = game.speedMult, out = {};
    for (const l of game.lanes) out[l.row] = { v: l.speed * l.dir * mult, movers: l.movers };
    return out;
  }
  function depthAt(m, t) { // the sinking pods' cycle, as game.updateMovers works it out
    if (!m.sinks) return 0;
    const c = (t + m.phase) % 7;
    if (c >= 4.6 && c < 5.0) return (c - 4.6) / 0.4;
    if (c >= 5.0 && c < 6.2) return 1;
    if (c >= 6.2 && c < 6.6) return 1 - (c - 6.2) / 0.4;
    return 0;
  }
  function plan() {
    const L = lanes(), t0 = game.time, gx = GATE_X[game.current.correct];
    const mx = (m, lane, tau) => wrap(m.x + lane.v * tau);
    const roadSafe = (row, x, a, b) => {
      const lane = L[row]; if (!lane) return true;
      for (let tau = a; tau <= b + 1e-6; tau += 0.04)
        for (const m of lane.movers) if (Math.abs(x - mx(m, lane, tau)) < m.len / 2 + 0.3 + ROAD_MARGIN) return false;
      return true;
    };
    // standing on a stream row from time a to b, starting at x: a mover must carry us the whole time
    const rideOK = (row, x, a, b) => {
      const lane = L[row]; if (!lane) return false;
      const m = lane.movers.find((q) => Math.abs(x - mx(q, lane, a)) <= q.len / 2 - RIDE_MARGIN);
      if (!m) return false;
      for (let tau = a; tau <= b + 1.2 + 1e-6; tau += 0.1) { // and it must not sink under us soon after
        const xx = x + lane.v * (tau - a);
        if (tau <= b && Math.abs(xx) > EDGE) return false;
        if (depthAt(m, t0 + tau) > 0.2) return false;
      }
      return true;
    };
    const kind = (r) => game.kindOf(r);
    const start = { k: 0, row: game.playerRow, x: game.ppos.x, first: null };
    if (kind(start.row) !== 'stream') start.x = Math.round(start.x);
    const h = (n) => (T.GoalRow - n.row) * STEP + (n.row >= T.MedianRow ? 0.08 : 0.04) * Math.abs(n.x - gx);
    const open = [start], seen = new Set();
    let count = 0;
    while (open.length && count++ < NODES) {
      let bi = 0; // best-first: lowest time plus estimate
      for (let i = 1; i < open.length; i++) if (open[i].k * STEP + h(open[i]) < open[bi].k * STEP + h(open[bi])) bi = i;
      const n = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (n.k >= MAX_STEPS) continue;
      const tau = n.k * STEP, nk = n.k + 1, tEnd = nk * STEP, nowKind = kind(n.row);
      const push = (row, x, act) => {
        const key = nk + '|' + row + '|' + Math.round(x * 4);
        if (seen.has(key)) return;
        seen.add(key);
        open.push({ k: nk, row, x, first: n.first || act });
      };
      // wait where we are
      if (nowKind === 'road') { if (roadSafe(n.row, n.x, tau, tEnd)) push(n.row, n.x, 'wait'); }
      else if (nowKind === 'stream') { if (rideOK(n.row, n.x, tau, tEnd)) push(n.row, n.x + L[n.row].v * STEP, 'wait'); }
      else push(n.row, n.x, 'wait');
      for (const d of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
        const toRow = n.row + d[1];
        if (toRow < 0) continue;
        const toKind = kind(toRow);
        let tx = n.x + d[0];
        if (toKind !== 'stream') tx = Math.round(tx);
        if (toKind !== 'stream' && (tx < T.MinX || tx > T.MaxX)) continue;
        if (nowKind === 'road' && !roadSafe(n.row, n.x, tau, tau + 0.06)) continue; // leaving: not hit on the way out
        if (toKind === 'goal') { // only ever into the right gate
          if (Math.abs(n.x - gx) <= 0.7) return n.first || [0, 1];
          continue;
        }
        if (toRow === T.MedianRow && game.rackCols.has(tx)) continue;
        const land = tau + T.HopTime;
        if (toKind === 'road') { if (!roadSafe(toRow, tx, tau + 0.08, tEnd + 0.1)) continue; push(toRow, tx, d); }
        else if (toKind === 'stream') { if (!rideOK(toRow, tx, land, tEnd)) continue; push(toRow, tx + L[toRow].v * (tEnd - land), d); }
        else push(toRow, tx, d);
      }
    }
    return null;
  }

  function play() {
    const g = game;
    if (g.state === 'levelcard') { if (g.stateT > CARD) g.confirmStep(); return; }
    if (g.state !== 'playing' || g.hopping || !g.current) return;
    if (g.stateT < READ && g.playerRow === 0) return; // reading the question
    if (g.time < D.nextAt) return;
    const act = plan() || 'wait';
    D.nextAt = g.time + STEP;
    if (act !== 'wait') g.pressDir(act); // the same path as an arrow key
  }

  // ---------------------------------------------------------------- input: any key, click, tap or gamepad button
  function onInput(e) {
    if (!D.on) {
      if (performance.now() < D.swallow && /^(click|keyup|pointerup|mouseup|touchend)$/.test(e.type)) { e.preventDefault(); e.stopImmediatePropagation(); }
      else D.idleFrom = performance.now(); // any input on the title restarts the idle timer
      return;
    }
    if (!/^(keydown|pointerdown|mousedown|touchstart)$/.test(e.type)) return;
    if (!(e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)))) e.preventDefault();
    e.stopImmediatePropagation();
    D.swallow = performance.now() + 700;
    stop(true);
  }
  for (const t of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel', 'pointermove'])
    addEventListener(t, onInput, { capture: true, passive: false });
  function pads() {
    const list = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const now = list.map((p) => p.buttons.map((b) => (b.pressed ? 1 : 0)).join('')).join('|');
    const pressed = now.includes('1') && now !== D.pads; D.pads = now;
    if (!pressed) return;
    if (D.on) stop(true); else D.idleFrom = performance.now();
  }

  // ---------------------------------------------------------------- called once a frame from main.js, after drawing
  function tick() {
    pads();
    const now = performance.now();
    if (!D.drawn) { D.drawn = true; D.idleFrom = now; } // the title is on screen from now
    if (game.state !== D.lastState) { if (game.state === 'title') D.idleFrom = now; D.lastState = game.state; }
    if (D.on) {
      // the demo never reaches the end screen, the name entry or the high scores: it ends first
      if (game.time - D.started > DEMO_S || !['levelcard', 'playing', 'dying', 'feedback'].includes(game.state)) return stop(false);
      return play();
    }
    if (game.state !== 'title' || document.hidden) return;
    if (D.loop ? now - D.idleFrom >= LOOP_MS : !reduced() && now - D.idleFrom >= IDLE_MS) start();
  }

  return { tick, on: () => D.on, played: () => (D.on ? game.time - D.started : 0), start, stop: () => stop(true) };
}
