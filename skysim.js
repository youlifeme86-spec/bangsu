// 세균팡팡 규칙. 전투기는 저절로 쏘고, 문제가 나오면 총알이 멈춘다. 정답 풍선으로 날아가면 선물이 온다. 화면과 통신을 모르는 계산만 둔다.
export const CYCLE = 30000, ASK_AT = 8000, PICK_MS = 9000, SHOW_MS = 2500; // 30초마다 한 문제
export const HEART = 5, HEART_MAX = 8, POPS = 120;                         // 세균 백서른 마리를 터뜨리면 만점
export const [GUARD, LIFE, THREE, SEEK, BOMB, SLOW, BUDDY] = [4, 11, 12, 13, 14, 15, 16];
export const BAG = 3; // 주머니에 모아 두는 선물 수
export const LASTS = { three: 10000, seek: 10000, slow: 6000, buddy: 14000 };
const POWERS = [THREE, SEEK, GUARD, BOMB, SLOW, BUDDY], SPEED = 155, REST_MS = 4000;
const FOE = { sleepy: { hp: 2 }, later: { hp: 3 }, someday: { hp: 3 }, clock: { hp: 9 }, onemore: { hp: 2 }, hard: { hp: 4 } };
export const count = total => Math.max(1, Math.floor(total / CYCLE));
// 1000점 만점: 정답 400, 터뜨린 세균 300, 대왕에게 준 피해 200, 남은 하트 100
export const skyScore = (p, n) => Math.round(400 * p.ok / n + 300 * Math.min(1, p.n / (POPS * n / 8)) + 2 * p.boss + 100 * Math.min(1, p.hearts / HEART_MAX));

export class Sky {
  constructor({ quiz, qs, start, end, buff = '', W = 330, H = 330, rand = Math.random }) {
    Object.assign(this, { quiz, qs, start, end, buff, W, H, rand, now: start, top: 0, gateTop: 90, k: -1, foes: [], shots: [], balls: [], gifts: [], gates: [], bag: [], gateEnd: 1e9, ev: [], open: false, showTo: 0 });
    this.hearts = HEART; this.shield = buff === 'guard' ? 2 : 0; this.n = this.ok = this.streak = this.best = 0; this.fx = { three: 0, seek: 0, slow: 0, buddy: buff === 'buddy' ? 1e15 : 0 };
    this.me = { x: W / 2, y: H * .8, safe: 0, rest: 0, lean: 0 }; this.goal = null; this.fireAt = this.starAt = this.palAt = 0; this.spawnAt = start + 600; this.bossAt = start + (end - start) * .75; this.boss = null; this.bossMax = Math.max(60, Math.round(230 * (end - start) / 240000)); this.bossHp = this.bossMax;
  }
  get s() { return Math.min(1.45, this.H / 330); } // 휴대폰처럼 길쭉한 하늘에서 너무 빨라지지 않게
  get calm() { return this.open || this.now < this.showTo; }
  get prog() { return Math.max(0, Math.min(1, (this.now - this.start) / (this.end - this.start))); }
  get bossPct() { return Math.round((1 - Math.max(0, this.bossHp) / this.bossMax) * 100); }
  gateX(i) { return this.W * (i * 2 + 1) / 6; }
  resize(W, H) { const a = W / this.W, b = H / this.H; if (a === 1 && b === 1) return; for (const o of [this.me, ...this.foes, ...this.shots, ...this.balls, ...this.gifts, ...(this.boss ? [this.boss] : [])]) { o.x *= a; o.y *= b; } this.W = W; this.H = H; this.goal = null; }
  save() { return [this.n, this.ok, this.best, this.hearts, this.k, this.streak, this.bossPct].join('|'); }
  load(p) { for (const k of ['n', 'ok', 'best', 'hearts', 'streak', 'k']) this[k] = p[k]; this.bossHp = Math.round(this.bossMax * (1 - p.boss / 100)); } // 새로 고침한 뒤 이어서

  spawn() {
    const r = this.rand, p = this.prog, u = r(), c = .07 + p * .06, kind = u < c ? 'clock' : ['sleepy', 'onemore', 'later', 'hard', 'someday'][[.3 - p * .12, .5, .68, .84, 1].findIndex(v => (u - c) / (1 - c) < v)] || 'someday', side = r() < .5 ? -1 : 1, W = this.W;
    this.foes.push({ kind, hp: FOE[kind].hp, x: kind === 'someday' ? (side < 0 ? -24 : W + 24) : 28 + r() * (W - 56), y: kind === 'someday' ? this.top + 30 + r() * this.H * .22 : -24, side, t: r() * 6, age: 0, wait: 1.2 + r() * 1.4, home: this.top + 34 + r() * this.H * .22, hit: 0 });
  }
  ball(x, y, a, v) { const q = v * (58 + 34 * this.prog) * this.s; this.balls.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q }); }
  aim(f) { return Math.atan2(this.me.y - f.y, this.me.x - f.x); }
  gift(x, y, k) { this.gifts.push({ x: Math.max(22, Math.min(this.W - 22, x)), y, k, t: this.rand() * 6 }); }
  power() { return POWERS[Math.floor(this.rand() * POWERS.length)]; }
  pop(f) { if (f.kind === 'onemore' && !f.again) { f.again = true; f.hp = 2; f.y = Math.max(this.top + 10, f.y - 34); this.ev.push(['again', f]); return; } f.dead = true; // 게임 한판만 더는 한 번 더 일어난다
    this.n++; this.ev.push(['pop', f]); if (f.kind === 'clock' || this.rand() < (this.buff === 'luck' ? .24 : .11)) this.gift(f.x, f.y, this.power()); }
  hit(f, d) { f.hp -= d; f.hit = this.now + 70; if (f.hp <= 0 && !f.dead) this.pop(f); }
  hitBoss(d) { const b = this.boss; if (this.bossHp <= 0) return; this.bossHp -= d; if (b) b.hit = this.now + 70; if (this.bossHp <= 0) { this.bossHp = 0; this.ev.push(['bossdown', b || { x: this.W / 2, y: this.top + 70 }]); if (b) for (let k = 0; k < 3; k++) this.gift(b.x + (k - 1) * 50, b.y, k === 1 ? LIFE : this.power()); this.boss = null; this.balls = []; } }
  take(k) { // 하트는 바로, 나머지는 주머니에. 주머니가 차 있으면 바로 쓴다
    if (k === LIFE || this.bag.length >= BAG) return this.apply(k); this.bag.push(k); this.ev.push(['bag', k]);
  }
  use(i = 0) { if (this.calm || this.me.rest || this.now < this.start || !this.bag[i]) return false; this.apply(this.bag.splice(i, 1)[0]); return true; }
  apply(k) {
    const f = this.fx, on = (n, ms) => { f[n] = Math.max(f[n], this.now + ms); }; if (k === LIFE) this.hearts = Math.min(HEART_MAX, this.hearts + 1); if (k === GUARD) this.shield = Math.min(3, this.shield + 1);
    if (k === THREE) on('three', LASTS.three); if (k === SEEK) on('seek', LASTS.seek); if (k === SLOW) on('slow', LASTS.slow); if (k === BUDDY) on('buddy', LASTS.buddy);
    if (k === BOMB) { this.balls = []; for (const q of this.foes) if (q.y > -10) { q.again = true; this.hit(q, 9); } if (this.boss) this.hitBoss(Math.round(this.bossMax * .06)); } this.ev.push(['item', k]);
  }
  hurt() {
    const m = this.me, now = this.now; if (m.safe > now || m.rest || this.calm) return; if (this.shield) { this.shield--; m.safe = now + 1500; this.ev.push(['guard', this.shield]); return; }
    this.hearts--; m.safe = now + 1900; if (this.hearts <= 0) { this.hearts = 0; m.rest = now + REST_MS; this.balls = []; this.ev.push(['rest']); } else this.ev.push(['hurt']);
  }

  ask(k) { // 문제가 나오면 세균은 달아나고 총알은 사라진다
    this.k = k; this.open = true; this.askAt = this.now; this.balls = []; this.shots = []; for (const f of this.foes) f.flee = true; const [, , c] = this.quiz[this.qs[k]], a = [{ t: c[0], ok: true }]; const w = c.slice(1); while (a.length < 3) a.push({ t: w.splice(Math.floor(this.rand() * w.length), 1)[0], ok: false });
    for (let i = 2; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } this.gates = a.map(g => ({ ...g, mode: 0 })); this.gateY = this.gateTop; this.me.y = Math.max(this.me.y, Math.min(this.H - 40, this.gateTop + 80)); this.goal = null; this.ev.push(['ask']);
  }
  pick(i) {
    this.open = false; this.showTo = this.now + SHOW_MS; const g = this.gates[i]; this.gates.forEach(q => { q.mode = q.ok ? 1 : -1; }); this.picked = i; if (!g.ok) { this.streak = 0; this.ev.push(['wrong']); return; }
    this.ok++; this.streak++; this.best = Math.max(this.best, this.streak); this.gift(this.me.x - 46, this.top - 10, LIFE); this.gift(this.me.x + 46, this.top - 34, this.power()); this.ev.push(['right', this.streak]); if (this.now >= this.bossAt && this.bossHp > 0) this.hitBoss(Math.round(this.bossMax * .15));
  }
  tick(now, dt, dir = null) { // dir: [x, y] 누르고 있는 방향
    this.now = now; const t = now - this.start, m = this.me, s = this.s, { W, H } = this; if (t < 0) return; const k = Math.floor(t / CYCLE), u = t % CYCLE;
    if (m.rest && now >= m.rest) { m.rest = 0; m.safe = now + 2500; this.hearts = 3; this.ev.push(['wake']); }
    const bx = m.x; if (dir && (dir[0] || dir[1])) { const q = Math.hypot(...dir); this.goal = null; m.x += dir[0] / q * SPEED * s * dt; m.y += dir[1] / q * SPEED * s * dt; } else if (this.goal) { const dx = this.goal[0] - m.x, dy = this.goal[1] - m.y, d = Math.hypot(dx, dy), v = 340 * s * dt; if (d <= v) { [m.x, m.y] = this.goal; } else { m.x += dx / d * v; m.y += dy / d * v; } }
    m.x = Math.max(26, Math.min(W - 26, m.x)); m.y = Math.max(this.top + 40, Math.min(H - 40, m.y)); const lean = Math.sign(Math.round((m.x - bx) * 10)); m.lean += (lean - m.lean) * Math.min(1, dt * 9);
    if (k < this.qs.length && this.k < k && u >= ASK_AT && u < ASK_AT + PICK_MS - 1500) this.ask(k);
    if (this.open) { const q = (u - ASK_AT) / PICK_MS; this.gateY = this.gateTop + (Math.min(H - 44, this.gateEnd) - this.gateTop) * Math.max(0, Math.min(1, q)); if (u < ASK_AT || q >= 1 || k !== this.k || (now - this.askAt > 1000 && m.y - 26 <= this.gateY)) this.pick(Math.max(0, Math.min(2, Math.floor(m.x / W * 3)))); }
    const calm = this.calm; if (calm) for (const n in this.fx) if (this.fx[n] > now) this.fx[n] += dt * 1000; if (calm) this.spawnAt = Math.max(this.spawnAt, now + 500); else if (!m.rest) this.shoot(now); if (!calm) this.wave(now);
    const e = dt * (this.fx.slow > now ? .4 : 1); this.move(dt, e, s); this.touch(now);
  }
  shoot(now) {
    const { x, y } = this.me, f = this.fx, up = -300 * this.s, S = this.shots; if (now >= this.fireAt) { this.fireAt = now + 170; for (const d of [-10, 10]) S.push({ x: x + d, y: y - 16, vx: 0, vy: up }); if (f.three > now) for (const d of [-1, 1]) S.push({ x: x + d * 16, y: y - 10, vx: d * 95 * this.s, vy: up }); this.ev.push(['shot']); }
    if (f.seek > now && now >= this.starAt) { this.starAt = now + 330; S.push({ x, y: y - 26, vx: 0, vy: up * .8, seek: true }); } if (f.buddy > now && now >= this.palAt) { this.palAt = now + 340; for (const d of [-44, 44]) S.push({ x: x + d, y: y - 2, vx: 0, vy: up, pal: true }); }
  }
  wave(now) {
    const boss = now >= this.bossAt && this.bossHp > 0; if (boss && !this.boss) { this.boss = { x: this.W / 2, y: -60, t: 0, wait: 2.4, turn: 0, hit: 0 }; if (!this.met) { this.met = true; this.ev.push(['boss']); } }
    if (now >= this.spawnAt && this.foes.length < 10) { this.spawnAt = now + (boss ? 2300 : 1050 - 480 * this.prog); this.spawn(); }
  }
  move(dt, e, s) {
    const { W, H, me } = this, calm = this.calm;
    for (const f of this.foes) {
      f.age += e; f.t += e; if (f.flee) { f.y -= 260 * s * dt; if (f.y < -40) f.gone = true; continue; } f.wait -= e;
      if (f.kind === 'sleepy') { f.y += 40 * s * e; f.x += Math.cos(f.t * 1.7) * 38 * e; }
      if (f.kind === 'onemore') { f.y += (f.again ? 58 : 36) * s * e; f.x += Math.sign(Math.cos(f.t * 1.3)) * 42 * e; }
      if (f.kind === 'hard') { f.y += (24 + Math.cos(f.t * 2.4) * 52) * s * e; f.x -= Math.sin(f.t * 2.4) * 52 * e; if (f.wait <= 0 && f.y < H * .6) { f.wait = 2.8; this.ball(f.x, f.y + 10, this.aim(f), 1); } } // 뱅글뱅글
      if (f.kind === 'later') { f.y += f.age > 9 ? -60 * s * e : Math.max(-40, Math.min(40, (f.home - f.y) * 2)) * s * e; f.x += Math.cos(f.t * .9) * 22 * e; if (f.wait <= 0 && f.age < 9) { f.wait = 2.4; this.ball(f.x, f.y + 10, this.aim(f), 1.15); } }
      if (f.kind === 'someday') { f.x -= f.side * 46 * e; f.y += Math.cos(f.t * 2) * 26 * s * e; if (f.wait <= 0) { f.wait = 2.7; for (const a of [-.38, 0, .38]) this.ball(f.x, f.y + 10, Math.PI / 2 + a, 1); } if (f.x < -30 || f.x > W + 30) f.gone = true; }
      if (f.kind === 'clock') { f.y += 20 * s * e; f.x += Math.cos(f.t) * 12 * e; if (f.wait <= 0) { f.wait = 3.1; for (let k = 0; k < 8; k++) this.ball(f.x, f.y, k * Math.PI / 4 + f.t, .85); } }
      if (f.kind !== 'someday') f.x = Math.max(20, Math.min(W - 20, f.x)); if (f.y > H + 30 || (f.age > 9 && f.y < -30)) f.gone = true;
    }
    this.foes = this.foes.filter(f => !f.gone && !f.dead); const b = this.boss;
    if (b) { b.t += e; b.y += ((calm ? -90 : this.top + 80 * s) - b.y) * Math.min(1, dt * (calm ? 3 : 1.4)); if (!calm) { b.x = W / 2 + Math.sin(b.t * .8) * (W / 2 - 70); b.wait -= e; if (b.wait <= 0) { b.wait = 1.7; const n = b.turn++ % 3, r = this.rand() * 6; if (n === 0) for (let k = 0; k < 11; k++) this.ball(b.x, b.y, r + k * Math.PI * 2 / 11, .95); if (n === 1) for (const a of [-.5, -.25, 0, .25, .5]) this.ball(b.x, b.y + 20, this.aim(b) + a, 1.15); if (n === 2) for (const d of [-40, 0, 40]) this.ball(b.x + d, b.y + 24, Math.PI / 2, 1.3); } } }
    for (const q of this.shots) { if (q.seek) { const to = [...this.foes.filter(f => f.y > 0 && !f.flee), ...(b && !calm ? [b] : [])].sort((A, B) => Math.hypot(A.x - q.x, A.y - q.y) - Math.hypot(B.x - q.x, B.y - q.y))[0]; if (to) { const a = Math.atan2(to.y - q.y, to.x - q.x), v = 260 * s; q.vx += (Math.cos(a) * v - q.vx) * Math.min(1, dt * 7); q.vy += (Math.sin(a) * v - q.vy) * Math.min(1, dt * 7); } } q.x += q.vx * dt; q.y += q.vy * dt; }
    this.shots = this.shots.filter(q => q.y > -12 && q.y < H + 12 && q.x > -12 && q.x < W + 12); for (const q of this.balls) { q.x += q.vx * e; q.y += q.vy * e; } this.balls = this.balls.filter(q => q.y > -12 && q.y < H + 12 && q.x > -12 && q.x < W + 12);
    for (const q of this.gifts) { q.t += dt; q.y += 46 * s * dt; q.x += Math.cos(q.t * 2) * 10 * dt; } this.gifts = this.gifts.filter(q => q.y < H + 24);
  }
  touch(now) {
    const m = this.me, b = this.boss; for (const q of this.shots) { const f = this.foes.find(f => !f.dead && !f.flee && f.y > -14 && Math.abs(f.x - q.x) < 19 && Math.abs(f.y - q.y) < 18); if (f) { q.y = -99; this.hit(f, 1); } else if (b && !this.calm && this.boss && Math.hypot(b.x - q.x, b.y - q.y) < 40) { q.y = -99; this.hitBoss(1); } }
    this.shots = this.shots.filter(q => q.y > -50); this.foes = this.foes.filter(f => !f.dead); if (m.rest) return;
    for (const q of this.gifts) if (Math.abs(q.x - m.x) < 34 && Math.abs(q.y - m.y) < 30) { q.y = 1e6; this.take(q.k); } this.gifts = this.gifts.filter(q => q.y < 1e5);
    for (const q of this.balls) if (Math.hypot(q.x - m.x, q.y - m.y) < 13) { q.y = 1e6; this.hurt(); break; } this.balls = this.balls.filter(q => q.y < 1e5);
    for (const f of this.foes) if (!f.flee && Math.hypot(f.x - m.x, f.y - m.y) < 25) { if (m.safe <= now) { this.pop(f); this.hurt(); } break; } this.foes = this.foes.filter(f => !f.dead); if (this.boss && !this.calm && Math.hypot(this.boss.x - m.x, this.boss.y - m.y) < 52) this.hurt();
  }
}
// 방장 기기는 친구들이 알려 준 기록만 모아 순위표로 돌려준다
export class SkyBoard {
  constructor(qs, ps = []) { this.qs = qs; this.ps = ps; }
  add({ uid, name, char, buff }) { let i = 1; while (this.ps.some(p => p.i === i)) i++; this.ps.push({ i, uid, name, char, buff, n: 0, ok: 0, best: 0, hearts: HEART, k: -1, streak: 0, boss: 0 }); }
  take(p, s) { const v = s.split('|').map(Number), q = this.qs.length; if (v.length !== 7 || v.some(x => !Number.isInteger(x))) return; const [n, ok, best, hearts, k, streak, boss] = v; if (k < p.k || k >= q || ok > q || best > ok || hearts > HEART_MAX || n < p.n || boss < p.boss || boss > 100) return; Object.assign(p, { n: Math.min(n, 400), ok, best, hearts: Math.max(0, hearts), k, streak, boss }); }
  roster() { return this.ps.map(({ i, uid, name, char, buff }) => ({ i, uid, name, char, buff: buff || '' })); }
  state(now) { return JSON.stringify({ t: Math.round(now), p: this.ps.map(p => [p.i, p.n, p.ok, p.best, p.hearts, p.k, p.streak, p.boss]) }); }
  static restore(roster, qs, st) { const o = readSky(st); return new SkyBoard(qs, roster.map(r => ({ ...r, ...o.p.find(p => p.i === r.i) }))); }
}
export function readSky(s) { const o = JSON.parse(s); o.p = o.p.map(([i, n, ok, best, hearts, k, streak, boss]) => ({ i, n, ok, best, hearts, k, streak, boss })); return o; }
