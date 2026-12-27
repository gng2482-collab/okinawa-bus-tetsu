// 沖縄バス鉄 - チュートリアル。はじめの3か月（4〜6月）、案内役のヤールー先生が、1つずつ教える
// 使えるボタンも、教えた分だけ増えていく。ありなしは、トップページで選ぶ
(function (ns) {
  var P = ns.Game.prototype, K = !!ns.KIDS, IMG = 'assets/yaru.jpg', cur = null, box, hole, body;
  function $(id) { return document.getElementById(id); }

  // ---------- 文 ----------
  var TXT = K ? {
    intro: ['はいさい！ ぼくは<strong>ヤールー先生</strong>。家を守る、ヤモリだよ。はじめの3か月、いっしょに遊び方を練習しよう！',
      'サイコロをふって、バスで沖縄を回るゲームだよ。最後に、<strong>一番お金持ち</strong>の人が勝ち！'],
    dest: 'ここが<strong>目的地</strong>だよ。一番に着くと、ごほうびがもらえるよ！',
    dice: 'この<strong>サイコロ</strong>をおしてみよう！',
    move: '<strong>光っているマス</strong>か、下のボタンをおすと、進むよ。',
    com: 'ほかの人の番だよ。みんなが1回ずつ動くと、次の月になるよ。',
    card: '今月から<strong>カード</strong>も使えるよ。遠くまで進めるよ！',
    side: 'お金を見たいときは、<strong>順位・記録</strong>をおしてね。', free: 'カードか、サイコロをおしてみよう！',
    june: ['お店を買うと、<strong>毎年3月</strong>に、お金がもらえるよ。いろいろな駅で、買ってみよう！'], free2: 'さあ、サイコロをふろう！',
    end: ['<strong>練習は、これでおしまい！</strong> わからなくなったら、上の「ルール」を見てね。ちばりよー！（がんばってね）'],
    plus: '<strong>青いマス</strong>は、お金がふえるよ。', minus: '<strong>赤いマス</strong>は、お金がへるよ。', card1: '<strong>黄色いマス</strong>は、カードがもらえるよ。', event: '<strong>オレンジのマス</strong>は、クイズだよ。',
    station: '<strong>駅</strong>に着いたよ。ここでは、お店が買えるよ。安いお店を、1つ買ってみよう！', goal: '<strong>目的地に一番乗り！</strong> おめでとう！',
    peace: '<strong>🦋のマス</strong>では、沖縄の昔と今がわかるよ。ゆっくり読んでね。', next: 'つぎへ', quit: '練習をやめる', start: '目的地を決めよう', name: 'ヤールー先生'
  } : {
    intro: ['はいさい！ ぼくは案内役の<strong>ヤールー先生</strong>。家を守る、ヤモリだよ。はじめの3か月は、となりで教えるね。',
      'きみは<strong>バス会社の社長</strong>。サイコロをふって沖縄じゅうを回り、お金をもうけていくゲームだよ。',
      '最後に、<strong>お金と、買った物件（お店など）の合計</strong>がいちばん多い社長の勝ち！ まずは、最初の目的地を決めよう。'],
    dest: 'ここが<strong>目的地</strong>。4人の中で<strong>いちばんに着く</strong>と、大きなお金がもらえるよ。「あと◯マス」は、のこりの道のり。',
    dice: 'さあ、<strong>サイコロ</strong>を押してみよう！',
    move: '<strong>光っているマス</strong>か、下のボタンを押すと進むよ。いちばん左のボタンが、目的地にいちばん近づく道だよ。',
    com: 'ほかの社長の番だよ。4人が1回ずつ動くと、<strong>次の月</strong>になるよ。',
    card: '今月から<strong>カード</strong>が使えるよ。「急行バスカード」なら、サイコロを2個ふれる。目的地が遠いときに便利！',
    side: 'お金や順位を見たいときは、ここの<strong>順位・記録</strong>を押してね。', free: 'カードか、サイコロ。好きな方を押してみよう！',
    june: [['#btn-ride', '今月から全部のボタンが使えるよ。<strong>乗り物</strong>は、お金をはらって遠くへ行くボタン。タクシーやモノレールがあるよ。'],
      ['#btn-skill', '<strong>必殺技</strong>は、下の丸が6つたまると使えるよ。番が来るたびに、1つずつたまる。'],
      ['', 'だれかが目的地に着くと、目的地からいちばん遠い社長に<strong>貧乏神</strong>がつくよ。お金を取られちゃうから、ほかの社長とすれちがって、なすりつけよう！'],
      ['', '毎年<strong>3月は決算</strong>。買った物件から、もうけが入るよ。早く買うほど、おトク！']], free2: 'さあ、好きなボタンでどうぞ！',
    end: ['<strong>これで卒業！</strong> 分からなくなったら、上の「ルール」を見てね。はじめて止まるマスでは、また少しだけ教えに来るよ。ちばりよー（がんばってね）！'],
    plus: '<strong>青いマス</strong>は、お金がもらえるよ。止まるだけでラッキー！', minus: '<strong>赤いマス</strong>は、お金がへっちゃうよ…。行き先を選べるときは、よけよう。', card1: '<strong>★のマス</strong>は、カードが1枚もらえるよ。', shop: '<strong>緑のマス</strong>は、カード売り場。お金で、好きなカードを買えるよ。',
    event: '<strong>オレンジのマス</strong>は、何が起きるかお楽しみ。びっくり、勝負、くじ、クイズ！',
    station: '<strong>バス停</strong>に着いたよ。ここでは<strong>物件（お店など）</strong>が買える。毎年3月に、もうけが入るよ。まずは、安いものを1つ買ってみよう！',
    goal: '<strong>目的地に一番乗り！</strong> おめでとう！ 大きなお金がもらえるよ。着いた所の物件も、買っておこう。',
    peace: '<strong>蝶のマス</strong>は「島の記憶」。沖縄の歴史や自然の話を、ゆっくり読んでみてね。', sea: '<strong>海のマス</strong>では、釣りや、海のできごとが待っているよ。', sky: '<strong>空のマス</strong>では、飛行機の中のできごとが起きるよ。',
    next: '次へ', quit: 'チュートリアルをやめる', start: '目的地を決めよう', name: 'ヤールー先生'
  };

  // ---------- 案内の箱 ----------
  function place() {
    if (!cur) return;
    if ($('game-screen').style.display === 'none') { hide(); return; }
    var t = cur.at && [].slice.call(document.querySelectorAll(cur.at)).filter(function (e) { return e.offsetWidth; })[0], r = t && t.getBoundingClientRect(), W = innerWidth, H = innerHeight, bw = body.offsetWidth, bh = body.offsetHeight, x, y;
    hole.classList.toggle('none', !r);
    if (r) {
      hole.style.left = r.left - 7 + 'px'; hole.style.top = r.top - 7 + 'px'; hole.style.width = r.width + 14 + 'px'; hole.style.height = r.height + 14 + 'px';
      x = r.left + r.width / 2 - bw / 2;
      y = r.top + r.height / 2 < H / 2 ? r.bottom + 26 : r.top - bh - 26;
    } else { hole.style.cssText = ''; x = W / 2 - bw / 2; y = cur.wait ? H / 2 - bh / 2 : 150; }
    body.style.left = Math.max(12, Math.min(W - bw - 12, x)) + 'px';
    body.style.top = Math.max(12, Math.min(H - bh - 12, y)) + 'px';
  }
  function hide() { if (!cur) return; var c = cur; cur = null; clearTimeout(c.timer); box.className = 'coach'; if (c.done) c.done(); }
  // at：指し示す所。wait：「次へ」を押すまで待つ（それ以外は、出しておくだけ）
  function show(g, at, text, wait, label, ms) {
    if (cur) hide();
    return new Promise(function (res) {
      cur = { at: at, wait: wait, done: wait ? res : null };
      body.innerHTML = '<img src="' + IMG + '" alt=""><div><small>' + TXT.name + '</small><p>' + text + '</p><div class="coach-btns"><button type="button" class="cb-quit">' + TXT.quit + '</button>' + (wait ? '<button type="button" class="cb-next">' + (label || TXT.next) + '</button>' : '') + '</div></div>';
      body.querySelector('.cb-quit').onclick = function () { ns.sound.click(); g._tutQuit(); };
      if (wait) body.querySelector('.cb-next').onclick = function () { ns.sound.click(); hide(); };
      box.className = 'coach on ' + (wait ? 'block' : 'soft');
      place();
      if (!wait) { if (ms) cur.timer = setTimeout(hide, ms); res(); }
    });
  }
  ns.coachOpen = function () { return !!cur; };

  // ---------- 進み方 ----------
  P._tutOn = function () { return !!(this.state && this.state.tut); };
  // 教わる人：1人目のプレイヤー
  P._pupil = function (p) { return this._tutOn() && p.isHuman && this.state.players.filter(function (q) { return q.isHuman; })[0] === p; };
  P._tutMonth = function () { var st = this.state; return this._tutOn() && st.year === 1 && st.month >= 4 && st.month <= 6 ? st.month - 3 : 0; };
  P._tutButtons = function () {
    var m = this._tutMonth(), h = function (id, on) { $(id).classList.toggle('tut-hide', on); };
    h('btn-use-card', m === 1); h('btn-assets-modal', m === 1); h('btn-ride', m === 1 || m === 2); h('btn-skill', m === 1 || m === 2);
  };
  P._tutQuit = function () {
    if (this.state) this.state.tut = null;
    this._tutSkip = true;
    hide(); this._tutButtons();
    this.showToast(K ? '練習をやめました。わからないときは「ルール」を見てね' : 'チュートリアルをやめました。遊び方は、上の「ルール」で見られます');
  };
  // 何枚かを続けて出す。とちゅうでやめたら false
  P._tutTalk = async function (list, last) {
    for (var i = 0; i < list.length; i++) {
      var s = Array.isArray(list[i]) ? list[i] : ['', list[i]];
      await show(this, s[0], s[1], true, i === list.length - 1 && last);
      if (this._tutSkip) return false;
    }
    return true;
  };
  P._showGuide = async function () {
    var st = this.state, p = st.players[st.currentPlayerIndex], m = this._tutMonth(), g = this;
    this._tutButtons();
    if (!this._pupil(p)) return;
    var seen = st.tut.seen, once = function (k) { if (seen[k]) return false; return seen[k] = 1; }, free = function (at, t) { if (g.phase === 'command' && g._tutOn()) show(g, at, t, false); };
    // 月の札や「◯◯の番！」の帯が消えてから話す（最長4秒待つ）
    if (!seen[m ? 'm' + m : 'end']) {
      this._tutWait = true; hide(); box.className = 'coach waiting';      // 待つ間は、ボタンを押せないようにする
      for (var w = 0; w < 40 && document.querySelector('.mcard, .tband'); w++) await new Promise(function (r) { setTimeout(r, 100); });
      this._tutWait = false; if (!cur) box.className = 'coach';
      if (this.state !== st || this.phase !== 'command' || !this._pupil(p)) return;
    }
    if (m === 1 && once('m1')) { if (await this._tutTalk([['.hud-center', TXT.dest]])) free('#btn-roll-dice', TXT.dice); }
    else if (m === 2 && once('m2')) { if (await this._tutTalk([['#btn-use-card', TXT.card], ['.side-tabs, .m-chat', TXT.side]])) free('#action-panel', TXT.free); }
    else if (m === 3 && once('m3')) { if (await this._tutTalk(TXT.june)) free('#action-panel', TXT.free2); }
    else if (!m && once('end')) await this._tutTalk(TXT.end, K ? 'はーい！' : '卒業！');
  };
  // ボタンが押されて番が進んだら、出しっぱなしの案内を消す
  var roll0 = P.rollAndMove, refresh0 = P._refreshMoveGuides, begin0 = P._beginTurn, arrive0 = P._arriveAtNode, over0 = P._handOver, enter0 = P._enterGameScreen;
  function soft() { if (cur && !cur.wait) hide(); }
  P.rollAndMove = function () { if (this._tutWait && this.phase === 'command') return;   // カードを使ったあとの動きは止めない
    soft(); return roll0.apply(this, arguments); };
  P._refreshMoveGuides = function () {
    refresh0.apply(this, arguments);
    var st = this.state;
    if (this.moveSession && this._pupil(st.players[st.currentPlayerIndex]) && !st.tut.seen.move) { st.tut.seen.move = 1; show(this, '#move-guide-bar', TXT.move, false); }
  };
  P._beginTurn = function () {
    soft();
    var st = this.state, p = st && st.players[st.currentPlayerIndex], r = begin0.apply(this, arguments);
    if (this._tutOn() && !p.isHuman && st.tut.seen.m1 && !st.tut.seen.com) { st.tut.seen.com = 1; show(this, '#turn-banner', TXT.com, false, '', 9000); }
    return r;
  };
  // はじめて止まるマスでは、何が起きるかを先に教える
  P._arriveAtNode = async function (p, node) {
    soft();
    if (this._pupil(p)) {
      var kind = node.id === this.state.destinationId ? 'goal' : node.type === 'station' ? 'station' : { plus: 'plus', minus: 'minus', card: 'card1', nice: 'card1' }[node.eff || node.type] || node.type, seen = this.state.tut.seen;
      if (TXT[kind] && !seen[kind]) { seen[kind] = 1; this.renderer.focusNode(node.id); await show(this, '', TXT[kind], true); }
    }
    return arrive0.apply(this, arguments);
  };
  var click0 = P._handleNodeClick;
  P._handleNodeClick = function (n) { if (this.phase === 'moving' && this.moveSession && (this.moveSession.reachable[n.id] || this.renderer.nextStepNodeIds.indexOf(n.id) !== -1)) soft(); return click0.apply(this, arguments); };
  P._handOver = function () { soft(); return over0.apply(this, arguments); };
  P._enterGameScreen = function () { hide(); this._tutSkip = false; enter0.apply(this, arguments); this._tutButtons(); };
  // チュートリアル中は、早いうちに到着まで体験できるよう、最初の目的地を近くする
  var pick0 = P._pickNewDestination;
  P._pickNewDestination = function (from, first) {
    if (first && !K && this._tutNext) {
      var c = ns.STATIONS.filter(function (s) { var d = ns.getDistance(from, s.id); return d >= 6 && d <= 9 && !s.isSea && !s.isAbroad && /^(那覇|南部|中部)$/.test(s.region) && s.id !== 'kudaka' && s.id !== 'tsuken'; });
      if (c.length) return c[Math.floor(Math.random() * c.length)].id;
    }
    return pick0.apply(this, arguments);
  };
  var news0 = P._worldNews;
  P._worldNews = async function () { if (!this._tutMonth()) return news0.apply(this, arguments); };

  // ---------- 始めるとき ----------
  var start0 = P.startNewGame, modal0 = P.showEventModal;
  P.startNewGame = function () {
    var on = document.querySelector('#tut-pick .on'), human = [0, 1, 2, 3].some(function (i) { return $('ptype-' + i).value === 'human'; });
    this._tutNext = !!on && on.dataset.tut === '1' && human;
    start0.apply(this, arguments);
    this.state.tut = this._tutNext ? { seen: {} } : null;
    this._tutNext = false;
    this._tutButtons();
  };
  P.showEventModal = function (o) {
    if (o.title === '沖縄いちの社長をめざせ！' && this._tutNext) return this._tutTalk(TXT.intro, TXT.start);
    return modal0.apply(this, arguments);
  };

  window.addEventListener('DOMContentLoaded', function () {
    box = document.createElement('div'); box.className = 'coach';
    box.innerHTML = '<div class="coach-hole"></div><div class="coach-box" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(box); hole = box.firstChild; body = box.lastChild;
    setInterval(place, 250); window.addEventListener('resize', place);
    if (K) $('tut-pick').firstElementChild.textContent = 'はじめの練習';
    $('tut-pick').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      ns.sound.click();
      this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    });
    // Space・Enter で「次へ」。うしろのサイコロが動かないように、ここで止める
    window.addEventListener('keydown', function (e) {
      if (!cur || !cur.wait || e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) { ns.sound.click(); hide(); }
    }, true);
  });
})(window.OkinawaBusTetsu);
