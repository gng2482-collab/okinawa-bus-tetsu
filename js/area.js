// 沖縄バス鉄 - 地域の買い占め（いただきストリートのエリアのような仕組み）と、本土・海外への飛行機
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

// ==================== 地域の買い占め ====================
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  // 地域の持ち具合。have=1件以上持っている駅の数 all=物件の数 mine=自分の数
  //   step 1「進出」…… その地域の全部の駅に、1件以上持っている → もうけ1.5倍
  //   step 2「地域独占」…… その地域の物件を全部持っている → もうけ2倍（駅の独占2倍と合わせて4倍）
  ns.areaState = function (st, area, pid) {
    var o = { have: 0, n: area.stations.length, all: 0, mine: 0, step: 0 };
    area.stations.forEach(function (id) {
      var ps = ns.NODE_MAP[id].properties, m = 0;
      ps.forEach(function (p) { o.all++; if (st.ownership[p.id] === pid) m++; });
      o.mine += m;
      if (m) o.have++;
    });
    o.step = o.mine === o.all ? 2 : o.have === o.n ? 1 : 0;
    return o;
  };
  ns.AREA_MUL = [1, 1.5, 2];
  ns.areaMul = function (st, stationId, pid) { return ns.AREA_MUL[ns.areaState(st, ns.AREA_OF[stationId], pid).step]; };

  // 買い物のあとで、地域の段が上がったかどうかを調べて知らせる
  P._areaCheck = async function (p, node) {
    var a = ns.AREA_OF[node.id], st = this.state;
    if (!a) return;
    st.areaStep = st.areaStep || {};
    var k = a.id + '_' + p.id, now = ns.areaState(st, a, p.id).step, old = st.areaStep[k] || 0;
    st.areaStep[k] = now;
    if (now <= old) return;
    var big = now === 2, t = big ? '【' + a.name + '】を地域独占！！ もうけがさらに2倍！' : '【' + a.name + '】の全部の駅に進出！ もうけが1.5倍！';
    this.addLog((big ? '👑🗺️ ' : '🗺️ ') + p.name + 'が' + t, 'goal');
    ns.sound.monopoly();
    if (!this._comSkipping() || p.isHuman) {
      this.renderer.fitNodes(a.stations);
      a.stations.forEach(function (id) { this.renderer.addConfetti(ns.NODE_MAP[id].x, ns.NODE_MAP[id].y, big ? 26 : 12); }, this);
      await this._banner(big ? '👑' : '🗺️', a.name + (big ? ' 地域独占！！' : ' 進出達成！'), p.name + '　' + (big ? 'この地域のもうけが、さらに2倍！' : '全部の駅に物件を持った！ もうけ1.5倍！'));
      this.renderer.focusNode(p.nodeId, ns.ZOOM);
    }
  };

  // 買い物の画面に出す、地域の進み具合
  ns.areaHtml = function (st, node, pid) {
    var a = ns.AREA_OF[node.id];
    if (!a) return '';
    var s = ns.areaState(st, a, pid);
    return '<div class="area-bar"><div class="area-title">🗺️ 地域「' + a.name + '」　<strong>' + (s.step === 2 ? '👑 地域独占！ もうけ2倍' : s.step === 1 ? '進出達成！ もうけ1.5倍' : s.have + ' / ' + s.n + '駅に進出') + '</strong></div><div class="area-dots">' + a.stations.map(function (id) {
      var n = ns.NODE_MAP[id], mine = n.properties.filter(function (p) { return st.ownership[p.id] === pid; }).length;
      return '<span class="' + (mine === n.properties.length ? 'full' : mine ? 'on' : '') + (id === node.id ? ' here' : '') + '">' + n.shortName + ' ' + mine + '/' + n.properties.length + '</span>';
    }).join('') + '</div><div class="area-hint">' + (s.step === 2 ? '駅の独占と合わせて、もうけは4倍です' : s.step === 1 ? '残り' + (s.all - s.mine) + '件を買いしめると、さらに2倍！' : 'あと' + (s.n - s.have) + '駅で1件ずつ買うと、この地域のもうけが1.5倍') + '</div></div>';
  };

  var arrive0 = P._handleStationArrive;
  P._handleStationArrive = async function (p, node) {
    await arrive0.call(this, p, node);
    await this._areaCheck(p, node);
  };
})(window.OkinawaBusTetsu);

// ==================== 本土・海外 ====================
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r100(v) { return Math.round(v / 100) * 100; }
  var HOME = 'naha_airport';
  // 帰りの直行便の運賃（遠いほど高い）
  ns.homeFare = function (g, id) { return r100((1500 + ns.getDistance(id, HOME) * 130) * Math.max(1, g._eco() * 0.6)); };

  // ---------- 本土・アジア・世界への路線 ----------
  // 遊ぶ年数の 1/6・1/3・1/2 がすぎたら順に開く（3年なら 1年目10月・2年目4月・2年目10月。6年より長いときは、6年と同じ）。記憶のスタンプで、早く開くこともある
  var ROUTES = [['本土', 1 / 6, '🗾', '福岡や大阪、東京への便が飛びはじめました。奄美から鹿児島へのフェリーも出ます。'], ['アジア', 1 / 3, '🌏', '台北、ソウル、香港… 琉球の船がめざした海の先へ、出発です。'], ['世界', 1 / 2, '🌎', 'サンフランシスコへの便が飛びはじめました。世界のウチナーンチュに会いに行こう！']];
  function passed(st) { return (st.year - 1) * 12 + (st.month + 8) % 12; }
  function due(st, r) { return Math.round(Math.min(6, st.totalYears) * 12 * r[1]); }
  // いまの状態に合わせて、地図の見え方をそろえる
  P._syncRoutes = function () {
    var st = this.state, o;
    if (!st) return;
    if (!st.routes) {      // はじめて、または前の版のセーブ
      o = st.routes = {};
      ROUTES.forEach(function (r) { if (passed(st) >= due(st, r) && passed(st) > 0) o[r[0]] = 1; });
      st.players.forEach(function (p) { var n = ns.NODE_MAP[p.nodeId]; if (n.gate) o[n.gate] = 1; });
    }
    ROUTES.forEach(function (r) { ns.routeOpen[r[0]] = !!st.routes[r[0]]; });
    ns.viewPeace = Math.max.apply(null, st.players.map(ns.peaceCountOf));
  };
  P._openRoute = function (name, early) {
    var st = this.state, r = ROUTES.filter(function (q) { return q[0] === name; })[0];
    if (st.routes[name]) return null;
    st.routes[name] = 1;
    this._syncRoutes();
    this.addLog('✈️ 【' + name + '】への路線が' + (early ? '、予定より早く' : '') + '開いた！', 'goal');
    return r;
  };
  var season0 = P._triggerSeasonalEvent;
  P._triggerSeasonalEvent = async function () {
    var st = this.state;
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i];
      if (passed(st) < due(st, r) || !this._openRoute(r[0])) continue;
      ns.sound.goal();
      await this.showEventModal({ badge: r[2] + ' 新しい路線', title: r[0] + 'への路線が開いた！', body: '<p>' + r[3] + '</p><p class="sub-note">那覇空港などから行けます。地図にも、路線と街が出ました。</p>', buttonText: '行ってみたい！' });
    }
    return season0.call(this);
  };
  // ミッション欄の1行：次に開く路線
  P._routeRow = function () {
    var st = this.state, r = ROUTES.filter(function (q) { return !st.routes[q[0]]; })[0];
    if (!r) return '';
    var m = due(st, r);
    return '<div class="ms-row">✈️ ' + r[0] + 'への路線 <small>' + (Math.floor(m / 12) + 1) + '年目' + ((m + 3) % 12 + 1) + '月に開く</small></div>';
  };

  P._flyHome = async function (p) {
    var f = ns.homeFare(this, p.nodeId), n = ns.NODE_MAP[p.nodeId];
    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    p.money -= f;
    p.trip = null;
    this.addLog('✈️ ' + p.name + 'は' + n.shortName + 'から直行便で那覇へ！ 運賃 ' + yen(f), 'info');
    this.renderer.addFloatingText(n.x, n.y, '✈️ 直行便 -' + yen(f), '#ffcc80');
    await this._flyTo(p, HOME, true);
    await this._arriveAtNode(p, ns.NODE_MAP[p.nodeId]);
  };

  // 開いている友好都市への直行便
  function friends(p) { return Object.keys(ns.FRIEND).filter(function (id) { return ns.FRIEND[id] <= ns.peaceCountOf(p); }).sort(function (a, b) { return ns.getDistance(HOME, a) - ns.getDistance(HOME, b); }); }
  P._flyFriend = async function (p, id) {
    var f = ns.homeFare(this, id), n = ns.NODE_MAP[id];
    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    p.money -= f;
    this.addLog('✈️ ' + p.name + 'は友好の直行便で' + n.shortName + 'へ！ 運賃 ' + yen(f), 'info');
    await this._flyTo(p, id, true);
    await this._visit(p, n);
    await this._arriveAtNode(p, n);
  };

  // 「乗り物」ボタン：本土・海外の駅では、那覇への直行便。那覇空港では、友好都市への直行便
  var ride0 = P._openRide;
  P._openRide = async function () {
    var self = this, p = this.state.players[this.state.currentPlayerIndex], n = ns.NODE_MAP[p.nodeId];
    if (n.isAbroad) {
      var f = ns.homeFare(this, p.nodeId);
      var v = await this._askChoiceModal('✈️ 那覇への直行便', 'サイコロの代わりに、那覇空港までひとっ飛びで帰れます', [{ label: '✈️ 那覇空港へ帰る（' + yen(f) + '）', value: 1 }]);
      if (v && this.phase === 'command') await this._flyHome(p);
      return;
    }
    var l = n.id === HOME && ns.typhoonRegion !== n.region ? friends(p).filter(function (id) { return p.money >= ns.homeFare(self, id); }) : [];
    if (!l.length) return ride0.call(this);
    var c = await this._askChoiceModal('🦋✈️ 友好都市への直行便', '記憶のスタンプで開いた空の便です。サイコロの代わりに乗れます', l.map(function (id) { var m = ns.NODE_MAP[id]; return { label: '✈️ ' + m.name + '（' + yen(ns.homeFare(self, id)) + '）', value: id }; }).concat([{ label: '🚝 ゆいレール・タクシーをえらぶ', value: 'other' }]));
    if (c === 'other') return ride0.call(this);
    if (c && this.phase === 'command') await this._flyFriend(p, c);
  };

  // はじめて着いた街では、記念のおみやげ
  P._abroadGift = async function (p, node) {
    p.abroad = p.abroad || {};
    if (!node.isAbroad || p.abroad[node.id]) return;
    p.abroad[node.id] = 1;
    p.trip = null;
    var far = ns.getDistance(node.id, HOME), v = r100((1200 + far * 170) * this._eco()), id = pick(ns.CARD_POOL_NICE), got = p.cards.length < 8;
    p.money += v;
    if (got) p.cards.push(id);
    ns.sound.goal();
    this.renderer.addConfetti(node.x, node.y, 40);
    this.addLog('🌏 ' + p.name + 'が【' + node.name + '】に到着！ 旅の記念に ' + yen(v), 'goal');
    this.updateHUD();
    if (p.isHuman) await this.showEventModal({ badge: '🌏 はじめての街！', title: node.name + 'に着いた！', body: '<p>' + node.trivia + '</p><p class="big-money-gain">旅の記念 ＋' + yen(v) + '</p>' + (got ? '<p>おみやげに ' + ns.CARDS[id].icon + '【' + ns.CARDS[id].name + '】も手に入れた！</p>' : '') + '<p class="sub-note">帰りは「乗り物」ボタンから、那覇への直行便に乗れます</p>', buttonText: '街を見て回る' });
    else await this._delay(900);
  };

  // COMも、お金がたまるとたまに旅に出る（サイコロの進み先を、しばらくその街に向ける）
  var com0 = P._runComTurn;
  P._runComTurn = async function (p) {
    var st = this.state, n = ns.NODE_MAP[p.nodeId], left = (st.totalYears - st.year) * 12 + (15 - st.month) % 12;
    if (n.isAbroad && !p.trip) {
      if (p.money > ns.homeFare(this, p.nodeId) && ns.getDistance(p.nodeId, st.destinationId) > ns.getDistance(HOME, st.destinationId)) return this._flyHome(p);
    }
    if (p.trip && (left < 7 || st.binbougami.holderId === p.id && ns.getDistance(p.nodeId, HOME) < 4)) p.trip = null;
    if (!p.trip && !n.isAbroad && left > 14 && st.difficulty !== 'easy' && ns.getDistance(p.nodeId, HOME) <= 6 && ns.getDistance(p.nodeId, st.destinationId) > 16 && Math.random() < 0.12) {
      var c = Object.keys(ns.ABROAD).filter(function (id) { return !ns.FRIEND[id] && !ns.shut(ns.NODE_MAP[id]) && ns.getDistance(HOME, id) <= 15 && !(p.abroad && p.abroad[id]) && p.money > ns.NODE_MAP[id].properties[1].price + 6000; });
      if (c.length) {
        p.trip = pick(c);
        this.addLog('🧳 ' + p.name + '「そうだ、' + ns.NODE_MAP[p.trip].shortName + 'へ行こう！」', 'highlight');
        this.renderer.say(p.id, ns.NODE_MAP[p.trip].shortName + 'へ行ってくる！');
      }
    }
    // 友好都市への直行便が開いていれば、那覇空港から出かけることもある
    if (n.id === HOME && !p.trip && left > 5 && p.nodeId !== st.destinationId && ns.getDistance(HOME, st.destinationId) > 10 && ns.typhoonRegion !== n.region && Math.random() < 0.4) {
      var self = this, go = friends(p).filter(function (id) { return !(p.abroad && p.abroad[id]) && p.money > ns.homeFare(self, id) + 9000; })[0];
      if (go) return this._flyFriend(p, go);
    }
    // 旅のとちゅうは寄り道をせず、サイコロだけで進む
    if (p.trip) return this.rollAndMove(1);
    return com0.call(this, p);
  };
})(window.OkinawaBusTetsu);
