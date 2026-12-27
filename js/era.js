// 沖縄バス鉄 - 長い年数だけの楽しみ（10年以上のとき）。ふし目の年に、町が育ち、社長が代がわりし、新しい時代が始まる
(function (ns) {
  var P = ns.Game.prototype, R = ns.MapRenderer.prototype, yen = ns.formatMoney, K = ns.KIDS;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r100(v) { return Math.round(v / 100) * 100; }
  function T(a, k) { return K ? k : a; }

  // ふし目の間かく：30年以上は10年ごと、10〜29年は5年ごと、それより短いとなし
  ns.eraStep = function (st) { return st.totalYears >= 30 ? 10 : st.totalYears >= 10 ? 5 : 0; };
  function due(st) { var s = ns.eraStep(st); return s > 0 && st.year > 1 && (st.year - 1) % s === 0 && st.eraY !== st.year; }
  ns.nextEra = function (st) { var s = ns.eraStep(st), y; if (!s) return 0; y = st.year + s - (st.year - 1) % s; return y <= st.totalYears ? y : 0; };

  // ---------- 時代：次のふし目まで続く、みんなに同じ決まり ----------
  var ERAS = ns.ERAS = {
    tour: ['🏖️', '観光ブームの時代', '青いマスと海のマスでもらえるお金が2倍'], card: ['🃏', 'カードの時代', '毎年4月と10月に、全員がカードを1枚もらえる'], dice: ['🎲', '早足の時代', '毎年1月と7月は、全員のサイコロが1個ふえる'],
    shop: ['🏪', '商売はんじょうの時代', T('毎年の決算で、物件のもうけが1.5倍', '毎年3月に、お店からもらえるお金が1.5倍')], goal: ['🎯', '旅人の時代', T('目的地の援助金が1.5倍', '目的地に着いたときの、ごほうびが1.5倍')],
    yui: ['🤝', 'ゆいまーるの時代', T('毎年の決算で、1位がもうけの2割を4位に分ける', '毎年3月に、1位が4位に、お金を少し分ける')], quiz: ['🎓', '学びの時代', 'クイズのごほうびが3倍']
  };
  if (!K) { ERAS.fare = ['✈️', '空の旅の時代', '飛行機の運賃が半額']; ERAS.calm = ['🕊️', 'おだやかな時代', '貧乏神が、いたずらをしない']; }
  function era(st, k) { return !!st && st.era === k; }
  ns.eraQuiz = function (st) { return era(st, 'quiz') ? 3 : 1; };

  // ---------- 家訓：社長ごとに、代がわりのたびに1つ選ぶ。ずっと効いて、重ねられる（3つまで） ----------
  var KAKUN = ns.KAKUN = {
    goal: ['🎯', '一番をめざせ', T('目的地の援助金が 20%ふえる', '目的地に着いたときの、ごほうびがふえる')], shop: ['🏪', '店を大事に', T('物件のもうけが 10%ふえる', 'お店からもらえるお金がふえる')], card: ['🃏', 'そなえは大切', '毎年4月に、カードを1枚もらえる'],
    blue: ['🔵', '小さな幸せを大切に', '青いマスでもらえるお金が 50%ふえる'], dice: ['🎲', '思い立ったら すぐ動け', '毎年5月と11月は、サイコロが1個ふえる']
  };
  if (!K) KAKUN.gauge = ['⚡', '技をみがけ', '必殺技のゲージが、毎月1つ多くたまる'];
  function lv(p, k) { return p && p.kakun && p.kakun[k] || 0; }

  // ---------- 町：みんながよく止まった町が、ふし目に育つ ----------
  function town(id) { var a = (ns.AREA_OF || {})[id]; return a ? a.name : ns.NODE_MAP[id].region; }
  ns.townLv = function (st, id) { return st && st.town && st.town[town(id)] || 0; };
  ns.TOWN_UP = 0.15;
  ns.townHtml = function (st, node) {
    var l = ns.townLv(st, node.id);
    return l ? '<div class="town-s">🏘️ <b>' + town(node.id) + '</b> 町の大きさ <b class="tw">' + '■'.repeat(l) + '<i>' + '■'.repeat(5 - l) + '</i></b>　' + T('物件のもうけ', 'もらえるお金') + ' ＋' + Math.round(l * ns.TOWN_UP * 100) + '%</div>' : '';
  };
  var mul0 = ns.areaMul;
  ns.areaMul = function (st, id, pid) { return mul0(st, id, pid) * (1 + ns.TOWN_UP * ns.townLv(st, id)) * (era(st, 'shop') ? 1.5 : 1) * (1 + 0.1 * lv(st.players && st.players[pid], 'shop')); };
  var arrive0 = P._handleStationArrive;
  P._handleStationArrive = function (p, node) {
    if (ns.eraStep(this.state)) { var v = this.state.visits = this.state.visits || {}, k = town(node.id); v[k] = (v[k] || 0) + 1; }
    return arrive0.call(this, p, node);
  };

  // ---------- ふし目の年の4月 ----------
  var season0 = P._triggerSeasonalEvent;
  P._triggerSeasonalEvent = async function () {
    var st = this.state;
    if (st.month === 4 && due(st)) await this._newEra();
    if (st.month === 4) st.players.forEach(function (p) { for (var i = lv(p, 'card'); i > 0; i--) this._eraCard(p, '家訓'); }, this);
    if (era(st, 'card') && (st.month === 4 || st.month === 10)) { st.players.forEach(function (p) { this._eraCard(p); }, this); this.addLog('🃏 カードの時代：全員にカードが1枚とどいた', 'good'); }
    return season0.call(this);
  };
  P._eraCard = function (p, why) {
    if (p.cards.length >= 8) return;
    var c = pick(ns.CARD_POOL_NORMAL);
    p.cards.push(c);
    if (why) this.addLog('🃏 ' + p.name + 'に、家訓のおかげで【' + ns.CARDS[c].name + '】がとどいた', 'good');
  };
  var SHARE = [0, 0.1, 0.2, 0.3];   // ふし目のお祝い金：1位との差の何割か
  P._newEra = async function () {
    var st = this.state, step = ns.eraStep(st), self = this, tot, order, top, vis = st.visits || {}, grown, gifts, left, e;
    st.eraY = st.year;
    // 町が育つ
    st.town = st.town || {};
    grown = Object.keys(vis).filter(function (k) { return (st.town[k] || 0) < 5; }).sort(function (a, b) { return vis[b] - vis[a]; }).slice(0, K ? 2 : 5);
    grown.forEach(function (k) { st.town[k] = (st.town[k] || 0) + 1; });
    st.visits = {};
    // お祝い金
    tot = st.players.map(function (p) { return ns.calcTotalAssets(st, p); });
    order = st.players.slice().sort(function (a, b) { return tot[b.id] - tot[a.id]; });
    top = order[0];
    gifts = order.map(function (p, i) { var v = r100((tot[top.id] - tot[p.id]) * SHARE[i]); p.money += v; return [p, v]; });
    // 新しい時代（同じ時代は、全部出るまでくり返さない）
    st.eraUsed = st.eraUsed || [];
    left = Object.keys(ERAS).filter(function (k) { return st.eraUsed.indexOf(k) === -1; });
    if (!left.length) { st.eraUsed = [st.era]; left = Object.keys(ERAS).filter(function (k) { return k !== st.era; }); }
    st.era = pick(left); st.eraUsed.push(st.era); e = ERAS[st.era];
    ns.eraFare = st.era === 'fare';
    (st.eraLog = st.eraLog || []).push({ y: st.year, era: st.era, top: top.id });
    this.addLog('🎊 ' + st.year + '年目、' + step + '年のふし目！ ' + e[0] + '「' + e[1] + '」が始まった', 'goal');
    ns.sound.fanfare();
    this.updateHUD();
    await this.showEventModal({
      badge: '🎊 ' + step + '年のふし目', title: st.year + '年目　' + e[1] + 'へ', buttonText: 'つづける',
      body: '<div class="era-now"><i>' + e[0] + '</i><p><strong>' + e[1] + '</strong><br>' + e[2] + '<small>' + (ns.nextEra(st) ? ns.nextEra(st) - 1 + '年目まで' : 'さいごまで') + '続きます</small></p></div>' +
        (grown.length ? '<h3 class="section-sub">🏘️ みんながよく止まった町が、大きくなった</h3><div class="era-town">' + grown.map(function (k) { return '<span>' + k + '<b>' + '■'.repeat(st.town[k]) + '</b></span>'; }).join('') + '</div>' : '') +
        '<h3 class="section-sub">🎁 ふし目のお祝い金</h3><div class="era-gift">' + gifts.map(function (g, i) { return '<div><b>' + (i + 1) + '位</b><img src="' + ns.CHARACTERS[g[0].id].avatar + '" alt=""><span>' + g[0].name + '</span><strong>' + (i ? '＋' + yen(g[1]) : 'トップの名誉') + '</strong></div>'; }).join('') + '</div>'
    });
    // 代がわり
    for (var i = 0; i < 4; i++) {
      var p = st.players[i], ks = Object.keys(KAKUN).filter(function (k) { return lv(p, k) < 3; }).sort(function () { return Math.random() - 0.5; }).slice(0, 3), k;
      p.gen = (p.gen || 1) + 1; p.kakun = p.kakun || {};
      k = p.isHuman ? await this._askKakun(p, ks) : pick(ks);
      p.kakun[k] = lv(p, k) + 1;
      this.addLog('🎎 ' + p.name + 'は' + p.gen + '代目に！ 家訓は「' + KAKUN[k][1] + '」', 'info');
    }
    this.updateHUD();
  };
  P._askKakun = function (p, ks) {
    var self = this;
    return new Promise(function (res) {
      self._showRawModal('<div class="modal-header"><div class="modal-badge">🎎 代がわり</div><h2>' + p.gen + '代目 ' + p.name + 'の誕生！</h2></div><div class="modal-body"><div class="era-gen"><img src="' + ns.CHARACTERS[p.id].avatar + '" alt=""><p>お店もお金も、そのまま受けつぎます。<br><strong>新しい家訓を1つ選びましょう。</strong>ずっと効きます。</p></div><div class="choice-list">' +
        ks.map(function (k) { var q = KAKUN[k]; return '<button class="choice-btn" data-kk="' + k + '">' + q[0] + ' 「' + q[1] + '」' + (lv(p, k) ? ' <small>いま' + lv(p, k) + 'つ</small>' : '') + '<br><small>' + q[2] + '</small></button>'; }).join('') + '</div></div>');
      self.el.modalBox.querySelectorAll('[data-kk]').forEach(function (b) { b.addEventListener('click', function () { ns.sound.fanfare(); self._closeModal(); res(b.dataset.kk); }); });
    });
  };

  // ---------- 時代と家訓の効きめ ----------
  // 青いマス・海のマス・クイズ：もらえた分だけを、上のせする
  function more(name, rate, why) {
    var f = P[name];
    P[name] = async function (p, n) {
      var was = p.money, r = await f.apply(this, arguments), v = r100(Math.max(0, p.money - was) * rate(this.state, p));
      if (v > 0) { p.money += v; this.addLog('✨ ' + p.name + '：' + why(this.state) + 'さらに ＋' + yen(v), 'good'); if (n) this.renderer.addFloatingText(n.x, n.y, 'さらに +' + yen(v), '#ffd54f'); this.updateHUD(); }
      return r;
    };
  }
  function by(k, t) { return function (st) { return era(st, k) ? ERAS[k][1] + '！ ' : t; }; }
  more('_handlePlusNode', function (st, p) { return (era(st, 'tour') ? 1 : 0) + 0.5 * lv(p, 'blue'); }, by('tour', '家訓のおかげで、'));
  more('seaEvent', function (st) { return era(st, 'tour') ? 1 : 0; }, by('tour', ''));
  more('playQuiz', function (st) { return era(st, 'quiz') ? 2 : 0; }, by('quiz', ''));
  var bonus0 = P._getGoalBonus;
  P._getGoalBonus = function (d, p) { return r100(bonus0.call(this, d, p) * (era(this.state, 'goal') ? 1.5 : 1) * (1 + 0.2 * lv(p, 'goal'))); };
  var roll0 = P.rollAndMove;
  P.rollAndMove = function (n) {
    var st = this.state, m = st.month, p = st.players[st.currentPlayerIndex];
    return roll0.call(this, n + (era(st, 'dice') && (m === 1 || m === 7) ? 1 : 0) + (m === 5 || m === 11 ? lv(p, 'dice') : 0));
  };
  if (!K) {
    var turn0 = P._turnStart, fare0 = ns.pathFare, bin0 = P._triggerBinbougami;
    P._turnStart = function (p) { p.gauge = Math.min(6, (p.gauge || 0) + lv(p, 'gauge')); return turn0.call(this, p); };
    ns.pathFare = function (ids) { return fare0(ids) * (ns.eraFare ? 0.5 : 1); };
    P._triggerBinbougami = async function (p) { if (era(this.state, 'calm')) { this.addLog('🕊️ おだやかな時代：貧乏神は、のんびり昼寝をしている', 'info'); return; } return bin0.call(this, p); };
  }
  var settle0 = P._runAnnualSettlement;
  P._runAnnualSettlement = async function () {
    var st = this.state, inc = era(st, 'yui') ? st.players.map(function (p) { return ns.calcAnnualIncome(st, p.id).total; }) : null;
    await settle0.apply(this, arguments);
    if (!inc) return;
    var o = st.players.slice().sort(function (a, b) { return ns.calcTotalAssets(st, b) - ns.calcTotalAssets(st, a); }), v = r100(inc[o[0].id] * 0.2);
    if (v <= 0) return;
    o[0].money -= v; o[3].money += v;
    if (st.year < st.totalYears) this.addLog('🤝 ゆいまーる：' + o[0].name + 'が' + o[3].name + 'に ' + yen(v) + ' を分けた', 'good');   // 最後の年は、順位が分かってしまうので知らせない
    this.updateHUD();
  };
  var ens0 = P._ensureState;
  P._ensureState = function () { ens0.apply(this, arguments); ns.eraFare = era(this.state, 'fare'); };

  // ---------- 画面：いまの時代と、何代目か ----------
  var hud0 = P.updateHUD;
  P.updateHUD = function () {
    var r = hud0.apply(this, arguments), st = this.state, c;
    if (!st || !ns.eraStep(st)) return r;
    c = this.el.playersList.querySelectorAll('.pc-name');
    st.players.forEach(function (p, i) { if (p.gen > 1 && c[i]) c[i].insertAdjacentHTML('beforeend', '<span class="tag-gen">' + p.gen + '代目</span>'); });
    if (this.el.missionBox) this.el.missionBox.insertAdjacentHTML('beforeend', st.era ? '<div class="ms-row">' + ERAS[st.era][0] + ' <strong>' + ERAS[st.era][1] + '</strong><br><small>' + ERAS[st.era][2] + '</small></div>' : ns.nextEra(st) ? '<div class="ms-row"><small>🎊 ' + ns.nextEra(st) + '年目に、大きなふし目。よく止まった町が育ちます</small></div>' : '');
    return r;
  };
  // 最後に、あゆみをふり返る
  var end0 = P._showFinalEnding;
  P._showFinalEnding = async function () {
    var st = this.state, l = st.eraLog || [];
    if (l.length) await this.showEventModal({ badge: '📜 ' + st.totalYears + '年のあゆみ', title: 'いろいろな時代がありました', buttonText: '結果を見る', body: '<div class="era-log">' + l.map(function (x) { var c = ns.CHARACTERS[x.top]; return '<div><b>' + x.y + '年目</b><span>' + ERAS[x.era][0] + ' ' + ERAS[x.era][1] + '</span><em><img src="' + c.avatar + '" alt="">そのときの1位</em></div>'; }).join('') + '</div>' });
    return end0.apply(this, arguments);
  };

  // ---------- 地図：育った町の駅のうしろに、赤がわらの家と白い建物 ----------
  function house(c, x, y, w, h) {
    c.fillStyle = '#fffaf0'; c.fillRect(x - w / 2, y - h, w, h);
    c.fillStyle = '#c4553b'; c.beginPath(); c.moveTo(x - w / 2 - 2.5, y - h); c.lineTo(x - w / 2 + 2, y - h - 6); c.lineTo(x + w / 2 - 2, y - h - 6); c.lineTo(x + w / 2 + 2.5, y - h); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#6d4c41'; c.fillRect(x - 1.6, y - 6, 3.2, 6);
  }
  function tower(c, x, y, w, h, col) {
    c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h); c.strokeRect(x - w / 2, y - h, w, h);
    c.fillStyle = '#5b9bb5';
    for (var j = y - h + 3.5; j < y - 5; j += 5.5) for (var i = x - w / 2 + 2.4; i < x + w / 2 - 2.5; i += 4) c.fillRect(i, j, 2.2, 2.8);
    c.fillStyle = '#eceff1'; c.fillRect(x - 2.5, y - h - 4, 5, 4);   // 屋上の水タンク
  }
  R._drawTown = function (c, n, l) {
    var x = n.x, y = n.y - 7;
    c.save(); c.strokeStyle = 'rgba(70,50,40,.55)'; c.lineWidth = 0.9;
    if (l >= 5) tower(c, x, y, 13, 41, '#f3ead8');
    if (l >= 4) tower(c, x + 12, y, 11, 32, '#e4eef2');
    if (l >= 3) tower(c, x - 12, y, 11, 27, '#fdf6e6');
    if (l >= 2) house(c, x + 21, y + 4, 12, 10);
    house(c, x - 21, y + 4, 12, 10);
    if (l < 3) house(c, x - 3, y, 13, 16);
    c.restore();
  };
  var st0 = R._drawStationNode;
  R._drawStationNode = function (c, n, h, g) { var l = ns.townLv(this.gameState, n.id); if (l) this._drawTown(c, n, l); return st0.call(this, c, n, h, g); };
})(window.OkinawaBusTetsu);
