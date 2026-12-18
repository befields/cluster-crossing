<div align="center">

<a href="https://befields.github.io/arcade-remix/#play=cluster-crossing"><img src="docs/screenshots/title.webp" alt="The Cluster Crossing title screen over the neon 3D board: the game name, a You'll learn line about the everyday commands and ideas behind Linux, containers, Kubernetes and Ansible, and a menu with Play 10 questions, Quick Five, How to play, High scores, Music and Sound FX" width="800"></a>

# Cluster Crossing

**Hop across traffic and a data stream in 3D, then jump into the gate with the right answer.**

[![Play in your browser](https://img.shields.io/badge/play-in_your_browser-3d7317)](https://befields.github.io/arcade-remix/#play=cluster-crossing)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](LICENSE)
[![One HTML file](https://img.shields.io/badge/one-HTML_file-555)](index.html)
[![Works offline](https://img.shields.io/badge/works-offline-2e7d32)](#run-build-test)

### [▶ Play now](https://befields.github.io/arcade-remix/#play=cluster-crossing)

</div>

## What it is

A neon 3D crossing game with a quiz at the finish line. Dodge bug bots and delivery trucks, ride shipping containers over a glowing data stream, then hop into gate A, B, C or D, whichever holds the right answer. It's the arcade's beginner quiz; when you want more, [Pod Hopper](https://github.com/befields/pod-hopper) is the next level up.

## What you'll learn

- **Linux and RHEL:** install software, run a service, and find logs, text and permissions from the command line.
- **Containers and Kubernetes:** an image versus a container, a pod versus a Deployment, and where passwords, settings and data belong in a cluster.
- **Ansible and open source:** how Ansible reaches hosts, what a playbook, inventory and role are, and why fixes go upstream.
- **Why, not just what:** a wrong gate stops on a card that explains the answer, and the question comes back for a second try.

45 questions, every fact checked against official documentation ([`docs/facts.md`](docs/facts.md)).

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Hop | Arrow keys or WASD, one hop per press | Tap above, below or beside the robot |
| Choose in menus | Enter | Tap |
| Go on from a card | Enter or Space | Tap the card |
| Pause | P or Esc | |
| Music / sound effects on or off | M / N | Title and pause menus |
| Fullscreen | F | |

**Goal:** read the question, cross the board and hop into the right gate. A wrong gate costs no life; getting hit, falling in or running out of time does. **Modes:** PLAY is 10 questions over three levels; QUICK FIVE is 5 questions with slower traffic, for booths and first tries. Every rule, the pass mark and high scores: [`docs/how-to-play.md`](docs/how-to-play.md).

**Demo:** leave the title alone for 20 seconds and the game plays itself for about 38 seconds: it reads the question, hops clear of the traffic, rides the movers and goes into the right gate, then the title comes back. Any key, click, tap or gamepad button ends it (that press does nothing else). It saves nothing, makes no sound, and never starts by itself with your system's reduced-motion setting on. `index.html?demo=1` starts it after 2 seconds and loops it; `&label=0` hides the DEMO label.

## Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/gameplay.webp" alt="Level 1: a robot in a red hat waits at the bottom of a neon 3D board, with delivery trucks and bug bots on the traffic lanes, shipping containers and pod rafts on a glowing data stream, and four gates A to D labelled umask, chmod, chown and chgrp under the question Which command changes who may read, write or run a file?"><br><sub>Cross the board, pick a gate</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/learning.webp" alt="The why card after a wrong gate: Not quite, you picked chown, the answer is B chmod, chmod sets the read, write and execute bits while chown changes the owner, and this question comes back later for a second try"><br><sub>A wrong gate stops on why</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/results.webp" alt="The end screen after running out of lives: what you can now do, each miss with your pick, the right answer, why and where to read more, and Pod Hopper as the next game"><br><sub>The end screen teaches, win or lose</sub></td>
  </tr>
</table>

## Editions

One edition. The game shows no logos, so the same `index.html` serves both the Red Hat and the general arcade; Red Hat and product names appear only as quiz subjects.

## Run, build, test

`index.html` is the whole game: copy it to a laptop, kiosk or USB stick and double-click it. Chrome, Edge, Firefox or Safari; nothing to install, no internet needed.

```bash
npm ci                                 # install esbuild and the browser test tools
npm run build                          # rebuild index.html from web/src
npm test                               # browser and learning tests in headless Chrome
python3 main.py                        # open the game in your browser
python3 main.py --screenshot out.png   # draw ~120 frames in a hidden browser, save a PNG
python3 main.py --self-test out.json   # play scripted input in a hidden browser, save results
```

CI runs the build check, every test and the security scans on every pull request. How the game is made, the project layout and what each test checks: [`docs/development.md`](docs/development.md). To help, read [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Part of the Arcade Remix

Cluster Crossing is one of the free browser games in the [Red Hat Arcade Remix](https://befields.github.io/arcade-remix/).

## Credits and license

Created by Benny Fields, with the help of AI tools.

Apache License 2.0 for the code and original content (see [`LICENSE`](LICENSE)). These are not covered by it and keep their own terms, as listed in [`CREDITS.md`](CREDITS.md):

- the Red Hat fonts (Red Hat Display, Text and Mono, used unmodified), under the SIL Open Font License 1.1 (see [`FONT-LICENSE-OFL.txt`](FONT-LICENSE-OFL.txt));
- three.js r187 in `web/vendor/three/`, under the MIT License.

Every 3D model is built in code from simple shapes, and all music and sound effects are synthesized in the browser.
