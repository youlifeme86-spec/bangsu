// 구구삐약 규칙. "구구!" 하고 부르면 가까운 병아리가 따라오고, 정답이 적힌 집으로 데려가면 구한다. 화면과 통신을 모르는 계산만 둔다.
export const Q_MS = 16000, SHOW_MS = 4000, CYCLE = Q_MS + SHOW_MS, COUNT = 12; // 데려가기 16초, 정답 보기 4초, 열두 문제(4분)
export const HEART = 5, HEART_MAX = 8, FEED = 3, FLOCK = 12, GOAL = 12;        // 마당의 병아리 수, 한 문제에 열두 마리를 구하면 만점
const SPEED = 96, CALL = 62, HORN = 82, CALL_MS = 650, REST_MS = 4000;         // 마당 넓이가 45000일 때의 값. 화면이 크면 함께 늘어난다
export const TOP = 14;                                                           // 집 문 앞. 이보다 위로는 못 간다

const mixer = rand => a => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (rand() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
export function drawPick(quiz, n = COUNT, rand = Math.random) { // 과목마다 고르게
  const mix = mixer(rand), by = {}; for (const k of mix(quiz.map((_, k) => k))) (by[quiz[k][0]] ??= []).push(k); const piles = mix(Object.values(by)), pick = [];
  for (let k = 0; pick.length < Math.min(n, quiz.length); k++) { const c = piles[k % piles.length].pop(); if (c !== undefined) pick.push(c); } return mix(pick);
}
// 1000점 만점: 한 번에 맞힌 문제 500, 구한 병아리 200, 보라 삐약(문제마다 한 마리) 100, 가장 길게 이어 맞힌 수 100, 남은 하트 100
export const chickScore = (p, n) => Math.round(500 * p.ok / n + 200 * Math.min(1, p.n / (n * GOAL)) + 100 * Math.min(1, (p.violet || 0) / n) + 100 * p.best / n + 100 * Math.min(1, p.hearts / HEART_MAX));

export class Yard {
  constructor({ quiz, qs, start, buff = '', W = 300, H = 150, rand = Math.random }) {
    Object.assign(this, { quiz, qs, start, buff, W, H, rand, mix: mixer(rand), k: -1, now: start, homes: [], chicks: [], germs: [], ev: [], open: false });
    this.hearts = HEART + (buff === 'heart' ? 2 : 0); this.feed = buff === 'feed' ? FEED : 0; this.n = this.violet = this.ok = this.streak = this.best = 0;
    this.hero = { x: W / 2, y: H * .6, dir: 1, walk: false, dizzy: 0, safe: 0, rest: 0 }; this.calledAt = -1e9; this.bump = 13; this.goal = null; this.fill();
  }
  get s() { return Math.sqrt(this.W * this.H / 45000); }
  get reach() { return (this.buff === 'horn' ? HORN : CALL) * this.s; }
  get tail() { return this.chicks.filter(c => c.on === 'follow').length; }
  homeX(i) { return this.W * (i * 2 + 1) / 6; }
  resize(W, H) { const a = W / this.W, b = H / this.H; if (a === 1 && b === 1) return; for (const o of [this.hero, ...this.chicks, ...this.germs]) { o.x *= a; o.y *= b; if (o.tx !== undefined) { o.tx *= a; o.ty *= b; } } if (this.goal) { this.goal[0] *= a; this.goal[1] *= b; } this.W = W; this.H = H; }
  save() { return [this.n, this.ok, this.best, this.hearts, this.k, this.streak, this.violet].join('|'); }
  load(p) { for (const k of ['n', 'ok', 'best', 'hearts', 'streak', 'violet']) this[k] = p[k]; } // 새로 고침한 뒤 이어서

  spot() { return [14 + this.rand() * (this.W - 28), TOP + 34 + this.rand() * (this.H - TOP - 46)]; }
  hatch(edge) { const [x, y] = this.spot(), side = this.rand() < .5 ? -8 : this.W + 8; this.chicks.push({ x: edge ? side : x, y, tx: x, ty: y, wait: this.rand() * 1500, on: 'free', flip: this.rand() < .5, deaf: 0, t: this.rand() * 9 }); }
  fill() { while (this.chicks.filter(c => c.on !== 'in').length < FLOCK) this.hatch(this.k >= 0); }
  ask(k) {
    this.k = k; this.open = true; this.tried = false; this.right = false; this.res = null; const [, , c] = this.quiz[this.qs[k]], wrong = this.mix(c.slice(1)).slice(0, 2);
    this.homes = this.mix([{ t: c[0], ok: true }, ...wrong.map(t => ({ t, ok: false }))]).map((h, i) => ({ ...h, i, mode: 0, at: 0 }));
    this.scatter(false); const want = 1 + Math.min(2, Math.floor(k * 3 / this.qs.length)), at = [[.08, .9], [.92, .9], [.5, .97]];
    this.germs = at.slice(0, want).map(([x, y], i) => ({ x: this.W * x, y: this.H * y, i, mad: 0, flee: this.now + 1500, wob: this.rand() * 6 })); this.fill();
    if (!this.chicks.some(c => c.violet && c.on !== 'in')) { const h = this.hero, c = this.chicks.filter(c => c.on === 'free').sort((a, b) => Math.hypot(b.x - h.x, b.y - h.y) - Math.hypot(a.x - h.x, a.y - h.y))[0]; if (c) c.violet = true; } // 문제마다 가장 먼 병아리 하나가 보라 삐약이 된다
    this.ev.push(['ask']);
  }
  close() { this.open = false; this.res = this.homes.find(h => h.ok); this.res.mode = 1; for (const h of this.homes) if (!h.ok && !h.mode) h.mode = -1; if (!this.tried) { this.streak = 0; } this.scatter(false); this.goal = null; this.ev.push(['shut']); }
  scatter(scared = true) { for (const c of this.chicks) if (c.on === 'follow') { c.on = 'free'; c.wait = 0; c.deaf = this.now + (scared ? 900 : 0); if (scared) { const a = this.rand() * 7, r = (45 + this.rand() * 30) * this.s; c.tx = this.inX(c.x + Math.cos(a) * r); c.ty = this.inY(c.y + Math.sin(a) * r); c.run = this.now + 700; } } }
  inX(x) { return Math.max(9, Math.min(this.W - 9, x)); } inY(y) { return Math.max(TOP, Math.min(this.H - 4, y)); }
  call() {
    const h = this.hero; if (!this.open || this.now - this.calledAt < CALL_MS || h.dizzy > this.now || h.rest > this.now) return false; this.calledAt = this.now; let got = 0;
    for (const c of this.chicks) if (c.on === 'free' && c.deaf < this.now && Math.hypot(c.x - h.x, c.y - h.y) <= this.reach) { c.on = 'follow'; got++; } this.ev.push(['call', got]); return true;
  }
  step(o, x, y, v) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d < .5) return true; const m = Math.min(d, v); o.x += dx / d * m; o.y += dy / d * m; if (Math.abs(dx) > 1) o.flip = dx < 0; return d <= v; }

  tick(now, dt, dir = null) { // dir: [x, y] 누르고 있는 방향
    this.now = now; const t = now - this.start, k = Math.floor(t / CYCLE), s = this.s, h = this.hero; if (t >= 0 && k < this.qs.length && k !== this.k) { if (this.open) this.close(); this.ask(k); } if (this.open && (t % CYCLE >= Q_MS || k !== this.k)) this.close();
    if (h.rest && now >= h.rest) { h.rest = 0; this.hearts = 3; this.ev.push(['wake']); }
    const free = t >= 0 && h.dizzy <= now && !h.rest, bx = h.x, by = h.y; h.walk = false;
    if (free && dir && (dir[0] || dir[1])) { this.goal = null; const q = Math.hypot(...dir); h.x = this.inX(h.x + dir[0] / q * SPEED * s * dt); h.y = this.inY(h.y + dir[1] / q * SPEED * s * dt); } else if (free && this.goal && this.step(h, ...this.goal, SPEED * s * dt)) this.goal = null;
    if (Math.abs(h.x - bx) > .01) h.dir = h.x > bx ? 1 : -1; h.walk = Math.hypot(h.x - bx, h.y - by) > .01;
    this.flock(now, dt, s); if (this.open) { this.chase(now, dt, s); if (free) this.door(now); }
  }
  flock(now, dt, s) {
    const h = this.hero, tail = this.chicks.filter(c => c.on === 'follow');
    for (const c of this.chicks) {
      const x = c.x, y = c.y; if (c.on === 'follow') { const d = Math.hypot(h.x - c.x, h.y + 4 - c.y); if (d > 17 + Math.sqrt(tail.length) * 3) this.step(c, h.x, h.y + 4, SPEED * 1.12 * s * dt); }
      else if (c.on === 'in') { const m = this.homes[c.home]; if (!m || this.step(c, this.homeX(c.home), 2, 150 * s * dt)) { c.gone = true; this.n++; if (c.violet) { this.violet++; this.ev.push(['violet', c.home]); } this.ev.push(['save', c.home]); } }
      else if (c.wait > 0) c.wait -= dt * 1000; else if (this.step(c, c.tx, c.ty, (c.run > now ? 110 : 26) * s * dt)) { const a = this.rand() * 7, r = 12 + this.rand() * 26; c.tx = this.inX(c.x + Math.cos(a) * r); c.ty = Math.max(TOP + 18, this.inY(c.y + Math.sin(a) * r)); c.wait = 500 + this.rand() * 2200; }
      c.t += Math.hypot(c.x - x, c.y - y) / 5;
    }
    this.chicks = this.chicks.filter(c => !c.gone);
    for (let a = 0; a < this.chicks.length; a++) for (let b = a + 1; b < this.chicks.length; b++) { const p = this.chicks[a], q = this.chicks[b]; if (p.on === 'in' || q.on === 'in') continue; const dx = q.x - p.x || .1, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < 11) { const m = (11 - d) / 2 / d; p.x -= dx * m; p.y -= dy * m; q.x += dx * m; q.y += dy * m; } }
    for (const c of this.chicks) if (c.on === 'follow') { c.x = this.inX(c.x); c.y = this.inY(c.y); }
    if (this.open && now - (this.newAt || 0) > 450 && this.chicks.filter(c => c.on !== 'in').length < FLOCK) { this.newAt = now; this.hatch(true); } // 데려간 만큼 마당 밖에서 천천히 들어온다
  }
  chase(now, dt, s) { // 세균은 병아리를 데리고 있는 대원을 느릿느릿 따라온다
    const h = this.hero, tail = this.tail;
    for (const m of this.germs) {
      m.wob += dt; if (m.flee > now) { if (m.mad) this.step(m, m.i % 2 ? this.W - 12 : 12, this.H - 6, SPEED * .5 * s * dt); continue; } m.mad = 0;
      const v = SPEED * (.36 + .1 * this.k / this.qs.length) * s * dt; if (tail && !h.rest) this.step(m, h.x + Math.sin(m.wob * 1.3 + m.i * 2) * 22, h.y + 6, v); else this.step(m, this.W * (.5 + .4 * Math.sin(m.wob * .5 + m.i * 2.1)), this.H * (.72 + .2 * Math.sin(m.wob * .7 + m.i)), v * .7);
      if (tail && h.safe <= now && h.y > TOP + 12 && Math.hypot(m.x - h.x, (m.y - h.y) * 1.3) < this.bump) { m.mad = 1; m.flee = now + 2600; h.safe = now + 1800; if (this.feed) { this.feed--; this.ev.push(['feed']); } else { h.dizzy = now + 700; this.scatter(); this.goal = null; this.ev.push(['bump', tail]); } return; }
    }
  }
  door(now) { // 병아리를 데리고 문 앞에 서면 문이 열린다
    const h = this.hero; if (h.y > TOP + 12) { this.at = -1; return; } const i = this.homes.findIndex((_, i) => Math.abs(h.x - this.homeX(i)) < Math.min(24 * this.s, this.W / 7)); if (i < 0) { this.at = -1; return; } const m = this.homes[i], tail = this.chicks.filter(c => c.on === 'follow');
    if (!tail.length) { if (this.at !== i) { this.at = i; if (!m.mode) this.ev.push(['empty']); } return; } if (m.mode < 0) return; this.at = i;
    if (m.ok) { for (const c of tail) { c.on = 'in'; c.home = i; } if (!this.right) { this.right = true; m.mode = 1; m.at = now; if (!this.tried) { this.ok++; this.streak++; this.best = Math.max(this.best, this.streak); if (this.streak % 3 === 0 && this.hearts < HEART_MAX) { this.hearts++; this.ev.push(['heart']); } } this.tried = true; this.ev.push(['right', tail.length]); } return; }
    m.mode = -1; m.at = now; this.tried = true; this.streak = 0; this.hearts--; this.scatter(); h.safe = now + 1500; this.goal = null; if (this.hearts <= 0) { this.hearts = 0; h.rest = now + REST_MS; this.ev.push(['rest']); } else { h.dizzy = now + 500; this.ev.push(['wrong']); }
  }
}
// 방장 기기는 친구들이 알려 준 기록만 모아 순위표로 돌려준다
export class Board {
  constructor(qs, ps = []) { this.qs = qs; this.ps = ps; }
  add({ uid, name, char, buff }) { let i = 1; while (this.ps.some(p => p.i === i)) i++; this.ps.push({ i, uid, name, char, buff, n: 0, ok: 0, best: 0, hearts: HEART + (buff === 'heart' ? 2 : 0), k: -1, streak: 0, violet: 0 }); }
  take(p, s) { const v = s.split('|').map(Number), q = this.qs.length; if (v.length !== 7 || v.some(x => !Number.isInteger(x))) return; const [n, ok, best, hearts, k, streak, violet] = v; if (k < p.k || violet < p.violet || violet > k + 1 || violet > n || ok > q || best > ok || hearts > HEART_MAX || n < p.n) return; Object.assign(p, { n: Math.min(n, 400), ok, best, hearts: Math.max(0, hearts), k, streak, violet }); }
  roster() { return this.ps.map(({ i, uid, name, char, buff }) => ({ i, uid, name, char, buff: buff || '' })); }
  state(now) { return JSON.stringify({ t: Math.round(now), p: this.ps.map(p => [p.i, p.n, p.ok, p.best, p.hearts, p.k, p.streak, p.violet]) }); }
  static restore(roster, qs, st) { const o = readBoard(st); return new Board(qs, roster.map(r => ({ ...r, ...o.p.find(p => p.i === r.i) }))); }
}
export function readBoard(s) { const o = JSON.parse(s); o.p = o.p.map(([i, n, ok, best, hearts, k, streak, violet]) => ({ i, n, ok, best, hearts, k, streak, violet })); return o; }
