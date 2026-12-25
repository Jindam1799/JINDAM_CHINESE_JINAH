/* 아이폰 홈 화면 앱(iOS 26~): 시스템이 화면 맨 위를 흐리게 덮는 것 막기
   맨 위에 고정된 11px 띠(화면에는 안 보임)의 배경색을 iOS가 읽어 상태 줄을 채우고 흐림을 뺌.
   색은 화면 맨 위에 보이는 칸의 배경색을 따라감 (없으면 theme-color). 게임이 직접 .status-strip 을 두면 아무것도 안 함. */
(function () {
  'use strict';
  if (window.__iosTop || !(navigator.standalone === true || window.__iosTopTest)) return;
  window.__iosTop = 1;
  function solid(c) {
    var m = /^rgba?\(([^)]+)\)/.exec(c || '');
    if (!m) return false;
    var a = m[1].split(/[ ,/]+/)[3];
    return a == null || parseFloat(a) >= 0.75;
  }
  function theme() {
    var m = document.querySelector('meta[name="theme-color"]');
    return m && m.content;
  }
  function pick() {
    var e = document.elementFromPoint(innerWidth / 2, 13);
    for (; e; e = e.parentElement) {
      var s = getComputedStyle(e);
      if (solid(s.backgroundColor)) return s.backgroundColor;
      if (/gradient|url/.test(s.backgroundImage)) return theme() || '';
    }
    return theme() || '';
  }
  function start() {
    if (document.querySelector('.status-strip')) return;
    var d = document.createElement('div');
    d.className = 'status-strip';
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;top:0;left:0;right:0;height:11px;z-index:2147483647;pointer-events:none;-webkit-background-clip:text;background-clip:text';
    document.body.append(d);
    var last = '';
    function paint() {
      if (document.hidden) return;
      var c = pick() || '#ffffff';
      if (c !== last) d.style.backgroundColor = last = c;
    }
    paint();
    setInterval(paint, 700);
    addEventListener('click', function () { setTimeout(paint, 60); }, true);
  }
  if (document.body) start();
  else addEventListener('DOMContentLoaded', start);
})();
