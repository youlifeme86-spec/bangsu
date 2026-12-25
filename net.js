// 통신. 화면 쪽은 LocalNet(혼자 연습)과 FirebaseNet(함께 하기)을 똑같이 쓴다.
class Tree { // 방 하나의 자료를 메모리에 두고, 바뀌면 알려 준다.
  root = {}; subs = [];
  get(path) { return path.split('/').reduce((o, k) => o?.[k], this.root) ?? null; }
  set(path, v) {
    const ks = path.split('/'), last = ks.pop(); let o = this.root; for (const k of ks) o = o[k] ??= {};
    if (v === null) delete o[last]; else o[last] = v;
    for (const s of this.subs) if (s.path === path || path.startsWith(s.path + '/') || s.path.startsWith(path + '/')) s.cb(this.get(s.path));
  }
}
export class LocalNet {
  online = false; uid = 'me'; code = null; tree = new Tree();
  now() { return Date.now(); }
  async open() {}
  async create(player) { this.code = '연습'; this.tree = new Tree(); this.tree.set('meta', { created: Date.now(), host: this.uid, owner: this.uid }); this.tree.set('players/' + this.uid, { ...player, on: true, joined: Date.now() }); return this.code; }
  on(path, cb) { const s = { path, cb }; this.tree.subs.push(s); cb(this.tree.get(path)); return () => { this.tree.subs = this.tree.subs.filter(x => x !== s); }; }
  set(path, v) { this.tree.set(path, v); }
  async takeHost() {}
  presence() {}
  async leave() { this.tree = new Tree(); this.code = null; }
}

const V = '13.5.1', CDN = `https://www.gstatic.com/firebasejs/${V}/firebase-`;
export class FirebaseNet {
  online = true; code = null; offs = []; skew = 0;
  constructor(config, emulator) { this.config = config; this.emulator = emulator; }
  now() { return Date.now() + this.skew; }
  async open() {
    if (this.db) return;
    const [A, U, D] = await Promise.all([import(CDN + 'app.js'), import(CDN + 'auth.js'), import(CDN + 'database.js')]);
    const app = A.initializeApp(this.config), auth = U.getAuth(app), db = D.getDatabase(app);
    if (this.emulator) { U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(db, '127.0.0.1', 9000); await U.setPersistence(auth, U.browserSessionPersistence); }
    this.uid = (await U.signInAnonymously(auth)).user.uid; this.D = D; this.db = db;
    D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { this.skew = s.val() || 0; });
  }
  ref(path = '') { return this.D.ref(this.db, `rooms/${this.code}/${path}`); }
  async create(player) {
    for (let k = 0; k < 8; k++) {
      this.code = String(1000 + Math.floor(Math.random() * 9000));
      const now = this.now();
      try { await this.D.set(this.ref(), { meta: { created: now, host: this.uid, owner: this.uid }, players: { [this.uid]: { ...player, on: true, joined: now } } }); this.watch(); return this.code; }
      catch (e) { if (!/permission/i.test(e.message)) throw e; } // 이미 쓰는 번호면 다시 뽑는다
    }
    throw new Error('방을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.');
  }
  async join(code, player) {
    this.code = code; const r = (await this.D.get(this.ref())).val();
    if (!r?.meta || this.now() - r.meta.created > 43200000) { this.code = null; throw new Error('그 번호의 방이 없어요. 번호를 다시 확인해 주세요.'); }
    const ps = r.players || {}, old = ps[this.uid];
    if (!old && Object.keys(ps).length >= 10) { this.code = null; throw new Error('방이 가득 찼어요. 한 방에는 10명까지 들어올 수 있어요.'); }
    if (Object.entries(ps).some(([u, p]) => u !== this.uid && p.name === player.name)) { this.code = null; throw new Error('같은 이름을 쓰는 친구가 있어요. 다른 이름을 적어 주세요.'); }
    await this.D.set(this.ref('players/' + this.uid), { ...old, ...player, on: true, joined: old?.joined || this.now() }); this.watch();
  }
  watch() { // 끊기면 서버가 on을 끄고, 다시 이어지면 켠다
    const on = this.ref(`players/${this.uid}/on`);
    this.offs.push(this.D.onValue(this.D.ref(this.db, '.info/connected'), s => { if (s.val()) { this.D.onDisconnect(on).set(false); this.D.set(on, !document.hidden); } }));
  }
  presence(v) { if (this.code) this.D.set(this.ref(`players/${this.uid}/on`), v); }
  on(path, cb) { const off = this.D.onValue(this.ref(path), s => cb(s.val())); this.offs.push(off); return off; }
  set(path, v) { this.D.set(this.ref(path), v).catch(() => {}); } // 방장이 막 바뀐 순간의 거절은 무시해도 된다
  async takeHost(old) { await this.D.runTransaction(this.ref('meta/host'), h => h === old || h === null ? this.uid : undefined).catch(() => {}); }
  async leave() { if (!this.code) return; const r = this.ref('players/' + this.uid); this.offs.forEach(f => f()); this.offs = []; await this.D.onDisconnect(this.ref(`players/${this.uid}/on`)).cancel(); await this.D.set(r, null).catch(() => {}); this.code = null; }
}
