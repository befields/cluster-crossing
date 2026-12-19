# Developing Cluster Crossing

## Build and test

- Source is in `web/` (`web/src` for the game code). `npm ci` installs the pinned esbuild, then `npm run build` rebuilds `index.html` (or run `python3 web/build.py` with esbuild on your `PATH`, or pass its path as the first argument).
- `python3 main.py` opens the game; `--screenshot out.png` and `--self-test out.json` run it in a hidden browser.
- `npm test` plays the game in headless Chrome: it checks that the page loads with no errors and no network requests, that real key presses drive the menu, the level card, hopping, pause and music, that every self-test step passes, and that the 3D board renders. Then `tests/learning.cjs` checks the learning standard: every question has believable answers, a why line and a read-more pointer; nothing on screen marks the right gate, and pickers that ignore the question (always A, longest label, random) can't clear a round; a wrong gate costs no life, its why card holds until you move on and the question comes back; the title and level cards say what you'll learn; the end screen teaches after a loss, a quit and a clear; Quick Five keeps all of it; reduced motion stops the shake. Last, `tests/demo.cjs` checks the attract demo: `?demo=1` starts it after about 2 s of title with real gameplay, the DEMO label and no sound; a run gets at least one gate right, ends on the title after about 38 s of game time and loops; Enter or a click ends it at once without starting a game; `&label=0` hides the label; with no input it starts after 20 s, but never by itself with reduced motion (`?demo=1` still works then); and localStorage is the same after every run. Set `CHROME_PATH` if Chrome isn't at `/usr/bin/google-chrome`.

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

### Attract demo

| URL | What it does |
| --- | --- |
| `index.html?demo=1` | Starts the demo after 2 s of title and loops it (for a capture or a kiosk); the first real input stops the loop |
| `index.html?demo=1&label=0` | The same without the DEMO label |

`web/src/demo.js` drives it: a small look-ahead planner over the game's own lane model picks each hop (wait, or hop to a cell that stays clear of traffic, on a mover that won't sink, and only into the right gate), and the game runs its real rules. The 20 s idle wait is on the clock and starts once the first frame is drawn (compiling its shaders can take seconds on a slow machine, and the title isn't on screen until then), but the demo's length is game time, so a slow machine (or software WebGL in the tests) still shows the whole run. It silences music and effects with `sound.hush()`, which saves nothing, and stops before the end-of-round screens, so it never writes scores or a name.

## How it's made

The game is written in plain JavaScript modules on top of [three.js](https://threejs.org/) (r187, vendored in `web/vendor/three/`), with a bloom post-processing pass for the neon glow. `web/build.py` bundles the code with esbuild and inlines it, three.js and the Red Hat fonts into `web/template.html`, so the result is one self-contained `index.html`. Every 3D model is built in code from simple shapes, and all the music and sound effects are synthesized in the browser: there are no image or audio files.

The first version was made in Unity 6 and is kept in the `unity/` folder for reference. Unity's licence check blocked automated builds, so the game moved to a single HTML file.

| Path | What |
| --- | --- |
| `index.html` | The built game: one self-contained file |
| `web/src/` | Game code: `game.js` (rules and board), `art.js` (3D models), `ui.js`, `questions.js`, `scores.js`, `sound.js` and `synth.js`, `demo.js` (the attract demo and its player), `selftest.js`, `main.js` |
| `web/template.html`, `web/build.py` | The page template and the build script that makes `index.html` |
| `package.json`, `tests/browser.cjs`, `tests/learning.cjs`, `tests/demo.cjs` | The pinned build and test tools, the headless browser tests, the learning-standard tests and the attract demo tests |
| `docs/facts.md` | Every fact the game shows, with the official page it was checked against |
| `docs/how-to-play.md` | Every rule, the levels and high scores |
| `.github/workflows/` | CI, CodeQL, security scans and OpenSSF Scorecard |
| `web/fonts/` | Red Hat Display, Text and Mono, unmodified |
| `web/vendor/three/` | three.js r187 and its MIT licence |
| `main.py` | Opens the game, or runs the headless screenshot and self-test |
| `MECHANICS.md`, `mechanics.json` | Every gameplay value and the code constant that holds it |
| `unity/` | The earlier Unity 6 version, kept for reference |
| `CREDITS.md`, `FONT-LICENSE-OFL.txt` | Credits and the licence exceptions |
| `docs/screenshots/` | The screenshots in the README |

## Contribute

Pull requests are welcome; small ones with one idea each are easiest to review. Read [`CONTRIBUTING.md`](../CONTRIBUTING.md) first for the house rules (one offline file, every fact checked against the official documentation, original work only). Edit `web/src/`, then rebuild `index.html`.

**Help wanted:** more questions (each with a why line and a source in `docs/facts.md`), new lane hazards, music, translations.

**Found a bug or a wrong answer?** [Open an issue](https://github.com/befields/cluster-crossing/issues) with the browser, the device and what you expected to happen. For a quiz fact, include the documentation page that says otherwise.
