<div align="center">

<img src="docs/screenshots/crossing.webp" alt="Cluster Crossing in level 1: a robot in a red hat waits at the bottom of a neon 3D board, with delivery trucks and bug bots on the traffic lanes, shipping containers and pod rafts on a glowing data stream, and four gates A to D labelled umask, chmod, chown and chgrp under the question Which command changes who may read, write or run a file?" width="720">

# Cluster Crossing

**Hop across traffic and a data stream in 3D, then jump into the gate with the right answer.**

[![Play in your browser](https://img.shields.io/badge/play-in_your_browser-3d7317)](https://befields.github.io/arcade-remix/#play=cluster-crossing)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)
[![One HTML file](https://img.shields.io/badge/one-HTML_file-555)](index.html)
[![Works offline](https://img.shields.io/badge/works-offline-2e7d32)](#-run-it-build-it-test-it)
[![CI](https://github.com/befields/cluster-crossing/actions/workflows/ci.yml/badge.svg)](https://github.com/befields/cluster-crossing/actions/workflows/ci.yml)
[![CodeQL](https://github.com/befields/cluster-crossing/actions/workflows/codeql.yml/badge.svg)](https://github.com/befields/cluster-crossing/actions/workflows/codeql.yml)
[![Security](https://github.com/befields/cluster-crossing/actions/workflows/security.yml/badge.svg)](https://github.com/befields/cluster-crossing/actions/workflows/security.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/befields/cluster-crossing/badge)](https://scorecard.dev/viewer/?uri=github.com/befields/cluster-crossing)

### [▶ Play now](https://befields.github.io/arcade-remix/#play=cluster-crossing)

</div>

## What it is

Cluster Crossing — Open Source Tech Arcade. A short 3D arcade game: hop across traffic and a data stream, then jump into the gate with the right answer. It is the beginner tier of the arcade's quiz: a round is 10 questions (about five minutes), or 5 in Quick Five, for one player, with a keyboard or a touch screen. When you're ready for more, [Pod Hopper](https://github.com/befields/pod-hopper) is the next level up.

## What you'll learn

The everyday commands and ideas behind Linux, containers, Kubernetes and Ansible: what each one does and why it matters. A round has three levels, and each level card shows its goals:

- **Level 1 · Linux and RHEL:** install software and run a service on RHEL; find logs, text and permissions from the command line.
- **Level 2 · Containers and Kubernetes:** tell an image from a container, and a pod from a Deployment; say where passwords, settings and data belong in a cluster.
- **Level 3 · Ansible and open source:** explain how Ansible reaches hosts, and what a playbook, inventory and role are; say what makes software open source and why fixes go upstream.

The bank has 45 questions, each with an explanation of why the answer matters. The wrong answers are ones a beginner might really pick, so you can only clear a round by knowing the answer.

- **A wrong gate costs no life.** The game pauses on a card that shows what you picked, the right answer and why, and waits until you move on. The question comes back later in the round for a second try.
- **Harder as you go:** each level opens with a first-look question; after a right answer the next one is harder, and the traffic speeds up.
- **The end screen teaches, win, lose or quit:** what you can now do, every miss with your pick, the answer, why and where to read more, and the next step.

Every fact is checked against official documentation; the sources are in [`docs/facts.md`](docs/facts.md). Products, their upstream projects and real tool output are Pod Hopper's job, so the two games don't repeat each other.

## 🎮 How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Hop | Arrow keys or WASD, one hop per press | Tap above, below or beside the robot |
| Choose in menus | Enter | Tap |
| Pause | P or Esc | |
| Go on from a card | Enter or Space | Tap the card |
| Music on/off | M | Title and pause menus |
| Sound effects on/off | N | Title and pause menus |
| Fullscreen | F | |

Music and sound effects switch on and off separately, and the choice is remembered.

**The goal:** read the question at the top, then guide your robot across the board and hop into the gate (A, B, C or D) with the right answer.

- **Modes:** PLAY is a 10-question round over three levels. QUICK FIVE (for booths and first tries) is 5 questions with slower traffic, more time and 5 lives; it keeps the level cards, the why cards, the second tries and the end screen.
- **Traffic lanes:** dodge the bug bots and delivery trucks.
- **Data stream:** don't fall in. Ride the shipping containers and pods; pods that flash red are about to sink.
- **Server racks** block the middle row. **Gold chips** are bonus points.
- **Lives:** you start with 3 (5 in Quick Five). You lose one when you're hit, fall in, get swept off the edge or run out of time. A wrong gate costs no life: read why, press Enter or tap, and the question comes back for a second try.
- **Clear the round** with 7 of 10 right the first time (4 of 5 in Quick Five). There's an extra life every 5,000 points.
- **Pause** (P or Esc) has How to play, music, sound effects and End round.
- **Reduced motion:** with your system's reduce-motion setting on, the camera doesn't shake or drift and nothing blinks.

All the numbers (lanes, speeds, timers, scoring) are in [`MECHANICS.md`](MECHANICS.md).

### High scores

- At game over, type a name to join the top 10. Scores are kept in this browser on this device.
- On the High Scores screen press **E** to download `cluster-crossing-scores.json` for uploading to a scores website later.
- Event staff: Ctrl+Shift+Backspace then Y clears the table.

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/title.webp" alt="The Cluster Crossing title screen: the game name, a You'll learn line about the everyday commands and ideas behind Linux, containers, Kubernetes and Ansible, and a menu with Play 10 questions, Quick Five, How to play, High scores, Music and Sound FX"><br><sub>The title says what you'll learn</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/level-card.webp" alt="The level 1 card, Linux and RHEL, listing its two goals: install software and run a service on RHEL, and find logs, text and permissions from the command line"><br><sub>Every level card shows its goals</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/why-card.webp" alt="The why card after a wrong gate: Not quite, you picked chown, the answer is B chmod, chmod sets the read, write and execute bits while chown changes the owner, and this question comes back later for a second try"><br><sub>A wrong gate stops on why, and the question comes back</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/end-screen.webp" alt="The end screen after running out of lives: what you can now do, each miss with your pick, the right answer, why and where to read more, and Pod Hopper as the next game"><br><sub>The end screen teaches, win or lose</sub></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/how-to-play.webp" alt="The How to play card: the goal, the round of 10 questions over three levels, moving, the lanes and stream, what a wrong gate does, how you lose a life and the pass mark"><br><sub>How to play, in the game and from pause</sub></td>
    <td></td>
  </tr>
</table>

## One file for both editions

The Red Hat Arcade Remix has a Red Hat edition and a general edition. Cluster Crossing shows no logos, so the same `index.html` serves both, with the same questions, level cards and end screen. Red Hat and product names appear only as quiz subjects.

## 🛠 Run it, build it, test it

**Play anywhere:**

- The whole game is the one file **index.html**. Copy it to a laptop, kiosk or USB stick and double-click it.
- Works offline in Chrome, Edge, Firefox or Safari. Nothing to install, no internet needed.
- Press F for fullscreen. M turns music on/off, N turns sound effects on/off (separately).

**For builders:**

- Source is in `web/` (`web/src` for the game code). `npm ci` installs the pinned esbuild, then `npm run build` rebuilds `index.html` (or run `python3 web/build.py` with esbuild on your `PATH`, or pass its path as the first argument).
- `python3 main.py` opens the game; `--screenshot out.png` and `--self-test out.json` run it in a hidden browser.
- `npm test` plays the game in headless Chrome: it checks that the page loads with no errors and no network requests, that real key presses drive the menu, the level card, hopping, pause and music, that every self-test step passes, and that the 3D board renders. Then `tests/learning.cjs` checks the learning standard: every question has believable answers, a why line and a read-more pointer; nothing on screen marks the right gate, and pickers that ignore the question (always A, longest label, random) can't clear a round; a wrong gate costs no life, its why card holds until you move on and the question comes back; the title and level cards say what you'll learn; the end screen teaches after a loss, a quit and a clear; Quick Five keeps all of it; reduced motion stops the shake. Set `CHROME_PATH` if Chrome isn't at `/usr/bin/google-chrome`.

```bash
npm ci                                 # install esbuild and the browser test tools
npm run build                          # rebuild index.html from web/src
npm test                               # browser tests in headless Chrome
python3 main.py                        # open the game in your browser
python3 main.py --screenshot out.png   # draw ~120 frames in a hidden browser, save a PNG
python3 main.py --self-test out.json   # play scripted input in a hidden browser, save results
```

The self-test checks starting a game, moving, the HUD, a right answer, a wrong answer (no life lost, the why card holds, the question comes back), audio, the high scores and that no errors were thrown.

CI runs everything on every pull request: the build (and a check that the committed `index.html` matches it), the self-test, the browser tests, CodeQL, a dependency review and a gitleaks secret scan. An OWASP ZAP scan of the game runs on pushes to main and weekly.

## How it's made

The game is written in plain JavaScript modules on top of [three.js](https://threejs.org/) (r187, vendored in `web/vendor/three/`), with a bloom post-processing pass for the neon glow. `web/build.py` bundles the code with esbuild and inlines it, three.js and the Red Hat fonts into `web/template.html`, so the result is one self-contained `index.html`. Every 3D model is built in code from simple shapes, and all the music and sound effects are synthesized in the browser: there are no image or audio files.

The first version was made in Unity 6 and is kept in the `unity/` folder for reference. Unity's licence check blocked automated builds, so the game moved to a single HTML file.

| Path | What |
| --- | --- |
| `index.html` | The built game: one self-contained file |
| `web/src/` | Game code: `game.js` (rules and board), `art.js` (3D models), `ui.js`, `questions.js`, `scores.js`, `sound.js` and `synth.js`, `selftest.js`, `main.js` |
| `web/template.html`, `web/build.py` | The page template and the build script that makes `index.html` |
| `package.json`, `tests/browser.cjs`, `tests/learning.cjs` | The pinned build and test tools, the headless browser tests and the learning-standard tests |
| `docs/facts.md` | Every fact the game shows, with the official page it was checked against |
| `.github/workflows/` | CI, CodeQL, security scans and OpenSSF Scorecard |
| `web/fonts/` | Red Hat Display, Text and Mono, unmodified |
| `web/vendor/three/` | three.js r187 and its MIT licence |
| `main.py` | Opens the game, or runs the headless screenshot and self-test |
| `MECHANICS.md`, `mechanics.json` | Every gameplay value and the code constant that holds it |
| `unity/` | The earlier Unity 6 version, kept for reference |
| `CREDITS.md`, `FONT-LICENSE-OFL.txt` | Credits and the licence exceptions |
| `docs/screenshots/` | The screenshots in this README |

## 🤝 Contribute

Pull requests are welcome; small ones with one idea each are easiest to review. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) first for the house rules (one offline file, every fact checked against the official documentation, original work only). Edit `web/src/`, then rebuild `index.html`.

**Help wanted:**

- More questions (each with a why line and a source in `docs/facts.md`)
- New lane hazards
- Music
- Translations

**Found a bug or a wrong answer?** [Open an issue](https://github.com/befields/cluster-crossing/issues) with the browser, the device and what you expected to happen. For a quiz fact, include the documentation page that says otherwise.

## Part of the Red Hat Arcade Remix

Cluster Crossing is one of the games in the [Red Hat Arcade Remix](https://befields.github.io/arcade-remix/), a collection of small open source games about Red Hat and open source technology that you can play in the browser. The arcade's source is at [github.com/befields/arcade-remix](https://github.com/befields/arcade-remix).

## Licence

Apache License 2.0 for the code and original content (see `LICENSE`); the exceptions are listed in `CREDITS.md`. These are not covered by it and keep their own terms:

- the Red Hat fonts (SIL Open Font License 1.1, see `FONT-LICENSE-OFL.txt`);
- three.js in `web/vendor/three/` (MIT License).

To help, see `CONTRIBUTING.md`.
