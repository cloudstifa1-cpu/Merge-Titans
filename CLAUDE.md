# Merge Titans — rules for Claude

Raven works by voice from an Android phone and doesn't write code. Claude writes, tests, pushes.
Merge-number battle game: APK + browser version (Cloudflare Worker `merge-titans`, redeploys on every push to `main`). 1 player vs computer or 2 players on one phone.

## Index (read only the part you need)
- #rules → this file (always read; keep it short)
- #cards → `index.html`: grep `cardWeights`, `randCard`, `earnCards`
- #cpu → `index.html`: grep `simMove`, `evalMove`, `cpuMove`
- #board → `index.html`: grep `drawBoard`, `mergeOnce`, `refill`
- #arena → `index.html`: grep `RIVALS`, `showArena`, `persona`, `arenaEnd`, `TSTYLE`, `styledTile`, `tileSpin`, `SPECIALS`, `useSpecial`, `spTap`, `cpuSpecial`, `cpuBlock`
- #tests → `tests/run-tests.js` (Playwright; set PW_CHROME to a local Chrome if needed)
- #audio → `index.html`: grep `AM=`, `PROFILES`, `layersFor`, `VOICES`, `voiceFor`, `AM.loadVoices`, `AM.say`, `AM.duck`, `VOICE_PRI`; clips in `audio/voices` (made by `tools/voices/make_voices.py`)
- #arena plan → `ARENA.md` (Phases 1-3) + `art/arena/`
- #gaps → `GAPS.md`
- #hist → `NOTES.md`: grep by date or word, never read whole

## Rules
- Add features, never remove existing ones (unless Raven says so). Every feature gets tests.
- Edit only what needs changing; don't read whole files. History is in `NOTES.md`: grep it, don't read it whole.
- Text bright, high contrast. No neon, no red, no dark purple. Exception: Raven's own art tiles (Red Tide set) are used exactly as she made them — her call, 2026-12-18.
- **Don't redo 3D-heavy/neon/GPU tricks:** they crashed Raven's phone on 2026-12-12. The board is one 2D canvas (`drawBoard`).
- Built-in AI assistant. No passwords or paid services without warning Raven first.
- Repo is private (Raven's choice). Keep it that way.

## Builds
- Before a push: `python3 .github/basic_checks.py` and `node tests/run-tests.js`.
- GitHub Actions were blocked by a billing limit (2026-12-12). Build the APK with `android/build.sh` and send it in the chat only when Raven asks for it.
- Notes-only (.md) commits don't run Actions.

## Next
- Arena redesign steps 1-4 done (sound + voices, 4-face-up hand, panels, swipe rival select). Raven reviews on the phone; then APK when she asks.
