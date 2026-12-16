# Cluster Crossing — Open Source Tech Arcade

A short 3D arcade game: hop across traffic and a data stream, then jump into the gate with the right answer
to a Red Hat / Linux / containers / OpenShift / Ansible question.

## Play anywhere
- The whole game is the one file **index.html**. Copy it to a laptop, kiosk or USB stick and double-click it.
- Works offline in Chrome, Edge, Firefox or Safari. Nothing to install, no internet needed.
- Press F for fullscreen. M turns music on/off, N turns sound effects on/off (separately).

## Controls
Arrow keys or WASD to hop, Enter to choose, P or Esc to pause. On touch screens, tap above, below or beside the robot.

## High scores
- At game over, type a name to join the top 10. Scores are kept in this browser on this device.
- On the High Scores screen press **E** to download `cluster-crossing-scores.json` for uploading to a scores website later.
- Event staff: Ctrl+Shift+Backspace then Y clears the table.

## For builders
- Source is in web/ (web/src for the game code). Rebuild index.html with `python3 web/build.py` (needs esbuild).
- `python3 main.py` opens the game; `--screenshot out.png` and `--self-test out.json` run it in a hidden browser.

## Licence

Apache License 2.0 for the code and original content (see `LICENSE`); the exceptions are listed in `CREDITS.md`. To help, see `CONTRIBUTING.md`.
