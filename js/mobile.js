// 沖縄バス鉄 - スマホの画面（🏆順位と☰メニューの開け閉め）
(function () {
  window.addEventListener('DOMContentLoaded', function () {
    var b = document.body, hud = document.querySelector('.top-hud'), sc = document.getElementById('game-screen');
    function add(cls, text, label, on) {
      var e = document.createElement(cls === 'm-shade' ? 'div' : 'button');
      e.className = cls; e.textContent = text;
      if (label) { e.title = label; e.setAttribute('aria-label', label); }
      e.addEventListener('click', on);
      return e;
    }
    function shut() { b.classList.remove('m-side', 'm-menu'); }
    function flip(c) { var on = !b.classList.contains(c); shut(); b.classList.toggle(c, on); }
    hud.appendChild(add('m-btn m-chat', '💬', 'おしゃべりと順位', function () { flip('m-side'); }));
    hud.appendChild(add('m-btn', '☰', 'メニュー', function () { flip('m-menu'); }));
    sc.appendChild(add('m-shade', '', '', shut));
    // タイトル画面の「こどもモード」（こどもモードでは「ふつうのモード」）
    var kb = document.getElementById('btn-kids'), kids = window.OkinawaBusTetsu.KIDS;
    if (kids) kb.textContent = 'ふつうのモード';
    kb.addEventListener('click', function () { location.search = kids ? '' : '?mode=kids'; });
    // 縮図は、下に出ている帯のすぐ上に置く
    var bars = ['action-panel', 'move-guide-bar', 'watch-bar'].map(function (id) { return document.getElementById(id) || document.querySelector('.' + id); }).filter(Boolean);
    function place() {
      var h = Math.max.apply(null, bars.map(function (e) { return e.offsetHeight; }));
      sc.style.setProperty('--m-bar', h + 'px');
      // 行き先を選ぶ帯が高いときは、上の小さい地図をかくす（「大きく・小さく」のボタンに重なるため）
      var mc = document.querySelector('.map-controls'), mb = mc && mc.parentNode;
      if (mc) sc.classList.toggle('m-tight', mb.clientHeight - h - 108 - 95 < mc.offsetTop + mc.offsetHeight + 4);
    }
    if (window.ResizeObserver) { var ro = new ResizeObserver(place); bars.forEach(function (e) { ro.observe(e); }); window.addEventListener('resize', place); }
    // 2本指でつまんだとき、Safari のタブ一覧やページの拡大にならないようにする。ボタンの上でつまんでも、地図を拡大・縮小する
    var pd0 = 0, inBox = function (e) { return e.target.closest && e.target.closest('.modal-box, .side-panel'); };
    ['gesturestart', 'gesturechange'].forEach(function (k) { sc.addEventListener(k, function (e) { if (!inBox(e)) e.preventDefault(); }, { passive: false }); });
    sc.addEventListener('touchstart', function (e) { if (e.touches.length > 1 && !inBox(e) && e.cancelable) e.preventDefault(); pd0 = 0; }, { passive: false });
    sc.addEventListener('touchmove', function (e) {
      if (e.touches.length < 2 || inBox(e)) return;
      if (e.cancelable) e.preventDefault();
      if ([].some.call(e.touches, function (t) { return t.target.id === 'map-canvas'; })) return;   // 地図の上は、地図が自分で受ける
      var a = e.touches[0], b2 = e.touches[1], d = Math.hypot(a.clientX - b2.clientX, a.clientY - b2.clientY);
      if (pd0 > 0) window.OkinawaBusTetsu.game.renderer.zoomBy(d / pd0);
      pd0 = d;
    }, { passive: false });
    // 「ルール」「タイトルへ」「スタンプ帳」など、別の画面が開くものを押したら閉じる
    ['btn-help', 'btn-quit', 'btn-save', 'btn-stamps'].forEach(function (id) { document.getElementById(id).addEventListener('click', shut); });
  });
})();
