// 폴짝OX 규칙. 화면과 통신을 모르는 순수한 계산만 둔다.
export const COLS = 15, ROWS = 5;              // 왼쪽 여섯 칸은 O섬, 가운데 세 칸은 다리, 오른쪽 여섯 칸은 X섬
export const Q_MS = 10000, SHOW_MS = 4500, CYCLE = Q_MS + SHOW_MS, COUNT = 16; // 고르기 10초, 풀이 4.5초, 열여섯 문제(3분 52초)
const GRACE = 300;                             // 마지막 순간의 걸음이 도착할 때까지 잠깐 기다린다
export const HEART = 5, HEART_MAX = 8, SHIELD = 2;
export const side = x => x < 6 ? 'O' : x > 8 ? 'X' : '';
export const slot = i => { const k = (i - 1) % 15; return [6 + [1, 0, 2][(k / 5) | 0], [2, 1, 3, 0, 4][k % 5]]; }; // 문제가 바뀌면 다리 위 제자리로

// 과목마다 고르게 뽑고, O와 X가 한쪽으로 쏠리지 않게 한다
export function draw(quiz, n = COUNT, rand = Math.random) {
  const mix = a => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (rand() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
  let pick = []; for (let t = 0; t < 60; t++) {
    const by = {}; for (const k of mix(quiz.map((_, k) => k))) (by[quiz[k][0]] ??= []).push(k); const piles = mix(Object.values(by)); pick = [];
    for (let k = 0; pick.length < Math.min(n, quiz.length); k++) { const c = piles[k % piles.length].pop(); if (c !== undefined) pick.push(c); }
    const o = pick.filter(k => quiz[k][2]).length; if (Math.abs(o - n / 2) <= Math.max(1, n / 8)) break;
  }
  return mix(pick);
}
// 1000점 만점: 정답 600, 가장 길게 이어 맞힌 수 200, 빨리 고르기 100, 남은 하트 100
export const oxScore = (p, n) => Math.round(600 * p.ok / n + 200 * p.best / n + 100 * p.fast / n + 100 * Math.min(1, p.hearts / HEART_MAX));

export class OxSim {
  constructor(quiz, qs, start, rand = Math.random) { Object.assign(this, { quiz, qs, start, rand, ps: [], now: start, k: -1, res: null, v: 0 }); }
  add({ uid, name, char, buff, bot }) {
    let i = 1; while (this.ps.some(p => p.i === i)) i++; const [x, y] = slot(i);
    const p = { i, uid, name, char, buff, bot: !!bot, x, y, hearts: HEART + (buff === 'heart' ? 2 : 0), ok: 0, streak: 0, best: 0, fast: 0, shield: buff === 'shield' ? SHIELD : 0, rest: -1, at: 0 }; this.ps.push(p); return p;
  }
  remove(p) { this.ps = this.ps.filter(q => q !== p); }
  get left() { return Math.max(0, Q_MS - (this.now - this.start) % CYCLE); }
  // 참가자 기기가 알려 준 자리. 다른 문제에서 온 소식이나 시간이 지난 뒤의 걸음은 받지 않는다
  move(p, k, x, y) {
    if (k !== this.k || this.res || p.rest === k || !(x >= 0 && x < COLS && y >= 0 && y < ROWS)) return; x |= 0; y |= 0;
    if (side(x) !== side(p.x)) p.at = Math.min(Q_MS, (this.now - this.start) % CYCLE); p.x = x; p.y = y;
  }
  tick(now) {
    this.now = now; const t = now - this.start; if (t < 0) return; const k = Math.floor(t / CYCLE); if (k >= this.qs.length) return;
    if (k !== this.k) { if (this.k >= 0 && !this.res) this.judge(); this.k = k; this.res = null; this.v++; for (const p of this.ps) { [p.x, p.y] = slot(p.i); p.at = Q_MS; if (p.rest >= 0 && p.rest < k) { p.rest = -1; p.hearts = 3; } if (p.bot) p.go = null; } }
    if (t % CYCLE < Q_MS) for (const p of this.ps) { if (p.bot) this.wander(p, t % CYCLE); } else if (!this.res && t % CYCLE >= Q_MS + GRACE) this.judge();
  }
  judge() {
    const [, , a, why] = this.quiz[this.qs[this.k]], ans = a ? 'O' : 'X', w = [];
    for (const p of this.ps) {
      if (p.rest === this.k) continue; const good = side(p.x) === ans; if (good) w.push(p.i); if (p.bot) continue;
      if (good) { p.ok++; p.streak++; p.best = Math.max(p.best, p.streak); p.fast += +(1 - p.at / Q_MS).toFixed(3); if (p.streak % 3 === 0) p.hearts = Math.min(HEART_MAX, p.hearts + 1); }
      else if (p.shield) p.shield--; else { p.streak = 0; if (--p.hearts <= 0) { p.hearts = 0; p.rest = this.k + 1; } }
    }
    this.res = { a: ans, why, w }; this.v++;
  }
  wander(p, t) { // 세균은 문제를 읽지 않고 아무 섬으로나 뛴다. 가끔 마음을 바꾼다
    p.go ??= { x: this.rand() < .5 ? (this.rand() * 6) | 0 : 9 + ((this.rand() * 6) | 0), y: (this.rand() * ROWS) | 0, t: 800 + this.rand() * 4500, again: this.rand() < .35 };
    if (t < p.go.t) return; p.go.t += 230; if (p.x !== p.go.x) p.x += Math.sign(p.go.x - p.x); else if (p.y !== p.go.y) p.y += Math.sign(p.go.y - p.y); else if (p.go.again && t < 7000) p.go = { x: 14 - p.x, y: p.y, t: t + 600, again: false };
  }
  // ---- 네트워크로 보내는 모양 ----
  roster() { return this.ps.map(p => ({ i: p.i, uid: p.uid, name: p.name, char: p.char, buff: p.buff || '', bot: p.bot })); }
  state() { return JSON.stringify({ t: Math.round(this.now), p: this.ps.map(p => [p.i, p.x, p.y, p.hearts, p.ok, p.streak, p.best, +p.fast.toFixed(3), p.shield, p.rest, Math.round(p.at)]) }); }
  board() { const q = this.quiz[this.qs[this.k]]; return JSON.stringify({ k: this.k, n: this.qs.length, s: q?.[0] || '', q: q?.[1] || '', r: this.res }); } // 답은 고르기가 끝난 뒤에만 보낸다
  static restore(quiz, qs, start, roster, st, board, rand) {
    const s = new OxSim(quiz, qs, start, rand), S = readOx(st), B = JSON.parse(board); s.k = B.k; s.res = B.r; s.now = S.t; s.v = 1;
    for (const r of roster) { const q = S.p.find(q => q.i === r.i); if (q) s.ps.push({ ...r, ...q }); } return s;
  }
}
export function readOx(s) { const o = JSON.parse(s); o.p = o.p.map(([i, x, y, hearts, ok, streak, best, fast, shield, rest, at]) => ({ i, x, y, hearts, ok, streak, best, fast, shield, rest, at })); return o; }
