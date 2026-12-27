// 沖縄バス鉄 - ご意見の画面。書いた文は、送る人が自分で確かめてから送る（自動では送らない）
(function (ns) {
  var P = ns.Game.prototype;
  // ご意見の Google フォーム。書いた文と種類を、フォームに入れた状態で開く（空にすると、GitHub の Issue になる）
  ns.VOICE_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSc5qoGTvO214jhogvtXtRZ6fZYCry4EGSZI38q35cA4IFbYhw/viewform';
  var KIND = 'entry.273644948', TEXT = 'entry.1719230985';
  var ISSUE = 'https://github.com/gng2482-collab/okinawa-bus-tetsu/issues/new';
  P.openVoice = function () {
    if (this.el.modalBackdrop.classList.contains('open')) return;
    var self = this, form = ns.VOICE_FORM;
    this._showRawModal('<div class="modal-header"><div class="modal-badge">💬 ご意見ぼしゅう</div><h2>あなたの声を聞かせてください</h2></div><div class="modal-body voice"><p>おもしろかった所、分かりにくい所、まちがい、入れてほしい場所など、なんでもどうぞ。</p>' +
      '<label>種類<select id="voice-kind"><option>感想</option><option>こうしてほしい</option><option>まちがい・不具合</option><option>歴史や地名について</option><option>入れてほしい場所</option></select></label><textarea id="voice-text" maxlength="1500" placeholder="ここに書いてください"></textarea>' +
      '<p class="sub-note">' + (form ? 'ボタンを押すと、書いた文が入ったフォーム（Google）が開きます。そこで「送信」を押すと届きます。ログインはいりません。' : '「送る」を押すと、開発ページ（GitHub）が開き、書いた文が入った状態になります。送るには GitHub のアカウントが必要で、送った文は<strong>だれでも読めます</strong>。') + '名前や電話番号などは書かないでください。</p>' +
      '<div class="btn-row"><button class="btn-primary" id="voice-send">送る画面を開く</button><button class="choice-btn" id="voice-copy">文をコピーする</button></div></div><div class="modal-footer"><button class="btn-primary" id="voice-close">とじる</button></div>');
    var text = document.getElementById('voice-text'), kind = document.getElementById('voice-kind');
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { text.addEventListener(t, function (e) { e.stopPropagation(); }); });   // 書いている間、Space でサイコロが振られないように
    document.getElementById('voice-send').addEventListener('click', function () {
      var t = text.value.trim();
      if (!t) { self.showToast('先に、ご意見を書いてください'); return; }
      window.open(form ? form + '?usp=pp_url&' + KIND + '=' + encodeURIComponent(kind.value) + '&' + TEXT + '=' + encodeURIComponent(t) : ISSUE + '?title=' + encodeURIComponent('【' + kind.value + '】' + t.replace(/\s+/g, ' ').slice(0, 30)) + '&body=' + encodeURIComponent(t), '_blank', 'noopener');
    });
    document.getElementById('voice-copy').addEventListener('click', function () {
      var ok = function () { self.showToast('📋 コピーしました'); }, old = function () { text.select(); document.execCommand('copy'); ok(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText('【' + kind.value + '】' + text.value).then(ok, old); else old();
    });
    document.getElementById('voice-close').addEventListener('click', function () { self._closeModal(); });
  };
  window.addEventListener('DOMContentLoaded', function () {
    ['btn-voice', 'btn-voice-title'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { document.body.classList.remove('m-menu', 'm-side'); ns.sound.click(); ns.game.openVoice(); }); });
  });
})(window.OkinawaBusTetsu);
