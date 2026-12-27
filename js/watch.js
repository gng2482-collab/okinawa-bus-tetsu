// 沖縄バス鉄 - 観戦モード（4人ともCOM。実況つき・倍速・カメラ・優勝予想・乱入）
(function (ns) {
  var P = ns.Game.prototype;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function $(id) { return document.getElementById(id); }
  // 速さ：待ち時間にかける倍率
  var SP = [['🐢 ゆっくり', 1.5], ['▶ ふつう', 1], ['⏩ 3倍', 0.33], ['🚀 10倍', 0.1]];

  P._isWatch = function () { return !!this.state && !this.state.players.some(function (p) { return p.isHuman; }); };
  P._watchK = function () { return this._isWatch() ? SP[this._ws === undefined ? 1 : this._ws][1] : 1; };

  // ---------- 待ち時間（倍速と一時停止） ----------
  P._holdIfPaused = async function () { while (this._paused && this._isWatch()) await new Promise(function (r) { setTimeout(r, 120); }); };
  ['_delay', '_beat', '_wait'].forEach(function (k) {
    var f = P[k];
    P[k] = async function (ms) { await f.call(this, ms * this._watchK()); await this._holdIfPaused(); };
  });
  var rate0 = P._rate, skip0 = P._comSkipping;
  P._comSkipping = function () { return this._isWatch() ? this._ws === 3 && !this.state.ended : skip0.call(this); };
  // 移動の速さ（_delay は上で倍率をかけるので、ここでは二重にかけない）
  P._rate = function () { return this._isWatch() ? 1 : rate0.call(this); };
  var travel0 = P._travel;
  P._travel = async function (p, to) {
    var r = this.renderer, k = this._watchK(), mv = r.moveAlong;
    if (k !== 1) r.moveAlong = function (a, b, c, ms) { return mv.call(r, a, b, c, Math.max(30, ms * k)); };
    try { await travel0.call(this, p, to); } finally { if (k !== 1) delete r.moveAlong; }
    await this._holdIfPaused();
  };

  // ---------- 開いた画面は、読めるくらい待ってから自動で閉じる ----------
  // 自分で開いた画面（ルール・資産など）は閉じず、その間ゲームを止める
  ['showHelpModal', 'openAssetsModal', 'openStampBook', 'confirmReturnToTitle', '_showStationPreviewModal'].forEach(function (k) {
    var f = P[k];
    P[k] = function () {
      var w = this._isWatch();
      if (w && this.el.modalBackdrop.classList.contains('open') && !this._mine) return; // できごとの画面が出ている間は待つ
      if (w) { this._mine = true; if (!this._paused) { this._pausedByModal = true; this._setPause(true); } }
      return f.apply(this, arguments);
    };
  });
  var close0 = P._closeModal;
  P._closeModal = function () {
    close0.call(this);
    this._mine = false;
    if (this._pausedByModal) { this._pausedByModal = false; this._setPause(false); }
  };
  P._watchTick = function () {
    var self = this, w = this._isWatch() && this.el.gameScreen.style.display !== 'none', bar = $('watch-bar');
    bar.style.display = w ? '' : 'none';
    $('btn-skip-com').classList.toggle('w-hide', w);
    document.body.classList.toggle('watching', w);
    this.renderer.lockCam = w && this._cam !== undefined && this._cam !== 'auto';
    if (!w) return;
    var open = this.el.modalBackdrop.classList.contains('open') && !this._mine, box = this.el.modalBox;
    if (!open || this._paused) { this._mSeen = null; }
    else if (this._mSeen !== box.innerHTML.length) { this._mSeen = box.innerHTML.length; this._mAt = Date.now(); }
    else {
      var end = this.state.ended, b = box.querySelector('.btn-primary'), need = end ? 1e9 : (1500 + Math.min(4500, box.innerText.length * 28)) * Math.max(0.12, this._watchK());
      if (b && Date.now() - this._mAt > need) { this._mSeen = null; b.click(); }
    }
    // カメラ
    var c = this._cam, r = this.renderer;
    if (c === 'all' && !document.querySelector('.stagefx')) { r.targetCamX = ns.WORLD_WIDTH / 2; r.targetCamY = ns.WORLD_HEIGHT / 2; r.targetZoom = r.minZoom(); }
    else if (typeof c === 'number' && !document.querySelector('.stagefx')) { var q = r.busVisualPos[c] || ns.NODE_MAP[this.state.players[c].nodeId]; r.targetCamX = q.x; r.targetCamY = q.y; r.targetZoom = 0.7; }
    self._watchRank();
  };
  P._setPause = function (v) { this._paused = v; $('w-pause').textContent = v ? '▶ 再開' : '⏸ 一時停止'; $('w-pause').classList.toggle('on', v); };

  // ---------- 順位と予想 ----------
  P._watchRank = function () {
    var st = this.state, g = st.guess, tot = st.players.map(function (p) { return ns.calcTotalAssets(st, p); });
    if (g === undefined || g === null) { $('w-guess').textContent = ''; return; }
    var rk = tot.filter(function (v) { return v > tot[g]; }).length + 1;
    $('w-guess').innerHTML = '🔮 予想：<b style="color:' + ns.CHARACTERS[g].color + '">' + st.players[g].name + '</b>（いま' + rk + '位）';
  };

  // ---------- 実況と解説 ----------
  P._cast = function (who, text) {
    if (!this._isWatch()) return;
    var b = $('w-cast');
    b.innerHTML = '<b class="' + (who ? 'k' : '') + '">' + (who ? '🦎 解説ヤールー' : '🎙️ 実況') + '</b><span>' + text + '</span>';
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  };
  var RULES = [
    [/^🎉 (.+)が目的地【(.+?)】に一番乗り/, ['決まったーー！ $1、$2に一番乗り！！', '来た来た来たー！ $1が$2にゴールイン！'], ['いやぁ、いい走りでしたさ〜。', 'これは大きいですよ。流れが変わりますね。']],
    [/^🎯 新しい目的地は【(.+?)】/, ['次の目的地は$1！ 全員いっせいにハンドルを切ります！'], ['さて、だれがいちばん近いかねぇ。']],
    [/^🎲 (.+)のサイコロ.*＝ 6マス/, ['$1、最高の6が出ましたー！'], null],
    [/^🎲 (.+)のサイコロ.*＝ 1マス/, ['ああっと、$1、ここで1マス…！'], ['1もね、だいじな一歩さ〜。']],
    [/^👑 (.+)が【(.+?)】を独占/, ['$1、$2をまるごと独占！ 収益が2倍になります！'], ['ここは決算で効いてきますよ〜。']],
    [/^🏗️ (.+)が夢の大事業「(.+?)」/, ['出ましたー！ $1、夢の大事業「$2」完成です！！'], ['社長の夢がかなった瞬間ですね。ぐすん。']],
    [/^🤝 (.+)が (.+) の「(.+?)」/, ['$1が$2の「$3」を買い取りました！'], ['おだやかじゃないですね〜。']],
    [/^👹 キジムナー貧乏神「/, ['ああー！ 貧乏神がまた悪さをしています！'], ['早くだれかにくっつけたいですね。']],
    [/^👻 (.+)が(.+)に(.+)をなすりつけた/, ['すれちがいざま！ $1が$2に$3をなすりつけたー！'], ['これがこのゲームのこわいところさ〜。']],
    [/^⚡🌀 警報発令/, ['たいへんです！ 台風大魔王があらわれました！！'], ['全員、にげてー！']],
    [/^🌀 台風発生！ 【(.+?)】/, ['$1に台風です！ 船と飛行機が止まります！'], ['右下の地図の🌀を見てくださいね。']],
    [/^⚡ (.+)の必殺技「(.+?)」/, ['$1の必殺技、「$2」が炸裂ーー！'], null],
    [/^🚕 (.+)はタクシー/, ['$1、ここでタクシーを使います！'], ['お金で時間を買う作戦ですね。']],
    [/^🚝 (.+)はゆいレールで【(.+?)】/, ['$1はゆいレールで$2へ向かいます。'], null],
    [/^🚆 (.+)は縦断鉄道で【(.+?)】/, ['$1、縦断鉄道に乗った！ $2までひとっ走り！'], ['運賃は持ち主のふところに入りますよ〜。']],
    [/^🌺 (.+)がはるばる大東へ初上陸/, ['$1、ついに大東へ上陸です！'], ['遠かったねぇ。よくがんばりました。']],
    [/^🏢 (.+)が【(.+?)】で (.+?) を購入/, ['$1、$2で「$3」をお買い上げ！'], null],
    [/^🏝️ (.+)が【(.+?)】に初上陸/, ['$1、$2に初上陸！'], null]
  ];
  var log0 = P.addLog;
  P.addLog = function (msg, kind) {
    log0.call(this, msg, kind);
    if (!this._isWatch()) return;
    var self = this, t = String(msg).replace(/<[^>]+>/g, '');
    for (var i = 0; i < RULES.length; i++) {
      var m = t.match(RULES[i][0]);
      if (!m) continue;
      this._cast(0, pick(RULES[i][1]).replace(/\$(\d)/g, function (_, n) { return m[n]; }));
      clearTimeout(this._castT);
      if (RULES[i][2] && this._ws !== 3) this._castT = setTimeout(function () { self._cast(1, pick(RULES[i][2])); }, 2300 * this._watchK() + 300);
      return;
    }
  };
  // 番の始め：ときどき首位の入れかわりや接戦を伝える
  var begin0 = P._beginTurn;
  P._beginTurn = async function () {
    if (this.state && this._takeover !== undefined && this._takeover !== null) {
      var q = this.state.players[this._takeover];
      this._takeover = null; this._cam = 'auto'; this._setPause(false);
      q.isHuman = true;
      this.addLog('🎮 ' + q.name + 'を、ここからはあなたが操作します！', 'highlight');
      this.showToast('🎮 ' + q.name + 'に交代しました！ 番が来たら操作できます');
      this._watchTick();
    }
    if (this._isWatch()) {
      var st = this.state, p = st.players[st.currentPlayerIndex], tot = st.players.map(function (x) { return ns.calcTotalAssets(st, x); }), ord = [0, 1, 2, 3].sort(function (a, b) { return tot[b] - tot[a]; });
      await this._holdIfPaused();
      if (this._top !== undefined && this._top !== null && this._top !== ord[0] && st.year * 12 + st.month > 18) this._cast(0, '首位が入れかわりました！ いまのトップは' + st.players[ord[0]].name + '！');
      else if (Math.random() < 0.35) {
        var d = ns.getDistance(p.nodeId, st.destinationId);
        this._cast(0, d <= 6 ? 'さあ' + p.name + '、目的地まであと' + d + 'マス！ 出目しだいで届きます！' : tot[ord[0]] - tot[ord[1]] < tot[ord[0]] * 0.05 ? st.players[ord[0]].name + 'と' + st.players[ord[1]].name + 'が、ほとんど並んでいます！' : 'つづいて' + p.name + 'の番。目的地まで' + d + 'マスです。');
      }
      this._top = ord[0];
    }
    return begin0.call(this);
  };

  // ---------- 観戦のデータは、自分が遊んでいる途中のセーブに上書きしない ----------
  var save0 = P.saveGame;
  P.saveGame = function (notify) { if (this.state && this.state.watch && !notify) return; return save0.call(this, notify); };

  var end0 = P._podium;
  P._podium = async function (rk) {
    await end0.call(this, rk);
    var st = this.state, g = st.guess;
    if (g === undefined || g === null || !this._isWatch()) return;
    var hit = rk[0].player.id === g, n = +(localStorage.getItem('okinawa_bus_tetsu_hit') || 0);
    if (hit) { n++; try { localStorage.setItem('okinawa_bus_tetsu_hit', n); } catch (e) {} ns.sound.fanfare(); } else ns.sound.minus();
    var self = this;
    this._mine = true;
    await this.showEventModal({ badge: '🔮 優勝予想', title: hit ? '大当たり！！' : 'ざんねん…！', image: ns.CHARACTERS[g].avatar, body: '<p>あなたの予想は <strong>' + st.players[g].name + '</strong>。結果は <strong>' + (rk.findIndex(function (x) { return x.player.id === g; }) + 1) + '位</strong> でした。</p><p class="sub-note">これまでの的中：' + n + '回</p>', buttonText: '結果を見る' });
    self._mine = false;
  };

  // ---------- 始め方 ----------
  P._startWatch = async function () {
    var self = this, box = this.el.modalBox;
    this._showRawModal('<div class="modal-header"><div class="modal-badge">👀 観戦モード</div><h2>優勝するのはだれ？</h2></div><div class="modal-body"><p>4人のCOMの勝負を、実況つきで見る遊び方です。まず優勝を予想してください。</p><div class="w-pick">' +
      ns.CHARACTERS.map(function (c, i) { return '<button data-g="' + i + '" style="--c:' + c.color + '"><img src="' + c.avatar + '" alt=""><b>' + $('pname-' + i).value + '</b><small>' + (c.type || '') + '</small></button>'; }).join('') +
      '</div><button class="choice-btn" data-g="">🤔 予想せずに見る</button><p class="sub-note">年数とCOMの強さは、タイトル画面で選んだものを使います。途中のセーブデータは消えません。</p></div><div class="modal-footer"><button class="btn-secondary" id="w-no">やめる</button></div>');
    $('w-no').addEventListener('click', function () { self._closeModal(); });
    box.querySelectorAll('[data-g]').forEach(function (b) {
      b.addEventListener('click', function () {
        ns.sound.init(); ns.sound.click();
        self._closeModal();
        var sel = [0, 1, 2, 3].map(function (i) { return $('ptype-' + i); }), old = sel.map(function (s) { return s.value; }), v = b.getAttribute('data-g');
        sel.forEach(function (s) { s.value = 'com'; });
        self._cam = 'auto'; self._ws = 1; self._top = null; self._paused = false;
        self._watchNext = { guess: v === '' ? null : +v };
        self.startNewGame();
        sel.forEach(function (s, i) { s.value = old[i]; });
        self._syncWatch();
        self._watchTick();
        self._cast(0, 'さあ始まりました、沖縄バス鉄！ 実況はわたくし、解説は屋根裏のヤールーさんです！');
      });
    });
  };
  var ens0 = P._ensureState;
  P._ensureState = function () {
    ens0.call(this);
    if (this._isWatch() && this.state.watch === undefined) this.state.watch = true;
    if (this._watchNext) { this.state.guess = this._watchNext.guess; this._watchNext = null; }
  };
  P._syncWatch = function () {
    var self = this;
    document.querySelectorAll('#watch-bar [data-sp]').forEach(function (b) { b.classList.toggle('on', +b.dataset.sp === (self._ws === undefined ? 1 : self._ws)); });
    document.querySelectorAll('#watch-bar [data-cam]').forEach(function (b) { b.classList.toggle('on', b.dataset.cam === String(self._cam === undefined ? 'auto' : self._cam)); });
  };

  window.addEventListener('DOMContentLoaded', function () {
    var g = ns.game, bar = $('watch-bar');
    bar.innerHTML = '<div id="w-cast" class="w-cast"></div><div class="w-row"><button id="w-pause">⏸ 一時停止</button>' + SP.map(function (s, i) { return '<button data-sp="' + i + '">' + s[0] + '</button>'; }).join('') + '<i></i><span>🎥</span><button data-cam="auto">おまかせ</button>' +
      ns.CHARACTERS.map(function (c, i) { return '<button data-cam="' + i + '" class="w-face" title="' + c.defaultName + 'を追う" style="--c:' + c.color + '"><img src="' + c.avatar + '" alt=""></button>'; }).join('') + '<button data-cam="all">🗺️ 全体</button><i></i><button id="w-join">🎮 乱入</button><span id="w-guess"></span></div>';
    $('btn-watch').addEventListener('click', function () { ns.sound.click(); g._startWatch(); });
    $('w-pause').addEventListener('click', function () { ns.sound.click(); g._pausedByModal = false; g._setPause(!g._paused); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.sp) { g._ws = +b.dataset.sp; ns.sound.click(); }
      if (b.dataset.cam) { g._cam = isNaN(+b.dataset.cam) ? b.dataset.cam : +b.dataset.cam; ns.sound.click(); g.renderer.lockCam = g._cam !== 'auto'; if (g._cam === 'auto') g.renderer.focusNode(g.state.players[g.state.currentPlayerIndex].nodeId, 0.92); }
      g._syncWatch();
    });
    $('w-join').addEventListener('click', async function () {
      if (g.el.modalBackdrop.classList.contains('open') || document.querySelector('.stagefx')) { g.showToast('できごとが終わってから押してください'); return; }
      g._mine = true; if (!g._paused) { g._pausedByModal = true; g._setPause(true); }
      var v = await g._askChoiceModal('🎮 乱入する', 'どの社長になりますか？ 次の番から、あなたが操作します', g.state.players.map(function (p) { return { label: ns.CHARACTERS[p.id].emoji + ' ' + p.name + '（総資産 ' + ns.formatMoney(ns.calcTotalAssets(g.state, p)) + '）', value: p.id }; }));
      if (v !== null) g._takeover = v;
    });
    // Space で一時停止
    window.addEventListener('keydown', function (e) {
      if (e.key !== ' ' || e.repeat || !g._isWatch() || g.el.gameScreen.style.display === 'none' || document.querySelector('.stagefx') || g.el.modalBackdrop.classList.contains('open')) return;
      e.preventDefault(); e.stopImmediatePropagation(); g._setPause(!g._paused);
    }, true);
    setInterval(function () { g._watchTick(); }, 200);
    g._syncWatch();
  });
})(window.OkinawaBusTetsu);
