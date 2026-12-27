// Runaway Boulder: the one door between the game and the phone.
// Load it before every other game script. In a browser it plays a stand-in; inside the app,
// native.js (built by the app project) sets window.RBPhone first and the same calls reach the phone.
(() => {
const RB = window.RB = window.RB || {}, P = window.RBPhone || null, PRE = 'rb.';
const ears = {}, on = (n, f) => { (ears[n] = ears[n] || []).push(f); return () => { ears[n] = ears[n].filter(g => g != f) } };
const emit = (n, d) => { for (const f of ears[n] || []) try { f(d) } catch (e) { console.error(e) } };

// ---- saved data: read at once from memory, written through to the phone ----
const mem = {}; let writes = Promise.resolve();
const ls = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(PRE)) } catch { return [] } } };
for (const k of ls.keys()) mem[k.slice(PRE.length)] = ls.get(k);
const data = {
  get(k, d = null) { const v = mem[k]; if (v == null) return d; try { return JSON.parse(v) } catch { return d } },
  set(k, v) { return data.raw(k, JSON.stringify(v)) },
  raw(k, s) { mem[k] = s; ls.set(PRE + k, s); if (P) writes = writes.then(() => P.dataSet(PRE + k, s)).catch(e => console.error('save', e)); return writes },
  remove(k) { delete mem[k]; ls.set(PRE + k, null); if (P) writes = writes.then(() => P.dataRemove(PRE + k)).catch(() => {}); return writes },
  flush: () => writes
};

// ---- purchases ----
// Goods are handed over in ONE place, the store.deliver function, because a purchase can also land
// later: a parent approves it, the app closed halfway, or Restore was pressed.
let catalog = [], giver = null, waiting = [];
const done = () => data.get('native.txns', []);
let queue = Promise.resolve();
const hand = p => { const r = queue.then(() => handOne(p)); queue = r.catch(e => console.error('deliver', e)); return r };
async function handOne(p) {        // p: {id, txn, restored}
  if (!giver) { waiting.push(p); return false }
  const key = p.txn || p.id + ':owned', seen = done().includes(key);
  if (!seen || p.restored) {
    if (await giver({ id: p.id, txn: p.txn, restored: !!p.restored, repeat: seen }) === false) return false;
    if (!seen) data.set('native.txns', [...done(), key].slice(-400));
    await data.flush();
  }
  if (P && P.storeFinish) try { await P.storeFinish(p) } catch (e) { console.error(e) }   // tried again at next start
  return true;
}
const type = id => (catalog.find(c => c.id == id) || {}).type;
const store = {
  // products: [{id, type:'consumable'|'permanent', title, description, price:'$4.99'}]; price here is the browser stand-in only
  define(products) { catalog = products.slice(); return P ? P.storeDefine(catalog) : Promise.resolve() },
  // fn({id, txn, restored, repeat}) adds the goods and saves. Return false if it could not. repeat is true if this one was already handed over
  deliver(fn) { giver = fn; const w = waiting; waiting = []; w.forEach(hand) },
  // -> [{id, type, title, description, price}] with the real local price in the app. Empty means the store can't be reached
  async list() { if (!P) return catalog.map(c => ({ ...c })); try { return await P.storeList(catalog) } catch (e) { console.error(e); return [] } },
  // -> {ok:true} | {ok:false, reason:'cancelled'|'pending'|'offline'|'unknown'|'failed'}
  async buy(id) {
    if (!type(id)) return { ok: false, reason: 'unknown' };
    try {
      if (P) { const r = await P.storeBuy(id, type(id)); if (!r.ok) return r; return { ok: await hand(r.purchase) } }
      const c = catalog.find(c => c.id == id);
      if (!await sheet('Test purchase', `${c.title || id}, ${c.price || '?'}. No money moves.`, ['Buy', 'Cancel'])) return { ok: false, reason: 'cancelled' };
      if (c.type == 'permanent') data.set('native.webowned', [...new Set([...data.get('native.webowned', []), id])]);
      return { ok: await hand({ id, txn: c.type == 'permanent' ? null : 'web-' + Date.now() + '-' + Math.random().toString(36).slice(2) }) };
    } catch (e) { console.error(e); return { ok: false, reason: 'failed' } }
  },
  // Permanent things only. deliver() is called for each. -> {ok, ids}
  async restore() {
    try { const l = P ? await P.storeRestore() : data.get('native.webowned', []).map(id => ({ id })), ids = [];
      for (const p of l) if (type(p.id) == 'permanent' && await hand({ ...p, restored: true })) ids.push(p.id); return { ok: true, ids }
    } catch (e) { console.error(e); return { ok: false, ids: [] } }
  }
};

// ---- rewarded ads ----
let showing = false;
const ads = {
  // true while an ad is on screen: the phone may report the app as hidden or paused then, which is not the player leaving
  busy: () => showing,
  // true when one is loaded. Hide or grey the button when false. 'adready' fires on change
  ready: () => !showing && (P ? P.adReady() : navigator.onLine !== false),
  // place: a short name such as 'revive' or 'double'. -> {rewarded:true|false}. Pay the reward only on true. Pause fires before, resume after
  async show(place) {
    if (!ads.ready()) return { rewarded: false };
    showing = true; emit('pause', { why: 'ad' });
    try { return { rewarded: !!(P ? await P.adShow(place) : await sheet('Test ad', 'A rewarded video plays here (' + place + ').', ['Watched it', 'Closed early'])) } }
    catch (e) { console.error(e); return { rewarded: false } }
    finally { showing = false; emit('resume', { why: 'ad' }); emit('adready', ads.ready()) }
  },
  // Opens the ad privacy choices again. Show a settings button for it only when needsPrivacy() is true
  needsPrivacy: () => !!(P && P.adNeedsPrivacy && P.adNeedsPrivacy()), privacy: () => P && P.adPrivacy ? P.adPrivacy() : Promise.resolve()
};

// ---- vibration: 'tick' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' ----
let buzzAt = 0; const MS = { tick: 6, light: 12, medium: 22, heavy: 40, success: [15, 60, 25], warning: [30, 50, 30] };
function vibrate(kind = 'light') {
  if (data.get('native.vibration', true) === false) return; const t = performance.now(); if (t - buzzAt < 45) return; buzzAt = t;
  try { P ? P.vibrate(kind) : navigator.userActivation?.hasBeenActive && navigator.vibrate?.(MS[kind] || 12) } catch {}
}

// ---- a plain sheet for the browser stand-in ----
function sheet(title, text, [yes, no]) { return new Promise(res => {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#000a;font:18px Georgia,serif';
  const b = document.createElement('div'); b.style.cssText = 'background:#e6d6b2;color:#1f1412;border:3px solid;padding:20px 24px;max-width:340px;text-align:center';
  const h = document.createElement('b'), p = document.createElement('p'); h.textContent = title; p.textContent = text; b.append(h, p);
  [yes, no].forEach((t, i) => { const e = document.createElement('button'); e.textContent = t; e.dataset.rbTest = i ? 'no' : 'yes'; e.style.cssText = 'margin:0 6px;min-height:44px;padding:0 16px;font:inherit'; e.onclick = () => { d.remove(); res(!i) }; b.append(e) });
  d.append(b); document.body.append(d) }) }

// ---- app life ----
document.addEventListener('visibilitychange', () => emit(document.hidden ? 'pause' : 'resume', { why: 'background' }));
let backFn = null;
// core.js keeps the game's save. In the app, point it at the phone's own storage
const hook = () => { if (P && RB.save && RB.save.use) RB.save.use({ getItem: k => mem[k.slice(PRE.length)] ?? null, setItem: (k, s) => { data.raw(k.slice(PRE.length), s) }, removeItem: k => { data.remove(k.slice(PRE.length)) }, keys: () => Object.keys(mem).map(k => PRE + k) }) };
on('pause', e => { if (showing || e && e.why == 'ad') { window.RBSound && RBSound.pause && RBSound.pause(true); return } window.RBGame && RBGame.pause && RBGame.pause() });
on('resume', e => { if (e && e.why == 'ad') window.RBSound && RBSound.pause && RBSound.pause(false) });
const native = RB.native = {
  platform: P ? P.platform : 'web', isApp: !!P, version: P ? P.version : 'web',
  // Wait for this before the first data.get at start-up
  ready: Promise.resolve(P ? P.start({ prefix: PRE, load: o => { for (const k in o) { mem[k] = o[k]; ls.set(PRE + k, o[k]) } }, emit, purchase: hand, back: () => !!(backFn ? backFn() : window.RBGame && RBGame.back && RBGame.back()), mirror: () => ({ ...mem }) }) : 0)
    .catch(e => console.error('native start', e)).then(() => { hook(); return native }),
  store, ads, vibrate, data,
  // 'pause' | 'resume' {why:'background'|'ad'} | 'adready' bool
  on,
  // Android back button. fn returns true if it closed something; otherwise the app goes to the background
  onBack(fn) { backFn = fn },
  openUrl: u => P ? P.openUrl(u) : void window.open(u, '_blank', 'noopener'),
  // Asks for a store rating. The phone decides whether to show it, so never promise a reward
  askReview: () => P && P.askReview ? P.askReview() : Promise.resolve()
};
})();
