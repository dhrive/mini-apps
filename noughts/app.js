(() => {
const KEY = 'noughts.v1';
const COLORS = ['#ff6b6b','#ff922b','#ffd43b','#51cf66','#22b8cf','#4dabf7','#cc5de8','#f06595'];
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const DEF = { names: ['Player 1', 'Player 2'], colors: ['#ff6b6b', '#4dabf7'], mode: '2p', level: 1,
  score: [0, 0, 0], board: Array(9).fill(null), turn: 0, starter: 0 };
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = Object.assign({}, DEF); }
if (!Array.isArray(S.board) || S.board.length !== 9) S.board = Array(9).fill(null);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = id => document.getElementById(id);
const SHAPE = ['<path d="M27 27L73 73M73 27L27 73" pathLength="1"/>',
  '<circle cx="50" cy="50" r="25" pathLength="1" transform="rotate(-90 50 50)"/>'];
const mark = (p, anim) => `<svg viewBox="0 0 100 100" class="mk p${p}${anim ? ' draw' : ''}">${SHAPE[p]}</svg>`;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cpu = () => S.mode === 'cpu';
const name = p => (S.names[p] || '').trim() || (p ? 'Player 2' : 'Player 1');

function result(b) {
  for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { p: b[l[0]], line: l };
  return b.every(v => v !== null) ? { p: -1 } : null;
}

// ---- Computer ----
function minimax(b, p, d) {
  const r = result(b);
  if (r) return r.p === 1 ? 10 - d : r.p === 0 ? d - 10 : 0;
  let best = p ? -99 : 99;
  for (let i = 0; i < 9; i++) if (b[i] === null) {
    b[i] = p; const v = minimax(b, 1 - p, d + 1); b[i] = null;
    best = p ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}
const rnd = a => a[Math.random() * a.length | 0];
function perfect(b) {
  let bv = -99, opts = [];
  for (let i = 0; i < 9; i++) if (b[i] === null) {
    b[i] = 1; const v = minimax(b, 0, 1); b[i] = null;
    if (v > bv) { bv = v; opts = [i]; } else if (v === bv) opts.push(i);
  }
  return rnd(opts);
}
function pick() {
  const b = S.board.slice(), empty = [];
  b.forEach((v, i) => { if (v === null) empty.push(i); });
  if (S.level == 2) return perfect(b);
  if (S.level == 0) return Math.random() < .2 ? perfect(b) : rnd(empty);
  for (const p of [1, 0]) for (const i of empty) {   // win, else block
    b[i] = p; const r = result(b); b[i] = null;
    if (r && r.p === p) return i;
  }
  return b[4] === null && Math.random() < .6 ? 4 : rnd(empty);
}

// ---- Board ----
const board = $('board'), cells = [];
for (let i = 0; i < 9; i++) {
  const c = document.createElement('button');
  c.className = 'cell'; c.setAttribute('aria-label', 'Square ' + (i + 1));
  c.onclick = () => tap(i);
  board.append(c); cells.push(c);
}
const wl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
wl.id = 'wl'; board.append(wl);

let over = result(S.board), timer = null, armed = null, shown = '';

function fit() {
  const w = $('wrap'), s = Math.min(w.clientWidth, w.clientHeight, 520);
  board.style.width = board.style.height = s + 'px';
  if (over && over.line) drawLine(false);
}

function drawLine(anim) {
  const [a, , c] = over.line.map(i => cells[i]);
  const W = board.clientWidth, cx = e => e.offsetLeft + e.offsetWidth / 2, cy = e => e.offsetTop + e.offsetHeight / 2;
  let x1 = cx(a), y1 = cy(a), x2 = cx(c), y2 = cy(c);
  const ex = (x2 - x1) * .17, ey = (y2 - y1) * .17;
  wl.setAttribute('viewBox', `0 0 ${W} ${W}`);
  wl.style.setProperty('--c', `var(--${over.p ? 'o' : 'x'})`);
  wl.innerHTML = `<line x1="${x1 - ex}" y1="${y1 - ey}" x2="${x2 + ex}" y2="${y2 + ey}" pathLength="1" stroke="var(--c)"${anim ? '' : ' style="animation:none;stroke-dashoffset:0"'}/>`;
}

function render(anim) {
  const r = document.documentElement.style;
  r.setProperty('--x', S.colors[0]); r.setProperty('--o', S.colors[1]);
  for (const p of [0, 1]) {
    const c = $('c' + p);
    c.querySelector('.n').textContent = name(p);
    c.querySelector('.s').textContent = S.score[p];
    c.classList.toggle('on', !over && S.turn === p);
  }
  $('dd').textContent = S.score[2];
  S.board.forEach((v, i) => {
    const c = cells[i], key = v === null ? '' : String(v);
    if (c.dataset.v !== key) { c.innerHTML = v === null ? '' : mark(v, anim); c.dataset.v = key; }
    const win = over && over.line && over.line.includes(i);
    c.classList.toggle('win', !!win);
    c.classList.toggle('dim', !!(over && over.line && !win));
    c.style.setProperty('--c', v === null ? '' : `var(--${v ? 'o' : 'x'})`);
  });
  board.classList.toggle('drawn', !!(over && over.p === -1 && anim));
  if (over && over.line) drawLine(anim); else wl.innerHTML = '';

  const st = document.body, msg = $('msg'), sub = $('sub');
  let m, s = '', col = 'var(--muted)';
  if (over) {
    if (over.p === -1) { m = 'Draw!'; s = 'Nobody wins this one'; col = 'var(--text)'; }
    else {
      const w = over.p, l = 1 - w;
      col = `var(--${w ? 'o' : 'x'})`;
      if (cpu()) { m = w === 0 ? 'You win!' : 'You lose!'; s = w === 0 ? esc(name(1)) + ' loses' : esc(name(1)) + ' wins'; }
      else { m = esc(name(w)) + ' wins!'; s = esc(name(l)) + ' loses'; }
    }
  } else {
    const p = S.turn; col = `var(--${p ? 'o' : 'x'})`;
    m = cpu() ? (p ? `<b>${esc(name(1))}</b> is thinking…` : 'Your turn') : `<b>${esc(name(p))}</b>’s turn`;
  }
  const key = m + s + !!over;
  if (key !== shown) {
    st.classList.remove('res'); void msg.offsetWidth;
    msg.innerHTML = m; sub.innerHTML = s;
    st.classList.toggle('res', !!over); shown = key;
  }
  st.style.setProperty('--c', col);
  disarm($('again'), over ? 'Play again' : 'New round');
}

function tap(i) {
  if (over) return next();
  if (S.board[i] !== null || (cpu() && S.turn === 1)) return;
  place(i);
}

function place(i) {
  S.board[i] = S.turn;
  over = result(S.board);
  if (over) S.score[over.p === -1 ? 2 : over.p]++;
  else S.turn = 1 - S.turn;
  save(); render(true); think();
  if (navigator.vibrate) navigator.vibrate(over ? [30, 40, 60] : 12);
}

function think() {
  clearTimeout(timer);
  if (!over && cpu() && S.turn === 1) timer = setTimeout(() => place(pick()), 550);
}

function next() {
  clearTimeout(timer);
  S.board = Array(9).fill(null);
  S.starter = 1 - S.starter; S.turn = S.starter;
  over = null; save(); render(true); think();
}

// Tap-again confirmation
function disarm(b, label) { b.classList.remove('warn'); b.textContent = label; if (armed && armed.b === b) { clearTimeout(armed.t); armed = null; } }
function confirmTap(b, label, warn, fn) {
  if (armed && armed.b === b) { disarm(b, label); return fn(); }
  if (armed) disarm(armed.b, armed.label);
  b.classList.add('warn'); b.textContent = warn;
  armed = { b, label, t: setTimeout(() => disarm(b, label), 3000) };
}
$('again').onclick = e => {
  if (over || S.board.every(v => v === null)) return next();
  confirmTap(e.currentTarget, 'New round', 'Tap again to restart', next);
};

// ---- Settings ----
const sheet = $('sheet');
function seg(id, val) { $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v == val)); }
function fillSheet() {
  seg('mode', S.mode); seg('lvl', S.level);
  $('lvlBox').classList.toggle('hide', !cpu());
  for (const p of [0, 1]) {
    $('n' + p).value = S.names[p];
    $('n' + p).placeholder = p ? (cpu() ? 'Computer' : 'Player 2') : 'Player 1';
    const sw = $('s' + p); sw.innerHTML = '';
    COLORS.forEach(c => {
      const b = document.createElement('button');
      b.style.background = c; b.setAttribute('aria-label', 'Colour ' + c);
      b.className = c === S.colors[p] ? 'on' : c === S.colors[1 - p] ? 'off' : '';
      b.onclick = () => {
        if (c === S.colors[1 - p]) S.colors[1 - p] = S.colors[p];   // swap if taken
        S.colors[p] = c; save(); fillSheet(); render(false);
      };
      sw.append(b);
    });
  }
}
$('gear').onclick = () => { clearTimeout(timer); fillSheet(); disarm($('reset'), 'Reset scores'); sheet.classList.add('open'); };
const close = () => { sheet.classList.remove('open'); document.activeElement && document.activeElement.blur(); render(false); think(); };
$('done').onclick = close;
sheet.onclick = e => { if (e.target === sheet) close(); };
for (const p of [0, 1]) $('n' + p).oninput = e => { S.names[p] = e.target.value; save(); render(false); };
$('mode').onclick = e => {
  const v = e.target.dataset && e.target.dataset.v; if (!v || v === S.mode) return;
  S.mode = v;
  if (v === 'cpu' && S.names[1] === 'Player 2') S.names[1] = 'Computer';
  if (v === '2p' && S.names[1] === 'Computer') S.names[1] = 'Player 2';
  if (v === 'cpu' && S.names[0] === 'Player 1') S.names[0] = 'You';
  if (v === '2p' && S.names[0] === 'You') S.names[0] = 'Player 1';
  S.score = [0, 0, 0]; save(); fillSheet(); render(false);
};
$('lvl').onclick = e => {
  const v = e.target.dataset && e.target.dataset.v; if (v == null) return;
  S.level = +v; save(); seg('lvl', S.level);
};
$('reset').onclick = e => confirmTap(e.currentTarget, 'Reset scores', 'Tap again to reset', () => {
  S.score = [0, 0, 0]; save(); render(false);
});

addEventListener('resize', fit);
fit(); render(false); think();
})();
