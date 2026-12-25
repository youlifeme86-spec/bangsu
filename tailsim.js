// 쭉쭉꼬리 규칙. 털실을 모아 목도리를 늘이고, 다른 목도리에 부딪히면 절반이 풀린다. 화면과 통신을 모르는 계산만 둔다.
export const W = 1400;                                    // 풀밭 한 변
export const HEART = 5, HEART_MAX = 8, RAIN_MS = 60000;   // 마지막 1분에는 털실 비가 내린다
export const SPEED = 88, DASH = 1.65, TURN = 5.2;         // 1초에 가는 거리, 쭉쭉 달릴 때의 배수, 1초에 도는 각(라디안)
const START = 12, LOOSE = 320, SLOTS = 520, REST_MS = 5000, OUT_MS = 1500, BONUS = 50, GOAL = 300;
export const DASH_MIN = 10;                               // 이보다 짧으면 쭉쭉 달릴 수 없다
export const px = len => 26 + len * 5;                    // 목도리 길이를 풀밭 거리로
export const girth = len => 6 + Math.min(4, len / 45);    // 길어지면 조금 굵어진다
export const VALUE = [0, 1, 5, 3];                        // 털실 종류: 1 보통, 2 황금, 3 풀린 목도리
export const [GUARD, BOLT, GHOST, ICE, MAG, CUT] = [4, 5, 6, 7, 8, 9]; // 풀밭에 떨어지는 아이템. 먹자마자 써진다
export const LAST = { fly: 5000, ghost: 5000, mag: 8000, ice: 3000 }, ICE_FAR = 360, FLY = 1.8;
const GIFTS = 22, KINDS = [GUARD, GUARD, BOLT, BOLT, GHOST, ICE, MAG, CUT], FX = ['fly', 'ghost', 'ice', 'mag'];
export const reach = (len, mag) => girth(len) + (mag ? 60 : 11);
export const canDash = p => p.len > DASH_MIN || p.buff === 'boots';
export const tailScore = p => Math.round(800 * Math.min(1, Math.sqrt(p.best / GOAL)) + 200 * Math.min(1, p.hearts / HEART_MAX));
export const clamp = v => Math.max(14, Math.min(W - 14, v));
export function steer(a, want, dt) { let d = ((want - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; const m = TURN * dt; return a + Math.max(-m, Math.min(m, d)); }
// 지나온 길(앞이 머리)을 몸길이만큼만 남긴다
export function trim(path, len) { let left = len; for (let k = 1; k < path.length; k++) { left -= Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); if (left <= 0) { path.length = k + 1; return; } } }
// 길 위에 gap 간격으로 점을 놓는다
export function beads(path, len, gap) { const out = []; if (!path.length) return out; let need = 0, left = len, [x, y] = path[0]; for (let k = 1; k < path.length && left > 0; k++) { const [a, b] = path[k]; let d = Math.hypot(a - x, b - y); while (d >= need && left > 0 && d > 0) { x += (a - x) * need / d; y += (b - y) * need / d; out.push([x, y]); d -= need; left -= need || .001; need = gap; } need -= d; x = a; y = b; } if (!out.length) out.push([x, y]); return out; }

export class TailSim {
  constructor(rand = Math.random) { Object.assign(this, { rand, ps: [], now: 0, food: Array.from({ length: SLOTS }, () => ({ x: 0, y: 0, k: 0, at: -1e9 })), rain: false, seedAt: 0 }); for (let k = 0; k < LOOSE + GIFTS; k++) this.drop(k, undefined, undefined, k < LOOSE ? 0 : this.kind()); }
  kind() { return KINDS[Math.floor(this.rand() * KINDS.length)]; }
  drop(s, x, y, k) { const R = this.rand; Object.assign(this.food[s], { x: Math.round(x === undefined ? 20 + R() * (W - 40) : clamp(x)), y: Math.round(y === undefined ? 20 + R() * (W - 40) : clamp(y)), k: k || (R() < .06 ? 2 : 1), at: this.now }); }
  add({ uid, name, char, buff, bot }) { let i = 1; while (this.ps.some(p => p.i === i)) i++; const p = { i, uid, name, char, buff, bot: !!bot, x: 0, y: 0, a: 0, life: 0, len: START, best: 0, kills: 0, hearts: HEART + (buff === 'heart' ? 2 : 0), shield: buff === 'guard' ? 2 : 0, fly: 0, ghost: 0, ice: 0, mag: 0, got: 0, cut: 0, bonus: 0, out: 1, safe: 0, dash: 0, path: [], seen: 0 }; if (bot) p.len = 14 + ((this.rand() * 26) | 0); p.best = p.len; p.bonus = Math.floor(p.best / BONUS); this.ps.push(p); this.spawn(p); return p; }
  remove(p) { this.ps = this.ps.filter(q => q !== p); }
  spawn(p) {
    let top = -1, best = [W / 2, W / 2]; for (let k = 0; k < 40; k++) { const x = 120 + this.rand() * (W - 240), y = 120 + this.rand() * (W - 240); let near = 1e9; for (const q of this.ps) if (q !== p && !q.out) for (let j = 0; j < q.path.length; j += 4) near = Math.min(near, Math.hypot(q.path[j][0] - x, q.path[j][1] - y)); if (Math.min(near, 400) + this.rand() * 40 > top) { top = Math.min(near, 400); best = [x, y]; } }
    if (p.hearts <= 0) p.hearts = 3; [p.x, p.y] = best.map(Math.round); p.a = Math.atan2(W / 2 - p.y, W / 2 - p.x); p.life++; p.out = 0; p.safe = this.now + 2500; p.dash = 0; p.path = [[p.x, p.y]]; p.seen = this.now;
  }
  // 참가자 기기가 알려 준 머리 자리. 말이 안 되게 멀면 갈 수 있는 만큼만 따라간다
  follow(p, life, x, y, a, dash) {
    if (p.out || life !== p.life || ![x, y, a].every(Number.isFinite)) return; const t = Math.min(1.5, (this.now - p.seen) / 1000), far = SPEED * FLY * t * 1.25 + 24, dx = clamp(x) - p.x, dy = clamp(y) - p.y, d = Math.hypot(dx, dy); if (d < .5) return;
    const m = Math.min(1, far / d); p.seen = this.now; p.dash = dash && canDash(p) ? 1 : 0; this.go(p, p.x + dx * m, p.y + dy * m, a);
  }
  go(p, x, y, a) { p.x = clamp(x); p.y = clamp(y); p.a = a; const q = p.path; if (!q.length || Math.hypot(q[0][0] - p.x, q[0][1] - p.y) >= 5) q.unshift([p.x, p.y]); trim(q, px(p.len)); }
  tick(now, left = 1e9) {
    const dt = this.now ? Math.min(.25, (now - this.now) / 1000) : 0; this.now = now; this.rain = left <= RAIN_MS;
    for (const p of this.ps) { if (p.out && now >= p.out) this.spawn(p); if (p.out) continue; if (p.bot) this.think(p, dt); if (p.dash && p.buff !== 'boots' && p.fly <= now) { p.burn = (p.burn || 0) + dt * 3; while (p.burn >= 1 && p.len > DASH_MIN) { p.burn--; p.len--; const e = p.path.at(-1); if (this.rand() < .6) this.spill(e[0], e[1], 1); } if (p.len <= DASH_MIN) p.dash = 0; } this.eat(p); }
    for (const p of this.ps) if (!p.out && p.safe <= now) this.crash(p);
    const want = this.rain ? 430 : LOOSE; if (now - this.seedAt > (this.rain ? 40 : 70)) { this.seedAt = now; let n = 0; for (const f of this.food) if (f.k === 1 || f.k === 2) n++; if (n < want) { const s = this.food.findIndex(f => !f.k); if (s >= 0) this.drop(s); } }
    if (now - (this.giftAt || 0) > 700) { this.giftAt = now; if (this.food.filter(f => f.k > 3).length < GIFTS + (this.rain ? 6 : 0)) { const s = this.food.findIndex(f => !f.k); if (s >= 0) this.drop(s, undefined, undefined, this.kind()); } }
  }
  spill(x, y, k) { const s = this.food.findIndex(f => !f.k); if (s >= 0) this.drop(s, x + (this.rand() - .5) * 14, y + (this.rand() - .5) * 14, k); }
  gift(p, k) { // 아이템 효과. 행운 주머니가 있으면 두 배로 오래간다
    const now = this.now, long = p.buff === 'pouch' ? 2 : 1; p.got = (Math.floor(p.got / 10) + 1) * 10 + k; if (k === GUARD) p.shield = Math.min(3, p.shield + 1); if (k === BOLT) p.fly = now + LAST.fly * long; if (k === GHOST) p.ghost = now + LAST.ghost * long; if (k === MAG) p.mag = now + LAST.mag * long;
    const others = this.ps.filter(q => q !== p && !q.out && q.safe <= now).map(q => [Math.hypot(q.x - p.x, q.y - p.y), q]).sort((a, b) => a[0] - b[0]); if (k === ICE) for (const [d, q] of others) if (d < ICE_FAR) q.ice = now + LAST.ice;
    if (k === CUT && others.length) { const q = others[0][1]; if (q.shield) { q.shield--; return; } const lost = Math.min(q.len - 10, Math.ceil(q.len / 4)); if (lost > 0) { const spots = beads(q.path, px(q.len), 8).slice(-Math.ceil(lost * 5 / 8)); for (let n = 0; n < Math.min(12, Math.ceil(lost / 3)); n++) { const [x, y] = spots[Math.floor(this.rand() * spots.length)]; this.spill(x, y, 3); } q.len -= lost; trim(q.path, px(q.len)); q.cut++; } }
  }
  bump(p, by) { if (!p.shield) return this.hurt(p, by); p.shield--; p.safe = this.now + 1500; }
  eat(p) { const r = reach(p.len, p.mag > this.now); for (const f of this.food) if (f.k && !(p.bot && (f.k === ICE || f.k === CUT)) && Math.abs(f.x - p.x) < r && Math.abs(f.y - p.y) < r && Math.hypot(f.x - p.x, f.y - p.y) < r) { const k = f.k; f.k = 0; f.at = this.now; if (k > 3) { this.gift(p, k); continue; } p.len += VALUE[k]; if (p.len > p.best) { p.best = p.len; const b = Math.floor(p.best / BONUS); if (b > p.bonus) { p.hearts = Math.min(HEART_MAX, p.hearts + b - p.bonus); p.bonus = b; } } } }
  crash(p) {
    if (p.ghost > this.now) return; // 유령 망토를 쓰면 그냥 지나간다
    const r = girth(p.len) * .7; for (const q of this.ps) {
      if (q === p || q.out || q.safe > this.now) continue; const R = r + girth(q.len) * .9; if (Math.hypot(q.x - p.x, q.y - p.y) < R) { if (p.len <= q.len) return this.bump(p, q); continue; } // 얼굴끼리 부딪히면 짧은 쪽이 풀린다
      const L = px(q.len); if (Math.abs(q.x - p.x) > L + 20 || Math.abs(q.y - p.y) > L + 20) continue; for (const [x, y] of beads(q.path, L, 7)) if (Math.abs(x - p.x) < R && Math.hypot(x - p.x, y - p.y) < R) return this.bump(p, q);
    }
  }
  hurt(p, by) { const keep = Math.max(10, Math.ceil(p.len / 2)), lost = Math.max(0, p.len - keep), spots = beads(p.path, px(p.len), 8), n = Math.min(26, Math.ceil(lost / 3)); for (let k = 0; k < n; k++) { const [x, y] = spots[Math.floor(k / n * spots.length)]; this.spill(x, y, 3); } p.len = keep; p.hearts--; p.dash = 0; p.out = this.now + (p.hearts <= 0 ? REST_MS : OUT_MS); if (by) by.kills++; }
  think(p, dt) { // 세균: 가까운 털실을 먹으러 가고, 앞에 목도리가 있으면 돌아간다
    p.wait = (p.wait || 0) - dt; if (p.wait <= 0) {
      p.wait = .14 + this.rand() * .12; let near = 1e9; const G = p.goal; if (!G || !this.food[G.s].k || this.rand() < .06) { p.goal = null; for (let s = 0; s < SLOTS; s++) { const f = this.food[s]; if (!f.k || f.k === ICE || f.k === CUT) continue; const d = Math.hypot(f.x - p.x, f.y - p.y) - (f.k > 3 ? 60 : (f.k - 1) * 40) + this.rand() * 60; if (d < near) { near = d; p.goal = { s }; } } }
      const f = p.goal && this.food[p.goal.s]; let want = f ? Math.atan2(f.y - p.y, f.x - p.x) : p.a; const near_ = []; for (const q of this.ps) if (q !== p && !q.out && Math.abs(q.x - p.x) < px(q.len) + 90) for (const b of beads(q.path, px(q.len), 12)) if (Math.abs(b[0] - p.x) < 80 && Math.abs(b[1] - p.y) < 80) near_.push(b);
      const bad = a => { let s = 0; for (const m of [18, 36, 56]) { const x = p.x + Math.cos(a) * m, y = p.y + Math.sin(a) * m; if (x < 16 || y < 16 || x > W - 16 || y > W - 16) s += 2; for (const b of near_) if (Math.hypot(b[0] - x, b[1] - y) < 20) { s += 70 / m; break; } } return s; };
      if (this.rand() < .9) { let top = 1e9, pick = want; for (const o of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.6]) { const s = bad(want + o) * 10 + Math.abs(o); if (s < top) { top = s; pick = want + o; } } want = pick; } p.want = want;
    }
    p.a = steer(p.a, p.want ?? p.a, dt); const v = SPEED * .82 * dt * (p.fly > this.now ? 1.5 : 1) * (p.ice > this.now ? .4 : 1); this.go(p, p.x + Math.cos(p.a) * v, p.y + Math.sin(p.a) * v, p.a);
  }
  // ---- 네트워크로 보내는 모양 ----
  roster() { return this.ps.map(p => ({ i: p.i, uid: p.uid, name: p.name, char: p.char, buff: p.buff || '', bot: p.bot })); }
  state() { return JSON.stringify({ t: Math.round(this.now), p: this.ps.map(p => [p.i, Math.round(p.x), Math.round(p.y), Math.round(p.a * 100), p.life, p.hearts, p.len, p.best, p.kills, Math.round(p.out), Math.round(p.safe), p.dash, p.shield, ...FX.map(k => p[k] > this.now ? Math.ceil((p[k] - this.now) / 100) : 0), p.got, p.cut]), f: this.food.flatMap((f, s) => this.now - f.at < 900 ? [[s, f.x, f.y, f.k]] : []), r: this.rain ? 1 : 0 }); } // f: 조금 전에 바뀐 털실만
  grid() { return JSON.stringify({ w: Math.round(this.now), f: this.food.map(f => f.k ? f.k + f.x.toString(36).padStart(3, '0') + f.y.toString(36).padStart(3, '0') : '').join(','), b: this.ps.map(p => [p.i, p.life, beads(p.path, px(p.len), 14).map(([x, y]) => Math.round(x).toString(36).padStart(3, '0') + Math.round(y).toString(36).padStart(3, '0')).join('')]) }); }
  static restore(roster, st, grid, rand) {
    const s = new TailSim(rand), S = readTail(st), G = readFood(grid); s.now = S.t; s.ps = []; s.food = G.f.map(f => ({ ...f, at: -1e9 })); for (const [k, x, y, kind] of S.f) Object.assign(s.food[k], { x, y, k: kind });
    for (const r of roster) { const q = S.p.find(q => q.i === r.i), b = G.b.find(b => b.i === r.i && b.life === q?.life); if (q) s.ps.push({ ...r, ...q, bonus: Math.floor(q.best / BONUS), seen: S.t, path: [[q.x, q.y], ...(b?.path || [])] }); } return s;
  }
}
export function readTail(s) { const o = JSON.parse(s); o.p = o.p.map(([i, x, y, a, life, hearts, len, best, kills, out, safe, dash, shield, fly, ghost, ice, mag, got, cut]) => { const until = v => v ? o.t + v * 100 : 0; return { i, x, y, a: a / 100, life, hearts, len, best, kills, out, safe, dash, shield, fly: until(fly), ghost: until(ghost), ice: until(ice), mag: until(mag), got, cut }; }); return o; }
export function readFood(s) { const o = JSON.parse(s), n = (t, k) => parseInt(t.slice(k, k + 3), 36); o.f = o.f.split(',').map(t => t ? { k: +t[0], x: n(t, 1), y: n(t, 4) } : { k: 0, x: 0, y: 0 }); o.b = o.b.map(([i, life, t]) => { const path = []; for (let k = 0; k < t.length; k += 6) path.push([n(t, k), n(t, k + 3)]); return { i, life, path }; }); return o; }
