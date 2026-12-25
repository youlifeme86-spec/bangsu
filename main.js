import { Sim, N, PLAY_MS, scoreOf } from './sim.js?v=8';
import { LocalNet, FirebaseNet } from './net.js?v=8';
import { Game } from './game.js?v=8';
import { OxSim, draw, oxScore, CYCLE, COUNT } from './oxsim.js?v=8';
import { Ox } from './ox.js?v=8';
import { Board, chickScore, CYCLE as CK_MS, COUNT as CK_COUNT, drawPick as pickQs } from './chicksim.js?v=8';
import { Chick } from './chick.js?v=8';
import { TailSim, tailScore } from './tailsim.js?v=8';
import { Tail } from './tail.js?v=8';
import { SkyBoard, skyScore, count as skCount, CYCLE as SK_MS } from './skysim.js?v=8';
import { Sky } from './sky.js?v=8';
import { RunBoard, RUN_MS, attacks, goods, runScore } from './runsim.js?v=8';
import { Chase } from './run.js?v=8';
import { Music } from './music.js?v=8';
import { OX, PICK, PICK5 } from './quiz.js?v=8';
import { HEROES, COLORS, SCENES, DEMOS, STAR, buffArt, dotPx, face, home, math, mk, sizeTo, gemArt, clearText, ready as artReady } from './art.js?v=8';
import { firebaseConfig } from './config.js?v=8';

const $ = id => document.getElementById(id), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), Q = new URLSearchParams(location.search);
const emu = local && Q.has('emu'), config = emu ? { apiKey: 'x', projectId: 'demo-bangsu', databaseURL: 'https://demo-bangsu-default-rtdb.firebaseio.com' } : firebaseConfig;
const playMs = local && Q.has('sec') ? Q.get('sec') * 1000 : PLAY_MS;
const runMs = local && Q.has('sec') ? playMs : RUN_MS; // 발을 계속 구르는 챕터 6만 2분
const STEPS = { opening: 90000, char: 20000, story: 5000, buff: 4000 }, ORDER = Object.keys(STEPS); // 출동 준비는 각자 속도로 하고 대기창에서 모인다
const BACK_MS = 5000, PAGE_MS = [5000, 4000, 4000, 4000]; // 챕터 이야기 한 장, 하는 방법 세 장. 장마다 따로 세고 저절로 넘어간다
const PREP_MS = 160000;
const BREAD = { id: 'heart', name: '따뜻한 호빵', say: '하트 2개를 더 받아요' };
const BOTS = { 1: [['five', '5분만 더'], ['lazy', '귀찮아'], ['sleepy', '늦잠군단']], 2: [['forgot', '까먹었어'], ['dunno', '몰라몰라'], ['someday', '나중에할게']], 6: [['five', '5분만 더'], ['onemore', '한 판만 더'], ['later', '좀이따할게']], 4: [['tomorrow', '내일 할래'], ['video', '영상 하나만 더'], ['later', '좀이따할게']] };
const bot = k => { const [char, name] = BOTS[ch()][k % 3], n = Math.floor(k / 3); return { uid: 'bot' + k, name: n ? `${name} ${n + 1}` : name, char, bot: true }; }; // 게임마다 다른 세균 셋이 돌아가며 나온다
const OPENING = [['plan', '곧 마지막 겨울방학이 시작된다. 생활계획표도 멋지게 그려서 벽에 붙였다.'], ['bite', '그런데 이상하다! 계획표에 구멍이 났다. 누가 내 방학을 갉아먹고 있다!'], ['gang', '늦잠군단, 좀이따할게 세균, 나중에할게 세균, 그리고 공부가너무싫어 대왕의 짓이었다.'], ['heroes', '세균들을 해치우기 위해 오늘, 방학수호대가 출동한다!']];
const CHAPTER1 = [['meadow', '늦잠군단이 방학 땅을 쿨쿨 재워 버렸다. 잠든 땅을 깨워서 되찾자!', '챕터 1. 땅땅내땅'], // 이야기 한 장, 그다음 하는 방법 세 장: 기본, 조심할 것, 더 잘하는 법
  ['home', '내 땅 밖으로 나가 선을 그어요. 내 땅으로 돌아오면 선 안쪽이 모두 내 땅이 돼요.', '하는 방법 1. 땅 넓히기'],
  ['cut', '돌아오기 전에 누가 내 선을 밟으면 선이 사라져요. 하트도 하나 줄어요. 밟히기 전에 돌아와요!', '하는 방법 2. 선 지키기'],
  ['over', '남의 땅도 지나갈 수 있어요. 선으로 두르고 내 땅으로 돌아오면 내 땅으로 바뀌어요.', '하는 방법 3. 땅 빼앗기']];
const CHAPTER2 = [['mix', '나중에할게 세균이 O와 X를 뒤섞어 놓았다. 진짜 답이 있는 섬으로 폴짝 뛰자!', '챕터 2. 폴짝OX'],
  ['oxgo', '문제가 맞으면 O섬, 틀리면 X섬으로 폴짝 뛰어요. 10초 안에 골라요!', '하는 방법 1. 섬 고르기'],
  ['oxgerm', '틀린 섬은 물에 풍덩! 하트가 하나 줄어요. 아무 데나 뛰는 세균을 따라가지 마요.', '하는 방법 2. 세균에게 속지 않기'],
  ['oxrow', '세 문제를 이어서 맞힐 때마다 하트를 하나 얻어요. 길게 이을수록 점수도 높아요.', '하는 방법 3. 이어서 맞히기']];
const CHAPTER3 = [['loose', '좀이따할게 세균이 병아리들을 마당에 풀어 놓고 놀고 있다. 병아리들을 집으로 데려가자!', '챕터 3. 구구삐약'],
  ['ckcall', '병아리 가까이 가서 노란 구구! 단추를 눌러요. 부른 병아리가 졸졸 따라와요.', '하는 방법 1. 구구 부르기'],
  ['ckhome', '정답이 적힌 집으로 데려가요. 반짝이는 보라 삐약은 점수를 훨씬 더 줘요!', '하는 방법 2. 정답 집 찾기'],
  ['ckgerm', '화난 세균에 부딪히면 병아리가 흩어져요. 틀린 집에 가면 하트도 하나 줄어요.', '하는 방법 3. 세균 피하기']];
const CHAPTER4 = [['unravel', '세균들이 방학 목도리를 풀어서 풀밭에 흩어 놓았다. 털실을 모아 목도리를 쭉쭉 이어 가자!', '챕터 4. 쭉쭉꼬리'],
  ['tleat', '털실을 모으면 목도리가 길어져요. 반짝이는 황금 털실은 다섯 칸이에요.', '하는 방법 1. 털실 모으기'],
  ['tlhit', '얼굴이 남의 목도리에 닿으면 절반이 풀려요. 상대 앞을 막으면 상대가 풀려요!', '하는 방법 2. 부딪히지 않기'],
  ['tldash', '노란 쭉쭉! 단추를 누르면 빨라지고 조금 짧아져요. 동그란 아이템은 먹자마자 힘이 나요.', '하는 방법 3. 쭉쭉 달리기와 아이템']];
const CHAPTER5 = [['raid', '세균들이 하늘로 달아나며 방학 시간을 뿌리고 있다. 전투기를 타고 공부가너무싫어 대왕을 물리치자!', '챕터 5. 세균팡팡'],
  ['skfly', '전투기를 움직이면 총알은 저절로 나가요. 분홍 총알과 세균은 피해요.', '하는 방법 1. 날아다니며 팡팡'],
  ['skask', '문제가 나오면 총알이 멈춰요. 정답 풍선 줄로 가면 하트와 선물이 내려와요.', '하는 방법 2. 정답 풍선 찾기'],
  ['skgift', '선물은 모아 두었다가 아이템 단추를 눌러 써요. 마지막 1분에는 대왕이 나와요!', '하는 방법 3. 선물 받고 대왕 물리치기']];
const CHAPTER6 = [['chase', '아무것도 안 하고 초4가 된 아이가 0점 대왕이 되었다! 마지막 방학 조각을 가져갔다. 누구보다 빨리 달려 따라잡자!', '챕터 6. 타다닥런'],
  ['rnstep', '왼발, 오른발을 번갈아 타다닥! 빨리 누를수록 빨라져요. 친구보다 멀리 달려요.', '하는 방법 1. 타다닥 달리기'],
  ['rnjump', '0점 시험지는 점프로 넘고, 100점 시험지는 먹어요! 먹을수록 점수가 올라요.', '하는 방법 2. 넘고 먹기'],
  ['rnteam', '마지막 30초에 0점 대왕이 나타나요. 다 함께 쫓아가 잡고 결승선을 지나요!', '하는 방법 3. 대왕 잡고 결승선으로']];
// 챕터마다 다른 것: 이름, 첫 장면, 이야기와 하는 방법, 아이템, 끝난 뒤의 버튼
const CH = {
  1: { name: '땅땅내땅', open: OPENING, story: CHAPTER1, buffs: [{ id: 'speed', name: '번개 운동화', say: '15% 더 빨리 달려요' }, { id: 'land', name: '넓은 돗자리', say: '두 배 넓은 땅에서 시작해요' }, BREAD], next: '챕터 2로 가기' },
  2: { name: '폴짝OX', open: [['saved', '땅땅내땅 조각을 되찾았다! 다음은 폴짝OX 조각이다.', '챕터 1 완료!']], story: CHAPTER2, buffs: [{ id: 'spring', name: '용수철 신발', say: '한 번에 두 칸씩 뛰어요' }, { id: 'shield', name: '튼튼 방패', say: '2번까지 틀려도 괜찮아요' }, BREAD], next: '챕터 3으로 가기' },
  3: { name: '구구삐약', open: [['saved2', '폴짝OX 조각도 되찾았다! 다음은 구구삐약 조각이다.', '챕터 2 완료!']], story: CHAPTER3, buffs: [{ id: 'horn', name: '큰 나팔', say: '더 먼 병아리도 불러요' }, { id: 'feed', name: '고소한 모이', say: '세균을 만나도 3번은 안 흩어져요' }, BREAD], next: '챕터 4로 가기' },
  4: { name: '쭉쭉꼬리', open: [['saved3', '구구삐약 조각도 되찾았다! 다음은 쭉쭉꼬리 조각이다.', '챕터 3 완료!']], story: CHAPTER4, buffs: [{ id: 'guard', name: '눈꽃 방패', say: '부딪혀도 2번은 안 풀려요' }, { id: 'boots', name: '번개 장화', say: '쭉쭉 달려도 안 짧아져요' }, { id: 'pouch', name: '행운 주머니', say: '주운 아이템 힘이 두 배 오래가요' }], next: '챕터 5로 가기' },
  5: { name: '세균팡팡', open: [['saved4', '쭉쭉꼬리 조각도 되찾았다! 다음은 세균팡팡 조각이다.', '챕터 4 완료!']], story: CHAPTER5, buffs: [{ id: 'guard', name: '눈꽃 방패', say: '총알을 2번 막아 줘요' }, { id: 'buddy', name: '병아리 짝꿍', say: '끝까지 옆에서 함께 쏴요' }, { id: 'luck', name: '선물 보따리', say: '선물이 두 배 자주 나와요' }], next: '챕터 6으로 가기' },
  6: { name: '타다닥런', open: [['saved5', '세균팡팡 조각도 되찾았다! 이제 마지막 타다닥런 조각만 남았다.', '챕터 5 완료!']], story: CHAPTER6, buffs: [{ id: 'speed', name: '번개 운동화', say: '10% 더 멀리 달려요' }, { id: 'shield', name: '튼튼 방패', say: '시험지를 2번 막아 줘요' }, BREAD], next: '마지막 이야기 보기' },
};
const LAST = 6; let ending = false; // ending: 마지막 이야기까지 보고 최종 순위를 보는 중
const winners = () => { const l = Object.values(finals || {}).sort((a, b) => total(b) - total(a)); return l.filter(p => total(p) === total(l[0])); };
function lastStory() { const w = winners(); STAR.id = w[0]?.char || char; STAR.name = w[0]?.name || ''; const who = w.map(p => p.name).slice(0, 3).join(', ') || '우리 대원'; return [['saved6', '여섯 조각이 모두 모였다! 구멍 났던 생활계획표가 다시 꽉 찼다.', '챕터 6 완료!'], ['finale', '0점 대왕이 털썩 주저앉아 말했다. "나도 이제 조금씩 해 볼래!" 세균들도 모두 사라졌다.', '마지막 이야기'], ['master', `그런데 1등 대원 ${who}의 정체는? 깊은 숲속에서 공부를 단련한 스승님이 몰래 보낸 인물이었다!`, '1등의 비밀'], ['master2', '스승님이 말했다. "잘했구나! 남은 방학도 하루에 조금씩, 너희 힘으로 채워 보렴."', '방학을 되찾았다!']]; }
function toFinal() { ending = true; rankTab = 'all'; show('rank'); drawRank(); beep([523, 0], [659, .15], [784, .3], [1046, .45, .5]); }
const ch = () => phase?.ch || 1, asks = c => local && Q.has('n') ? +Q.get('n') : c === 3 ? CK_COUNT : COUNT; let firstCh = local && Q.has('ch') ? +Q.get('ch') : 1, from = 'opening';
const only = +document.body.dataset.only || 0; // 한 챕터만 해 보는 연습판. from은 출동 준비를 시작하는 단계

let net, phase = null, players = {}, host = null, owner = null, hbAt = 0, raw = {}, roster = null, sim = null, inputs = {}, lastPhase = '', char = 'squirrel', buff = 'speed', finals = null, sentAt = 0, outbox = null;
const me = () => players[net?.uid], isHost = () => host === net?.uid, alive = () => Object.entries(players).filter(([, p]) => p.on && p.name).sort((a, b) => a[1].joined - b[1].joined);
const wire = { net: { get uid() { return net?.uid; }, now: () => net?.now() ?? Date.now() }, send: s => { outbox = s; flush(); }, onEvent: event, tags: $('tags') };
const game = new Game({ canvas: $('game'), mini: $('mini'), ...wire }), ox = new Ox({ canvas: $('oxCanvas'), quiz: $('quiz'), ...wire }), coop = new Chick({ canvas: $('ckCanvas'), quiz: $('quiz'), homes: $('homes'), bank: PICK, ...wire }), tail = new Tail({ canvas: $('tlCanvas'), mini: $('mini'), ...wire }), sky = new Sky({ canvas: $('skCanvas'), quiz: $('quiz'), homes: $('homes'), bank: PICK5, ...wire }), chase = new Chase({ canvas: $('rnCanvas'), box: $('rn'), ...wire }), view = () => [, game, ox, coop, tail, sky, chase][ch()];
function flush() { if (!outbox || performance.now() - sentAt < 90) return; sentAt = performance.now(); net.set('in/' + net.uid, `${phase.at}|${outbox}`); outbox = null; }

// ---- 소리 ----
let ac, mute = false; const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} }, load = k => { try { return localStorage.getItem(k); } catch { return null; } };
function beep(...notes) { if (mute) return; try { ac ??= new AudioContext(); notes.forEach(([f, t, d = 0.12]) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + t; o.type = 'square'; o.frequency.value = f; v.gain.setValueAtTime(0.045, s); v.gain.exponentialRampToValueAtTime(0.001, s + d); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + d); }); } catch {} }
let music; const SONG = [, 'chase', 'hop', 'hop', 'chase', 'sky', 'last']; // 챕터마다 다른 배경음악. 마지막 1분과 10초에 점점 급해진다
function tune(now) { const left = phase?.end - now, on = phase?.k === 'play' && now >= phase.at + 4000 && left > 0 && !mute && !document.hidden; if (!on) return music?.set(0); try { ac ??= new AudioContext(); music ??= new Music(ac); music.set(left < 10000 && ch() !== 2 && ch() !== 3 ? 3 : left < (ch() === 6 ? 30000 : 60000) ? 2 : 1, SONG[ch()]); } catch {} }
$('mute').onclick = () => { mute = !mute; $('mute').textContent = mute ? '소리 끔' : '소리 켬'; };
let toastT; function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 1700); }
const TLITEM = { 4: '눈꽃 방패! 한 번 막아 줘요', 5: '번개! 5초 동안 빨라요', 6: '유령 망토! 목도리를 통과해요', 7: '얼음 폭탄! 가까운 상대가 느려져요', 8: '자석! 털실을 끌어와요', 9: '가위! 가까운 상대를 싹둑' };
function event(k, v) {
  if (k === 'claim') { beep([520, 0], [780, 0.08]); if (v > 0.01) toast(`땅 ${(v * 100).toFixed(1)}% 넓혔다!`); }
  if (k === 'hurt') { beep([240, 0, 0.2], [160, 0.12, 0.3]); toast(v.hearts > 0 ? '앗! 선이 끊겼어요' : '하트를 다 썼어요. 5초 쉬고 3개로 다시 시작해요'); }
  if (k === 'kill') { beep([660, 0], [880, 0.07], [1100, 0.14]); toast('상대의 선을 끊었다!'); }
  if (k === 'heart') { beep([700, 0], [930, 0.1]); toast('땅을 넓혀서 하트를 얻었다!'); }
  if (k === 'hop') beep([v ? 560 : 440, 0, .05]);
  if (k === 'ask') { beep([660, 0], [880, .09]); drawQuiz(); }
  if (k === 'answer') drawQuiz();
  if (k === 'right') { beep([660, 0], [880, .08], [1100, .16, .25]); toast(v.streak > 1 ? `정답! ${v.streak}번 연속` : '정답!'); }
  if (k === 'oxheart') setTimeout(() => { beep([700, 0], [930, .1]); toast('3번 이어 맞혀서 하트를 얻었다!'); }, 1300);
  if (k === 'wrong') { beep([240, 0, .2], [160, .12, .3]); toast('풍덩! 하트가 하나 줄었어요'); }
  if (k === 'shield') { beep([300, 0], [500, .1]); toast(v.shield ? '방패가 막아 줬다! 한 번 남았어요' : '방패가 막아 줬다! 이제 다 썼어요'); }
  if (k === 'rest') { beep([240, 0, .2], [160, .12, .3]); toast('하트를 다 썼어요. 한 문제 쉬고 3개로 다시 시작해요'); }
  if (k === 'ck-call') beep([520, 0, .07], [390, .09, .09], ...(v ? [[1200, .22, .05], [1400, .29, .05]] : []));
  if (k === 'ck-tip') $('call').classList.toggle('hop', v);
  if (k === 'ck-ask') { beep([660, 0], [880, .09]); drawQuiz(); }
  if (k === 'ck-shut') { beep([440, 0], [330, .1]); drawQuiz(); }
  if (k === 'ck-save') beep([1000 + Math.random() * 500, 0, .05]);
  if (k === 'ck-violet') { beep([784, 0, .07], [1175, .07, .07], [1568, .14, .25]); toast('보라 삐약! 점수를 더 받았어요'); }
  if (k === 'ck-right') { beep([660, 0], [880, .08], [1100, .16, .25]); toast('정답! 더 데려와요'); drawQuiz(); }
  if (k === 'ck-heart') setTimeout(() => { beep([700, 0], [930, .1]); toast('3번 이어 맞혀서 하트를 얻었다!'); }, 1300);
  if (k === 'ck-wrong') { beep([240, 0, .2], [160, .12, .3]); toast('틀린 집이에요!'); }
  if (k === 'ck-rest') { beep([240, 0, .2], [160, .12, .3]); toast('4초 쉬고 하트 3개로 다시!'); }
  if (k === 'ck-bump') { beep([300, 0, .1], [200, .1, .2]); toast('앗! 병아리가 흩어졌어요'); }
  if (k === 'ck-feed') { beep([300, 0], [500, .1]); toast('모이 덕분에 안 흩어졌다!'); }
  if (k === 'ck-empty') toast('병아리와 함께 와야 열려요');
  if (k === 'tl-eat') beep([v > 1 ? 880 : 620 + Math.random() * 120, 0, .05]);
  if (k === 'tl-hurt') { beep([240, 0, 0.2], [160, 0.12, 0.3]); toast(v.hearts > 0 ? '쿵! 얼굴이 닿아서 절반 풀렸어요' : '하트를 다 썼어요. 5초 쉬고 3개로 다시!'); }
  if (k === 'tl-kill') { beep([660, 0], [880, 0.07], [1100, 0.14]); toast('상대가 내 목도리에 부딪혔다!'); }
  if (k === 'tl-heart') { beep([700, 0], [930, 0.1]); toast('길어져서 하트를 얻었다!'); }
  if (k === 'tl-item') { beep([784, 0, .07], [988, .07, .07], [1319, .14, .2]); toast(TLITEM[v]); }
  if (k === 'tl-guard') { beep([300, 0], [500, .1]); toast(v ? `방패가 막아 줬다! ${v}개 남았어요` : '방패가 막아 줬다! 이제 다 썼어요'); }
  if (k === 'tl-ice') { beep([1400, 0, .1], [1050, .1, .1], [700, .2, .25]); toast('꽁꽁! 3초 동안 느려져요'); }
  if (k === 'tl-cut') { beep([900, 0, .05], [300, .08, .15]); toast('싹둑! 목도리 끝이 잘렸어요'); }
  if (k === 'tl-rain') { beep([523, 0], [659, 0.1], [784, 0.2], [1046, 0.3, 0.3]); toast('마지막 1분! 서둘러!'); }
  if (k === 'tl-short') toast('털실을 더 모아야 달릴 수 있어요');
  if (k === 'sk-pop') beep([500 + Math.random() * 160, 0, .06], [260, .05, .08]);
  if (k === 'sk-hurt') { beep([240, 0, .2], [160, .12, .3]); }
  if (k === 'sk-rest') { beep([240, 0, .2], [160, .12, .3]); toast('하트를 다 썼어요. 4초 쉬고 3개로 다시!'); }
  if (k === 'sk-bag') { beep([660, 0, .06], [880, .06, .1]); drawBag(); }
  if (k === 'sk-item') drawBag();
  if (k === 'sk-guard') beep([300, 0], [500, .1]);
  if (k === 'sk-item') beep([784, 0, .07], [988, .07, .07], [1319, .14, .2]);
  if (k === 'sk-ask') { beep([660, 0], [880, .09]); $('toast').classList.remove('on'); drawQuiz(); }
  if (k === 'sk-right') { beep([660, 0], [880, .08], [1100, .16, .25]); drawQuiz(); }
  if (k === 'sk-wrong') { beep([300, 0, .15], [220, .12, .25]); drawQuiz(); }
  if (k === 'sk-boss') { beep([180, 0, .4], [150, .3, .5]); toast('공부가너무싫어 대왕 등장!'); }
  if (k === 'sk-bossdown') { beep([523, 0], [659, .1], [784, .2], [1046, .3, .4]); toast('대왕을 물리쳤다!'); }
  if (k === 'rn-step') beep([v ? 300 : 220, 0, .045]);
  if (k === 'rn-throw') beep([700, 0, .1], [500, .1, .1], [350, .2, .2]);
  if (k === 'rn-dodge') beep([520, 0, .06], [780, .06, .06], [1040, .12, .15]);
  if (k === 'rn-good') beep([880, 0, .06], [1175, .06, .06], [1568, .12, .12]);
  if (k === 'rn-guard') beep([300, 0], [500, .1]);
  if (k === 'rn-hurt') beep([240, 0, .2], [160, .12, .3]);
  if (k === 'rn-rest') toast('하트를 다 썼어요. 4초 쉬고 3개로 다시!');
  if (k === 'rn-jump') beep([420, 0, .06], [630, .05, .06], [840, .1, .08]);
  if (k === 'rn-king') { beep([180, 0, .4], [150, .3, .5]); toast('0점 대왕이 나타났다! 쫓아가자!'); }
  if (k === 'rn-down') { beep([523, 0], [659, .1], [784, .2], [1046, .3, .4]); }
  if (k === 'boss') { beep([180, 0, 0.4], [150, 0.3, 0.5]); toast('알람끄기 대왕 등장!'); }
}

function drawChickQuiz() {
  const y = coop.yard, q = y && y.k >= 0 && PICK[y.qs[y.k]]; $('quiz').className = q && !y.open ? 'isO' : ''; $('qTop').textContent = q ? `문제 ${y.k + 1} / ${y.qs.length}  ${q[0]}` : ''; math($('qText'), q ? q[1] : '곧 첫 문제가 나와요!'); math($('qWhy'), !q ? '' : y.open ? (y.right ? '맞았어요! 병아리를 더 데려와요' : '정답 집으로 병아리를 데려가요') : `정답은 ${q[2][0]}`);
}
function drawSkyQuiz() { // 문제가 나왔을 때만 팻말을 보여 준다
  const s = sky.sky, on = s && s.k >= 0 && s.calm, q = on && PICK5[s.qs[s.k]]; $('quiz').className = !on ? 'off' : s.open ? '' : 'isO'; if (!on) return; $('qTop').textContent = `문제 ${s.k + 1} / ${s.qs.length}  ${q[0]}`; math($('qText'), q[1]); math($('qWhy'), s.open ? '정답 풍선 줄로 날아가요' : s.gates[s.picked]?.ok ? '정답! 하트와 선물을 받아요' : `정답은 ${q[2][0]}`);
}
function drawQuiz() { if (ch() === 5) return drawSkyQuiz(); if (ch() === 3) return drawChickQuiz(); // 답은 방장 기기가 고르기가 끝난 뒤에만 알려 준다
  const b = ox.board; if (!b || b.k < 0) { $('qTop').textContent = ''; math($('qText'), '곧 첫 문제가 나와요!'); math($('qWhy'), ''); $('quiz').className = ''; return; }
  $('qTop').textContent = `문제 ${b.k + 1} / ${b.n}  ${b.s}`; math($('qText'), b.q); $('quiz').className = b.r ? 'is' + b.r.a : ''; math($('qWhy'), b.r ? `정답은 ${b.r.a}! ${b.r.why}` : '맞으면 O섬, 틀리면 X섬!');
}

// ---- 화면 ----
const show = id => { for (const s of document.querySelectorAll('section')) s.classList.toggle('on', s.id === id); if (id === 'home') drawHome(); };
const node = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
let tick = 0;
let artOn = false;
function drawHome() { if (!artOn) return; const c = $('homeArt'), W = innerWidth, H = innerHeight, D = dotPx(Math.min(W, H) >= 560 ? 3 : 2); c.width = Math.ceil(W / D); c.height = Math.ceil(H / D); c.style.width = c.width * D + 'px'; c.style.height = c.height * D + 'px'; clearText(c); home(c.getContext('2d'), c.width, c.height, tick, W <= 760 || W < H); }
setInterval(() => { tick++; if (document.hidden) return; if ($('home').classList.contains('on')) drawHome(); else if (artOn && $('story').classList.contains('on') && SCENES[pages[page]?.[0]]) drawScene(); }, 160);
// 도트 글꼴과 그림이 어떤 배율에서도 정수 배가 되게 맞춘다
function fit() { const r = document.documentElement.style; for (const k of [2, 3, 4, 5]) r.setProperty('--p' + k, dotPx(k) + 'px'); r.setProperty('--ph', dotPx(2.5) + 'px');
  if ($('home').classList.contains('on')) drawHome(); const a = $('sArt'); r.setProperty('--cut', a.width * dotPx(Math.max(1, Math.min((innerHeight <= 560 ? innerWidth * .52 : innerWidth - 66) / a.width, (innerHeight - (innerHeight <= 560 ? 80 : 270)) / a.height, 4)), true) + 'px');
  for (const c of document.querySelectorAll('#options canvas,#result canvas')) fitIcon(c); }
function fitIcon(c) { const box = c.closest('#options'), cols = box ? (box.className === 'char' ? 5 : 3) : 0, room = cols ? (Math.min(innerWidth - 32, 960) - (cols - 1) * (innerWidth < 760 ? 8 : 16)) / cols - 12 : $('rank').classList.contains('many') ? (innerWidth >= 700 && innerHeight >= 600 ? 80 : 48) : innerWidth < 760 ? 56 : 100; sizeTo(c, Math.min(room / c.width, innerHeight * (box ? .19 : 1) / c.height, box?.className === 'char' ? 3 : c.width < 30 ? 6 : 2), true); return c; }


let page = 0, pages = [], pageAt = 0;
const drawScene = () => { const s = pages[page]?.[0], g = $('sArt').getContext('2d'); clearText($('sArt')); if (DEMOS[s]) DEMOS[s](g, performance.now() - pageAt); else SCENES[s]?.(g, tick); };
function openStory(list) { pages = list; page = 0; show('story'); $('sNext').disabled = $('sSkip').disabled = false; drawPage(); }
function drawPage() { const [, t, head] = pages[page]; $('sDate').textContent = head || '방학수호대 이야기'; pageAt = performance.now(); drawScene(); $('sText').textContent = t; $('sPage').textContent = pages.length > 1 ? `${page + 1} / ${pages.length}` : ''; $('sNext').textContent = page < pages.length - 1 ? '다음' : phase?.k === 'soon' ? '최종 순위 보기' : pages === CH[ch()].story ? '아이템 고르기' : '대원 고르기'; $('sSkip').hidden = page === pages.length - 1; }
// 출동 준비 단계. 친구들에게는 "판 시각|단계"로 알린다
let step = null, stepEnd = 0; const stepOf = p => { const [g, k] = (p?.step || '').split('|'); return +g === phase?.at ? k : null; };
function goStep(k) {
  step = k; stepEnd = Math.min(net.now() + (k === 'opening' && ch() > 1 ? BACK_MS : STEPS[k] ?? 1e9), phase.end); net.set(`players/${net.uid}/step`, `${phase.at}|${k}`); hudAt = 0;
  if (k === 'opening') openStory(CH[ch()].open); else if (k === 'story') { openStory(CH[ch()].story); beep([392, 0], [523, 0.14], [659, 0.28, 0.3]); } else if (k === 'char' || k === 'buff') openPick(k);
  else { ready(); show('gather'); gatherKey = ''; drawGather(); beep([660, 0], [880, 0.1]); }
}
const nextStep = () => goStep(ORDER[ORDER.indexOf(step) + 1] ?? 'wait');
const DOING = { opening: '이야기 읽는 중', story: '하는 방법 보는 중', char: '대원 고르는 중', buff: '아이템 고르는 중', wait: '준비 완료!' };
let gatherKey = '';
function drawGather() { // 동시 시작 대기창
  const ps = alive(), done = ps.filter(([, p]) => p.ready === phase.at).length, key = JSON.stringify(ps.map(([u, p]) => [u, p.name, p.char, stepOf(p), p.ready === phase.at])) + host; if (key === gatherKey) return; gatherKey = key;
  $('gTitle').textContent = done === ps.length ? '모두 모였다!' : '친구들을 기다려요'; $('gCount').textContent = `${ps.length}명 중 ${done}명 준비 완료`; $('force').hidden = !isHost() || done === ps.length; const box = $('gang'); box.textContent = '';
  for (const [uid, p] of ps) { const ok = p.ready === phase.at, k = ok ? 'wait' : stepOf(p) || 'opening', chosen = k !== 'opening' && k !== 'char', art = chosen ? face(p.char, ok ? 3 : 0) : node('i', 'who', '?'); const li = node('li', (ok ? 'ok' : '') + (uid === net.uid ? ' mine' : ''), art, node('b', '', p.name), node('small', '', DOING[k])); box.append(li); if (chosen) sizeTo(art, 2, true); }
}
$('force').onclick = () => { beep([600, 0]); setPhase('play'); };
function ready() { net.set(`players/${net.uid}/ready`, phase.at); }
const turnPage = () => { if (page < pages.length - 1) { page++; if (step === 'story') { stepEnd = Math.min(net.now() + PAGE_MS[page], phase.end); hudAt = 0; } drawPage(); } else if (phase?.k === 'soon') toFinal(); else nextStep(); };
$('sNext').onclick = () => { beep([600, 0]); turnPage(); };
$('sSkip').onclick = () => phase?.k === 'soon' ? toFinal() : nextStep();

// 대원은 한 명씩만. 동시에 같은 대원을 고르면 먼저 들어온 친구가 갖는다
const picked = p => stepOf(p) && stepOf(p) !== 'opening', taken = () => new Map(alive().filter(([u, p]) => u !== net.uid && picked(p)).map(([, p]) => [p.char, p.name]));
function setChar(id) { char = id; me() && (me().char = id); net.set(`players/${net.uid}/char`, id); if (step === 'char') drawPick(); }
function settle() { // 같은 순간에 같은 대원을 골랐으면 늦게 들어온 쪽이 남은 대원으로 바뀐다
  const order = alive(), k = order.findIndex(([u]) => u === net.uid); if (order.some(([, p], j) => j < k && picked(p) && p.char === char)) setChar(freeHero()); else if (step === 'char') drawPick(); }
const freeHero = () => { const t = taken(); return t.has(char) ? HEROES.find(h => !t.has(h.id)).id : char; };
let kindNow = '';
function openPick(kind) {
  kindNow = kind; show('pick'); $('pTitle').textContent = kind === 'char' ? '누구로 출동할까?' : '무엇을 챙겨 갈까?'; $('pOk').disabled = false; const box = $('options'); box.textContent = ''; box.className = kind;
  if (!CH[ch()].buffs.some(b => b.id === buff)) buff = CH[ch()].buffs[0].id;
  for (const o of kind === 'char' ? HEROES : CH[ch()].buffs) { const b = node('button', 'opt'); b.type = 'button'; b.dataset.id = o.id; b.append(kind === 'char' ? face(o.id) : buffArt(o.id), node('b', '', o.name), node('span', '', kind === 'char' ? o.kind : o.say));
    b.onclick = () => { if ($('pOk').disabled || b.disabled) return; beep([620, 0]); if (kind === 'char') setChar(o.id); else { buff = o.id; net.set(`players/${net.uid}/buff`, buff); drawPick(); } }; box.append(b); fitIcon(b.firstChild); }
  if (kind === 'char') setChar(freeHero()); else { net.set(`players/${net.uid}/buff`, buff); drawPick(); }
  $('pOk').onclick = () => nextStep();
}
function drawPick() { const t = kindNow === 'char' ? taken() : new Map(), h = HEROES.find(o => o.id === char);
  for (const b of $('options').children) { const id = b.dataset.id, on = id === (kindNow === 'char' ? char : buff); if (kindNow === 'char') { const f = on ? 3 : 0; if (b.dataset.f !== String(f)) { b.dataset.f = f; b.firstChild.replaceWith(face(id, f)); fitIcon(b.firstChild); } b.disabled = t.has(id) && !on; b.lastChild.textContent = b.disabled ? t.get(id) : HEROES.find(o => o.id === id).kind; } b.setAttribute('aria-pressed', on); }
  $('pSay').textContent = kindNow === 'char' ? `${h.name}: "${h.say}"` : ''; }
function drawLobby() {
  $('roomCode').textContent = net.code; $('copy').hidden = !net.online; const list = $('members'); list.textContent = '';
  for (const [uid, p] of Object.entries(players).filter(([, p]) => p.name).sort((a, b) => a[1].joined - b[1].joined)) list.append(node('li', p.on ? '' : 'off', p.name, node('small', '', uid === host ? '방장' : p.on ? '준비됐어요' : '연결이 끊겼어요')));
  $('go').hidden = !isHost(); $('wait').textContent = isHost() ? (net.online ? '친구들이 다 모이면 출동을 눌러요. 빈자리는 세균들이 채워요.' : '늦잠 세균들과 연습해요.') : '방장이 출동을 누르면 시작해요.';
}
let rankTab = 'now'; // now: 이번 챕터, all: 지금까지 종합
const total = p => Object.values(p.scores).reduce((a, b) => a + b, 0);
function drawRank() { // finals: 사람마다 챕터별 점수(scores)와 이번 챕터 한 줄 기록(info), 동점일 때 볼 값(tie)
  if (!finals) return; const c = ch(), key = 'c' + c, all = rankTab === 'all', box = $('result'), size = Object.keys(finals).length; box.textContent = ''; $('rank').classList.toggle('many', size > 5); box.style.setProperty('--rows', Math.ceil(size / 2)); // 여섯 명부터는 촘촘하게
  $('rTitle').textContent = ending ? '최종 순위' : all ? '지금까지 종합 순위' : `${CH[c].name} 결과`; $('rTabs').hidden = c < 2 || only > 0 || ending; $('tabNow').textContent = `${CH[c].name} 순위`; for (const [id, on] of [['tabNow', !all], ['tabAll', all]]) $(id).setAttribute('aria-pressed', on);
  const val = p => all ? total(p) : p.scores[key] ?? 0, list = Object.entries(finals).sort((a, b) => val(b[1]) - val(a[1]) || (all ? 0 : b[1].tie - a[1].tie)); let place = 0, prev = null;
  list.forEach(([uid, p], k) => {
    if (val(p) !== prev) place = k + 1; prev = val(p); const say = all && c > 3 ? Object.keys(CH).filter(n => n <= c && (!only || +n === only)).map(n => p.scores['c' + n] ?? 0).join(' + ') : all ? Object.keys(CH).filter(n => n <= c).map(n => `${CH[n].name} ${p.scores['c' + n] ?? 0}`).join(', ') : p.info;
    const li = node('li', uid === net.uid ? 'mine' : '', node('b', '', String(place)), face(p.char, k ? 0 : 3), node('div', '', node('strong', '', p.name), node('small', '', say)), node('em', '', `${val(p)}점`)); if (!k) li.append(node('span', 'stamp', ending ? size > 5 ? '영웅!' : '방학 영웅!' : '1등!')); box.append(li); fitIcon(li.querySelector('canvas'));
  });
  const end = c === LAST; $('toNext').textContent = ending ? (only ? '다시 하기' : '처음 화면으로') : only && !end ? '다시 하기' : CH[c].next; $('rNote').textContent = end ? '방장이 누르면 모두 함께 마지막 이야기를 봐요.' : `방장이 누르면 모두 함께 ${CH[c].next.replace('로 가기', '로 가요.')}`; $('toNext').hidden = !ending && !isHost(); $('rNote').hidden = ending || isHost();
}
$('tabNow').onclick = () => { rankTab = 'now'; drawRank(); }; $('tabAll').onclick = () => { rankTab = 'all'; drawRank(); };

// ---- 방 ----
async function start(kind) {
  const name = $('name').value.trim(); if (!name) { $('msg').textContent = '이름표에 별명을 적어 주세요.'; $('name').focus(); return; }
  const code = $('code')?.value.trim(); if (kind === 'join' && !/^\d{4}$/.test(code)) { $('msg').textContent = '방 번호 네 자리를 적어 주세요.'; $('code').focus(); return; }
  save('bangsu-name', name); $('msg').textContent = '들어가는 중이에요.'; const bs = [$("make"), $("join"), $("solo")].filter(Boolean); bs.forEach(b => b.disabled = true);
  try { net = kind === 'solo' || kind === 'peek' ? new LocalNet() : (window.__net ??= new FirebaseNet(config, emu)); await net.open(); const p = { name, char, buff }; if (kind === 'join') await net.join(code, p); else await net.create(p); $('msg').textContent = ''; listen(); if (kind === 'peek') { net.set('final', peekList(name)); setPhase('rank', 2); } else if (kind === 'solo') { setPhase('prep', firstCh); firstCh = 1; } }
  catch (e) { console.error(e); $('msg').textContent = /[가-힣]/.test(e.message) ? e.message : '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'; }
  bs.forEach(b => b.disabled = false);
}
// 연습판에만 있는 '랭킹 화면 미리 보기': 열 명이 겨룬 예시 점수
const peekList = name => Object.fromEntries([[612, 14, 7, 6], [541, 15, 9, 8], [733, 13, 6, 7], [498, 12, 5, 6], [655, 10, 4, 4], [420, 11, 5, 5], [387, 12, 4, 5], [350, 9, 3, 3], [512, 7, 2, 4], [288, 8, 3, 2]].map(([one, ok, best, hearts], k) => [k === 2 ? net.uid : 'p' + k, { name: k === 2 ? name : ['하늘', '도토리', '', '초코', '바다', '솜이', '구름', '별사탕', '콩이', '보리'][k], char: HEROES[(k * 3 + 6) % 10].id, tie: ok, info: oxInfo({ ok, best, hearts }), scores: { c1: one, c2: oxScore({ ok, best, hearts, fast: ok * .6 }, COUNT) } }]));
if ($('peek')) $('peek').onclick = () => { $('name').value ||= '나'; start('peek'); };
function listen() {
  phase = null; players = {}; host = owner = null; sim = null; raw = {}; roster = null; finals = null; inputs = {}; lastPhase = ''; hbAt = performance.now(); outbox = null;
  net.on('meta', m => { if (!m) return; host = m.host; owner = m.owner; if (!isHost()) sim = null; if (!phase) drawLobby(); if (phase?.k === 'rank') drawRank(); if (phase?.k === 'prep' && step === 'wait') drawGather(); });
  net.on('players', p => { players = p || {}; if (!phase) drawLobby(); else if (phase.k === 'prep') { if (picked(me())) settle(); if (step === 'wait') drawGather(); } });
  net.on('hb', () => { hbAt = performance.now(); });
  net.on('roster', r => { roster = r; feed(); }); net.on('grid', s => { raw.grid = s; feed('grid'); }); net.on('st', s => { raw.st = s; feed('st'); });
  net.on('in', v => { inputs = v || {}; }); net.on('final', f => { finals = f; if (phase?.k === 'rank') drawRank(); });
  net.on('phase', p => { phase = p; enter(); }); if (!phase) enter();
}
const fresh = () => raw.st && +raw.st.match(/"t":(\d+)/)[1] >= phase.at; // 지난 판의 마지막 상태가 새 판에 섞이지 않게 한다
const gridOk = () => raw.grid?.startsWith({ 1: '{"v"', 2: '{"k"', 4: '{"w"' }[ch()] || '없음'); // 챕터마다 모양이 달라 지난 챕터의 자료를 가려낸다
function feed(only) { // 이번 판의 자료일 때만 화면에 넘긴다
  if (phase?.k !== 'play' || roster?.g !== phase.at) return; const w = view(); if (w.roster !== roster.list) w.setRoster(roster.list, roster.qs), only = null;
  if (fresh() && only !== 'grid') w.onState(raw.st); if (only !== 'st' && gridOk()) w.onGrid(raw.grid);
}
function enter() {
  const key = phase ? phase.k + phase.at : 'lobby'; if (key === lastPhase) return; lastPhase = key; const k = phase?.k; ending = false;
  if (!k) { show('lobby'); drawLobby(); } else if (k === 'prep') goStep(from);
  else if (k === 'play') { show('play'); $('tags').textContent = ''; const c = ch(); $('play').dataset.ch = c; $('callText').textContent = c === 4 ? '쭉쭉!' : '구구!'; heartsNow = ''; view().reset(phase.at + 4000, phase.end); if (c === 2 || c === 3 || c === 5) drawQuiz(); document.activeElement?.blur?.(); feed(); } else if (k === 'soon') { step = null; openStory(lastStory()); $('sWait').textContent = ''; beep([392, 0], [523, 0.14], [659, 0.28, 0.3]); } else if (k === 'rank') { rankTab = 'now'; show('rank'); drawRank(); beep([523, 0], [659, 0.15], [784, 0.3, 0.4]); }
}
async function exit() { await net.leave(); net.tree && (net = null); phase = null; host = null; sim = null; players = {}; lastPhase = ''; show('home'); }

// ---- 방장 기기가 하는 일 ----
const over = () => phase.k === 'rank' || phase.k === 'soon'; // 판이 끝나 방장 기기가 계산할 일이 없는 때
const setPhase = (k, c = ch()) => { const now = Math.round(net.now()), len = k === 'play' ? (c === 2 ? asks(2) * CYCLE : c === 3 ? asks(3) * CK_MS : c === 6 ? runMs : playMs) + 4000 : k === 'prep' ? PREP_MS : 0; net.set('phase', { k, ch: c, at: now, ...(len ? { end: now + len } : {}) }); };
const oxInfo = p => `정답 ${p.ok}개, 연속 ${p.best}번, 하트 ${p.hearts}개`;
function finish(list) { // 이번 챕터 점수를 지금까지의 기록에 더한다. 이번에 빠진 친구도 종합 순위에는 남긴다
  const c = 'c' + ch(), old = ch() > 1 && finals || {}, all = {}; for (const [uid, p] of Object.entries(old)) all[uid] = { ...p, info: '이번 챕터는 쉬었어요', tie: -1, scores: { ...p.scores, [c]: 0 } };
  for (const { uid, name, char, score, info, tie } of list) all[uid] = { name, char, info, tie, scores: { ...old[uid]?.scores, [c]: score } }; sim = null; net.set('final', all); setPhase('rank');
}
let allAt = 0, hbSent = 0, pubAt = 0, gridV = -1, gridAt = 0;
const cast = () => { const used = new Set(); return alive().map(([uid, p]) => { const id = p.char && !used.has(p.char) ? p.char : (HEROES.find(h => !used.has(h.id)) || HEROES[0]).id; used.add(id); return { uid, name: p.name, char: id, buff: p.buff }; }); }; // 대원이 겹치면 남은 대원으로
function newGame(now) {
  sim = new Sim(); sim.now = now; const ps = cast(); for (const p of ps) sim.add(p);
  const all = Math.max(10, ps.length + 2); for (let k = 0; sim.ps.length < all; k++) sim.add(bot(k)); publishRoster();
}
const publishRoster = () => { net.set('roster', { g: phase.at, list: sim.roster() }); net.set('grid', sim.grid()); gridV = sim.v; net.set('st', sim.state()); };
function hostWork() {
  const t = performance.now(), now = net.now(); if (t - hbSent > 1000) { hbSent = t; net.set('hb', Math.round(now)); }
  if (!phase || over()) return;
  if (phase.k !== 'play') { const ps = alive(); const all = ps.length && ps.every(([, p]) => p.ready === phase.at); if (!all) allAt = 0; else allAt ||= now; // 모두 준비된 모습을 잠깐 보여 준다
    if (now >= phase.end || (all && now - allAt >= (net.online ? 1000 : 0))) { allAt = 0; setPhase('play'); } return; }
  if (ch() === 2) return hostOx(t, now); if (ch() === 3) return hostChick(t, now); if (ch() === 4) return hostTail(t, now); if (ch() === 5) return hostSky(t, now); if (ch() === 6) return hostRun(t, now);
  if (!sim) { if (roster?.g === phase.at && fresh() && raw.grid) { sim = Sim.restore(roster.list, raw.st, raw.grid); gridV = -1; } else newGame(now); }
  if (now < phase.at + 4000) { sim.now = now; return; }
  for (const [uid, p] of alive()) if (!sim.ps.some(q => q.uid === uid)) { const b = sim.ps.findLast(q => q.bot); if (b) sim.remove(b); sim.add({ uid, name: p.name, char: p.char || 'squirrel', buff: p.buff }); publishRoster(); } // 늦게 온 친구
  for (const p of sim.ps) if (!p.bot && inputs[p.uid]) { const [g, life, steps, hist] = inputs[p.uid].split('|'); if (+g === phase.at) sim.follow(p, +life, +steps, hist); }
  sim.tick(now, phase.end - now);
  if (sim.v !== gridV && t - gridAt > 150) { gridAt = t; gridV = sim.v; net.set('grid', sim.grid()); }
  if (t - pubAt > 95) { pubAt = t; net.set('st', sim.state()); }
  if (now >= phase.end) { finish(sim.ps.filter(p => !p.bot).map(p => { const share = p.max / (N * N); return { ...p, score: scoreOf({ share, hearts: p.hearts }), tie: share, info: `땅 ${(share * 100).toFixed(1)}%, 하트 ${p.hearts}개` }; })); }
}
function hostOx(t, now) {
  const start = phase.at + 4000;
  if (!sim) { if (roster?.g === phase.at && fresh() && raw.grid) sim = OxSim.restore(OX, roster.qs, start, roster.list, raw.st, raw.grid); else { sim = new OxSim(OX, draw(OX, asks(2)), start); for (const p of cast()) sim.add(p); for (let k = 0, n = Math.max(6, sim.ps.length + 2); sim.ps.length < n; k++) sim.add(bot(k)); publishOx(); } gridV = sim.v; net.set('grid', sim.board()); }
  if (now < start) { if (t - pubAt > 500) { pubAt = t; sim.now = now; net.set('st', sim.state()); } return; }
  for (const p of cast()) if (!sim.ps.some(q => q.uid === p.uid)) { const b = sim.ps.findLast(q => q.bot); if (b && sim.ps.length >= 10) sim.remove(b); sim.add(p); publishOx(); } // 늦게 온 친구
  for (const p of sim.ps) if (!p.bot && inputs[p.uid]) { const [g, k, x, y] = inputs[p.uid].split('|').map(Number); if (g === phase.at) sim.move(p, k, x, y); }
  sim.tick(now); if (sim.v !== gridV) { gridV = sim.v; pubAt = t; net.set('grid', sim.board()); net.set('st', sim.state()); } else if (t - pubAt > 120) { pubAt = t; net.set('st', sim.state()); }
  if (now >= phase.end) finish(sim.ps.filter(p => !p.bot).map(p => ({ ...p, score: oxScore(p, sim.qs.length), tie: p.ok, info: oxInfo(p) })));
}
function hostTail(t, now) {
  const share = () => { gridAt = pubAt = t; net.set('roster', { g: phase.at, list: sim.roster() }); net.set('grid', sim.grid()); net.set('st', sim.state()); };
  if (!sim) { if (roster?.g === phase.at && fresh() && gridOk()) sim = TailSim.restore(roster.list, raw.st, raw.grid); else { sim = new TailSim(); sim.now = now; const ps = cast(); for (const p of ps) sim.add(p); for (let k = 0, n = Math.max(8, ps.length + 2); sim.ps.length < n; k++) sim.add(bot(k)); share(); } }
  if (now < phase.at + 4000) { sim.now = now; for (const p of sim.ps) p.seen = now, p.safe = now + 2500; return; }
  for (const p of cast()) if (!sim.ps.some(q => q.uid === p.uid)) { const b = sim.ps.findLast(q => q.bot); if (b) sim.remove(b); sim.add(p); share(); } // 늦게 온 친구
  sim.tick(now, phase.end - now); for (const p of sim.ps) if (!p.bot && inputs[p.uid]) { const [g, life, x, y, a, dash] = inputs[p.uid].split('|').map(Number); if (g === phase.at) sim.follow(p, life, x, y, a, dash); }
  if (t - gridAt > 3000) { gridAt = t; net.set('grid', sim.grid()); } if (t - pubAt > 95) { pubAt = t; net.set('st', sim.state()); }
  if (now >= phase.end) finish(sim.ps.filter(p => !p.bot).map(p => ({ ...p, score: tailScore(p), tie: p.best, info: `최고 길이 ${p.best}, 하트 ${p.hearts}개` })));
}
function hostChick(t, now) { // 마당은 저마다 자기 기기에서 돌보고, 방장 기기는 기록만 모은다
  const put = () => { pubAt = t; net.set('st', sim.state(now)); }, share = () => { net.set('roster', { g: phase.at, list: sim.roster(), qs: sim.qs }); put(); };
  if (!sim) { if (roster?.g === phase.at && fresh()) sim = Board.restore(roster.list, roster.qs, raw.st); else { sim = new Board(pickQs(PICK, asks(3))); for (const p of cast()) sim.add(p); share(); } }
  for (const p of cast()) if (!sim.ps.some(q => q.uid === p.uid)) { sim.add(p); share(); } // 늦게 온 친구
  for (const p of sim.ps) if (inputs[p.uid]) { const s = inputs[p.uid], k = s.indexOf('|'); if (+s.slice(0, k) === phase.at) sim.take(p, s.slice(k + 1)); }
  if (t - pubAt > 400) put();
  if (now >= phase.end) finish(sim.ps.map(p => ({ ...p, score: chickScore(p, sim.qs.length), tie: p.n, info: `정답 ${p.ok}개, 병아리 ${p.n}, 보라 ${p.violet}, 하트 ${p.hearts}` })));
}
function hostSky(t, now) { // 하늘도 저마다 자기 기기에서 돌본다
  const put = () => { pubAt = t; net.set('st', sim.state(now)); }, share = () => { net.set('roster', { g: phase.at, list: sim.roster(), qs: sim.qs }); put(); };
  if (!sim) { if (roster?.g === phase.at && fresh()) sim = SkyBoard.restore(roster.list, roster.qs, raw.st); else { sim = new SkyBoard(pickQs(PICK5, skCount(playMs))); for (const p of cast()) sim.add(p); share(); } }
  for (const p of cast()) if (!sim.ps.some(q => q.uid === p.uid)) { sim.add(p); share(); } // 늦게 온 친구
  for (const p of sim.ps) if (inputs[p.uid]) { const s = inputs[p.uid], k = s.indexOf('|'); if (+s.slice(0, k) === phase.at) sim.take(p, s.slice(k + 1)); }
  if (t - pubAt > 400) put();
  if (now >= phase.end) finish(sim.ps.map(p => ({ ...p, score: skyScore(p, sim.qs.length), tie: p.n, info: `세균 ${p.n}, 정답 ${p.ok}, 하트 ${p.hearts}` })));
}
function hostRun(t, now) { // 달리기도 저마다 자기 기기에서 돌본다. 사람이 넷보다 적으면 세균이 함께 달린다
  const put = () => { pubAt = t; net.set('st', sim.state(now)); }, share = () => { net.set('roster', { g: phase.at, list: sim.roster(), qs: sim.qs }); put(); };
  if (!sim) { if (roster?.g === phase.at && fresh()) sim = RunBoard.restore(roster.list, roster.qs, raw.st); else { sim = new RunBoard([1 + Math.floor(Math.random() * 9999)]); for (const p of cast()) sim.add(p); for (let k = 0; sim.ps.length < 4; k++) sim.add(bot(k)); share(); } }
  for (const p of cast()) if (!sim.ps.some(q => q.uid === p.uid)) { const b = sim.ps.findLast(q => q.bot); if (b) sim.remove(b); sim.add(p); share(); } // 늦게 온 친구
  for (const p of sim.ps) if (!p.bot && inputs[p.uid]) { const s = inputs[p.uid], k = s.indexOf('|'); if (+s.slice(0, k) === phase.at) sim.take(p, s.slice(k + 1)); }
  sim.tick(now, phase.at + 4000, phase.end); if (t - pubAt > 300) put(); const n = attacks(runMs).length;
  if (now >= phase.end) finish(sim.ps.filter(p => !p.bot).map(p => ({ ...p, score: runScore(p, n, goods(runMs).length), tie: p.d, info: `거리 ${p.d}, 100점 ${p.got}장, 점프 ${p.dodge}, 하트 ${p.hearts}` })));
}
const publishOx = () => { net.set('roster', { g: phase.at, list: sim.roster(), qs: sim.qs }); net.set('st', sim.state()); };
setInterval(() => {
  if (!net?.code) return; if (isHost()) return hostWork();
  const wait = phase && !over() ? 4000 : 30000, order = alive().filter(([u]) => u !== host).findIndex(([u]) => u === net.uid); // 방장이 사라지면 먼저 온 친구가 이어받는다
  if (order >= 0 && performance.now() - hbAt > wait + order * 1500) { hbAt = performance.now(); net.takeHost(host); }
}, 50);
document.addEventListener('visibilitychange', () => { if (document.hidden) music?.set(0); if (!net?.code) return; const on = !document.hidden; net.presence(on);
  if (!on && isHost() && phase && !over()) { const next = alive().find(([u]) => u !== net.uid); if (next) net.set('meta/host', next[0]); }
  if (on && !phase && owner === net.uid && !isHost()) net.set('meta/host', net.uid); });

// ---- 매 프레임 ----
const HEARTSVG = f => { const c = { k: '#1a1c2c', r: f ? '#ff5f4a' : '#d9ccb4', w: f ? '#ffe9d2' : '#fffaec' }; return `<svg viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">${['.kk.kk.', 'krrkrrk', 'kwrrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'].flatMap((q, y) => [...q].map((v, x) => v === '.' ? '' : `<path fill="${c[v]}" d="M${x} ${y}h1v1h-1z"/>`)).join('')}</svg>`; };
let topShut = false; $('topBtn').onclick = () => { topShut = !topShut; $('topBtn').textContent = topShut ? '순위 펴기' : '순위 접기'; $('topBtn').setAttribute('aria-expanded', !topShut); hudAt = 0; };
let hudAt = 0, prevT = performance.now(), heartsNow = '';
const showHearts = n => { const h = Math.max(5, n), key = n + '/' + h; if (key === heartsNow) return; heartsNow = key; $('hearts').innerHTML = Array.from({ length: h }, (_, k) => HEARTSVG(k < n)).join(''); $('hearts').setAttribute('aria-label', `하트 ${n}개`); };
const topRows = (list, val) => { const lim = topShut ? 0 : innerWidth < 760 || innerHeight < 560 ? 3 : 6, pick = list.slice(0, lim), mine = list.find(q => q.mine); if (mine && !pick.includes(mine)) pick.push(mine); $('top').replaceChildren(...pick.map(q => { const sw = node('i'); sw.style.background = COLORS[(q.i - 1) % 12]; return node('li', q.mine ? 'mine' : q.bot ? 'bot' : '', sw, node('span', '', q.name), node('em', '', val(q))); })); };
const say = txt => { const c = $('count'); if (c.textContent === txt) return; c.textContent = txt; if (/^\d$/.test(txt)) beep([440, 0]); if (txt === '출동!') beep([880, 0, 0.3]); };
let tickAt = 0;
function hudOx(now) {
  const c = ox.clock, s = Math.ceil(c.left / 1000), w = ox.start - now, r = ox.my && ox.row(ox.my.i); $('time').textContent = c.pick ? `${s}초` : c.k < 0 ? '준비' : '그만!'; $('clock').classList.toggle('hurry', c.k >= 0 && c.left <= 3000);
  if (c.pick && s <= 3 && tickAt !== c.k * 10 + s) { tickAt = c.k * 10 + s; beep([520, 0, .06]); }
  if (r) { showHearts(r.hearts); $('share').textContent = `정답 ${r.ok}개`; $('kills').textContent = r.streak > 1 ? `${r.streak}번 연속` : r.shield ? `방패 ${r.shield}개` : ''; }
  if (ox.last) topRows(ox.last.p.map(p => ({ ...p, ...ox.roster.find(q => q.i === p.i), mine: p.i === ox.my?.i })).filter(q => !q.bot && q.name).sort((a, b) => b.ok - a.ok || b.streak - a.streak), q => `${q.ok}개`);
  say(w > 3000 ? (document.body.classList.contains('touch') ? '방향패드로 폴짝' : 'WASD나 방향키로 폴짝') : w > 0 ? String(Math.ceil(w / 1000)) : w > -700 ? '출동!' : '');
}
function hudChick(now) {
  const c = coop.clock, s = Math.ceil(c.left / 1000), w = coop.start - now, y = coop.yard; $('time').textContent = c.pick ? `${s}초` : c.k < 0 ? '준비' : '그만!'; $('clock').classList.toggle('hurry', c.k >= 0 && c.left <= 4000);
  if (c.pick && s <= 3 && tickAt !== c.k * 10 + s) { tickAt = c.k * 10 + s; beep([520, 0, .06]); }
  if (y) { showHearts(y.hearts); $('share').textContent = `병아리 ${y.n}`; $('kills').textContent = `정답 ${y.ok}개${y.feed ? `, 모이 ${y.feed}개` : ''}`; }
  if (coop.last) topRows(coop.last.p.map(p => ({ ...p, ...coop.roster.find(q => q.i === p.i), mine: p.i === coop.my?.i })).filter(q => q.name).sort((a, b) => b.ok - a.ok || b.n - a.n), q => `${q.n}`);
  say(w > 3000 ? (document.body.classList.contains('touch') ? '구구 단추로 불러요' : '스페이스 키로 구구!') : w > 0 ? String(Math.ceil(w / 1000)) : w > -700 ? '출동!' : '');
}
function hudTail(now) {
  const r = tail.my && tail.row(tail.my.i), w = tail.start - now; if (r) { showHearts(r.hearts); $('share').textContent = `길이 ${r.len}`; $('kills').textContent = `최고 ${r.best}`; }
  if (tail.last) topRows([...tail.last.p].sort((a, b) => b.len - a.len).map(p => ({ ...p, ...tail.roster.find(q => q.i === p.i), mine: p.i === tail.my?.i })).filter(q => q.name), q => `${q.len}`);
  say(w > 3000 ? (document.body.classList.contains('touch') ? '방향패드로 달려요' : 'WASD나 방향키로 달려요') : w > 0 ? String(Math.ceil(w / 1000)) : w > -900 ? '출동!' : r?.out && r.hearts <= 0 ? `${Math.max(1, Math.ceil((r.out - now) / 1000))}초 뒤 다시 출동` : '');
}
let bagNow = ''; const BAGNAME = { 4: '방패', 12: '세 갈래 총알', 13: '따라가는 별', 14: '폭탄', 15: '느려져라', 16: '병아리 짝꿍' };
function drawBag() { // 모아 둔 아이템 단추. 첫 칸은 스페이스로도 쓴다
  const bag = sky.sky?.bag || []; $('bag').classList.toggle('wait', !!sky.sky?.calm); const key = bag.join() + '/' + devicePixelRatio; if (key === bagNow) return; bagNow = key;
  [...$('bag').children].forEach((b, i) => { const k = bag[i]; b.className = k ? 'has' : ''; b.setAttribute('aria-label', k ? `${BAGNAME[k]} 쓰기` : '빈 칸'); b.replaceChildren(node('small', '', i ? String(i + 1) : '스페이스'), ...(k ? [sizeTo(gemArt(k), i ? 2 : 3, true)] : i ? [] : [node('em', '', '아이템')])); });
}
function hudSky(now) {
  drawBag();
  const s = sky.sky, w = sky.start - now; if (s) { showHearts(s.hearts); $('share').textContent = `세균 ${s.n}`; $('kills').textContent = `정답 ${s.ok}개`; drawQuiz(); if (s.open) { const c = Math.ceil(sky.left / 1000); $('time').textContent = `${c}초`; $('clock').classList.toggle('hurry', c <= 3); if (c <= 3 && tickAt !== s.k * 10 + c) { tickAt = s.k * 10 + c; beep([520, 0, .06]); } } }
  if (sky.last) { const n = s?.qs.length || 8; topRows(sky.last.p.map(p => ({ ...p, ...sky.roster.find(q => q.i === p.i), mine: p.i === sky.my?.i, pt: skyScore(p, n) - Math.round(100 * Math.min(1, p.hearts / 8)) })).filter(q => q.name).sort((a, b) => b.pt - a.pt), q => `${q.pt}`); }
  say(w > 3000 ? (document.body.classList.contains('touch') ? '방향패드나 손가락으로 날아요' : 'WASD나 방향키로 날아요') : w > 0 ? String(Math.ceil(w / 1000)) : w > -900 ? '출동!' : s?.me.rest ? `${Math.max(1, Math.ceil((s.me.rest - now) / 1000))}초 뒤 다시 출동` : '');
}
function hudRun(now) {
  const s = chase.run, w = chase.start - now; if (s) { showHearts(s.hearts); $('share').textContent = `${chase.rank || 1}등`; $('kills').textContent = `100점 ${s.got}장`; }
  if (chase.last) topRows(chase.last.p.map(p => ({ ...p, ...chase.roster.find(q => q.i === p.i), mine: p.i === chase.my?.i })).filter(q => q.name && s).map(q => ({ ...q, score: chase.score(q.mine ? { ...q, d: s.d, got: s.got, dodge: s.dodge, hearts: s.hearts } : q) })).sort((a, b) => b.score - a.score), q => `${q.score}`);
  say(w > 3000 ? (document.body.classList.contains('touch') ? '왼발 오른발 번갈아 타다닥!' : '← → 번갈아 타다닥!') : w > 0 ? String(Math.ceil(w / 1000)) : w > -900 ? '출동!' : s?.rest ? `${Math.max(1, Math.ceil((s.rest - now) / 1000))}초 뒤 다시 출동` : '');
}
function hud(now) {
  if (ch() === 2) return hudOx(now); if (ch() === 3) return hudChick(now);
  const v = view(), left = Math.max(0, phase.end - Math.max(now, v.start)), s = Math.ceil(left / 1000); $('time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('clock').classList.toggle('hurry', left < 10000);
  if (ch() === 4) return hudTail(now); if (ch() === 5) return hudSky(now); if (ch() === 6) return hudRun(now);
  const r = game.my && game.row(game.my.i); if (r) { showHearts(r.hearts); $('share').textContent = (r.area / (N * N) * 100).toFixed(1) + '%'; $('kills').textContent = `최고 ${(r.max / (N * N) * 100).toFixed(1)}%`; }
  if (game.last) topRows([...game.last.p].sort((a, b) => b.area - a.area).map(p => ({ ...p, ...game.roster.find(q => q.i === p.i), mine: p.i === game.my?.i })).filter(q => q.name), q => (q.area / (N * N) * 100).toFixed(1));
  const w = game.start - now; let txt = ''; if (w > 0) txt = w > 3000 ? (document.body.classList.contains('touch') ? '방향패드로 달려요' : 'WASD나 방향키로 달려요') : String(Math.ceil(w / 1000)); else if (w > -900) txt = '출동!'; else if (r?.out && r.hearts <= 0) txt = `${Math.max(1, Math.ceil((r.out - now) / 1000))}초 뒤 다시 출동`; say(txt);
}
function loop(t) {
  const dt = Math.min(0.1, (t - prevT) / 1000); prevT = t; requestAnimationFrame(loop); if (!net?.code || !phase) return music?.set(0); const now = net.now(); tune(now);
  if (phase.k === 'play') { clearText(view().cv); view().frame(dt); flush(); if (t - hudAt > 120) { hudAt = t; hud(now); } }
  else if (phase.k === 'prep' && step) {
    if (step !== 'wait' && now >= stepEnd) { if (step === 'story' && now < phase.end) turnPage(); else nextStep(); } if (artOn && step === 'story' && DEMOS[pages[page]?.[0]]) drawScene();
    if (t - hudAt > 250) { hudAt = t; const s = Math.max(0, Math.ceil((stepEnd - now) / 1000)); $('pTime').textContent = `${s}초 안에 골라요`; $('sWait').textContent = `${s}초`; $('gTime').textContent = `모두 준비되면 함께 출동해요. 늦어도 ${s}초 뒤에는 시작해요.`; }
  }
}
requestAnimationFrame(loop);
const KEY = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
const lit = (id, d) => { for (const b of $(id).children) b.classList.toggle('on', +b.dataset.d === d); };
const useTouch = on => document.body.classList.toggle('touch', on); useTouch(matchMedia('(hover: none) and (pointer: coarse)').matches); // 처음 짐작이 틀려도 실제로 쓰는 쪽을 따라간다
addEventListener('pointerdown', e => useTouch(e.pointerType === 'touch'), true);
const callChicks = () => { if (ch() === 3) coop.call(); }; $('call').onpointerdown = e => { e.preventDefault(); $('call').setPointerCapture?.(e.pointerId); if (ch() === 4) tail.boost(true); else callChicks(); }; $('call').onpointerup = $('call').onpointercancel = () => tail.boost(false); $('call').oncontextmenu = e => e.preventDefault(); $('call').onclick = e => { if (!e.detail) callChicks(); }; const useBag = i => { if (phase?.k === 'play' && ch() === 5 && sky.sky?.use(i)) drawBag(); }; for (const b of $('bag').children) { b.onpointerdown = e => { e.preventDefault(); useBag(+b.dataset.i); }; b.onclick = e => { if (!e.detail) useBag(+b.dataset.i); }; b.oncontextmenu = e => e.preventDefault(); }
$('ckCanvas').onpointerdown = e => coop.tap(e.clientX, e.clientY);
addEventListener('keydown', e => { if (phase?.k === 'play' && ch() === 6) { if (chase.type(e)) useTouch(false); return; } if (phase?.k === 'play' && ch() > 2 && e.code === 'Space') { e.preventDefault(); useTouch(false); if (!e.repeat) ch() === 4 ? tail.boost(true) : ch() === 5 ? useBag(0) : callChicks(); return; } if (phase?.k === 'play' && ch() === 5 && /^(Digit|Numpad)[123]$/.test(e.code)) { useTouch(false); if (!e.repeat) useBag(+e.code.at(-1) - 1); return; } if (phase?.k === 'play' && e.code in KEY) { e.preventDefault(); useTouch(false); lit('wasd', KEY[e.code]); if (ch() === 1 || !e.repeat) view().turn(KEY[e.code]); } });
addEventListener('keyup', e => { if (phase?.k === 'play' && ch() === 6 && chase.type(e, false)) return; if (e.code === 'Space') tail.boost(false); if (e.code in KEY) { lit('wasd', -1); view()?.release?.(KEY[e.code]); } }); addEventListener('blur', () => { tail.boost(false); view()?.release?.(); });
$('oxCanvas').onpointerdown = e => ox.tap(e.clientX, e.clientY); // 가고 싶은 곳을 톡 눌러도 된다
{ const pad = $('pad'); let held = null, last = -1; // 엄지를 떼지 않고 미끄러뜨려도 방향이 바뀐다
  const aim = e => { const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < r.width * .1) return; if (ch() === 4) tail.aim(Math.atan2(y, x)); const d = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0); if (d !== last) { last = d; lit('pad', d); if (ch() === 3) coop.release(); if (ch() !== 4) view().turn(d); } };
  pad.onpointerdown = e => { e.preventDefault(); held = e.pointerId; last = -1; pad.setPointerCapture(held); aim(e); };
  pad.onpointermove = e => { if (e.pointerId === held) aim(e); }; pad.onpointerup = pad.onpointercancel = e => { if (e.pointerId === held) { held = null; lit('pad', -1); view()?.release?.(); } }; pad.oncontextmenu = e => e.preventDefault(); }

$('enter').onsubmit = e => { e.preventDefault(); if (only) $('solo').click(); else if (!config) start('solo'); else start($('code').value.trim() ? 'join' : 'make'); };
if ($('make')) { $('make').onclick = () => start('make'); $('join').onclick = () => start('join'); } $('solo').onclick = () => start('solo'); $('go').onclick = () => { ac?.resume?.(); setPhase('prep', firstCh); }; for (const n of [2, 3, 4, 5, 6]) if ($('ch' + n)) $('ch' + n).onclick = () => { $('name').value ||= '나'; firstCh = n; start('solo'); }; $('leave').onclick = exit; $('toNext').onclick = () => { beep([600, 0]); if (ending && !only) exit(); else if (only && (ending || only < LAST)) setPhase('prep', only); else if (ch() < LAST) setPhase('prep', ch() + 1); else setPhase('soon'); };
const HOME = 'https://bangsu.web.app/', invite = () => `방학수호대 3학년 게임에 여러분을 초대합니다!\n\n${location.hostname.endsWith('github.io') ? HOME : location.origin + location.pathname}?room=${net.code}\n\n방 번호: ${net.code}\n링크를 누르고 별명만 적으면 들어와요.`;
$('copy').onclick = async () => { const text = invite(), b = $('copy'); // 휴대폰은 카카오톡 같은 앱으로 바로 보내고, PC는 복사해서 붙여 넣는다. 링크를 글에 넣어야 앱에 따라 문구나 방 번호가 빠지지 않는다
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  let ok = true; try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  b.textContent = ok ? '복사했어요' : '다시 눌러요'; if (ok) $('copied').hidden = false; clearTimeout(b.wait); b.wait = setTimeout(() => { b.textContent = '친구 초대하기'; }, 2500); clearTimeout(b.hint); b.hint = setTimeout(() => { $('copied').hidden = true; }, 9000); };
$('name').value = load('bangsu-name') || ''; if (/^\d{4}$/.test(Q.get('room') || '')) { $('code').value = Q.get('room'); if (config) { $('enter').classList.add('invited'); $('msg').textContent = `친구가 ${Q.get('room')}번 방에서 기다려요. 별명을 적고 들어가기를 눌러요.`; } } // 초대 링크로 들어온 친구
if (!config) { $('online').remove(); $('solo').classList.add('big'); }
if (only) { const go = k => { $('name').value ||= '나'; from = k; firstCh = only; start('solo'); }; $('solo').onclick = () => go('story'); $('fast').onclick = () => go('buff'); }
artReady.then(() => { artOn = true; fit(); addEventListener('resize', fit); document.body.classList.add('go'); });
if (local) window.__t = { get music() { return music; }, game, ox, coop, tail, sky, chase, get finals() { return finals; }, get step() { return step; }, get sim() { return sim; }, get host() { return host; }, get phase() { return phase; }, get net() { return net; }, get players() { return players; } };
