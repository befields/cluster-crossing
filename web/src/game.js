// Cluster Crossing: board, hazards, player, questions, scoring and all screens.
import * as THREE from 'three';
import * as Art from './art.js';
import * as Scores from './scores.js';
import { QUESTIONS, LEVELS } from './questions.js';

// ---------------- tuning (see MECHANICS.md)
export const T = {
  MinX: -7, MaxX: 7, GoalRow: 12, MedianRow: 6, Wrap: 11,
  HopTime: 0.14, HopHeight: 0.45,
  StartLives: 3, MaxLives: 5, ExtraLifeEvery: 5000,
  PtsRow: 10, PtsOrb: 50, PtsCorrect: 500, PtsStreak: 100, PtsPerSecond: 10, PtsLevel: 250,
  PtsSecondTry: 250, RespawnDelay: 1.4,
  ComebackGap: 2, PassShare: 0.7, RightHold: 3, WrongMinHold: 1.5, CardAuto: 9,
};
// A round: which level each new question comes from. Missed questions come back on top of these.
export const MODES = {
  play: { name: 'PLAY', slots: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3], lives: 3, speed: 1, extraTime: 0 },
  quick: { name: 'QUICK FIVE', slots: [1, 1, 2, 2, 3], lives: 5, speed: 0.8, extraTime: 10 },
};
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const GATE_X = [-6, -2, 2, 6];
const LETTERS = ['A', 'B', 'C', 'D'];
const GATE_COL = [[1, 0.25, 0.3], [0.2, 0.85, 1], [1, 0.8, 0.15], [0.35, 1, 0.45]];
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`;
const Z = (row) => -row; // board row -> world z
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function laneDefs(lvl) {
  return [
    { row: 1, kind: 'road', mk: 'truck', speed: 1.5, dir: 1, count: 3, len: 1.8 },
    { row: 2, kind: 'road', mk: 'bug', speed: 1.9, dir: -1, count: 4, len: 0.8 },
    { row: 3, kind: 'road', mk: 'truck', speed: 2.3, dir: 1, count: 3, len: 1.8 },
    { row: 4, kind: 'road', mk: 'bug', speed: 1.4, dir: -1, count: lvl >= 3 ? 6 : 5, len: 0.8 },
    { row: 5, kind: 'road', mk: 'bug', speed: 3.4, dir: 1, count: lvl >= 3 ? 3 : 2, len: 0.8 },
    { row: 7, kind: 'stream', mk: 'container', speed: 1.2, dir: 1, count: 3, len: 3 },
    { row: 8, kind: 'stream', mk: 'pod', speed: 1.7, dir: -1, count: 4, len: 3 },
    { row: 9, kind: 'stream', mk: 'container', speed: 2.1, dir: 1, count: 3, len: 4 },
    { row: 10, kind: 'stream', mk: 'pod', speed: 1.5, dir: -1, count: 5, len: 2 },
    { row: 11, kind: 'stream', mk: 'container', speed: 1.8, dir: 1, count: 3, len: 3 },
  ];
}

const TITLE_ITEMS = ['PLAY  ·  10 QUESTIONS', 'QUICK FIVE', 'HOW TO PLAY', 'HIGH SCORES', 'MUSIC', 'SOUND FX'];
const PAUSE_ITEMS = ['RESUME', 'HOW TO PLAY', 'MUSIC', 'SOUND FX', 'END ROUND'];

export class Game {
  constructor(renderer, scene, camera, sound, ui) {
    this.renderer = renderer; this.scene = scene; this.camera = camera; this.sound = sound; this.ui = ui;
    this.state = 'title';
    this.stateT = 0;
    this.time = 0;
    this.score = 0; this.lives = 0; this.level = 1; this.correctTotal = 0; this.asked = 0; this.streak = 0; this.bestStreak = 0;
    this.timer = 45; this.timerMax = 45; this.furthestRow = 0;
    this.current = null; this.mode = MODES.play; this.modeKey = 'play'; this.slotPos = 0; this.used = new Set(); this.comebacks = []; this.log = []; this.endKind = '';
    this.reduced = REDUCED; this.howtoFrom = 'title';
    this.ppos = new THREE.Vector3(); this.hopFrom = new THREE.Vector3(); this.hopTo = new THREE.Vector3(); this.hopT = -1;
    this.heroYaw = 0; this.heroYawTarget = 0; this.riding = null; this.queued = null; this.pendingGate = -1; this.maxHopY = 0;
    this.bumpT = 0; this.shake = 0; this.levelBanner = 0; this.tickAcc = 0;
    this.lanes = []; this.rackCols = new Set(); this.rackObjs = []; this.orbs = []; this.bits = []; this.popups = [];
    this.menuSel = 0; this.nameEntry = ''; this.lastRank = -1; this.lastAward = 0; this.lastGate = 0; this.lastCorrect = false;
    this.injected = [];
    this.hud = {};
    this.board = new THREE.Group(); scene.add(this.board);
    this.movers = new THREE.Group(); scene.add(this.movers);
    this.buildBoard();
    const h = Art.hero(scene); this.hero = h.root; this.heroBody = h.body; this.heroHat = h.hat;
    this.hero.scale.setScalar(1.35);
    this.buildLanes(1);
    this.camPos = new THREE.Vector3(0, 11.5, 5.5);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(0, 0, -6);
    addEventListener('keydown', (e) => this.onKey(e));
    renderer.domElement.addEventListener('pointerdown', (e) => this.onPointer(e));
    this.sound.track('menu');
    this.render();
  }

  // ------------------------------------------------------------ board
  buildBoard() {
    const B = this.board;
    const safeMat = Art.textured(Art.gridTexture([0.09, 0.11, 0.15], [0.16, 0.5, 0.6], 128, 3, [15, 1]), [1, 1, 1], 0.6);
    const roadMat = Art.lit([0.045, 0.05, 0.065], 0.35, 0.1);
    const floorMat = Art.textured(Art.gridTexture([0.03, 0.035, 0.05], [0.07, 0.09, 0.14], 128, 2, [40, 40]), [1, 1, 1], 0.5);
    Art.part(B, 'cube', [0, -0.75, 6], [80, 0.1, 80], floorMat, null, false);
    Art.part(B, 'cube', [0, -0.2, 0], [15, 0.4, 1], safeMat);
    Art.part(B, 'cube', [0, -0.2, T.MedianRow], [15, 0.4, 1], safeMat);
    Art.part(B, 'cube', [0, -0.2, T.GoalRow], [15, 0.4, 1], safeMat);
    Art.part(B, 'cube', [0, 0.01, -0.47], [15, 0.02, 0.04], Art.glow([0.2, 0.8, 1], 1.5), null, false);
    Art.part(B, 'cube', [0, -0.22, 3], [15, 0.4, 5], roadMat);
    const dash = Art.glow([0.55, 0.35, 1], 1.2), edge = Art.glow([1, 0.55, 0.1], 1.5);
    for (let r = 1; r < 5; r++) for (let x = T.MinX; x <= T.MaxX; x++) Art.part(B, 'cube', [x, -0.01, r + 0.5], [0.45, 0.02, 0.05], dash, null, false);
    Art.part(B, 'cube', [0, -0.01, 0.52], [15, 0.02, 0.05], edge, null, false);
    Art.part(B, 'cube', [0, -0.01, 5.48], [15, 0.02, 0.05], edge, null, false);
    this.streamTex = Art.streamTexture();
    Art.part(B, 'cube', [0, -0.45, 9], [30, 0.4, 5], Art.textured(this.streamTex, [0.4, 0.6, 0.8], 0.95, true, 0.9), null, false);
    const bank = Art.glow([0.1, 0.9, 1], 1.8);
    Art.part(B, 'cube', [0, -0.01, 6.48], [15, 0.03, 0.05], bank, null, false);
    Art.part(B, 'cube', [0, -0.01, 11.52], [15, 0.03, 0.05], bank, null, false);
    // side tunnels
    const wall = Art.lit([0.06, 0.065, 0.08], 0.5, 0.4), trim = Art.glow([0.85, 0.05, 0.08], 1.8);
    for (const s of [-1, 1]) {
      Art.part(B, 'rbox', [s * 11, 0.3, 6], [6.8, 1.4, 13.4], wall);
      Art.part(B, 'cube', [s * 7.63, 0.7, 6], [0.06, 0.06, 13.2], trim, null, false);
      Art.part(B, 'cube', [s * 7.63, -0.1, 6], [0.06, 0.04, 13.2], trim, null, false);
      for (let r = 0; r <= T.GoalRow; r += 2) {
        const rk = Art.rack(B);
        rk.position.set(s * (8.4 + (r % 4 === 0 ? 0 : 1.1)), 1, Z(r));
        rk.scale.setScalar(0.9);
      }
    }
    Art.part(B, 'rbox', [0, 0.6, T.GoalRow + 1.5], [30, 2.2, 1.6], wall);
    for (let x = -12; x <= 12; x++) { const rk = Art.rack(B); rk.position.set(x, 1.7, Z(T.GoalRow + 1.6)); }
    Art.part(B, 'cube', [0, 1.72, T.GoalRow + 0.69], [30, 0.05, 0.05], trim, null, false);
    // firewall blocks and gates
    const frame = Art.lit([0.16, 0.17, 0.2], 0.8, 0.7), fw = Art.lit([0.2, 0.05, 0.04], 0.5, 0.2), fwGlow = Art.glow([1, 0.3, 0.05], 2);
    for (let x = T.MinX; x <= T.MaxX; x++) {
      if (GATE_X.includes(x) || GATE_X.includes(x - 1) || GATE_X.includes(x + 1)) continue;
      Art.part(B, 'rbox', [x, 0.4, T.GoalRow], [0.92, 0.8, 0.8], fw);
      Art.part(B, 'cube', [x, 0.55, T.GoalRow - 0.41], [0.8, 0.06, 0.02], fwGlow, null, false);
      Art.part(B, 'cube', [x, 0.3, T.GoalRow - 0.41], [0.8, 0.06, 0.02], fwGlow, null, false);
    }
    this.portals = []; this.gateLights = [];
    GATE_X.forEach((gx, g) => {
      const gt = new THREE.Group(); gt.position.set(gx, 0, Z(T.GoalRow)); B.add(gt);
      const gl = Art.glow(GATE_COL[g], 2.2);
      for (const s of [-1, 1]) {
        Art.part(gt, 'rbox', [s * 0.95, 0.8, 0], [0.36, 1.6, 0.6], frame);
        Art.part(gt, 'cube', [s * 0.76, 0.8, -0.1], [0.04, 1.5, 0.04], gl, null, false);
      }
      Art.part(gt, 'rbox', [0, 1.72, 0], [2.3, 0.3, 0.62], frame);
      Art.part(gt, 'cube', [0, 1.55, -0.1], [1.52, 0.04, 0.04], gl, null, false);
      this.portals.push(Art.part(gt, 'cube', [0, 0.78, 0.12], [1.5, 1.5, 0.03], Art.glowUnique(GATE_COL[g], 0.5), null, false));
      Art.part(gt, 'cube', [0, 0.01, 0], [1.5, 0.02, 0.9], Art.glow(GATE_COL[g], 1), null, false);
      const light = new THREE.PointLight(new THREE.Color(...GATE_COL[g]), 3, 4, 1.5);
      light.position.set(0, 1.2, 0.8); gt.add(light); this.gateLights.push(light);
    });
  }

  get speedMult() { return Math.min(1 + 0.07 * this.correctTotal, 2.1) * this.mode.speed; }

  buildLanes(lvl) {
    // each pod ring has its own material (it blinks on its own); free them, or a booth left in attract mode
    // keeps adding GPU materials every round. Everything else here uses shared, cached materials.
    for (const l of this.lanes || []) for (const m of l.movers) for (const r of m.rings) r.material.dispose();
    while (this.movers.children.length) this.movers.remove(this.movers.children[0]);
    this.lanes = [];
    for (const d of laneDefs(lvl)) {
      const lane = { row: d.row, kind: d.kind, speed: d.speed, dir: d.dir, movers: [] };
      const spacing = (T.Wrap * 2) / d.count, off = Math.random() * spacing;
      for (let i = 0; i < d.count; i++) {
        const m = { kind: d.mk, len: d.len, x: -T.Wrap + off + i * spacing + (Math.random() - 0.5) * spacing * 0.25, parts: [], rings: [], phase: Math.random() * 7, sinks: false, depth: 0 };
        if (d.mk === 'pod') m.sinks = (lvl >= 2 && d.row === 8 && i % 2 === 0) || (lvl >= 3 && d.row === 10 && i % 2 === 1);
        this.makeMover(m, lane);
        lane.movers.push(m);
      }
      this.lanes.push(lane);
    }
    for (const r of this.rackObjs) this.board.remove(r);
    this.rackObjs = []; this.rackCols = new Set();
    const racks = Math.min(3 + lvl, 6);
    while (this.rackCols.size < racks) {
      const x = T.MinX + Math.floor(Math.random() * 15);
      if (x === 0 || this.rackCols.has(x - 1) || this.rackCols.has(x + 1)) continue;
      this.rackCols.add(x);
    }
    for (const x of this.rackCols) {
      const rk = Art.rack(this.board); rk.position.set(x, 0, Z(T.MedianRow)); rk.scale.set(0.95, 0.75, 0.95);
      this.rackObjs.push(rk);
    }
  }

  makeMover(m, lane) {
    let o;
    if (m.kind === 'truck') {
      const cols = [[1, 0.45, 0.08], [0.9, 0.9, 0.93], [0.15, 0.45, 0.95]];
      o = Art.truck(this.movers, cols[Math.floor(Math.random() * 3)]);
      o.root.rotation.y = lane.dir > 0 ? 0 : Math.PI;
    } else if (m.kind === 'bug') {
      o = Art.bug(this.movers);
      o.root.scale.setScalar(1.3);
      o.root.rotation.y = lane.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    } else if (m.kind === 'container') {
      const cols = [[0.75, 0.06, 0.06], [0.75, 0.06, 0.06], [0.15, 0.35, 0.45], [0.55, 0.57, 0.6]];
      o = Art.container(this.movers, m.len, cols[Math.floor(Math.random() * 4)]);
    } else {
      const root = new THREE.Group(); this.movers.add(root);
      const n = Math.round(m.len);
      for (let i = 0; i < n; i++) {
        const p = Art.pod(root); p.root.position.x = i - (n - 1) / 2;
        m.parts.push(p.root); m.rings.push(p.ring);
      }
      o = { root, parts: m.parts };
    }
    m.obj = o.root;
    if (m.kind !== 'pod') m.parts = o.parts;
    this.positionMover(m, lane);
  }

  platformTop(m) { return m.kind === 'container' ? 0.5 : 0.32 - m.depth * 0.6; }

  positionMover(m, lane) {
    let y = 0;
    if (m.kind === 'container') y = -0.12 + Math.sin(this.time * 2 + m.x * 0.7) * 0.03;
    if (m.kind === 'pod') y = -0.05 + Math.sin(this.time * 2.5 + m.phase) * 0.03 - m.depth * 0.6;
    if (m.kind === 'bug') y = Math.abs(Math.sin(this.time * 14 + m.phase)) * 0.04;
    m.obj.position.set(m.x, y, Z(lane.row));
  }

  updateMovers(dt) {
    const mult = this.speedMult, t = this.time;
    for (const lane of this.lanes) {
      const v = lane.speed * lane.dir * mult;
      for (const m of lane.movers) {
        m.x += v * dt;
        if (m.x > T.Wrap) m.x -= T.Wrap * 2;
        if (m.x < -T.Wrap) m.x += T.Wrap * 2;
        if (m.kind === 'bug') m.parts.forEach((p, i) => { p.rotation.y = Math.sin(t * 18 + i * 1.7) * 0.44; });
        if (m.kind === 'pod') {
          let d = 0, c = [0.1, 1, 0.6];
          if (m.sinks) {
            const cyc = (t + m.phase) % 7;
            if (cyc > 3.6 && cyc < 4.6) c = ((cyc * 6) % 1 < 0.5) ? [1, 0.2, 0.1] : [1, 0.7, 0.1];
            if (cyc >= 4.6 && cyc < 5.0) d = (cyc - 4.6) / 0.4;
            else if (cyc >= 5.0 && cyc < 6.2) d = 1;
            else if (cyc >= 6.2 && cyc < 6.6) d = 1 - (cyc - 6.2) / 0.4;
            if (d > 0.3) c = [1, 0.1, 0.1];
          }
          m.depth = d;
          for (const r of m.rings) r.material.emissive.setRGB(c[0], c[1], c[2]);
          for (const p of m.parts) p.rotation.y += dt * 0.7 * lane.dir;
        }
        this.positionMover(m, lane);
      }
    }
    this.streamTex.offset.set(t * 0.05, t * 0.02);
  }

  laneAt(row) { return this.lanes.find((l) => l.row === row); }
  kindOf(row) {
    if (row === 0 || row === T.MedianRow) return 'safe';
    if (row === T.GoalRow) return 'goal';
    if (row >= 1 && row <= 5) return 'road';
    return 'stream';
  }
  get playerRow() { return Math.round(this.ppos.z); }
  get hopping() { return this.hopT >= 0; }
  onMover(m, x) { return Math.abs(x - m.x) <= m.len / 2 + 0.12 && m.depth < 0.5; }

  // ------------------------------------------------------------ run control
  startGame(mode = this.modeKey || 'play') {
    this.modeKey = MODES[mode] ? mode : 'play'; this.mode = MODES[this.modeKey];
    this.score = 0; this.lives = this.mode.lives; this.level = 1; this.correctTotal = 0; this.asked = 0; this.streak = 0; this.bestStreak = 0;
    this.nextLifeAt = T.ExtraLifeEvery;
    this.slotPos = 0; this.used = new Set(); this.comebacks = []; this.log = []; this.endKind = ''; this.lastRight = false;
    this.buildLanes(1);
    this.nextQuestion();
    this.respawn();
    this.setState('levelcard');
    this.sound.track('game');
    this.sound.play('start');
  }

  // Picks the next question: a missed one whose turn has come back, else a new one from the round's
  // next level. The first question of a level is a first-look one; after a right answer a harder one.
  // Returns false when the round has no questions left.
  nextQuestion() {
    const roundDone = this.slotPos >= this.mode.slots.length;
    let ci = this.comebacks.findIndex((c) => c.due <= this.slotPos);
    if (ci < 0 && roundDone && this.comebacks.length) ci = 0;
    let q, second = false;
    if (ci >= 0) {
      q = this.comebacks.splice(ci, 1)[0].q; second = true;
    } else if (!roundDone) {
      const lvl = this.mode.slots[this.slotPos];
      const firstOfLevel = this.slotPos === 0 || this.mode.slots[this.slotPos - 1] !== lvl;
      const tier = !firstOfLevel && this.lastRight ? 2 : 1;
      const pool = (t) => QUESTIONS.filter((x) => x.level === lvl && x.tier === t && !this.used.has(x.id));
      const cands = pool(tier).length ? pool(tier) : pool(3 - tier);
      q = cands[Math.floor(Math.random() * cands.length)];
      this.used.add(q.id);
      this.slotPos++;
      if (lvl > this.level) { this.level = lvl; this.levelChanged = true; }
    } else return false;
    const order = shuffle([0, 1, 2, 3]);
    this.current = { q, answers: order.map((i) => q.answers[i]), correct: order.indexOf(0), second };
    this.asked++;
    this.spawnOrbs();
    this.ui.questionDirty = true;
    return true;
  }

  // Everything the end screen needs: first-try score, the pass mark and every miss.
  roundSummary() {
    const size = this.mode.slots.length;
    const firstRight = this.log.filter((e) => !e.second && e.right).length;
    const misses = [];
    for (const e of this.log) if (!e.second && !e.right) {
      const again = this.log.find((x) => x.second && x.q === e.q);
      misses.push({ q: e.q, pick: e.pick, again: again ? (again.right ? 'right' : 'wrong') : 'not reached' });
    }
    const passMark = Math.ceil(T.PassShare * size);
    const cleared = this.endKind === 'clear' && firstRight >= passMark;
    const levels = [];
    for (let l = 1; l <= this.level; l++) levels.push(l);
    return { size, firstRight, passMark, cleared, misses, levels, newAsked: this.slotPos };
  }

  respawn() {
    this.ppos.set(0, 0, 0); this.hopT = -1; this.riding = null; this.queued = null; this.pendingGate = -1; this.furthestRow = 0; this.pendingRow = -1;
    this.timerMax = (this.level >= 3 ? 40 : 45) + this.mode.extraTime;
    this.timer = this.timerMax;
    this.heroYawTarget = 0;
    this.hero.visible = true;
  }

  spawnOrbs() {
    for (const o of this.orbs) this.board.remove(o.obj);
    this.orbs = [];
    let guard = 0;
    while (this.orbs.length < 3 && guard++ < 100) {
      const row = 1 + Math.floor(Math.random() * 6), x = T.MinX + Math.floor(Math.random() * 15);
      if (row === T.MedianRow && this.rackCols.has(x)) continue;
      if (this.orbs.some((o) => o.x === x && o.row === row)) continue;
      const obj = Art.orb(this.board);
      this.orbs.push({ obj, x, row });
    }
  }

  setState(s) { this.state = s; this.stateT = 0; this.menuSel = 0; this.ui.screenDirty = true; }

  // ------------------------------------------------------------ input
  onKey(e) {
    const k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (this.state === 'name') return this.nameKey(e);
    if (k === 'm' || k === 'M') { this.sound.toggleMusic(); this.ui.screenDirty = true; return; }
    if (k === 'n' || k === 'N') { this.sound.toggleSfx(); this.ui.screenDirty = true; return; }
    if (k === 'F11' || (k === 'f' || k === 'F')) {
      if (k !== 'F11') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
      return;
    }
    const dir = { ArrowUp: [0, 1], w: [0, 1], W: [0, 1], ArrowDown: [0, -1], s: [0, -1], S: [0, -1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
    const confirm = k === 'Enter' || k === ' ';
    switch (this.state) {
      case 'title': return this.menuKey(dir, confirm, TITLE_ITEMS.length, (i) => this.titleAction(i));
      case 'paused':
        if (k === 'Escape' || k === 'p' || k === 'P') return this.pauseAction(0);
        return this.menuKey(dir, confirm, PAUSE_ITEMS.length, (i) => this.pauseAction(i));
      case 'howto': if (confirm || k === 'Escape') { this.sound.play('select'); this.setState(this.howtoFrom); } return;
      case 'levelcard': if (confirm) this.confirmStep(); return;
      case 'review':
        if (dir && dir[1] !== 0) { this.ui.scrollReview(-dir[1]); return; }
        if (confirm || k === 'Escape') this.confirmStep();
        return;
      case 'playing':
        if (k === 'Escape' || k === 'p' || k === 'P') { this.sound.play('select'); this.setState('paused'); return; }
        if (dir && !e.repeat) this.pressDir(dir);
        return;
      case 'feedback': if (confirm) this.confirmStep(); return;
      case 'scores': return this.scoresKey(e, confirm);
    }
  }

  // Enter, Space or a tap on the card: move on from a level card, a why card or the end screen.
  confirmStep() {
    if (this.state === 'levelcard' && this.stateT > 0.8) { this.sound.play('select'); this.setState('playing'); }
    else if (this.state === 'feedback' && this.stateT > (this.lastCorrect ? 0.6 : T.WrongMinHold)) this.afterFeedback();
    else if (this.state === 'review' && this.stateT > 1) {
      this.sound.play('select');
      if (this.endKind === 'quit') this.toTitle(); else this.gameOver();
    }
  }

  onPointer(e) {
    if (this.state === 'levelcard' || this.state === 'feedback') return this.confirmStep();
    if (this.state !== 'playing') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = this.hero.position.clone(); p.y += 0.4; p.project(this.camera);
    const sx = (p.x * 0.5 + 0.5) * rect.width, sy = (-p.y * 0.5 + 0.5) * rect.height;
    const dx = e.clientX - rect.left - sx, dy = -(e.clientY - rect.top - sy);
    if (Math.hypot(dx, dy) < 12) return this.pressDir([0, 1]);
    this.pressDir(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  }

  // One queued hop at most, and the newest press wins: a press while a hop is still queued replaces it
  // instead of hopping at once and leaving the older direction to run later.
  pressDir(d) { if (this.hopping || this.queued) this.queued = d; else this.tryHop(d); }
  inject(d) { this.injected.push(d); }

  menuKey(dir, confirm, n, act) {
    if (dir && dir[1] !== 0) { this.menuSel = (this.menuSel + n - dir[1]) % n; this.sound.play('move'); this.ui.screenDirty = true; }
    if (confirm) act(this.menuSel);
  }

  titleAction(i) {
    this.sound.play('select');
    if (i === 0) this.startGame('play');
    else if (i === 1) this.startGame('quick');
    else if (i === 2) { this.howtoFrom = 'title'; this.setState('howto'); }
    else if (i === 3) { this.lastRank = -1; this.fromGame = false; this.setState('scores'); }
    else if (i === 4) { this.sound.toggleMusic(); this.ui.screenDirty = true; }
    else if (i === 5) { this.sound.toggleSfx(); this.ui.screenDirty = true; }
  }

  pauseAction(i) {
    this.sound.play('select');
    if (i === 0) { this.state = 'playing'; this.ui.screenDirty = true; }
    else if (i === 1) { this.howtoFrom = 'paused'; this.setState('howto'); }
    else if (i === 2) { this.sound.toggleMusic(); this.ui.screenDirty = true; }
    else if (i === 3) { this.sound.toggleSfx(); this.ui.screenDirty = true; }
    else if (i === 4) this.endRound('quit');
  }

  toTitle() {
    this.current = null;
    for (const o of this.orbs) this.board.remove(o.obj);
    this.orbs = [];
    this.buildLanes(1);
    this.hero.visible = true;
    this.sound.track('menu');
    this.setState('title');
  }

  nameKey(e) {
    if (this.stateT < 0.6) return;
    if (e.key === 'Enter') { e.preventDefault(); return this.submitName(); }
    if (e.key === 'Backspace') { e.preventDefault(); this.nameEntry = this.nameEntry.slice(0, -1); this.ui.screenDirty = true; return; }
    if (e.key.length === 1 && /[A-Za-z0-9 ._-]/.test(e.key) && this.nameEntry.length < 12) {
      this.nameEntry += e.key.toUpperCase(); this.sound.play('move', 0.5); this.ui.screenDirty = true;
    }
  }

  submitName() {
    const n = this.nameEntry.trim() || 'PLAYER';
    try { localStorage.setItem('cc.lastName', n); } catch { /* ignore */ }
    this.lastRank = Scores.add({ name: n, score: this.score, level: this.level, correct: this.correctTotal, asked: this.asked });
    this.fromGame = true;
    this.exportMsg = '';
    this.setState('scores');
    this.sound.play('select');
  }

  scoresKey(e, confirm) {
    if (this.stateT < 0.3) return;
    if (this.confirmClear) {
      if (e.key === 'y' || e.key === 'Y') { Scores.clear(); this.exportMsg = 'High score table cleared.'; }
      this.confirmClear = false; this.ui.screenDirty = true; return;
    }
    if (confirm) { this.exportMsg = ''; this.startGame(this.modeKey); }
    else if (e.key === 'Escape') { this.exportMsg = ''; this.toTitle(); }
    else if (e.key === 'e' || e.key === 'E') { this.exportMsg = 'Downloaded ' + Scores.download() + ' (upload it to the scores website later).'; this.sound.play('select'); this.ui.screenDirty = true; }
    else if (e.key === 'Backspace' && e.ctrlKey && e.shiftKey) { this.confirmClear = true; this.ui.screenDirty = true; }
  }

  // ------------------------------------------------------------ frame update
  update(dt) {
    dt = Math.min(dt, 0.05);
    // Paused (or How to play opened from the pause menu): the world's clock stops too, so sinking pods and
    // traffic are exactly where they were when the player resumes.
    const frozen = this.state === 'paused' || (this.state === 'howto' && this.howtoFrom === 'paused');
    if (!frozen) this.time += dt;
    this.stateT += dt;
    if (!frozen) this.updateMovers(dt);
    this.updateBits(dt);
    this.updateOrbs();
    this.updateGates();
    if (this.state === 'title') { this.ppos.set(0, 0, 0); this.heroYawTarget = Math.sin(this.time * 0.8) * 40; }
    else if (this.state === 'playing') this.updatePlaying(dt);
    else if (this.state === 'dying' && this.stateT > T.RespawnDelay) this.afterLifeLost();
    // A right answer moves on by itself; a wrong one holds its why card until the player moves on.
    else if (this.state === 'feedback' && this.lastCorrect && this.stateT > T.RightHold) this.afterFeedback();
    else if (this.state === 'levelcard' && this.stateT > T.CardAuto) this.confirmStep();
    this.animateHero(dt);
    this.updateCamera(dt);
    this.popups = this.popups.filter((p) => (p.t += dt) < 1.2);
    this.render();
  }

  updatePlaying(dt) {
    this.timer -= dt;
    if (this.timer < 6) { this.tickAcc += dt; if (this.tickAcc > 1) { this.tickAcc = 0; this.sound.play('tick'); } }
    if (this.timer <= 0) { this.timer = 0; return this.die("TIME'S UP!"); }
    if (this.injected.length) this.pressDir(this.injected.shift());

    if (this.hopping) {
      this.hopT += dt / T.HopTime;
      const k = Math.min(1, this.hopT);
      this.ppos.lerpVectors(this.hopFrom, this.hopTo, k);
      this.ppos.y = this.hopFrom.y + (this.hopTo.y - this.hopFrom.y) * k + 4 * T.HopHeight * k * (1 - k);
      this.maxHopY = Math.max(this.maxHopY, this.ppos.y - Math.max(this.hopFrom.y, this.hopTo.y));
      if (this.hopT >= 1) { this.hopT = -1; this.land(); if (this.state !== 'playing') return; }
    } else {
      if (this.queued) { const q = this.queued; this.queued = null; this.tryHop(q); }
      if (this.kindOf(this.playerRow) === 'stream' && !this.hopping) {
        const lane = this.laneAt(this.playerRow);
        if (this.riding && lane) {
          this.ppos.x += lane.speed * lane.dir * this.speedMult * dt;
          this.ppos.y = this.platformTop(this.riding);
          if (this.riding.depth > 0.5) return this.die('YOUR POD SANK!', 'splash');
          if (Math.abs(this.ppos.x) > 7.4) return this.die('SWEPT AWAY!', 'splash');
          if (!this.onMover(this.riding, this.ppos.x)) this.riding = null;
        }
        if (!this.riding) return this.die('FELL IN THE DATA STREAM!', 'splash');
      }
    }
    const row = this.playerRow;
    if (this.kindOf(row) === 'road') {
      const lane = this.laneAt(row);
      if (lane && (!this.hopping || Math.abs(this.ppos.z - row) < 0.3)) {
        for (const m of lane.movers) if (Math.abs(this.ppos.x - m.x) < m.len / 2 + 0.3) {
          return this.die(m.kind === 'truck' ? 'HIT BY A DELIVERY TRUCK!' : 'BITTEN BY A BUG!', 'hit');
        }
      }
    }
    if (this.pendingRow > this.furthestRow) { this.addScore((this.pendingRow - this.furthestRow) * T.PtsRow); this.furthestRow = this.pendingRow; }
    this.pendingRow = -1;
  }

  tryHop(d) {
    this.heroYawTarget = d[1] === 1 ? 0 : d[1] === -1 ? 180 : d[0] < 0 ? -90 : 90;
    const toRow = this.playerRow + d[1];
    if (toRow < 0) return this.bump();
    const toKind = this.kindOf(toRow);
    let tx = this.ppos.x + d[0];
    if (toKind !== 'stream') tx = Math.round(tx);
    if ((tx < T.MinX - 0.01 || tx > T.MaxX + 0.01) && toKind !== 'stream') return this.bump();
    this.pendingGate = -1;
    if (toKind === 'goal') {
      let best = -1;
      GATE_X.forEach((gx, g) => { if (Math.abs(this.ppos.x - gx) <= 0.85) best = g; });
      if (best < 0) return this.bump();
      tx = GATE_X[best]; this.pendingGate = best;
    }
    if (toRow === T.MedianRow && this.rackCols.has(Math.round(tx))) return this.bump();
    this.hopFrom.copy(this.ppos);
    let ty = 0;
    if (toKind === 'stream') {
      const lane = this.laneAt(toRow);
      let target = null;
      if (lane) for (const m of lane.movers) {
        const fx = m.x + lane.speed * lane.dir * this.speedMult * T.HopTime;
        if (Math.abs(tx - fx) <= m.len / 2 + 0.12) target = m;
      }
      ty = target ? this.platformTop(target) : -0.3;
    }
    this.hopTo.set(tx, ty, toRow);
    this.hopT = 0; this.maxHopY = 0; this.riding = null;
    this.sound.play('hop', 0.8);
  }

  bump() { this.sound.play('bump', 0.6); this.bumpT = 0.15; }

  land() {
    this.ppos.copy(this.hopTo);
    const row = this.playerRow, kind = this.kindOf(row);
    if (kind === 'stream') {
      const lane = this.laneAt(row);
      this.riding = lane ? lane.movers.find((m) => this.onMover(m, this.ppos.x)) || null : null;
      if (!this.riding) return this.die('FELL IN THE DATA STREAM!', 'splash');
      this.ppos.y = this.platformTop(this.riding);
    } else this.ppos.y = 0;
    // row points wait for the road check at the end of this frame (updatePlaying), so a fatal landing earns nothing
    if (row > this.furthestRow && kind !== 'goal') this.pendingRow = row;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (o.row === row && Math.abs(o.x - this.ppos.x) < 0.5) {
        const wp = o.obj.position.clone();
        this.burst(wp, [1, 0.8, 0.2], 14);
        this.board.remove(o.obj); this.orbs.splice(i, 1);
        this.addScore(T.PtsOrb, wp);
        this.sound.play('orb');
      }
    }
    if (kind === 'goal' && this.pendingGate >= 0) this.enterGate(this.pendingGate);
  }

  enterGate(g) {
    this.lastGate = g;
    this.lastCorrect = g === this.current.correct;
    this.lastRight = this.lastCorrect;
    this.log.push({ q: this.current.q, pick: this.current.answers[g], right: this.lastCorrect, second: this.current.second });
    this.setState('feedback');
    this.queued = null;
    const gp = new THREE.Vector3(GATE_X[g], 1, Z(T.GoalRow));
    if (this.lastCorrect) {
      this.correctTotal++; this.streak++; this.bestStreak = Math.max(this.bestStreak, this.streak);
      const pts = this.current.second ? T.PtsSecondTry
        : T.PtsCorrect + T.PtsStreak * Math.min(this.streak - 1, 5) + Math.ceil(this.timer) * T.PtsPerSecond;
      this.lastAward = pts;
      this.addScore(pts, gp);
      this.burst(gp, [0.3, 1, 0.5], 40);
      this.sound.play('correct'); this.sound.play('gate', 0.6);
      this.hero.visible = false;
    } else {
      this.streak = 0; this.lastAward = 0;
      this.burst(gp, [1, 0.2, 0.2], 30);
      this.sound.play('wrong');
      if (!this.reduced) this.shake = 0.35;
      if (!this.current.second) this.comebacks.push({ q: this.current.q, due: this.slotPos + T.ComebackGap });
    }
  }

  afterFeedback() {
    this.levelChanged = false;
    if (!this.nextQuestion()) return this.endRound('clear');
    this.respawn();
    if (this.levelChanged) {
      this.addScore(T.PtsLevel * (this.level - 1));
      this.sound.play('levelup'); this.buildLanes(this.level);
      this.setState('levelcard');
    } else this.setState('playing');
  }

  // The end of a round, won, lost or quit: the teaching end screen comes first.
  endRound(kind) {
    this.endKind = kind;
    this.queued = null;
    this.setState('review');
    this.sound.play(kind === 'clear' ? 'levelup' : 'gameover');
    this.hero.visible = false;
  }

  die(why, sfx = 'hit') {
    if (this.state !== 'playing') return;
    this.pendingRow = -1;
    this.deathReason = why;
    this.setState('dying');
    if (!this.reduced) this.shake = 0.4;
    this.streak = 0;
    this.sound.play(sfx);
    const p = this.hero.position.clone(); p.y += 0.4;
    this.burst(p, sfx === 'splash' ? [0.2, 0.8, 1] : [1, 0.3, 0.2], 30);
    this.hero.visible = false; this.riding = null; this.hopT = -1;
  }

  afterLifeLost() {
    this.lives--;
    if (this.lives <= 0) return this.endRound('lost');
    this.respawn(); this.setState('playing');
  }

  gameOver() {
    try { const n = localStorage.getItem('cc.lastName') || ''; this.nameEntry = /^[A-Z0-9 ._-]{0,12}$/.test(n) ? n : ''; } catch { this.nameEntry = ''; }
    this.lastRank = -1;
    this.setState('name');
    this.sound.track('menu');
    this.hero.visible = false;
  }

  addScore(pts, where = null) {
    this.score += pts;
    if (where) this.popups.push({ text: '+' + pts, world: where.clone(), t: 0, col: '#ffe066' });
    while (this.score >= this.nextLifeAt) {
      this.nextLifeAt += T.ExtraLifeEvery;
      if (this.lives < T.MaxLives) { this.lives++; this.sound.play('life'); this.popups.push({ text: '1UP!', world: this.hero.position.clone().add(new THREE.Vector3(0, 1, 0)), t: 0, col: '#66ff88' }); }
    }
  }

  // ------------------------------------------------------------ visuals
  animateHero(dt) {
    const diff = ((this.heroYawTarget - this.heroYaw + 540) % 360) - 180;
    this.heroYaw += Math.sign(diff) * Math.min(Math.abs(diff), dt * 900);
    this.hero.rotation.y = -this.heroYaw * Math.PI / 180;
    let sq = this.hopping ? 1 + Math.sin(Math.min(1, this.hopT) * Math.PI) * 0.18 : 1 + Math.sin(this.time * 4) * 0.025;
    if (this.bumpT > 0) { this.bumpT -= dt; sq = 0.85; }
    this.heroBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    this.heroHat.rotation.x = (8 + (this.hopping ? 10 : 0)) * Math.PI / 180;
    if (this.state === 'title') this.hero.position.set(0, Math.abs(Math.sin(this.time * 3)) * 0.15, 0);
    else this.hero.position.set(this.ppos.x, this.ppos.y, Z(this.ppos.z));
  }

  camTarget() {
    if (this.state === 'title' || (this.state === 'howto' && this.howtoFrom === 'title') || (this.state === 'scores' && !this.fromGame)) {
      const a = this.reduced ? 0.4 : this.time * 0.12;
      return [new THREE.Vector3(Math.sin(a) * 4, 11.5, 5.5), new THREE.Vector3(0, 0, -6)];
    }
    if (this.camera.aspect < 0.8) return [new THREE.Vector3(0, 22, 2), new THREE.Vector3(0, 0, -6.3)]; // portrait phones: steeper view, bigger board
    return [new THREE.Vector3(0, 12.4, 6.3), new THREE.Vector3(0, 0, -6.3)];
  }

  updateCamera(dt) {
    const [pos, look] = this.camTarget();
    this.camPos.lerp(pos, Math.min(1, dt * 3));
    if (!this.camLook) this.camLook = look.clone();
    this.camLook.lerp(look, Math.min(1, dt * 4));
    if (this.shake > 0) this.shake -= dt;
    const j = this.shake > 0 ? this.shake * 0.35 : 0;
    this.camera.position.set(this.camPos.x + (Math.random() - 0.5) * j, this.camPos.y + (Math.random() - 0.5) * j, this.camPos.z + (Math.random() - 0.5) * j);
    this.camera.lookAt(this.camLook);
  }

  snapCamera() { const [pos, look] = this.camTarget(); this.camPos.copy(pos); this.camLook = look.clone(); this.camera.position.copy(pos); this.camera.lookAt(look); }

  updateOrbs() {
    for (const o of this.orbs) {
      o.obj.position.set(o.x, 0.45 + Math.sin(this.time * 3 + o.x) * 0.08, Z(o.row));
      o.obj.rotation.y = this.time * 2;
    }
  }

  updateGates() {
    this.portals.forEach((p, g) => {
      let c = GATE_COL[g], inten = 0.45 + Math.sin(this.time * 3 + g) * 0.15;
      if (this.state === 'feedback' && this.current) {
        if (g === this.current.correct) { c = [0.3, 1, 0.4]; inten = 2 + Math.sin(this.time * 12) * 0.8; }
        else if (g === this.lastGate && !this.lastCorrect) { c = [1, 0.1, 0.1]; inten = 1.6; }
        else inten = 0.12;
      }
      p.material.emissive.setRGB(c[0], c[1], c[2]);
      p.material.emissiveIntensity = inten;
      this.gateLights[g].color.setRGB(c[0], c[1], c[2]);
      this.gateLights[g].intensity = 2 + inten * 2;
    });
  }

  burst(at, c, n) {
    const mat = Art.glow(c, 2.5);
    for (let i = 0; i < n; i++) {
      const m = Art.part(this.scene, 'cube', [0, 0, 0], [0.1, 0.1, 0.1], mat, null, false);
      m.position.copy(at);
      this.bits.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 6), life: 0, max: 0.6 + Math.random() * 0.5, spin: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12) });
    }
  }

  updateBits(dt) {
    this.bits = this.bits.filter((b) => {
      b.life += dt;
      b.v.y -= 12 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.spin.x * dt; b.m.rotation.y += b.spin.y * dt;
      if (b.m.position.y < 0.05 && b.v.y < 0) { b.v.y *= -0.4; b.v.x *= 0.7; b.v.z *= 0.7; }
      if (b.life >= b.max) { this.scene.remove(b.m); return false; }
      b.m.scale.setScalar(0.12 * (1 - b.life / b.max));
      return true;
    });
  }

  // ------------------------------------------------------------ on-screen information (DOM overlay)
  render() { this.ui.draw(this); }

  // ------------------------------------------------------------ test hooks
  roadClearNear(row, x, margin) {
    const lane = this.laneAt(row);
    return !lane || lane.movers.every((m) => Math.abs(m.x - x) >= m.len / 2 + margin);
  }
  gateScreenPos(g) {
    const p = new THREE.Vector3(GATE_X[g], 0.85, Z(T.GoalRow - 0.2)).project(this.camera);
    return [(p.x * 0.5 + 0.5), (-p.y * 0.5 + 0.5), p.z];
  }
}

export { GATE_X, LETTERS, GATE_COL, TITLE_ITEMS, PAUSE_ITEMS, LEVELS, QUESTIONS, esc, css };
