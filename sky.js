// 세균팡팡 화면. 하늘은 저마다 자기 기기에서 돌보고, 기록만 방장 기기에 알려 순위표를 함께 본다.
import { Sky as Sim, ASK_AT, CYCLE, PICK_MS, LASTS, GUARD, THREE, SEEK, SLOW, BUDDY, readSky } from './skysim.js?v=5';
import { INK, balloon, chick, chute, dotPx, gem, gemIcon, math, plane, plate, put, R, skyBack, word } from './art.js?v=5';
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const GOT = { 4: '방패', 12: '세 갈래 총알', 13: '따라가는 별', 14: '폭탄', 15: '느려져라', 16: '병아리 짝꿍' };
const SAY = { 4: '방패!', 11: '하트 +1', 12: '세 갈래 총알!', 13: '따라가는 별!', 14: '팡팡 폭탄!', 15: '느려져라!', 16: '병아리 짝꿍!' }; // 전투기 위에 짧게 띄운다

export class Sky {
  constructor({ canvas, quiz, homes, bank, net, send, onEvent }) {
    Object.assign(this, { cv: canvas, quiz, box: homes, bank, net, send, onEvent }); this.g = canvas.getContext('2d'); this.clear(); let from = null; // 화면을 누른 채 끌면 그만큼 움직인다
    canvas.onpointerdown = e => { const s = this.sky; if (!s) return; canvas.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY, s.me.x, s.me.y]; }; canvas.onpointermove = e => { const s = this.sky, L = this.L; if (!from || !s || !L) return; const k = 1.25 / L.D; s.goal = [Math.max(26, Math.min(L.W - 26, from[2] + (e.clientX - from[0]) * k)), Math.max(s.top + 40, Math.min(L.H - 40, from[3] + (e.clientY - from[1]) * k))]; }; canvas.onpointerup = canvas.onpointercancel = () => { from = null; };
  }
  clear() { this.roster = []; this.my = null; this.last = null; this.sky = null; this.held = []; this.bits = []; this.notes = []; this.sent = ''; this.sentAt = 0; this.L = null; this.cheer = 0; this.shake = 0; this.signKey = ''; this.box.textContent = ''; }
  reset(start, end) { this.clear(); this.start = start; this.end = end; }
  setRoster(list, qs) { this.roster = list; this.my = list.find(r => r.uid === this.net.uid); if (this.my && !this.sky) this.sky = new Sim({ quiz: this.bank, qs, start: this.start, end: this.end, buff: this.my.buff }); }
  onState(s) { const o = readSky(s); if (this.last && o.t < this.last.t) return; const first = !this.last; this.last = o; const r = this.my && this.row(this.my.i); if (first && r && r.k >= 0 && this.sky && this.sky.k < 0) this.sky.load(r); }
  onGrid() {}
  row(i) { return this.last?.p.find(p => p.i === i); }
  get left() { const s = this.sky; return s?.open ? Math.max(0, ASK_AT + PICK_MS - (this.net.now() - this.start) % CYCLE) : 0; }

  turn(d) { if (this.sky) this.sky.goal = null; if (!this.held.includes(d)) this.held.push(d); }
  release(d) { this.held = d === undefined ? [] : this.held.filter(q => q !== d); }

  layout(VW, VH) { // 하늘은 화면 가득, 노는 자리는 가운데. 휴대폰은 화면 맨 아래까지 날 수 있고, 풍선은 방향패드 위에서 멈춘다
    const touch = document.body.classList.contains('touch'), tall = VH > VW, narrow = VW <= 760, D = dotPx(Math.max(1.15, Math.min(VW, VH) / 330)), H = Math.floor(VH / D), W = Math.floor(tall ? VW / D : Math.min(VW / D, H * 1.25)), low = VH <= 560;
    const top = Math.round((narrow ? 142 : low ? 8 : 62) / D), s = this.sky; s.resize(W, H); s.top = top; s.gateEnd = tall && touch ? Math.floor((VH - 196) / D) - 34 : 1e9; s.gateTop = Math.round((this.quiz.offsetTop + (this.quiz.offsetHeight || 90) + 10) / D) + 52; return this.L = { VW, VH, D, W, H, x0: Math.round((VW / D - W) / 2), low };
  }
  signs() { // 보기는 글자가 또렷하게 화면 글자로 얹는다
    const s = this.sky, L = this.L, on = s.open || s.now < s.showTo, key = on ? s.k + '/' + s.gates.map(q => q.mode).join('') + L.W : ''; if (key !== this.signKey) { this.signKey = key; this.box.replaceChildren(...(on ? s.gates.map((q, i) => { const e = document.createElement('b'); math(e, q.t); e.className = q.mode > 0 ? 'yes' : q.mode < 0 ? 'no' : ''; e.style.left = (L.x0 + s.gateX(i)) * L.D + 'px'; e.style.maxWidth = L.W * L.D / 3 - 8 + 'px'; return e; }) : [])); }
    if (on) for (const e of this.box.children) e.style.top = Math.round((s.gateY - 14) * L.D) + 'px';
  }
  burst(x, y, cs, n = 12, v0 = 50) { for (let k = 0; k < n; k++) { const a = Math.random() * 7, v = v0 + Math.random() * 90; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .55 + Math.random() * .3, c: cs[k % cs.length] }); } }
  react(T) {
    const s = this.sky, m = s.me; for (const [k, v] of s.ev.splice(0)) {
      if (k === 'again') { this.burst(v.x, v.y, ['#ffffff', '#f5882e']); this.notes.push({ t: '한 판만 더!', x: v.x, y: v.y - 20, at: T, life: 900 }); } if (k === 'pop') { this.burst(v.x, v.y, ['#ffffff', '#ffd84f', '#a7f070', '#ff9fc0']); this.notes.push({ t: v.kind === 'clock' ? '팡팡!' : '팡!', x: v.x, y: v.y, at: T, life: 420 }); }
      if (k === 'hurt' || k === 'rest') { this.burst(m.x, m.y, ['#ff7d5c', '#ffd84f', '#aab8c8'], 18); this.shake = T + 260; } if (k === 'guard') this.burst(m.x, m.y, ['#5cb8f7', '#ffffff'], 14);
      if (k === 'right') { this.cheer = T + 1300; this.burst(m.x, m.y - 30, ['#ffd84f', '#ea5455', '#3f8ff0', '#7cc84a'], 24); } if (['item', 'guard', 'hurt', 'bag'].includes(k)) this.notes.push({ t: k === 'bag' ? `${GOT[v]} 챙겼다` : k === 'item' ? SAY[v] : k === 'guard' ? '막았다!' : '앗! 하트 -1', at: T, life: 1100, mine: true }); if (k === 'bag') this.burst(m.x, m.y - 10, ['#ffffff', '#ffd84f'], 6); if (k === 'item') { this.burst(m.x, m.y - 10, ['#ffffff', '#ffd84f'], 10); if (v === 14) { this.flash = T + 180; this.shake = T + 300; } }
      if (k === 'bossdown') { for (let q = 0; q < 6; q++) this.burst(v.x + Math.random() * 80 - 40, v.y + Math.random() * 60 - 30, ['#ffd84f', '#ffffff', '#ff7d5c'], 14, 80); this.flash = T + 240; this.shake = T + 500; } this.onEvent('sk-' + k, v);
    }
  }

  frame(dt) {
    const cv = this.cv, g = this.g, VW = cv.parentNode.clientWidth, VH = cv.parentNode.clientHeight; if (!VW || !this.sky) return; const T = performance.now(), L = this.layout(VW, VH), { D, W, H, x0 } = L, cw = Math.ceil(VW / D), chh = Math.ceil(VH / D), s = this.sky, now = Math.min(this.net.now(), this.end - 1), m = s.me;
    const dir = this.held.length ? this.held.reduce((a, d) => [a[0] + DIR[d][0], a[1] + DIR[d][1]], [0, 0]) : null; s.tick(now, dt, dir); this.react(T); this.signs(); const rec = s.save(); if (rec !== this.sent && T - this.sentAt > 250) { this.sent = rec; this.sentAt = T; this.send(rec); }
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; cv.style.width = cw * D + 'px'; cv.style.height = chh * D + 'px'; }
    g.imageSmoothingEnabled = false; skyBack(g, cw, chh, T, s.boss ? 1 : 0); g.save(); g.translate(x0 + (this.shake > T ? Math.round(Math.sin(T / 18) * 3) : 0), 0);
    if (x0 > 6) { g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = Math.floor(T / 40) % 16 - 16; y < chh; y += 16) { g.fillRect(-1, y, 2, 8); g.fillRect(W, y, 2, 8); } }
    if (s.open || now < s.showTo) s.gates.forEach((q, i) => { if (q.mode >= 0) balloon(g, s.gateX(i), s.gateY - 34 + Math.round(Math.sin(T / 300 + i) * 2), i); });
    for (const q of s.gifts) { chute(g, q.x, q.y - 15); gem(g, q.x, q.y, q.k, T); }
    for (const f of s.foes) { const hit = f.hit > now; if (f.kind === 'clock') { R(g, f.x - 14, f.y - 27, 28, 5, 'k'); R(g, f.x - 13, f.y - 26, 26 * f.hp / 9, 3, 'r'); } put(g, f.kind, f.x + (hit ? 2 : 0), f.y + 22, { f: f.flee || hit ? 2 : Math.floor(T / 220 + f.t) % 2, flip: f.x > m.x }); }
    const b = s.boss; if (b) { put(g, 'king', b.x + (b.hit > now ? 2 : 0), b.y + 46, { k: 2, f: b.hit > now ? 2 : Math.floor(T / 260) % 2 }); if (!s.calm) { const w = Math.min(120, W * .42), y = b.y - 52; R(g, b.x - w / 2 - 1, y, w + 2, 8, 'k'); R(g, b.x - w / 2, y + 1, w, 6, 'U'); R(g, b.x - w / 2, y + 1, w * s.bossHp / s.bossMax, 6, 'r'); plate(g, '공부가너무싫어 대왕', b.x, y - 9); } }
    for (const q of s.shots) { if (q.seek) { R(g, q.x - 3, q.y - 1, 7, 3, 'k'); R(g, q.x - 1, q.y - 3, 3, 7, 'k'); R(g, q.x - 2, q.y, 5, 1, 'L'); R(g, q.x, q.y - 2, 1, 5, 'L'); } else { R(g, q.x - 2, q.y - 5, 4, 9, q.pal ? 'o' : 'M'); R(g, q.x - 1, q.y - 4, 2, 6, q.pal ? 'L' : 'w'); } }
    for (const q of s.balls) { const x = Math.round(q.x), y = Math.round(q.y); g.fillStyle = INK; g.fillRect(x - 4, y - 2, 9, 5); g.fillRect(x - 2, y - 4, 5, 9); g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#ff5f8f'; g.fillRect(x - 3, y - 1, 7, 3); g.fillRect(x - 1, y - 3, 3, 7); g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 2, 2, 2); }
    const show = !(m.safe > now) || Math.floor(T / 90) % 3; if (m.rest) g.globalAlpha = .45; if (show) plane(g, m.x, m.y, this.my.char, this.my.i, T, m.lean, this.cheer > T); g.globalAlpha = 1; if (s.fx.buddy > now) for (const d of [-44, 44]) { R(g, m.x + d - 9, m.y + 3, 18, 4, 'k'); R(g, m.x + d - 8, m.y + 4, 16, 2, 'M'); chick(g, m.x + d, m.y + 6 + Math.round(Math.sin(T / 160 + d)), Math.floor(T / 140) % 2, d > 0); }
    if (s.shield) for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2 + T / 900; R(g, m.x + Math.cos(a) * 36 - 1, m.y - 6 + Math.sin(a) * 30 - 1, 3, 3, k % 8 ? '#5cb8f7' : 'w'); }
    const on = [[GUARD, s.shield && 1], [THREE, (s.fx.three - now) / LASTS.three], [SEEK, (s.fx.seek - now) / LASTS.seek], [SLOW, (s.fx.slow - now) / LASTS.slow], [BUDDY, s.buff === 'buddy' ? 0 : (s.fx.buddy - now) / LASTS.buddy]].filter(q => q[1] > 0); on.forEach(([k, v], j) => { const x = Math.round(Math.max(14, Math.min(W - 14, m.x + (j - (on.length - 1) / 2) * 20))), y = Math.min(H - 8, Math.round(m.y + 30)); gemIcon(g, x, y, k); R(g, x - 8, y + 9, 16, 5, 'k'); if (k === GUARD) for (let q = 0; q < s.shield; q++) R(g, x - 7 + q * 5, y + 10, 4, 3, 'b'); else R(g, x - 7, y + 10, Math.ceil(14 * Math.min(1, v)), 3, 'L'); });
    this.notes = this.notes.filter(q => T - q.at < q.life); this.notes.filter(q => q.mine).slice(-2).forEach((q, j, a) => plate(g, q.t, Math.max(40, Math.min(W - 40, m.x)), m.y - 48 - (a.length - 1 - j) * 17)); for (const q of this.notes) if (!q.mine) word(g, q.t, q.x, q.y - (T - q.at) / 30, 'L', true);
    for (const b of this.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; const z = b.t > .35 ? 4 : 2; R(g, b.x, b.y, z, z, b.c); } this.bits = this.bits.filter(b => b.t > 0); g.restore();
    this.pad ??= document.getElementById('pad'); this.pad.classList.toggle('dim', m.y * D > VH - 215 && (x0 + m.x) * D > VW - 230); this.bagEl ??= document.getElementById('bag'); this.bagEl.classList.toggle('dim', m.y * D > VH - 200 && (x0 + m.x) * D < 200); // 전투기가 단추 뒤로 가면 단추를 옅게
    if (this.flash > T) { g.globalAlpha = .55; g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, chh); g.globalAlpha = 1; } if (s.fx.slow > now) { g.globalAlpha = .14; g.fillStyle = '#7657c4'; g.fillRect(0, 0, cw, chh); g.globalAlpha = 1; }
  }
}
