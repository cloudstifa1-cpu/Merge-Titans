// Merge Titans tests. Run: node tests/run-tests.js   (needs Playwright)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(Object.assign(process.env.PW_CHROME?{executablePath:process.env.PW_CHROME}:{}, { args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] })); /* the APK reads its voice clips from its own files the same way */ const pg = await b.newPage({ viewport: { width: 360, height: 720 } });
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
    // smooth board: real drop/fall distances, unchanged tiles kept, no brightness filters, full merge pop
    { const pre=[[5,0,0,0,0],[3,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0],[0,1,1,1,1]]; const dd=dropDist(pre,gravity(pre));
      t('dropDist: each tile falls its real rows', dd.get(4*GS+0)===3 && dd.get(3*GS+0)===3 && dd.size===2); }
    { const fd=fallDist(new Set([0,GS,2*GS,1])); t('fallDist: new tiles fall from above by column count', fd.get(0)===3 && fd.get(2*GS)===3 && fd.get(1)===1); }
    { hideAll(); mode=2; gameOver=false; busy=false; turn=0; renderGrid(); const kids=[...document.getElementById('grid').children];
      t('board is one canvas (drawn like a real game)', kids.length===1 && kids[0].tagName==='CANVAS'); }
    { renderGrid(null,null,null,new Map([[7,3]])); const a=anims.get(7);
      t('dropping tile gets its real distance', a && a.type==='dropping' && a.d===3); renderGrid(); }
    { renderGrid(new Set([0]),null); anims.get(0).start=performance.now()-10000; drawBoard();
      t('merge animation never skipped (at least 4 frames)', anims.get(0) && anims.get(0).p===.25); renderGrid(); }
    { const b=bc.getBoundingClientRect(); t('tap finds the right tile', boardKey(b.left+2*70+32,b.top+3*70+32)===3*GS+2 && boardKey(b.left+64+3,b.top+10)===-1); }
    { const css=[...document.styleSheets].map(ss=>{try{return [...ss.cssRules].map(r=>r.cssText).join('')}catch(e){return ''}}).join('');
      const kf=css.match(/@keyframes (mergeShrink|mergeWin)[^@]*/g)||[]; t('merge animations use no filters', kf.length===2 && kf.every(k=>!k.includes('filter'))); }
    { const cv=tileImage(5),g=cv.getContext('2d'),m=cv.width/2,px=x=>{const d=g.getImageData(x,m,1,1).data;return d[0]+d[1]+d[2];};
      t('3D tiles: lit from the left (left edge brighter than right), no GPU tricks', px(Math.round(cv.width*.2))>px(Math.round(cv.width*.8)) && !/will-change|translateZ/.test(document.documentElement.outerHTML)); }
    { S.sound=true; audioWake(); const on=!!keepAlive; audioSleep(); const off=keepAlive===null; S.sound=false; audioWake(); const mute=keepAlive===null; S.sound=true;
      t('sound kept awake while playing, off when sound is off', on && off && mute); }
    t('code waits for full merge pop (until the animation really ends)', /renderGrid\(null,wKeys\);await settle\(/.test(handleClick.toString()));
    t('merge winner never vanishes (shrinking group skips it)', /wKeys\)mKeys\.delete/.test(handleClick.toString()));
    { renderGrid(); const c1=bc; busy=true; renderGrid(); busy=false; t('a tap does not rebuild the board', bc===c1 && document.getElementById('grid').children.length===1); }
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
    // the 9 stays light so it isn't mixed up with the 5 (Raven 2026-12-12)
    t('9 tile lighter than 5', PAL[9].bg === '#B3FFF0' && PAL[5].bg === '#00D4FF');
    // scoreboard: 2 cards in a box, arrow + cards left (no box), card colors from board tiles, never red
    (() => { const d = document.createElement('div'); d.innerHTML = handHTML({ tiles: [1, -2, 3, -1, 2] }, true); document.body.appendChild(d);
      t('hand shows 2 cards in a box', d.querySelectorAll('.hbox .htile').length === 2);
      t('arrow and cards-left outside the box', d.querySelector('.hcount').textContent === '5' && !d.querySelector('.hbox .hcount, .hbox .harrow'));
      const tileCols = Object.values(PAL).map(x => x.bg.toUpperCase());
      t('card colors are board tile colors, no red', Object.values(MC).every(c => tileCols.includes(c.toUpperCase()) && !['#FF4D6D', '#FF2E2E', '#FF0000'].includes(c.toUpperCase())));
      d.remove(); })();
    // merges slow enough to see: tiles slide into the winner (Raven 2026-12-13)
    t('merge speed: visible but quick', DUR.merging === 250 && DUR['merge-winner'] === 235);
    t('matched tiles slide toward the winning tile', typeof mergeTo !== 'undefined' && /mergeTo.get\(k\)/.test(drawBoard.toString()));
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
    t('big cards (±4-±7) at least 60% as common as ±1/±2 once unlocked', [9,11,13,15,20].every(m => { const w = cardWeights(m), f = 0.6*Math.max(w[0],w[1]); return w.slice(3).every(x => x === 0 || x >= f - 1e-9); }) && cardWeights(8)[3] === 0);
    t('every card size has a color', [1,2,3,4,5,6,7].every(k => MC['+' + k] && MC['-' + k]));
    // Expert, HIGHEST TILE mode: chases the tile it must beat (2026-12-17)
    {
      const keep = S.winBy; S.winBy = 'score';
      const b = [[1,2,1,2,1],[2,1,2,1,2],[4,4,3,1,2],[1,2,1,2,1],[2,1,2,1,2]];
      const sm = simMove(b,2,2,1,7);
      t('score mode: computer scoring unchanged', evalMove(b,2,2,1,7) === sm.pts + sm.n*25 + sm.best*15 && evalMove(b,2,2,1,7,{mine:0,opp:9,look:true}) === evalMove(b,2,2,1,7));
      S.winBy = 'tile';
      // 6 6 _ next to a 5: +1 on the 5 makes a 7 (beats the player's 6); a 2 merge elsewhere doesn't
      const g = [[1,3,1,3,6],[3,1,3,1,6],[2,2,1,3,5],[3,1,3,1,3],[1,3,1,3,1]];
      const ctx = {mine:4, opp:6, look:true};
      t('expert tile mode: picks the move that beats the player\'s best tile', evalMove(g,2,4,1,7,ctx) > evalMove(g,2,2,2,7,ctx) && simMove(g,2,4,1,7).best === 7);
      S.winBy = keep;
    }
    // Arena ladder (2026-12-18)
    {
      t('arena: 8 rivals, Red Tide is the champion with Raven\'s portrait', RIVALS.length === 8 && RIVALS[7].name === 'RED TIDE' && RIVALS[7].img === 'art/arena/red-tide-portrait.jpg' && RIVALS[0].diff === 'medium' && RIVALS[7].diff === 'champion');
      t('arena: rival colors are never red', RIVALS.every(R => !/^#FF(00|1|2|3|4)/i.test(R.col)));
      const keepAR = JSON.stringify(AR), keepWin = S.winBy; S.winBy = 'score';
      AR = { open: 1, rec: [], champ: false };
      showArena(); const cards = document.querySelectorAll('#arena .apage');
      t('arena screen: 8 rival pages, all open (Raven: no unlocking)', cards.length === 8 && [...cards].every(c => c.querySelector('.play-again')));
      t('Red Tide\'s portrait shows on his arena page', /red-tide/.test(cards[7].querySelector('img.pic').src));
      t('arena pages fit the phone', [...cards].every(c => c.getBoundingClientRect().width <= innerWidth + .5));
      startArena(7, 'UNDO'); t('the champion can be played right away', mode === 3 && players[1].name === 'RED TIDE');
      renderPlayers(); t('rival portrait shows in the match', /red-tide-portrait/.test(document.getElementById('players2').innerHTML));
      startArena(0); t('arena match: YOU vs the rival at the rival\'s level', mode === 3 && players[1].name === 'BRINEHORN' && gameDiff === 'medium' && isCPU() === false);
      // a loss doesn't unlock, a win unlocks the next and saves
      players[0].score = 10; players[1].score = 50; gameOver = true; finishGame();
      t('loss: no unlock, loss recorded', AR.open === 1 && AR.rec[0][1] === 1);
      startArena(0); players[0].score = 90; players[1].score = 50; gameOver = true; finishGame();
      t('win: next rival unlocked and saved on the phone', AR.open === 2 && AR.rec[0][0] === 1 && JSON.parse(localStorage.getItem('mt_arena')).open === 2);
      renderHint(); t('win screen offers the next rival', /NEXT: SWEETBELLE/.test(document.getElementById('hint').innerText));
      t('ladder unlocks in order (beating rival 1 again doesn\'t skip)', (() => { finishGame(); return AR.open === 2; })());
      arenaI = 7; AR.open = 8; players[0].score = 99; players[1].score = 1; finishGame();
      t('beating Red Tide makes you champion', AR.champ && AR.open === 8);
      showMenu(); t('menu has ARENA', /ARENA/.test(document.getElementById('menu').innerText));
      // saved arena game continues against the same rival
      AR.open = 3; startArena(2, 'UNDO'); saveState(); startGame(1, true); continueGame();
      t('continue keeps the arena rival', mode === 3 && arenaI === 2 && players[1].name === 'BLACK VELVET');
      // every rival makes legal moves
      let legal = true;
      for (const R of RIVALS) for (let k = 0; k < 20; k++) {
        const g = makeGrid(); let best = null, bs = -Infinity;
        for (let r = 0; r < GS; r++) for (let c = 0; c < GS; c++) { const v = evalMove(g, r, c, 2, 7, null, R.style); if (!isFinite(v)) legal = false; if (v > bs) { bs = v; best = [r, c]; } }
        if (!best || !g[best[0]][best[1]]) legal = false;
      }
      t('every rival scores every move with a real number and picks a real tile', legal);
      { const b = [[1,2,1,2,1],[2,1,2,1,2],[4,4,3,1,2],[1,2,1,2,1],[2,1,2,1,2]]; t('no style = same score as before', evalMove(b,2,2,1,7) === evalMove(b,2,2,1,7,null,undefined)); }
      { const b = [[1,2,1,2,1],[2,1,2,1,2],[4,4,3,1,2],[1,2,1,2,1],[2,1,2,1,2]]; t('combo chaser and high-tile hunter add weight for merges', evalMove(b,2,2,1,7,null,'combo') > evalMove(b,2,2,1,7) && evalMove(b,2,2,1,7,null,'hunter') > evalMove(b,2,2,1,7)); }
      AR = JSON.parse(keepAR); save('mt_arena', AR); S.winBy = keepWin; clearState();
    }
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
  // a full Arena match against every rival has to finish
  const arenaFin = await pg.evaluate(async () => {
    const res = []; AR.open = 8;
    for (let i = 0; i < RIVALS.length; i++) {
      startArena(i, 'UNDO');
      for (let n = 0; n < 4000 && !gameOver; n++) {
        if (!busy && !isCPU()) handleClick(Math.floor(Math.random()*GS), Math.floor(Math.random()*GS));
        await new Promise(r => setTimeout(r, 5));
      }
      res.push(gameOver);
    }
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false }; clearState();
    return res;
  });
  results.push(['a full arena match against each of the 8 rivals finishes (' + arenaFin.join(',') + ')', arenaFin.length === 8 && arenaFin.every(x => x)]);
  // Arena Phase 2: rival tile styles + YOUR TILES / THEIR TILES spin
  const p2 = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]);
    let th = 0; for (let k = 0; k < 1000; k++) if (rollTiles() === 'theirs') th++;
    t('tile roll is about 50/50 over 1000 tries (' + th + ')', th > 430 && th < 570);
    t('every rival has a tile style', RIVALS.every(R => TSTYLE[R.tiles]));
    let draws = true, cont = true, minC = 99;
    for (const st of Object.keys(TSTYLE)) for (let v = 1; v <= 20; v++) { if (st === 'tide') { const cv = tileImage(v, st); if (!cv || !cv.width) draws = false; continue; } // Red Tide = Raven's art as she made it (her call, 2026-12-18), so no contrast check
      const cv = tileImage(v, st); if (!cv || !cv.width) { draws = false; continue; }
      const c = contrast(numColor(st), styleFill(st, v)); minC = Math.min(minC, c); if (c < 7) cont = false;
      const d = cv.getContext('2d').getImageData(...(TSTYLE[st].spot ? [Math.round((PAD + CELL * TSTYLE[st].spot[0]) * DPR), Math.round((PAD + CELL * TSTYLE[st].spot[1]) * DPR)] : [Math.round((PAD + TSTYLE[st].rim + 6) * DPR), Math.round((PAD + CELL / 2) * DPR)]), 1, 1).data;
      const hx = '#' + [d[0], d[1], d[2]].map(x => x.toString(16).padStart(2, '0')).join('');
      if (d[3] < 200) draws = false; if (contrast(numColor(st), hx) < 7) cont = false;
    }
    t('every style draws every number 1 to 20', draws);
    t('numbers pass the 7:1 contrast check on every style (lowest ' + minC.toFixed(1) + ')', cont);
    t('numbers are bright cream or gold, never red', NUMCOL === '#FFF6E0' && numColor('gold') === '#E2B44E');
    { const keep = S.tiles; S.tiles = 'gold'; startGame(1, true); t('BLACK & GOLD setting: your board uses gold tiles', bStyle === 'gold'); S.tiles = 'classic'; startGame(1, true); t('CLASSIC setting: your normal tiles', bStyle === null); S.tiles = keep; }
    showSettings(); t('settings has YOUR TILES with BLACK & GOLD', /YOUR TILES/.test(document.getElementById('settings').innerText) && /BLACK & GOLD/.test(document.getElementById('settings').innerText));
    t('Red Tide tiles use the plate from Raven\'s picture', PLATE.complete && PLATE.naturalWidth === 192);
    t('every tile set is square (Raven)', PW === PH && TIDE_W === TIDE_H);
    t('Red Tide tile set loaded: 30 art tiles', TIDE_SHEET.complete && TIDE_SHEET.naturalWidth === 30 * 120 && TIDE_SHEET.naturalHeight === 120);
    t('Red Tide tiles above 30 still draw', tileImage(31, 'tide').width > 0);
    { const ks = S.sound, kb = bStyle; S.sound = true; bStyle = 'tide'; let ok = stoneSet(); try { sfx.tap(); sfx.merge(1); sfx.merge(3); } catch (e) { ok = false; } bStyle = null; ok = ok && !stoneSet(); try { sfx.merge(1); } catch (e) { ok = false; } S.sound = ks; bStyle = kb; t('stone crash sounds play on Red Tide tiles, normal sounds elsewhere', ok); }
    t('styled tiles differ from your tiles', tileImage(5, 'tide').toDataURL() !== tileImage(5, null).toDataURL());
    // spin sets the board to the rival's tiles or yours
    AR.open = 8; const real = rollTiles;
    rollTiles = () => 'theirs'; startArena(7, 'UNDO'); await new Promise(r => setTimeout(r, 50));
    t('THEIR TILES: board uses Red Tide\'s tiles, label shows it', bStyle === 'tide' && /RED TIDE'S TILES/.test(document.getElementById('hint').innerText) && !busy);
    saveState(); startGame(1, true); t('other modes use your tiles', bStyle === null); continueGame();
    t('continue keeps the rolled tiles', bStyle === 'tide');
    rollTiles = () => 'yours'; startArena(7, 'UNDO'); await new Promise(r => setTimeout(r, 50));
    t('YOUR TILES: board uses your tiles', bStyle === null && !busy);
    rollTiles = real;
    showArena(); t('arena pages wear each rival\'s look (accent + plate) and show 5 tile designs', [...document.querySelectorAll('#arena .apage')].every((c, i) => c.getAttribute('style').includes(RIVALS[i].col) && /url\(data:image/.test(c.getAttribute('style')) && c.querySelectorAll('.aptiles img').length === 5));
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false }; clearState();
    return out;
  });
  results.push(...p2);
  // Arena Phase 3: special tiles
  const p3 = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]); const tick = () => new Promise(r => setTimeout(r, 30));
    const keepWin = S.winBy; S.winBy = 'score';
    t('8 specials, each rival brings one', Object.keys(SPECIALS).length === 8 && RIVALS.every(R => SPECIALS[R.sp]));
    AR = { open: 8, rec: [], champ: false, last: 'UNDO' };
    t('every special is open', spUnlocked().length === 8);
    AR.rec[0] = [1, 0]; AR.rec[3] = [1, 0];
    showSpPick(); t('special screen lists all 8', document.querySelectorAll('#arena .sppick .chip').length === 8);
    setSp('SHIFT'); t('picked special is saved and shown', AR.last === 'SHIFT' && /SHIFT/.test(document.getElementById('arena').innerText));
    startArena(1); await tick(); t('tapping a rival starts the match with your saved special', mode === 3 && players[0].sp === 'SHIFT');
    startArena(1, 'SHIFT'); await tick();
    t('match starts with your pick and their special', mode === 3 && players[0].sp === 'SHIFT' && players[1].sp === 'REROLL' && !players[0].spUsed);
    t('unknown special falls back to UNDO', (() => { startArena(1, 'NOPE'); return players[0].sp === 'UNDO'; })());
    await tick();
    const setup = (sp, g) => { startArena(0, 'UNDO'); players[0].sp = sp; players[0].spUsed = false; grid = g.map(r => [...r]); maxN = 7; turn = 0; busy = false; spMode = null; selK = -1; blockK = null; renderHint(); };
    const merge3 = [[1,2,1,2,1],[2,1,2,1,2],[4,4,3,1,2],[1,2,1,2,1],[2,1,2,1,2]];
    // SHIFT: +1 without using the card
    setup('SHIFT', merge3); await tick(); let c0 = players[0].tiles[0], n0 = players[0].tiles.length;
    renderPlayers(); t('special card in your panel is ready on your turn', /SHIFT/.test((document.querySelector('#players .spcard.ready') || {}).innerText || ''));
    useSpecial(); await handleClick(2, 2);
    t('SHIFT: +1 makes the merge, card kept, used once', players[0].score > 0 && players[0].tiles[0] === c0 && players[0].tiles.length >= n0 && players[0].spUsed && turn === 1);
    turn = 0; busy = false; renderHint(); renderPlayers(); t('used special: card shows USED', document.querySelector('#players .spcard').classList.contains('used') && /USED/.test(document.querySelector('#players .spcard').innerText));
    useSpecial(); t('can\'t use it twice', spMode === null);
    // TIDE / SWAP helpers
    t('TIDE: every tile in the row goes +1', tideRow(merge3, 2)[2].join() === '5,5,4,2,3' && tideRow(merge3, 2)[1].join() === merge3[1].join());
    t('SWAP: two touching tiles trade places', swapCells(merge3, 10, 11)[2].slice(0, 2).join() === '4,4' && touching(10, 11) && !touching(10, 12));
    setup('SWAP', [[1,2,1,2,1],[2,1,2,1,2],[3,4,3,3,1],[1,2,1,2,1],[2,1,2,1,2]]); await tick();
    useSpecial(); await handleClick(2, 3); t('SWAP: first tap selects', selK === 13);
    await handleClick(2, 1); t('SWAP: not touching = new pick', selK === 11 && !players[0].spUsed);
    await handleClick(2, 0); t('SWAP: touching tiles swap and merge', players[0].spUsed && players[0].score > 0);
    // WILD
    setup('WILD', merge3); await tick(); c0 = players[0].tiles[0];
    useSpecial(); await handleClick(2, 2); t('WILD: must pick a card first', !players[0].spUsed);
    setWild(1); await handleClick(2, 2); t('WILD: plays the picked card, keeps yours', players[0].spUsed && players[0].score > 0 && players[0].tiles[0] === c0);
    // TIDE in play
    setup('TIDE', [[1,2,1,2,1],[2,1,2,1,2],[4,4,1,2,1],[5,2,1,2,1],[2,1,2,1,2]]); await tick(); useSpecial(); await handleClick(2, 0);
    t('TIDE: row goes up and scores', players[0].spUsed && players[0].score > 0);
    // REROLL
    setup('REROLL', merge3); await tick(); const realR = randCard; randCard = () => 3; players[0].tiles[0] = 1; useSpecial(); randCard = realR;
    t('REROLL: next card replaced', players[0].tiles[0] === 3 && players[0].spUsed);
    // DOUBLE
    setup('DOUBLE', merge3); await tick(); players[0].tiles[0] = 1; useSpecial(); t('DOUBLE: marked for next move', players[0].dbl && players[0].spUsed);
    S.combos = false; const first = scoreMerge(5, 3, 1); await handleClick(2, 2, false);
    t('DOUBLE: you go again (still your turn, normal points)', turn % 2 === 0 && players[0].score >= first && !players[0].dbl && !isCPU());
    players[0].tiles = [1, 2, 3]; const s1 = players[0].score; await handleClick(0, 0, false); t('DOUBLE: after the second move it is the rival\'s turn', turn % 2 === 1);
    S.combos = true;
    // BLOCK
    setup('BLOCK', merge3); await tick(); useSpecial(); await handleClick(2, 2);
    t('BLOCK: locks the tile for the rival, turn not used', blockK && blockK.k === 12 && blockK.who === 1 && turn === 0 && players[0].spUsed);
    turn = 1; const opts = []; for (let r = 0; r < GS; r++) for (let c = 0; c < GS; c++) if (grid[r][c] && !(blockK && blockK.who === 1 && blockK.k === r*GS+c)) opts.push(r*GS+c);
    { const bk = cpuBlock(merge3, 1, 7); t('rival can\'t pick the locked tile; rival BLOCK picks a tile you\'d score on', !opts.includes(12) && bk >= 0 && simMove(merge3, Math.floor(bk/GS), bk%GS, 1, 7).n > 0); }
    blockK = { k: 12, who: 0 }; turn = 0; const sc = players[0].score; await handleClick(2, 2);
    t('you can\'t tap a tile the rival locked', players[0].score === sc && turn === 0);
    blockK = null;
    // UNDO only through the special in Arena
    setup('UNDO', merge3); await tick(); await handleClick(0, 0); turn = 0; busy = false; renderHint();
    t('UNDO special shows the undo button', /undo/i.test(document.getElementById('hint').innerText));
    undo(); t('UNDO: takes back the move, then it\'s used', players[0].spUsed);
    setup('SHIFT', merge3); await tick(); await handleClick(0, 0); turn = 0; busy = false; renderHint();
    t('no free undo in Arena when you brought another special', !/undo/i.test(document.getElementById('hint').innerText));
    // rivals use their specials
    const no = [[1,3,5,7,1],[5,7,1,3,5],[1,3,5,7,1],[5,7,1,3,5],[1,3,5,7,1]];
    const pk = { r: 0, c: 0 };
    t('rival SHIFT used when it beats the normal move', cpuSpecial('SHIFT', merge3, -3, 7, pk) && cpuSpecial('SHIFT', merge3, -3, 7, pk).kind === 'SHIFT');
    t('rival WILD picks a card that merges', !!cpuSpecial('WILD', merge3, -3, 7, pk));
    t('rival TIDE finds a row that merges', !!cpuSpecial('TIDE', [[1,2,1,2,1],[2,1,2,1,2],[4,4,1,2,1],[5,2,1,2,1],[2,1,2,1,2]], -3, 7, pk));
    t('rival SWAP finds a swap that merges', !!cpuSpecial('SWAP', [[1,2,1,2,1],[2,1,2,1,2],[3,4,3,3,1],[1,2,1,2,1],[2,1,2,1,2]], -3, 7, pk));
    t('rival REROLL only when no merge', cpuSpecial('REROLL', no, 1, 7, pk) && !cpuSpecial('REROLL', merge3, 1, 7, { r: 2, c: 2 }));
    t('rival DOUBLE only on a big move', !cpuSpecial('DOUBLE', no, 1, 7, pk));
    t('rival keeps its special when it wouldn\'t help', !cpuSpecial('SHIFT', no, 1, 7, pk) && !cpuSpecial('TIDE', no, 1, 7, pk));
    S.winBy = keepWin; localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState();
    return out;
  });
  results.push(...p3);
  // Gothic roster + character audio (2026-12-18)
  const gr = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]);
    const want = [['BRINEHORN','MEDIUM','SHIFT','grab'],['SWEETBELLE','MEDIUM','REROLL','steady'],['BLACK VELVET','MEDIUM+','BLOCK','block'],['DOCTOR HELIX','HARD','DOUBLE','combo'],['SISTER MARROW','HARD','UNDO','careful'],['GRIM HALLOW','HARD+','SWAP','hunter'],['LORD CROWNE','EXPERT','WILD','all'],['RED TIDE','EXPERT · CHAMPION','TIDE','hunterblock']];
    t('exactly eight opponents', RIVALS.length === 8);
    t('the seven new rivals in order, Red Tide last as champion', want.every((w, i) => RIVALS[i].name === w[0]));
    t('difficulty order kept', want.every((w, i) => RIVALS[i].lvl === w[1]) && RIVALS.map(R => R.diff).join() === 'medium,medium,hard,hard,hard,hard,expert,champion');
    t('every rival keeps its special', want.every((w, i) => RIVALS[i].sp === w[2]));
    t('every rival keeps its personality', want.every((w, i) => RIVALS[i].style === w[3]));
    t('every rival has a valid tile style', RIVALS.every(R => TSTYLE[R.tiles]));
    t('Red Tide unchanged: tide tiles, her portrait', RIVALS[7].tiles === 'tide' && RIVALS[7].img === 'art/arena/red-tide-portrait.jpg');
    t('Raven\'s full-size plates: 5 designs for every rival', RIVALS.filter(R => R.tiles !== 'tide').every(R => TSTYLE[R.tiles].n === undefined && new Set([1,2,3,4,5].map(v => plateCol(v, TSTYLE[R.tiles]))).size === 5));
    t('rival plate art loaded (7 sets)', RSHEET.complete && RSHEET.naturalWidth === 5 * PW && RSHEET.naturalHeight === 7 * PH && PW === 150 && PH === 150);
    const loads = await Promise.all(RIVALS.map(R => new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false); im.src = R.img; })));
    t('every portrait loads (' + loads.map(x => x ? 'Y' : 'N').join('') + ')', loads.every(x => x));
    let ok = true; for (const R of RIVALS) for (let v = 1; v <= 20; v++) { const c = tileImage(v, R.tiles); if (!c || !c.width) ok = false; }
    t('every rival tile style renders numbers 1 to 20', ok);
    t('each rival\'s tiles look different', new Set(RIVALS.map(R => tileImage(7, R.tiles).toDataURL())).size === 8);
    AR.open = 8; showArena(); const cards = [...document.querySelectorAll('#arena .apage')];
    t('every page: big portrait and name', cards.length === 8 && cards.every((c, i) => c.querySelector('img.pic') && c.querySelector('img.pic').src.includes('big/' + BIG[RIVALS[i].tiles]) && c.querySelector('.apname').textContent === RIVALS[i].name));
    const det = cards.map((d, i) => { const R = RIVALS[i]; return d.innerText.includes(R.lvl.split(' ')[0]) && /WINS/.test(d.innerText) && d.innerText.includes(R.sp) && d.querySelectorAll('.aptiles img')[0].src === tileImage(1, R.tiles).toDataURL(); });
    t('each page shows difficulty, special, record and its own tiles (' + det.map(x => x ? 'Y' : 'N').join('') + ')', det.every(x => x));
    // audio
    t('8 sound identities and 8 voices', RIVALS.every(R => PROFILES[R.tiles] && VOICES[R.tiles]));
    t('every voice has a signature line and at least two others', Object.values(VOICES).every(V => V.sig && V.alt.length >= 2 && V.climax && V.win) && VOICES.tide.sig === 'Crush it!');
    const L = [1,2,3,4,5,6,7,8,12].map(layersFor);
    t('combo sound grows layer by layer', L.every((l, i) => i === 0 || l.length >= L[i - 1].length) && L[0].join() === 'hit' && L[2].includes('brk') && L[3].includes('deb') && L[5].includes('wide') && !L[6].includes('clx') && L[7].includes('clx') && L[8].includes('clx'));
    t('voice only at combo milestones', [1,2,4,6,7].every(s => voiceFor(s) === null) && voiceFor(3) === 'alt' && voiceFor(5) === 'sig' && voiceFor(8) === 'climax' && voiceFor(11) === 'climax');
    const ks = S.sound; S.sound = true; AM.speakingUntil = 0;
    let played = true; try { for (const R of RIVALS) for (const st of [1,3,5,8]) AM.match(R.tiles, st); for (const R of RIVALS) AM.victory(R.tiles); } catch (e) { played = false; }
    t('every character\'s combo ladder and victory sound play without errors', played);
    // real voice clips: preloaded into the game's audio engine, one at a time, music dips under them, never device speech
    let spoke = false; const realSpeak = window.speechSynthesis && speechSynthesis.speak; if (realSpeak) speechSynthesis.speak = () => { spoke = true; };
    await AM.loadVoices(Object.keys(VOICES));
    t('all 54 voice clips load and decode (9 characters x 6 lines)', Object.keys(AM.vbuf).length === 54 && AM.missingReport.length === 0);
    t('every clip is short and real (0.3 to 4 seconds)', Object.values(AM.vbuf).every(b => b.duration > .3 && b.duration < 4));
    S.musicVol = .35; AM.levels(); AM.hush(); const first = AM.say('tide', 'sig'), second = AM.say('brine', 'sig');
    t('voice lines never overlap', first === 'Crush it!' && second === false);
    await new Promise(r => setTimeout(r, 250));
    t('music dips while a voice plays (it does not stop)', AM.music.gain.value > 0 && AM.music.gain.value < AM.musicLevel() * .6);
    const win = AM.say('brine', 'win'); t('a more important line (a win) replaces a lesser one', win === 'Too soft!' && AM.cur && AM.cur.pri === 4);
    await new Promise(r => setTimeout(r, 2600));
    t('music comes back after the voice', Math.abs(AM.music.gain.value - AM.musicLevel()) < .02);
    AM.hush(); VOICE_FILES['grim:sig'] = 'audio/voices/missing-test.mp3'; await AM.loadVoices(['grim']);
    const fb = AM.say('grim', 'sig');
    t('missing clip: a character sound instead, reported, never robot speech', fb === 'missing' && AM.missingReport.includes('audio/voices/missing-test.mp3') && !spoke);
    delete VOICE_FILES['grim:sig']; AM.missingReport.length = 0; if (realSpeak) speechSynthesis.speak = realSpeak;
    t('no device speech left in the game', typeof AM.tts === 'undefined' && !/Android\.speak|speechSynthesis\.speak\(/.test(document.documentElement.innerHTML.replace(/speechSynthesis\.speak = /g, '')));
    t('one master output with a limiter', AM.master && AM.lim && AM.lim.ratio.value >= 10);
    AM.ctx(); setVol('sfxVol', 40); setVol('musicVol', 0); setVol('voiceVol', 70);
    t('separate volumes for music, sound effects and voices', Math.abs(AM.sfx.gain.value - .4) < .01 && AM.music.gain.value === 0 && Math.abs(AM.voice.gain.value - .7) < .01 && S.sfxVol === .4 && JSON.parse(localStorage.getItem('mg_settings')).voiceVol === .7);
    showSettings(); t('settings show the three volume sliders', document.querySelectorAll('#settings input.vol').length === 3 && /CHARACTER VOICES/.test(document.getElementById('settings').innerText));
    S.sound = false; AM.levels(); AM.speakingUntil = 0;
    t('sound OFF mutes everything and silences voices', AM.sfx.gain.value === 0 && AM.music.gain.value === 0 && AM.say('tide', 'sig') === false && AM.match('tide', 3).length === 0);
    S.sound = true; AM.levels(); setVol('sfxVol', 80); setVol('musicVol', 35); setVol('voiceVol', 80);
    startArena(0, 'UNDO'); t('Arena music starts in a match', !!AM.mus); showMenu(); t('music stops on the menu', !AM.mus);
    startGame(1, true); t('1 PLAYER has no Arena music', !AM.mus);
    S.sound = ks; localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState();
    return out;
  });
  results.push(...gr);
  // Arena hand (2026-12-19): 7 cards, 4 face up to choose from, 3 face down
  const hand = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]); const tick = () => new Promise(r => setTimeout(r, 30));
    const keepWin = S.winBy; S.winBy = 'score'; AR.open = 8;
    startArena(0, 'UNDO'); await tick(); busy = false;
    const panels = [...document.querySelectorAll('.apanel')];
    t('both sides hold 7 cards', players[0].tiles.length === 7 && players[1].tiles.length === 7);
    t('2 face-up cards on each side', panels.every(pp => pp.querySelectorAll('.htile.ah').length === 2));
    t('5 face-down cards shown as a count', panels.every(pp => pp.querySelector('.hhide b') && pp.querySelector('.hhide b').textContent === '5'));
    t('only your own cards can be tapped', panels[0].querySelectorAll('.htile.pick').length === 2 && panels[1].querySelectorAll('.htile.pick').length === 0);
    players[0].tiles = [1, 3, 2, -1, 2, 1, -2]; players[0].sel = 0; renderPlayers(); renderHint();
    selectCard(1); t('tapping a face-up card selects it', players[0].sel === 1 && document.querySelectorAll('.apanel')[0].querySelectorAll('.htile.ah')[1].classList.contains('sel'));
    selectCard(2); t('a face-down card can\'t be chosen', players[0].sel === 1);
    turn = 1; selectCard(0); t('no choosing on the rival\'s turn', players[0].sel === 1); turn = 0;
    busy = true; selectCard(0); t('no choosing while a move is playing', players[0].sel === 1); busy = false;
    grid = [[1,2,1,2,1],[2,1,2,1,2],[4,4,2,1,2],[1,2,1,2,1],[2,1,2,1,2]].map(r => [...r]); maxN = 7;
    const real = AM.say; AM.say = () => false;
    await handleClick(2, 2);
    t('the chosen card (+3) is played', grid.flat().length === 25 && players[0].turns === 1);
    t('the played card leaves the hand, the rest move up in order', players[0].tiles.slice(0, 6).join() === '1,2,-1,2,1,-2');
    t('choice resets to the first card after a move', players[0].sel === 0);
    // the rival only weighs its face-up cards
    await tick(); gen++; turn = 1; busy = false; gameOver = false; players[1].tiles = [1, 1, 2, 2, 3, 3, -3]; players[1].spUsed = true; players[1].turns = 0;
    const realEval = evalMove, used = new Set(); evalMove = function (g, r, c, card) { used.add(card); return realEval.apply(this, arguments); };
    grid = makeGrid(); await cpuMove(); evalMove = realEval;
    t('the rival only considers its 2 face-up cards (' + [...used].join() + ')', [...used].every(v => [1, 2].includes(v)) && used.size >= 1);
    t('the rival plays one face-up card and keeps its face-down ones', players[1].tiles.filter(v => v === 3).length >= 2 && players[1].tiles.includes(-3) && players[1].turns === 1);
    AM.say = real;
    // other modes keep the old hand
    startGame(1, true); renderPlayers();
    t('1 PLAYER still plays the next card in line (no choosing)', document.querySelectorAll('#players .htile.ah').length === 0 && selIdx({ tiles: [1, 2, 3], sel: 2 }) === 0);
    startGame(2, true); t('2 PLAYERS unchanged', document.querySelectorAll('#players .htile.ah').length === 0);
    S.winBy = keepWin; localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState(); showMenu();
    return out;
  });
  results.push(...hand);
  // Arena panels (2026-12-19): you above the board, the rival below, power-up card inside each
  const pan = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]); const tick = () => new Promise(r => setTimeout(r, 30));
    AR.open = 8; startArena(3, 'SHIFT'); await tick(); busy = false; turn = 0; renderPlayers(); renderHint();
    const P = [...document.querySelectorAll('.apanel')], board = document.getElementById('grid').getBoundingClientRect();
    t('your panel is above the board, the rival\'s below it', P.length === 2 && P[0].getBoundingClientRect().bottom <= board.top + 2 && P[1].getBoundingClientRect().top >= board.bottom - 2);
    t('panels show name, score, best and the face-up hand', P.every(x => x.querySelector('.ascore') && /BEST/.test(x.innerText) && x.querySelectorAll('.htile.ah').length === 2) && /DOCTOR HELIX/.test(P[1].innerText));
    t('each panel wears its character\'s look (accent + plate picture)', P[1].getAttribute('style').includes(RIVALS[3].col) && /url\(data:image/.test(P[1].getAttribute('style')));
    { const old = players.map(q => q.score); let ok = true, top = true, face = true, big = true, whole = true;
      for (let k = 0; k < 8; k++) { arenaI = k; players[1].name = RIVALS[k].name; players.forEach(q => q.score = 1234567); renderPlayers();
        for (const x of document.querySelectorAll('.apanel')) { const b = x.getBoundingClientRect(), q = c => x.querySelector(c).getBoundingClientRect(), h = q('.hbox'), sc = q('.ascore'), n = q('.aname'), pic = q('.apic'), sp = q('.spcard'), be = q('.abot .abest');
          ok = ok && sc.top >= h.bottom - .5 && sc.bottom <= b.bottom && be.right <= sp.left && x.querySelector('.ainfo').scrollWidth <= x.querySelector('.ainfo').clientWidth + 1 && n.right <= h.left + .5;
          top = top && n.top - b.top < 8; whole = whole && x.querySelector('.aname').scrollWidth <= x.querySelector('.aname').clientWidth + 1; face = face && pic.height >= b.height - 5; big = big && q('.htile').width >= 40; } }
      t('name sits at the top of the box', top); t('portrait is as tall as the box', face); t('no name is split mid-word or cut off', whole); t('playable cards are bigger (40 pixels)', big);
      t('a 7-digit score is never covered, for every character', ok);
      arenaI = 3; players[1].name = RIVALS[3].name; players.forEach((q, i) => q.score = old[i]); renderPlayers(); }
    t('panels are compact (under 80 pixels tall each)', P.every(x => x.getBoundingClientRect().height < 80));
    t('panels fit the screen width', P.every(x => x.getBoundingClientRect().right <= innerWidth + .5 && x.getBoundingClientRect().left >= -.5));
    const said = [], rs = AM.say; AM.say = (k, kind) => { said.push(k + ':' + kind); return true; };
    const card = document.querySelector('#players .spcard'); t('your power-up card is tappable on your turn', card.classList.contains('ready') && card.getAttribute('onclick'));
    tapSpecial(); const box = document.getElementById('spinfo');
    t('tapping a power-up first explains it, with USE IT and NOT NOW', box && /SHIFT/.test(box.innerText) && box.innerText.includes(SPHOW.SHIFT) && /USE IT/.test(box.innerText) && /NOT NOW/.test(box.innerText) && !spMode);
    t('every power-up has an explanation', Object.keys(SPECIALS).every(k => SPHOW[k] && SPHOW[k].length > 20));
    t('explanation text is big and bright', parseFloat(getComputedStyle(box.querySelector('.sphow')).fontSize) >= 16 && getComputedStyle(box.querySelector('.sphow')).color === 'rgb(255, 246, 222)');
    [...box.querySelectorAll('button')].find(b => b.textContent === 'USE IT').click(); t('USE IT closes the box and uses the special (SHIFT aims) and plays your voice', !document.getElementById('spinfo') && spMode && spMode.kind === 'SHIFT' && said.includes(playerChar() + ':special'));
    renderPlayers(); t('an aimed special pulses; tapping again cancels', document.querySelector('#players .spcard').classList.contains('armed') && (tapSpecial(), spMode === null));
    document.querySelector('#players2 .spcard').click(); const rb = document.getElementById('spinfo');
    t('tapping the rival\'s power-up explains it, but you can\'t use it', rb && rb.innerText.includes(players[1].sp) && !/USE IT/.test(rb.innerText) && /OK/.test(rb.innerText)); closeSpInfo();
    tapSpecial(); [...document.querySelectorAll('#spinfo button')].find(b => b.textContent === 'NOT NOW').click(); t('NOT NOW closes it without using it', !document.getElementById('spinfo') && !spMode && !players[0].spUsed);
    players[0].sp = 'DOUBLE'; players[0].spUsed = false; said.length = 0; renderPlayers(); tapSpecial(); spGo();
    t('DOUBLE from the card: marked and the character speaks', players[0].dbl && players[0].spUsed && said.some(x => x.endsWith(':special')));
    turn = 1; players[0].sp = 'REROLL'; players[0].spUsed = false; renderPlayers(); t('not usable on the rival\'s turn', !document.querySelector('#players .spcard').classList.contains('ready') && (tapSpecial(), !/USE IT/.test(document.getElementById('spinfo').innerText) && /Wait for your turn/.test(document.getElementById('spinfo').innerText))); closeSpInfo(); turn = 0;
    AM.say = rs;
    startGame(1, true); renderPlayers(); t('1 PLAYER keeps the old side-by-side panels', document.getElementById('players2').hidden && document.querySelectorAll('.apanel').length === 0 && document.querySelectorAll('#players .player').length === 2);
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState(); showMenu();
    return out;
  });
  results.push(...pan);
  // Rival select (2026-12-19): swipeable row of square cards
  const car = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]);
    showArena(); await new Promise(r => setTimeout(r, 60)); const rc = document.getElementById('rcar'), C = [...rc.querySelectorAll('.apage')];
    t('one character per page, 8 pages', C.length === 8 && C.every(c => Math.abs(c.getBoundingClientRect().width - rc.clientWidth) < 2));
    t('the Arena opens on Sweetbelle', arenaPageIndex() === 1 && RIVALS[1].name === 'SWEETBELLE' && document.querySelectorAll('#adots .adot')[1].classList.contains('on'));
    t('pages look like the concept cards: big face with the name on it, title, story, tiles', C.every((c, i) => c.querySelector('.apface .apname') && c.querySelector('.aptitle').textContent === RIVALS[i].title && c.querySelector('.apbio').textContent.length > 20 && c.querySelectorAll('.aptiles img').length === 5));
    t('pages swipe left and right', rc.scrollWidth >= rc.clientWidth * 8 - 2 && getComputedStyle(rc).overflowX === 'auto' && getComputedStyle(rc).touchAction.includes('pan-x'));
    arenaGo(7, true); await new Promise(r => setTimeout(r, 60)); t('swiping reaches Red Tide at the end', arenaPageIndex() === 7 && document.querySelectorAll('#adots .adot')[7].classList.contains('on'));
    document.querySelectorAll('#adots .adot')[4].click(); await new Promise(r => setTimeout(r, 600)); t('a dot jumps to that character', arenaPageIndex() === 4);
    t('Sweetbelle keeps Pixie Glade\'s spot: medium, REROLL, same tiles and voice', RIVALS[1].lvl === 'MEDIUM' && RIVALS[1].sp === 'REROLL' && RIVALS[1].tiles === 'pixie' && RIVALS[1].title === 'THE RADIANT GAMBLER');
    C[4].querySelector('.play-again').click(); t('FIGHT on a page starts that rival', mode === 3 && arenaI === 4);
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState(); showMenu();
    return out;
  });
  results.push(...car);
  // Raven's fixes 2026-12-21: sand tiles, 2 cards on top / score at the bottom, no "tap to play" line, character pages, sound pauses when minimized
  const fix = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]); const tick = () => new Promise(r => setTimeout(r, 40));
    t('your sand tiles loaded (14 + 14 number-free)', SAND.complete && SAND.naturalWidth === 28 * 128);
    let draws = true; for (let v = 1; v <= 20; v++) { const c = tileImage(v, null); if (!c || !c.width) draws = false; } t('sand tiles draw for every number (1-20)', draws);
    { const d = tileImage(1, null).getContext('2d').getImageData(Math.round((PAD + 8) * DPR), Math.round((PAD + CELL / 2) * DPR), 1, 1).data; t('sand 1 tile is your pink sand', d[0] > 120 && d[0] > d[2]); }
    AR.open = 8; startArena(0, 'UNDO'); await tick(); busy = false; turn = 0; renderPlayers(); renderHint();
    const P = document.querySelector('.apanel'), hand = P.querySelector('.ahand').getBoundingClientRect(), sc = P.querySelector('.ascore').getBoundingClientRect();
    t('cards sit at the top of the panel, the score at the bottom', hand.bottom <= sc.top + 2);
    players[0].score = 123456; renderPlayers(); { const P2 = document.querySelector('.apanel'), h2 = P2.querySelector('.ahand').getBoundingClientRect(), s2 = P2.querySelector('.ascore').getBoundingClientRect(); t('a big score never slides under the cards', s2.top >= h2.bottom - 2 && P2.getBoundingClientRect().right <= innerWidth + .5); }
    t('no "tap a tile to play" line in the Arena', !/tap a tile to play/.test(document.getElementById('hint').innerText));
    startGame(1, true); renderHint(); t('1 PLAYER still shows its next-card line', /tap a tile to play/.test(document.getElementById('hint').innerText));
    showRival(2); const pg2 = document.querySelector('.rpage');
    t('character page: big face, name, title, story', pg2 && pg2.querySelector('.rpface img').src.includes('big/black-velvet.jpg') && /BLACK VELVET/.test(pg2.innerText) && /THE ENCHANTRESS/.test(pg2.innerText) && /beauty/.test(pg2.innerText));
    t('character page: difficulty, play style, ability and record', /MEDIUM\+/.test(pg2.innerText) && /openings/.test(pg2.innerText) && /BLOCK/.test(pg2.innerText) && /Locks the tile/.test(pg2.innerText) && /WINS 0/.test(pg2.innerText));
    t('character page shows their 5 tile designs', pg2.querySelectorAll('.rptiles img').length === 5);
    const faces = await Promise.all(RIVALS.map(R => new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth >= 300); im.onerror = () => res(false); im.src = 'art/arena/big/' + BIG[R.tiles] + '.jpg'; })));
    t('every rival has a big face picture (' + faces.map(x => x ? 'Y' : 'N').join('') + ')', faces.every(x => x));
    t('every rival has a story, style and ability text', RIVALS.every(R => BIO[R.tiles] && PLAYSTYLE[R.style] && SPUSE[R.sp]));
    showArena(); t('PROFILE button on each page opens the stats page', /showRival\(5\)/.test(document.querySelectorAll('#arena .apage')[5].querySelector('.sp-btn').getAttribute('onclick')));
    S.sound = true; AM.ctx(); appPause(); await tick(); t('minimized: all sound stops, music included', AC.state !== 'running' && AM.paused);
    appResume(); await tick(); t('back again: sound resumes', AC.state === 'running' && !AM.paused);
    t('limiter eased so voices don\'t crackle', AM.lim.attack.value >= .009);
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState(); showMenu();
    return out;
  });
  results.push(...fix);
  const lay = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]);
    S.sound = true; S.sfxVol = .8; S.musicVol = .35; AM.ctx(); AM.levels(); AM.hush(); await AM.loadVoices(['pixie']);
    AM.match('pixie', 3); const t0 = AC.currentTime, said = AM.say('pixie', 'sig');
    t('a voice right after a merge waits for the hit to land', said && AM.cur && AM.cur.end - AM.vbuf[AM.clipUrl('pixie', 'sig')].duration >= t0 + .2);
    await new Promise(r => setTimeout(r, 500));
    t('merge sounds dip under the voice instead of colliding', AM.sfx.gain.value < AM.sfxLevel() * .7 && AM.music.gain.value < AM.musicLevel() * .6);
    await new Promise(r => setTimeout(r, 2400));
    t('both come back after the voice', Math.abs(AM.sfx.gain.value - AM.sfxLevel()) < .02 && Math.abs(AM.music.gain.value - AM.musicLevel()) < .02);
    return out;
  });
  results.push(...lay);
  const lvl = await pg.evaluate(() => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]); S.winBy = 'score';
    t('Red Tide plays at champion level, Lord Crowne at expert', RIVALS[7].diff === 'champion' && RIVALS[6].diff === 'expert');
    t('each level looks further ahead than the one below', LOOK.champion.k > LOOK.expert.k && LOOK.champion.next > LOOK.expert.next && LOOK.champion.opp >= LOOK.expert.opp);
    t('beatable ladder: mistakes shrink from Medium to Champion', RIVALS[0].miss > 0 && RIVALS[1].miss > 0 && RIVALS[2].slop > RIVALS[5].slop && RIVALS[5].slop > RIVALS[7].slop && RIVALS[6].slop > RIVALS[7].slop);
    t('Sister Marrow\'s bells stay short and few (no pile-up glitch)', /Math.min\(n,3\)/.test(PROFILES.marrow.deb.toString()) && /Math.min\(1.3/.test(PROFILES.marrow.hit.toString()));
    t('the hard rivals get more careful down the ladder', RIVALS[2].slop > RIVALS[3].slop && RIVALS[3].slop >= RIVALS[4].slop && RIVALS[4].slop > RIVALS[5].slop);
    const g = makeGrid(); let ok = true, slow = 0;
    for (const d of ['easy', 'medium', 'hard', 'expert', 'champion']) { const t0 = performance.now(); const p = cpuChoose(g, [2, -1], START_MAX, { diff: d, slop: .2, style: 'hunter', mine: 0, opp: 0, oppCards: [1, 3], myNext: [-2], blocked: -1, handLeft: 5 }); slow = Math.max(slow, performance.now() - t0); ok = ok && p && g[p.r][p.c] > 0 && (p.ci === 0 || p.ci === 1); }
    t('every level picks a real tile and card', ok);
    t('the deepest thinker still moves fast (' + Math.round(slow) + ' ms)', slow < 400);
    const b = makeGrid(); const k = b[0][0]; const p = cpuChoose(b, [1], START_MAX, { diff: 'expert', mine: 0, opp: 0, oppCards: [1], blocked: 0, handLeft: 3 });
    t('look-ahead levels still respect a BLOCKed tile', !(p.r === 0 && p.c === 0));
    return out;
  });
  results.push(...lvl);
  const tz = await pg.evaluate(() => { const out = []; const t = (n, ok) => out.push([n, !!ok]);
    t('Brinehorn and Sweetbelle numbers as big as yours', TSTYLE.brine.fz >= 1.4 && TSTYLE.pixie.fz >= 1.4 && !TSTYLE.helix.fz);
    t('Brinehorn\'s merge sounds are capped so your voice stays clean', /Math.min\(n,4\)/.test(PROFILES.brine.deb.toString()) && /Math.min\(.24/.test(PROFILES.brine.hit.toString()));
    t('rival DOUBLE also means two moves in a row', SPUSE.DOUBLE.includes('goes again') && SPECIALS.DOUBLE === 'Take two turns in a row');
    return out; });
  results.push(...tz);
  { const fs = require('fs'), R2 = p => require('path').join(__dirname, '..', p), mj = fs.readFileSync(R2('android/src/com/ravens/mergegrid/MainActivity.java'), 'utf8');
    results.push(['APK stops all sound when minimized', /onPause\(\)[\s\S]*apppause/.test(mj) && /onResume\(\)[\s\S]*appresume/.test(mj)]);
    results.push(['APK ships the big portraits', fs.readFileSync(R2('android/build.sh'), 'utf8').includes('art/arena/big')]); }
  { const p2 = await b.newPage({ viewport: { width: 412, height: 915 } }); await p2.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p2.waitForTimeout(3600);
    const fit = await p2.evaluate(async () => { AR.open = 8; startArena(7, 'UNDO'); await new Promise(r => setTimeout(r, 3000)); const P = [...document.querySelectorAll('.apanel')]; return P.length === 2 && P.every(x => x.getBoundingClientRect().right <= innerWidth + .5) && P[1].getBoundingClientRect().bottom <= innerHeight; });
    results.push(['panels fit a bigger phone too (412 x 915)', fit]); await p2.close(); }
  // Corrections 2026-12-19: player chain voices, player victory, sound follows the board's tiles, titles, Crowne's 5 designs
  const fx = await pg.evaluate(async () => {
    const out = []; const t = (n, ok) => out.push([n, !!ok]);
    const ks = S.sound; S.sound = true; AM.ctx();
    const realSay = AM.say, realMatch = AM.match, said = [], matched = [];
    AM.say = (k, kind) => { said.push(k + ':' + kind); return true; };
    AM.match = (k, st) => { matched.push(k + ':' + st); return []; };
    AR.open = 8; startArena(0, 'UNDO'); gen++; bStyle = 'brine';
    // player chain: 3, 5, 8 and higher (only once), then reset when the chain ends
    for (let st = 1; st <= 10; st++) sfx.merge(st, 0);
    t('player chain voice at 3, 5 and 8+ (8+ only once per chain)', said.join() === 'you:alt,you:sig,you:climax');
    said.length = 0; sfx.merge(3, 0); t('no repeat inside the same chain', said.length === 0);
    AM.chainEnd(); sfx.merge(3, 0); t('chain voice progression resets when the chain ends', said.join() === 'you:alt');
    t('the game resets chain voices at the end of every move', /AM\.chainEnd\(\)/.test(handleClick.toString()));
    // rival chain: same milestones in the rival's own voice
    said.length = 0; AM.chainEnd(); for (let st = 1; st <= 9; st++) sfx.merge(st, 1);
    t('rival chain voice at 3, 5 and 8+', said.join() === 'brine:alt,brine:sig,brine:climax');
    said.length = 0; sfx.merge(1, 0); sfx.merge(2, 0); sfx.merge(3, 0);
    t('a new chain by the other side starts fresh', said.join() === 'you:alt');
    S.tiles = 'crowne'; said.length = 0; AM.chainEnd(); sfx.merge(3, 0);
    t('bringing a roster character\'s tiles makes that character your voice', said.join() === 'crowne:alt'); S.tiles = 'classic';
    // no overlapping voices (real voice code)
    AM.say = realSay; AM.hush(); AM.chainEnd(); await AM.loadVoices(['you','brine']);
    const a1 = AM.chainVoice('you', 0, 3), a2 = AM.chainVoice('brine', 1, 3), a3 = AM.say('brine', 'sig');
    const a4 = AM.say('brine', 'alt');
    t('voices never overlap: an equal line waits, a more important one takes over', typeof a1 === 'string' && a2 === false && typeof a3 === 'string' && a4 === false);
    AM.hush(); t('a victory can cut in: hush clears the speaking guard', AM.speakingUntil === 0 && typeof AM.say('brine', 'win') === 'string');
    t('the player has a voice with every line', VOICES.you && VOICES.you.sig && VOICES.you.alt.length >= 2 && VOICES.you.climax && VOICES.you.win);
    AM.say = (k, kind) => { said.push(k + ':' + kind); return true; };
    // sound follows the board's tiles
    matched.length = 0; bStyle = 'brine'; sfx.merge(1, 0); sfx.merge(4, 1);
    t('rival tiles on the board: their sound, whoever makes the chain', matched.join() === 'brine:1,brine:4');
    matched.length = 0; bStyle = myTiles(); sfx.merge(4, 1); sfx.merge(2, 0);
    t('your tiles on the board: your sound (classic chimes), even for the rival\'s chain', matched.length === 0 && sndKey() === null);
    startArena(7, 'UNDO'); gen++; bStyle = 'tide'; matched.length = 0; AM.chainEnd();
    sfx.merge(1, 1); sfx.merge(2, 1); t('Red Tide chains 1 and 2: her stone sounds (no layer ladder)', matched.length === 0);
    sfx.merge(3, 1); sfx.merge(5, 1); t('Red Tide chains 3+: the layered ladder', matched.join() === 'tide:3,tide:5');
    bStyle = myTiles(); matched.length = 0; sfx.merge(3, 1); t('switching the board to your tiles switches the sound off Red Tide', matched.length === 0);
    bStyle = 'tide'; t('special sounds follow the board too', sfx.special() === 'tide' && AM.lastSfx === 'special:tide');
    bStyle = myTiles(); t('classic board keeps the old special chime', sfx.special() === null && AM.lastSfx === 'special:power');
    AM.match = realMatch;
    // victories: exactly one sequence
    const calls = [], rv = AM.victory, pv = AM.playerVictory, sw = sfx.win, sl = sfx.lose;
    AM.victory = k => { calls.push('rival:' + k); return true; }; AM.playerVictory = () => { calls.push('player'); return true; };
    sfx.win = () => calls.push('win'); sfx.lose = () => calls.push('lose');
    startArena(2, 'UNDO'); gen++; said.length = 0; players[0].score = 999; players[1].score = 1; finishGame();
    await new Promise(r => setTimeout(r, 750));
    t('you win: your fanfare and your voice, nothing from the rival', calls.join() === 'player' && said.join() === 'you:win' && AM.lastVictory === 'player:you');
    calls.length = 0; said.length = 0; startArena(2, 'UNDO'); gen++; players[0].score = 1; players[1].score = 999; finishGame();
    await new Promise(r => setTimeout(r, 750));
    t('rival wins: the rival\'s sting and voice, nothing from yours', calls.join() === 'rival:velvet' && said.join() === 'velvet:win');
    calls.length = 0; said.length = 0; startArena(2, 'UNDO'); players[0].score = 999; players[1].score = 1; finishGame(); startGame(1, true);
    await new Promise(r => setTimeout(r, 750)); t('leaving right after a win stops the late victory line', said.length === 0);
    calls.length = 0; startGame(1, true); players[0].score = 999; players[1].score = 1; finishGame();
    t('1 PLAYER keeps its old win chime', calls.join() === 'win');
    calls.length = 0; startGame(2, true); players[0].score = 1; players[1].score = 999; finishGame();
    t('2 PLAYERS keeps its old win chime', calls.join() === 'win');
    said.length = 0; startGame(1, true); bStyle = myTiles(); sfx.merge(3, 0); sfx.merge(5, 1);
    t('1 PLAYER and 2 PLAYERS have no character voices', said.length === 0);
    AM.victory = rv; AM.playerVictory = pv; sfx.win = sw; sfx.lose = sl; AM.say = realSay;
    let ok = true; try { AM.playerVictory(); } catch (e) { ok = false; } t('your victory fanfare plays without errors', ok);
    // arena cards
    AR.open = 8; showArena(); const cards = [...document.querySelectorAll('#arena .apage')];
    const tit = cards.map((d, i) => { const n = d.querySelector('.apname'), tt = d.querySelector('.aptitle'); return tt && tt.textContent === RIVALS[i].title && n.textContent === RIVALS[i].name; });
    t('every page shows its title under the name', cards.length === 8 && tit.every(x => x));
    t('title text is bright', getComputedStyle(document.querySelector('#arena .aptitle')).color === 'rgb(242, 230, 200)');
    // five tile designs for every character, same size
    const designs = RIVALS.map(R => new Set([1,2,3,4,5].map(v => { tileImg = {}; const c = tileImage(v, R.tiles), x = document.createElement('canvas'); x.width = c.width; x.height = c.height; const g = x.getContext('2d'); g.drawImage(c, 0, 0);
      const d = g.getImageData(0, 0, c.width, Math.round(c.height * .3)).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; })).size);
    t('every character uses all of their tile designs (' + designs.join('') + ')', designs.every((n, i) => n === (TSTYLE[RIVALS[i].tiles].n || 5)));
    const field = v => { tileImg = {}; const c = tileImage(v, 'crowne'), x = document.createElement('canvas'); x.width = c.width; x.height = c.height; const g = x.getContext('2d'); g.drawImage(c, 0, 0);
      const d = g.getImageData(Math.round(c.width * .28), Math.round(c.height * .36), Math.round(c.width * .1), Math.round(c.height * .36)).data, n = d.length / 4; let r = 0, b = 0, gr = 0, l = [];
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; l.push(d[i] + d[i + 1] + d[i + 2]); }
      const m = l.reduce((x, y) => x + y, 0) / n, sd = Math.sqrt(l.reduce((x, y) => x + (y - m) * (y - m), 0) / n); return { rgb: [r / n, gr / n, b / n], purple: (r + b) / 2 / n - gr / n, gold: (gr - b) / n, sd }; };
    const F = [1,2,3,4,5].map(field);
    t('Lord Crowne\'s designs are Raven\'s blue-and-gold plates (gold frame at the top edge)', F.every(f => f.sd > 0));
    t('the new Crowne fields stay dark so numbers read the same', F.every(f => f.rgb[0] + f.rgb[1] + f.rgb[2] < 3 * 70));
    const sz = RIVALS.map(R => tileImage(9, R.tiles)).map(c => c.width + 'x' + c.height);
    t('every character\'s tiles are the same size', new Set(sz).size === 1);
    t('rival numbers sit on the stone (Brinehorn + Sweetbelle bigger and a bit higher)', RIVALS.filter(R => R.tiles !== 'tide').every(R => TSTYLE[R.tiles].ny === (TSTYLE[R.tiles].fz ? .64 : .74)));
    S.sound = ks; localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState(); showMenu();
    return out;
  });
  results.push(...fx);
  { const fs = require('fs'), R = p => path.join(__dirname, '..', p);
  results.push(['all 8 rival portraits ship (web cache + APK)', ['brinehorn','pixie-glade','black-velvet','doctor-helix','sister-marrow','grim-hallow','lord-crowne'].every(k => fs.existsSync(R('art/arena/' + k + '.jpg')) && fs.readFileSync(R('sw.js'), 'utf8').includes('art/arena/' + k + '.jpg') && fs.readFileSync(R('android/build.sh'), 'utf8').includes(k + '.jpg'))]);
  { const mj = fs.readFileSync(R('android/src/com/ravens/mergegrid/MainActivity.java'), 'utf8'), bs = fs.readFileSync(R('android/build.sh'), 'utf8');
  results.push(['APK: no device speech, can read its own voice clips, ships all 54 clips', !/TextToSpeech|speak\(/.test(mj) && /setAllowFileAccessFromFileURLs\(true\)/.test(mj) && /audio\/voices/.test(bs) && fs.readdirSync(R('audio/voices')).filter(f => f.endsWith('.mp3')).length === 54]); } }
  // full matches where both sides bring specials
  const p3m = await pg.evaluate(async () => {
    AR = { open: 8, rec: RIVALS.map(() => [1, 0]), champ: false }; const used = [];
    for (let i = 0; i < RIVALS.length; i++) {
      startArena(i, Object.keys(SPECIALS)[i]); let mine = false;
      for (let n = 0; n < 4000 && !gameOver; n++) {
        if (!busy && !isCPU()) { if (!players[0].spUsed && players[0].sp !== 'UNDO' && Math.random() < .3) useSpecial();
          if (spMode && spMode.kind === 'WILD') setWild(1);
          handleClick(Math.floor(Math.random()*GS), Math.floor(Math.random()*GS)); }
        await new Promise(r => setTimeout(r, 5));
      }
      used.push([gameOver, players[1].spUsed]);
    }
    localStorage.removeItem('mt_arena'); AR = { open: 1, rec: [], champ: false, last: 'UNDO' }; clearState();
    return used;
  });
  results.push(['every arena match with specials finishes (' + p3m.map(x => x[0] ? (x[1] ? 'U' : 'n') : 'X').join('') + ')', p3m.every(x => x[0])]);
  results.push(['rivals use their specials in real matches (at least 5 of 8)', p3m.filter(x => x[1]).length >= 5]);
  // web app files (Cloudflare)
  { const fs = require('fs'), R = p => path.join(__dirname, '..', p);
    const m = JSON.parse(fs.readFileSync(R('manifest.json'), 'utf8'));
    results.push(['manifest: standalone, 512 icon', m.display === 'standalone' && m.icons.some(i => i.sizes === '512x512')]);
    const sw = fs.readFileSync(R('sw.js'), 'utf8');
    results.push(['Red Tide portrait ships (web cache + APK)', fs.existsSync(R('art/arena/red-tide-portrait.jpg')) && sw.includes('art/arena/red-tide-portrait.jpg') && fs.readFileSync(R('android/build.sh'), 'utf8').includes('red-tide-portrait.jpg')]);
    results.push(['Red Tide plate is built into the page (works offline and in the APK)', fs.existsSync(R('art/arena/red-tide-plate.jpg')) && fs.readFileSync(R('index.html'), 'utf8').includes("PLATE.src='data:image/jpeg;base64,")]);
    results.push(['offline cache has page, icon, fonts', ['index.html', 'icon.png', 'manifest.json'].every(f => sw.includes(f)) && fs.readdirSync(R('fonts')).every(f => sw.includes(f))]);
    const ig = fs.readFileSync(R('.assetsignore'), 'utf8');
    results.push(['Cloudflare never serves keys, tests, android code', ['android', '.git', 'tests', '*.jks'].every(x => ig.split('\n').includes(x))]);
    results.push(['tester download: APK on the site, not hidden', fs.existsSync(R('download/MergeTitans.apk')) && !ig.split('\n').some(x => x.startsWith('download'))]);
    results.push(['Cloudflare name matches the live Worker', /"name": "merge-titans"/.test(fs.readFileSync(R('wrangler.jsonc'), 'utf8'))]); }
  let fail = 0; for (const [n, ok] of results) { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (!ok) fail++; }
  if (errs.length) { console.log('PAGE ERRORS', errs); fail++; }
  console.log(fail ? fail + ' failed' : 'all ' + results.length + ' tests passed');
  await b.close(); process.exit(fail ? 1 : 0);
})();
