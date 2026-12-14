# Work history (search this with grep; don't read it whole)

- See README / blueprint files.
- 2026-12-06 (Raven): game end rule: when one player runs out of cards, the other plays only until they pass that player's score (`shouldEnd`, `isOut`); hard cap 3x starting cards per player (`turnCap`). Only the short game (6 cards); Game length and Vibrate removed from Settings. Menu titles 2x with thick letters.
- 2026-12-06 (Raven): ±4 cards. Card odds grow with the board (`cardWeights(maxN)`): at the start ±1 45 / ±2 43 / ±3 12; each number past 7 makes ±1 rarer and ±3 commoner; ±4 appear at 9 and grow. Cards grow to ±7 (±5 at 11, ±6 at 13, ±7 at 15) and never past START_MAX 7. Settings switch "BIG CARDS (±3 TO ±7)" (off = only ±1/±2).
- 2026-12-07 (Raven): cards: start with 7 (`DEF.length`/`S.length`); each match this turn earns one card back (`earnCards`), never more than 7 in hand; turn cap now 21.
- 2026-12-07 (Raven): turn limit removed. Only ending: a player runs out of cards and is behind = game over; if the leader runs out, the other keeps playing until they pass the leader's score or run out too. Same for vs computer and 2-player.
- 2026-12-07 (Raven): menu button outlines 2x thicker (.big 4px, .small 3px, play-again 3px).
- 2026-12-10 (Raven): browser-installable version: manifest (512 icon), iPhone tags, offline `sw.js`, INSTALL APP button / iPhone "Add to Home Screen" tip on the menu (web only, not in the APK), Cloudflare config.
- 2026-12-12 (Raven): neon tile colors (brighter, stronger glow, white edge); 9 is pale aqua, clearly lighter than the blue 5. Hand shows only the next 2 cards in a glowing box (`handHTML`), then ◀ and the number of cards left (no box). Card colors brighter, negatives especially; next card pulses brighter instead of fading.
- 2026-12-12 (Raven): board tiles: white edge removed; 3D look lit from the left (gradient + inner highlight left/top, shade right/bottom, drop shadow down-right).
- 2026-12-12 (Raven): neon removed (hurt Raven's eyes): original tile colors back, 9 stays light (#B3FFF0), 3D kept but lighter. Smoother: board drawn off-screen and swapped in one step (`replaceChildren`), fewer shadows per tile, `contain` on cells, opacity pulse instead of filter.
- 2026-12-12 (Raven): still too bright + glitchy on tap: dimmer 3D (no shine layer, softer glow); merge winner no longer shrinks to nothing (small pop); no brightness filters in animations; tiles drop/fall their real distance (`dropDist`, `fallDist`, CSS `--d`).
- 2026-12-12 (Raven): hand cards solid bright color with dark numbers (no dark purple tint).
- 2026-12-12 (Raven): GPU: `hardwareAccelerated` + WebView `LAYER_TYPE_HARDWARE`; tiles on own GPU layer (`will-change`, `translateZ`); `renderGrid` reuses unchanged tiles (`data-sig`, `renderN`), only changed/animated tiles are rebuilt.
- 2026-12-12 (Raven): ALL of today's look/speed changes undone (neon, 3D, 2-card hand, GPU) — crashed and slow on Raven's phone. Game is back to the 2026-12-10 version (commit dfdaee7) except the 9 tile stays light (#B3FFF0). Don't redo 3D/neon/GPU tricks.

- 2026-12-12 (Raven): jerky fix, safe parts only (no GPU/3D/neon): merge pop waits its full .4s (410ms); no brightness filters in merge animations; tiles drop/fall their real distance (`dropDist`, `fallDist`, CSS `--d`); `renderGrid` keeps unchanged tiles (`data-sig`), rebuilds only changed/animated ones. 6 tests.
- 2026-12-12 (Raven): calm 3D tiles back (lit from left, inset shading, soft glow, no shine) on top of the smooth fix. Still no GPU layers / hardware-layer WebView.
- 2026-12-12 (Raven): merge still jerky: each step now waits for the real `animationend` (`animDone`/`settle`, with a safety cap) instead of guessed timers; taps no longer rebuild all 25 tiles (tile sig is just the number; every tile listens, `handleClick` guards); merge winner stays put while others shrink, then a small pop (no vanish); dead pauses cut to one frame.
- 2026-12-12 (Raven): stutter only after pausing ~1s before a move → Android audio going to sleep. `audioWake` (on any pointerdown) makes/resumes the AudioContext and runs an inaudible 30 Hz keep-alive (`keepAlive`); `audioSleep` when sound is off or app hidden; `tone` resumes a suspended context. If it still happens, ask Raven to test with Sound off to confirm.
- 2026-12-12 (Raven): merges still delayed / sometimes not seen → board rebuilt as ONE canvas (`bc`, `drawBoard`, `tileImage` cache per number, `anims`, rAF loop only while moving, `boardKey` tap hit-test, `markK` CPU pick). Each animation shows at least 4 frames (`p` capped +.25/frame). Same look (calm 3D), same timings. DOM tiles/`buildCell` gone. Standard 2D canvas, no GPU flags.
- 2026-12-12 (Raven): scoreboard like Raven's screenshots: next 2 cards outlined in a box (glows on your turn) (`handHTML`), then ◀ and cards left (no box). Card colors (`MC`) only board tile colors, never red (#FF4D6D etc.) or dark purple. No pulse on cards.
- 2026-12-13 (Raven): merges too fast to see → `DUR` merging 650 / winner 500 (were 320/300); matched tiles slide into the winner (`mergeTo`), then fade; waits 950/800. 2 tests.
- 2026-12-13 (Raven): 650 too slow → merging 450 / winner 350 (waits 700/600). Slide kept.
- 2026-12-13 (Raven): merging 400 / winner 310 (waits 650/550).
- 2026-12-13 (Raven): merging 360 / winner 280 (waits 600/500).
- 2026-12-13 (Raven): speed back to original 320 / 300 with the new slide-in merge.
- 2026-12-14 (Raven): merging 250 / winner 235 (waits 450/420), slide kept.
