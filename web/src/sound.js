// Music and sound effects with independent on/off switches (remembered in this browser).
import { SR, SFX, renderSong, GAME_SONG, MENU_SONG } from './synth.js';

const store = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* private mode */ } };

export class Sound {
  constructor() {
    this.musicOn = store('cc.musicOn', true);
    this.sfxOn = store('cc.sfxOn', true);
    this.sfxPlayed = 0;
    this.buffers = {};
    this.songs = {};
    this.want = 'menu';
    this.playing = null;
    this.src = null;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR });
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicOn ? 0.5 : 0;
      this.sfxGain.gain.value = 0.85;
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      for (const [name, make] of Object.entries(SFX)) this.buffers[name] = this.mono(make());
    } catch (e) { this.ctx = null; }
    // render the longer loops a moment after start so the first frame isn't delayed
    setTimeout(() => {
      try {
        this.songs.menu = this.stereo(renderSong(MENU_SONG));
        this.songs.game = this.stereo(renderSong(GAME_SONG));
      } catch (e) { /* no audio */ }
      this.ready = true;
      this.update();
    }, 50);
    const unlock = () => { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); };
    addEventListener('keydown', unlock);
    addEventListener('pointerdown', unlock);
  }

  mono(d) { const b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; }
  stereo([l, r]) {
    if (!this.ctx) return { length: l.length };
    const b = this.ctx.createBuffer(2, l.length, SR); b.copyToChannel(l, 0); b.copyToChannel(r, 1); return b;
  }

  get musicReady() { return !!(this.songs.menu && this.songs.game); }

  track(name) { this.want = name; this.update(); }

  update() {
    if (!this.ctx || !this.musicReady || this.playing === this.want) return;
    if (this.src) { try { this.src.stop(); } catch { /* already stopped */ } }
    const s = this.ctx.createBufferSource();
    s.buffer = this.songs[this.want];
    s.loop = true;
    s.connect(this.musicGain);
    s.start();
    this.src = s;
    this.playing = this.want;
  }

  play(name, vol = 1) {
    this.sfxPlayed++;
    if (this.hushed || !this.sfxOn || !this.ctx || !this.buffers[name]) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.buffers[name];
    const g = this.ctx.createGain();
    g.gain.value = vol;
    s.connect(g); g.connect(this.sfxGain);
    s.start();
  }

  setMusic(on) {
    this.musicOn = on; save('cc.musicOn', on);
    if (this.ctx) this.musicGain.gain.setTargetAtTime(on && !this.hushed ? 0.5 : 0, this.ctx.currentTime, 0.15);
  }
  // the attract demo plays silently; hush saves nothing
  hush(on) {
    this.hushed = on;
    if (this.ctx) this.musicGain.gain.setTargetAtTime(this.musicOn && !on ? 0.5 : 0, this.ctx.currentTime, 0.05);
  }
  setSfx(on) { this.sfxOn = on; save('cc.sfxOn', on); }
  toggleMusic() { this.setMusic(!this.musicOn); }
  toggleSfx() { this.setSfx(!this.sfxOn); if (this.sfxOn) this.play('select'); }
}
