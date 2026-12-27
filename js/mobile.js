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
    }
    if (window.ResizeObserver) { var ro = new ResizeObserver(place); bars.forEach(function (e) { ro.observe(e); }); }
    // 「ルール」「タイトルへ」「スタンプ帳」など、別の画面が開くものを押したら閉じる
    ['btn-help', 'btn-quit', 'btn-save', 'btn-stamps'].forEach(function (id) { document.getElementById(id).addEventListener('click', shut); });
  });
})();
