// 폴짝OX 화면: 내 움직임은 바로 보여 주고, 정답과 하트는 방장 기기의 판정을 따른다.
import { COLS, ROWS, Q_MS, CYCLE, side, slot, readOx } from './oxsim.js?v=4';
import { dotPx, isle, oxSign, plank, pond, put, R, shadow } from './art.js?v=4';
const HOP = 150, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 한 번 폴짝 뛰는 시간(ms)

export class Ox {
  constructor({ canvas, tags, quiz, net, send, onEvent }) {
    Object.assign(this, { cv: canvas, tags, quiz, net, send, onEvent, names: new Map() }); this.g = canvas.getContext('2d'); this.clear();
  }
  clear() { this.roster = []; this.my = null; this.last = null; this.board = null; this.k = -1; this.at = new Map(); this.me = null; this.bits = []; this.held = -1; this.queue = []; this.goal = null; this.resAt = 0; this.wet = new Set(); }
  reset(start, end) { this.clear(); this.start = start; this.end = end; this.tags.textContent = ''; this.names.clear(); }
  setRoster(list) { this.roster = list; this.my = list.find(r => r.uid === this.net.uid); }
  row(i) { return this.last?.p.find(p => p.i === i); }
  get clock() { const t = this.net.now() - this.start; return t < 0 ? { k: -1, left: Q_MS, pick: false } : { k: Math.floor(t / CYCLE), left: Math.max(0, Q_MS - t % CYCLE), pick: t % CYCLE < Q_MS && this.net.now() < this.end }; }

  onState(s) {
    const o = readOx(s), prev = this.last; if (prev && o.t < prev.t) return; this.last = o; const T = performance.now();
    for (const p of o.p) { let a = this.at.get(p.i); if (!a) { this.at.set(p.i, a = { x: p.x, y: p.y, fx: p.x, fy: p.y, t: 0 }); } if (this.my && p.i === this.my.i) continue; if (a.x !== p.x || a.y !== p.y) { const [x, y] = this.where(a, T); Object.assign(a, { fx: x, fy: y, x: p.x, y: p.y, t: T }); } }
    const r = this.my && this.row(this.my.i), old = r && prev?.p.find(p => p.i === r.i); if (!r) return;
    if (!this.me) this.me = this.at.get(r.i); if (old && r.hearts > old.hearts && old.hearts > 0) this.onEvent('oxheart');
    if (old && (r.ok > old.ok)) this.onEvent('right', r); else if (old && r.shield < old.shield) this.onEvent('shield', r); else if (old && r.hearts < old.hearts) this.onEvent(r.hearts ? 'wrong' : 'rest', r);
  }
  onGrid(s) {
    const o = JSON.parse(s), was = this.board; if (was && (o.k < was.k || (o.k === was.k && was.r && !o.r))) return; this.board = o; if (o.k >= 0 && o.k !== was?.k) { this.resAt = 0; this.wet.clear(); this.home(); this.onEvent('ask', o); }
    if (o.r && !this.resAt) { this.resAt = performance.now(); this.held = -1; this.queue = []; this.goal = null; this.onEvent('answer', o); }
  }
  home() { const a = this.my && this.at.get(this.my.i); this.queue = []; this.goal = null; if (!a) return; const [x, y] = slot(this.my.i), [fx, fy] = this.where(a, performance.now()); Object.assign(a, { fx, fy, x, y, t: performance.now() }); this.me = a; }
  where(a, T) { const f = Math.min(1, (T - a.t) / HOP); return [a.fx + (a.x - a.fx) * f, a.fy + (a.y - a.fy) * f, f < 1 ? Math.sin(f * Math.PI) : 0]; }

  // 누르고 있으면 계속 뛴다. 톡톡 누른 것도 두 번까지는 기억한다
  turn(d) { this.goal = null; this.held = d; if (this.queue.length < 2) this.queue.push(d); this.pressed = performance.now(); }
  release(d) { if (d === undefined || this.held === d) this.held = -1; }
  tap(X, Y) { if (!this.L) return; const { x0, y0, cw, ch, D } = this.L, x = Math.floor((X / D - x0) / cw), y = Math.floor((Y / D - y0) / ch); if (x < -1 || x > COLS || y < -4 || y > ROWS + 1) return; this.queue = []; this.goal = [Math.max(0, Math.min(COLS - 1, x)), Math.max(0, Math.min(ROWS - 1, y))]; }
  walk(T) {
    const a = this.me, c = this.clock; if (!a || !c.pick || this.board?.k !== c.k || this.board.r || this.row(this.my.i)?.rest === c.k || T - a.t < HOP) return;
    let d = this.queue.length ? this.queue.shift() : this.held >= 0 && T - this.pressed > 180 ? this.held : -1; if (d < 0 && this.goal) { const [x, y] = this.goal; d = x > a.x ? 1 : x < a.x ? 3 : y > a.y ? 2 : y < a.y ? 0 : -1; if (d < 0) this.goal = null; }
    if (d < 0) return; let n = this.my.buff === 'spring' ? 2 : 1; if (this.goal) n = Math.min(n, Math.abs(d % 2 ? this.goal[0] - a.x : this.goal[1] - a.y)); const x = Math.max(0, Math.min(COLS - 1, a.x + DIR[d][0] * n)), y = Math.max(0, Math.min(ROWS - 1, a.y + DIR[d][1] * n)); if (x === a.x && y === a.y) return;
    const was = side(a.x); Object.assign(a, { fx: a.x, fy: a.y, x, y, t: T }); this.send(`${c.k}|${x}|${y}`); this.onEvent('hop', side(x) !== was);
  }

  layout(VW, VH, T) { // 문제 팻말 아래, 방향패드 위의 빈 곳에 무대를 맞춘다
    if (this.L && this.L.VW === VW && this.L.VH === VH && T - this.L.T < 400) return this.L;
    const D = dotPx(Math.max(1.15, Math.min(VW, VH) / 330)), touch = document.body.classList.contains('touch'), tall = VH > VW, phone = tall && VW <= 760, top = (this.quiz.offsetTop + this.quiz.offsetHeight) / D + 5, right = touch && !tall ? (VH <= 560 ? 158 : 196) : 14, bottom = (touch && phone ? document.getElementById('pad').offsetHeight + 24 : touch && tall ? 196 : touch ? 12 : 20) / D;
    const free = VW - 14 - right, w = Math.min(free, 980) / D, cw = w / COLS, x0 = (14 + (free - w * D) / 2) / D, room = VH / D - bottom - top, sign = 44, head = 46, ch = Math.max(9, Math.min(phone ? 52 : 30, (room - sign - head - 10) / (ROWS - .5))), spare = Math.max(0, room - sign - head - 10 - ch * (ROWS - .5)) / 2;
    return this.L = { sx: touch && !tall ? 4 : 3, VW, VH, T, D, cw, ch, x0, sy: top + spare + sign, y0: top + spare + sign + head - ch / 2 };
  }
  tag(i, r, x, y) { // 이름표는 글자 그대로 위에 얹는다
    let e = this.names.get(i); if (!e) { e = document.createElement('b'); e.textContent = r.name; e.className = i === this.my?.i ? 'mine' : r.bot ? 'bot' : ''; this.tags.append(e); this.names.set(i, e); } const q = devicePixelRatio || 1; e.half ||= e.offsetWidth / 2; e.style.transform = `translate(${Math.round((x - e.half) * q) / q}px,${Math.round((y - 20) * q) / q}px)`;
  }
  splash(x, y) { for (let k = 0; k < 12; k++) { const a = -Math.PI * Math.random(), v = 30 + Math.random() * 60; this.bits.push({ x, y, vx: Math.cos(a) * v * .7, vy: Math.sin(a) * v, t: .8, c: k % 3 ? '#ffffff' : '#e3f4ff' }); } }
  confetti(x, y) { for (let k = 0; k < 10; k++) { const a = -Math.PI * (.2 + Math.random() * .6), v = 50 + Math.random() * 60; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1, c: ['#ffd84f', '#ea5455', '#3f8ff0', '#7cc84a'][k % 4] }); } }

  frame(dt) {
    const cv = this.cv, g = this.g, VW = cv.parentNode.clientWidth, VH = cv.parentNode.clientHeight; if (!VW) return; const T = performance.now(); this.walk(T);
    const L = this.layout(VW, VH, T), { D, cw, ch, x0, y0, sy } = L, W = Math.ceil(VW / D), H = Math.ceil(VH / D); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = W * D + 'px'; cv.style.height = H * D + 'px'; }
    g.imageSmoothingEnabled = false; pond(g, W, H, T); const r = this.board?.r, since = r ? T - this.resAt : 0, sink = Math.min(1, Math.max(0, (since - 700) / 500)), down = s => r && r.a !== s ? sink : 0, h = ch * ROWS, px = x => x0 + (x + .5) * cw, py = y => y0 + (y + .5) * ch + 3, mode = s => !r || since < 250 ? 0 : r.a === s ? 1 : -1;
    plank(g, x0 + cw * 6, y0 + ch * .5, cw * 3, h - ch * .5, r ? sink : 0); isle(g, x0, y0, cw * 6, h, down('O')); isle(g, x0 + cw * 9, y0, cw * 6, h, down('X')); // 섬과 팻말 사이는 앞줄 친구의 머리가 들어갈 만큼 띄운다
    oxSign(g, x0 + cw * L.sx, sy, 'O', mode('O')); oxSign(g, x0 + cw * (15 - L.sx), sy, 'X', mode('X'));
    const list = this.roster.map(o => ({ o, a: this.at.get(o.i), p: this.row(o.i) })).filter(q => q.a && q.p).sort((m, n) => (m.o === this.my) - (n.o === this.my) || m.a.y - n.a.y), seen = new Set();
    for (const { o, a, p } of list) {
      const [x, y, up] = this.where(a, T), X = Math.round(px(x)), Y = Math.round(py(y)), out = p.rest >= 0 && p.rest === this.board?.k, good = r?.w.includes(o.i), bad = r && !good && !out, wet = bad && since > 900, id = o.char, beat = Math.floor(T / 200 + o.i) % 2; let top = Y - 46;
      if (wet) { if (!this.wet.has(o.i)) { this.wet.add(o.i); this.splash(X, Y - 6); } const b = Math.floor(T / 300 + o.i) % 2; g.save(); g.beginPath(); g.rect(X - 24, Y - 60, 48, 56); g.clip(); put(g, id, X, Y + 9 + b); g.restore(); R(g, X - 17, Y - 5, 34, 2, '#ffffff'); R(g, X - 13, Y - 3, 26, 1, '#bfe4fd'); top = Y - 27; }
      else { shadow(g, X, Y, 11); if (out) g.globalAlpha = .5; const jump = good && since > 300 ? (Math.floor(T / 170 + o.i) % 2 ? 6 : 0) : up * 9; put(g, id, X, Y - jump + (bad ? sink * 10 : 0), { f: out ? 0 : good && since > 300 ? (o.bot ? 0 : 3) : up ? 1 + beat : 0, flip: a.x < a.fx || (side(a.x) === 'X' && !up) }); g.globalAlpha = 1; if (good && since > 300 && !this.wet.has(o.i)) { this.wet.add(o.i); if (!o.bot) this.confetti(X, Y - 30); } }
      if (o === this.my) { const b = Math.floor(T / 250) % 2, ay = Math.round(top - 28 / D - 8 + b); for (let k = 0; k < 7; k++) R(g, X - 7 + k, ay + k, 15 - k * 2, 2, '#1a1c2c'); for (let k = 0; k < 6; k++) R(g, X - 5 + k, ay + 1 + k, 11 - k * 2, 1, '#ffd84f'); }
      if (!o.bot) { seen.add(o.i); this.tag(o.i, o, X * D, top * D); this.names.get(o.i).hidden = false; }
    }
    for (const [i, e] of this.names) if (!seen.has(i)) e.hidden = true;
    for (const b of this.bits) { b.t -= dt; b.vy += 170 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const z = b.t > .4 ? 3 : 2; R(g, b.x, b.y, z, z, b.c); } this.bits = this.bits.filter(b => b.t > 0);
  }
}
