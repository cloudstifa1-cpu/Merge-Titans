// Plays each Arena rival's brain against a casual player (one of its 3 best moves; REF=best for an always-best player) many times
// and prints win rates, so the difficulty labels can be checked. Run: node tools/arena-sim.js [games]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const N = +process.argv[2] || 200;
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ['--allow-file-access-from-files'] });
  const pg = await b.newPage(); await pg.goto('file://' + path.resolve(__dirname, '../index.html'));
  const only = process.argv[3] ? JSON.parse(process.argv[3]) : null; // tuning: {"look":{...},"style":...}
  const res = await pg.evaluate(([N, only, REF, CFG]) => {
    if (only && only.look) LOOK.champion = only.look;
    S.winBy = 'score'; S.sound = false;
    function turn(st, who, o) {
      const p = st.p[who], cards = p.tiles.slice(0, VISIBLE), q = st.p[1 - who];
      const pick = cpuChoose(st.g, cards, st.mx, { ...o, mine: p.best, opp: q.best, oppCards: q.tiles.slice(0, VISIBLE), myNext: p.tiles.slice(VISIBLE, VISIBLE + 1), blocked: -1, handLeft: p.tiles.length });
      const ci = pick.ci || 0, card = cards[ci]; let g = applyCard(st.g, pick.r, pick.c, card, st.mx), mx = st.mx, pts = 0, n = 0;
      const pref = hasZero(g) ? null : [pick.r, pick.c]; let focus = null;
      if (hasZero(g)) { const pre = g; g = gravity(g); focus = landed(pre, g); g = refill(g, mx).grid; }
      let step = 0;
      for (;;) { const r = mergeOnce(g, mx, step === 0 ? pref : null, focus); if (!r) break; step++;
        for (const { nv, grp } of r.info) { pts += scoreMerge(nv, grp.length, step); n++; if (nv > p.best) p.best = nv; }
        mx = r.maxN; const pre = r.grid; g = gravity(r.grid); focus = landed(pre, g); g = refill(g, mx).grid; }
      st.g = g; st.mx = mx; p.score += pts; p.tiles.splice(ci, 1); earnCards(p.tiles, n);
    }
    function match(oA, oB, first) {
      gameLen = S.length; maxN = START_MAX;
      const st = { g: makeGrid(), mx: START_MAX, p: [0, 1].map(() => ({ tiles: newHand(), score: 0, best: 0 })) };
      let w = first, guard = 0;
      while ((st.p[0].tiles.length || st.p[1].tiles.length) && guard++ < 400) { if (st.p[w].tiles.length) turn(st, w, w ? oB : oA); w = 1 - w; }
      return st.p[1].score > st.p[0].score ? 1 : st.p[1].score === st.p[0].score ? .5 : 0;
    }
    const ref = REF === 'best' ? { diff: 'hard', slop: 0 } : { diff: 'medium' }, out = [];
    for (const R of (CFG ? CFG.map(c => ({ lvl: '', ...c })) : only ? RIVALS.slice(6) : RIVALS)) { let w = 0; const o = { diff: R.diff, slop: R.slop, wide: R.wide, miss: R.miss, style: only && 'style' in only && R.diff === 'champion' ? only.style : R.style };
      for (let i = 0; i < N; i++) w += match(ref, o, i % 2); out.push([R.name, R.lvl, Math.round(100 * w / N)]); }
    return out;
  }, [N, only, process.env.REF || 'casual', process.env.CFG ? JSON.parse(process.env.CFG) : null]);
  for (const [n, l, w] of res) console.log(`${n.padEnd(14)} ${l.padEnd(18)} wins ${w}%`);
  await b.close();
})();
