// 沖縄バス鉄 - こどもモードのルール（index.html?mode=kids のときだけ働く）。地図と文は kidsData.js、ふりがなは ruby.js
// ふつうのモードの仕組みをそのまま使い、むずかしいもの（貧乏神・買収・必殺技・高速料金・台風など）を外して、文を短くする
(function (ns) {
  if (!ns.KIDS) return;
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r100(v) { return Math.round(v / 100) * 100; }
  function no() {}
  async function noAsync() {}

  // ---------- 使わないものを空にする ----------
  ['_shake', '_react', '_banter', '_comUpgrade', '_syncRoutes', '_openRoute', '_monthTick'].forEach(function (k) { P[k] = no; });
  ['_binbouShow', '_triggerBinbougami', '_checkPassByBinbougami', '_comBig', '_lastBattle', '_finalAwards', '_worldNews', '_abroadGift', '_spotEvent', '_openRide', '_areaCheck'].forEach(function (k) { P[k] = noAsync; });
  P._comTrySkill = P._festEvent = async function () { return false; };
  P._tollDue = function () { return 0; };
  P._spurtMul = function () { return 1; };
  P.isLastSpurt = function () { return false; };
  P._checkTitles = function () { return []; };
  P._routeRow = P._festRow = function () { return ''; };
  P._travelMemory = function () { return ''; };
  ns.areaHtml = function () { return ''; };
  ns.areaMul = function () { return 1; };
  ns.canBuyout = function () { return false; };
  ns.projectAt = function () { return undefined; };
  ns.PROJECTS = []; ns.SPOTS = {}; ns.FEST.length = 0;
  ns.REGIONS = ['那覇', '南部', '中部', '北部', 'やんばる', '北部離島'];
  ns.readMs = function (t) { return 1500 + String(t || '').length * 190; };   // 読む時間を長めに

  // ---------- マス・駅・人の名前 ----------
  ns.NODES.forEach(function (n) {
    if (n.type === 'shop' || n.type === 'nice') n.type = 'card';
    if (n.type !== 'station' && n.type !== 'peace') { n.name = { plus: 'プラスのマス', minus: 'マイナスのマス', card: 'カードのマス', event: 'クイズのマス', sea: '海のマス' }[n.type] || 'マス'; n.shortName = n.name; }
  });
  ns.CHARACTERS.forEach(function (c) { c.defaultName = c.defaultName.replace('社長', ''); c.bio = ''; });

  // ---------- カードは6種類だけ ----------
  var C = {
    kyuko: ['急行バスカード', 'サイコロを2個ふれるよ。'], tokkyu: ['特急バスカード', 'サイコロを3個ふれるよ。'],
    yuirail_13: ['ゆいレールカード', '1〜3マスのうち、好きな数だけ進めるよ。'], freepass: ['フリーパス', '1〜6マスのうち、好きな数だけ進めるよ。'],
    uchina_discount: ['半額カード', '次に止まった駅のお店が、全部半額になるよ。'], bonus_money: ['ごほうびカード', 'お金がもらえるよ。']
  };
  Object.keys(C).forEach(function (k) { ns.CARDS[k].name = C[k][0]; ns.CARDS[k].desc = C[k][1]; });
  ns.CARD_POOL_NORMAL = ['kyuko', 'kyuko', 'kyuko', 'tokkyu', 'tokkyu', 'yuirail_13', 'yuirail_13', 'freepass', 'uchina_discount', 'bonus_money'];
  ns.CARD_POOL_NICE = ['tokkyu', 'freepass', 'freepass', 'uchina_discount'];

  // ---------- セリフ（短く、やさしく） ----------
  var L = {
    turn: [['ガオー！ ぼくの番だ！', 'まっすぐ行くぞ！'], ['わたしの番！ 走るよ！', 'びゅーんと行くよ！'], ['ぼくの番だね〜。', 'のんびり行こう〜。'], ['さて、行こうかの。', 'ゆっくり、ゆっくり。']],
    near: [['目的地は、もうすぐだ！'], ['あと少し！ 走るよ！'], ['もうすぐだね〜。'], ['もう見えてきたぞ。']],
    goal: [['やったぞ！ ガオー！'], ['一番乗り！ やったー！'], ['着いた〜。うれしいな〜。'], ['ほっほっ。着いたぞ。']],
    goalLose: [['次は、ぼくだ！'], ['くやしい！ 次はまけない！'], ['おめでとう〜。'], ['見事じゃ。']],
    plus: [['やったー！'], ['ラッキー！'], ['うれしいな〜。'], ['ありがたいのう。']], minus: [['うわー！'], ['しまった！'], ['あらら〜。'], ['おやおや。']],
    mono: [['ここは、ぼくの町だ！'], ['全部買っちゃった！'], ['全部そろったよ〜。'], ['全部そろったのう。']], buy: [['いいお店だ！'], ['これ、買った！'], ['おいしそう〜。'], ['よい買い物じゃ。']],
    win: [['優勝だ！ ガオー！'], ['わたしが一番！'], ['優勝しちゃった〜。'], ['みんな、ありがとう。']], lose: [['楽しかったぞ！'], ['また遊ぼうね！'], ['楽しかった〜。'], ['よい旅じゃった。']]
  };
  ns.lineOf = function (p, key) { return pick((L[key] || L.turn)[p.id]); };
  P._turnLine = function (p) { return ns.getDistance(p.nodeId, this.state.destinationId) <= 6 ? 'near' : 'turn'; };

  // ---------- 季節の文 ----------
  var M = { 4: '海開きの季節', 5: 'ハーリーのお祭り', 6: '雨の季節', 7: '夏が来た！', 8: 'エイサーの季節', 9: '台風に気をつけよう', 10: '大綱挽のお祭り', 11: 'すずしくなってきた', 12: '冬が来た', 1: '桜がさく季節', 2: '野球のキャンプ', 3: 'もうすぐ1年のまとめ' };
  Object.keys(M).forEach(function (m) { var o = ns.MONTH_INFO[m]; o.note = M[m]; o.plusMul = o.minusMul = 1; if (o.season === '梅雨') o.season = '雨'; });

  // ---------- 目的地は近め、ごほうびはどこも同じ ----------
  P._pickNewDestination = function (from, first) {
    var ps = !first && this.state ? this.state.players : [], c = [];
    [[7, first ? 11 : 16, 5], [5, 20, 3], [2, 60, 0]].some(function (q) {
      c = ns.STATIONS.filter(function (s) { var d = ns.getDistance(from, s.id); return d >= q[0] && d <= q[1] && !(first && s.isSea) && ps.every(function (p) { return ns.getDistance(p.nodeId, s.id) >= q[2]; }); });
      return c.length;
    });
    return pick(c).id;
  };
  P._getGoalBonus = function () { return 8000 * (1 + ((this.state ? this.state.year : 1) - 1) * 0.5); };

  // ---------- 貧乏神のデータはいつも空にし、知らせも出さない ----------
  var hud0 = P.updateHUD, log0 = P.addLog, ens0 = P._ensureState;
  P.updateHUD = function () { if (this.state) this.state.binbougami.holderId = null; return hud0.apply(this, arguments); };
  P.addLog = function (m, k) { if (/バトル開幕/.test(m)) m = '🚌 沖縄バスの旅、スタート！'; if (!/貧乏神|キジムナー/.test(m)) log0.call(this, m, k); };
  P._ensureState = function () {
    this.state.routes = this.state.routes || {};
    this.state.difficulty = 'easy';
    ens0.call(this);
    this.state.players.forEach(function (p) { ns.REGIONS.forEach(function (r) { p.regions[r] = 1; }); p.gauge = 0; });
  };

  // ---------- マス ----------
  var GOOD = ['道でシーサーにほめられた', 'バスがお客さんでいっぱい', 'マンゴーがたくさんとれた', 'おばあが、おこづかいをくれた', '海でゴミ拾いをした', 'サーターアンダギーが大人気', '三線をひいたら、拍手をもらった', 'お祭りを手伝った'];
  var BAD = ['急な雨で、かさを買った', 'アイスを食べすぎた', 'ぼうしが風で飛んだ', 'バスのタイヤがパンクした', '道にまよって遠回りした', 'おみやげを買いすぎた'];
  var SEA = ['イルカの群れに会えた', '大きな魚がつれた', 'きれいな貝を見つけた'];
  async function money(g, p, node, v, why) {
    var ok = v > 0;
    await g._slot(p, Math.abs(v), ok, ok ? '🔵 お金がふえた' : '🔴 お金がへった', why);
    p.money += v;
    g.renderer.addFloatingText(node.x, node.y, (ok ? '+' : '-') + yen(Math.abs(v)), ok ? '#40c4ff' : '#ff5252');
    g.addLog((ok ? '🔵 ' : '🔴 ') + p.name + '：' + why + '。' + (ok ? '＋' : '−') + yen(Math.abs(v)), ok ? 'good' : 'bad');
    g.updateHUD();
    await g._delay(500);
  }
  P._handlePlusNode = function (p, n) { return money(this, p, n, r100((1000 + Math.random() * 1500) * this._eco()), pick(GOOD)); };
  P._handleMinusNode = function (p, n) { return money(this, p, n, -r100((400 + Math.random() * 900) * this._eco()), pick(BAD)); };
  P.seaEvent = function (p, n) { return money(this, p, n, r100((1000 + Math.random() * 1500) * this._eco()), pick(SEA)); };
  // イベントのマスは、全部クイズ
  var quiz0 = P.playQuiz;
  P.playQuiz = function (p, n) { if (!this._qz || !this._qz.length) this._qz = ns.KIDS_QUIZ.slice().sort(function () { return Math.random() - 0.5; }); return quiz0.call(this, p, n); };
  P._happening = P._duel = P._lucky = function (p) { return this.playQuiz(p, ns.NODE_MAP[p.nodeId]); };

  // ---------- コンピュータの番 ----------
  P._runComTurn = async function (p) {
    var d = ns.AI.decideCardAction(this.state, p);
    if (d) return this._executeCard(p, d.cardIndex, d);
    await this.rollAndMove(1);
  };

  // ---------- お店を買う画面 ----------
  function shopRows(g, node, p) {
    var st = g.state, half = p && p.discountActive ? 0.5 : 1;
    return node.properties.map(function (q) {
      var o = st.ownership[q.id], cost = Math.floor(q.price * half);
      return '<div class="prop-row"><div class="prop-icon">' + q.icon + '</div><div class="prop-info"><div class="prop-name">' + q.name + '</div><div class="prop-meta">毎年 <strong>＋' + yen(Math.round(q.price * q.rate / 100)) + '</strong> もらえる</div></div><div class="prop-action">' +
        (o !== undefined && o !== null ? '<span class="owner-pill" style="background:' + ns.CHARACTERS[o].color + '">' + st.players[o].name + 'のお店</span>'
          : !p ? '<span class="tt-free">' + yen(cost) + '</span>' : '<button class="btn-buy-prop" data-buy="' + q.id + '"' + (p.money < cost ? ' disabled' : '') + '>' + (p.money < cost ? 'お金が足りない' : '買う') + '<br><small>' + yen(cost) + '</small></button>') + '</div></div>';
    }).join('');
  }
  function shopHead(n, badge) { return '<div class="modal-header station-header"><div class="modal-badge">' + badge + '</div><h2>' + n.name + '</h2><p class="station-trivia">' + n.trivia + '</p></div>'; }
  P._openPropertyBuyModal = function (p, node) {
    var self = this;
    return new Promise(function (resolve) {
      (function render() {
        self._showRawModal(shopHead(node, '🚌 駅に着いたよ') + '<div class="modal-body"><div class="wallet-bar">💰 持っているお金：<strong>' + yen(p.money) + '</strong>' + (p.discountActive ? ' <span class="badge-half">今だけ半額！</span>' : '') + '</div><div class="prop-list">' + shopRows(self, node, p) + '</div>' +
          '<p class="sub-note">' + (ns.isStationMonopolizedBy(self.state, node.id, p.id) ? '👑 全部買ったね！ もらえるお金が2倍になるよ。' : '💡 この駅のお店を全部買うと、もらえるお金が2倍！') + '</p></div><div class="modal-footer"><button class="btn-primary" id="btn-close-station">買い物を終わる</button></div>');
        self.el.modalBox.querySelectorAll('[data-buy]').forEach(function (b) {
          b.addEventListener('click', function () {
            var q = ns.PROPERTY_MAP[b.dataset.buy], cost = Math.floor(q.price * (p.discountActive ? 0.5 : 1));
            if (p.money < cost || self.state.ownership[q.id] !== undefined) return;
            p.money -= cost; self.state.ownership[q.id] = p.id; p._bought = true;
            ns.sound.buy();
            self.addLog('🏢 ' + p.name + 'が「' + q.name + '」を買った', 'good');
            if (ns.isStationMonopolizedBy(self.state, node.id, p.id)) { ns.sound.monopoly(); self.renderer.addConfetti(node.x, node.y, 55); self.addLog('👑 ' + p.name + 'が、' + node.name + 'のお店を全部買った！', 'goal'); self._monoShow(p, node); }
            self.updateHUD(); render();
          });
        });
        document.getElementById('btn-close-station').addEventListener('click', function () {
          ns.sound.click();
          if (p._bought) p.discountActive = false;
          delete p._bought;
          self._closeModal(); resolve();
        });
      })();
    });
  };
  P._showStationPreviewModal = function (n) {
    var self = this;
    this._showRawModal(shopHead(n, '🚌 駅のお店') + '<div class="modal-body"><div class="prop-list">' + shopRows(this, n) + '</div></div><div class="modal-footer"><button class="btn-primary" id="btn-x">閉じる</button></div>');
    document.getElementById('btn-x').addEventListener('click', function () { ns.sound.click(); self._closeModal(); });
  };

  // ---------- 右の欄・スタンプ帳 ----------
  function peaceN(p) { return ns.peaceCountOf(p); }
  P._peaceRow = function (p) { return '<div class="ms-row">' + ns.icon('cho', 20) + ' 島の記憶 <strong>' + peaceN(p) + '</strong> / ' + ns.MEM_IDS.length + '</div>'; };
  function stamps(has, now) {
    return ns.REGIONS.map(function (r) {
      var l = ns.STATIONS.filter(function (s) { return s.region === r; }), c = l.filter(function (s) { return has[s.id]; }).length;
      return l.length ? '<h3 class="section-sub">' + r + '　' + c + '/' + l.length + (c === l.length ? ' 🏅' : '') + '</h3><div class="stamps">' + l.map(function (s) { return '<div class="stamp' + (has[s.id] ? ' on' : '') + (now && now[s.id] ? ' now' : '') + '">' + (has[s.id] ? s.properties[0].icon : '？') + '<span>' + s.name + '</span></div>'; }).join('') + '</div>' : '';
    }).join('');
  }
  function num(has) { return ns.STATIONS.filter(function (s) { return has[s.id]; }).length + ' / ' + ns.STATIONS.length; }
  P.openRecordBook = function () { var r = this._getRec(); this._simpleModal('📔 駅を通るとスタンプがもらえるよ', 'スタンプ帳　' + num(r.st), stamps(r.st)); };
  P.openStampBook = function () {
    if (!this.state || this.el.modalBackdrop.classList.contains('open')) return;
    var cur = this.state.players[this.state.currentPlayerIndex], me = cur.isHuman ? cur : this.state.players.filter(function (p) { return p.isHuman || p.auto; })[0] || cur, all = Object.assign({}, this._getRec().st, me.stamps);
    this._simpleModal('📔 駅を通るとスタンプがもらえるよ', 'スタンプ帳　' + num(all), stamps(all, me.stamps));
  };

  // ---------- 島の記憶：読むとカードがもらえる ----------
  P._peaceReward = async function (p) {
    var c = peaceN(p), all = c === ns.MEM_IDS.length, id = pick(ns.CARD_POOL_NICE), got = p.cards.length < 8;
    ns.peaceCount = c;
    if (got) p.cards.push(id); else p.money += 2000;
    this.addLog('🦋 ' + p.name + 'の島の記憶が' + c + 'つになった', all ? 'goal' : 'info');
    this.updateHUD();
    if (p.isHuman) this.showToast('🦋 島の記憶 ' + c + 'つ目！ ' + (got ? ns.CARDS[id].name + 'をもらったよ' : yen(2000) + 'もらったよ'));
  };
  P._ireiNoHi = async function () {
    if ((this.state.done || {}).irei) return;
    this.addLog('🌺 6月23日は「慰霊の日」です', 'info');
    if (this._skipCom) return;      // 早送り中で見せられなかったときは、次の年に見せる
    this._once('irei');
    if (!this.state.players.some(function (p) { return p.isHuman; })) return;
    var on = ns.sound.bgmEnabled;
    if (on) ns.sound.stopBgm();
    await this._peacePanel('<div class="peace-head">' + ns.icon('ishiji', 96) + '<div><div class="peace-place">6月23日</div><h2>慰霊の日</h2></div></div><div class="peace-text"><p>1945年、沖縄で大きな戦争がありました。20万人より多くの人が、なくなりました。</p><p>6月23日は、その人たちのことを思う日です。沖縄の学校は休みになり、お昼の12時に、みんなで静かに目を閉じます。</p></div>', 'つづける');
    if (on) this._bgm();
  };
  var book0 = P.openPeaceBook;
  P.openPeaceBook = function () {
    book0.call(this);
    var b = this.el.modalBox, n = b.querySelector('.peace-note'), k = b.querySelector('.peace-kana');
    if (n) n.textContent = '読みたい所を、おしてみよう。';
    if (k) k.textContent = '沖縄の昔と今がわかる、' + ns.MEM_IDS.length + 'の場所';
  };

  // ---------- お祭り（ミニゲーム）だけ残す ----------
  P._triggerSeasonalEvent = async function () {
    var m = this.state.month;
    if (m === 5 && this._once('harii')) await this.playHarii();
    if (m === 6) await this._ireiNoHi();
    if (m === 8 && this._once('eisa')) await this.playEisa();
    if (m === 10 && this._once('tsuna')) await this.playTsunahiki();
    this.updateHUD();
  };

  // ---------- 1年のまとめと、最後の結果 ----------
  P._runAnnualSettlement = async function () {
    var st = this.state, last = st.year >= st.totalYears, rows;
    ns.sound.settlement();
    rows = st.players.map(function (p) { var v = ns.calcAnnualIncome(st, p.id).total; p.money += v; return [p, v]; });
    st.assetHistory.push({ label: st.year + '年目', values: st.players.map(function (p) { return ns.calcTotalAssets(st, p); }) });
    this.updateHUD();
    await this.showEventModal({ badge: '📊 ' + st.year + '年目のまとめ', title: 'お店からお金がとどいたよ！', body: '<div class="settle-list">' + rows.map(function (r) { return '<div class="settle-row"><img src="' + ns.CHARACTERS[r[0].id].avatar + '" class="mini-portrait" alt=""><div class="settle-info"><strong>' + r[0].name + '</strong><div class="settle-total"><strong>＋' + yen(r[1]) + '</strong></div></div></div>'; }).join('') + '</div>', buttonText: last ? '🏆 結果を見る' : (st.year + 1) + '年目へ' });
  };
  P._showFinalEnding = async function () {
    var st = this.state;
    this.phase = 'gameover';
    st.ended = true;
    ns.sound.goal();
    if (!st.watch) try { localStorage.removeItem('okinawa_bus_tetsu_save_v2_kids'); } catch (e) {}
    var rk = st.players.map(function (p) { return { player: p, total: ns.calcTotalAssets(st, p), props: Object.keys(st.ownership).filter(function (k) { return st.ownership[k] === p.id; }).length }; }).sort(function (a, b) { return b.total - a.total; });
    ns.sound.applause();
    await this._podium(rk);
    if (rk[0].player.isHuman) this._rec({ wins: 1 });
    await this.showEventModal({ badge: '🏆 結果発表', title: '優勝は ' + rk[0].player.name + '！', image: ns.CHARACTERS[rk[0].player.id].avatar,
      body: '<div class="ending-list">' + rk.map(function (r, i) { return '<div class="ending-row"><span class="ending-medal">' + ['🥇', '🥈', '🥉', '4位'][i] + '</span><img src="' + ns.CHARACTERS[r.player.id].avatar + '" class="mini-portrait" alt=""><div class="ending-info"><strong>' + r.player.name + '</strong><div>' + yen(r.total) + '　お店 ' + r.props + '件　ゴール ' + r.player.goalCount + '回　🦋 ' + peaceN(r.player) + 'つ</div></div></div>'; }).join('') + '</div><p class="sub-note">お金と、買ったお店のねだんを合わせた数だよ。</p>', buttonText: 'はじめの画面へ' });
    this._returnToTitle();
  };
  P.openAssetsModal = function () {
    var st = this.state;
    this._simpleModal('🏢 みんなのお店', '買ったお店を見よう', st.players.map(function (p) {
      var l = Object.keys(st.ownership).filter(function (k) { return st.ownership[k] === p.id; }).map(function (k) { return ns.PROPERTY_MAP[k]; });
      return '<div class="asset-block" style="border-left:5px solid ' + ns.CHARACTERS[p.id].color + '"><div class="asset-head"><img src="' + ns.CHARACTERS[p.id].avatar + '" class="mini-portrait" alt=""><div><strong>' + p.name + '</strong><div class="sub-note">持っているお金：' + yen(p.money) + '</div></div></div><div class="asset-chips">' + (l.map(function (q) { return '<span class="asset-chip">' + q.icon + ' ' + q.name + '</span>'; }).join('') || '<span class="sub-note">お店は、まだないよ</span>') + '</div></div>';
    }).join(''));
  };

  // ---------- 始まりの画面と、あそびかた ----------
  var modal0 = P.showEventModal;
  P.showEventModal = function (o) {
    if (o.title === '沖縄いちの社長をめざせ！') o = Object.assign({}, o, { badge: 'めんそーれ！', title: '沖縄バスの旅へ、出発！', body: '<p>🎲 サイコロをふって、<strong>目的地</strong>へ行こう。<br>一番に着くと、<strong>ごほうび</strong>がもらえるよ。</p><p>🏢 お店を買うと、毎年お金がもらえるよ。<br>最後に、一番お金持ちの人が勝ち！</p>', buttonText: '目的地を決めよう' });
    return modal0.call(this, o);
  };
  P.showHelpModal = function () {
    this._simpleModal('📖 あそびかた', '遊び方', '<div class="help-body kids-help">' + [
      ['🎲', '自分の番になったら、サイコロをふろう。'], ['👆', '光っているマスか、下のボタンをおすと、進むよ。'], ['🎯', '目的地に一番に着くと、ごほうびがもらえるよ。'],
      ['🏢', '駅では、お店が買えるよ。毎年3月に、お店からお金がとどくよ。'], ['🃏', 'カードを使うと、遠くまで進めるよ。'],
      ['🔵', 'お金がふえるマス'], ['🔴', 'お金がへるマス'], ['🟡', 'カードがもらえるマス'], ['🟠', 'クイズのマス'], ['🦋', '島の記憶。沖縄の昔と今がわかるよ。'], ['🗣️', 'はじめての駅で、しまくとぅば（沖縄の言葉）を1つ覚えるよ。スタンプ帳で見られるよ。']
    ].map(function (r) { return '<p><i>' + r[0] + '</i><span>' + r[1] + '</span></p>'; }).join('') + '</div>');
  };
  window.addEventListener('DOMContentLoaded', function () {
    var $ = function (id) { return document.getElementById(id); }, g = ns.game;
    document.body.classList.add('kids');
    document.title = '沖縄バス鉄 こどもモード';
    document.querySelector('.title-subtitle').textContent = 'こどもモード';
    document.querySelector('.title-setup summary').textContent = '長さ・人数をかえる';
    $('years-select').innerHTML = '<option value="1" selected>1ねん（みじかい）</option><option value="2">2ねん（ながい）</option><option value="free">自分で決める</option>';
    $('years-select').parentNode.firstChild.textContent = '長さ ';
    $('diff-select').value = 'easy';
    g._checkSavedGame();
    // 名前の変わった社長で、設定の欄を作り直す
    g._renderTitleSetup();
    document.querySelector('.map-legend').innerHTML = '<span><i class="dot dot-station"></i>駅（お店）</span><span><i class="dot dot-plus"></i>ふえる</span><span><i class="dot dot-minus"></i>へる</span><span><i class="dot dot-card"></i>カード</span><span><i class="dot dot-event"></i>クイズ</span><span>' + ns.icon('cho', 22) + '島の記憶</span>';
  });
})(window.OkinawaBusTetsu);
