// Materials and the original 3D models, assembled from simple shapes.
// Models are described in "board space" (x right, y up, z = forward up the board) and converted to three.js (z flipped).
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js';

const cache = new Map();
const geo = {
  cube: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 24, 16),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 2, 24),
  capsule: new THREE.CapsuleGeometry(0.5, 1, 6, 12),
  rbox: new RoundedBoxGeometry(1, 1, 1, 3, 0.08),
};
const col = (c) => new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);

export function lit(c, smooth = 0.5, metal = 0.05) {
  const k = 'L' + c + smooth + metal;
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: col(c), roughness: 1 - smooth * 0.85, metalness: metal * 0.6 }));
  return cache.get(k);
}
export function glow(c, intensity = 2.5, base = null) {
  const k = 'G' + c + intensity + base;
  if (!cache.has(k)) cache.set(k, glowUnique(c, intensity, base));
  return cache.get(k);
}
export function glowUnique(c, intensity = 2.5, base = null) {
  return new THREE.MeshStandardMaterial({
    color: col(base || c.map((v) => v * 0.6)), emissive: col(c), emissiveIntensity: intensity, roughness: 0.3, metalness: 0,
  });
}

// part(parent, 'cube'|'sphere'|'cyl'|'capsule'|'rbox', [x,y,z], [sx,sy,sz], material, [ex,ey,ez] degrees)
export function part(parent, type, p, s, mat, e = null, shadows = true) {
  const m = new THREE.Mesh(geo[type], mat);
  m.position.set(p[0], p[1], -p[2]);
  m.scale.set(s[0], s[1], s[2]);
  if (e) m.rotation.set(-e[0] * Math.PI / 180, -e[1] * Math.PI / 180, e[2] * Math.PI / 180, 'YXZ');
  m.castShadow = shadows;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const group = (parent) => { const g = new THREE.Group(); if (parent) parent.add(g); return g; };

export function hero(parent) {
  const root = group(parent), body = group(root);
  const white = lit([0.92, 0.94, 0.97], 0.85), grey = lit([0.35, 0.38, 0.45], 0.6, 0.4);
  const visor = glow([0.2, 0.9, 1], 2.4, [0.02, 0.05, 0.08]);
  const red = lit([0.85, 0.04, 0.05], 0.55, 0), black = lit([0.05, 0.05, 0.06], 0.4, 0);
  part(body, 'sphere', [-0.17, 0.07, 0.02], [0.2, 0.14, 0.26], grey);
  part(body, 'sphere', [0.17, 0.07, 0.02], [0.2, 0.14, 0.26], grey);
  part(body, 'sphere', [0, 0.3, 0], [0.48, 0.42, 0.42], white);
  part(body, 'sphere', [0, 0.3, 0.17], [0.16, 0.16, 0.1], glow([1, 0.25, 0.2], 2));
  part(body, 'capsule', [-0.29, 0.3, 0], [0.11, 0.13, 0.11], grey, [0, 0, 25]);
  part(body, 'capsule', [0.29, 0.3, 0], [0.11, 0.13, 0.11], grey, [0, 0, -25]);
  part(body, 'sphere', [0, 0.66, 0], [0.5, 0.42, 0.46], white);
  part(body, 'sphere', [0, 0.66, 0.12], [0.4, 0.22, 0.26], visor);
  part(body, 'cyl', [-0.26, 0.66, 0], [0.1, 0.03, 0.1], grey, [0, 0, 90]);
  part(body, 'cyl', [0.26, 0.66, 0], [0.1, 0.03, 0.1], grey, [0, 0, 90]);
  const hat = group(body);
  hat.position.set(0, 0.84, 0.01);
  hat.rotation.set(8 * Math.PI / 180, 0, 6 * Math.PI / 180, 'YXZ');
  part(hat, 'cyl', [0, 0, 0], [0.62, 0.015, 0.56], red);
  part(hat, 'cyl', [0, 0.1, 0], [0.34, 0.1, 0.3], red);
  part(hat, 'sphere', [0, 0.2, 0], [0.33, 0.08, 0.29], red);
  part(hat, 'cyl', [0, 0.04, 0], [0.345, 0.03, 0.305], black);
  return { root, body, hat };
}

export function bug(parent) {
  const root = group(parent);
  const shell = lit([0.45, 0.14, 0.62], 0.9, 0.25), stripe = glow([1, 0.15, 0.85], 2.2);
  const eye = glow([1, 0.1, 0.05], 3), leg = lit([0.12, 0.12, 0.15], 0.5, 0.6);
  part(root, 'sphere', [0, 0.28, -0.05], [0.62, 0.34, 0.78], shell);
  part(root, 'cube', [0, 0.44, -0.05], [0.04, 0.04, 0.66], stripe);
  part(root, 'cube', [-0.16, 0.4, -0.05], [0.03, 0.03, 0.55], stripe, [0, 0, 25]);
  part(root, 'cube', [0.16, 0.4, -0.05], [0.03, 0.03, 0.55], stripe, [0, 0, -25]);
  part(root, 'sphere', [0, 0.26, 0.36], [0.36, 0.24, 0.26], shell);
  part(root, 'sphere', [-0.1, 0.3, 0.47], [0.09, 0.09, 0.09], eye);
  part(root, 'sphere', [0.1, 0.3, 0.47], [0.09, 0.09, 0.09], eye);
  part(root, 'cyl', [-0.08, 0.42, 0.5], [0.02, 0.12, 0.02], leg, [40, 0, 20]);
  part(root, 'cyl', [0.08, 0.42, 0.5], [0.02, 0.12, 0.02], leg, [40, 0, -20]);
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const pivot = group(root);
    pivot.position.set(s * 0.22, 0.22, -(-0.25 + i * 0.25));
    part(pivot, 'cube', [s * 0.16, -0.08, 0], [0.34, 0.04, 0.04], leg, [0, 0, s * -30]);
    legs.push(pivot);
  }
  return { root, parts: legs };
}

export function truck(parent, body) {
  const root = group(parent);
  const paint = lit(body, 0.75, 0.2), dark = lit([0.12, 0.13, 0.16], 0.6, 0.3), glass = lit([0.05, 0.1, 0.18], 0.95, 0.5);
  const strip = glow([0.2, 0.6, 1], 2.2), lamp = glow([1, 0.95, 0.8], 3.5), tail = glow([1, 0.1, 0.05], 2.2);
  part(root, 'rbox', [-0.25, 0.55, 0], [1.25, 0.75, 0.78], paint);
  part(root, 'rbox', [0.6, 0.45, 0], [0.5, 0.55, 0.74], dark);
  part(root, 'rbox', [0.78, 0.55, 0], [0.16, 0.3, 0.66], glass);
  for (const z of [0.395, -0.395]) part(root, 'cube', [-0.25, 0.3, z], [1.2, 0.05, 0.01], strip, null, false);
  for (const z of [0.26, -0.26]) part(root, 'cube', [0.86, 0.32, z], [0.02, 0.08, 0.14], lamp, null, false);
  for (const z of [0.3, -0.3]) part(root, 'cube', [-0.88, 0.4, z], [0.02, 0.08, 0.1], tail, null, false);
  const wheels = [];
  for (const x of [-0.55, 0.55]) for (const s of [-1, 1]) {
    const w = part(root, 'cyl', [x, 0.17, s * 0.36], [0.34, 0.06, 0.34], dark, [90, 0, 0]);
    wheels.push(w);
  }
  return { root, parts: wheels };
}

export function container(parent, length, paintCol) {
  const root = group(parent);
  const paint = lit(paintCol, 0.45, 0.35), rib = lit(paintCol.map((v) => v * 0.75), 0.4, 0.35), white = lit([0.9, 0.9, 0.92], 0.5, 0.2);
  const L = length - 0.12;
  part(root, 'rbox', [0, 0.32, 0], [L, 0.6, 0.82], paint);
  const ribs = Math.round(L * 4);
  for (let i = 0; i < ribs; i++) {
    const x = -L / 2 + 0.12 + i * (L - 0.24) / Math.max(1, ribs - 1);
    part(root, 'cube', [x, 0.32, 0.41], [0.05, 0.52, 0.03], rib);
    part(root, 'cube', [x, 0.32, -0.41], [0.05, 0.52, 0.03], rib);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(root, 'cube', [sx * (L / 2 - 0.04), 0.62, sz * 0.38], [0.1, 0.06, 0.1], white);
  part(root, 'cube', [L / 2 + 0.01, 0.32, 0.12], [0.02, 0.5, 0.03], white);
  part(root, 'cube', [L / 2 + 0.01, 0.32, -0.12], [0.02, 0.5, 0.03], white);
  return { root, parts: [] };
}

export function pod(parent) {
  const root = group(parent);
  const hull = lit([0.85, 0.88, 0.92], 0.8, 0.3);
  part(root, 'cyl', [0, 0.12, 0], [0.82, 0.12, 0.82], hull);
  const ring = part(root, 'cyl', [0, 0.25, 0], [0.6, 0.02, 0.6], glowUnique([0.1, 1, 0.6], 2));
  part(root, 'sphere', [0, 0.26, 0], [0.4, 0.12, 0.4], hull);
  return { root, ring };
}

export function rack(parent) {
  const root = group(parent);
  const frame = lit([0.07, 0.075, 0.09], 0.65, 0.6), face = lit([0.14, 0.15, 0.18], 0.4, 0.5);
  part(root, 'rbox', [0, 0.9, 0], [0.86, 1.8, 0.86], frame);
  const green = glow([0.2, 1, 0.4], 3), blue = glow([0.2, 0.6, 1], 3), amber = glow([1, 0.6, 0.1], 3);
  for (let i = 0; i < 7; i++) {
    const y = 0.25 + i * 0.21;
    part(root, 'cube', [0, y, -0.435], [0.7, 0.16, 0.02], face, null, false);
    part(root, 'cube', [0, y, 0.435], [0.7, 0.16, 0.02], face, null, false);
    for (let k = 0; k < 3; k++) {
      const m = ((i + k) % 3 === 0) ? blue : ((i * k) % 4 === 1 ? amber : green);
      part(root, 'cube', [0.22 + k * 0.06, y, -0.448], [0.03, 0.03, 0.01], m, null, false);
      part(root, 'cube', [-0.22 - k * 0.06, y, 0.448], [0.03, 0.03, 0.01], m, null, false);
    }
  }
  return root;
}

export function orb(parent) {
  const root = group(parent);
  part(root, 'cube', [0, 0, 0], [0.26, 0.26, 0.26], glow([1, 0.78, 0.15], 2.5), [45, 0, 45]);
  part(root, 'sphere', [0, 0, 0], [0.12, 0.12, 0.12], glow([1, 1, 1], 3), null, false);
  return root;
}

// ------------------------------------------------------------- textures
export function gridTexture(bg, line, size = 128, lineW = 3, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = x < lineW || y < lineW || x >= size - lineW || y >= size - lineW;
    const n = 0.94 + 0.06 * (0.5 + 0.5 * Math.sin(x * 0.21 + Math.cos(y * 0.17) * 2));
    const cc = l ? line : bg.map((v) => v * n);
    const i = (y * size + x) * 4;
    img.data[i] = Math.min(255, cc[0] * 255); img.data[i + 1] = Math.min(255, cc[1] * 255); img.data[i + 2] = Math.min(255, cc[2] * 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

export function streamTexture() {
  const w = 256, h = 64;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / w, fy = y / h;
    const wave = Math.sin(fx * Math.PI * 8 + Math.sin(fy * Math.PI * 2) * 2) * 0.5 + 0.5;
    const n = 0.5 + 0.25 * Math.sin(fx * 40 + fy * 9) + 0.25 * Math.sin(fy * 30 - fx * 13);
    const streak = Math.pow(Math.max(0, Math.sin(fy * Math.PI * 6 + n * 3)), 18);
    const bits = ((fx * 32) % 1 < 0.35 && ((fy * 8 + Math.floor(fx * 32) * 0.37) % 1) < 0.12) ? 1 : 0;
    const k = wave * 0.5 + n * 0.4;
    const r = 0 + 0 * k + 0.3 * (streak * 0.8 + bits * 0.5);
    const gg = 0.08 + 0.27 * k + 0.9 * (streak * 0.8 + bits * 0.5);
    const b = 0.22 + 0.38 * k + 1.0 * (streak * 0.8 + bits * 0.5);
    const i = (y * w + x) * 4;
    img.data[i] = Math.min(255, r * 255); img.data[i + 1] = Math.min(255, gg * 255); img.data[i + 2] = Math.min(255, b * 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2.5);
  return t;
}

export function textured(tex, tint, smooth, emissive = false, emit = 1) {
  const m = new THREE.MeshStandardMaterial({ map: tex, color: col(tint), roughness: 1 - smooth * 0.85, metalness: 0 });
  if (emissive) { m.emissiveMap = tex; m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = emit; }
  return m;
}
