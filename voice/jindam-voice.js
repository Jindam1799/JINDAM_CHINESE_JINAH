/* © 2026 진담중국어. 모든 진담 게임이 같이 쓰는 중국어 음성 (Azure로 미리 만든 mp3)
   쓰는 법: 게임 <head>에 한 줄
     <script async src="https://jindam1799.github.io/JINDAM_CHINESE_JINAH/voice/jindam-voice.js"></script>
   게임 코드는 그대로 두면 됨. 게임이 브라우저 음성(speechSynthesis)이나 구글 음성(translate_tts)을 부르면
   준비된 mp3가 있는 글은 mp3로 읽고, 없거나 실패하면 원래 방식으로 읽음. */
(function () {
  'use strict';
  if (window.JindamVoice) return;
  var me = document.currentScript && document.currentScript.src;
  var BASE = (me || 'https://jindam1799.github.io/JINDAM_CHINESE_JINAH/voice/jindam-voice.js').replace(/[^\/]*$/, '') + 'v1/';
  var ids = null; // 준비된 소리 번호 모음
  var log = [];
  function note(m) {
    log.push(Math.round(performance.now()) + ' ' + m);
    if (log.length > 60) log.shift();
  }

  // ---------- 글 → 번호 (voice/tools/make_voice.py 와 같은 계산) ----------
  function norm(t) {
    t = String(t || '');
    try { t = t.normalize('NFC'); } catch (e) {}
    var q = /[?？]\s*[”’」』"']*\s*$/.test(t) ? '?' : '';
    var k = t.replace(/[^0-9A-Za-z\u3400-\u9fff]/g, '');
    return k ? k + q : '';
  }
  function hash(k) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < k.length; i++) {
      var c = k.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return ('0000000' + (a >>> 0).toString(16)).slice(-8) + ('0' + (b & 255).toString(16)).slice(-2);
  }
  function idOf(t) {
    if (!ids) return null;
    var k = norm(t);
    if (!k || !/[\u3400-\u9fff]/.test(k)) return null;
    var h = hash(k);
    if (ids.has(h)) return h;
    var other = hash(k.slice(-1) === '?' ? k.slice(0, -1) : k + '?');
    return ids.has(other) ? other : null;
  }
  // 통째로 없으면 문장부호에서 나눠, 조각이 모두 있을 때만 이어서 읽음
  function resolve(t) {
    var one = idOf(t);
    if (one) return [one];
    var ps = (String(t).match(/[^，,。！!？?；;、：:\s…]+[，,。！!？?；;、：:\s…]*/g) || []).filter(function (p) { return norm(p); });
    if (ps.length < 2 || ps.length > 8) return null;
    var out = ps.map(idOf);
    return out.every(Boolean) ? out : null;
  }
  function url(id) { return BASE + id.slice(0, 2) + '/' + id + '.mp3'; }

  // ---------- 미리 받아 두기 (한 번 받은 소리는 기기에 남겨 다음엔 바로) ----------
  var blobs = new Map();
  function load(id) {
    if (blobs.has(id)) return blobs.get(id);
    var u = url(id);
    var store = window.caches ? caches.open('jindam-voice-v1').catch(function () { return null; }) : Promise.resolve(null);
    var item = { src: null };
    blobs.set(id, item);
    item.p = store.then(function (c) {
      return (c ? c.match(u) : Promise.resolve(null)).then(function (hit) {
        if (hit) return hit;
        return fetch(u).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          if (c) c.put(u, r.clone()).catch(function () {});
          return r;
        });
      });
    }).then(function (r) { return r.blob(); }).then(function (b) {
      item.src = URL.createObjectURL(b.type ? b : new Blob([b], { type: 'audio/mpeg' }));
    }).catch(function () { blobs.delete(id); });
    if (blobs.size > 120) {
      var old = blobs.keys().next().value;
      var o = blobs.get(old);
      blobs.delete(old);
      if (o && o.src && o.src !== el.src) URL.revokeObjectURL(o.src);
    }
    return item;
  }
  function prefetch(list) {
    ready.then(function () {
      (list || []).slice(0, 24).forEach(function (t) { (resolve(t) || []).forEach(load); });
    });
  }

  // ---------- 재생 (오디오 하나만 사용: 아이폰은 터치로 허락받은 오디오만 소리를 냄) ----------
  var NativeAudio = window.Audio;
  var el = new NativeAudio();
  el.preload = 'auto';
  el.setAttribute('playsinline', '');
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  var unlocked = false;
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (e) { removeEventListener(e, unlock, true); });
    if (job) return;
    try {
      el.src = SILENT;
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (e) { addEventListener(e, unlock, true); });

  var synth = window.speechSynthesis || null;
  var proto = synth && Object.getPrototypeOf(synth);
  var nat = synth && { speak: synth.speak.bind(synth), cancel: synth.cancel.bind(synth), pause: synth.pause.bind(synth), resume: synth.resume.bind(synth) };
  function natGet(k) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, k);
    return d && d.get ? !!d.get.call(synth) : false;
  }
  var job = null, queue = [], pauseT = 0;

  function fire(u, type, err) {
    var ev;
    try { ev = new Event(type); } catch (e) { return; }
    try {
      ev.elapsedTime = 0;
      ev.charIndex = 0;
      if (err) ev.error = err;
      ev.utterance = u;
    } catch (e) {}
    try { u.dispatchEvent(ev); } catch (e) {}
  }
  function speedOf(u) {
    // 파일은 학습자 속도로 만들어 둠. 게임에서 아주 느리게·빠르게를 고른 때만 속도를 바꿈
    var r = u.rate || 1;
    return r < 0.66 ? 0.75 : r > 1.05 ? 1.15 : 1;
  }
  function next() {
    if (job || !queue.length) return;
    var it = queue.shift();
    if (!it.parts) { nat.speak(it.u); return next(); }
    job = it;
    it.i = 0;
    playPart(it);
  }
  function playPart(it) {
    var id = it.parts[it.i];
    var b = load(id);
    var rate = speedOf(it.u);
    clearTimeout(it.timer);
    el.onplaying = function () {
      if (job !== it) return;
      clearTimeout(it.timer);
      if (!it.started) { it.started = true; fire(it.u, 'start'); }
      it.timer = setTimeout(function () { done(it); }, 25000);
    };
    el.onended = function () {
      if (job !== it) return;
      if (++it.i < it.parts.length) playPart(it);
      else done(it);
    };
    el.onerror = function () { fail(it, 'error'); };
    try {
      el.muted = false;
      el.volume = it.u.volume == null ? 1 : Math.max(0, Math.min(1, it.u.volume));
      el.src = b.src || url(id);
      el.defaultPlaybackRate = rate;
      el.playbackRate = rate;
      var p = el.play();
      if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') fail(it, e.name); });
    } catch (e) { return fail(it, 'throw'); }
    it.timer = setTimeout(function () { fail(it, 'timeout'); }, 2200);
    if (it.i + 1 < it.parts.length) load(it.parts[it.i + 1]);
    note('play ' + it.u.text);
  }
  function off() { el.onplaying = el.onended = el.onerror = null; }
  function done(it) {
    if (job !== it) return;
    clearTimeout(it.timer);
    off();
    job = null;
    fire(it.u, 'end');
    next();
  }
  function fail(it, why) {
    if (job !== it) return;
    if (it.started) return done(it);
    clearTimeout(it.timer);
    off();
    try { el.pause(); } catch (e) {}
    note('fail ' + why + ' → 기기 음성: ' + it.u.text);
    job = null;
    nat.speak(it.u); // 원래 방식으로
    next();
  }

  if (synth) {
    var over = {
      speak: function (u) {
        var zh = !u.lang || /^(zh|cmn)/i.test(u.lang);
        var parts = zh && u.volume > 0.05 ? resolve(u.text) : null;
        if (zh && !parts && ids && norm(u.text)) note('없음: ' + u.text);
        if (!parts && !job && !queue.length) return nat.speak(u);
        queue.push({ u: u, parts: parts });
        next();
      },
      cancel: function () {
        var it = job, q = queue, ours = !!it;
        job = null;
        queue = [];
        if (it) {
          clearTimeout(it.timer);
          off();
          try { el.pause(); } catch (e) {}
          setTimeout(function () { fire(it.u, 'error', 'interrupted'); }, 0);
        }
        q.forEach(function (x) { setTimeout(function () { fire(x.u, 'error', 'canceled'); }, 0); });
        if (!ours) nat.cancel(); // mp3만 멈춘 때는 기기 음성을 건드리지 않음 (크롬 음성 굳음 방지)
      },
      pause: function () {
        if (!job) return nat.pause();
        clearTimeout(pauseT);
        pauseT = setTimeout(function () { if (job) el.pause(); }, 60);
      },
      resume: function () {
        if (!job) return nat.resume();
        clearTimeout(pauseT);
        if (el.paused && job.started) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
      },
    };
    Object.keys(over).forEach(function (k) {
      try { Object.defineProperty(synth, k, { value: over[k], configurable: true, writable: true }); } catch (e) {}
    });
    try {
      Object.defineProperty(synth, 'speaking', { get: function () { return !!job || natGet('speaking'); }, configurable: true });
      Object.defineProperty(synth, 'pending', { get: function () { return queue.length > 0 || natGet('pending'); }, configurable: true });
    } catch (e) {}
  }

  // ---------- 구글 음성 주소를 부르는 게임: 주소만 준비된 mp3로 바꿈 ----------
  function rewrite(v) {
    if (typeof v !== 'string' || v.indexOf('translate_tts') < 0 || !/[?&]tl=zh/i.test(v)) return v;
    var m = v.match(/[?&]q=([^&]*)/);
    if (!m) return v;
    var id;
    try { id = idOf(decodeURIComponent(m[1].replace(/\+/g, ' '))); } catch (e) {}
    if (!id) return v;
    var b = load(id);
    note('google → mp3');
    return b.src || url(id);
  }
  var d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  if (d && d.set) {
    try {
      Object.defineProperty(HTMLMediaElement.prototype, 'src', {
        get: d.get, enumerable: d.enumerable, configurable: true,
        set: function (v) { d.set.call(this, rewrite(v)); },
      });
      var A = function (v) { return arguments.length ? new NativeAudio(rewrite(v)) : new NativeAudio(); };
      A.prototype = NativeAudio.prototype;
      window.Audio = A;
    } catch (e) {}
  }

  // ---------- 준비된 소리 목록 ----------
  var ready = fetch(BASE + 'index.json').then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (j) {
    var s = new Set();
    for (var i = 0; i < j.ids.length; i += 10) s.add(j.ids.substr(i, 10));
    ids = s;
    note('ready ' + s.size);
  }).catch(function (e) { note('no index ' + e.message); });

  window.JindamVoice = {
    has: function (t) { return !!resolve(t); },
    prefetch: prefetch,
    ready: ready,
    log: log,
    get size() { return ids ? ids.size : 0; },
  };
})();
