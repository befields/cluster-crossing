// On-screen information drawn as an HTML layer over the 3D view.
import * as Scores from './scores.js';
import { LETTERS, GATE_COL, TITLE_ITEMS, PAUSE_ITEMS, LEVELS, esc, css } from './game.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.root = $('ui');
    this.screenDirty = true;
    this.questionDirty = true;
    this.drawn = {};
    this.gateEls = [0, 1, 2, 3].map((g) => {
      const d = document.createElement('div');
      d.className = 'gate';
      d.innerHTML = `<b style="background:${css(GATE_COL[g])}">${LETTERS[g]}</b><span></span>`;
      $('gates').appendChild(d);
      return d;
    });
    this.popEls = [];
    this.root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (t && this.onAct) this.onAct(t.dataset.act, Number(t.dataset.i));
    });
    this.root.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-i]');
      if (t && this.game && this.game.menuSel !== Number(t.dataset.i)) { this.game.menuSel = Number(t.dataset.i); this.screenDirty = true; }
    });
  }

  draw(g) {
    this.game = g;
    const s = g.state;
    const inRun = s === 'playing' || s === 'dying' || s === 'feedback' || s === 'paused' || s === 'levelcard';
    $('hud').style.display = inRun ? '' : 'none';
    this.drawn = { score: false, lives: false, level: false, timer: false, question: false, gates: false };
    if (inRun) this.drawHud(g);
    // Cards show their "press Enter" line only once they can be dismissed, so redraw when that changes.
    const phase = s + (g.stateT > 0.6 ? 1 : 0) + (g.stateT > 0.8 ? 1 : 0) + (g.stateT > 1 ? 1 : 0) + (g.stateT > 1.5 ? 1 : 0);
    if (phase !== this.phase) { this.phase = phase; this.screenDirty = true; }
    if (this.screenDirty || s === 'dying') { this.drawScreen(g); this.screenDirty = false; }
    $('audio').textContent = `M  MUSIC ${g.sound.musicOn ? 'ON' : 'OFF'}    N  SOUND ${g.sound.sfxOn ? 'ON' : 'OFF'}`;
    $('audio').style.display = inRun ? '' : 'none';
  }

  drawHud(g) {
    $('score').textContent = g.score.toLocaleString('en-US');
    const top = Scores.list()[0];
    $('hi').textContent = 'HI  ' + Math.max(g.score, top ? top.score : 0).toLocaleString('en-US');
    $('lives').innerHTML = '<i class="hat"></i>'.repeat(Math.max(0, g.lives));
    $('level').textContent = g.level;
    $('streak').textContent = g.streak >= 2 ? 'STREAK x' + g.streak : '';
    this.drawn.score = this.drawn.lives = this.drawn.level = true;
    if (g.current) {
      if (this.questionDirty) {
        $('qtopic').textContent = g.current.q.topic.toUpperCase();
        $('qnum').textContent = g.current.second ? 'SECOND TRY' : `QUESTION ${g.slotPos} OF ${g.mode.slots.length}`;
        $('qnum').classList.toggle('again', !!g.current.second);
        $('qtext').textContent = g.current.q.text;
        this.gateEls.forEach((el, i) => { el.querySelector('span').textContent = g.current.answers[i]; });
        $('qanswers').replaceChildren(...g.current.answers.map((a, i) => {
          const s = document.createElement('span'), b = document.createElement('b');
          b.textContent = LETTERS[i]; b.style.background = css(GATE_COL[i]);
          s.append(b, a);
          return s;
        }));
        this.questionDirty = false;
      }
      this.drawn.question = $('qtext').textContent.length > 0;
      const reveal = s(g) === 'feedback';
      this.gateEls.forEach((el, i) => {
        const [x, y, z] = g.gateScreenPos(i);
        el.style.left = (x * 100) + '%';
        el.style.top = (y * 100) + '%';
        el.style.display = z < 1 ? '' : 'none';
        el.classList.toggle('right', reveal && i === g.current.correct);
        el.classList.toggle('wrong', reveal && i === g.lastGate && !g.lastCorrect);
      });
      this.drawn.gates = this.gateEls.every((el) => el.querySelector('span').textContent.length > 0);
    }
    const frac = g.timerMax > 0 ? Math.max(0, Math.min(1, g.timer / g.timerMax)) : 0;
    const bar = $('tbar');
    bar.style.width = (frac * 100) + '%';
    const low = frac <= 0.33;
    bar.className = low ? (Math.floor(g.time * 4) % 2 ? 'low a' : 'low b') : '';
    $('tnum').textContent = Math.ceil(g.timer);
    $('tnum').style.color = low ? '#ff5050' : '#33d9ff';
    this.drawn.timer = true;
    // popups
    while (this.popEls.length < g.popups.length) { const d = document.createElement('div'); d.className = 'pop'; $('pops').appendChild(d); this.popEls.push(d); }
    this.popEls.forEach((el, i) => {
      const p = g.popups[i];
      if (!p) { el.style.display = 'none'; return; }
      const w = p.world.clone(); w.y += 0.5 + p.t * 1.2; w.project(g.camera);
      el.style.display = '';
      el.style.left = ((w.x * 0.5 + 0.5) * 100) + '%';
      el.style.top = ((-w.y * 0.5 + 0.5) * 100) + '%';
      el.style.opacity = 1 - p.t / 1.2;
      el.style.color = p.col;
      el.textContent = p.text;
    });
    $('banner').style.display = 'none';
  }

  menu(items, sel, labels, act) {
    return `<div class="panel menu">${items.map((it, i) => `<div class="item${i === sel ? ' sel' : ''}" data-act="${act}" data-i="${i}">${i === sel ? '› ' : ''}${labels(it, i)}</div>`).join('')}</div>`;
  }

  drawScreen(g) {
    const s = g.state, el = $('screen');
    const onoff = (b) => (b ? 'ON' : 'OFF');
    let h = '';
    if (s === 'title') {
      const top = Scores.list()[0];
      h = `<div class="dim"></div><div class="title">CLUSTER CROSSING</div>
        <div class="tag"><span class="red">OPEN SOURCE TECH ARCADE</span> · hop · ride · answer</div>
        <div class="learn"><b>You'll learn</b> the everyday commands and ideas behind Linux, containers, Kubernetes and Ansible: what each one does and why it matters.<br>Miss one and you'll see why, then it comes back for a second try.</div>
        ${this.menu(TITLE_ITEMS, g.menuSel, (it, i) => i === 4 ? 'MUSIC:  ' + onoff(g.sound.musicOn) : i === 5 ? 'SOUND FX:  ' + onoff(g.sound.sfxOn) : it, 'title')}
        <div class="hint">ARROWS / WASD to choose · ENTER to select · M music · N sound · F fullscreen</div>
        ${top ? `<div class="top">TODAY'S TOP:  ${esc(top.name)}  ${top.score.toLocaleString('en-US')}</div>` : ''}`;
    } else if (s === 'howto') {
      h = `<div class="dim more"></div><div class="panel howto"><h1>HOW TO PLAY</h1>
        <p><b>Goal:</b> read the question at the top, then guide your robot across the board and hop into the gate (A, B, C or D) with the right answer. A round is 10 questions (Quick Five: 5) over three levels: Linux and RHEL, containers and Kubernetes, Ansible and open source.</p>
        <p><b>Move:</b> Arrow keys or WASD, one hop per press. On a touch screen, tap above, below or beside the robot. Tap a card or press Enter to go on.</p>
        <p><b>Traffic lanes:</b> dodge the bug bots and delivery trucks. <b>Data stream:</b> don't fall in! Ride the shipping containers and pods; pods that flash red are about to sink. <b>Server racks</b> block the middle row. <b>Gold chips</b> are bonus points.</p>
        <p><b>Wrong gate?</b> No life lost: you see the right answer and why, and the question comes back later for a second try. <b>You lose a life</b> when you're hit, fall in, get swept away or run out of time.</p>
        <p><b>Clear the round</b> with 7 of 10 right first time (4 of 5 in Quick Five). The end screen lists every miss with the answer and why.</p>
        <p><b>M</b> music on/off · <b>N</b> sound effects on/off · <b>P / Esc</b> pause</p>
        <div class="blink" data-act="back">PRESS ENTER OR TAP TO GO BACK</div></div>`;
    } else if (s === 'paused') {
      h = `<div class="dim more"></div><div class="title mid">PAUSED</div>
        ${this.menu(PAUSE_ITEMS, g.menuSel, (it, i) => i === 2 ? 'MUSIC:  ' + onoff(g.sound.musicOn) : i === 3 ? 'SOUND FX:  ' + onoff(g.sound.sfxOn) : it, 'pause')}`;
    } else if (s === 'levelcard') {
      const L = LEVELS[g.level];
      h = `<div class="dim"></div><div class="panel card" data-act="continue">
        <div class="lab">LEVEL ${g.level} OF 3 · ${esc(g.mode.name)}</div>
        <div class="big">${esc(L.name)}</div>
        <div class="goals"><b>In this level you'll learn to:</b><ul>${L.goals.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        ${g.level > 1 ? '<div class="small">Traffic speeds up!</div>' : ''}
        ${g.stateT > 0.8 ? '<div class="blink">PRESS ENTER OR TAP TO START</div>' : ''}</div>`;
    } else if (s === 'dying') {
      const left = g.lives - 1;
      h = `<div class="center"><div class="big red">${esc(g.deathReason)}</div><div class="sub">${left > 0 ? left + (left === 1 ? ' LIFE LEFT' : ' LIVES LEFT') : 'LAST LIFE LOST'}</div></div>`;
    } else if (s === 'feedback') {
      const c = g.current, ok = g.lastCorrect;
      const head = ok ? (c.second ? 'GOT IT ON THE SECOND TRY!  +' : 'CORRECT!  +') + g.lastAward : 'NOT QUITE';
      const after = ok ? '' : (c.second ? 'This one goes on your review list at the end.' : 'This question comes back later for a second try.');
      const canGo = g.stateT > (ok ? 0.6 : 1.5);
      h = `<div class="panel feedback" data-act="continue">
        <div class="big ${ok ? 'green' : 'red'}">${head}</div>
        ${ok ? '' : `<div class="pick">You picked <b>${esc(c.answers[g.lastGate])}</b></div>`}
        <div class="ans">Answer: <b>${LETTERS[c.correct]}  ·  ${esc(c.answers[c.correct])}</b></div>
        <div class="why">${esc(c.q.why)}</div>
        ${after ? `<div class="small">${after}</div>` : ''}
        ${canGo ? '<div class="blink">PRESS ENTER OR TAP TO CONTINUE</div>' : ''}</div>`;
    } else if (s === 'review') {
      const r = g.roundSummary();
      const head = g.endKind === 'clear' ? (r.cleared ? 'ROUND CLEAR!' : 'ROUND COMPLETE') : g.endKind === 'lost' ? 'OUT OF LIVES' : 'ROUND ENDED';
      const verdict = g.endKind === 'clear'
        ? (r.cleared ? `${r.firstRight} of ${r.size} right first time. You passed the ${r.passMark}-of-${r.size} mark.` : `${r.firstRight} of ${r.size} right first time. ${r.passMark} clears the round: read the review and try again.`)
        : `${r.firstRight} right first time, ${r.newAsked} of ${r.size} questions reached.`;
      const can = r.levels.map((l) => `<li>${esc(LEVELS[l].canNow.charAt(0).toUpperCase() + LEVELS[l].canNow.slice(1))}</li>`).join('');
      const miss = r.misses.length
        ? r.misses.map((m) => `<div class="miss"><div class="mq">${esc(m.q.text)}</div>
            <div>You picked <span class="red">${esc(m.pick)}</span> · Answer <b class="green">${esc(m.q.answers[0])}</b>${m.again === 'right' ? ' · <span class="green">right on the second try</span>' : ''}</div>
            <div class="mw">${esc(m.q.why)}</div><div class="mm">Read more: ${esc(m.q.more)}</div></div>`).join('')
        : '<div class="miss">No misses this round. Every answer was right the first time.</div>';
      h = `<div class="dim more"></div><div class="panel review">
        <div class="big ${r.cleared ? 'green' : g.endKind === 'clear' ? '' : 'red'}">${head}</div>
        <div class="stats">${verdict}  Score ${g.score.toLocaleString('en-US')}</div>
        <div class="rlist">
          <div class="lab">AFTER THIS ROUND YOU CAN</div><ul class="can">${can}</ul>
          <div class="lab">YOUR MISSES (${r.misses.length})</div>${miss}
          <div class="lab">NEXT STEP</div>
          <div class="next"><b>Play Pod Hopper next:</b> the same quiz, a level up: Red Hat products, the upstream projects behind them and what their tools print.<br>
          Read more: <span class="mono">man &lt;command&gt;</span> · kubernetes.io/docs · docs.ansible.com · docs.redhat.com</div>
        </div>
        ${g.stateT > 1 ? `<div class="btn" data-act="continue">${g.endKind === 'quit' ? 'BACK TO TITLE' : 'CONTINUE'}</div>` : ''}
        <div class="small">↑ ↓ scroll · ENTER ${g.endKind === 'quit' ? 'title' : 'save your score'}</div></div>`;
    } else if (s === 'name') {
      const qual = Scores.qualifies(g.score);
      h = `<div class="dim more"></div><div class="title red">${g.endKind === 'lost' ? 'GAME OVER' : 'ROUND OVER'}</div><div class="panel over">
        <div class="lab">YOUR SCORE</div><div class="final">${g.score.toLocaleString('en-US')}</div>
        <div class="stats">Level ${g.level} · ${g.correctTotal} of ${g.asked} answered right · best streak ${g.bestStreak}</div>
        <div class="gold">${qual ? 'NEW HIGH SCORE! ENTER YOUR NAME' : 'ENTER YOUR NAME'}</div>
        <div class="namebox" data-act="name">${esc(g.nameEntry)}<span class="caret">_</span></div>
        <div class="small"><span class="key-only">Type with the keyboard (up to 12 letters) · BACKSPACE to fix · ENTER to save</span><span class="tap-only">Tap the red box to type your name (up to 12 letters)</span></div>
        <div class="btn" data-act="save">SAVE SCORE</div></div>`;
    } else if (s === 'scores') {
      const list = Scores.list();
      let rows = '';
      for (let i = 0; i < Scores.MAX; i++) {
        const e = list[i];
        rows += `<tr class="${i === g.lastRank ? 'mine' : i === 0 ? 'first' : ''}"><td>${i + 1}</td>` +
          (e ? `<td class="nm">${esc(e.name)}</td><td>${e.level}</td><td>${e.correct}/${e.asked}</td><td class="sc">${e.score.toLocaleString('en-US')}</td>` : '<td class="nm">—</td><td></td><td></td><td></td>') + '</tr>';
      }
      h = `<div class="dim more"></div><div class="title mid2">ALL-TIME HIGH SCORES</div><div class="panel scores">
        <table><tr class="head"><th>RANK</th><th class="nm">NAME</th><th>LEVEL</th><th>RIGHT</th><th class="sc">SCORE</th></tr>${rows}</table></div>
        ${g.fromGame && g.lastRank < 0 ? '<div class="sub red low1">Not in the top 10 this time. Try again!</div>' : ''}
        <div class="gold low2">${g.confirmClear ? 'Clear ALL scores? Press Y to confirm, any other key to cancel' : 'ENTER play again · ESC title · E export scores for upload'}</div>
        ${g.exportMsg ? `<div class="small low3">${esc(g.exportMsg)}</div>` : ''}`;
    }
    const keep = el.querySelector('.rlist');
    const top = keep ? keep.scrollTop : 0;
    el.innerHTML = h;
    const list = el.querySelector('.rlist');
    if (list && s === 'review') list.scrollTop = top;
  }

  scrollReview(dir) {
    const list = $('screen').querySelector('.rlist');
    if (list) list.scrollTop += dir * 70;
  }
}

const s = (g) => g.state;
