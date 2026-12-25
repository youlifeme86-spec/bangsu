// 땅따먹기 화면: 내 움직임은 바로 보여 주고, 땅과 하트는 방장 기기의 판정을 따른다.
import { N, DIR, at, inside, claim, readGrid, readState } from './sim.js?v=8';
import { CELL, COLORS, INK, LAND, dotPx, grass, mk, put, putHead, shadow, tile, trailBlock, word } from './art.js?v=8';
const SPEED = 7;

export class Game {
  constructor({ canvas, mini, tags, net, send, onEvent }) {
    Object.assign(this, { cv: canvas, mini, tags, names: new Map(), net, send, onEvent }); this.g = canvas.getContext('2d');
    this.owner = new Uint8Array(N * N); this.snaps = []; this.roster = []; this.me = null; this.bits = []; this.pending = []; this.cam = null; this.queue = [];
    this.base = this.meadow(); this.land = mk(N * CELL + 8, N * CELL + 8); this.miniLand = mk(N, N); this.drawn = new Uint8Array(N * N).fill(255);
    const c = canvas; let a = null;
    c.onpointerdown = e => { a = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => { if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; if (Math.hypot(dx, dy) < 16) return; this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); a = [e.clientX, e.clientY]; };
    c.onpointerup = c.onpointercancel = () => { a = null; };
  }
  reset(start, end) { this.start = start; this.end = end; this.snaps = []; this.roster = []; this.me = null; this.pending = []; this.cam = null; this.owner.fill(0); this.tags.textContent = ''; this.names.clear(); this.bits = []; this.last = null; this.paintLand(); }
  setRoster(list) { this.roster = list; this.my = list.find(r => r.uid === this.net.uid); }
  row(i) { return this.last?.p.find(p => p.i === i); }

  turn(d) {
    const m = this.me; if (!m || m.dead) return; const prev = this.queue.at(-1) ?? (m.moving ? m.d : -1);
    if (d === prev || (m.moving && d === (prev + 2) % 4 && m.tr.length)) return;
    if (!m.moving) { m.d = d; m.moving = true; m.prog = 0; this.queue = []; if (!inside(m.x + DIR[d][0], m.y + DIR[d][1])) m.moving = false; } else if (this.queue.length < 2) this.queue.push(d);
  }
  onState(s) {
    const o = readState(s), prev = this.last; if (prev && o.t < prev.t) return;
    this.last = o; this.snaps.push(o); if (this.snaps.length > 12) this.snaps.shift();
    if (!this.my) return; const r = this.row(this.my.i), old = prev?.p.find(p => p.i === this.my.i); if (!r) return;
    if (!this.me || this.me.life !== r.life) { this.me = { x: r.x, y: r.y, d: r.d, life: r.life, steps: r.steps, hist: '', tr: r.tr, prog: 0, moving: false }; this.queue = []; this.pending = []; if (old) this.onEvent('back'); }
    if (r.out && !this.me.dead) { this.me.dead = true; this.me.moving = false; this.me.tr = []; this.burst(this.me.x, this.me.y, '#b13e53', 26); this.onEvent('hurt', r); }
    if (old && r.kills > old.kills) this.onEvent('kill');
    if (old && r.hearts > old.hearts && r.life === old.life) this.onEvent('heart');
    if (o.b && !prev?.b && prev) this.onEvent('boss');
  }
  onGrid(s) {
    const o = JSON.parse(s); this.owner = readGrid(o.g); const m = this.me;
    if (m) { const ack = o.a[this.my.i]; this.pending = this.pending.filter(p => ack && p.life === ack[0] && p.step > ack[1]); for (const p of this.pending) for (const c of p.cells) this.owner[c] = this.my.i; }
    this.paintLand();
  }
  walk(dt) {
    const m = this.me; if (!m || m.dead || !m.moving) return;
    m.prog += dt * SPEED * (this.my.buff === 'speed' ? 1.15 : 1);
    while (m.prog >= 1 && m.moving) {
      m.prog--; m.x += DIR[m.d][0]; m.y += DIR[m.d][1]; m.steps++; m.hist = (m.hist + m.d).slice(-40);
      const c = at(m.x, m.y);
      if (this.owner[c] === this.my.i) { if (m.tr.length) { const got = claim(this.owner, this.my.i, m.tr); this.pending.push({ life: m.life, step: m.steps, cells: got }); m.tr = []; this.paintLand(); this.burst(m.x, m.y, COLORS[this.my.i - 1], 18); this.bloom(got); this.onEvent('claim', got.length / (N * N)); } }
      else if (!m.tr.includes(c)) m.tr.push(c);
      while (this.queue.length) { const d = this.queue.shift(); if (inside(m.x + DIR[d][0], m.y + DIR[d][1]) && !(d === (m.d + 2) % 4 && m.tr.length)) { m.d = d; break; } }
      if (!inside(m.x + DIR[m.d][0], m.y + DIR[m.d][1])) { m.moving = false; m.prog = 0; }
      this.send(`${m.life}|${m.steps}|${m.hist}`);
    }
  }
  burst(x, y, color, n) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = 2 + Math.random() * 6; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.9, c: k % 3 ? color : '#f4f4f4' }); } }

  meadow() { // 늦잠군단이 재워 버린 풀밭
    const S = N * CELL, c = mk(S, S), g = c.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) grass(g, x * CELL, y * CELL, x, y);
    g.fillStyle = '#7dbb55'; for (let k = 0; k < 60; k++) { const x = Math.round((k * .618 % 1) * S), y = Math.round((k * .755 % 1) * S); for (const [a, b] of [[x, y], [x + 8, y - 7]]) { g.fillRect(a, b - 5, 5, 1); g.fillRect(a, b - 1, 5, 1); for (let q = 0; q < 3; q++) g.fillRect(a + 3 - q, b - 4 + q, 1, 1); } } return c;
  }
  paintLand() { // 바뀐 칸과 그 둘레만 다시 그린다
    const g = this.land.getContext('2d'), o = this.owner, was = this.drawn, todo = new Set(); let any = false;
    for (let c = 0; c < N * N; c++) if (o[c] !== was[c]) { any = true; const x = c % N; todo.add(c); if (x) todo.add(c - 1); if (x < N - 1) todo.add(c + 1); if (c + N < N * N) todo.add(c + N); }
    if (!any) return; was.set(o);
    for (const c of todo) { const x = c % N, y = (c / N) | 0, X = x * CELL, Y = y * CELL, i = o[c], up = y ? o[c - N] : 0; g.clearRect(X, Y, CELL, CELL);
      if (!i) { if (up) { g.fillStyle = LAND[(up - 1) % 12][1]; g.fillRect(X, Y, CELL, 4); g.fillStyle = INK; g.fillRect(X, Y + 4, CELL, 1); } continue; }
      g.drawImage(tile(i, (x + y) % 2), X, Y); g.fillStyle = INK; if (up !== i) g.fillRect(X, Y, CELL, 1); if (!x || o[c - 1] !== i) g.fillRect(X, Y, 1, CELL); if (x === N - 1 || o[c + 1] !== i) g.fillRect(X + 13, Y, 1, CELL); }
    const m = this.miniLand.getContext('2d'), im = m.createImageData(N, N); for (let c = 0; c < N * N; c++) { const h = o[c] ? COLORS[(o[c] - 1) % 12] : '#c4e78d'; for (let k = 0; k < 3; k++) im.data[c * 4 + k] = parseInt(h.slice(1 + k * 2, 3 + k * 2), 16); im.data[c * 4 + 3] = 255; } m.putImageData(im, 0, 0);
  }

  tag(p, r, x, y) { // 이름표는 그림에 섞지 않고 글자 그대로 위에 얹는다
    let e = this.names.get(p.i); if (!e) { e = document.createElement('b'); this.tags.append(e); this.names.set(p.i, e); } const q = devicePixelRatio || 1;
    if (e.textContent !== r.name) { e.textContent = r.name; e.className = p.me ? 'mine' : r.bot ? 'bot' : ''; e.half = e.offsetWidth / 2; } e.hidden = false; if (!e.half) e.half = e.offsetWidth / 2; e.style.transform = `translate(${Math.round((x - e.half) * q) / q}px,${Math.round((y - 24) * q) / q}px)`;
  }
  bloom(cells) { for (let k = 0; k < Math.min(16, cells.length); k++) { const c = cells[(Math.random() * cells.length) | 0]; this.bits.push({ x: c % N, y: (c / N) | 0, vx: 0, vy: 0, t: 1.1 + Math.random() * .5, snow: true }); } } // 새 땅에 눈꽃이 핀다
  frame(dt) { // 화면보다 작은 도트판에 그리고 CSS로 키운다. 짧은 쪽에 땅 24칸쯤이 보이는 크기
    const cv = this.cv, g = this.g, VW = cv.parentNode.clientWidth, VH = cv.parentNode.clientHeight; if (!VW) return; const D = dotPx(Math.max(1.3, Math.min(VW, VH) / 336), Math.min(VW, VH) > 440), W = Math.ceil(VW / D), H = Math.ceil(VH / D);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = W * D + 'px'; cv.style.height = H * D + 'px'; }
    const now = this.net.now(); if (now >= this.start && now < this.end) this.walk(dt);
    const s = CELL, m = this.me, mine = m && { x: m.x + (m.moving ? DIR[m.d][0] * m.prog : 0), y: m.y + (m.moving ? DIR[m.d][1] * m.prog : 0) };
    const to = mine || { x: N / 2, y: N / 2 }; this.cam ??= { ...to }; const k = 1 - Math.exp(-dt * 9); this.cam.x += (to.x - this.cam.x) * k; this.cam.y += (to.y - this.cam.y) * k;
    const lim = (v, half) => { const e = half * 0.62; return N * s > half * 2 ? Math.max(e / s, Math.min(N - 1 - e / s, v)) : v; }; const cx = lim(this.cam.x, W / 2), cy = lim(this.cam.y, H / 2);
    const ox = Math.round(W / 2 - (cx + 0.5) * s), oy = Math.round(H / 2 - (cy + 0.5) * s), px = x => ox + (x + 0.5) * s, py = y => oy + (y + 0.5) * s, T = performance.now();
    g.imageSmoothingEnabled = false; g.fillStyle = '#5cb8f7'; g.fillRect(0, 0, W, H); g.fillStyle = '#e3f4ff'; for (let k = 0; k < 40; k++) g.fillRect(((k * .618 % 1) * W + ox * .6 % W + W) % W, ((k * .755 % 1) * H + oy * .6 % H + H) % H, 9, 1); // 지도 밖은 물결
    g.fillStyle = '#8a4836'; g.fillRect(ox - 4, oy - 4, N * s + 8, N * s + 16); g.fillStyle = '#6fb04a'; g.fillRect(ox - 4, oy - 4, N * s + 8, N * s + 8); g.fillStyle = INK; g.fillRect(ox - 1, oy - 1, N * s + 2, N * s + 2); g.drawImage(this.base, ox, oy); g.drawImage(this.land, ox, oy);

    const rt = now - 200; let A = this.snaps[0], B = A; for (const q of this.snaps) { if (q.t <= rt) A = q; B = q; if (q.t > rt) break; }
    const f = A && B && B.t > A.t ? Math.max(0, Math.min(1, (rt - A.t) / (B.t - A.t))) : 1, list = [];
    if (A) for (const b of B.p) { if (this.my && b.i === this.my.i) continue; const a = A.p.find(q => q.i === b.i), same = a && a.life === b.life; if (b.out || !b.life) continue;
      const x = same ? a.x + (b.x - a.x) * f : b.x, y = same ? a.y + (b.y - a.y) * f : b.y; list.push({ i: b.i, x, y, d: b.d, go: same && (a.x !== b.x || a.y !== b.y), tr: (same ? a : b).tr, safe: b.safe > now }); }
    if (mine && !m.dead) list.push({ i: this.my.i, x: mine.x, y: mine.y, d: m.d, go: m.moving, tr: m.tr, safe: (this.row(this.my.i)?.safe || 0) > now, me: true });
    for (const p of list) { if (!p.tr.length) continue; g.fillStyle = INK; const pts = p.tr.map(q => [px(q % N), py((q / N) | 0)]); pts.push([px(p.x), py(p.y)]); for (const [x, y] of pts) g.fillRect(Math.round(x) - 7, Math.round(y) - 7, 14, 14); for (const [x, y] of pts) trailBlock(g, p.i, x, y); }
    list.sort((a, b) => a.y - b.y || !!a.me - !!b.me); this.look ??= {}; const tagged = new Set();
    for (const p of list) { const r = this.roster.find(r => r.i === p.i); if (!r) continue; const x = px(p.x), y = py(p.y) + 6; if (x < -30 || y < -10 || x > W + 30 || y > H + 50) continue; if (p.d === 1) this.look[p.i] = false; if (p.d === 3) this.look[p.i] = true;
      const q = Math.floor(T / 160 + p.i) % 2, show = !p.safe || Math.floor(T / 90) % 3, up = p.go && q ? 1 : 0;
      if (r.bot) { shadow(g, x, y, 10); if (show) put(g, r.char, x, y, { f: p.go ? q : 0, flip: this.look[p.i] }); } else if (show) putHead(g, r.char, x, y + 6 - up, this.look[p.i]); // 대원은 얼굴만 선 끝에 얹는다
      const top = y - (r.bot ? 41 : r.char === 'rabbit' ? 24 : 20); if (p.me) { const b = Math.floor(T / 250) % 2; const ay = Math.round(top - 28 / D - 10 + b); g.globalAlpha = 1; for (let k = 0; k < 7; k++) { g.fillStyle = INK; g.fillRect(x - 7 + k, ay + k, 15 - k * 2, 2); } for (let k = 0; k < 6; k++) { g.fillStyle = '#ffd84f'; g.fillRect(x - 5 + k, ay + 1 + k, 11 - k * 2, 1); } }
      tagged.add(p.i); this.tag(p, r, x * D, top * D); }
    for (const [i, e] of this.names) if (!tagged.has(i)) e.hidden = true;
    const bs = B?.b; if (bs) { const a = A.b || bs, x = px(a[0] + (bs[0] - a[0]) * f), y = py(a[1] + (bs[1] - a[1]) * f) + 20; shadow(g, x, y, 17); put(g, 'clock', x + (Math.floor(T / 50) % 2), y, { f: [0, 1, 0, 2][Math.floor(T / 180) % 4] }); }
    for (const b of this.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.snow) { const X = Math.round(px(b.x)), Y = Math.round(py(b.y)), a = b.t > .9 || b.t < .25 ? 1 : 3; g.fillStyle = '#ffffff'; g.fillRect(X - a, Y, a * 2 + 1, 1); g.fillRect(X, Y - a, 1, a * 2 + 1); if (a > 1) { g.fillRect(X - 2, Y - 2, 1, 1); g.fillRect(X + 2, Y - 2, 1, 1); g.fillRect(X - 2, Y + 2, 1, 1); g.fillRect(X + 2, Y + 2, 1, 1); } continue; } b.vy += 9 * dt; const z = b.t > .5 ? 4 : b.t > .2 ? 3 : 2; g.fillStyle = b.c; g.fillRect(Math.round(px(b.x)), Math.round(py(b.y)), z, z); } this.bits = this.bits.filter(b => b.t > 0);
    const M = this.mini.getContext('2d'), z = this.mini.width; M.imageSmoothingEnabled = false; M.drawImage(this.miniLand, 0, 0, z, z); for (const p of list) if (p.me || !this.roster.find(r => r.i === p.i)?.bot) { const q = p.me ? 10 : 7, X = Math.round(p.x / N * z), Y = Math.round(p.y / N * z); M.fillStyle = INK; M.fillRect(X - q / 2 - 2, Y - q / 2 - 2, q + 4, q + 4); M.fillStyle = p.me ? '#ff7d5c' : '#fffaec'; M.fillRect(X - q / 2, Y - q / 2, q, q); }
    if (bs) { M.fillStyle = '#b13e53'; M.fillRect(bs[0] / N * z - 7, bs[1] / N * z - 7, 14, 14); }
  }
}
