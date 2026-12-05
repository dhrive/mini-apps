{
const KEY = 'pause.v1';
const APPS = {
  instagram: ['Instagram', 'instagram://'], tiktok: ['TikTok', 'snssdk1233://'],
  x: ['X', 'twitter://'], twitter: ['X', 'twitter://'], youtube: ['YouTube', 'youtube://'],
  reddit: ['Reddit', 'reddit://'], facebook: ['Facebook', 'fb://'], snapchat: ['Snapchat', 'snapchat://'],
  threads: ['Threads', 'barcelona://'], linkedin: ['LinkedIn', 'linkedin://'], pinterest: ['Pinterest', 'pinterest://']
};
const SECS = [5, 10, 15, 20, 30], GRACE = [0, 1, 3, 5, 10, 15];
const $ = id => document.getElementById(id);
const S = { secs: 10, wait: 0, log: [], pass: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

const q = new URLSearchParams(location.search);
const label = k => (APPS[k] || [k ? k.replace(/(^|[ _-])\w/g, c => c.toUpperCase()) : 'Unknown'])[0];
let slug, name, scheme, test, cur = null, timer = null, gen = 0;
// Each countdown has its own id, so a stale one can never fire after you've answered.
const stop = () => { gen++; clearInterval(timer); };

function show(v) {
  document.querySelectorAll('.v').forEach(e => e.classList.toggle('on', e.id === v));
  $('top').style.display = v === 'vBreathe' ? 'none' : '';
}
const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const startOfDay = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };
const todayFor = a => S.log.filter(e => e.a === a && e.t >= startOfDay());

function goScreen(grace) {
  $('goT').textContent = grace ? 'Still in your window' : 'Go ahead';
  $('goP').textContent = grace ? 'You said yes a moment ago. Head back to ' + name + '.'
    : 'Enjoy ' + name + '. Set yourself a limit before you start.';
  const a = $('openA');
  // Runs the "Pause Pass" shortcut, which leaves a file so the automation lets this open through, then opens the app.
  a.href = test ? (scheme || '#') : 'shortcuts://x-callback-url/run-shortcut?name=Pause%20Pass&input=text&text='
    + encodeURIComponent(slug) + (scheme ? '&x-success=' + encodeURIComponent(scheme) : '');
  a.textContent = 'Open ' + name;
  show('vGo');
}

function decide(r) {
  stop();
  if (cur && !cur.r && !test) { cur.r = r; if (r === 'go') S.pass[slug] = Date.now(); save(); }
  if (r === 'go') return goScreen(false);
  const n = todayFor(slug).filter(e => e.r !== 'go').length;
  $('noP').textContent = test ? 'This was a practice run, so nothing was logged.' : 'That’s ' + n + (n === 1 ? ' time' : ' times') + ' you skipped ' + name + ' today.';
  show('vNo');
}

function breathe() {
  const last = S.log[S.log.length - 1];
  // Reopening within 30s without answering counts as the same reach.
  if (!test && last && last.a === slug && !last.r && Date.now() - last.t < 3e4) cur = last;
  else cur = { t: Date.now(), a: slug };
  if (!test && cur !== last) {
    S.log.push(cur);
    if (S.log.length > 3000) S.log = S.log.slice(-3000);
    save();
  }
  let left = S.secs, phase = 0;
  const orb = $('orb'), num = $('num'), cue = $('cue');
  const my = ++gen;
  const tick = () => {
    if (my !== gen) return;
    if (left <= 0) { stop(); return ask(); }
    num.textContent = left--;
    if (phase % 4 === 0) {
      const inhale = (phase / 4) % 2 === 0;
      orb.classList.toggle('in', inhale);
      cue.textContent = inhale ? 'Breathe in' : 'Breathe out';
    }
    phase++;
  };
  show('vBreathe');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (my !== gen) return;
    tick(); clearInterval(timer); timer = setInterval(tick, 1000);
  }));
}

function ask() {
  const n = todayFor(slug).length;
  $('askNote').textContent = test ? 'Practice run: this one won’t be logged.' : 'This is the ' + ord(n) + ' time you’ve reached for it today.';
  show('vAsk');
}

let range = 1;
function stats() {
  const from = range ? startOfDay() - (range - 1) * 864e5 : 0;
  const by = {};
  let R = 0, G = 0;
  S.log.forEach(e => {
    if (e.t < from) return;
    const b = by[e.a] = by[e.a] || { r: 0, g: 0 };
    b.r++; R++;
    if (e.r === 'go') { b.g++; G++; }
  });
  $('tR').textContent = R; $('tG').textContent = G; $('tN').textContent = R - G;
  const list = $('list');
  list.textContent = '';
  const keys = Object.keys(by).sort((a, b) => by[b].r - by[a].r);
  if (!keys.length) {
    const p = document.createElement('p');
    p.textContent = S.log.length ? 'Nothing in this period.' : 'No pauses yet. Set up a shortcut below, then open one of your apps.';
    list.appendChild(p);
  }
  keys.forEach(k => {
    const b = by[k], no = b.r - b.g, row = document.createElement('div');
    row.className = 'row';
    const t = document.createElement('b'); t.textContent = label(k);
    const s = document.createElement('span'); s.textContent = b.r + ' · ' + Math.round(no / b.r * 100) + '% backed out';
    const bar = document.createElement('div'); bar.className = 'bar';
    const i = document.createElement('i'); i.style.width = (no / b.r * 100) + '%';
    bar.appendChild(i); row.append(t, s, bar); list.appendChild(row);
  });
  show('vHome');
}

$('seg').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  range = +b.dataset.r;
  $('seg').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  stats();
};

function opts(el, list, key, fmt) {
  el.textContent = '';
  list.forEach(v => {
    const b = document.createElement('button');
    b.textContent = fmt(v); b.className = S[key] === v ? 'on' : '';
    b.onclick = () => { S[key] = v; save(); opts(el, list, key, fmt); };
    el.appendChild(b);
  });
}

let resetArmed = 0;
const sheet = (id, on) => $(id).classList.toggle('on', on);
$('setB').onclick = () => {
  opts($('oSecs'), SECS, 'secs', v => v);
  opts($('oGrace'), GRACE, 'wait', v => v ? v : 'Off');
  resetArmed = 0; $('resetB').textContent = 'Reset stats';
  sheet('setS', true);
};
$('resetB').onclick = () => {
  if (Date.now() - resetArmed < 3000) {
    S.log = []; S.pass = {}; save(); cur = null;
    $('resetB').textContent = 'Stats cleared';
    resetArmed = 0;
    if ($('vHome').classList.contains('on')) stats();
  } else { resetArmed = Date.now(); $('resetB').textContent = 'Tap again to reset'; }
};
$('statsB').onclick = () => { sheet('setS', false); stats(); };
$('helpB').onclick = () => sheet('helpS', true);
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on')));
document.querySelectorAll('.sheet').forEach(s => s.onclick = e => { if (e.target === s) s.classList.remove('on'); });
document.querySelectorAll('[data-no]').forEach(b => b.onclick = () => decide('no'));
document.querySelectorAll('[data-stats]').forEach(b => b.onclick = () => { if (test) location.hash = ''; else stats(); });
$('goB').onclick = () => decide('go');

function route() {
  stop();
  document.querySelectorAll('.sheet').forEach(s => s.classList.remove('on'));
  test = location.hash === '#try';
  slug = test ? 'instagram' : (q.get('app') || '').trim().toLowerCase().replace(/[^a-z0-9 _-]/g, '').slice(0, 30);
  [name, scheme] = APPS[slug] || [label(slug), q.get('open') || ''];
  document.querySelectorAll('.app').forEach(e => e.textContent = name);
  if (!slug) stats();
  else if (!test && S.wait && Date.now() - (S.pass[slug] || 0) < S.wait * 6e4) goScreen(true);
  else breathe();
}
addEventListener('hashchange', route);
// Safari reuses the tab when the shortcut opens the same URL again: start a full countdown whenever it comes back.
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); stop(); }
  else if (slug && hiddenAt) route();
});
addEventListener('pageshow', e => { if (e.persisted && slug) route(); });
// iOS freezes the page while Safari is in the background, so a gap between beats means we were away.
let beat = Date.now();
setInterval(() => {
  const now = Date.now();
  if (slug && now - beat > 2500) route();
  beat = now;
}, 250);
addEventListener('focus', () => { if (slug && Date.now() - beat > 2500) route(); });
document.querySelector('a[href="#try"]').onclick = () => { if (location.hash === '#try') setTimeout(route); };
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
}
