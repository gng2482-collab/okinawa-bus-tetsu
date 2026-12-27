// 沖縄バス鉄 - しまくとぅば集め。はじめて止まった駅で、その地域の言葉を1つ覚える。覚えた言葉は図鑑に残る（スタンプ帳と同じ）
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r100(v) { return Math.round(v / 100) * 100; }
  function near3(m) { return /きれい|美し/.test(m) ? 'きれい' : m.slice(0, 3); }   // 意味が近すぎる答えを、クイズの中でならべない

  // ---------- 言葉のグループ：[名前, どこの言葉か] ----------
  var G = ns.KOTO_GROUPS = {
    shuri: ['那覇・首里', '那覇・首里の言葉とことわざ'], naka: ['沖縄本島の中南部', '中南部の言葉'], kuni: ['沖縄本島の北部', '北部の言葉（久志）'],
    miya: ['宮古島', '宮古の言葉（平良）'], yae: ['石垣島・八重山', '八重山の言葉（石垣）'], yon: ['与那国島', '与那国の言葉（祖納）'],
    ama: ['奄美大島', '奄美大島の言葉'], kik: ['喜界島', '喜界島の言葉'], tok: ['徳之島', '徳之島の言葉'], oki: ['沖永良部島', '沖永良部島の言葉'], yor: ['与論島', '与論島の言葉']
  };
  // 言葉=意味。表記は資料のとおり（出典は SRC）
  var W = {
    shuri: 'ちゅーうがなびら=こんにちは|くわっちーさびら=いただきます|くわっちーさびたん=ごちそうさま|ちばりよー=がんばれよ|てぃーだ=太陽|がちまやー=食いしんぼう|ぬちどぅたから=命こそ宝|いちゃりばちょーでー=一度会えば、みんな兄弟|ゆいまーる=助け合い|まくとぅそーけー なんくるないさ=正しいことをしていれば、なんとかなる',
    naka: 'めんそーれー=いらっしゃい|にふぇーでーびる=ありがとう|はいさい=こんにちは（男の人が使う）|はいたい=こんにちは（女の人が使う）|まーさんやー=おいしいね|ちゅらさん=きれい|ちむぢゅらさん=心が清らか|ちむわさわさー=胸さわぎ、心がうきたつこと|はまてぃ=がんばって|わらび=子ども|てーしち=大切|まやー=ネコ|ふぃーじゃー=ヤギ|はーべーるー=チョウ|ちんなん=カタツムリ|たまなー=キャベツ|ちれーくに=島にんじん',
    kuni: 'もーいそーれー=いらっしゃい|にふぇーどー=ありがとう|くゎっき さーやー=いただきます|いかー=行こう|あすわー=遊ぼう|まーはむん=おいしいもの|きむぢゅらはん=心が清らか|どぅし=友だち|あんまー=お母さん|あがいてぃだ=のぼる太陽|ちゅらふぁな=きれいな花|がじまる=ガジュマル|あけどぅ=トンボ|ぴーじゃー=ヤギ',
    miya: 'んみゃーち=いらっしゃい|たんでぃがーたんでぃ=ありがとうございました|ふぁっとー=いただきます|ぎぅばり=がんばって|んまーんまやー=おいしいね|かぎとぅくる=美しい景色|あつぁやー=明日ね|ぴんざ=ヤギ|んーな=カタツムリ|ばそーないぅ=バナナ|がざまぎー=ガジュマル',
    yae: 'おーりとーり=いらっしゃい|にふぁいゆー=ありがとうございました|くよーんなーらー=こんにちは|ぎばり=がんばって|んまさーそーらー=おいしいね|かなさーる=かわいい|あさば=遊ぼう|うーる=サンゴ|ぴびじゃ=ヤギ|かけーず=トンボ|つだみ=カタツムリ',
    yon: 'すんでぃさー=いらっしゃい|ふがらさ=ありがとう|んさいわるかや=こんにちは|いでぃんでぃび=がんばって|あびゃんどー=美しいよ|どぅなん=与那国|ひびだ=ヤギ|んだみ=カタツムリ',
    ama: 'ありがっさまありょうた=ありがとうございます|きゅうや うがみんしょうら=こんにちは|いもーりんしょちぃ=ようこそ',
    kik: 'うふくんでーた=ありがとうございます|ゆーうもーゆーた=ようこそ', tok: 'おぼらだれん=ありがとうございます|きゅーがめら=こんにちは|ゆーもーれたや=ようこそ',
    oki: 'みへでぃろ=ありがとうございます|ふがみやぶらー=こんにちは|めんしょーり=ようこそ', yor: 'とーとぅがなし=ありがとうございます|ふがみゃーびらん=こんにちは|うゎーちたばーり=ようこそ'
  };
  var SRC = [['沖縄県教育委員会「しまくとぅば読本」', 'https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/011/776/tokuhonchup86-124.pdf'], ['沖縄県 こどもページ「しまくとぅば教室」', 'https://www.pref.okinawa.jp/kyoiku/kodomo/1002688/1002689/1002690.html'],
    ['鹿児島県 大島支庁「方言で知る奄美のあいさつ」', 'https://www.pref.kagoshima.jp/aq01/chiiki/oshima/kyoiku/oosimatikuhougennnohi.html']];
  var ALL = ns.KOTOBA = [];
  Object.keys(W).forEach(function (g) { W[g].split('|').forEach(function (s) { var q = s.split('='); ALL.push({ id: g + ':' + q[0], g: g, w: q[0], m: q[1] }); }); });
  // 駅 → グループ
  var BY = { '那覇': 'shuri', '慶良間・久米': 'shuri', '大東': 'shuri', '南部': 'naka', '中部': 'naka', '北部': 'kuni', 'やんばる': 'kuni', '北部離島': 'kuni', '宮古': 'miya', '八重山': 'yae', '奄美': 'ama' };
  var ONE = { yonaguni_airport: 'yon', kubura: 'yon', yon_sonai: 'yon', yon_tategami: 'yon', am_yoron: 'yor', am_yuri: 'yor', am_wadomari: 'oki', am_shoryu: 'oki', am_kametsu: 'tok', am_inutabu: 'tok', am_kikai: 'kik' };
  ns.kotoGroup = function (n) { return n.type === 'station' ? ONE[n.id] || BY[n.region] || null : null; };
  // いまの遊び方で行ける駅の言葉（こどもモードは本島だけ）
  function list() { var ok = {}; ns.STATIONS.forEach(function (s) { ok[ns.kotoGroup(s)] = 1; }); return ALL.filter(function (k) { return ok[k.g]; }); }
  function has(r) { return r.koto || {}; }
  ns.kotoCount = function (r) { return list().filter(function (k) { return has(r)[k.id]; }).length; };

  var rec0 = P._rec;
  P._rec = function (d) {
    rec0.call(this, d);
    if (!d.koto) return;
    var r = this._getRec();
    (r.koto = r.koto || {})[d.koto] = 1;
    try { localStorage.setItem('okinawa_bus_tetsu_record', JSON.stringify(r)); } catch (e) {}
  };

  // ---------- 駅に着いたとき：新しい言葉か、クイズ。どちらも、駅の画面の中に出す（画面はふやさない） ----------
  P._kotoMake = function (p, node) {
    var g = ns.kotoGroup(node), r = this._getRec(), h = has(r), seen = p.koto = p.koto || {}, rest;
    if (!g) return null;
    rest = ALL.filter(function (k) { return k.g === g && !h[k.id]; });
    if (rest.length && !seen[node.id]) {
      var k = rest[0], n, gift = '', all;
      seen[node.id] = 1;
      this._rec({ koto: k.id });
      n = ns.kotoCount(this._getRec()); all = rest.length === 1;
      this.addLog('🗣️ ' + p.name + 'が「' + k.w + '」を覚えた（' + k.m + '）', 'good');
      if (all) { var v = r100(5000 * this._eco()); p.money += v; gift = G[g][0] + 'の言葉が全部そろった！ ＋' + yen(v); }
      else if (n % 5 === 0) {
        if (p.cards.length < 8) { var c = pick(ns.CARD_POOL_NICE); p.cards.push(c); gift = n + '語おぼえた ごほうびに、' + ns.CARDS[c].name; }
        else { var w = r100(2000 * this._eco()); p.money += w; gift = n + '語おぼえた ごほうびに、＋' + yen(w); }
      }
      if (gift) this.addLog('📖 ' + p.name + '：' + gift, 'goal');
      ns.sound.stamp();
      this.updateHUD();
      return { k: k, n: n, gift: gift };
    }
    var known = list().filter(function (x) { return h[x.id]; }), near = known.filter(function (x) { return x.g === g; }), q, ch = {};
    if (known.length < 4) return null;
    q = pick(near.length && Math.random() < 0.6 ? near : known);
    ch[q.m] = 1;
    ALL.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (x) { if (Object.keys(ch).length < 3 && Object.keys(ch).every(function (m) { return near3(m) !== near3(x.m); })) ch[x.m] = 1; });
    return { quiz: q, ch: Object.keys(ch).sort(function () { return Math.random() - 0.5; }), p: p };
  };
  function strip(t) {
    if (t.k) { var c = t.shown ? '' : ' pop'; t.shown = 1; return '<div class="koto-s' + c + '"><b class="ks-h">🗣️ しまくとぅばを覚えた！　<small>図鑑 ' + t.n + '語</small></b><div class="ks-w"><strong>' + t.k.w + '</strong><span>' + t.k.m + '</span></div><small class="ks-p">' + G[t.k.g][1] + '</small>' + (t.gift ? '<em>🎁 ' + t.gift + '</em>' : '') + '</div>'; }
    var q = t.quiz;
    var a = t.shown ? '' : ' pop'; t.shown = 1;
    return '<div class="koto-s' + a + '"><b class="ks-h">❓ 「' + q.w + '」の意味は？　<small>' + G[q.g][1] + '</small></b><div class="ks-q">' + t.ch.map(function (c, i) {
      return '<button data-kq="' + i + '" class="' + (t.ans === undefined ? '' : c === q.m ? 'q-ok' : t.ans === i ? 'q-ng' : '') + '"' + (t.ans === undefined ? '' : ' disabled') + '>' + c + '</button>';
    }).join('') + '</div>' + (t.ans === undefined ? '' : '<em>' + (t.good ? '⭕ 正解！ ＋' + yen(t.v) : '「' + q.w + '」は「' + q.m + '」だよ') + '</em>') + '</div>';
  }
  P._kotoBind = function () {
    var self = this, t = this._kt, box = this.el.modalBox.querySelector('.koto-s');
    if (!t || !t.quiz || !box || t.ans !== undefined) return;
    box.querySelectorAll('[data-kq]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (t.ans !== undefined) return;
        t.ans = +b.dataset.kq; t.good = t.ch[t.ans] === t.quiz.m;
        if (t.good) {
          t.v = r100(1200 * self._eco() * (ns.eraQuiz ? ns.eraQuiz(self.state) : 1)); t.p.money += t.v; ns.sound.goal();
          self.addLog('🗣️ ' + t.p.name + 'は、しまくとぅばクイズに正解！ ＋' + yen(t.v), 'good');
          var m = self.el.modalBox.querySelector('.wallet-bar strong');
          if (m) m.textContent = yen(t.p.money);
          self.updateHUD();
        } else ns.sound.minus();
        box.outerHTML = strip(t);
      });
    });
  };

  var raw0 = P._showRawModal;
  P._showRawModal = function (html) {
    raw0.call(this, html);
    var h = this._stripNode && this.el.modalBox.querySelector('.station-header'), s;
    if (!h) return;
    s = (this._kt ? strip(this._kt) : '') + (ns.townHtml ? ns.townHtml(this.state, this._stripNode) : '');
    if (s) this.el.modalBox.querySelector('.modal-body').insertAdjacentHTML('afterbegin', s);
    this._kotoBind();
  };
  var arrive0 = P._handleStationArrive;
  P._handleStationArrive = async function (p, node) {
    if (!p.isHuman) return arrive0.call(this, p, node);
    this._kt = this._kotoMake(p, node); this._stripNode = node;
    try { await arrive0.call(this, p, node); } finally { this._kt = this._stripNode = null; }
  };
  var prev0 = P._showStationPreviewModal;
  P._showStationPreviewModal = function (n) { if (!this._stripNode) { this._stripNode = n; try { return prev0.apply(this, arguments); } finally { this._stripNode = null; } } return prev0.apply(this, arguments); };

  // ---------- 図鑑：スタンプ帳の中で切りかえる ----------
  function book(r) {
    var h = has(r), l = list(), gs = Object.keys(G).filter(function (g) { return l.some(function (k) { return k.g === g; }); });
    return '<p class="sub-note">はじめての駅に止まると、その地域の言葉を1つ覚えます。言葉は、島や集落によってちがいます。ここにあるのは、その1つの例です。</p>' + gs.map(function (g) {
      var a = l.filter(function (k) { return k.g === g; }), c = a.filter(function (k) { return h[k.id]; }).length;
      return '<h3 class="section-sub">' + G[g][1] + '　' + c + '/' + a.length + (c === a.length ? ' 🏅' : '') + '</h3><div class="kotos">' + a.map(function (k) {
        return h[k.id] ? '<div class="koto on"><b>' + k.w + '</b><span>' + k.m + '</span></div>' : '<div class="koto"><b>？</b></div>';
      }).join('') + '</div>';
    }).join('') + '<p class="sub-note">' + (ns.KIDS ? '9月18日は「しまくとぅばの日」です。' : '9月18日は「しまくとぅばの日」。沖縄の島々の言葉は、2009年にユネスコが「消滅の危機にある」とした言葉です。') + '</p><p class="sub-note peace-src">出典：' + SRC.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>'; }).join('、') + 'ほか</p>';
  }
  P._bookTabs = function () {
    var self = this, body = this.el.modalBox.querySelector('.modal-body'), r = this._getRec();
    if (!body) return;
    var a = document.createElement('div'), b = document.createElement('div'), t = document.createElement('div');
    while (body.firstChild) a.appendChild(body.firstChild);
    b.hidden = true; b.innerHTML = book(r);
    t.className = 'book-tabs';
    t.innerHTML = '<button class="on">📔 スタンプ</button><button>🗣️ しまくとぅば <small>' + ns.kotoCount(r) + '/' + list().length + '</small></button>';
    body.append(t, a, b);
    [].forEach.call(t.children, function (x, i) { x.addEventListener('click', function () { ns.sound.click(); a.hidden = i === 1; b.hidden = i === 0; t.children[0].classList.toggle('on', i === 0); t.children[1].classList.toggle('on', i === 1); body.scrollTop = 0; }); });
  };
  ['openRecordBook', 'openStampBook'].forEach(function (k) {
    var f = P[k];
    P[k] = function () { var was = this.el.modalBackdrop.classList.contains('open'); f.apply(this, arguments); if (!was && this.el.modalBackdrop.classList.contains('open')) this._bookTabs(); };
  });
  if (ns.TITLES) ns.TITLES.push(['koto20', '🗣️', 'しまくとぅば名人', 'しまくとぅばを20語覚える', function (p, st, r) { return p.isHuman && ns.kotoCount(r) >= 20; }]);
})(window.OkinawaBusTetsu);
