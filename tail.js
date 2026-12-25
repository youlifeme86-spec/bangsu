// 쭉쭉꼬리 화면: 내 움직임은 바로 보여 주고, 길이와 하트는 방장 기기의 판정을 따른다.
import { W, SPEED, DASH, FLY, GUARD, BOLT, GHOST, MAG, beads, canDash, clamp, girth, px, reach, readFood, readTail, steer, trim, VALUE } from './tailsim.js?v=3';
import { COLORS, INK, LAND, dotPx, grass, mk, put, putBig, scarf, fringe, gem, gemIcon, yarn } from './art.js?v=3';
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], LAG = 200;

export class Tail {
  constructor({ canvas, mini, tags, net, send, onEvent }) {
    Object.assign(this, { cv: canvas, mini, tags, net, send, onEvent, names: new Map() }); this.g = canvas.getContext('2d'); this.clear(); const c = canvas; let on = false; // 누른 채 끌면 그쪽으로 간다
    const to = e => { const m = this.me, L = this.L; if (m && L) this.aim(Math.atan2(e.clientY / L.D - L.oy - m.y, e.clientX / L.D - L.ox - m.x)); };
    c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); to(e); }; c.onpointermove = e => { if (on) to(e); }; c.onpointerup = c.onpointercancel = () => { on = false; };
  }
  clear() { this.roster = []; this.my = null; this.last = null; this.me = null; this.snaps = []; this.paths = new Map(); this.food = []; this.gone = new Map(); this.held = []; this.want = null; this.dash = false; this.cam = null; this.bits = []; this.pops = []; this.sentAt = 0; }
  reset(start, end) { this.clear(); this.start = start; this.end = end; this.tags.textContent = ''; this.names.clear(); }
  setRoster(list) { this.roster = list; this.my = list.find(r => r.uid === this.net.uid); }
  row(i) { return this.last?.p.find(p => p.i === i); }

  turn(d) { if (!this.held.includes(d)) this.held.push(d); this.point(); }
  release(d) { this.held = d === undefined ? [] : this.held.filter(q => q !== d); this.point(); }
  point() { const x = this.held.reduce((s, d) => s + DIR[d][0], 0), y = this.held.reduce((s, d) => s + DIR[d][1], 0); if (x || y) this.want = Math.atan2(y, x); } // 두 키를 함께 누르면 대각선
  aim(a) { this.want = a; }
  boost(on) { this.dash = on; if (on && this.me && !this.can) this.onEvent('tl-short'); }
  get can() { return canDash({ len: this.len, buff: this.my?.buff }); }
  get len() { return this.row(this.my?.i)?.len ?? 12; }

  onState(s) {
    const o = readTail(s), prev = this.last; if (prev && o.t < prev.t) return; this.last = o; this.snaps.push(o); if (this.snaps.length > 14) this.snaps.shift(); for (const [k, x, y, kind] of o.f) { this.food[k] = { x, y, k: kind }; if (!kind) this.gone.delete(k); }
    for (const p of o.p) { let q = this.paths.get(p.i); if (!q || q.life !== p.life) this.paths.set(p.i, q = { life: p.life, pts: [] }); if (!p.out) { const h = q.pts[0]; if (!h || Math.hypot(h[0] - p.x, h[1] - p.y) > 2) q.pts.unshift([p.x, p.y, o.t]); trim(q.pts, px(p.len) + 60); } }
    if (o.r && prev && !prev.r) this.onEvent('tl-rain'); if (!this.my) return; const r = this.row(this.my.i), old = prev?.p.find(p => p.i === this.my.i); if (!r) return;
    if (!this.me || this.me.life !== r.life) { const pts = this.me ? [] : (this.paths.get(r.i)?.pts || []).map(q => [q[0], q[1]]); this.me = { x: r.x, y: r.y, a: r.a, life: r.life, path: pts.length ? pts : [[r.x, r.y]], dead: false }; this.want = null; this.point(); }
    if (r.out && !this.me.dead) { this.me.dead = true; this.dash = false; this.burst(this.me.x, this.me.y, COLORS[r.i - 1], 26); if (old) this.onEvent('tl-hurt', r); }
    if (old && r.got > old.got) this.onEvent('tl-item', r.got % 10); if (old && r.shield < old.shield) this.onEvent('tl-guard', r.shield); if (old && r.ice && !old.ice) this.onEvent('tl-ice'); if (old && r.cut > old.cut) this.onEvent('tl-cut');
    if (old && r.kills > old.kills) this.onEvent('tl-kill'); if (old && r.life === old.life && r.hearts > old.hearts) this.onEvent('tl-heart');
  }
  onGrid(s) { // 가끔 오는 전체 자료. 늦게 들어왔거나 소식을 놓친 화면을 바로잡는다
    const o = readFood(s); if (!this.food.length || !this.last || o.w >= this.last.t - 400) this.food = o.f; for (const b of o.b) { const q = this.paths.get(b.i); if (!q || q.life === b.life && q.pts.length < 6 && b.path.length > 3) this.paths.set(b.i, { life: b.life, pts: b.path.map(([x, y]) => [x, y, o.w]) }); }
    const m = this.me, b = m && o.b.find(b => b.i === this.my?.i && b.life === m.life); if (b && m.path.length < 4 && b.path.length > 6) m.path = [[m.x, m.y], ...b.path];
  }
  walk(dt, T) {
    const m = this.me; if (!m || m.dead) return; if (this.want !== null) m.a = steer(m.a, this.want, dt); const len = this.len, r0 = this.row(this.my.i), now = this.net.now(), fly = r0?.fly > now, fast = this.dash && this.can, v = SPEED * (fly ? FLY : fast ? DASH : 1) * (r0?.ice > now ? .4 : 1) * dt, x = clamp(m.x + Math.cos(m.a) * v), y = clamp(m.y + Math.sin(m.a) * v); m.x = x; m.y = y;
    const h = m.path[0]; if (!h || Math.hypot(h[0] - x, h[1] - y) >= 4) m.path.unshift([x, y]); trim(m.path, px(len)); if ((fast || fly) && Math.random() < dt * 20) { const e = m.path.at(-1); this.bits.push({ x: e[0], y: e[1], vx: 0, vy: 0, t: .4, c: fly ? '#ffd84f' : '#ffffff' }); }
    const r = reach(len, r0?.mag > now); this.food.forEach((f, k) => { if (!f.k || this.gone.has(k) || Math.hypot(f.x - x, f.y - y) >= r) return; this.gone.set(k, T); this.pops.push({ x: f.x, y: f.y, k: f.k, s: k, at: T }); if (f.k < 4) this.onEvent('tl-eat', VALUE[f.k]); }); for (const [k, at] of this.gone) if (T - at > 900) this.gone.delete(k); // 방장이 확인해 주기 전에도 바로 먹은 것처럼
    if (T - this.sentAt > 90) { this.sentAt = T; this.send(`${m.life}|${Math.round(x)}|${Math.round(y)}|${m.a.toFixed(2)}|${fast ? 1 : 0}`); }
  }
  burst(x, y, c, n) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = 30 + Math.random() * 90; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .8, c: k % 3 ? c : '#ffffff' }); } }
  field() { // 버섯은 털실과 헷갈려서 뺀다
    if (this.base) return this.base; const n = W / 14, c = mk(W, W), g = c.getContext('2d'); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) grass(g, x * 14, y * 14, x, y, true); return this.base = c;
  }
  tag(p, r, x, y) { let e = this.names.get(p.i); if (!e) { e = document.createElement('b'); e.textContent = r.name; e.className = p.me ? 'mine' : r.bot ? 'bot' : ''; this.tags.append(e); this.names.set(p.i, e); } const q = devicePixelRatio || 1; e.hidden = false; e.half ||= e.offsetWidth / 2; e.style.transform = `translate(${Math.round((x - e.half) * q) / q}px,${Math.round((y - 24) * q) / q}px)`; }

  fx(g, p, x, y, now, T) { // 아이템 효과: 방패는 파란 고리, 얼음은 얼음 덩어리. 내 것은 남은 시간도 보여 준다
    const r = p.row; if (!r) return; x = Math.round(x); y = Math.round(y);
    if (r.shield) { const n = 36; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + T / 900; g.fillStyle = k % 7 ? '#5cb8f7' : '#ffffff'; g.fillRect(Math.round(x + Math.cos(a) * 27) - 1, Math.round(y + Math.sin(a) * 25) - 1, 3, 3); } }
    if (r.ice > now) { g.globalAlpha = .5; g.fillStyle = '#a8e4ff'; g.fillRect(x - 23, y - 23, 46, 46); g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (const [a, b, c, d] of [[-23, -23, 46, 2], [-23, 21, 46, 2], [-23, -23, 2, 46], [21, -23, 2, 46], [-17, -18, 10, 2], [-17, -18, 2, 10]]) g.fillRect(x + a, y + b, c, d); }
    if (!p.me) return; const on = [[GUARD, r.shield && 1], [BOLT, (r.fly - now) / 5000], [GHOST, (r.ghost - now) / 5000], [MAG, (r.mag - now) / 8000]].filter(q => q[1] > 0); on.forEach(([k, left], j) => { const X = x + j * 19 - on.length * 9.5 + 9.5 | 0, Y = y + 38; gemIcon(g, X, Y, k); if (k === GUARD) { for (let q = 0; q < r.shield; q++) { g.fillStyle = INK; g.fillRect(X - 7 + q * 5, Y + 10, 5, 5); g.fillStyle = '#5cb8f7'; g.fillRect(X - 6 + q * 5, Y + 11, 3, 3); } return; } g.fillStyle = INK; g.fillRect(X - 8, Y + 10, 16, 5); g.fillStyle = '#ffd84f'; g.fillRect(X - 7, Y + 11, Math.ceil(14 * Math.min(1, left)), 3); });
  }
  frame(dt) {
    const cv = this.cv, g = this.g, VW = cv.parentNode.clientWidth, VH = cv.parentNode.clientHeight; if (!VW) return; const D = dotPx(Math.max(1.15, Math.min(VW, VH) / 350), Math.min(VW, VH) > 440), w = Math.ceil(VW / D), h = Math.ceil(VH / D), T = performance.now(); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w * D + 'px'; cv.style.height = h * D + 'px'; }
    const now = this.net.now(); if (now >= this.start && now < this.end) this.walk(dt, T); const m = this.me, to = m || { x: W / 2, y: W / 2 }; this.cam ??= { x: to.x, y: to.y }; const k = 1 - Math.exp(-dt * (m?.dead ? 3 : 10)); this.cam.x += (to.x - this.cam.x) * k; this.cam.y += (to.y - this.cam.y) * k;
    const lim = (v, half) => W > half * 2 ? Math.max(half * .7, Math.min(W - half * .7, v)) : W / 2, ox = Math.round(w / 2 - lim(this.cam.x, w / 2)), oy = Math.round(h / 2 - lim(this.cam.y, h / 2)); this.L = { D, ox, oy }; const seen = (x, y, b = 20) => x + ox > -b && y + oy > -b && x + ox < w + b && y + oy < h + b;
    g.imageSmoothingEnabled = false; g.fillStyle = '#5cb8f7'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3f4ff'; for (let q = 0; q < 40; q++) g.fillRect(((q * .618 % 1) * w + ox * .6 % w + w) % w, ((q * .755 % 1) * h + oy * .6 % h + h) % h, 9, 1);
    g.fillStyle = '#8a4836'; g.fillRect(ox - 4, oy - 4, W + 8, W + 16); g.fillStyle = '#6fb04a'; g.fillRect(ox - 4, oy - 4, W + 8, W + 8); g.fillStyle = INK; g.fillRect(ox - 1, oy - 1, W + 2, W + 2); g.drawImage(this.field(), ox, oy);
    this.food.forEach((f, s) => { if (!f.k || this.gone.has(s) || !seen(f.x, f.y)) return; if (f.k > 3) gem(g, f.x + ox, f.y + oy, f.k, T + s * 90); else yarn(g, f.x + ox, f.y + oy + (Math.floor(T / 400 + s) % 2 && f.k === 2 ? -1 : 0), f.k, s, T); });
    // 친구들은 조금 전 모습을 부드럽게 이어서 보여 준다
    const rt = now - LAG; let A = this.snaps[0], B = A; for (const q of this.snaps) { if (q.t <= rt) A = q; B = q; if (q.t > rt) break; } const f = A && B && B.t > A.t ? Math.max(0, Math.min(1, (rt - A.t) / (B.t - A.t))) : 1, list = [];
    if (A) for (const b of B.p) { if (b.out || (this.my && b.i === this.my.i)) continue; const a = A.p.find(q => q.i === b.i), same = a && a.life === b.life && !a.out, x = same ? a.x + (b.x - a.x) * f : b.x, y = same ? a.y + (b.y - a.y) * f : b.y, q = this.paths.get(b.i), pts = q?.life === b.life ? q.pts.filter(p => p[2] <= rt) : []; list.push({ i: b.i, x, y, a: b.a, len: b.len, path: [[x, y], ...pts], safe: b.safe > now, row: b }); }
    if (m && !m.dead) { const r = this.row(this.my.i); list.push({ i: this.my.i, x: m.x, y: m.y, a: m.a, len: this.len, path: [[m.x, m.y], ...m.path], safe: (r?.safe || 0) > now, me: true, row: r }); }
    for (const p of list) { const R = Math.round(girth(p.len)), dots = beads(p.path, px(p.len), 5); p.R = R; const show = !p.safe || Math.floor(T / 90) % 3; if (!show) continue; g.globalAlpha = p.row?.ghost > now ? .45 : 1; const e = dots.at(-1), e2 = dots.at(-3) || dots[0]; if (dots.length > 3 && seen(...e)) fringe(g, e[0] + ox, e[1] + oy, Math.atan2(e[1] - e2[1], e[0] - e2[0]), R, p.i); for (const edge of [true, false]) for (let q = dots.length - 1; q >= 0; q--) if (seen(...dots[q])) scarf(g, dots[q][0] + ox, dots[q][1] + oy, R, p.i, edge ? -1 : Math.floor(q / 3) % 2); g.globalAlpha = 1; }
    list.sort((a, b) => a.y - b.y || !!a.me - !!b.me); this.look ??= {}; const tagged = new Set();
    for (const p of list) { const r = this.roster.find(r => r.i === p.i); if (!r || !seen(p.x, p.y, 40)) continue; const x = p.x + ox, y = p.y + oy; if (Math.abs(Math.cos(p.a)) > .3) this.look[p.i] = Math.cos(p.a) < 0; const show = !p.safe || Math.floor(T / 90) % 3; g.globalAlpha = p.row?.ghost > now ? .55 : 1; if (show) { if (r.bot) put(g, r.char, x, y + 15, { f: Math.floor(T / 220 + p.i) % 2, flip: this.look[p.i] }); else putBig(g, r.char, x, y + 18 - Math.floor(T / 170 + p.i) % 2, this.look[p.i]); } g.globalAlpha = 1; this.fx(g, p, x, y, now, T);
      const top = y - (r.bot ? 32 : { rabbit: 32, hedgehog: 27, cat: 26 }[r.char] || 23); if (p.me) { const b = Math.floor(T / 250) % 2, ay = Math.round(top - 28 / D - 10 + b); for (let q = 0; q < 7; q++) { g.fillStyle = INK; g.fillRect(Math.round(x) - 7 + q, ay + q, 15 - q * 2, 2); } for (let q = 0; q < 6; q++) { g.fillStyle = '#ffd84f'; g.fillRect(Math.round(x) - 5 + q, ay + 1 + q, 11 - q * 2, 1); } } tagged.add(p.i); this.tag(p, r, x * D, top * D); }
    for (const [i, e] of this.names) if (!tagged.has(i)) e.hidden = true;
    this.pops = this.pops.filter(q => T - q.at < 140); if (m) for (const q of this.pops) { const u = (T - q.at) / 140, x = q.x + (m.x - q.x) * u + ox, y = q.y + (m.y - q.y) * u + oy; if (q.k > 3) gem(g, x, y, q.k, T); else yarn(g, x, y, q.k, q.s, T); }
    for (const b of this.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; const z = b.t > .4 ? 4 : 2; g.fillStyle = b.c; g.fillRect(Math.round(b.x + ox), Math.round(b.y + oy), z, z); } this.bits = this.bits.filter(b => b.t > 0);
    if (this.last?.r) { g.fillStyle = '#ffffff'; for (let q = 0; q < 26; q++) { const x = ((q * .618 % 1) * w + T / 30) % w, y = ((q * .755 % 1) * h + T / 7 * (1 + q % 3 * .3)) % h; g.fillStyle = LAND[q % 8][0]; g.fillRect(Math.round(x), Math.round(y), 3, 3); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } }
    const M = this.mini.getContext('2d'), z = this.mini.width; M.fillStyle = '#c4e78d'; M.fillRect(0, 0, z, z); for (const f of this.food) if (f.k > 3) { M.fillStyle = INK; M.fillRect(f.x / W * z - 4, f.y / W * z - 4, 8, 8); M.fillStyle = '#ffffff'; M.fillRect(f.x / W * z - 2, f.y / W * z - 2, 4, 4); } for (const p of list) { M.fillStyle = COLORS[(p.i - 1) % 12]; for (const [x, y] of beads(p.path, px(p.len), 40)) M.fillRect(x / W * z - 2, y / W * z - 2, 5, 5); if (p.me) { M.fillStyle = INK; M.fillRect(p.x / W * z - 7, p.y / W * z - 7, 14, 14); M.fillStyle = '#ffd84f'; M.fillRect(p.x / W * z - 5, p.y / W * z - 5, 10, 10); } }
  }
}
