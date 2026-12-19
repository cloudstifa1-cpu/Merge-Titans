# Merge Titans: Arena Mode Blueprint

Arena is a third mode next to 1 PLAYER and 2 PLAYERS. You climb a ladder of 8 named computer rivals, from Medium up to Expert. Each rival has their own portrait, tile style and special tile.

## Phase 1: Arena ladder (DONE 2026-12-18)
- ARENA button on the main menu. It opens a screen with 8 rival cards: portrait, name, difficulty and your win/loss record against them.
- The ladder starts at rival 1. Beating a rival unlocks the next one, and you can rematch any rival you've already unlocked.
- Progress is saved on the phone (localStorage `mt_arena`).
- Each rival plays with a difficulty level plus a personality: small weights added to `evalMove` (combo chaser, high-tile hunter, blocker).
- The match uses the same rules and win setting (score or highest tile) as 1 PLAYER.
- Tests: ladder unlocks in order, progress saves and loads, every rival makes legal moves, a full match against each rival finishes.

## Phase 2: Tile styles and the board roll (DONE 2026-12-18)
- Each rival has a tile style, drawn on the canvas. Numbers are always bright cream/white with a dark outline (no dim or red numbers).
- At the start of each match a short spin decides the board tiles: **YOUR TILES** or **THEIR TILES** (50/50).
- Red Tide's style: dark maroon plates, carved border, candle glow, based on `art/arena/red-tide-tiles-ref.jpg`.
- Tests: the roll is about 50/50 over 1000 tries, every style draws every number from 1 to 20, and numbers pass the 7:1 contrast check.

## Phase 3: Special tiles (DONE 2026-12-18)
- Each player brings one special tile into a match and can use it once.
- Each rival has a fixed special. You choose yours from the ones you've unlocked: you start with UNDO, and beating a rival adds their special to your choices.
- The specials:

| Special | What it does |
|---|---|
| UNDO | Take back your last move (the current undo) |
| REROLL | Swap your next card for a new one |
| SHIFT | Add +1 to any tile without using a card |
| BLOCK | Lock one tile so the rival can't tap it next turn |
| DOUBLE | Your next move scores ×2 |
| SWAP | Swap two tiles that touch |
| WILD | Play a card of any size from −3 to +3 |
| TIDE | Every tile in one row goes up +1 (Red Tide) |

- Rivals decide when to use their special with the same move check they use for normal moves.
- Tests: each special works and can only be used once, rivals use theirs, and an unlocked special appears in your choices.

## The 8 rivals (easiest to hardest)

| # | Name | Level | Plays like | Special |
|---|---|---|---|---|
| 1 | Brinehorn (was Pip Ember) | Medium | Grabs any merge | SHIFT |
| 2 | Pixie Glade (was Mossback) | Medium | Slow and steady | REROLL |
| 3 | Black Velvet (was Glass Widow) | Medium+ | Blocker | BLOCK |
| 4 | Doctor Helix (was Brass Jack) | Hard | Combo chaser | DOUBLE |
| 5 | Sister Marrow (was Hollow Saint) | Hard | Careful | UNDO |
| 6 | Grim Hallow (was Mirefang) | Hard+ | High-tile hunter | SWAP |
| 7 | Lord Crowne (was Iron Sable) | Expert | All-rounder | WILD |
| 8 | **Red Tide** | Expert (champion) | High-tile hunter + blocker | TIDE |

- Red Tide uses Raven's art: `art/arena/red-tide-portrait.jpg`.
- Rivals 1–7 get simple drawn badge icons for now. When Raven makes a portrait for one, it replaces that rival's badge.

## Rules that still apply
- Every feature gets tests.
- No neon, no red text, numbers bright.
- 1 PLAYER and 2 PLAYERS stay exactly as they are.

## Gothic roster + character audio (2026-12-18, Raven + helper)
- Portraits: `art/arena/<name>.jpg`, cut from the concept sheets in `art/arena/ref/` (Black Velvet from her Enigma picture). Red Tide unchanged.
- Tiles: plates cut from the roster sheet (Lord Crowne from concept sheet A), printed numbers cleared (`tools/rivals/cut.py`) → `RSHEET`; numbers drawn live by `artTile` in each rival's colors.
- Audio: `AM` (audio manager), `PROFILES` (8 sound identities), `layersFor` (combo ladder, climax at 8+), `VOICES` + `voiceFor` (lines at chain 3 / 5 / 8+, rival only, no overlap), `AM.victory`, Arena music (`AM.musicOn/Off`), volumes `S.musicVol/sfxVol/voiceVol`.
- Voices use the device's speech voice (Android: `Android.speak` in MainActivity). Recorded clips can be dropped in later: list them in `VOICE_FILES` and they're used instead; a missing file falls back to the speech voice.
