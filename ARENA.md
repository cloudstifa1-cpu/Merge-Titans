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
| 1 | Pip Ember | Medium | Grabs any merge | SHIFT |
| 2 | Mossback | Medium | Slow and steady | REROLL |
| 3 | Glass Widow | Medium+ | Blocker | BLOCK |
| 4 | Brass Jack | Hard | Combo chaser | DOUBLE |
| 5 | Hollow Saint | Hard | Careful | UNDO |
| 6 | Mirefang | Hard+ | High-tile hunter | SWAP |
| 7 | Iron Sable | Expert | All-rounder | WILD |
| 8 | **Red Tide** | Expert (champion) | High-tile hunter + blocker | TIDE |

- Red Tide uses Raven's art: `art/arena/red-tide-portrait.jpg`.
- Rivals 1–7 get simple drawn badge icons for now. When Raven makes a portrait for one, it replaces that rival's badge.

## Rules that still apply
- Every feature gets tests.
- No neon, no red text, numbers bright.
- 1 PLAYER and 2 PLAYERS stay exactly as they are.
