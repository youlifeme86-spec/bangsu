// 땅따먹기 규칙. 화면과 통신을 모르는 순수한 계산만 둔다.
export const N = 96;                 // 지도 한 변의 칸 수
export const PLAY_MS = 240000;       // 4분 한 판
export const BOSS_MS = 60000;        // 마지막 1분에 대왕 등장
const REST_MS = 5000, STEP = 0.05;   // 하트를 다 쓰면 쉬는 시간, 하트를 하나 더 주는 땅의 비율
export const HEART = 5, HEART_MAX = 8;
export const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위 오른쪽 아래 왼쪽
export const at = (x, y) => y * N + x;
export const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

// 선(cells)과 내 땅으로 둘러싸인 칸을 모두 i의 땅으로 바꾸고, 바뀐 칸을 돌려준다.
export function claim(owner, i, cells) {
  const got = [];
  for (const c of cells) if (owner[c] !== i) { owner[c] = i; got.push(c); }
  const seen = new Uint8Array(N * N), q = [];
  const push = c => { if (!seen[c] && owner[c] !== i) { seen[c] = 1; q.push(c); } };
  for (let k = 0; k < N; k++) { push(k); push(at(k, N - 1)); push(at(0, k)); push(at(N - 1, k)); }
  while (q.length) {
    const c = q.pop(), x = c % N, y = (c / N) | 0;
    if (x > 0) push(c - 1); if (x < N - 1) push(c + 1);
    if (y > 0) push(c - N); if (y < N - 1) push(c + N);
  }
  for (let c = 0; c < N * N; c++) if (!seen[c] && owner[c] !== i) { owner[c] = i; got.push(c); }
  return got;
}

export function scoreOf({ share, hearts }) {
  return Math.round(800 * Math.min(1, Math.sqrt(share / GOAL)) + 200 * Math.min(1, hearts / HEART_MAX));
}
export const GOAL = 0.4; // 4분 동안 지도의 40%를 가져 보면 땅 점수 만점. 처음 넓힐 때 점수가 더 빨리 오른다

export class Sim {
  constructor(rand = Math.random) {
    this.rand = rand; this.owner = new Uint8Array(N * N); this.trail = new Uint8Array(N * N);
    this.ps = []; this.now = 0; this.v = 1; this.boss = null;
  }
  get(i) { return this.ps.find(p => p.i === i); }
  add({ uid, name, char, buff, bot }) {
    let i = 1; while (this.get(i)) i++;
    const p = { i, uid, name, char, buff, bot: !!bot, x: 0, y: 0, d: 0, life: 0, area: 0, max: 0, kills: 0,
      hearts: HEART + (buff === 'heart' ? 2 : 0), bonus: 0, steps: 0, out: 1, safe: 0, tr: [] };
    this.ps.push(p); this.spawn(p); return p;
  }
  remove(p) {
    this.cut(p); this.ps = this.ps.filter(q => q !== p);
    for (let c = 0; c < N * N; c++) if (this.owner[c] === p.i) this.owner[c] = 0;
    this.v++;
  }
  cut(p) { for (const c of p.tr) if (this.trail[c] === p.i) this.trail[c] = 0; p.tr = []; }
  recount() {
    const n = new Uint16Array(256); for (const o of this.owner) n[o]++;
    for (const p of this.ps) {
      p.area = n[p.i]; p.max = Math.max(p.max, p.area);
      const b = Math.floor(p.max / (N * N) / STEP);         // 땅 5%마다 하트 하나
      if (b > p.bonus) { p.hearts = Math.min(HEART_MAX, p.hearts + b - p.bonus); p.bonus = b; }
    }
    this.v++;
  }
  spawn(p) {
    const mine = []; for (let c = 0; c < N * N; c++) if (this.owner[c] === p.i) mine.push(c);
    let best = null, top = -1e9;
    if (mine.length) {
      for (let k = 0; k < 40; k++) {
        const c = mine[(this.rand() * mine.length) | 0], x = c % N, y = (c / N) | 0; let s = 0;
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (inside(x + a, y + b) && this.owner[at(x + a, y + b)] === p.i) s++;
        if (s > top) { top = s; best = [x, y]; }
      }
    } else {
      for (let k = 0; k < 80; k++) {
        const x = 7 + ((this.rand() * (N - 14)) | 0), y = 7 + ((this.rand() * (N - 14)) | 0); let s = 0;
        for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const c = at(x + a, y + b); if (this.owner[c]) s -= 3; if (this.trail[c]) s -= 3; }
        for (const q of this.ps) if (q !== p && q.life) s += Math.min(28, Math.hypot(q.x - x, q.y - y)) / this.ps.length;
        if (s > top) { top = s; best = [x, y]; }
      }
      const r = p.buff === 'land' ? 5 : 3;
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) this.owner[at(best[0] + a, best[1] + b)] = p.i;
    }
    if (p.hearts <= 0) p.hearts = 3;
    p.x = best[0]; p.y = best[1]; p.life++; p.steps = 0; p.out = 0; p.safe = this.now + 2500; this.cut(p); this.recount();
  }
  hurt(p, by) {
    if (p.out || p.safe > this.now) return;
    p.hearts--; this.cut(p); p.out = this.now + (p.hearts <= 0 ? REST_MS : 1500);
    if (by) by.kills++;
  }
  step(p, d) {
    if (p.out) return false;
    const x = p.x + DIR[d][0], y = p.y + DIR[d][1]; if (!inside(x, y)) return false;
    p.x = x; p.y = y; p.d = d; const c = at(x, y), t = this.trail[c];
    if (t && t !== p.i) { const q = this.get(t); if (q) this.hurt(q, p); }
    if (this.owner[c] === p.i) {
      if (p.tr.length) {
        claim(this.owner, p.i, p.tr); this.cut(p); this.recount();
        for (const q of this.ps) if (q !== p && !q.area && !q.out) { q.safe = 0; this.hurt(q, p); }
      }
    } else if (t !== p.i) { this.trail[c] = p.i; p.tr.push(c); }
    return true;
  }
  // 참가자 기기가 보낸 "마지막 걸음들"을 이어서 걷는다.
  follow(p, life, steps, hist) {
    if (p.out || life !== p.life) return;
    const k = Math.min(steps - p.steps, hist.length); if (k <= 0) return;
    for (const ch of hist.slice(-k)) { this.step(p, +ch); if (p.out) break; }
    p.steps = steps;
  }
  tick(now, left) {
    const dt = this.now ? Math.min(0.3, (now - this.now) / 1000) : 0; this.now = now;
    for (const p of this.ps) { if (p.out && now >= p.out) this.spawn(p); if (p.bot) this.think(p, dt); }
    if (left <= BOSS_MS && left > 0) this.bossMove(dt); else this.boss = null;
  }
  bossMove(dt) {
    const b = this.boss ??= { x: N / 2, y: N / 2, tx: N / 2, ty: N / 2, w: 0 };
    const dx = b.tx - b.x, dy = b.ty - b.y, r = Math.hypot(dx, dy);
    if (r < 1) {
      const lead = [...this.ps].sort((a, c) => c.area - a.area)[0], mine = [];
      for (let c = 0; c < N * N; c++) if (this.owner[c] === lead?.i) mine.push(c);
      const c = mine.length && this.rand() < 0.6 ? mine[(this.rand() * mine.length) | 0] : (this.rand() * N * N) | 0;
      b.tx = c % N; b.ty = (c / N) | 0;
    } else { b.x += dx / r * 4.5 * dt; b.y += dy / r * 4.5 * dt; }
    b.w += dt; if (b.w < 0.2) return; b.w = 0; let hit = false;
    for (let y = Math.floor(b.y - 2); y <= b.y + 2; y++) for (let x = Math.floor(b.x - 2); x <= b.x + 2; x++) {
      if (!inside(x, y) || Math.hypot(x - b.x, y - b.y) > 2.3) continue; const c = at(x, y);
      if (this.owner[c]) { this.owner[c] = 0; hit = true; }
      if (this.trail[c]) { const q = this.get(this.trail[c]); if (q) this.hurt(q); }
    }
    if (hit) { this.recount(); for (const q of this.ps) if (!q.area && !q.out) { q.safe = 0; this.hurt(q); } }
  }
  // 컴퓨터 친구: 땅 밖으로 네모나게 나갔다가 돌아온다. 가끔 가까운 선을 노린다.
  think(p, dt) {
    if (p.out) { p.plan = []; return; }
    p.acc = (p.acc || 0) + dt * 5;
    while (p.acc >= 1 && !p.out) {
      p.acc--; p.plan ??= [];
      let d = p.plan.shift();
      if (d === undefined) {
        const R = this.rand, home = this.owner[at(p.x, p.y)] === p.i;
        if (home && !p.tr.length) {
          d = R() < 0.75 ? p.d : (p.d + (R() < 0.5 ? 1 : 3)) % 4;
          const x = p.x + DIR[d][0], y = p.y + DIR[d][1];
          if (inside(x, y) && this.owner[at(x, y)] !== p.i) {
            const s = (d + (R() < 0.5 ? 1 : 3)) % 4, a = 3 + ((R() * 7) | 0), b = 4 + ((R() * 7) | 0);
            p.plan = [...Array(a).fill(d), ...Array(b).fill(s)];
          }
        } else {
          let best = 1e9, bx = p.x, by = p.y;
          for (let c = 0; c < N * N; c++) if (this.owner[c] === p.i) { const m = Math.abs(c % N - p.x) + Math.abs(((c / N) | 0) - p.y); if (m < best) { best = m; bx = c % N; by = (c / N) | 0; } }
          const dx = bx - p.x, dy = by - p.y;
          d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
          if (d === (p.d + 2) % 4) d = (p.d + 1) % 4;
        }
      }
      if (p.tr.length < 8 && this.rand() < 0.12) for (let k = 0; k < 4; k++) for (let m = 1; m < 5; m++) {
        const x = p.x + DIR[k][0] * m, y = p.y + DIR[k][1] * m; if (!inside(x, y)) break;
        const t = this.trail[at(x, y)]; if (t && t !== p.i) { p.plan = Array(m - 1).fill(k); d = k; }
      }
      for (let k = 0; k < 4 && !this.step(p, d); k++) { d = (d + 1) % 4; p.plan = []; if (p.out) break; }
    }
  }

  // ---- 네트워크로 보내는 모양 ----
  roster() { return this.ps.map(p => ({ i: p.i, uid: p.uid, name: p.name, char: p.char, buff: p.buff || '', bot: p.bot })); }
  state() {
    const o = { t: Math.round(this.now), p: this.ps.map(p => [p.i, p.x, p.y, p.d, p.life, p.hearts, p.area, p.max, p.kills, Math.round(p.out), Math.round(p.safe), p.steps, packTrail(p.tr)]) };
    if (this.boss) o.b = [+this.boss.x.toFixed(2), +this.boss.y.toFixed(2)];
    return JSON.stringify(o);
  }
  grid() { return JSON.stringify({ v: this.v, a: Object.fromEntries(this.ps.map(p => [p.i, [p.life, p.steps]])), g: packGrid(this.owner) }); }
  // 방장이 나갔을 때 다른 기기가 마지막 상태에서 이어받는다.
  static restore(roster, st, grid, rand) {
    const s = new Sim(rand), S = readState(st), G = JSON.parse(grid);
    s.owner = readGrid(G.g); s.now = S.t; s.v = G.v + 1;
    for (const r of roster) {
      const q = S.p.find(q => q.i === r.i); if (!q) continue;
      const p = { ...r, ...q, bonus: Math.floor(q.max / (N * N) / STEP) }; s.ps.push(p); for (const c of p.tr) s.trail[c] = p.i;
    }
    if (S.b) s.boss = { x: S.b[0], y: S.b[1], tx: S.b[0], ty: S.b[1], w: 0 };
    return s;
  }
}

export function readState(s) {
  const o = JSON.parse(s);
  o.p = o.p.map(([i, x, y, d, life, hearts, area, max, kills, out, safe, steps, tr]) => ({ i, x, y, d, life, hearts, area, max, kills, out, safe, steps, tr: readTrail(tr) }));
  return o;
}
function packTrail(tr) { // 이어진 칸은 방향 한 글자, 끊긴 칸은 ,위치,
  let s = '', prev = null;
  for (const c of tr) { const k = prev === null ? -1 : [-N, 1, N, -1].indexOf(c - prev); s += k < 0 ? `,${c.toString(36)},` : k; prev = c; }
  return s;
}
function readTrail(s) {
  const out = []; let c = 0;
  s.split(',').forEach((part, k) => { if (k % 2) out.push(c = parseInt(part, 36)); else for (const ch of part) out.push(c += [-N, 1, N, -1][+ch]); });
  return out;
}
function packGrid(g) { let s = ''; for (let c = 0; c < g.length;) { let n = 1; while (g[c + n] === g[c]) n++; s += String.fromCharCode(65 + g[c]) + n.toString(36); c += n; } return s; }
export function readGrid(s) { const g = new Uint8Array(N * N); let c = 0; for (const [, o, n] of s.matchAll(/([A-Z])([0-9a-z]+)/g)) { const k = parseInt(n, 36); g.fill(o.charCodeAt(0) - 65, c, c + k); c += k; } return g; }
