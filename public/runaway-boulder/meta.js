/* Runaway Boulder: everything outside the run. Needs core.js, bridge.js and config.js first; progress.js is optional.
   Gives window.RBMeta {home, revive, result, settings} and RB.wallet, RB.skins, RB.stats. */
(function () {
  'use strict';
  var RB = window.RB, C = RB.config, save = RB.save, ART = window.RB_META_ART || 'art/';
  var ROCK = window.RB_META_ROCK || 'rock.webp', PLATE = window.RB_META_PLATES || '';
  var calm = function () { return settings.reduceMotion || matchMedia('(prefers-reduced-motion:reduce)').matches; };

  var files = window.RB_META_FILES || {};      // for a one-file build: picture name to data address
  function art(n) { return files[n] || ART + n + '.webp'; }

  // ---------- small helpers ----------
  function h(tag, props) {
    var e = document.createElement(tag), i, k, v = props || {};
    for (k in v) {
      if (v[k] == null || v[k] === false) continue;
      if (k === 'cls') e.className = v[k];
      else if (k === 'style') e.style.cssText = v[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v[k]);
      else e.setAttribute(k, v[k] === true ? '' : v[k]);
    }
    for (i = 2; i < arguments.length; i++) put(e, arguments[i]);
    return e;
  }
  function put(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { put(e, x); }); else e.append(c); }
  function num(n) { return Math.floor(n).toLocaleString('en-US'); }
  function sfx(n) { if (window.RBSound && RBSound.ui) try { RBSound.ui(n); } catch (e) {} RB.emit('ui', { kind: n }); }
  function buzz(k) { if (RB.native && settings.haptics) RB.native.vibrate(k); }
  function btn(label, fn, cls, props) {
    var p = props || {}, own = p.sound; delete p.sound; p.cls = 'btn ' + (cls || ''); p.type = 'button';
    p.onclick = function (ev) { ev.stopPropagation(); this.blur(); if (cls !== 'main buy') sfx(own || 'tap'); fn.call(this, ev); };
    return h('button', p, label);
  }
  function cur(cls) { return h('i', { cls: 'cur ' + (cls || ''), 'aria-label': 'drachmas' }); }
  function amount(n) { return h('span', { cls: 'amt' }, cur(), num(n)); }
  function ico(name) { return h('i', { cls: 'ico', style: 'background-image:url(' + art('ic_' + name) + ')', 'aria-hidden': 'true' }); }

  // ---------- settings ----------
  var settings = Object.assign({ music: .7, sfx: 1, haptics: true, reduceMotion: false, numbers: true, speed: 1, saver: false, bigText: false, plain: false }, save.get('settings', {}));
  function setSetting(k, v) { settings[k] = v; save.set('settings', settings); applySettings(); }
  function applySettings() { if (RB.native) RB.native.data.set('native.vibration', !!settings.haptics); RB.emit('settings', Object.assign({ tips: save.get('tips', true) }, settings)); if (root) { root.classList.toggle('bigtext', settings.bigText); root.classList.toggle('plain', settings.plain); } }

  // ---------- the calendar: the player's own days. A clock turned back never opens a day twice. ----------
  function today() {
    var d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), m = save.get('lastDay', 0);
    if (d > m) save.set('lastDay', d);
    return Math.max(d, m);
  }
  var week = function () { return Math.floor((today() + 3) / 7); };      // turns over on Mondays

  // ---------- wallet ----------
  // One kind of money. RB.progress holds the balance; without it, the save does.
  var wallet = RB.wallet = {
    get: function () { return RB.progress && RB.progress.drachmas ? RB.progress.drachmas() : save.get('drachmas', 0); },
    add: function (n, why) {
      if (RB.progress && RB.progress.addDrachmas) RB.progress.addDrachmas(n); else save.set('drachmas', Math.max(0, save.get('drachmas', 0) + n));
      RB.emit('wallet', { n: n, why: why || '', total: wallet.get() }); paintWallet();
    },
    spend: function (n, why) { if (wallet.get() < n) return false; wallet.add(-n, why); return true; }
  };
  // Saves from before there was one kind of money. RB.progress turns the old obols into drachmas itself.
  function convert() {
    var n = save.get('apples', 0) * 50 + save.get('shards', 0) * 160;
    save.remove('apples'); save.remove('shards'); if (n) wallet.add(n, 'old coins');
  }

  // ---------- counters ----------
  var st = Object.assign({ t: {}, b: {}, d: {}, w: {}, day: 0, week: 0, seen: {} }, save.get('stats', {})), run = {}, dirty = false;
  function turn() {
    var d = today(), w = week();
    if (st.day !== d) { st.day = d; st.d = {}; dirty = true; }
    if (st.week !== w) { st.week = w; st.w = {}; dirty = true; }
  }
  function flush() { if (dirty) { dirty = false; save.set('stats', st); } }
  setInterval(flush, 2000);
  addEventListener('pagehide', flush);
  function add(k, n) {
    if (n === undefined) n = 1;
    turn(); dirty = true;
    st.t[k] = (st.t[k] || 0) + n; st.d[k] = (st.d[k] || 0) + n; st.w[k] = (st.w[k] || 0) + n;
    run[k] = (run[k] || 0) + n; if (run[k] > (st.b[k] || 0)) st.b[k] = run[k];
  }
  function best(k, v) { if (v > (st.t[k] || 0)) { st.t[k] = v; dirty = true; } }
  // Powers, fusions and relics come from the game's own lists, so new ones appear in the Book by themselves
  function info(kind) { return kind === 'power' ? typeof ABILITIES !== 'undefined' && ABILITIES : kind === 'fuse' ? typeof SPECIALS !== 'undefined' && SPECIALS : kind === 'relic' ? typeof RELICS !== 'undefined' && RELICS : null; }
  function bookIds(kind) { var t = info(kind); return t ? Object.keys(t) : (C.book[kind] || []).map(function (x) { return x.id || x; }); }
  function found(kind, id) {
    var key = kind + ':' + id; if (st.seen[key]) return;
    if (!bookIds(kind).includes(id)) return;
    st.seen[key] = today(); st.fresh = (st.fresh || 0) + 1; add('found:' + kind); add('found:all');
  }
  RB.stats = { add: add, get: function (k) { return st.t[k] || 0; }, best: function (k) { return st.b[k] || 0; }, found: found };

  function live(id) {
    if (!id) return true;
    var g = window.RBGame && RBGame.stages; if (typeof g === 'function') g = g.call(RBGame);
    if (g) return g.some(function (s) { return (s.id || s) === id; });
    return C.stages.some(function (s) { return s.id === id && s.live; });
  }

  // ---------- goals ----------
  C.deeds = C.deeds.filter(function (d) { return !d.needs || RB.progress && RB.progress[d.needs]; });   // only what this build of the game can count
  function val(g) {
    var v = g.in === 'run' ? st.b[g.k] : g.in === 'day' ? st.d[g.k] : g.in === 'week' ? st.w[g.k] : (st.t[g.k] || 0) - (g.base || 0);
    return Math.min(g.n, Math.max(0, v || 0));
  }
  function met(g) { return val(g) >= g.n; }
  function labor() {
    var s = save.get('labors', { done: {}, round: 0, base: null }), l = C.labors.find(function (x) { return !s.done[x.id] && live(x.need); });
    if (l) return { id: l.id, name: 'Labor ' + (C.labors.indexOf(l) + 1) + ' of ' + C.labors.length, pay: l.pay, goals: l.goals, no: C.labors.indexOf(l) + 1 };
    var E = C.endless, r = s.round, set = E.sets[r % E.sets.length], up = 1 + E.grow * Math.floor(r / E.sets.length);
    if (!s.base) { s.base = {}; set.forEach(function (g) { s.base[g.k] = st.t[g.k] || 0; }); save.set('labors', s); }
    return { id: 'endless' + r, endless: true, name: 'Extra labor ' + (r + 1), pay: E.pay, no: C.labors.length + r + 1, goals: set.map(function (g) {
      var n = Math.ceil(g.n * up); if (n > 20) n = Math.round(n / 5) * 5;
      return { k: g.k, n: n, base: s.base[g.k] || 0, text: g.text.replace('#', num(n)) };
    }) };
  }
  function claimLabor() {
    var l = labor(); if (!l.goals.every(met)) return;
    var s = save.get('labors', { done: {}, round: 0, base: null });
    if (l.endless) { s.round++; s.base = null; } else s.done[l.id] = 1;
    save.set('labors', s); save.set('laborsDone', save.get('laborsDone', 0) + 1);
    wallet.add(l.pay, 'labor');
    return l;
  }
  function pick(list, seed) { // the same choice all day; skips goals the player can't reach yet
    var l = list.filter(function (g) { return !g.after || st.t[g.after]; });
    var x = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d); x = Math.imul(x ^ x >>> 12, 0x297a2d39); return l[((x ^ x >>> 15) >>> 0) % l.length];
  }
  function board(kind) {
    var wk = kind === 'week', at = wk ? week() : today(), s = save.get(wk ? 'weekly' : 'missions', {});
    if (s.at !== at || s.v !== C.boardVersion) {
      s = { at: at, v: C.boardVersion, got: s.at === at ? s.got : {}, goals: (wk ? C.weekly : C.missions).map(function (l, i) { return pick(l, at * 31 + i * 7 + (wk ? 5 : 0)); }) };
      save.set(wk ? 'weekly' : 'missions', s);
    }
    return { goals: s.goals.map(function (g, i) { return Object.assign({ in: kind, got: !!s.got[i], i: i, pay: wk ? C.weeklyPay : C.missionPay, board: kind }, g, { in: kind }); }) };
  }
  function claimMission(g) {
    var key = g.board === 'week' ? 'weekly' : 'missions', s = save.get(key);
    if (s.got[g.i] || !met(g)) return; s.got[g.i] = 1; save.set(key, s); wallet.add(g.pay, 'mission');
  }
  function deed(d) {
    var t = save.get('deeds', {})[d.id] || 0, top = t >= d.tiers.length;
    return { d: d, tier: t, top: top, k: d.k, in: d.in, n: d.tiers[Math.min(t, d.tiers.length - 1)], pay: C.deedPay[t], text: d.text };
  }
  function claimDeed(d) {
    var g = deed(d); if (g.top || !met(g)) return;
    var s = save.get('deeds', {}); s[d.id] = g.tier + 1; save.set('deeds', s); wallet.add(g.pay, 'deed');
  }
  // ---------- what the game tells us ----------
  var lastLeft = null, lastHurt = null, last = null, beaten = {}, clean = false, before = null;
  function beat(id, boss) { if (beaten[id]) return; beaten[id] = 1; add('beat:' + id); add(boss ? 'boss' : 'mini'); found('meet', id); if (boss && clean) add('flawless'); }
  function reach(id) { if (run['reach:' + id]) return; add('reach:' + id); var i = C.stages.findIndex(function (s) { return s.id === id; }); if (i >= 0) best('stage', i + 1); found('meet', id); }
  RB.on('run_start', function () { lastLeft = lastHurt = null; run = {}; beaten = {}; last = null; clean = false; before = snapshot(); if (screenName) closeAll(); });
  RB.on('biome', function (e) { reach(e.id); });
  RB.on('dive', function (e) { add('dive'); if (e.perfect) add('perfect'); });
  RB.on('launch', function () { add('launch'); });
  var who = function (e) { if (e.who) found('meet', C.alias[e.who] || e.who); };
  RB.on('hit', function (e) { add('hit'); who(e); });
  RB.on('hurt', function (e) { clean = false; who(e); lastHurt = { id: C.alias[e.who] || e.who, at: Date.now() }; });
  RB.on('meet', function (e) { found('meet', e.id); });
  RB.on('own', function (e) { add('own'); found('power', e.id); found('relic', e.id); });
  RB.on('pick', function (e) { ['power', 'relic', 'fuse'].forEach(function (k) { found(k, e.id); }); });   // free, so it doesn't count as bought
  RB.on('power', function (e) { add('power'); found(String(e.id).includes('+') ? 'fuse' : 'power', e.id); });
  RB.on('fuse', function (e) { add('fuse'); found('fuse', e.id); });
  RB.on('miniboss_down', function (e) { beat(e.id, false); });
  RB.on('boss_start', function (e) { reach(e.id); clean = true; });
  RB.on('boss_down', function (e) { beat(e.id, true); });
  RB.on('run_paid', function (e) { if (last) last.paid = e; else early = e; });
  var early = null;
  RB.on('run_end', function (e) {
    add('runs'); add('drachmas', Math.round(e.drachmas || 0)); add('hours', (e.time || 0) / 3600);
    if (e.biome) reach(e.biome);
    (e.minibosses || []).forEach && (e.minibosses || []).forEach(function (id) { beat(id, false); });
    (e.bosses || []).forEach(function (id) { beat(id, true); });
    if (RB.progress && RB.progress.laurels) best('laurels', RB.progress.laurels());
    if (e.won) { if (e.time > 60 && (!e.from || e.from === 'shallows') && beaten.charon) { var ft = save.get('fastest', 0); if (!ft || e.time < ft) save.set('fastest', Math.round(e.time)); } add('win'); if (!e.bosses) beat('charon', true); }
    last = Object.assign({}, e, { gifts: 0, paid: early || last && last.paid || (RB.progress && RB.progress.lastPay) || null }); early = null;
    if (e.won && RB.progress && RB.progress.depth) {
      var dp = RB.progress.depth(), f = save.get('firsts', {});
      if (dp && !f[dp.id]) { f[dp.id] = 1; save.set('firsts', f); var fw = +dp.id > 10 ? C.firstWinDeep : C.firstWin; wallet.add(fw, 'first win'); last.gifts += fw; }
      if (dp && +dp.id > 0) { best('depth', +dp.id); C.skins.forEach(function (s) { if (s.depth && s.depth <= +dp.id && ready(s) && give(s.id)) last.skin = s; }); }
    }
    if (!save.get('welcomed') && opened('jar')) { save.set('welcomed', true); save.set('freePulls', C.freePulls); }
    flush();
    if (e.won && !save.get('asked')) { save.set('asked', true); setTimeout(function () { if (RB.native) RB.native.askReview(); }, 4000); }
  });

  // ---------- boulders ----------
  var have = {};
  C.skins.forEach(function (s) { have[s.id] = !s.soon && (s.id === 'sisyphus' || !(window.RB_META_SKINS) || RB_META_SKINS.includes(s.id)); });
  function ready(s) { return have[s.id]; }
  function skin(id) { return C.skins.find(function (s) { return s.id === id; }); }
  function sheetUrl(id) { return id === 'sisyphus' ? ROCK : art('skin_' + id); }
  var owned = function () { return ['sisyphus'].concat(save.get('skins', [])); };
  function give(id) { if (owned().includes(id)) return false; save.set('skins', save.get('skins', []).concat(id)); best('skins', owned().length); save.set('newSkins', save.get('newSkins', []).concat(id)); return true; }
  var sheetImg = null;
  function wear(id, quiet) {
    if (!owned().includes(id)) id = 'sisyphus'; save.set('skin', id);
    sheetImg = null; if (id !== 'sisyphus') { sheetImg = new Image(); sheetImg.src = sheetUrl(id); }
    RB.emit('skin', { id: id, sheet: id === 'sisyphus' ? null : sheetUrl(id), cell: 168, r: 45 });
    if (!quiet) sfx('buy');
  }
  RB.skins = { current: function () { return save.get('skin', 'sisyphus'); }, owned: owned, give: give, wear: wear, sheet: function () { return sheetImg && sheetImg.complete && sheetImg.naturalWidth ? sheetImg : null; } };
  // A boulder that rolls. The one timer moves every ball on screen.
  function ball(id, px, roll, dark) {
    var plain = id === 'sisyphus', k = plain ? 96 / 34.5 : 168 / 45, s = px / 2 * k;
    return h('i', { cls: 'ball' + (dark ? ' dark' : ''), 'data-roll': roll ? 1 : null, 'aria-hidden': 'true', style: 'width:' + px + 'px;height:' + px + 'px' },
      h('i', { style: 'width:' + s + 'px;height:' + s + 'px;margin:' + (px - s) / 2 + 'px;background-image:url(' + sheetUrl(id) + ')' }));
  }
  var fr = 0;
  setInterval(function () {
    if (!screenName || document.hidden) return; fr = (fr + 1) % 32; if (calm()) return;
    document.querySelectorAll('.ball[data-roll]>i').forEach(function (e) { e.style.backgroundPosition = (fr % 8) / 7 * 100 + '% ' + (fr >> 3) / 3 * 100 + '%'; });
  }, 45);

  // ---------- Pandora's jar ----------
  function pool(t) { return C.skins.filter(function (s) { return s.tier === t && !s.depth && ready(s); }); }
  function full() { return C.skins.every(function (s) { return !s.tier || s.depth || !ready(s) || owned().includes(s.id); }); }
  function pity() { return save.get('pity', { n: 0, e: 0, l: 0 }); }
  var ORDER = ['common', 'rare', 'epic', 'legendary'];
  function roll() {
    var p = pity(), x = Math.random() * 100, t = x < C.tiers.legendary.odds ? 'legendary' : x < C.tiers.legendary.odds + C.tiers.epic.odds ? 'epic' : x < 100 - C.tiers.common.odds ? 'rare' : 'common';
    p.n++; p.e++; p.l++;
    if (p.n === 1 && t === 'common') t = 'rare';
    if (p.e >= C.pull.epicWithin && ORDER.indexOf(t) < 2) t = 'epic';
    if (p.l >= C.pull.legendaryWithin) t = 'legendary';
    while (!pool(t).length && t !== 'common') t = ORDER[ORDER.indexOf(t) - 1];
    if (t === 'epic' || t === 'legendary') p.e = 0; if (t === 'legendary') p.l = 0;
    save.set('pity', p);
    var l = pool(t), s = l[Math.floor(Math.random() * l.length)], isNew = give(s.id), back = isNew ? 0 : C.tiers[t].back;
    if (back) wallet.add(back, 'repeat');
    add('pull'); return { s: s, isNew: isNew, back: back };
  }
  function freePulls() { return save.get('freePulls', 0); }
  function pull(n) {
    var cost = n === 10 ? C.pull.ten : C.pull.one, free = n === 1 && freePulls();
    if (free) save.set('freePulls', free - 1); else if (!wallet.spend(cost, 'pull')) { sfx('deny'); return short(cost); }
    var got = []; for (var i = 0; i < n; i++) got.push(roll());      // saved before anything is shown, so closing the app loses nothing
    flush(); reveal(got, function () { go('jar'); });
  }
  function short(cost) {
    pop(['You need ', amount(cost - wallet.get()), ' more'], null, [['Store', function () { go('store'); }], ['Close']]);
  }
  function reveal(got, done) {
    var i = -1, stage = h('div', { cls: 'rbm-reveal', role: 'dialog', 'aria-label': "Pandora's jar" }), t, lock = false;
    root.append(stage); stage.onclick = function () { if (!lock) step(); };
    function summary() {
      stage.onclick = null; stage.className = 'rbm-reveal all'; stage.innerHTML = '';
      put(stage, h('div', { cls: 'sum' }, got.map(function (g) { return h('div', { cls: 'tile ' + g.s.tier }, ball(g.s.id, 64), h('b', null, g.s.name), h('small', null, g.isNew ? 'New' : amount(g.back))); })));
      put(stage, h('div', { cls: 'row' }, btn('Done', end, 'main')));
    }
    function end() { clearTimeout(t); stage.remove(); done(); }
    function jarTo(e, a, b, ms, loop, then) { // jar.webp: 12 pictures, 6 x 2
      var f = a; (function next() { if (!e.isConnected) return; e.style.backgroundPosition = (f % 6) / 5 * 100 + '% ' + (f > 5 ? 100 : 0) + '%'; if (f === b && !loop) return then && then(); f = f === b ? a : f + 1; setTimeout(next, ms); })();
    }
    function step() {
      i++; if (i >= got.length) return got.length > 1 ? summary() : end();
      if (i === 0) {
        lock = true; stage.innerHTML = ''; var J = h('div', { cls: 'jar' }); put(stage, J); sfx('chest_shake_' + ORDER[got.reduce(function (a, g) { return Math.max(a, ORDER.indexOf(g.s.tier)); }, 0)]); buzz('light');
        var open = function () { sfx('chest_open'); buzz('heavy'); jarTo(J, 4, 11, 65, false, show); };
        if (calm()) open(); else { jarTo(J, 0, 3, 80, true); t = setTimeout(function () { var K = h('div', { cls: 'jar' }); J.replaceWith(K); J = K; open(); }, 1000); }
      } else show();
    }
    function show() {
      var g = got[i], T = C.tiers[g.s.tier]; lock = false; stage.innerHTML = '';
      put(stage, [h('div', { cls: 'rays', style: 'background-image:url(' + art('rays_' + g.s.tier) + ')' }), h('div', { cls: 'won' }, ball(g.s.id, Math.min(190, innerHeight * .36), true), h('span', { cls: 'tier ' + g.s.tier }, T.name), h('div', { cls: 'big' }, g.s.name), !g.isNew && h('p', { cls: 'fate' }, amount(g.back)))]);
      put(stage, h('div', { cls: 'row' }, got.length === 1 && g.isNew && btn('Use it', function () { wear(g.s.id); end(); }, 'main'), got.length > 1 && i < got.length - 1 && btn('Show all', summary), btn(got.length > 1 ? 'Next' : 'Done', step, got.length === 1 && g.isNew ? '' : 'main')));
      sfx('reveal_' + g.s.tier); buzz(ORDER.indexOf(g.s.tier) > 1 ? 'success' : 'medium');
    }
    step();
  }

  // ---------- purchases ----------
  var bought = function (id) { return save.get('bought', []).includes(id); };
  function product(id) { return C.products.find(function (p) { return p.id === id; }); }
  function deliver(e) {
    var p = product(e.id); if (!p) return false;
    if (p.type === 'permanent' && !bought(p.id)) save.set('bought', save.get('bought', []).concat(p.id));
    if (e.restored) { if (p.skin) give(p.skin); paint(); return true; }    // never coins again on a restore
    if (e.repeat) return true;
    if (p.drachmas) wallet.add(p.drachmas, 'purchase');
    if (p.skin && !give(p.skin)) wallet.add(C.tiers[skin(p.skin).tier].back, 'repeat');
    if (p.days) { var c = save.get('card', { left: 0, last: today() }); if (!c.left) c.last = today(); c.left += p.days; save.set('card', c); }
    save.set('payer', true); paint(); sfx('coins'); buzz('success'); return true;
  }
  function cardDue() { var c = save.get('card', { left: 0, last: 0 }); return Math.min(c.left, today() - c.last); }
  function claimCard() { var n = cardDue(), c = save.get('card'); if (!n) return; c.left -= n; c.last = today(); save.set('card', c); wallet.add(n * product('card').perDay, 'card'); }
  var prices = null;
  function loadPrices() { if (!RB.native) return; RB.native.store.list().then(function (l) { prices = {}; l.forEach(function (p) { prices[p.id] = p.price; }); if (screenName === 'store') paint(); }); }
  var buying = false;
  function buy(id) {
    if (buying) return; buying = true; sfx('tap'); paint();
    RB.native.store.buy(id).then(function (r) {
      buying = false; paint();
      if (r.ok) pop('Thank you', null, [['Close']]);
      else if (r.reason === 'pending') pop('Waiting for approval', null, [['Close']]);
      else if (r.reason !== 'cancelled') pop('Purchase failed. You were not charged.', null, [['Close']]);
    }, function () { buying = false; paint(); });
  }
  function restore() {
    RB.native.store.restore().then(function (r) {
      pop(!r.ok ? 'No connection' : r.ids.length ? 'Restored' : 'Nothing to restore', r.ok && r.ids.length ? r.ids.map(function (i) { return product(i).title; }).join(', ') : null, [['Close']]);
    });
  }

  // ---------- rewarded ads: always chosen by the player, never on their own ----------
  function adsLeft(kind) { var s = save.get('ads', {}); return C.adsPerDay[kind] - (s.day === today() ? s[kind] || 0 : 0); }
  function adUsed(kind) { var s = save.get('ads', {}); if (s.day !== today()) s = { day: today() }; s[kind] = (s[kind] || 0) + 1; save.set('ads', s); }
  function adReady() { return bought('no_ads') || !!(RB.native && RB.native.ads.ready()); }
  function ad(place) { return bought('no_ads') ? Promise.resolve(true) : RB.native.ads.show(place).then(function (r) { return r.rewarded; }); }
  function adLabel(t) { return bought('no_ads') ? t : [ico('ad'), t]; }

  // ---------- screens ----------
  var root = h('div', { id: 'rbm', cls: 'over', hidden: true }), screenName = null, tab = {}, args = null, stack = [];
  function mount() { if (!root.isConnected) document.body.append(root); }
  function looks() { return (settings.bigText ? ' bigtext' : '') + (settings.plain ? ' plain' : ''); }
  function closeAll() { root.className = 'over' + looks(); root.hidden = true; root.innerHTML = ''; screenName = null; }
  function go(name, a) {
    mount(); var same = screenName === name; screenName = name; args = a === undefined ? args : a; root.hidden = false; root.innerHTML = ''; root.className = 'at-' + name + looks();
    root.append(SCREENS[name](args)); var on = root.querySelector('.tabs .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; RB.emit('menu', { screen: name }); if (!same && name !== 'home' && name !== 'result' && name !== 'escape') sfx('open');
  }
  function paint() { // draw again in place, keeping the scroll
    if (!SCREENS[screenName] || root.querySelector('.rbm-reveal')) return; var b = root.querySelector('.body'), y = b ? b.scrollTop : 0;
    var keep = root.querySelector('.rbm-pop'); root.innerHTML = ''; root.append(SCREENS[screenName](args)); if (keep) root.append(keep); b = root.querySelector('.body'); if (b) b.scrollTop = y;
  }
  function pop(title, text, buttons) {
    mount(); root.querySelectorAll('.rbm-pop').forEach(function (e) { if (!e.closeMe) e.remove(); }); var was = root.hidden; root.hidden = false;   // one at a time
    var p = h('div', { cls: 'rbm-pop', role: 'dialog', 'aria-label': typeof title === 'string' ? title : 'Notice' }, h('div', { cls: 'paper' }, h('div', { cls: 'big' }, title), text && h('p', null, text), h('div', { cls: 'row' }, buttons.map(function (b, i) { return btn(b[0], function () { p.remove(); if (was && !screenName) root.hidden = true; if (b[1]) b[1](); }, i ? '' : 'main'); }))));
    root.append(p); return p;
  }
  function purse() { return h('div', { cls: 'purse' }, h('span', { cls: 'amt', 'data-cur': 1 }, cur(), h('b', null, num(wallet.get())))); }
  function paintWallet() { document.querySelectorAll('#rbm [data-cur]').forEach(function (e) { var b = e.querySelector('b'), n = num(wallet.get()); if (b.textContent !== n) { b.textContent = n; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } }); }
  function page(title, money, body, tabs) {
    return h('section', { cls: 'page' }, h('header', null, btn('Back', back, 'back', { 'aria-label': 'Back' }), h('div', { cls: 'big' }, title), money && purse()),
      tabs && h('nav', { cls: 'tabs' }, tabs.map(function (t) { return btn([t[1], t[3] && h('i', { cls: 'dot' })], function () { tab[screenName] = t[0]; go(screenName); }, t[2] ? 'on' : '', { sound: 'tab', 'aria-pressed': t[2] ? 'true' : 'false' }); })),
      h('div', { cls: 'body' }, body));
  }
  function back() { sfx('back'); if (stack.length) return stack.pop()(); go(from()); }
  var from = function () { return last && showing ? 'result' : 'home'; }, showing = false;
  function bar(g) { var v = val(g), hrs = g.k === 'hours'; return h('div', { cls: 'bar' }, h('i', { style: 'transform:scaleX(' + v / g.n + ')' }), h('span', null, (hrs ? v.toFixed(1) : num(v)) + ' / ' + num(g.n))); }
  function burst(e, n) { // coins fly from the button to the purse
    sfx('claim'); buzz('success'); var to = root.querySelector('[data-cur]'); if (calm() || !to || !e) return;
    var a = e.getBoundingClientRect(), b = to.getBoundingClientRect();
    for (var i = 0; i < Math.min(8, 3 + n / 500); i++) (function (i) {
      var c = cur('fly'); c.style.left = a.left + a.width / 2 + 'px'; c.style.top = a.top + a.height / 2 + 'px'; document.body.append(c);
      c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (Math.random() * 90 - 45) + 'px,' + (-20 - Math.random() * 50) + 'px)', offset: .35 }, { transform: 'translate(' + (b.left - a.left - a.width / 2) + 'px,' + (b.top - a.top - a.height / 2) + 'px) scale(.7)' }], { duration: 620 + i * 60, easing: 'ease-in' }).onfinish = function () { c.remove(); };
    })(i);
  }
  function claimBtn(n, fn, label) { return btn([label || '', amount(n)], function () { burst(this, n); fn(); paint(); }, 'gold'); }

  var goalDots = function () {
    return { labors: labor().goals.every(met), today: canDaily() || cardDue() > 0 || board('day').goals.concat(board('week').goals).some(function (g) { return !g.got && met(g); }), deeds: C.deeds.some(function (d) { var g = deed(d); return !g.top && met(g); }), book: !!st.fresh };
  };
  function nextGoal() {
    var l = labor(), open = l.goals.filter(function (g) { return !met(g); }).sort(function (a, b) { return val(b) / b.n - val(a) / a.n; })[0];
    return { l: l, g: open };
  }
  // A run waiting at a shop, given up for a new one: what it picked up is banked, once
  function payOut() {
    var d = save.get('run'), r = d && d.run; save.remove('run'); if (!r || !RB.progress || !RB.progress.resume) return;
    RB.progress.resume(); var i = C.stages.findIndex(function (s) { return s.id === d.stage; });
    RB.emit('run_end', { won: false, drachmas: r.got || 0, biome: C.stages[Math.max(0, i - 1)].id, time: Math.round(r.time || 0), minibosses: r.minis || [], bosses: r.bosses || [], dealt: [] });
  }
  function roadGoal(g) { return h('div', { cls: 'goalrow' + (g.done ? ' ok' : '') }, h('span', null, g.text), g.done ? ico('check') : h('div', { cls: 'bar' }, h('i', { style: 'transform:scaleX(' + Math.min(1, g.v / g.n) + ')' }), h('span', null, num(g.v) + ' / ' + num(g.n)))); }
  function goalCard() {
    var x = nextGoal();
    return h('button', { cls: 'goal', type: 'button', onclick: function () { sfx('tap'); tab.goals = 'labors'; go('goals'); } },
      h('b', null, x.g ? x.g.text : 'Goal done'), x.g ? bar(x.g) : amount(x.l.pay));
  }
  function opened(k) { return st.t.runs >= (C.opens[k] || 0) || k === 'boulders' && owned().length > 1; }
  function selling() { return (st.t.runs || 0) >= C.adsFrom - 1; }   // no ads and no store before this run
  function progressScreen(open) { return function () { mount(); root.hidden = true; RB.progress[open](function () { root.hidden = false; go('home'); }); }; }

  var TITLE = [['title-back', 0, 0, 2400, 1080], ['title-charon', 1261, 0, 591, 990], ['title-mist', 705, 642, 1695, 438], ['title-ground', 0, 560, 2400, 520], ['title-chips', 574, 422, 426, 359], ['*ball', 933, 479, 394, 394], ['title-coins', 605, 347, 724, 511]];
  function titleArt() {
    var W = innerWidth, H = innerHeight, tall = H > W, first = !st.t.runs, k = tall ? Math.max(H * (first ? .97 : .84) / 1080, W / 1500) : Math.max(W / 2400, H / 1080), cx = tall ? 1250 : 1200, s = h('div', { cls: 'stage', 'aria-hidden': 'true' });
    s.style.transform = 'translate(' + (W / 2 - cx * k) + 'px,' + (tall ? 0 : H - 1080 * k) + 'px) scale(' + k + ')';
    TITLE.forEach(function (l) {
      var me = RB.skins.current(); if (tall && l[0] === 'title-charon') l = [l[0], 1190].concat(l.slice(2));
      if (l[0] === '*ball') { if (me === 'sisyphus') s.append(h('img', { src: art('title-boulder'), alt: '', style: 'left:924px;top:493px;width:410px', cls: 'rock' })); else { var b = ball(me, 394, true); b.style.left = l[1] + 'px'; b.style.top = l[2] + 'px'; s.append(b); } return; }
      s.append(h('img', { src: art(l[0]), alt: '', cls: l[0], style: 'left:' + l[1] + 'px;top:' + l[2] + 'px;width:' + l[3] + 'px' }));
    });
    return s;
  }
  var resizeT; addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(function () { if (screenName === 'home') paint(); }, 120); });

  var SCREENS = {
    home: function () {
      showing = false;
      var G = window.RBGame, saved = G && G.saved && G.saved(), isNew = !st.t.runs && !saved, d = goalDots();
      var nav = [
        RB.progress && RB.progress.openTree && ['upgrades', 'Upgrades', progressScreen('openTree'), false],
        ['missions', 'Goals', function () { var d = goalDots(); tab.goals = d.labors ? 'labors' : d.today ? 'today' : tab.goals || 'labors'; go('goals'); }, d.labors || d.today, 'goals'],
        ['store', 'Store', function () { go('store'); }, cardDue() > 0],
        ['jar', 'Jar', function () { go('jar'); }, freePulls() && !full()],
        ['boulders', 'Boulders', function () { go('boulders'); }, false]
      ].filter(function (n) { return n && opened(n[4] || n[0]); });
      var met = save.get('navMet', 0), was = nav.length > met && met; if (nav.length !== met && !isNew) save.set('navMet', nav.length);
      var P = RB.progress; if (P && P.leaveDaily && !saved) P.leaveDaily();
      var depth = P && P.choices && P.choices() ? P.depth() : null, day = P && P.omenOpen && P.omenOpen() ? P.omen() : null;
      function daily() {
        var best = P.score();
        pop('Daily run', [h('b', null, day.name), h('br'), day.text, h('br'), 'The same hills for everyone today'], [['Play', function () { begin({ from: 'shallows' }, true); }], ['Close']]);
        root.querySelector('.rbm-pop .row').before(h('div', { cls: 'scores' }, h('span', null, h('small', null, 'Best today'), h('b', null, best.today ? num(best.today) : '-')), h('span', null, h('small', null, 'Best ever'), h('b', null, best.ever ? num(best.ever) : '-')), P.omenReady() && h('span', null, h('small', null, 'Reach a boss'), amount(P.omenPay))));
      }
      function begin(o, daily) { if (saved && !RB.save.get('run')) saved = null; if (!saved) return start(o, daily); pop('Start a new run?', 'This ends your run at ' + low(saved.name) + '. You keep its drachmas.', [['New run', function () { payOut(); start(o, daily); }], ['Back']]); }
      function start(o, daily) { var P = RB.progress; if (P && P.leaveDaily) { P.leaveDaily(); if (daily) P.setDepth('omen'); } sfx('tap'); closeAll(); if (G) G.start(o || {}); else RB.emit('run_start', o || {}); }
      return h('section', { cls: 'home' + (isNew ? ' first' : '') }, titleArt(), h('img', { cls: 'logo', src: art('logo'), alt: 'Runaway Boulder' }),
        h('div', { cls: 'top' }, !isNew && purse(), btn([ico('settings'), h('span', null, 'Menu'), dot(!isNew && (goalDots().deeds || goalDots().book))], function () { tab.menu = 'settings'; go('menu'); }, 'gear', { 'aria-label': 'Menu' })),
        h('div', { cls: 'play' }, saved && btn(['Continue', h('small', null, saved.name)], function () { closeAll(); G.continueRun(); }, 'main huge'), btn(saved ? 'New run' : 'Play', function () { begin(); }, saved ? '' : 'main huge'), G && G.endless && btn(['Infinite', G.endlessInfo().best > 0 && h('small', null, num(G.endlessInfo().best) + ' m')], function () { sfx('tap'); closeAll(); G.endless(); }, 'huge inf'),
          day && btn([ico('daily'), 'Daily run', dot(P.omenReady())], daily, 'small'), depth && btn([ico('depths'), +depth.id ? depth.name : 'Difficulty'], progressScreen('openDepths'), 'small')),
        !isNew && opened('goals') && goalCard(),
        !isNew && h('nav', { cls: 'nav' }, nav.map(function (n, i) { return btn([ico(n[0]), h('span', null, n[1]), dot(n[3])], n[2], 'tile-btn' + (was && i >= was ? ' fresh' : '')); })));
    },

    endless: function (r) {
      showing = true; var paid = r.paid, pay = paid ? paid.drachmas || 0 : r.drachmas, twice = Math.min(pay, C.doubleMax), dbl = st.t.runs >= C.adsFrom && twice > 0 && !r.doubled && adsLeft('double') > 0;
      var total = pay + (r.doubled ? twice : 0), sum = h('b', null, '+' + num(total)); if (!calm() && r.counted !== total) countUp(sum, r.counted || 0, total); r.counted = total;
      var short = r.best > 0 && !r.record ? Math.max(1, r.best - r.dist) : 0, top = Math.max(r.best, r.dist);
      return h('section', { cls: 'result road' }, h('div', { cls: 'paper' }, h('div', { cls: 'tell' }, h('div', { cls: 'big' }, num(r.dist) + ' m'),
        h('div', { cls: 'way' }, h('u', { style: 'width:' + Math.min(100, r.dist / Math.max(1, top) * 100) + '%' })),
        h('p', { cls: 'close' }, r.record ? 'Your best yet, by ' + num(r.dist - r.best) + ' m' : short ? num(short) + ' m short of your best' : 'Your first mark on the road'),
        h('div', { cls: 'total' }, cur(), sum), paid && paid.unlocked && paid.unlocked.length ? h('div', { cls: 'line' }, ico('star'), h('b', null, 'New: ' + paid.unlocked.map(unlockName).filter(Boolean).slice(0, 2).join(', '))) : null),
        h('div', { cls: 'next' }, h('div', { cls: 'card now' }, r.ranks.length ? h('div', { cls: 'gift' }, 'Rank up: ' + r.ranks[r.ranks.length - 1]) : null, h('div', { cls: 'big' }, 'Next rank: ' + r.goals.name, amount(r.goals.pay)), r.goals.list.map(roadGoal)),
        h('div', { cls: 'row' }, btn('Again', function () { closeAll(); showing = false; r.again(); }, 'main huge'),
          dbl && btn(adLabel(['+', num(twice)]), function () { ad('double').then(function (ok) { if (ok && !r.doubled) { r.doubled = true; adUsed('double'); wallet.add(twice, 'double'); sfx('coins'); } paint(); }); }, 'gold', { disabled: !adReady() }),
          btn('Menu', function () { showing = false; r.home(); })))));
    },

    goals: function () {
      var t = tab.goals === 'today' ? 'today' : 'labors', d = goalDots(), body;
      if (t === 'labors') {
        var l = labor(), all = l.goals.every(met), s = save.get('labors', { done: {}, round: 0 });
        body = [h('div', { cls: 'card now' }, h('div', { cls: 'big' }, l.name), l.goals.map(function (g) { return h('div', { cls: 'goalrow' + (met(g) ? ' ok' : '') }, h('span', null, g.text), bar(g)); }), h('div', { cls: 'end' }, all ? claimBtn(l.pay, claimLabor) : amount(l.pay))),
          h('div', { cls: 'ladder', 'aria-hidden': 'true' }, C.labors.filter(function (x) { return live(x.need); }).map(function (x) { return h('i', { cls: s.done[x.id] ? 'dn' : x.id === l.id ? 'on' : '' }); }))];
      } else if (t === 'today') {
        var got = save.get('daily', { n: 0, day: 0 }), can = canDaily(), at = (got.n - (can ? 0 : 1) + 7000) % 7, due = cardDue(), card = save.get('card', { left: 0 });
        body = [h('div', { cls: 'week' }, C.daily.map(function (n, i) { return h('div', { cls: 'day' + (i < at || i === at && !can ? ' dn' : i === at ? ' on' : '') + (i === 6 ? ' last' : '') }, h('small', null, i + 1), i === at && can ? claimBtn(n, claimDaily) : amount(n)); })),
          (card.left > 0) && h('div', { cls: 'line' }, h('b', { cls: 'grow' }, product('card').title + ', ' + card.left + ' days'), due ? claimBtn(due * product('card').perDay, claimCard) : ico('check')),
          h('h3', null, 'Today'), board('day').goals.map(missionRow), h('h3', null, 'This week'), board('week').goals.map(missionRow)];
      }
      return page('Goals', true, body, [['labors', 'Main', t === 'labors', d.labors], ['today', 'Daily', t === 'today', d.today]]);
    },

    boulders: function () {
      var own = owned(), me = RB.skins.current(), news = save.get('newSkins', []); if (news.length) save.set('newSkins', []);
      var list = C.skins.filter(ready).sort(function (a, b) { return !!a.depth - !!b.depth || ORDER.indexOf(a.tier) - ORDER.indexOf(b.tier); });
      return page('Boulders ' + own.length + '/' + list.length, true, [
        h('div', { cls: 'grid' }, list.map(function (s) {
          var on = own.includes(s.id), T = C.tiers[s.tier];
          return h('button', { cls: 'tile ' + (s.tier || 'plain') + (me === s.id ? ' me' : '') + (on ? '' : ' no'), type: 'button', onclick: function () { sfx('tap'); look(s); } }, ball(s.id, 72, me === s.id, !on), h('b', null, s.name), h('small', null, me === s.id ? 'In use' : on ? (news.includes(s.id) ? 'New' : T ? T.name : 'Owned') : s.depth ? 'Difficulty ' + s.depth : amount(T.price)));
        })), h('div', { cls: 'end' }, btn([ico('jar'), "Pandora's jar"], function () { go('jar'); }, 'main'))]);
    },

    jar: function () {
      var p = pity(), all = full(), n = wallet.get(), w = C.pull, free = freePulls(), sure = { epic: w.epicWithin - p.e, legendary: w.legendaryWithin - p.l };
      return page("Pandora's jar", true, h('div', { cls: 'jarpage' }, h('div', { cls: 'jar' }), h('div', { cls: 'jartext' },
        all ? h('div', { cls: 'big' }, 'Empty. You have them all.') : h('div', { cls: 'row' }, btn(free ? ['Open 1, free (' + free + ')'] : ['Open 1 ', amount(w.one)], function () { pull(1); }, free || n >= w.one ? 'main' : ''), btn(['Open 10 ', amount(w.ten)], function () { pull(10); }, n >= w.ten ? 'main' : '')),
        h('table', { cls: 'odds' }, h('thead', null, h('tr', null, ['', 'Odds', 'Each boulder', 'Guaranteed'].map(function (x) { return h('th', null, x); }))), h('tbody', null, ORDER.slice().reverse().filter(function (t) { return pool(t).length; }).map(function (t) { var T = C.tiers[t]; return h('tr', null, h('td', null, h('span', { cls: 'tier ' + t }, T.name)), h('td', null, T.odds + '%'), h('td', null, (T.odds / pool(t).length).toFixed(2) + '%'), h('td', null, sure[t] ? sure[t] === 1 ? 'next try' : 'within ' + sure[t] : t === 'rare' && !p.n ? 'first try' : '')); }))),
        btn('How the odds work', function () { pop('Odds', ['The odds are the same every time. An Epic or better is guaranteed at least once every ', String(w.epicWithin), ' tries, and a Legendary once every ', String(w.legendaryWithin), '. That makes the real averages about 13% Epic and 2% Legendary. Your first try is Rare or better. If you already own the boulder, you get drachmas instead: ', ORDER.map(function (t) { return C.tiers[t].name + ' ' + num(C.tiers[t].back); }).join(', '), '. Boulders only change your look.'], [['Close']]); }, 'link'))));
    },

    store: function () {
      var price = function (p) { return prices ? prices[p.id] : null; }, buyBtn = function (p) { return p.type === 'permanent' && bought(p.id) ? ico('check') : btn(buying ? '...' : price(p) || 'Offline', function () { buy(p.id); }, 'main buy', { disabled: buying || !price(p) }); };
      var c = adsLeft('chest'), P = C.products.filter(function (p) { return !p.skin || ready(skin(p.skin)); }), packs = P.filter(function (p) { return p.pack; }), special = P.filter(function (p) { return !p.pack && !(p.id === 'starter' && bought(p.id)); });
      return page('Store', true, [
        h('div', { cls: 'packs' }, h('div', { cls: 'offer free' }, h('i', { cls: 'cur pile' }), h('b', null, c + ' left today'), btn(adLabel(amount(C.chest)), function () {
          var b = this; ad('chest').then(function (ok) { if (ok && adsLeft('chest') > 0) { adUsed('chest'); wallet.add(C.chest, 'ad'); burst(b, C.chest); } paint(); });
        }, 'gold', { disabled: !c || !adReady() })),
        special.map(function (p) { return h('div', { cls: 'offer' + (p.best ? ' best' : '') }, p.best && h('span', { cls: 'tag' }, 'Best value'), p.skin ? ball(p.skin, 48, true) : p.days ? ico('daily') : ico('ad'), h('b', null, p.title), h('small', null, p.short), buyBtn(p)); }),
        packs.map(function (p, i) { return h('div', { cls: 'offer pack' }, h('i', { cls: 'heap', style: 'background-image:url(' + art(p.id.replace('drachmas', 'pack')) + ')' }), h('b', { cls: 'much' }, num(p.drachmas)), buyBtn(p)); })),
        h('div', { cls: 'row' }, btn('See the odds', function () { go('jar'); }), btn('Restore purchases', restore))]);
    },

    // Beating the last boss: the stone rolls out into the light, then the results
    escape: function (r) {
      showing = true; var t = Math.round(r.time || 0), W = innerWidth, H = innerHeight, k = Math.max(W / 2400, H / 1080), me = RB.skins.current();
      var stage = h('div', { cls: 'stage', 'aria-hidden': 'true', style: 'transform:translate(' + Math.max(W / 2 - 1200 * k, 24 - 830 * k) + 'px,' + (H - 1080 * k) + 'px) scale(' + k + ')' });
      TITLE.forEach(function (l) { if (l[0] === '*ball' || l[0] === 'title-charon' || l[0] === 'title-chips') return; stage.append(h('img', { src: art(l[0]), alt: '', cls: l[0], style: 'left:' + l[1] + 'px;top:' + l[2] + 'px;width:' + l[3] + 'px' })); });
      var b = ball(me, 180, true); b.style.left = '830px'; b.style.top = '628px'; var top = stage.cloneNode(); top.append(h('div', { cls: 'flee' }, b));
      return h('section', { cls: 'escape' }, stage, h('div', { cls: 'light' }), top, h('div', { cls: 'words' }, h('div', { cls: 'big' }, 'You escaped!'),
        h('div', { cls: 'facts' }, [[Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2), 'time'], [num(r.drachmas || 0), 'drachmas'], [num((r.bosses || []).length + (r.minibosses || []).length), 'bosses beaten']].map(function (f) { return h('span', null, h('b', null, f[0]), h('small', null, f[1])); }))),
        h('div', { cls: 'row' }, btn('Next', function () { go('result', r); }, 'main huge')));
    },

    menu: function () {
      var t = tab.menu || 'settings', G = window.RBGame || {}, body, L = C.links, N = RB.native, T = st.t;
      if (t === 'settings') body = [h('div', { cls: 'sets' }, settingRows()), h('div', { cls: 'row left' }, btn('Restore purchases', restore), N && N.ads.needsPrivacy() && btn('Ad privacy', function () { N.ads.privacy(); }), btn('Erase progress', askReset))];
      else if (t === 'how') {
        var ls = G.lessons ? G.lessons() : [], play = function (id) { var end = function () { tab.menu = 'how'; go('menu'); }; closeAll(); if (id) G.tutorial(id, end); else G.tutorial(end); };
        body = [G.tutorial && h('div', { cls: 'card practice' }, h('div', { cls: 'grow' }, h('div', { cls: 'big' }, 'Practice')), btn('Start', function () { play(); }, 'main huge')),
          G.tutorial && ls.length ? h('div', { cls: 'lessons' }, ls.map(function (l, i) { return btn([h('span', null, l.name), l.done && ico('check')], function () { play(l.id); }); })) : null, guide()];
      } else if (t === 'scenes') {
        var cs = scenes();
        body = [h('div', { cls: 'scenes' }, cs.map(function (c) {
          return c.seen ? btn([ico('play'), h('span', null, c.name)], function () { closeAll(); (G.scene || G.playCutscene).call(G, c.id, function () { tab.menu = 'scenes'; go('menu'); }); }) : h('div', { cls: 'btn no' }, ico('lock'));
        }))];
      } else if (t === 'records') {
        var q = tab.stats || 'numbers', gd = goalDots(), sub = h('nav', { cls: 'subs' }, [['numbers', 'Numbers'], ['deeds', 'Lifetime', gd.deeds], ['book', 'Collection', gd.book]].map(function (x) { return btn([x[1], dot(x[2])], function () { tab.stats = x[0]; go('menu'); }, x[0] === q ? 'on' : '', { sound: 'tab', 'aria-pressed': String(x[0] === q) }); }));
        var far = C.stages[(T.stage || 0) - 1], fast = save.get('fastest', 0), hrs = T.hours || 0;
        body = h('div', { cls: 'facts' }, [[far ? far.name : '-', 'farthest place'], [fast ? clockText(fast) : '-', 'fastest escape'], [num(st.b.drachmas || 0), 'most drachmas in a run'], [T.depth || 0, 'highest difficulty'], [num(T.runs || 0), T.runs == 1 ? 'run' : 'runs'], [num(T.win || 0), T.win == 1 ? 'escape' : 'escapes'], [num(T.boss || 0), T.boss == 1 ? 'boss beaten' : 'bosses beaten'], [num(T.perfect || 0), 'perfect dives'], [hrs < 1 ? Math.round(hrs * 60) + ' min' : hrs.toFixed(1) + ' h', 'played']].map(function (x) { return h('div', null, h('b', null, x[0]), h('small', null, x[1])); }));
        body = [sub, q === 'deeds' ? lifetime() : q === 'book' ? collection() : body];
      } else {
        var tx = function (u, label) { return u ? btn(label, function () { openLink(u); }) : btn(label, null, '', { disabled: true }); };
        body = h('div', { cls: 'about' }, h('div', null, h('img', { src: art('logo'), alt: 'Runaway Boulder' }), h('p', null, 'Shimstock Studios'), h('small', null, 'Version ' + version())), h('div', null,
          h('div', { cls: 'row' }, btn('Credits', function () { under('credits'); }, 'main'), btn('Licences', function () { under('licences'); })),
          h('div', { cls: 'row' }, tx(L.support, 'Support'), tx(L.privacy, 'Privacy'), (L.terms || !(N && N.isApp)) && tx(L.terms, 'Terms'))));
      }
      return page('Menu', t === 'records', body, [['settings', 'Settings', t === 'settings'], ['how', 'Help', t === 'how'], scenes().length && ['scenes', 'Story', t === 'scenes'], ['records', 'Stats', t === 'records', goalDots().deeds || goalDots().book], ['about', 'About', t === 'about']].filter(Boolean));
    },
    guide: function () { return page('How to play', false, guide()); },   // from the pause screen: words only, so the run stays where it is
    credits: function () {
      var c = function (small, big, by) { return h('div', { cls: 'who' }, h('small', null, small), h('div', { cls: 'big' }, big), by && h('p', null, by)); };
      var roll = h('div', { cls: 'roll', tabindex: 0 }, h('div', { cls: 'gap' }), h('img', { src: art('logo'), alt: 'Runaway Boulder' }), h('div', { cls: 'who' }, h('small', null, 'A game by'), h('img', { cls: 'studio', src: art('logo_shimstock'), alt: 'Shimstock Studios' })), c('Typeface', 'IM Fell English', 'by Igino Marini'), c('Logo lettering', 'Cinzel', 'by Natanael Gama'), c('Phone app built with', 'Capacitor', 'and the Capacitor community'), h('div', { cls: 'who' }, ball(RB.skins.current(), 96, true), h('div', { cls: 'big' }, 'Thank you for playing')), h('small', null, '\u00a9 2026 Shimstock Studios'), h('div', { cls: 'gap' }));
      // rolls by itself until touched, then it is an ordinary page to scroll
      var on = !calm(), y = 0, t0 = 0, stop = function () { on = false; }; ['pointerdown', 'wheel', 'keydown'].forEach(function (k) { roll.addEventListener(k, stop, { passive: true }); });
      requestAnimationFrame(function f(t) { if (!on || !roll.isConnected) return; if (t0) { y += Math.min(50, t - t0) * .045; roll.scrollTop = y; } t0 = t; if (y < roll.scrollHeight - roll.clientHeight + 2) requestAnimationFrame(f); });
      if (window.RBSound && RBSound.scene) RBSound.scene('credits');
      return h('section', { cls: 'credits' + (calm() ? ' still' : '') }, roll, btn('Back', function () { if (window.RBSound && RBSound.scene) RBSound.scene('menu'); back(); }, 'back'));
    },
    licences: function () {
      var box = h('div', null, licences ? null : 'One moment'), draw = function () { box.innerHTML = ''; put(box, licences.map(function (l) { return h('details', { cls: 'line lic' }, h('summary', null, l.name, h('small', null, l.by)), h('pre', null, l.text)); })); };
      if (licences) draw(); else fetch(ART + 'licences.json').then(function (r) { return r.json(); }).then(function (l) { licences = l; draw(); }).catch(function () { box.textContent = 'The licences could not be opened.'; });
      return page('Licences', false, box);
    },

    result: function (r) {
      showing = true; var paid = r.paid, st0 = C.stages.filter(function (s) { return live(s.id); }), at = st0.findIndex(function (s) { return s.id === r.biome; }), far = Math.max(at, (r.farBefore || 0) - 1), x = nextGoal(), key = x.g && x.g.text, was = r.before && key in r.before ? r.before[key] : null;
      var place = at >= 0 ? st0[at].name : '', pay = paid ? paid.drachmas || paid.obols || 0 : 0, twice = Math.min(pay, C.doubleMax), dbl = st.t.runs >= C.adsFrom && twice > 0 && !r.doubled && adsLeft('double') > 0;
      var fresh = (paid && paid.unlocked || []).map(unlockName).filter(Boolean);
      var g = goalCard(), i = g.querySelector('.bar i');
      if (i && was != null && !r.shown && !calm()) { var end = i.style.transform; i.style.transform = 'scaleX(' + was + ')'; setTimeout(function () { i.style.transform = end; }, 700); }
      // how close the next place was: r.near is 0 to 1 through this place, or how much of the boss is gone
      var near = r.near != null ? r.near : r.left != null ? 1 - r.left / 100 : 0, up = st0[at + 1], next = r.won || !up || !(near > 0) ? null : st0[at].boss ? st0[at].name + ': ' + Math.max(1, Math.round(100 - near * 100)) + '% left' : Math.min(99, Math.round(near * 100)) + '% of the way to ' + low(up.name);
      var total = pay + (r.doubled ? twice : 0) + (r.gifts || 0), sum = h('b', null, '+' + num(total)); if (!calm() && r.counted !== total) countUp(sum, r.counted || 0, total); r.counted = total;
      r.shown = true;
      return h('section', { cls: 'result' }, h('div', { cls: 'paper' }, h('div', { cls: 'tell' }, h('div', { cls: 'big' }, r.won ? 'You escaped!' : 'Run over'),
        h('p', { cls: 'why' }, r.won ? clockText(r.time || 0) : why(r, place)),
        h('div', { cls: 'path' }, st0.map(function (s, i) { return h('i', { cls: (s.boss ? 'boss ' : '') + (i <= at ? 'dn' : i <= far ? 'been' : ''), title: s.name }, i === at + 1 && near > 0 && !r.won && h('u', { style: 'width:' + near * 100 + '%' })); })),
        next && h('p', { cls: 'close' }, next),
        paid && paid.daily && h('div', { cls: 'line' }, ico('daily'), h('b', { cls: 'grow' }, 'Daily run ' + num(paid.daily.score)), h('small', null, paid.daily.record ? 'New record' : paid.daily.score > paid.daily.before ? 'Best today' : 'Best today ' + num(paid.daily.before))),
        paid && paid.opened ? h('div', { cls: 'line' }, ico('depths'), h('b', { cls: 'grow' }, RB.progress.depthName ? RB.progress.depthName(paid.opened) : 'Difficulty ' + paid.opened), btn('Play it', function () { RB.progress.setDepth(paid.opened); closeAll(); showing = false; r.again ? r.again() : window.RBGame && RBGame.start({}); }, 'main')) : null,
        h('div', { cls: 'total' }, cur(), sum),
        r.skin && h('div', { cls: 'line' }, ball(r.skin.id, 56, true), h('div', { cls: 'grow' }, h('b', null, r.skin.name)), btn('Use it', function () { wear(r.skin.id); r.skin = null; paint(); })),
        fresh.length ? h('div', { cls: 'line' }, ico('star'), h('b', null, 'New: ' + (fresh.length > 2 ? fresh.length + ' powers' : fresh.join(', ')))) : null,
        null),
        h('div', { cls: 'next' }, opened('goals') && g,
        h('div', { cls: 'row' }, btn('Play again', function () { closeAll(); showing = false; r.again ? r.again() : window.RBGame && RBGame.start({}); }, 'main huge'),
          dbl && btn(adLabel(['+', num(twice)]), function () { ad('double').then(function (ok) { if (ok && !r.doubled) { r.doubled = true; adUsed('double'); wallet.add(twice, 'double'); sfx('coins'); } paint(); }); }, 'gold', { disabled: !adReady() }),
          !opened('jar') || save.get('jarHint') || full() || !freePulls() && wallet.get() < C.pull.one ? null : btn(freePulls() ? 'Free boulder' : "Pandora's jar", function () { save.set('jarHint', true); go('jar'); }, 'gold'),
          btn('Menu', function () { showing = false; if (r.home) r.home(); else RBMeta.home(); })))));
    }
  };
  function lifetime() {
    return C.deeds.map(deed).sort(function (a, b) { return (!b.top && met(b)) - (!a.top && met(a)) || a.top - b.top; }).map(function (g) {
          return h('div', { cls: 'line deed' }, h('span', { cls: 'pips' }, g.d.tiers.map(function (_, i) { return h('i', { cls: i < g.tier ? 'dn' : '' }); })), h('div', { cls: 'grow' }, h('b', null, g.text), !g.top && bar(g)), g.top ? ico('check') : (met(g) ? claimBtn(g.pay, function () { claimDeed(g.d); }) : h('span', { cls: 'pay' }, amount(g.pay))));
        });
  }
  function collection() {
        st.fresh = 0; dirty = true;
        var P = typeof PLATES !== 'undefined' ? PLATES : {};
        var sec = function (title, kind, list, info) {
          var n = list.filter(function (x) { return st.seen[kind + ':' + (x.id || x)]; }).length;
          return [h('h3', null, title + ' ' + n + '/' + list.length), h('div', { cls: 'book' }, list.map(function (x) {
            var id = x.id || x, i = info(x), on = st.seen[kind + ':' + id];
            var pic = !on ? null : C.book.art.includes(id) ? art('book_' + id) : P[id] ? files[P[id]] || PLATE + P[id] + '.webp' : null, won = on && kind === 'power' && RB.progress && RB.progress.laurel && RB.progress.laurel(id);
            if (!on) { pic = C.book.art.includes(id) ? art('book_' + id) : P[id] ? files[P[id]] || PLATE + P[id] + '.webp' : null; return h('div', { cls: 'entry no' + (kind === 'meet' ? ' shape' : ''), 'aria-label': 'Not found yet' }, pic ? h('img', { src: pic, alt: '', loading: 'lazy' }) : ico('lock')); }
            return h('button', { cls: 'entry', type: 'button', onclick: function () { sfx('tap'); var p = pop(i.name, i.myth || i.text, [['Close']]); if (pic) p.querySelector('.paper').prepend(h('img', { cls: 'plate', src: pic, alt: '' })); } }, pic && h('img', { src: pic, alt: '', loading: 'lazy' }), h('b', null, i.name), won && ico('trophy'));
          }))];
        };
    return [sec('Creatures', 'meet', C.book.meet.filter(function (m) { return live(m.need); }), function (x) { return x; }), ['power', 'fuse', 'relic'].map(function (k) { var T = info(k) || {}, l = bookIds(k); return l.length ? sec({ power: 'Powers', fuse: 'Fusions', relic: 'Relics' }[k], k, l, function (id) { return T[id] || { name: id, text: '' }; }) : null; })];
  }
  // What stopped the stone. The game may say it itself in r.why; otherwise it is whatever hurt it last
  function why(r, place) {
    if (r.why) return r.why; if (r.quit) return place;
    var s = C.stages.find(function (x) { return x.id === r.biome; }) || {}, w = s.boss ? s : C.book.meet.find(function (m) { return lastHurt && m.id === lastHurt.id && Date.now() - lastHurt.at < 15000; });
    return w ? w.name + ' stopped you' : 'You ran out of momentum in ' + low(place);
  }
  function low(n) { return n.replace(/^The /, 'the '); }
  function dot(on) { return on ? h('i', { cls: 'dot' }) : null; }
  function countUp(e, a, b) {
    var t0 = 0, ms = Math.min(1500, 500 + (b - a) / 4), tick = 0; e.textContent = '+' + num(a);
    requestAnimationFrame(function f(t) {
      if (!e.isConnected && t0) return; t0 = t0 || t; var k = Math.min(1, (t - t0) / ms), v = a + (b - a) * (1 - Math.pow(1 - k, 3));
      e.textContent = '+' + num(v); if (k < 1 && t - tick > 90) { tick = t; sfx('coin'); } if (k < 1) return requestAnimationFrame(f);
      sfx('coins'); buzz('medium'); e.parentNode.classList.add('landed');
    });
  }
  function look(s) {
    var on = owned().includes(s.id), T = C.tiers[s.tier], acts = [];
    if (on) { if (RB.skins.current() !== s.id) acts.push(['Use it', function () { wear(s.id); paint(); }]); }
    else if (!s.depth) acts.push([amount(T.price), function () { if (wallet.spend(T.price, 'boulder')) { give(s.id); flush(); reveal([{ s: s, isNew: true, back: 0 }], paint); } else { sfx('deny'); short(T.price); } }]);
    acts.push(['Close']);
    var p = pop(s.name, !on && s.depth ? 'Win on difficulty ' + s.depth : null, acts); p.querySelector('.paper').prepend(ball(s.id, 130, true, false), T ? h('span', { cls: 'tier ' + s.tier }, T.name) : '');
  }
  function scenes() { var G = window.RBGame; if (!G) return []; var l = typeof G.scenes === 'function' ? G.scenes() : G.cutscenes || []; return typeof l === 'function' ? l.call(G) : l; }
  function unlockName(id) { var A = typeof ABILITIES !== 'undefined' && ABILITIES[id], R = typeof RELICS !== 'undefined' && RELICS[id]; return (A || R || { name: '' }).name; }
  function missionRow(g) { return h('div', { cls: 'line' }, h('div', { cls: 'grow' }, h('b', null, g.text), bar(g)), g.got ? ico('check') : met(g) ? claimBtn(g.pay, function () { claimMission(g); }) : h('span', { cls: 'pay' }, amount(g.pay))); }
  function canDaily() { return save.get('daily', { day: 0 }).day < today(); }
  function claimDaily() { if (!canDaily()) return; var d = save.get('daily', { n: 0, day: 0 }), n = C.daily[d.n % 7]; d.n++; d.day = today(); save.set('daily', d); best('days', d.n); wallet.add(n, 'daily'); }

  function slide(k, label) { return h('label', { cls: 'set' }, h('span', null, label), h('input', { type: 'range', min: 0, max: 100, value: Math.round(settings[k] * 100), oninput: function () { setSetting(k, this.value / 100); sfx('slide'); }, onchange: function () { if (k === 'sfx') sfx('tap'); } })); }
  function flip(k, label) {
    var tips = k === 'tips';
    return h('label', { cls: 'set' }, h('span', null, label), h('input', { type: 'checkbox', checked: tips ? save.get('tips', true) : settings[k], onchange: function () { if (tips) { save.set('tips', this.checked); applySettings(); } else setSetting(k, this.checked); if (k === 'haptics') buzz('medium'); sfx('toggle'); } }));
  }
  function choose(k, label, opts) {
    var row = h('div', { cls: 'pick', role: 'group', 'aria-label': label }), draw = function () { row.innerHTML = ''; opts.forEach(function (o) { var on = settings[k] === o[0]; row.append(btn(o[1], function () { setSetting(k, o[0]); draw(); }, on ? 'gold' : '', { sound: 'toggle', 'aria-pressed': String(on) })); }); };
    draw(); return h('div', { cls: 'set ch' }, h('span', null, label), row);
  }
  function can(k) { return !!(window.RBGame && (RBGame.supports || []).includes(k)); }   // the game says which of these it obeys, so no switch is dead
  function settingRows() {
    var g = function (name) { return h('div', { cls: 'grp' }, h('h3', null, name), [].slice.call(arguments, 1)); };
    return [g('Sound', slide('music', 'Music'), slide('sfx', 'Effects')),
      g('Play', flip('tips', 'Hints'), can('numbers') && flip('numbers', 'Damage numbers'), can('speed') && choose('speed', 'Speed', [[1, 'Full'], [.85, 'Slow'], [.7, 'Slower']]), flip('haptics', 'Vibration')),
      g('Display', flip('reduceMotion', 'Reduce shaking'), flip('bigText', 'Large text'), flip('plain', 'Simple font'), can('saver') && flip('saver', 'Battery saver'))];
  }
  function settingsPop(done) { // from the pause screen, on top of the game
    mount(); var was = root.hidden; root.hidden = false;
    function close() { p.remove(); if (was && !screenName) root.hidden = true; sfx('close'); if (done) done(); }
    var p = h('div', { cls: 'rbm-pop tall', role: 'dialog', 'aria-label': 'Settings' }, h('div', { cls: 'paper' }, h('div', { cls: 'big' }, 'Settings'), h('div', { cls: 'sets' }, settingRows()), h('div', { cls: 'row' }, btn('Done', close, 'main'))));
    p.closeMe = close; root.append(p);
  }
  function openLink(u) { if (/^[^\s:\/]+@[^\s\/]+$/.test(u)) u = 'mailto:' + u + '?subject=' + encodeURIComponent('Runaway Boulder ' + version()); if (/^mailto:/.test(u)) location.href = u; else if (RB.native) RB.native.openUrl(u); else window.open(u, '_blank', 'noopener'); }
  function version() { var N = RB.native; return N && N.isApp && N.version && N.version !== 'web' ? N.version : C.version; }
  function under(name) { stack.push(function () { go('menu'); }); go(name); }

  /* Erases progress, never anything paid for. Goals already collected stay collected, or erasing would hand out their drachmas again. */
  function resetAll() {
    var N = RB.native, had = wallet.get(); if (RB.progress && RB.progress.wipe) RB.progress.wipe(); had -= wallet.get(); if (had) wallet.add(had, 'kept');
    ['run', 'stats', 'progress_run', 'seenOpening', 'knowsDive', 'learned', 'furthest', 'beat', 'escapes', 'fastest', 'losses', 'seenScenes', 'jarHint'].forEach(function (k) { save.remove(k); });
    var l = save.get('labors'); if (l) { l.base = null; save.set('labors', l); }
    st = Object.assign({}, { t: { skins: owned().length }, b: {}, d: {}, w: {}, day: 0, week: 0, seen: {} }); dirty = true; flush();
    RB.emit('reset', {}); Promise.resolve(N && N.data && N.data.flush && N.data.flush()).catch(function () {}).then(function () { location.reload(); });
  }
  function askReset() {
    pop('Erase progress?', 'This deletes your upgrades, stats and current run. You keep your drachmas, boulders and purchases.', [['Keep it'], ['Erase', resetAll]]);
  }

  // ---------- how to play, in one picture ----------
  function hill() {
    var y = function (x) { return 112 - 42 * Math.cos(x / 320 * 2 * Math.PI); }, line = function (a, b) { var p = 'M'; for (var x = a; x <= b; x += 8) p += (x > a ? 'L' : '') + x + ' ' + y(x).toFixed(1); return p; };
    var stone = function (x, up) { return '<circle cx="' + x + '" cy="' + (y(x) - 13 - (up || 0)) + '" r="12" fill="#e6d6b2" stroke="#1a1010" stroke-width="2.5"/>'; }, w = h('div', { cls: 'hill' });
    w.innerHTML = '<svg viewBox="0 0 640 176" role="img" aria-label="Hold on the way down, let go on the way up, and hold again to land on the next slope"><path d="' + line(0, 640) + 'V176H0Z" fill="#3b2a22"/><path d="' + line(0, 640) + '" fill="none" stroke="#e6d6b2" stroke-width="3"/><path d="' + line(24, 152) + '" fill="none" stroke="#c8402c" stroke-width="7"/><path d="' + line(408, 480) + '" fill="none" stroke="#c8402c" stroke-width="7"/><path d="M232 90Q318 -26 404 74" fill="none" stroke="#dfa23a" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>' +
      stone(64) + stone(232) + stone(408) + '<circle cx="318" cy="25" r="12" fill="#e6d6b2" stroke="#1a1010" stroke-width="2.5"/><g font-size="23" fill="#fff3d6" font-family="IM Fell English SC,serif"><text x="66" y="52">Hold</text><text x="160" y="92" text-anchor="middle">Let go</text><text x="432" y="78">Hold to land</text></g></svg>';
    return w;
  }
  function guide() {
    var it = function (n, text) { return h('div', { cls: 'line how' }, h('i', { cls: 'ico', style: 'background-image:url(' + art('ic_' + n) + ')' }), h('b', null, text)); };
    return [hill(), h('div', { cls: 'hows' }, it('clock', 'Momentum is your health. At zero the run ends.'), it('star', 'Perfect dives in a row earn more'), it('store', 'Buy powers in the shop'), it('revive', 'Powers charge up and go off by themselves'), it('trophy', 'Bosses change attacks as they lose health'), it('upgrades', 'You keep the drachmas you collect'))];
  }
  function clockText(t) { return Math.floor(t / 60) + ':' + ('0' + Math.round(t % 60)).slice(-2); }
  var licences = null;

  function snapshot() { var o = {}; labor().goals.forEach(function (g) { o[g.text] = val(g) / g.n; }); o['*far'] = st.t.stage || 0; return o; }

  // ---------- for the game ----------
  window.RBMeta = {
    home: function () { last = null; showing = false; stack = []; go('home'); },
    settings: settingsPop,
    howTo: function (done) { stack.push(function () { closeAll(); if (done) done(); }); go('guide'); },
    /* info {left, time, biome}. yes() only after the ad or the payment really went through. */
    revive: function (info, yes, no) {
      var gift = !selling(), n = !gift && wallet.get() >= C.revive, a = gift || adReady(); lastLeft = info && info.left; if (!n && !a || info && info.time < C.reviveAfter) return no();
      mount(); root.hidden = false; var busy = false, p;
      function end(f) { p.remove(); if (!screenName) root.hidden = true; f(); }
      function go1() { sfx('revive'); buzz('success'); RB.emit('revive', {}); end(yes); }
      p = h('div', { cls: 'rbm-pop', role: 'dialog', 'aria-label': 'Keep going?' }, h('div', { cls: 'paper' }, h('div', { cls: 'big' }, 'Keep going?'), info && info.left > 0 && h('p', null, (C.stages.find(function (s) { return s.id === info.biome; }) || { name: 'Boss' }).name + ': ' + info.left + '% left'),
        h('div', { cls: 'row' }, a && btn(gift ? 'Continue' : adLabel('Continue'), function () { if (busy) return; if (gift) return go1(); busy = true; ad('revive').then(function (ok) { busy = false; if (ok) go1(); }); }, 'main huge'),
          n && !bought('no_ads') && btn([!a && 'Continue ', amount(C.revive)], function () { if (!busy && wallet.spend(C.revive, 'revive')) go1(); }, a ? 'gold' : 'main huge'), btn('End run', function () { if (!busy) end(no); }))));
      root.append(p);
    },
    /* r {won, drachmas, biome, time, damage}. Call it just after emitting run_end. */
    result: function (r, again, home) {
      var b = before || {}; if (lastLeft != null && r.left == null && r.near == null) r.left = lastLeft; r = Object.assign({}, r, last || {}, { damage: r.damage || last && last.dealt, again: again, home: home, before: b, farBefore: b['*far'] || 0 }); last = last || r;
      if (r.won) { save.set('escapes', save.get('escapes', 0) + 1); go('escape', r); sfx('reveal_legendary'); buzz('success'); } else { go('result', r); sfx('open'); }
    },
    endless: function (r, again, home) { r = Object.assign({}, r, { again: again, home: home, paid: last && last.paid }); last = r; go('endless', r); sfx(r.record ? 'reveal_epic' : 'open'); if (r.record) buzz('success'); },
    roadGoals: function () { var i = window.RBGame.endlessInfo().goals; return h('div', { cls: 'card now' }, h('div', { cls: 'big' }, 'Next rank: ' + i.name, amount(i.pay)), i.list.map(roadGoal)); },
    /* After a boss that isn't the last. info {id, got}: got is what the run picked up so far. on() goes to the shop. rest() saves and leaves; leave it out to hide the button. */
    victory: function (info, on, rest) {
      mount(); var s = C.stages.find(function (x) { return x.id === info.id; }) || { name: 'the boss' }, L = C.stages.filter(function (x) { return live(x.id); }), at = L.findIndex(function (x) { return x.id === info.id; }), sum = h('b', null, num(info.got || 0));
      var end = function (f) { return function () { if (p.done) return; p.done = true; closeAll(); f(); }; };
      closeAll(); root.hidden = false; screenName = 'victory';
      var p = h('section', { cls: 'result victory' }, h('div', { cls: 'paper' }, C.book.art.includes(info.id) && h('img', { cls: 'fallen', src: art('book_' + info.id), alt: '' }), h('div', { cls: 'tell' }, h('div', { cls: 'big' }, 'You defeated ' + s.name),
        h('div', { cls: 'path' }, L.map(function (x, i) { return h('i', { cls: (x.boss ? 'boss ' : '') + (i <= at ? 'dn' : ''), title: x.name }); })), L[at + 1] && h('p', { cls: 'close' }, 'Next: ' + L[at + 1].name),
        h('div', { cls: 'total' }, cur(), sum), h('div', { cls: 'row' }, btn('Continue', end(on), 'main huge'), rest && btn('Rest here', end(rest))))));
      p.done = true; setTimeout(function () { p.done = false; }, 700);   // a tap left over from the fight must not close it
      root.append(p); if (!calm()) countUp(sum, 0, info.got || 0); sfx('reveal_epic'); buzz('success');
    },
    open: go, close: closeAll, test: { roll: roll, pity: pity, today: today }
  };
  if (RB.native) {
    RB.native.onBack(function () {
      var p = root.querySelectorAll('.rbm-pop'); if (root.querySelector('.rbm-reveal')) return true;
      if (p.length) { var q = p[p.length - 1]; if (q.closeMe) q.closeMe(); else { var bs = q.querySelectorAll('button'); bs[bs.length - 1].click(); } return true; }
      if (screenName === 'victory') return true;
      if (screenName === 'escape') { go('result'); return true; }
      if (screenName && screenName !== 'home' && screenName !== 'result') { back(); return true; } return false;
    });
    RB.native.store.define(C.products.map(function (p) { return { id: p.id, type: p.type, title: p.title, description: p.description || p.title, price: p.price }; }));
    RB.native.store.deliver(deliver); Promise.resolve(RB.native.ready).then(loadPrices); RB.native.on('adready', function () { if (screenName === 'store') paint(); });
  }
  turn(); applySettings(); wear(save.get('skin', 'sisyphus'), true); best('skins', owned().length);
  RB.on('drachmas', paintWallet);
  convert();
})();
