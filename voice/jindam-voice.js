/* © 2026 진담중국어. 모든 진담 게임이 같이 쓰는 중국어 음성 (Azure로 미리 만든 mp3)
   쓰는 법: 게임 <head>에 한 줄
     <script async src="https://jindam1799.github.io/JINDAM_CHINESE_JINAH/voice/jindam-voice.js"></script>
   게임 코드는 그대로 두면 됨. 게임이 브라우저 음성(speechSynthesis)이나 구글 음성(translate_tts)을 부르면
   준비된 mp3가 있는 글은 mp3로 읽고, 없거나 실패하면 원래 방식으로 읽음. */
(function () {
  'use strict';
  if (window.JindamVoice) return;
  var me = document.currentScript && document.currentScript.src;
  var BASE = (me || 'https://jindam1799.github.io/JINDAM_CHINESE_JINAH/voice/jindam-voice.js').replace(/[^\/]*$/, '') + 'v2/';
  var SAMPLE = BASE.replace(/v2\/$/, 'sample/');
  // 아이폰 홈 화면 앱: 맨 위 흐림 막기 (voice/ios-top.js)
  if (navigator.standalone === true && !window.__iosTop) {
    var top = document.createElement('script');
    top.src = BASE.replace(/v2\/$/, 'ios-top.js');
    document.head.append(top);
  }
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
  // ---------- 학생이 고른 목소리 · 속도 ----------
  function get(k, d) { try { return localStorage.getItem('jindam-voice-' + k) || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem('jindam-voice-' + k, v); } catch (e) {} }
  var list = []; // [번호, Azure 이름, 이름, 설명, 준비된 개수]
  var total = 0;
  var books = {}; // 목소리 → { map: 번호 → [묶음, 시작, 길이] }
  var cur = null; // 지금 목소리
  var SPEEDS = { slow: 0.75, easy: 0.9, normal: 1 };
  var speed = get('speed', 'easy');
  if (!SPEEDS[speed]) speed = 'easy';

  function openBook(v) {
    if (books[v]) return books[v].p;
    var bk = (books[v] = { map: null, p: null });
    bk.p = fetch(BASE + v + '/index.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      var m = new Map(), i = 0;
      j.packs.forEach(function (n, no) {
        for (var at = 0, k = 0; k < n; k++, i++) {
          var len = parseInt(j.lens.substr(i * 4, 4), 36);
          m.set(j.ids.substr(i * 10, 10), [no, at, len]);
          at += len;
        }
      });
      bk.map = m;
      note(v + ' ' + m.size);
    }).catch(function (e) { delete books[v]; note('목록 실패 ' + v + ' ' + e.message); });
    return bk.p;
  }
  function choose(v) {
    cur = v;
    var it = list.filter(function (x) { return x[0] === v; })[0];
    // 아직 덜 만들어진 목소리는 모자란 글을 가장 많이 준비된 목소리로 채움
    var base = list[0];
    var ps = [openBook(v)];
    if (base && base[0] !== v && it && it[4] < total) ps.push(openBook(base[0]));
    return Promise.all(ps);
  }
  // 글 → { v: 목소리, id }
  // pref: 게임이 정한 목소리(등장인물). u.jdVoice = 'yunxi' 처럼 줌
  function idOf(t, pref) {
    var k = norm(t);
    if (!k || !/[\u3400-\u9fff]/.test(k)) return null;
    var hs = [hash(k), hash(k.slice(-1) === '?' ? k.slice(0, -1) : k + '?')];
    var vs = [pref || cur, cur, list[0] && list[0][0]];
    for (var a = 0; a < 3; a++) {
      var bk = vs[a] && books[vs[a]];
      if (!bk || !bk.map) continue;
      for (var b = 0; b < 2; b++) if (bk.map.has(hs[b])) return { v: vs[a], id: hs[b] };
    }
    return null;
  }
  // 통째로 없으면 문장부호에서 나눠, 조각이 모두 있을 때만 이어서 읽음
  function resolve(t, pref) {
    if (pref && !books[pref]) openBook(pref);
    var one = idOf(t, pref);
    if (one) return [one];
    var ps = (String(t).match(/[^，,。！!？?；;、：:\s…]+[，,。！!？?；;、：:\s…]*/g) || []).filter(function (p) { return norm(p); });
    if (ps.length < 2 || ps.length > 8) return null;
    var out = ps.map(function (p) { return idOf(p, pref); });
    return out.every(Boolean) ? out : null;
  }

  // ---------- 소리 받기: 12개 묶음 하나를 받으면 같이 나오는 단어·짝꿍 소리도 함께 준비됨 ----------
  var packs = new Map(); // 묶음 주소 → { p, buf }
  function loadPack(u) {
    if (packs.has(u)) return packs.get(u);
    var store = window.caches ? caches.open('jindam-voice-v2').catch(function () { return null; }) : Promise.resolve(null);
    var it = { buf: null, urls: {} };
    packs.set(u, it);
    it.p = store.then(function (c) {
      return (c ? c.match(u) : Promise.resolve(null)).then(function (hit) {
        if (hit) return hit;
        return fetch(u).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          if (c) c.put(u, r.clone()).catch(function () {});
          return r;
        });
      });
    }).then(function (r) { return r.arrayBuffer(); }).then(function (b) { it.buf = b; }).catch(function (e) {
      packs.delete(u);
      throw e;
    });
    it.p.catch(function () {});
    if (packs.size > 60) {
      var k = packs.keys().next().value;
      var o = packs.get(k);
      packs.delete(k);
      Object.keys(o.urls).forEach(function (x) { if (o.urls[x] !== el.src) URL.revokeObjectURL(o.urls[x]); });
    }
    return it;
  }
  function cut(it, w, id) {
    if (!it.urls[id]) it.urls[id] = URL.createObjectURL(new Blob([it.buf.slice(w[1], w[1] + w[2])], { type: 'audio/mpeg' }));
    return it.urls[id];
  }
  // 소리 하나: { src: 준비됐으면 주소, p: 준비되면 주소를 주는 약속 }
  function clip(ref) {
    var w = books[ref.v].map.get(ref.id);
    var it = loadPack(BASE + ref.v + '/' + w[0] + '.bin');
    if (it.buf) return { src: cut(it, w, ref.id) };
    return { src: null, p: it.p.then(function () { return cut(it, w, ref.id); }) };
  }
  function prefetch(texts) {
    ready.then(function () {
      (texts || []).slice(0, 24).forEach(function (t) { (resolve(t) || []).forEach(clip); });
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
    // 기본은 학생이 고른 속도. 게임에서 '천천히'를 눌렀을 때(0.66 미만)만 더 느리게
    return Math.max(0.6, SPEEDS[speed] * ((u.rate || 1) < 0.66 ? 0.8 : 1));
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
    var c = clip(it.parts[it.i]);
    clearTimeout(it.timer);
    if (!it.started) it.timer = setTimeout(function () { fail(it, 'timeout'); }, 2500);
    if (it.i + 1 < it.parts.length) clip(it.parts[it.i + 1]);
    if (c.src) return start(it, c.src);
    c.p.then(function (src) { start(it, src); }, function (e) { fail(it, e.message); });
  }
  function start(it, src) {
    if (job !== it) return;
    var rate = speedOf(it.u);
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
      el.src = src;
      el.defaultPlaybackRate = rate;
      el.playbackRate = rate;
      var p = el.play();
      if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') fail(it, e.name); });
    } catch (e) { return fail(it, 'throw'); }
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
        var parts = zh && u.volume > 0.05 ? resolve(u.text, u.jdVoice) : null;
        if (zh && !parts && cur && norm(u.text)) note('없음: ' + u.text);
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

  // ---------- 구글 음성 주소를 부르는 게임: 준비된 소리로 바꿔 재생 ----------
  function googleClip(v) {
    if (typeof v !== 'string' || v.indexOf('translate_tts') < 0 || !/[?&]tl=zh/i.test(v)) return null;
    var m = v.match(/[?&]q=([^&]*)/);
    var ref = null;
    try { ref = m && idOf(decodeURIComponent(m[1].replace(/\+/g, ' '))); } catch (e) {}
    return ref ? clip(ref) : null;
  }
  var HP = HTMLMediaElement.prototype;
  var d = Object.getOwnPropertyDescriptor(HP, 'src');
  if (d && d.set) {
    try {
      Object.defineProperty(HP, 'src', {
        get: d.get, enumerable: d.enumerable, configurable: true,
        set: function (v) {
          this.__jv = null;
          var c = googleClip(v);
          if (!c) return d.set.call(this, v);
          note('google → mp3');
          if (c.src) return d.set.call(this, c.src);
          this.__jv = { p: c.p, orig: v }; // 받는 중: play() 때 이어서
        },
      });
      var natPlay = HP.play;
      HP.play = function () {
        var me2 = this, w = this.__jv;
        if (!w) return natPlay.call(this);
        return w.p.catch(function () { return w.orig; }).then(function (src) {
          if (me2.__jv !== w) throw new DOMException('replaced', 'AbortError');
          me2.__jv = null;
          d.set.call(me2, src);
          return natPlay.call(me2);
        });
      };
      var A = function (v) {
        var a = new NativeAudio();
        if (arguments.length && v != null) { a.preload = 'auto'; a.src = v; }
        return a;
      };
      A.prototype = NativeAudio.prototype;
      window.Audio = A;
    } catch (e) {}
  }

  // ---------- 목소리 목록 ----------
  var ready = fetch(BASE + 'voices.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (j) {
    total = j.total;
    list = j.voices.filter(function (v) { return v[4] > 0; }).sort(function (a, b) { return b[4] - a[4]; });
    if (!list.length) return;
    var want = get('name', 'xiaoxiao');
    if (!list.some(function (v) { return v[0] === want; })) want = list[0][0];
    return choose(want).then(mount);
  }).catch(function (e) { note('no voices ' + e.message); });

  // ---------- 목소리 고르기 창 ----------
  var CSS = ':host{all:initial}dialog{box-sizing:border-box;width:min(400px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;border:0;border-radius:18px;padding:18px 16px 16px;background:#fff7ec;color:#2a1a1f;font:16px/1.4 "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;word-break:keep-all;box-shadow:0 12px 40px rgba(0,0,0,.35)}dialog::backdrop{background:rgba(20,10,14,.55)}h2{font-size:20px;margin:0 0 2px}p{margin:0 0 12px;color:#6d5a55;font-size:14px}h3{font-size:15px;margin:14px 0 6px}button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:focus-visible{outline:3px solid #c0392f;outline-offset:1px}.v{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:48px;margin:0 0 6px;padding:8px 14px;text-align:left;background:#fff;border:2px solid #e4d3bb;border-radius:12px}.v b{font-size:17px}.v span{color:#6d5a55;font-size:14px;margin-left:6px}.v i{font-style:normal;font-size:14px;color:#c0392f;white-space:nowrap}.v[aria-checked=true],.s button[aria-checked=true]{border-color:#c0392f;background:#ffe9dc}.s{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.s button{min-height:44px;background:#fff;border:2px solid #e4d3bb;border-radius:12px;font-size:15px;padding:4px}.x{width:100%;min-height:48px;margin-top:14px;border:0;border-radius:12px;background:#c0392f;color:#fff;font-weight:700}@media(max-height:460px){dialog{width:min(640px,calc(100vw - 24px));padding:10px 14px}p{margin-bottom:6px}.v{min-height:44px;padding:4px 14px}.s button{min-height:40px}.x{margin-top:8px;min-height:42px;position:sticky;bottom:0}#vs{display:grid;grid-template-columns:1fr 1fr;gap:0 6px}h3{margin-top:6px}}';
  var dlg = null, turn = null;
  function nameOf() {
    var v = list.filter(function (x) { return x[0] === cur; })[0];
    return v ? v[2] : '';
  }
  function labels() {
    document.querySelectorAll('.jv-open').forEach(function (b) { b.lastChild.textContent = nameOf(); });
  }
  function build() {
    var host = document.createElement('div');
    var root = host.attachShadow({ mode: 'open' });
    // 세로로 든 휴대폰에서 옆으로 누운 게임(html.turned): 고르는 창도 같이 눕힘
    CSS += ':host(.t) dialog{position:fixed;inset:auto;left:50%;top:50%;margin:0;max-width:none;width:min(640px,calc(100dvh - 24px));max-height:calc(100vw - 20px);padding:10px 14px;transform:translate(-50%,-50%) rotate(90deg)}:host(.t) p{margin-bottom:6px}.s.f{grid-template-columns:repeat(4,1fr)}.s.f button{padding-left:2px;padding-right:2px}:host(.t) #vs{display:grid;grid-template-columns:1fr 1fr;gap:6px}:host(.t) .v{min-height:44px;margin:0;padding:4px 14px}:host(.t) .s button{min-height:40px}:host(.t) .x{margin-top:8px;min-height:42px;position:sticky;bottom:0}';
    root.innerHTML = '<style>' + CSS + '</style><dialog aria-labelledby="t"><h2 id="t">중국어 목소리</h2><p>누르면 바로 들려요. 마음에 드는 목소리를 골라요.</p><div id="vs" role="radiogroup" aria-label="목소리"></div><h3>읽는 속도</h3><div class="s" role="radiogroup" aria-label="읽는 속도"></div><h3>따라 말하는 시간</h3><div class="s f" role="radiogroup" aria-label="따라 말하는 시간"></div><button class="x">다 골랐어요</button></dialog>';
    dlg = root.querySelector('dialog');
    // 게임이 키보드·터치를 가로채지 않게
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel'].forEach(function (t) {
      host.addEventListener(t, function (e) { e.stopPropagation(); });
    });
    var pv = 0;
    function hear() {
      var v = list.filter(function (x) { return x[0] === cur; })[0];
      if (synth && synth.speaking) synth.cancel();
      var me3 = ++pv;
      off();
      el.src = SAMPLE + v[1] + '/5.mp3';
      el.volume = 1;
      el.defaultPlaybackRate = el.playbackRate = SPEEDS[speed];
      mark('');
      var p = el.play();
      if (p && p.then) p.then(function () { if (me3 === pv) mark(v[0]); }, function () {});
      el.onended = function () { if (me3 === pv) { mark(''); off(); } };
    }
    function mark(id) { dlg.querySelectorAll('.v').forEach(function (b) { b.querySelector('i').textContent = b.dataset.v === id ? '듣는 중' : b.dataset.v === cur ? '선택' : '듣기'; }); }
    function draw() {
      dlg.querySelectorAll('.v').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.v === cur); });
      dlg.querySelectorAll('.s button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.s ? b.dataset.s === speed : b.dataset.f === get('follow', 'mid')); });
      mark('');
      labels();
    }
    list.forEach(function (v) {
      var b = document.createElement('button');
      b.className = 'v';
      b.setAttribute('role', 'radio');
      b.dataset.v = v[0];
      b.innerHTML = '<div><b></b><span></span></div><i></i>';
      b.querySelector('b').textContent = v[2];
      b.querySelector('span').textContent = v[3];
      b.onclick = function () { put('name', v[0]); choose(v[0]); draw(); hear(); };
      dlg.querySelector('#vs').append(b);
    });
    [['slow', '천천히'], ['easy', '조금 천천히'], ['normal', '보통']].forEach(function (x) {
      var b = document.createElement('button');
      b.setAttribute('role', 'radio');
      b.dataset.s = x[0];
      b.textContent = x[1];
      b.onclick = function () { speed = x[0]; put('speed', speed); draw(); hear(); };
      dlg.querySelector('.s').append(b);
    });
    [['off', '없음'], ['short', '짧게'], ['mid', '보통'], ['long', '길게']].forEach(function (x) {
      var b = document.createElement('button');
      b.setAttribute('role', 'radio');
      b.dataset.f = x[0];
      b.textContent = x[1];
      b.onclick = function () { put('follow', x[0]); draw(); };
      dlg.querySelector('.f').append(b);
    });
    dlg.querySelector('.x').onclick = function () { dlg.close(); };
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { pv++; if (!job) { off(); el.pause(); } });
    draw();
    document.body.append(host);
    turn = function () { host.classList.toggle('t', document.documentElement.classList.contains('turned')); };
    turn();
    addEventListener('resize', function () { setTimeout(turn, 80); });
  }
  function open() {
    if (!list.length) return;
    if (!dlg) build();
    if (!dlg.open) turn(), dlg.showModal();
  }

  // ---------- 게임마다 설정 창에 「중국어 목소리」 버튼 넣기 ----------
  // [찾을 곳, 이 상자 뒤에 넣음(비우면 찾은 것 바로 뒤, '+'면 안쪽 끝), 버튼 모양 class(비우면 기본)]
  var SPOTS = [
    ['#scr-settings #set-voice', '.set-row'],       // 덩어리 숲속의 모험
    ['#voice-chip', '', 'pill'],                    // 블록퍼즐
    ['.set-chip#set-voice', '.set-row'],            // 점프
    ['#settings-ui #set-voice', '.set-row', '', 'display:block;width:100%;min-height:72px;margin:10px 0;border:3px solid #c0392f;border-radius:16px;background:#fff7ec;color:#2b1d1a;font:inherit;font-weight:700;cursor:pointer'], // 테트리스
    ['.snd-grid', ''],                              // 한자어 탐정 (소리 점검)
    ['select[data-voice]', 'label'],                // 한자어 놀이터
    ['#testVoice', '', 'secondary'],                // 덩어리 숲
    ['.setrow [data-k="rate"]', '.setrow'],         // 도시 탐정 런
    ['.form [data-act="set"][data-k="rate"]', '.seg'], // 100문장 툭
    ['.foot #about', '', 'btn', 'grid-column:1/-1'],                    // 덩어리 툭 (속성·고급회화)
    ['.lobby-settings', '+', 'chip-btn'],           // 덩어리훈련 3편
    ['.lobby-menu #btn-howto', '', 'btn-war btn-war-ghost', 'justify-content:center;font-size:16px'], // 천하통일
// 한자톡 2종은 게임 안 설정 창에 직접 있음
  ];
  function place() {
    SPOTS.forEach(function (s) {
      var a = document.querySelector(s[0]);
      if (!a) return;
      var box = s[1] && s[1] !== '+' ? a.closest(s[1]) : a;
      if (!box || (s[1] === '+' ? box.querySelector('.jv-open') : box.nextElementSibling && box.nextElementSibling.classList.contains('jv-open'))) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jv-open' + (s[2] ? ' ' + s[2] : '');
      if (!s[2]) b.style.cssText = 'display:block;box-sizing:border-box;width:100%;min-height:44px;margin:8px 0;padding:8px 14px;border:2px solid #c0392f;border-radius:12px;background:#fff7ec;color:#2a1a1f;font:inherit;font-size:16px;text-align:center;cursor:pointer;flex:none';
      if (s[3]) b.style.cssText = s[3];
      b.append('중국어 목소리: ', '');
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(); });
      if (s[1] === '+') box.append(b);
      else box.after(b);
      b.lastChild.textContent = nameOf();
    });
  }
  function mount() {
    if (!document.body) return addEventListener('DOMContentLoaded', mount);
    place();
    var t = 0;
    new MutationObserver(function () {
      if (t) return;
      t = setTimeout(function () { t = 0; place(); }, 120);
    }).observe(document.body, { childList: true, subtree: true });
  }

  // ---------- 듣고 따라 말하기 ----------
  // 게임에서: JindamVoice.follow({ zh, py, ko, ok }).then(다음)  · 소리를 들려주고 따라 말할 시간을 준 뒤 끝남 (탭하면 바로)
  var GAPS = { off: 0, short: 0.6, mid: 1, long: 1.7 };
  var fw = null;
  function followBox() {
    var h = document.createElement('div');
    var r = h.attachShadow({ mode: 'open' });
    r.innerHTML = '<style>:host{all:initial}dialog{position:fixed;inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;box-sizing:border-box;width:min(380px,calc(100vw - 32px));max-width:none;border:3px solid #3a3352;border-radius:24px;padding:14px 16px 16px;background:#fffaf0;color:#2a1a1f;font:16px/1.35 "Jua","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;text-align:center;word-break:keep-all;box-shadow:0 14px 40px rgba(0,0,0,.35);overflow:visible;animation:in .2s ease-out;outline:0;-webkit-user-select:none;user-select:none}@keyframes in{from{opacity:0}}dialog::backdrop{background:rgba(20,10,14,.38)}:host(.t) dialog{width:min(420px,calc(100dvh - 32px));transform:translate(-50%,-50%) rotate(90deg)}svg{display:block;width:92px;height:110px;margin:-70px auto 0}.now svg{animation:hop .5s ease-in-out infinite alternate}@keyframes hop{to{transform:translateY(-7px)}}.st{display:inline-block;margin:2px 0 6px;padding:4px 14px;border-radius:99px;background:#e8e2f7;color:#4a3f78;font-size:16px}.now .st{background:#e2504c;color:#fff}.zh{font:700 34px/1.25 "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;word-break:normal;overflow-wrap:anywhere}.zh.m{font-size:27px}.zh.l{font-size:21px}.py{color:#1f6f5c;font-size:17px;font-family:"Noto Sans","Apple SD Gothic Neo",sans-serif}.ko{color:#6d5a55;font-size:16px}.py:empty,.ko:empty{display:none}.bar{height:8px;margin:12px 0;border-radius:9px;background:#ece4d3;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#f2b632;border-radius:9px}.b{display:flex;gap:8px}button{flex:1;min-height:46px;font:inherit;color:inherit;border:2px solid #d8cbb2;border-radius:14px;background:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.go{background:#0b4da2;border-color:#0b4da2;color:#fff}button:focus-visible{outline:3px solid #f2b632;outline-offset:1px}@media(max-height:430px){svg{width:70px;height:84px;margin-top:-54px}.bar{margin:7px 0}button{min-height:40px}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style><dialog aria-label="듣고 따라 말하기" tabindex="-1"><svg viewBox="30 72 120 144" aria-hidden="true"><path d="M58 162L45 174M122 158L139 139M76 192L75 206M104 192L105 206" stroke="#3A3352" stroke-linecap="round" fill="none" stroke-width="11.6"/><path d="M58 162L45 174M122 158L139 139M76 192L75 206M104 192L105 206" stroke="#3A3352" stroke-linecap="round" fill="none" style="stroke:#DDA268" stroke-width="7"/><ellipse cx="72" cy="207" rx="9" ry="5" fill="#DDA268" stroke="#3A3352" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="108" cy="207" rx="9" ry="5" fill="#DDA268" stroke="#3A3352" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M90 104C71 112 54 134 54 158C54 183 70 196 90 196C110 196 126 183 126 158C126 134 109 112 90 104Z" fill="#EFC08C" stroke="#3A3352" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 128Q124 146 121 164Q117 188 92 193Q108 176 112 156Q115 142 112 128Z" fill="#DDA268" opacity=".45"/><path d="M80 116C67 126 60 142 61 157Q66 134 86 119Z" fill="#FFE0B8"/><path d="M72 151q6-9 12 0M96 151q6-9 12 0" fill="none" stroke="#3A3352" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="67" cy="169" rx="5.5" ry="3.6" fill="#FF9FB6" opacity=".9"/><ellipse cx="113" cy="169" rx="5.500" ry="3.600" fill="#FF9FB6" opacity=".9"/><path d="M81 166q9 3 18 0q-1 15-9 15t-9-15" fill="#C8505A" stroke="#3A3352" stroke-width="2" stroke-linejoin="round"/><path d="M85.500 176q4.500-4.500 9 0q-2 4-4.500 4t-4.500-4" fill="#FFB0B0"/><g transform="translate(13.5 25.5) scale(.85)"><path d="M90 156C84 152 75 152 68 156C63.5 159 59 159 56.6 154C54.3 160 59 166 68 165C76 164 84 162 90 161ZM90 156C96 152 105 152 112 156C116.5 159 121 159 123.4 154C125.7 160 121 166 112 165C104 164 96 162 90 161Z" fill="#6B4636" stroke="#6B4636" stroke-width="2" stroke-linejoin="round"/></g><g transform="translate(-9.500 -26) scale(1.1)"><path d="M65 128C58 110 74 104 81 116ZM116 128C123 110 107 104 100 116Z" fill="#FF7D8A" stroke="#3A3352" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M69 123C66 115 73 112 77 117ZM112 123C115 115 108 112 104 117Z" fill="#FFD36B"/><path d="M58 148C56 122 74 111 90.500 111C107 111 125 122 123 148C110 141 71 141 58 148Z" fill="#FF7D8A" stroke="#3A3352" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M85.500 117h10M86.500 121h8M85 125h11M90.500 117v8" stroke="#3A3352" stroke-width="2" stroke-linecap="round" fill="none"/><ellipse cx="75" cy="129.500" rx="6.500" ry="6" fill="#fff"/><ellipse cx="106" cy="129.500" rx="6.500" ry="6" fill="#fff"/><circle cx="76" cy="130" r="3.300" fill="#3A3352"/><circle cx="105" cy="130" r="3.300" fill="#3A3352"/><circle cx="77" cy="128.800" r="1.100" fill="#fff"/><circle cx="106" cy="128.800" r="1.100" fill="#fff"/><path d="M86.500 130h8l-4 4.500z" fill="#FFD36B"/><path d="M90.500 134.500Q87 138 84 135.500M90.500 134.500Q94 138 97 135.500" stroke="#3A3352" stroke-width="1.6" stroke-linecap="round" fill="none"/><circle cx="57.0" cy="148.5" r="8.24" fill="#3A3352"/><circle cx="65.4" cy="146.8" r="8.24" fill="#3A3352"/><circle cx="73.8" cy="145.3" r="8.24" fill="#3A3352"/><circle cx="82.1" cy="144.3" r="8.24" fill="#3A3352"/><circle cx="90.5" cy="144.0" r="8.24" fill="#3A3352"/><circle cx="98.9" cy="144.3" r="8.24" fill="#3A3352"/><circle cx="107.3" cy="145.3" r="8.24" fill="#3A3352"/><circle cx="115.6" cy="146.8" r="8.24" fill="#3A3352"/><circle cx="124.0" cy="148.5" r="8.24" fill="#3A3352"/><circle cx="57.0" cy="148.5" r="6" fill="#FFF8E8"/><circle cx="65.4" cy="146.8" r="6" fill="#FFF8E8"/><circle cx="73.8" cy="145.3" r="6" fill="#FFF8E8"/><circle cx="82.1" cy="144.3" r="6" fill="#FFF8E8"/><circle cx="90.5" cy="144.0" r="6" fill="#FFF8E8"/><circle cx="98.9" cy="144.3" r="6" fill="#FFF8E8"/><circle cx="107.3" cy="145.3" r="6" fill="#FFF8E8"/><circle cx="115.6" cy="146.8" r="6" fill="#FFF8E8"/><circle cx="124.0" cy="148.5" r="6" fill="#FFF8E8"/></g></svg><div class="st"></div><div class="zh" lang="zh-CN"></div><div class="py"></div><div class="ko"></div><div class="bar"><i></i></div><div class="b"><button class="re">다시 듣기</button><button class="go">다음</button></div></dialog>';
    var q = function (s) { return r.querySelector(s); };
    fw = { h: h, d: q('dialog'), st: q('.st'), zh: q('.zh'), py: q('.py'), ko: q('.ko'), bar: q('.bar i'), end: null };
    // 뒤의 게임이 터치·키보드를 받지 않게
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(function (t) { h.addEventListener(t, function (e) { e.stopPropagation(); }); });
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
      window.addEventListener(t, function (e) {
        if (!fw.d.open) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (t === 'keydown' && !e.repeat && /^(Enter| |Escape|ArrowRight)$/.test(e.key) && performance.now() - fw.t0 > 350) fw.end && fw.end();
      }, true);
    });
    fw.d.addEventListener('cancel', function (e) { e.preventDefault(); });
    q('.go').onclick = function () { fw.end && fw.end(); };
    q('.re').onclick = function () { fw.play && fw.play(); };
    document.body.append(h);
  }
  function follow(o) {
    var gap = GAPS[get('follow', 'mid')];
    if (gap == null) gap = 1;
    if (!o || !o.zh || !gap || !document.body) {
      if (o && o.zh && synth && !o.silent) say(o.zh);
      return new Promise(function (res) { setTimeout(res, o && o.wait != null ? o.wait : 900); });
    }
    if (!fw) followBox();
    if (fw.end) fw.end();
    return new Promise(function (res) {
      var id = {}, timer = 0;
      var text = String(o.zh), n = text.replace(/[^\u3400-\u9fff]/g, '').length || 2;
      fw.id = id;
      fw.t0 = performance.now();
      fw.h.classList.toggle('t', document.documentElement.classList.contains('turned'));
      fw.zh.textContent = text;
      fw.zh.className = 'zh' + (n > 13 ? ' l' : n > 7 ? ' m' : '');
      fw.py.textContent = o.py || '';
      fw.ko.textContent = o.ko || '';
      function bar(ms) {
        fw.bar.style.transition = 'none';
        fw.bar.style.width = '0';
        void fw.bar.offsetWidth;
        if (ms) { fw.bar.style.transition = 'width ' + ms + 'ms linear'; fw.bar.style.width = '100%'; }
      }
      function turn() { // 이제 학생 차례
        if (fw.id !== id) return;
        clearTimeout(timer);
        var ms = Math.round((900 + n * 330) * gap * (o.quick ? 0.7 : 1));
        ms = Math.max(o.quick ? 700 : 1100, Math.min(5200, ms));
        fw.d.classList.add('now');
        fw.st.textContent = '따라 말해요!';
        bar(ms);
        timer = setTimeout(fw.end, ms);
      }
      fw.play = function () {
        clearTimeout(timer);
        bar(0);
        fw.d.classList.remove('now');
        fw.st.textContent = o.ok === false ? '정답을 들어 봐요' : '잘 들어 봐요';
        if (o.silent || !synth) { timer = setTimeout(turn, 500); return; }
        var once = false, go = function () { if (!once) { once = true; setTimeout(turn, 120); } };
        say(text, go);
        timer = setTimeout(go, 3000 + n * 450); // 소리가 안 나도 멈추지 않게
      };
      fw.end = function () {
        if (fw.id !== id) return;
        clearTimeout(timer);
        fw.id = fw.end = fw.play = null;
        fw.d.classList.remove('now');
        if (fw.d.open) fw.d.close();
        res();
      };
      if (!fw.d.open) { fw.d.showModal(); fw.d.focus(); }
      fw.play();
    });
  }
  function say(t, cb) {
    try {
      synth.cancel();
      var u = new SpeechSynthesisUtterance(t);
      u.lang = 'zh-CN';
      u.rate = 0.85;
      var v = synth.getVoices().filter(function (x) { return /^zh[-_]CN/i.test(x.lang); })[0];
      if (v) u.voice = v;
      u.onend = function () { cb && cb(); };
      u.onerror = function () { cb && setTimeout(cb, 300); };
      window.__jvU = u; // 크롬이 말하는 도중 지우지 않게
      synth.speak(u);
    } catch (e) { cb && cb(); }
  }

  window.JindamVoice = {
    follow: follow,
    has: function (t) { return !!resolve(t); },
    prefetch: prefetch,
    // 등장인물 목소리 미리 준비: JindamVoice.cast(['yunxi', 'yunjian'])
    cast: function (vs) { ready.then(function () { (vs || []).forEach(openBook); }); },
    ready: ready,
    log: log,
    open: open,
    get voice() { return cur; },
    get name() { return nameOf(); },
    get size() { var b = books[cur]; return b && b.map ? b.map.size : 0; },
  };
})();
