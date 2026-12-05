(() => {
  const KEY = 'snakes.v1';
  const COLS = ['#ff6b6b', '#4dabf7', '#ffe066', '#51cf66'];
  const B = window.Board;
  const $ = id => document.getElementById(id);
  const fresh = () => ({n: 2, names: ['Red', 'Blue', 'Yellow', 'Green'], bounce: true, pos: [0, 0, 0, 0], turn: 0, winner: -1, last: 0, msg: ''});
  let st = fresh();
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  let vpos = st.pos.slice(), anim = null, busy = false;
  const name = i => st.names[i] || 'Player ' + (i + 1);

  // ---- drawing ----
  const OFF = [[-.2, -.08], [.2, -.08], [-.2, .24], [.2, .24]];
  const render = () => {
    const S = B.size(), toks = [], groups = {};
    for (let i = 0; i < st.n; i++) (groups[Math.max(1, vpos[i])] ||= []).push(i);
    for (const sq in groups) {
      const g = groups[sq], [cx, cy] = B.center(+sq);
      g.forEach((i, k) => {
        const o = g.length > 1 ? OFF[k] : [0, .08];
        toks.push({x: cx + o[0] * S, y: cy + o[1] * S, col: COLS[i], label: i + 1, active: i === st.turn && st.winner < 0, i});
      });
    }
    if (anim) { const t = toks.find(t => t.i === anim.i); t.x = anim.x; t.y = anim.y; t.active = true; }
    toks.sort((a, b) => a.active - b.active);
    B.draw(toks);
  };

  const PIPS = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]};
  const die = $('die'), big = $('big');
  die.innerHTML = big.innerHTML = '<i></i>'.repeat(9);
  const pips = (el, v) => [...el.children].forEach((p, k) => p.classList.toggle('on', (PIPS[v] || []).includes(k)));
  const face = v => pips(die, v);
  const rnd = () => 1 + Math.floor(Math.random() * 6);
  // A big die tumbles in over the board and lands on v.
  const throwDie = async v => {
    const w = big.parentElement.clientWidth / 2, h = big.parentElement.clientHeight / 2;
    const tf = (x, y, r, sx = 1, sy = 1) => ({transform: `translate(${x * w}px,${y * h}px) rotate(${r}deg) scale(${sx},${sy})`, opacity: 1});
    const kf = [tf(-.9, .9, -400, .6, .6), tf(-.45, -.1, -250, .9, .9), tf(-.2, .25, -120, 1.12, .85),
      tf(.12, -.08, -40, 1, 1), tf(.05, .08, -8, 1.06, .94), tf(0, 0, 0)];
    [0, .3, .52, .72, .86, 1].forEach((o, n) => kf[n].offset = o);
    const run = big.animate(kf, {duration: 900, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards'});
    let t = 40;
    while (t < 780) { const f = rnd(); pips(big, f); face(f); await sleep(t); t *= 1.28; }
    pips(big, v); face(v);
    await run.finished;
    await sleep(380);
    await big.animate([{opacity: 1, transform: 'scale(1)'}, {opacity: 0, transform: 'scale(.7)'}], {duration: 180, fill: 'forwards'}).finished;
    run.cancel();
  };

  const ui = () => {
    const bar = $('bar');
    bar.innerHTML = '';
    for (let i = 0; i < st.n; i++) {
      const c = document.createElement('div');
      c.className = 'chip';
      if (i === st.turn && st.winner < 0) c.style.borderColor = COLS[i];
      const b = document.createElement('b'), dot = document.createElement('i'), s = document.createElement('span');
      dot.style.background = COLS[i];
      b.append(dot, name(i));
      s.textContent = vpos[i] ? vpos[i] : 'Start';
      c.append(b, s); bar.append(c);
    }
    $('msg').textContent = st.msg;
    const r = $('roll');
    r.disabled = busy;
    if (st.winner >= 0) { r.style.background = 'var(--a)'; $('rl').textContent = 'New game'; }
    else {
      r.style.background = COLS[st.turn];
      $('rl').textContent = st.n > 1 ? name(st.turn) + ' · Roll' : 'Roll';
    }
    face(st.last || 1);
    render();
  };

  // ---- animation ----
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const tween = (ms, fn) => new Promise(done => {
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / ms);
      fn(t); render();
      t < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
  const hop = async (i, a, b) => {
    const [x1, y1] = B.center(Math.max(1, a)), [x2, y2] = B.center(b), S = B.size();
    await tween(150, t => { anim = {i, x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + S * .08 - Math.sin(Math.PI * t) * S * .3}; });
    vpos[i] = b;
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);

  // ---- rules ----
  const plan = (from, roll) => {
    let to = from + roll, path = [];
    if (to > 100 && !st.bounce) return {path, end: from, stuck: true};
    for (let s = from + 1; s <= Math.min(to, 100); s++) path.push(s);
    let bounced = false;
    if (to > 100) { bounced = true; for (let s = 99; s >= 200 - to; s--) path.push(s); to = 200 - to; }
    const jump = B.LADDERS[to] || B.SNAKES[to] || 0;
    return {path, land: to, end: jump || to, jump, ladder: !!B.LADDERS[to], bounced};
  };

  const roll = async () => {
    if (busy) return;
    if (st.winner >= 0) return reset();
    busy = true; $('roll').disabled = true;
    const i = st.turn, v = rnd();
    await throwDie(v);
    const p = plan(st.pos[i], v), who = name(i);
    let msg = `${who} rolled ${v}.`;
    if (p.stuck) msg += ` Needs exactly ${100 - st.pos[i]} to win.`;
    else {
      if (p.bounced) msg += ` Bounced back to ${p.land}.`;
      if (p.jump) msg += p.ladder ? ` Ladder! ${p.land} → ${p.jump}` : ` Snake! ${p.land} → ${p.jump}`;
    }
    if (p.end === 100) msg += ' Reached 100!';
    // Commit first, so closing the app mid-move keeps the result.
    st.pos[i] = p.end; st.last = v; st.msg = msg;
    if (p.end === 100) st.winner = i; else st.turn = (i + 1) % st.n;
    save();
    $('msg').textContent = '';
    // Animate with the mover still highlighted.
    const shown = st.turn; st.turn = i;
    for (const s of p.path) await hop(i, vpos[i], s);
    if (p.jump) {
      await sleep(180);
      const S = B.size();
      if (p.ladder) {
        const [x1, y1] = B.center(p.land), [x2, y2] = B.center(p.jump);
        await tween(650, t => { const e = ease(t); anim = {i, x: x1 + (x2 - x1) * e, y: y1 + (y2 - y1) * e + S * .08}; });
      } else {
        const pts = B.snakePts(p.land, p.jump);
        await tween(850, t => { const e = ease(t) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(e)), f = e - k;
          anim = {i, x: pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y: pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f + S * .08}; });
      }
      vpos[i] = p.jump;
    }
    if (p.stuck) await sleep(250);
    anim = null; st.turn = shown; busy = false;
    ui();
    if (st.winner >= 0) { await sleep(300); $('wt').textContent = `${who} wins!`; $('win').classList.add('on'); }
  };

  const reset = () => {
    Object.assign(st, {pos: [0, 0, 0, 0], turn: 0, winner: -1, last: 0, msg: 'New game. ' + (st.n > 1 ? name(0) + ' goes first.' : '')});
    vpos = st.pos.slice(); anim = null; busy = false;
    save(); ui();
  };

  // ---- settings ----
  const sheet = $('set');
  const fillSet = () => {
    const np = $('np');
    np.innerHTML = '';
    for (let k = 1; k <= 4; k++) {
      const b = document.createElement('button');
      b.textContent = k; b.className = k === st.n ? 'on' : '';
      b.onclick = () => { if (k !== st.n && !busy) { st.n = k; reset(); fillSet(); } };
      np.append(b);
    }
    const nm = $('names');
    nm.innerHTML = '';
    for (let k = 0; k < st.n; k++) {
      const inp = document.createElement('input');
      inp.value = st.names[k]; inp.maxLength = 12; inp.style.borderColor = COLS[k];
      inp.oninput = () => { st.names[k] = inp.value.trim(); save(); ui(); };
      nm.append(inp);
    }
    $('bounce').classList.toggle('on', st.bounce);
    $('bdesc').textContent = st.bounce ? 'Overshoot 100 and you bounce back' : 'Overshoot 100 and you stay put';
  };
  let armed = 0;
  $('new').onclick = e => {
    const b = e.currentTarget;
    if (Date.now() - armed < 3000) { armed = 0; b.textContent = 'New game'; reset(); sheet.classList.remove('on'); return; }
    armed = Date.now(); b.textContent = 'Tap again to restart';
    setTimeout(() => { if (Date.now() - armed >= 2900) b.textContent = 'New game'; }, 3000);
  };
  $('bounce').onclick = () => { st.bounce = !st.bounce; save(); fillSet(); };
  $('gear').onclick = () => { fillSet(); armed = 0; $('new').textContent = 'New game'; sheet.classList.add('on'); };
  $('done').onclick = () => sheet.classList.remove('on');
  sheet.onclick = e => { if (e.target === sheet) sheet.classList.remove('on'); };
  $('again').onclick = () => { $('win').classList.remove('on'); reset(); };
  $('look').onclick = () => $('win').classList.remove('on');
  $('roll').onclick = roll;

  addEventListener('resize', () => { B.resize(); render(); });
  B.resize(); ui();
  if (st.winner >= 0) { $('wt').textContent = `${name(st.winner)} wins!`; $('win').classList.add('on'); }

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
