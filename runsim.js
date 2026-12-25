// 타다닥런 규칙. 왼발과 오른발을 번갈아 누르면 달리고, 굴러오는 0점 시험지는 점프로 넘는다. 달리기는 저마다 자기 기기에서 돌본다
export const HEART = 5, HEART_MAX = 8, FULL = 520, TEAM = 70, RUN_MS = 120000, ATT_MS = 2300, WARN_MS = 1100, JUMP_MS = 900, HIT_MS = 80, REST_MS = 4000;
const NEAR = 110, PUSH = .17, SLOW = .85, TOP = 5; // 한 걸음에 붙는 빠르기, 저절로 줄어드는 빠르기, 1초에 가는 가장 먼 거리. 1초에 다섯 번쯤이면 가장 빠르다
export const attacks = ms => { const o = []; for (let t = 7000; t < ms - ATT_MS - 1200; t += t < ms * .5 ? 5000 : t < ms * .8 ? 4200 : 3600) o.push(Math.round(t)); return o; }; // 0점 시험지가 굴러오는 때. 갈수록 자주
// 100점 시험지가 발밑에 닿는 때. 0점 시험지 사이마다 두 장씩 온다. 낮은 것은 달리면서, 높은 것(up)은 점프해서 먹는다
export const goods = ms => { const a = [2500 - ATT_MS, ...attacks(ms)], o = []; a.forEach((t, k) => { const gap = (a[k + 1] ?? t + 3600) - t; [.36, .67].forEach((u, j) => { const at = Math.round(t + ATT_MS + gap * u); if (at < ms - 300) o.push({ at, up: (k + j) % 2 === 1 }); }); }); return o; };
// 1000점 만점: 달린 거리 450, 먹은 100점 시험지 300(열 장 중 여덟 장이면 만점), 뛰어넘은 0점 시험지 150, 남은 하트 100
export const runScore = (p, n, m) => Math.round(450 * Math.min(1, p.d / FULL) + 300 * Math.min(1, (p.got || 0) / (m * .8)) + 150 * p.dodge / n + 100 * Math.min(1, p.hearts / HEART));

export class Run {
  constructor({ start, end, buff = '' }) {
    Object.assign(this, { start, end, buff, now: start, at: attacks(end - start), goods: goods(end - start), gi: 0, k: -1, ev: [], v: 0, foot: -1, rest: 0, stun: 0, jumpAt: -1e9, paper: null, fever: false });
    this.d = this.words = this.dodge = this.combo = this.best = this.got = 0; this.hearts = HEART + (buff === 'heart' ? 2 : 0); this.shield = buff === 'shield' ? 2 : 0; // words는 걸음 수
  }
  get lift() { return this.air ? Math.sin((this.now - this.jumpAt) / JUMP_MS * Math.PI) : 0; } // 0 땅, 1 가장 높은 곳
  get air() { return this.now - this.jumpAt < JUMP_MS; }
  save() { return [Math.round(this.d), this.words, this.dodge, this.hearts, this.best, this.k, this.got].join('|'); }
  load(p) { for (const k of ['d', 'words', 'dodge', 'hearts', 'best', 'k', 'got']) this[k] = p[k]; }
  step(f) { // 0 왼발, 1 오른발. 같은 발을 두 번 누르면 나아가지 않는다
    if (this.now < this.start || this.rest || this.stun > this.now) return; if (f === this.foot) { this.ev.push(['same']); return; } this.foot = f; this.words++; this.v = Math.min(1, this.v + PUSH); this.ev.push(['step', f]);
  }
  jump() { if (this.now < this.start || this.rest || this.air) return; this.jumpAt = this.now; this.ev.push(['jump']); }
  hurt() { if (this.shield) { this.shield--; this.ev.push(['guard', this.shield]); return; } this.v = 0; this.combo = 0; this.hearts--; this.stun = this.now + 700; this.ev.push(['hurt', this.hearts]); if (this.hearts <= 0) { this.hearts = 0; this.rest = this.now + REST_MS; this.ev.push(['rest']); } }
  tick(now) {
    const dt = Math.min(.25, Math.max(0, now - this.now) / 1000); this.now = now; if (now < this.start) return; if (this.rest && now >= this.rest) { this.rest = 0; this.hearts = 3; }
    this.d += this.v * TOP * dt * (this.buff === 'speed' ? 1.1 : 1); if (!this.air) this.v *= Math.exp(-SLOW * dt); if (this.v < .02) this.v = 0;
    const p = this.paper; // 시험지가 발밑에 있는 동안 발이 땅 가까이 있으면 그 자리에서 바로 부딪힌다. 화면에 보이는 그대로다
    if (p && now >= p.until - HIT_MS && this.lift < .22 && (now < p.until + HIT_MS || !p.seen)) { this.paper = null; this.hurt(); } else if (p && now >= p.until - HIT_MS) p.seen = true;
    if (this.paper && now >= p.until + HIT_MS) { this.paper = null; { this.dodge++; this.combo++; this.best = Math.max(this.best, this.combo); this.ev.push(['dodge', this.combo]); } }
    const t = now - this.start; while (this.gi < this.goods.length) { // 100점 시험지: 스쳐 가는 짧은 동안 몸에 닿으면 먹고, 조금 빨라진다
      const q = this.goods[this.gi]; if (t < q.at - NEAR) break; if (!this.rest && t <= q.at + NEAR + 60 && (q.up ? this.lift > .4 : this.lift < .35)) { this.gi++; this.got++; this.v = Math.min(1, this.v + .25); this.ev.push(['good', this.got]); } else if (t > q.at + NEAR) this.gi++; else break;
    }
    let k = this.k; while (k + 1 < this.at.length && this.at[k + 1] <= t) k++; if (k > this.k) { this.k = k; if (this.fever) this.dodge++; else if (!this.rest && t - this.at[k] < 1200) { this.paper = { at: now, until: now + ATT_MS }; this.ev.push(['throw']); } }
  }
}
// 방장 기기는 기록만 모아 순위와 대왕의 남은 힘을 함께 보여 준다. 사람이 적으면 세균이 함께 달린다
export class RunBoard {
  constructor(qs, ps = []) { this.qs = qs; this.ps = ps; }
  add({ uid, name, char, buff, bot = false }) { let i = 1; while (this.ps.some(p => p.i === i)) i++; this.ps.push({ i, uid, name, char, buff, bot, d: 0, words: 0, dodge: 0, hearts: HEART, best: 0, k: -1, b: -1, got: 0 }); }
  remove(p) { this.ps = this.ps.filter(q => q !== p); }
  take(p, s) { const v = s.split('|').map(Number); if (v.length < 6 || v.length > 7 || v.some(x => !Number.isInteger(x))) return; const [d, words, dodge, hearts, best, k, got = p.got] = v; if (got < p.got || got > 99 || d < p.d || words < p.words || dodge < p.dodge || k < p.k || dodge > k + 1 || best > words || hearts > HEART_MAX || d > words * 1.4 + 3) return; Object.assign(p, { d, words, dodge, hearts: Math.max(0, hearts), best, k, got }); }
  tick(now, start, end) { const t = Math.max(0, now - start) / 1000, king = now >= kingAt(start, end); this.ps.filter(p => p.bot).forEach((p, n) => { p.d = Math.max(p.d, Math.round(t * [3.1, 2.4, 2.8][n % 3] + Math.sin(t / 7 + n * 2) * 7 - Math.sin(n * 2) * 7)); p.got = Math.max(p.got, Math.floor(t / 3.5)); }); for (const p of this.ps) if (king && p.b < 0) p.b = p.d; } // b: 대왕이 나타난 때의 거리
  roster() { return this.ps.map(({ i, uid, name, char, buff, bot }) => ({ i, uid, name, char, buff: buff || '', bot: !!bot })); }
  state(now) { return JSON.stringify({ t: Math.round(now), p: this.ps.map(p => [p.i, p.d, p.words, p.dodge, p.hearts, p.best, p.k, p.b, p.got]) }); }
  static restore(roster, qs, st) { const o = readRun(st); return new RunBoard(qs, roster.map(r => ({ ...r, ...o.p.find(p => p.i === r.i) }))); }
}
export const kingAt = (start, end) => end - (end - start) / 4; // 마지막 4분의 1, 30초
export const kingLeft = (ps, ms) => { const on = ps.filter(p => p.b >= 0); return on.length ? Math.max(0, 1 - on.reduce((a, p) => a + p.d - p.b, 0) / (on.length * TEAM * ms / RUN_MS)) : 1; }; // 대왕의 남은 힘(0에서 1). 대왕이 나타난 뒤에 달린 거리를 모두 더한다
export function readRun(s) { const o = JSON.parse(s); o.p = o.p.map(([i, d, words, dodge, hearts, best, k, b, got = 0]) => ({ i, d, words, dodge, hearts, best, k, b, got })); return o; }
