# Contributing to Cluster Crossing

Thanks for helping. Small pull requests are easiest to review: one idea per pull request.

## Good ways to help

- More questions
- New lane hazards
- Music
- Translations

## Build and test

Edit `web/src/`, then run `npm ci` and `npm run build` to rebuild `index.html`, and commit it with your change. `npm test` runs the browser tests; CI runs them and the security scans on every pull request. See [`docs/development.md`](docs/development.md) for how the game is made and what the tests check.

## House rules

- One offline file. No network calls, no tracking, no external scripts.
- Every fact is checked against the official documentation. Add the page you checked to the pull request.
- Original art, music, levels and ideas only. No characters, art or levels from other games, and nothing generated from someone else's work.
- Keyboard, touch, light and dark modes, and Pause motion must keep working.
- Official logos and fonts are used unaltered.

## Licence

By sending a pull request you agree that your contribution is licensed under the Apache License 2.0, the same as the rest of this repository (see `LICENSE`).
