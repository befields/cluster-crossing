// Entry point: renderer, lights, glow post-processing, sound and the game. ?selftest=1 runs the scripted self-test.
import * as THREE from 'three';
import { EffectComposer } from '../vendor/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/examples/jsm/postprocessing/OutputPass.js';
import { Game, QUESTIONS, LEVELS, MODES, T } from './game.js';
import { UI } from './ui.js';
import { Sound } from './sound.js';
import { runSelfTest } from './selftest.js';
import { attachDemo } from './demo.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const bg = new THREE.Color().setRGB(0.015, 0.02, 0.045, THREE.SRGBColorSpace);
scene.background = bg;
scene.fog = new THREE.Fog(bg, 22, 48);
const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.3, 120);

// lights
scene.add(new THREE.HemisphereLight(new THREE.Color(0.38, 0.45, 0.65), new THREE.Color(0.08, 0.07, 0.1), 1.3));
const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.93, 0.85), 2.4);
sun.position.set(-8, 14, 9);
sun.target.position.set(0, 0, -6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
sun.shadow.bias = -0.0005;
sun.shadow.radius = 3;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(new THREE.Color(0.35, 0.5, 1), 0.7);
rim.position.set(6, 6, -20);
scene.add(rim);

// glow
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.45, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  // keep the whole board visible on tall/narrow screens
  // portrait phones: the camera looks down from higher (Game.camTarget), with a field of view that keeps the board's full width
  const a = w / h;
  camera.fov = a < 0.8 ? 2 * Math.atan(0.3877 / a) * 180 / Math.PI : a < 1.5 ? 46 * (1.5 / a) ** 0.8 : 46;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const sound = new Sound();
const ui = new UI();
const game = new Game(renderer, scene, camera, sound, ui);
// Phones have no keyboard until a text box has focus: tapping the name box focuses this hidden input.
const nameIn = document.getElementById('namein');
nameIn.addEventListener('input', () => {
  if (game.state !== 'name') return;
  game.nameEntry = nameIn.value.toUpperCase().replace(/[^A-Z0-9 ._-]/g, '').slice(0, 12);
  nameIn.value = game.nameEntry;
  ui.screenDirty = true;
});
nameIn.addEventListener('keydown', (e) => {
  e.stopPropagation(); // the game's own key handler would add each letter twice
  if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); if (game.state === 'name') game.submitName(); }
});
ui.onAct = (act, i) => {
  if (act === 'title') game.titleAction(i);
  else if (act === 'pause') game.pauseAction(i);
  else if (act === 'save') { nameIn.blur(); game.submitName(); }
  else if (act === 'name' && game.state === 'name') { nameIn.value = game.nameEntry; nameIn.focus(); }
  else if (act === 'pausebtn' && game.state === 'playing') { sound.play('select'); game.setState('paused'); }
  else if (act === 'back') { sound.play('select'); game.setState(game.howtoFrom); }
  else if (act === 'continue') game.confirmStep();
};
document.getElementById('ui').addEventListener('click', (e) => {
  if (game.state === 'scores' && game.stateT > 0.3 && !e.target.closest('[data-act]')) game.toTitle();
});
game.snapCamera();
window.game = game;
window.CC = { QUESTIONS, LEVELS, MODES, T }; // read by the tests
// the attract demo (not in the hidden-browser self-test and screenshot modes)
const demo = params.has('selftest') || params.has('shot') ? null : attachDemo(game, sound, params);
window.CCDemo = demo;

let last = performance.now();
if (params.has('selftest') || params.has('shot')) {
  // Hidden-browser modes: fixed 60 fps steps driven by timers (headless fast-forward skips animation frames).
  let n = 0;
  const step = () => {
    for (let i = 0; i < 4; i++) { game.update(1 / 60); n++; }
    if (params.has('selftest')) document.title = `t=${game.time.toFixed(2)} f=${n} ${game.state}`;
    if (game.testDone) { composer.render(); return; }
    if (params.has('shot')) { composer.render(); if (n >= 120) { const hold = () => { composer.render(); requestAnimationFrame(hold); }; requestAnimationFrame(hold); return; } }
    else if (n % 20 === 0) composer.render();
    setTimeout(step, 0);
  };
  setTimeout(step, 0);
} else {
  const frame = (now) => {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    game.update(dt);
    composer.render();
    if (demo) demo.tick(); // after drawing: the demo's idle clock starts once the title is on screen
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

if (params.has('play')) { game.startGame('play'); game.setState('playing'); } // screenshots skip the level card
if (params.has('selftest')) runSelfTest(game, sound);
