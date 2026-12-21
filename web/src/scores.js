// All-time high score table kept in this browser, exportable as a JSON file for a future website upload.
export const MAX = 10;
let key = 'cc.highscores';
let data = null;

export function useKey(k) { key = k; data = null; }

function seed() {
  const names = ['TUX', 'SHADOW', 'PODMAN', 'YAML', 'KUBE', 'SUDO', 'GREP', 'CHMOD', 'DNF', 'SSH'];
  return names.map((name, i) => ({ name, score: 5000 - i * 450, level: Math.max(1, 4 - Math.floor(i / 3)), correct: Math.max(1, 8 - i), asked: 9 - Math.floor(i / 2), date: '2026-01-01T00:00:00Z' }));
}

const int = (v) => Number.isFinite(v) && v >= 0 && v <= 1e9 && Math.floor(v) === v;
const ok = (e) => !!e && typeof e === 'object' && int(e.score) && int(e.level) && int(e.correct) && int(e.asked);
const clean = (e) => ({ name: String(e.name ?? 'PLAYER').replace(/[^A-Za-z0-9 ._-]/g, '').slice(0, 12) || 'PLAYER', score: e.score, level: e.level, correct: e.correct, asked: e.asked, date: typeof e.date === 'string' ? e.date.slice(0, 24) : '' });

function load() {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(key) || 'null'); } catch { data = null; }
  if (!data || !Array.isArray(data.scores)) data = { game: 'cluster-crossing', version: 1, scores: key === 'cc.highscores' ? seed() : [] };
  // keep only well-formed entries (the table is drawn as HTML, so every field must be the type it claims to be)
  data.scores = data.scores.filter(ok).map(clean);
  return data;
}
function save() { try { localStorage.setItem(key, JSON.stringify(load())); } catch { /* private mode */ } }

export const list = () => load().scores;

export function qualifies(score) {
  const s = list();
  return score > 0 && (s.length < MAX || score > s[s.length - 1].score);
}

// returns 0-based rank or -1
export function add(entry) {
  const s = list();
  entry.date = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  s.push(entry);
  s.sort((a, b) => b.score - a.score);
  const rank = s.indexOf(entry);
  s.length = Math.min(s.length, MAX);
  save();
  return rank < MAX ? rank : -1;
}

export function clear() { load().scores = []; save(); }

export function exportJson() {
  return JSON.stringify({ game: 'cluster-crossing', version: 1, exportedAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), scores: list() }, null, 2);
}

export function download() {
  const blob = new Blob([exportJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'cluster-crossing-scores.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return a.download;
}
