# Cluster Crossing — mechanics sheet

An original 3D crossing arcade game for learning open source / Red Hat technology.
Every value below is a design choice ("estimated" = chosen by the builder,
tuned by play-testing); the source column names the code constant that implements it.

## Board
| Value | Setting | Source |
|---|---|---|
| Columns | 15 (x = -7 … 7), 1 m cells | game.js T.MinX/T.MaxX — estimated |
| Rows | 13: start (0), 5 traffic lanes (1-5), safe middle row with server racks (6), 5 data-stream lanes (7-11), goal row with 4 gates (12) | game.js laneDefs/T.GoalRow — estimated |
| Gates | A, B, C, D at x = -6, -2, 2, 6; entering a gate accepts ±0.85 m off-centre | game.js GATE_X — estimated |
| Racks on middle row | 3 + level (max 6), never next to each other, never at x = 0 | game.js buildLanes — estimated |
| Gold chips | 3 per question on lanes 1-6 | game.js spawnOrbs — estimated |

## Player movement
| Value | Setting | Source |
|---|---|---|
| Movement | grid hop, 1 cell per key press, one press can be queued during a hop | game.js tryHop — estimated |
| Hop time | 0.14 s | game.js T.HopTime — estimated |
| Hop height | 0.45 m | game.js T.HopHeight — estimated |
| On the stream | rides the platform at its speed; x is not snapped to the grid | game.js updatePlaying — estimated |
| Swept away | carried beyond |x| > 7.4 m | game.js updatePlaying — estimated |
| Blocked moves | board edge, racks, firewall blocks between gates → bump, no penalty | game.js bump — estimated |
| Controls | Arrows / WASD hop · tap/click above, below or beside the robot (touch screens) · P/Esc pause · M music · N sound effects · F fullscreen | game.js onKey/onPointer — estimated |

## Traffic and stream (base speed in cells/s, × difficulty multiplier)
| Row | Thing | Dir | Speed | Count | Length |
|---|---|---|---|---|---|
| 1 | delivery truck | → | 1.5 | 3 | 1.8 |
| 2 | bug bot | ← | 1.9 | 4 | 0.8 |
| 3 | delivery truck | → | 2.3 | 3 | 1.8 |
| 4 | bug bot | ← | 1.4 | 5 (6 from level 3) | 0.8 |
| 5 | fast bug bot | → | 3.4 | 2 (3 from level 4) | 0.8 |
| 7 | shipping container | → | 1.2 | 3 | 3 |
| 8 | pod raft (3 pods) | ← | 1.7 | 4 | 3 |
| 9 | shipping container | → | 2.1 | 3 | 4 |
| 10 | pod raft (2 pods) | ← | 1.5 | 5 | 2 |
| 11 | shipping container | → | 1.8 | 3 | 3 |
All from game.js laneDefs — estimated. Traffic wraps between x = ±11 (hidden in side tunnels).

- Hit box: hazard if |player x − mover x| < length/2 + 0.3 (game.js updatePlaying) — estimated.
- Standing on a platform: |player x − platform x| ≤ length/2 + 0.12 (game.js updatePlaying) — estimated.
- Sinking pods: from level 2 on row 8 (every other raft) and level 3 on row 10; 7 s cycle: 3.6 s safe, 1 s flashing red/amber, 0.4 s sinking, 1.2 s under, 0.4 s rising (game.js update (movers)) — estimated.
- Difficulty multiplier: 1 + 0.07 × right answers, capped at 2.1 (game.js speedMult) — estimated.

## Questions
- 52 multiple-choice questions (RHEL, Linux, containers, OpenShift/Kubernetes, Ansible, open source), shuffled per run, no repeats until the deck is used up; answer order shuffled each time (questions.js).
- Each crossing shows one question; the four answers sit on the four gates.
- Right gate → points, next question. Wrong gate → lose a life, the right answer and a one-line explanation are shown, next question.

## Lives, timer and levels
| Value | Setting | Source |
|---|---|---|
| Lives | 3 at start, max 5 | game.js T.StartLives/MaxLives — estimated |
| Extra life | every 5,000 points | game.js T.ExtraLifeEvery — estimated |
| Crossing timer | 45 s (40 s from level 3, 35 s from level 5); resets each life and each question | game.js respawn — estimated |
| Lose a life | hit by truck/bug, fall in stream, pod sinks, swept off edge, time runs out, wrong gate | game.js die / afterFeedback |
| Level | 1 + right answers ÷ 3 | game.js T.AnswersPerLevel — estimated |
| Respawn | at start (0, 0) after 1.4 s; same question after a crash, new question after a wrong gate | game.js afterLifeLost — estimated |

## Scoring
| Event | Points | Source |
|---|---|---|
| Each new row reached in a crossing | 10 | game.js T.PtsRow — estimated |
| Gold chip | 50 | game.js T.PtsOrb — estimated |
| Right answer | 500 | game.js T.PtsCorrect — estimated |
| Answer streak bonus | +100 per consecutive right answer after the first (max +500) | game.js T.PtsStreak — estimated |
| Time bonus | 10 per whole second left | game.js T.PtsPerSecond — estimated |
| Level up | 250 × (new level − 1) | game.js T.PtsLevel — estimated |

## End of game and high scores
- game.js buildBoard over screen shows score, level, right answers, best streak, then a name box (up to 12 characters).
- All-time top 10 kept in the browser on this device (localStorage), so it survives closing the browser.
- E on the high score screen downloads `cluster-crossing-scores.json` (game id, version, export time, entries with name, score, level, right/asked, date) for a future website upload. Ctrl+Shift+Backspace then Y clears the table (for event staff).

## Audio
- Music: two synthesized loops made in the browser at startup (menu 100 BPM, game 124 BPM). Sound effects: 15 synthesized sounds.
- Music and sound effects switch on/off independently (M / N keys, title and pause menus); choice is remembered.
