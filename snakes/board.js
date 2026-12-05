// Board layout and drawing. Exposes window.Board.
(() => {
  const LADDERS = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100};
  const SNAKES = {16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78};
  const SNAKE_COL = ['#f06595', '#845ef7', '#20c997', '#ff922b', '#e64980'];
  const cv = document.getElementById('board');
  const ctx = cv.getContext('2d');
  let S = 30, W = 300, bg = null;

  const center = n => {
    const r = Math.floor((n - 1) / 10);
    let c = (n - 1) % 10;
    if (r % 2) c = 9 - c;
    return [c * S + S / 2, (9 - r) * S + S / 2];
  };

  // Points along a snake from head (a) to tail (b), wavy and tapering.
  const snakePts = (a, b) => {
    const [x1, y1] = center(a), [x2, y2] = center(b);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len;
    const waves = Math.max(1, Math.round(len / (S * 2.2)));
    const amp = S * 0.32, pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, o = Math.sin(t * Math.PI * 2 * waves) * amp * Math.sin(t * Math.PI);
      pts.push([x1 + dx * t + nx * o, y1 + dy * t + ny * o]);
    }
    return pts;
  };

  const drawLadder = (g, a, b) => {
    const [x1, y1] = center(a), [x2, y2] = center(b);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const nx = -dy / len * S * 0.17, ny = dx / len * S * 0.17;
    g.lineCap = 'round';
    g.strokeStyle = '#ffd43b'; g.lineWidth = Math.max(2, S * 0.07);
    const rungs = Math.max(2, Math.floor(len / (S * 0.38)));
    for (let i = 1; i < rungs; i++) {
      const t = i / rungs, x = x1 + dx * t, y = y1 + dy * t;
      g.beginPath(); g.moveTo(x - nx, y - ny); g.lineTo(x + nx, y + ny); g.stroke();
    }
    g.strokeStyle = '#fab005'; g.lineWidth = Math.max(2.5, S * 0.09);
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(x1 + nx * s, y1 + ny * s); g.lineTo(x2 + nx * s, y2 + ny * s); g.stroke();
    }
  };

  const drawSnake = (g, a, b, col) => {
    const p = snakePts(a, b);
    g.lineCap = 'round'; g.strokeStyle = col;
    for (let i = 1; i < p.length; i++) {
      g.lineWidth = S * (0.26 - 0.18 * i / p.length);
      g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
    }
    const [hx, hy] = p[0], [px, py] = p[2];
    const ang = Math.atan2(hy - py, hx - px);
    g.save(); g.translate(hx, hy); g.rotate(ang);
    g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, S * 0.22, S * 0.17, 0, 0, 7); g.fill();
    g.fillStyle = '#fff';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(S * 0.06, s * S * 0.08, S * 0.05, 0, 7); g.fill(); }
    g.fillStyle = '#121219';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(S * 0.08, s * S * 0.08, S * 0.025, 0, 7); g.fill(); }
    g.restore();
  };

  const paintBg = dpr => {
    bg = document.createElement('canvas');
    bg.width = bg.height = Math.round(W * dpr);
    const g = bg.getContext('2d');
    g.scale(dpr, dpr);
    for (let n = 1; n <= 100; n++) {
      const [x, y] = center(n);
      g.fillStyle = (Math.floor(x / S) + Math.floor(y / S)) % 2 ? '#1d1d28' : '#262634';
      if (n === 100) g.fillStyle = '#2b3a2e';
      g.fillRect(x - S / 2, y - S / 2, S, S);
    }
    for (const a in LADDERS) drawLadder(g, +a, LADDERS[a]);
    let i = 0;
    for (const a in SNAKES) drawSnake(g, +a, SNAKES[a], SNAKE_COL[i++ % SNAKE_COL.length]);
    // Numbers on top so they stay readable.
    g.font = `700 ${Math.round(S * 0.27)}px -apple-system,system-ui,sans-serif`;
    g.textAlign = 'left'; g.textBaseline = 'top';
    g.lineWidth = 3; g.strokeStyle = '#121219'; g.fillStyle = '#b4b4c8';
    for (let n = 1; n <= 100; n++) {
      const [x, y] = center(n), tx = x - S / 2 + S * 0.08, ty = y - S / 2 + S * 0.07;
      g.strokeText(n, tx, ty); g.fillText(n, tx, ty);
    }
  };

  const resize = () => {
    const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight;
    W = Math.max(200, Math.floor(Math.min(w, h, 640) / 10) * 10);
    S = W / 10;
    const dpr = window.devicePixelRatio || 1;
    cv.width = cv.height = Math.round(W * dpr);
    cv.style.width = cv.style.height = W + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBg(dpr);
  };

  // tokens: [{x, y, col, label, active}] in board pixels.
  const draw = tokens => {
    ctx.clearRect(0, 0, W, W);
    ctx.drawImage(bg, 0, 0, W, W);
    for (const t of tokens) {
      const r = S * (t.active ? 0.27 : 0.23);
      ctx.fillStyle = '#0008';
      ctx.beginPath(); ctx.arc(t.x, t.y + S * 0.05, r, 0, 7); ctx.fill();
      ctx.fillStyle = t.col; ctx.strokeStyle = t.active ? '#fff' : '#121219';
      ctx.lineWidth = Math.max(2, S * 0.06);
      ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#121219';
      ctx.font = `800 ${Math.round(r * 1.1)}px -apple-system,system-ui,sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.label, t.x, t.y + 1);
    }
  };

  window.Board = {LADDERS, SNAKES, center, snakePts, resize, draw, size: () => S};
})();
