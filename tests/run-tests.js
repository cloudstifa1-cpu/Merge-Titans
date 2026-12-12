// Merge Titans tests. Run: node tests/run-tests.js   (needs Playwright)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 360, height: 720 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + path.join(__dirname, '..', 'index.html')); await pg.waitForTimeout(500);
  const results = await pg.evaluate(() => {
    const out = []; const t = (name, ok) => out.push([name, !!ok]);
    // tapped merge lands on the tapped tile
    let g = [[1,2,1,2,1],[2,1,2,1,2],[4,4,3,1,2],[1,2,1,2,1],[2,1,2,1,2]];
    let r = mergeOnce(applyCard(g,2,2,1,7),7,[2,2]);
    t('tapped merge lands on tapped tile', r.info[0].winner+'' === '2,2');
    // chain merge lands where the falling tile landed (not the top-left of the group)
    g = [[1,2,1,2,1],[2,1,2,1,2],[1,2,1,2,1],[2,1,2,1,2],[3,3,3,1,2]];
    r = mergeOnce(g,7,null,new Set([4*GS+2]));
    t('chain merge lands where tile dropped', r.info[0].winner+'' === '4,2');
    r = mergeOnce(g,7,null,null);
    t('no drop info: falls back to first tile', r.info[0].winner+'' === '4,0');
    // landed() finds where falling tiles end up
    const pre = [[5,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,1,1,1,1]];
    const post = gravity(pre);
    t('landed() marks the spot a tile fell to', landed(pre,post).has(4*GS+0) && landed(pre,post).size === 1);
    // ×2 truly doubles
    t('x2 doubles every number', [1,4,6,9].every(v => { const q = makeGrid(); q[0][0] = v; return applyCard(q,0,0,'x2',7)[0][0] === v*2; }));
    // new tiles never drop in as a free match
    let bad = 0; for (let i = 0; i < 3000; i++) { const q = makeGrid(); for (let k = 0; k < 8; k++) q[Math.floor(Math.random()*GS)][Math.floor(Math.random()*GS)] = 0; const f = refill(gravity(q), 7); for (const s of f.spawned) if (grpSize(f.grid, Math.floor(s/GS), s%GS) >= 3) { bad++; break; } }
    t('refill never makes a free match', bad === 0);
    // starting numbers 1-7, no bomb cards
    t('start numbers 1-7', Math.max(...makeGrid().flat()) <= 7 && START_MAX === 7);
    S.power = true; let bomb = false; for (let i = 0; i < 5000; i++) if (randCard() === 'bomb') bomb = true;
    t('no bomb cards', !bomb);
    // difficulty levels
    t('expert stats exist', Array.isArray(ST.expert));
    showMenu(); t('menu has EXPERT', document.getElementById('menu').innerText.includes('EXPERT'));
    // menu titles are big (about twice the old 24px) and stay on the screen
    const titleOk = () => { const h = [...document.querySelectorAll('.overlay h2')].filter(x => x.offsetParent).pop(); if (!h) return false; const r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(); return parseFloat(getComputedStyle(h).fontSize) >= 40 && b.left >= 0 && b.right <= innerWidth; };
    showMenu(); t('menu title big and fits', titleOk());
    showSettings(); t('settings title big and fits', titleOk());
    showHow(); t('how-to title big and fits', titleOk());
    // ending: when one player is out, the other plays only until they pass them
    const P = (sc, n, turns) => ({ name: 'x', score: sc, tiles: Array(n).fill(1), bestTile: 1, turns: turns || 0 });
    gameLen = 7;
    let ps = [ { ...P(500, 0), name: 'YOU' }, { ...P(300, 2), name: 'CPU' } ];
    t('you out, CPU behind: game goes on', !shouldEnd(ps));
    ps[1].score = 600; t('you out, CPU passes you: game over', shouldEnd(ps));
    ps = [ { ...P(500, 2), name: 'YOU' }, { ...P(300, 0), name: 'CPU' } ]; t('CPU out and behind: game over (you win)', shouldEnd(ps) && winnerName(ps) === 'YOU');
    ps = [ { ...P(500, 2), name: 'YOU' }, { ...P(300, 2), name: 'CPU' } ]; t('both have cards: goes on', !shouldEnd(ps));
    ps = [ { ...P(500, 2, 21), name: 'YOU' }, { ...P(300, 2, 21), name: 'CPU' } ]; t('no turn limit: many turns, both have cards, game goes on', !shouldEnd(ps));
    // menu button outlines are thick (2x, Raven 2026-12-07)
    showMenu(); t('menu button outlines thick', [...document.querySelectorAll('#menu .big')].every(b => parseFloat(getComputedStyle(b).borderTopWidth) >= 4) && [...document.querySelectorAll('#menu .small')].every(b => parseFloat(getComputedStyle(b).borderTopWidth) >= 3));
    // browser install: hidden in the APK (file://), shows on iPhone web, shows button when the browser offers install
    t('no install button inside the APK', installBtn() === '');
    t('install button when browser offers it', (() => { const p = location; let ok; try { window.__l = 1; } catch (e) {} instEvt = { prompt() {} }; const real = isWeb; isWeb = () => true; ok = /INSTALL APP/.test(installBtn()); instEvt = null; isIOS = () => true; ok = ok && /Add to Home Screen/.test(installBtn()); isWeb = real; return ok; })());
    t('iPhone icon and title tags', !!document.querySelector('link[rel=apple-touch-icon]') && !!document.querySelector('meta[name=apple-mobile-web-app-title]'));
    // hand: 2 cards in a box, arrow, cards-left number (no box around those); neon tiles, 9 lighter than 5
    (() => { const d = document.createElement('div'); d.innerHTML = handHTML({ tiles: [1, -2, 3, -1, 2] }, true); document.body.appendChild(d);
      t('hand shows only 2 cards, in a box', d.querySelectorAll('.hbox .htile').length === 2);
      t('hand cards are solid bright with dark numbers', [...d.querySelectorAll('.hbox .htile')].every(c => !/rgba|33;|1a;/.test(c.getAttribute('style').split(';')[0]) && /color:#0a0a14/.test(c.getAttribute('style'))));
      t('arrow and cards-left number outside the box', d.querySelector('.harrow') && d.querySelector('.hcount').textContent === '5' && !d.querySelector('.hbox .hcount') && !d.querySelector('.hbox .harrow'));
      const lum = h => { const n = parseInt(h.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255); };
      t('negative cards are bright', ['-1', '-2', '-3', '-4', '-5', '-6', '-7'].every(k => lum(MC[k]) > 120));
      t('9 tile clearly lighter than 5', lum(PAL[9].bg) - lum(PAL[5].bg) > 60);
      t('original tile colors back (not neon)', PAL[5].bg === '#00D4FF' && PAL[1].bg === '#FF3CAC' && PAL[4].bg === '#3BFF73');
      d.remove(); })();
    // board tiles: no white edge, lit from the left (3D)
    (() => { renderGrid(); const el = [...document.querySelectorAll('#grid > div, .grid > div, [class*=cell]')].find(d => d.style.background.includes('gradient')); t('tiles have no white edge', el && (el.style.borderStyle === 'none' || el.style.border.startsWith('none') || el.style.border === '')); t('tiles lit from the left', el && /110deg/.test(el.style.background) && /inset/.test(el.style.boxShadow) && /4px 0px 6px/.test(el.style.boxShadow)); })();
    // smoother: board swapped in one step (never blank between frames)
    (() => { const g = document.getElementById('grid'); let empty = false; const mo = new MutationObserver(() => { if (!g.children.length) empty = true; }); mo.observe(g, { childList: true }); renderGrid(); renderGrid(); mo.takeRecords(); mo.disconnect(); t('board never goes blank while redrawing', !empty && g.children.length === 25); })();
    // smooth moves: tiles slide from where they really were; winner tile never vanishes; no heavy flash effects
    (() => { const pre = [[1,0,0,0,0],[2,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[3,0,0,0,0]]; const post = gravity(pre); landed(pre, post);
      t('tiles dropping 2 rows slide 2 rows', dropDist[3 * 5 + 0] === 2 && dropDist[2 * 5 + 0] === 2 && !dropDist[4 * 5 + 0]);
      const fd = fallDist(new Set([0, 5, 1])); t('new tiles fall from just above the board', fd[0] === 2 && fd[5] === 2 && fd[1] === 1);
      const css = [...document.styleSheets].map(ss => [...ss.cssRules].map(r => r.cssText).join(' ')).join(' ');
      const win = (css.match(/@keyframes mergeWin[^}]*\{[^]*?\}\s*\}/) || [''])[0];
      t('winner tile never shrinks to nothing', win && !/scale\(0\)/.test(win) && !/opacity: 0/.test(win));
      t('no flash filters in tile animations', !/@keyframes (mergeShrink|mergeWin)[^@]*brightness/.test(css)); })();
    // GPU: tiles on their own layer; unchanged tiles are kept, not rebuilt
    (() => { renderGrid(); const g = document.getElementById('grid'); const a = [...g.children]; renderGrid(); const b = [...g.children];
      t('unchanged tiles are reused, not rebuilt', a.every((x, i) => x === b[i]));
      const v0 = grid[0][0]; grid[0][0] = v0 === 1 ? 2 : 1; renderGrid(); const c2 = [...g.children]; grid[0][0] = v0;
      t('changed tile is redrawn, others kept', c2[0] !== b[0] && c2.slice(1).every((x, i) => x === b[i + 1]));
      renderGrid(new Set([3]), null); const m1 = g.children[3]; renderGrid(new Set([3]), null); t('animated tile restarts each step', g.children[3] !== m1);
      t('tiles on GPU layer', /translateZ|matrix/.test(getComputedStyle(g.children[1]).transform) || getComputedStyle(g.children[1]).willChange.includes('transform')); renderGrid(); })();
    // cards: start with 7; one card back per match, up to 7 in hand
    t('start with 7 cards', newHand().length === 7);
    t('1 match gives 1 card', earnCards([1,1,1,1,1], 1, 1).length === 6);
    t('2 matches give 2 cards', earnCards([1,1,1,1], 2, 1).length === 6);
    t('no match gives none', earnCards([1,1,1], 0, 1).length === 3);
    t('matches never push hand past 7', earnCards([1,1,1,1,1,1], 5, 1).length === 7 && earnCards([1], 9, 1).length === 7);
    // menu: only the short game, no vibration
    showSettings(); const st = document.getElementById('settings') || document.body;
    t('no game length or vibrate in settings', !/GAME LENGTH|VIBRATE/.test(document.body.innerText) && S.length === 7 && !S.buzz);
    // ±4 cards: none at the start, they appear as the board grows; ±1 gets rarer
    S.threes = true; S.power = false;
    const draw = (mx, n) => { const c = {}; for (let i = 0; i < n; i++) { const k = Math.abs(randCard(mx)); c[k] = (c[k] || 0) + 1; } return c; };
    const early = draw(7, 20000), late = draw(14, 20000);
    t('no ±4 at the start', !early[4] && Math.max(...Object.keys(early).map(Number)) === 3);
    t('±4 appears once a 9 is made', !draw(8, 5000)[4] && draw(9, 5000)[4] > 0);
    t('bigger board: ±4 common, ±1 rarer', late[4] > 2000 && late[1] < early[1] / 2);
    t('+4 and -4 both come up', (() => { let a = 0, b = 0; for (let i = 0; i < 20000; i++) { const v = randCard(14); if (v === 4) a++; if (v === -4) b++; } return a > 500 && b > 500; })());
    t('±4 cards change tiles', applyCard([[5]], 0, 0, 4, 9)[0][0] === 9 && applyCard([[3]], 0, 0, -4, 9)[0][0] === 0 && cl(-4) === '-4' && !!MC['+4'] && !!MC['-4']);
    // cards grow to ±7 but never past 7, the highest starting number
    const huge = draw(60, 30000);
    t('cards never go past 7', Math.max(...Object.keys(huge).map(Number)) === 7 && Object.keys(draw(200, 5000)).every(k => +k <= 7));
    t('±5 at 11, ±6 at 13, ±7 at 15', !draw(10, 5000)[5] && draw(11, 5000)[5] > 0 && !draw(12, 5000)[6] && draw(13, 5000)[6] > 0 && !draw(14, 5000)[7] && draw(15, 5000)[7] > 0);
    t('every card size has a color', [1,2,3,4,5,6,7].every(k => MC['+' + k] && MC['-' + k]));
    S.power = true;
    return out;
  });
  // a whole Expert game against the computer has to finish
  const fin = await pg.evaluate(async () => {
    sleep = () => Promise.resolve(); S.diff = 'expert'; startGame(1);
    for (let i = 0; i < 4000 && !gameOver; i++) {
      if (!busy && !isCPU()) { const r = Math.floor(Math.random()*GS), c = Math.floor(Math.random()*GS); handleClick(r, c); }
      await new Promise(r => setTimeout(r, 5));
    }
    return { over: gameOver, turns: players.map(p => p.turns || 0), w: winnerName() };
  });
  results.push(['expert game ends (' + JSON.stringify(fin) + ')', fin.over && Math.max(...fin.turns) <= 18]);
  // web app files (Cloudflare)
  { const fs = require('fs'), R = p => path.join(__dirname, '..', p);
    const m = JSON.parse(fs.readFileSync(R('manifest.json'), 'utf8'));
    results.push(['manifest: standalone, 512 icon', m.display === 'standalone' && m.icons.some(i => i.sizes === '512x512')]);
    const sw = fs.readFileSync(R('sw.js'), 'utf8');
    results.push(['offline cache has page, icon, fonts', ['index.html', 'icon.png', 'manifest.json'].every(f => sw.includes(f)) && fs.readdirSync(R('fonts')).every(f => sw.includes(f))]);
    const ig = fs.readFileSync(R('.assetsignore'), 'utf8');
    results.push(['Cloudflare never serves keys, tests, android code', ['android', '.git', 'tests', '*.jks'].every(x => ig.split('\n').includes(x))]);
    results.push(['Cloudflare name matches the live Worker', /"name": "merge-titans"/.test(fs.readFileSync(R('wrangler.jsonc'), 'utf8'))]); }
  let fail = 0; for (const [n, ok] of results) { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (!ok) fail++; }
  if (errs.length) { console.log('PAGE ERRORS', errs); fail++; }
  console.log(fail ? fail + ' failed' : 'all ' + results.length + ' tests passed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
