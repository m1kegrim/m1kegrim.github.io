/* Runaway Boulder: shared save and events. Load this before everything else.
   RB.save.get/set are synchronous. The phone app can swap the storage with RB.save.use(backend). */
(function (root) {
  'use strict';
  var RB = root.RB = root.RB || {};
  if (RB.save && RB.save.PREFIX) return;            // loaded twice: keep the first
  var PREFIX = 'rb.', mem = {}, cache = {};
  var web = {
    getItem: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return k in mem ? mem[k] : null; } },
    setItem: function (k, v) { mem[k] = v; try { root.localStorage.setItem(k, v); } catch (e) {} },
    removeItem: function (k) { delete mem[k]; try { root.localStorage.removeItem(k); } catch (e) {} },
    keys: function () { try { return Object.keys(root.localStorage); } catch (e) { return Object.keys(mem); } }
  };
  // With bridge.js loaded, saves go through RB.native.data (instant, and written to the phone).
  function phone() { return !swapped && RB.native && RB.native.data; }
  var store = web, swapped = false, watchers = [];
  function copy(v) { return v !== null && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  RB.save = {
    PREFIX: PREFIX,
    /* Returns a copy, so change it and then set it. */
    get: function (key, def) {
      var p = phone(); if (p) return copy(p.get(key, def));
      if (!(key in cache)) {
        var s = store.getItem(PREFIX + key);
        if (s === null || s === undefined) return def;
        try { cache[key] = JSON.parse(s); } catch (e) { return def; }
      }
      return copy(cache[key]);
    },
    set: function (key, value) {
      if (value === undefined) return RB.save.remove(key);
      var p = phone();
      if (p) p.set(key, value);
      else { cache[key] = copy(value); store.setItem(PREFIX + key, JSON.stringify(value)); }
      for (var i = 0; i < watchers.length; i++) { try { watchers[i](key, value); } catch (e) { report(e); } }
      return value;
    },
    remove: function (key) { if (phone()) return void phone().remove(key); delete cache[key]; store.removeItem(PREFIX + key); },
    /* Everything saved, as one object; and put it back. For cloud backup or moving phones. */
    dump: function () {
      var o = {}; store.keys().forEach(function (k) { if (k.indexOf(PREFIX) === 0) o[k.slice(PREFIX.length)] = RB.save.get(k.slice(PREFIX.length)); });
      return o;
    },
    load: function (o) { Object.keys(o || {}).forEach(function (k) { RB.save.set(k, o[k]); }); },
    wipe: function () { store.keys().forEach(function (k) { if (k.indexOf(PREFIX) === 0) RB.save.remove(k.slice(PREFIX.length)); }); cache = {}; },
    /* backend: {getItem, setItem, removeItem, keys}, all synchronous. Fill it before calling this. */
    use: function (backend) { store = backend; swapped = true; cache = {}; },
    /* fn(key, value) after each set: the app can mirror saves to the phone's own storage. */
    watch: function (fn) { watchers.push(fn); }
  };
  var subs = {};
  function report(e) { if (root.console) console.error('[RB]', e); }
  /* Returns a function that unsubscribes. '*' hears everything as fn(data, name). */
  RB.on = function (name, fn) { (subs[name] = subs[name] || []).push(fn); return function () { RB.off(name, fn); }; };
  RB.once = function (name, fn) { var off = RB.on(name, function (d, n) { off(); fn(d, n); }); return off; };
  RB.off = function (name, fn) { subs[name] = (subs[name] || []).filter(function (f) { return f !== fn; }); };
  /* A listener that throws never stops the game or the other listeners. */
  RB.emit = function (name, data) {
    var l = (subs[name] || []).concat(subs['*'] || []);
    for (var i = 0; i < l.length; i++) { try { l[i](data || {}, name); } catch (e) { report(e); } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = (typeof window !== 'undefined' ? window : globalThis).RB;
