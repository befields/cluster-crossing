<div align="center">

<img src="docs/screenshots/crossing.webp" alt="Cluster Crossing at the start of level 1: a robot in a red hat waits at the bottom of a neon 3D board, with delivery trucks and bug bots on the traffic lanes, shipping containers and pod rafts on a glowing data stream, and four gates A to D labelled Project, Volume, Playbook and Repo under the question A team's isolated space in OpenShift is a..." width="720">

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

Cluster Crossing — Open Source Tech Arcade. A short 3D arcade game: hop across traffic and a data stream, then jump into the gate with the right answer to a Red Hat / Linux / containers / OpenShift / Ansible question. A game takes about 3 minutes, for one player, with a keyboard or a touch screen.

## What you'll learn

Quick facts about Linux, containers, OpenShift and Ansible. The deck has 52 multiple-choice questions:

- **RHEL and Linux:** installing packages, managing services, SELinux and everyday commands.
- **Containers:** images, registries and the tools that run them.
- **OpenShift and Kubernetes:** projects, pods, routes and the `oc` command line.
- **Ansible:** playbooks, roles, inventories and collections.
- **Open source:** how the projects and the community work.

A wrong gate shows the right answer and a one-line explanation, so every miss teaches something.

## 🎮 How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Hop | Arrow keys or WASD, one hop per press | Tap above, below or beside the robot |
| Choose in menus | Enter | Tap |
| Pause | P or Esc | |
| Music on/off | M | Title and pause menus |
| Sound effects on/off | N | Title and pause menus |
| Fullscreen | F | |

Music and sound effects switch on and off separately, and the choice is remembered.

**The goal:** read the question at the top, then guide your robot across the board and hop into the gate (A, B, C or D) with the right answer.

- **Traffic lanes:** dodge the bug bots and delivery trucks.
- **Data stream:** don't fall in. Ride the shipping containers and pods; pods that flash red are about to sink.
- **Server racks** block the middle row. **Gold chips** are bonus points.
- You start with 3 lives. You lose one when you're hit, fall in, get swept off the edge, run out of time, or pick the wrong gate.
- Every 3 right answers takes you to the next level, and everything moves faster. There's an extra life every 5,000 points.

All the numbers (lanes, speeds, timers, scoring) are in [`MECHANICS.md`](MECHANICS.md).

### High scores

- At game over, type a name to join the top 10. Scores are kept in this browser on this device.
- On the High Scores screen press **E** to download `cluster-crossing-scores.json` for uploading to a scores website later.
- Event staff: Ctrl+Shift+Backspace then Y clears the table.

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/title.webp" alt="The Cluster Crossing title screen: the game name over the 3D board, and a menu with Play, How to play, High scores, Music and Sound FX"><br><sub>The title menu</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/how-to-play.webp" alt="The How to play card: the goal, moving, the traffic lanes and data stream, server racks and gold chips, scoring, and how you lose a life"><br><sub>How to play, in the game</sub></td>
  </tr>
</table>

## One file for both editions

The Red Hat Arcade Remix has a Red Hat edition and a general edition. Cluster Crossing shows no logos, so the same `index.html` serves both. Red Hat and product names appear only as quiz subjects.

## 🛠 Run it, build it, test it

**Play anywhere:**

- The whole game is the one file **index.html**. Copy it to a laptop, kiosk or USB stick and double-click it.
- Works offline in Chrome, Edge, Firefox or Safari. Nothing to install, no internet needed.
- Press F for fullscreen. M turns music on/off, N turns sound effects on/off (separately).

**For builders:**

- Source is in `web/` (`web/src` for the game code). `npm ci` installs the pinned esbuild, then `npm run build` rebuilds `index.html` (or run `python3 web/build.py` with esbuild on your `PATH`, or pass its path as the first argument).
- `python3 main.py` opens the game; `--screenshot out.png` and `--self-test out.json` run it in a hidden browser.
- `npm test` plays the game in headless Chrome: it checks that the page loads with no errors and no network requests, that real key presses drive the menu, hop the robot, pause and switch the music, that every self-test step passes, and that the 3D board renders. Set `CHROME_PATH` if Chrome isn't at `/usr/bin/google-chrome`.

```bash
npm ci                                 # install esbuild and the browser test tools
npm run build                          # rebuild index.html from web/src
npm test                               # browser tests in headless Chrome
python3 main.py                        # open the game in your browser
python3 main.py --screenshot out.png   # draw ~120 frames in a hidden browser, save a PNG
python3 main.py --self-test out.json   # play scripted input in a hidden browser, save results
```

The self-test checks starting a game, moving, the HUD, a right and a wrong answer, audio, the high scores and that no errors were thrown.

CI runs everything on every pull request: the build (and a check that the committed `index.html` matches it), the self-test, the browser tests, CodeQL, a dependency review and a gitleaks secret scan. An OWASP ZAP scan of the game runs on pushes to main and weekly.

## How it's made

The game is written in plain JavaScript modules on top of [three.js](https://threejs.org/) (r187, vendored in `web/vendor/three/`), with a bloom post-processing pass for the neon glow. `web/build.py` bundles the code with esbuild and inlines it, three.js and the Red Hat fonts into `web/template.html`, so the result is one self-contained `index.html`. Every 3D model is built in code from simple shapes, and all the music and sound effects are synthesized in the browser: there are no image or audio files.

The first version was made in Unity 6 and is kept in the `unity/` folder for reference. Unity's licence check blocked automated builds, so the game moved to a single HTML file.

| Path | What |
| --- | --- |
| `index.html` | The built game: one self-contained file |
| `web/src/` | Game code: `game.js` (rules and board), `art.js` (3D models), `ui.js`, `questions.js`, `scores.js`, `sound.js` and `synth.js`, `selftest.js`, `main.js` |
| `web/template.html`, `web/build.py` | The page template and the build script that makes `index.html` |
| `package.json`, `tests/browser.cjs` | The pinned build and test tools, and the headless browser tests |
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

- More questions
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
