// 구구삐약 화면. 문제마다 마당을 혼자 돌보고, 기록만 방장 기기에 알려 순위표를 함께 본다.
import { Yard, Q_MS, CYCLE, readBoard } from './chicksim.js?v=8';
import { chick, coop, disc, dotPx, farm, math, plate, put, putMini, R, ring, shadow } from './art.js?v=8';
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export class Chick {
  constructor({ canvas, quiz, homes, bank, net, send, onEvent }) { Object.assign(this, { cv: canvas, quiz, box: homes, bank, net, send, onEvent }); this.g = canvas.getContext('2d'); this.clear(); }
  clear() { this.roster = []; this.my = null; this.last = null; this.yard = null; this.held = []; this.bits = []; this.notes = []; this.sent = ''; this.sentAt = 0; this.cheer = 0; this.L = null; this.back = null; this.still = 0; this.tip = false; { const e = document.getElementById('ckTip'); if (e) e.hidden = true; } this.box.textContent = ''; }
  reset(start, end) { this.clear(); this.start = start; this.end = end; }
  setRoster(list, qs) { this.roster = list; this.my = list.find(r => r.uid === this.net.uid); if (this.my && !this.yard) { this.yard = new Yard({ quiz: this.bank, qs, start: this.start, buff: this.my.buff }); this.L = null; } }
  onState(s) { const o = readBoard(s); if (this.last && o.t < this.last.t) return; const first = !this.last; this.last = o; const r = this.my && this.row(this.my.i); if (first && r && r.k >= 0 && this.yard && this.yard.k < 0) this.yard.load(r); }
  onGrid() {}
  row(i) { return this.last?.p.find(p => p.i === i); }
  get clock() { const t = this.net.now() - this.start; return t < 0 ? { k: -1, left: Q_MS, pick: false } : { k: Math.floor(t / CYCLE), left: Math.max(0, Q_MS - t % CYCLE), pick: t % CYCLE < Q_MS && this.net.now() < this.end }; }

  turn(d) { if (this.yard) this.yard.goal = null; if (!this.held.includes(d)) this.held.push(d); }
  release(d) { this.held = d === undefined ? [] : this.held.filter(q => q !== d); }
  call() { if (this.yard?.call()) this.still = performance.now(); }
  tap(X, Y) { const L = this.L, y = this.yard; if (!L || !y) return; const a = X / L.D - L.x0, b = Y / L.D - L.y0; if (a < -10 || a > L.W + 10 || b < -80 || b > L.H + 10) return; y.goal = [y.inX(a), y.inY(b)]; }

  layout(VW, VH, T) { // 문제 팻말과 보기 이름표 아래, 단추를 피한 자리에 마당을 놓는다
    if (this.L && this.L.VW === VW && this.L.VH === VH && T - this.L.T < 400) return this.L;
    const D = dotPx(Math.max(1.15, Math.min(VW, VH) / 330)), touch = document.body.classList.contains('touch'), tall = VH > VW, low = !tall && VH <= 560, phone = tall && VW <= 760, left = phone ? 9 : tall ? 12 : low ? 104 : 128, right = phone ? 9 : tall ? 12 : touch ? (low ? 158 : 184) : 146, bottom = phone ? (touch ? document.getElementById('pad').offsetHeight + 24 : 130) : tall ? (touch ? 200 : 150) : low ? 10 : 16;
    const sign = low ? 26 : phone ? 42 : 50, top = this.quiz.offsetTop + this.quiz.offsetHeight + (low ? 4 : 8) + sign + 34 * D, free = VW - left - right, w = Math.min(free, 1000), h = Math.min(Math.max(90, VH - bottom - top), w * (phone ? 1.6 : 1.15)), W = Math.round(w / D), H = Math.round(h / D), y = tall ? Math.min(40, (VH - bottom - top - h) / 2) : 0;
    const small = Math.min(VW, VH) <= 560; if (this.yard) this.yard.bump = small ? 10 : 13; this.yard?.resize(W, H); this.back = null; return this.L = { small, VW, VH, T, D, W, H, x0: Math.round((left + (free - w) / 2) / D), y0: Math.round((top + y) / D) };
  }
  signs() { // 보기는 글자가 또렷하게 화면 글자로 얹는다
    const y = this.yard, L = this.L, key = y.k + '/' + y.homes.map(h => h.mode).join('') + L.VW + L.VH + L.y0; if (key === this.signKey) return; this.signKey = key;
    this.box.replaceChildren(...y.homes.map((h, i) => { const e = document.createElement('b'); math(e, h.t); e.className = h.mode > 0 ? 'yes' : h.mode < 0 ? 'no' : ''; e.style.left = (L.x0 + y.homeX(i)) * L.D + 'px'; e.style.bottom = L.VH - (L.y0 - 32) * L.D + 'px'; e.style.maxWidth = L.W * L.D / 3 - 8 + 'px'; return e; }));
  }
  help(T, now) { // 병아리도 없이 가만히 있으면 무엇을 누를지 알려 주고 구구 단추를 깡충거리게 한다
    const y = this.yard, h = y.hero, idle = y.open && !h.walk && !y.tail && h.rest <= now && h.dizzy <= now; if (!idle || y.k !== this.stillK) { this.still = T; this.stillK = y.k; } const on = idle && T - this.still > 3000; if (on !== this.tip) { this.tip = on; this.onEvent('ck-tip', on); }
    const e = this.tipBox ??= document.getElementById('ckTip'); if (!on) return e.hidden = true; const near = y.chicks.some(c => c.on === 'free' && Math.hypot(c.x - h.x, c.y - h.y) <= y.reach), L = this.L; e.textContent = near ? '"구구"를 누르면 병아리가 모여요~' : '병아리 옆에서 "구구"를 눌러요~'; e.hidden = false; const half = e.offsetWidth / 2 + 8; e.style.left = Math.max(half, Math.min(L.VW - half, (L.x0 + h.x) * L.D)) + 'px'; e.style.top = Math.max(L.y0 + 12, L.y0 + h.y - 52) * L.D + 'px';
  }
  burst(x, y, cs, n = 10) { for (let k = 0; k < n; k++) { const a = -Math.PI * (.15 + Math.random() * .7), v = 45 + Math.random() * 60; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .9, c: cs[k % cs.length] }); } }
  note(t, x, y, life = 700) { this.notes.push({ t, x, y, at: performance.now(), life }); }
  react(T) {
    const y = this.yard, L = this.L, h = y.hero;
    for (const [k, v] of y.ev.splice(0)) {
      if (k === 'call') { this.ringAt = T; const c = y.chicks.filter(c => c.on === 'follow'); if (v) for (const q of c.slice(-1)) this.note('삐약!', q.x, q.y - 16, 500); }
      if (k === 'right') { this.cheer = T + 1100; this.burst(h.x, h.y - 40, ['#ffd84f', '#ea5455', '#3f8ff0', '#7cc84a'], 16); }
      if (k === 'save') this.burst(y.homeX(v), -6, ['#ffd84f', '#fffaec'], 3);
      if (k === 'violet') { this.burst(y.homeX(v), -10, ['#b07cf2', '#e2ccff', '#ffd84f'], 14); this.note('보라 삐약!', y.homeX(v), 14, 1300); }
      if (k === 'wrong' || k === 'rest') this.burst(h.x, h.y - 20, ['#aab8c8', '#fffaec'], 10);
      this.onEvent('ck-' + k, v);
    }
  }

  frame(dt) {
    const cv = this.cv, g = this.g, VW = cv.parentNode.clientWidth, VH = cv.parentNode.clientHeight; if (!VW || !this.yard) return; const T = performance.now(), L = this.layout(VW, VH, T), { D, W, H, x0, y0 } = L, cw = Math.ceil(VW / D), chh = Math.ceil(VH / D), y = this.yard, now = Math.min(this.net.now(), this.end - 1);
    const dir = this.held.length ? this.held.reduce((a, d) => [a[0] + DIR[d][0], a[1] + DIR[d][1]], [0, 0]) : null; y.tick(now, dt, dir); this.react(T); this.signs();
    const s = y.save(); if (s !== this.sent && T - this.sentAt > 250) { this.sent = s; this.sentAt = T; this.send(s); }
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; cv.style.width = cw * D + 'px'; cv.style.height = chh * D + 'px'; }
    g.imageSmoothingEnabled = false; if (!this.back) { this.back = document.createElement('canvas'); this.back.width = cw; this.back.height = chh; farm(this.back.getContext('2d'), cw, chh, x0, y0, W, H); } g.drawImage(this.back, 0, 0); g.save(); g.translate(x0, y0);
    y.homes.forEach((h, i) => { coop(g, y.homeX(i), 0, i, h.mode, T); if (h.mode < 0 && h.at && now - h.at < 1600) { g.save(); g.beginPath(); g.rect(y.homeX(i) - 30, -70, 60, 70); g.clip(); putMini(g, y.homeX(i), Math.max(0, 14 - (now - h.at) / 12), { kind: (y.k + 4 + i) % 3, small: L.small, f: 2 }); g.restore(); } });
    const h = y.hero, ring_ = T - (this.ringAt ?? -1e9); if (ring_ < 380) ring(g, h.x, h.y - 6, y.reach * (.25 + .75 * ring_ / 380), ring_ < 250 ? '#ffffff' : '#fff1b8');
    const n = y.tail, all = [...y.chicks.map(c => ({ y: c.y, c })), ...(y.open ? y.germs.map(m => ({ y: m.y, m })) : []), { y: h.y + .1, h }].sort((a, b) => a.y - b.y);
    for (const { c, m } of all) if (c) { if (c.on !== 'in') shadow(g, c.x, c.y, 6); chick(g, c.x, c.y - (c.on === 'follow' && Math.floor(c.t) % 2 ? 1 : 0), Math.floor(c.t) % 2, c.flip, c.violet); } else if (m) { shadow(g, m.x, m.y, L.small ? 7 : 9); putMini(g, m.x, m.y, { kind: (y.k + 4 + m.i) % 3, small: L.small, f: m.mad || Math.floor(T / (n ? 200 : 520) + m.i) % 2 ? 2 : 0, flip: m.x > h.x, mad: n && m.flee <= now ? 2 : 1 }); if (n && m.flee <= now && (Math.floor(T / 700) + m.i * 2) % 5 < 2) plate(g, '크앙!', m.x, m.y - (L.small ? 42 : 52)); } else { shadow(g, h.x, h.y, 11); const joy = this.cheer > T, bad = h.dizzy > now || h.rest > now; if (h.rest > now) g.globalAlpha = .55; put(g, this.my.char, h.x + (bad && !h.rest ? Math.sin(T / 30) * 2 : 0), h.y - (joy && Math.floor(T / 130) % 2 ? 5 : 0), { f: joy ? 3 : h.walk ? 1 + Math.floor(T / 130) % 2 : 0, flip: h.dir < 0 }); g.globalAlpha = 1; }
    if (h.rest > now) plate(g, '쉬는 중', h.x, h.y - 54); else if (ring_ < 420) plate(g, '구구!', h.x, h.y - 54); else if (n) plate(g, `${n}마리`, h.x, h.y - 54);
    this.help(T, now); this.notes = this.notes.filter(q => T - q.at < q.life); for (const q of this.notes) plate(g, q.t, q.x, q.y - (T - q.at) / 90);
    for (const b of this.bits) { b.t -= dt; b.vy += 170 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const z = b.t > .4 ? 3 : 2; R(g, b.x, b.y, z, z, b.c); } this.bits = this.bits.filter(b => b.t > 0); g.restore();
  }
}
