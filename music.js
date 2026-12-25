// 배경음악. 음원 파일 없이 그 자리에서 연주한다. 1 달리기, 2 마지막 1분(빠르고 높게), 3 마지막 10초(경보)
const UP = [0, 0, 2, 3], hz = m => 440 * 2 ** ((m - 69) / 12);
const n = s => s.split(' ').map(v => v === '.' ? 0 : +v);
const LEAD = [ // 한 줄이 한 마디, 16칸
  n('76 . 76 79 . 76 . 71 . 74 . 76 . . 71 74'), n('76 . 76 79 . 83 . 81 . 79 . 78 . 74 . 71'), n('72 . 72 76 . 72 . 79 . 76 . 72 . . 76 79'), n('74 . 74 78 . 74 . 81 . 78 . 74 . 78 81 .'),
  n('83 . . 83 . 82 . 83 . . 79 . 76 . 79 .'), n('83 . . 83 . 82 . 83 . . 86 . 83 . 79 .'), n('84 . 83 . 81 . 79 . 76 . 79 . 81 . 84 .'), n('83 . 78 . 83 . 78 . 83 84 83 78 75 78 83 87')];
const ANSWER = [n('. . 64 . . . 67 . . . 71 . 70 . 71 .'), n('. . 64 . . . 67 . . . 74 . 71 . 67 .'), n('. . 60 . . . 64 . . . 67 . 71 . 72 .'), n('. . 62 . . . 66 . . . 69 . 72 . 74 .')]; // 가락이 쉬는 네 마디. 낮게 다가온다
const SKY = [ // 하늘을 나는 씩씩한 곡. Am F G Am | Dm F E E
  n('69 . . 69 72 . 76 . . 74 . 72 71 . 72 .'), n('77 . . 76 77 . 72 . . 69 . 72 77 . 76 .'), n('74 . . 74 71 . 67 . . 71 . 74 79 . 77 .'), n('76 . . . 76 74 72 71 72 . . 69 . . 71 72'),
  n('74 . . 74 77 . 81 . . 79 . 77 76 . 77 .'), n('81 . . 79 77 . 76 . . 77 . 72 69 . 72 .'), n('71 . 76 . 80 . 76 . 71 . 76 . 80 . 83 .'), n('83 . 80 . 76 . 74 . 71 74 76 80 83 80 76 71')];
const HOP = [ // 퀴즈 챕터의 통통 튀는 곡. C C F G | Am F G C
  n('72 . . 76 . . 79 . 76 . 72 . 74 . . .'), n('72 . . 76 . . 79 . 84 . 83 . 79 . . .'), n('81 . . 77 . . 72 . 77 . 81 . 79 . . .'), n('79 . . 74 . . 71 . 74 . 77 . 76 . 74 .'),
  n('76 . . 72 . . 69 . 72 . 76 . 81 . . .'), n('81 . . 77 . . 72 . 69 . 72 . 77 . . .'), n('79 . . 83 . . 79 . 74 . 71 . 74 . 77 .'), n('76 . 72 . 79 . 76 . 72 . . . . . 67 71')];
const FINAL = [ // 마지막 추격. Dm Dm Bb C | F C Gm A
  n('74 74 . 74 77 . 74 . 81 . 79 77 76 . 74 .'), n('74 74 . 74 77 . 81 . 86 . 84 81 79 . 77 .'), n('70 70 . 74 77 . 74 . 82 . 81 79 77 . 74 .'), n('72 72 . 76 79 . 76 . 84 . 82 79 76 . 72 .'),
  n('81 . 77 81 . 84 . 81 77 . 81 . 84 86 84 81'), n('79 . 76 79 . 84 . 79 76 . 79 . 82 84 82 79'), n('82 . 79 82 . 86 . 82 79 . 82 . 81 79 77 74'), n('73 76 81 76 73 76 81 85 88 85 81 85 88 . 85 81')];
export const SONGS = {
  last: { bpm: [0, 164, 184, 204], root: [38, 38, 34, 36, 41, 36, 43, 45], minor: [1, 1, 0, 0, 0, 0, 1, 0], lead: FINAL },
  chase: { bpm: [0, 152, 178, 200], root: [40, 40, 36, 38, 40, 43, 45, 47], minor: [1, 1, 0, 0, 1, 0, 1, 0], lead: LEAD, answer: ANSWER }, // Em Em C D | Em G Am B
  sky: { bpm: [0, 160, 180, 200], root: [45, 41, 43, 45, 38, 41, 40, 40], minor: [1, 0, 0, 1, 1, 0, 0, 0], lead: SKY },
  hop: { bpm: [0, 126, 140, 156], root: [36, 36, 41, 43, 45, 41, 43, 36], minor: [0, 0, 0, 0, 1, 0, 0, 0], lead: HOP, soft: true },
};
export class Music {
  constructor(ac) { this.ac = ac; this.out = ac.createGain(); this.out.gain.value = .55; const c = ac.createDynamicsCompressor(); this.out.connect(c).connect(ac.destination); const re = new Float32Array(20), im = new Float32Array(20); for (let k = 1; k < 20; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * .25); this.pulse = ac.createPeriodicWave(re, im); const b = this.hiss = ac.createBuffer(1, ac.sampleRate * .3, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; this.level = 0; this.song = SONGS.chase; }
  tone(wave, m, t, len, vol, to) { const { ac } = this, o = ac.createOscillator(), v = ac.createGain(); wave === 'pulse' ? o.setPeriodicWave(this.pulse) : o.type = wave; o.frequency.setValueAtTime(hz(m), t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(this.out); o.start(t); o.stop(t + len); }
  noise(t, len, vol, cut) { const { ac } = this, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = this.hiss; f.type = 'highpass'; f.frequency.value = cut; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(v).connect(this.out); s.start(t); s.stop(t + len); }
  step(k, t, level) { // 16분음표 한 칸
    const { bpm, root: ROOT, minor: MINOR, lead: LEAD, answer: ANSWER, soft } = this.song, bar = Math.floor(k / 16), i = k % 16, b = bar % 8, up = UP[level], S = 15 / bpm[level], root = ROOT[b] + up, rest = ANSWER && bar % 24 > 15 && b < 4, end = b === 7;
    if (soft ? i % 4 === 0 || i % 8 === 6 : i % 4 !== 1) this.tone('triangle', root + (i % 4 === 3 || soft && i % 8 > 3 ? 12 : 0), t, S * (soft ? 1.8 : 1.1), .2); if (i % 4 === 0 && !soft) this.tone('sawtooth', root, t, S * 1.6, .035);
    const m = rest ? ANSWER[b][i] : LEAD[b][i]; if (m) { this.tone('pulse', m + up, t, S * 1.9, .1); if (level > 1) this.tone('square', m + up - 12, t, S * 1.2, .025); }
    if (!soft || i % 4 === 2) this.tone('square', root + 24 + [0, MINOR[b] ? 3 : 4, 7, 12][(i * 3) % 4], t, S * .8, level > 1 ? .024 : .016);
    if (i % (soft ? 8 : 4) === 0 || (level > 1 && i === 14)) this.tone('sine', 60, t, .13, .5, 45); if (i % 8 === 4 || (end && i > 11)) this.noise(t, .12, .16, 1400); if (i % (soft ? 4 : 2) === 0 || level > 1) this.noise(t, .035, i % 4 === 2 ? .07 : .035, 7000);
    if (level === 3 && i % 4 < 2) this.tone('square', i % 4 ? 95 : 90, t, S * .9, .035); // 경보
  }
  set(level, name = 'chase') { // 매 프레임 불러도 된다. 0이면 멈춘다
    if (level) this.song = SONGS[name]; if (level === this.level) return; const was = this.level; this.level = level; if (!level) { clearInterval(this.timer); this.out.gain.setTargetAtTime(0, this.ac.currentTime, .04); return; }
    if (was) return; this.out.gain.cancelScheduledValues(this.ac.currentTime); this.out.gain.setTargetAtTime(.55, this.ac.currentTime, .01); this.k = 0; this.at = 0;
    this.timer = setInterval(() => { const now = this.ac.currentTime; if (this.ac.state !== 'running') return; if (this.at < now) this.at = now + .05; while (this.at < now + .2) { this.step(this.k++, this.at, this.level); this.at += 15 / this.song.bpm[this.level]; } }, 40);
  }
}
