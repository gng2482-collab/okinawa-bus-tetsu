// 沖縄バス鉄 - 乗り物（ゆいレール・タクシー・ケービン切符）
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney, R = ns.RAIL_ORDER;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function icon(e) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#fff8e1"/><text x="30" y="43" font-size="38" text-anchor="middle">' + e + '</text></svg>'); }
  var DRIVER = ['お客さん、どこから来たね〜？', 'この道はね、昔は海だったわけさ〜。', '近道があるから まかせてよ〜！', 'おなかすいてない？ おいしいそば屋あるよ〜。', 'きのう孫が生まれてね〜！', '今日は風がきもちいいさ〜。', 'シートベルトしたね？ じゃあ行こうね〜！', 'なんくるないさ、間に合うよ〜！'];

  // 島の軽便鉄道（ケービン）。大正から昭和20年まで走っていた
  ns.KEEBIN = ['naha_bt', 'yonabaru', 'yara', 'itoman_bt'];
  ns.CARDS.keebin = {
    id: 'keebin', name: 'ケービン切符', type: 'warp_choose', place: 'keebin', price: 5000, rarity: 2, icon: '🚂',
    desc: '戦前の沖縄を走っていた軽便鉄道がよみがえる！ 那覇・与那原・嘉手納・糸満のどこかへ直行。（到着マスの効果あり）'
  };
  ns.CARD_POOL_NORMAL.push('keebin');
  ns.CARD_POOL_NICE.push('keebin');

  P._railFare = function (n) { return Math.round(n * 400 * this._eco() / 100) * 100; };
  P._taxiFare = function () { return Math.round(1200 * this._eco() / 100) * 100; };

  // タクシーが進める道。船・飛行機の手前と、目的地の1つ手前で止まる
  P._taxiPath = function (p, steps) {
    var dest = this.state.destinationId, cur = p.nodeId, out = [], n = ns.NODE_MAP[cur];
    if (n.type === 'sky' || n.isSea || n.type === 'sea') return out;
    while (out.length < steps) {
      var d = ns.getDistance(cur, dest);
      if (d <= 1) break;
      var c = ns.NODE_MAP[cur].edges.filter(function (to) { var k = ns.getEdge(cur, to).kind; return k !== 'sea' && k !== 'air' && ns.getDistance(to, dest) < d; });
      if (!c.length) break;
      var road = c.filter(function (to) { return ns.getEdge(cur, to).kind !== 'rail'; });
      cur = (road.length ? road : c)[0];
      out.push(cur);
    }
    return out;
  };
  P._railStops = function (p) {
    var i = R.indexOf(p.nodeId), self = this;
    if (i < 0) return [];
    return R.map(function (id, j) { return { id: id, n: Math.abs(j - i), fare: self._railFare(Math.abs(j - i)) }; }).filter(function (x) { return x.n > 0 && p.money >= x.fare; });
  };

  P._ride = async function (p, kind, path, fare, owner) {
    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    var n = ns.NODE_MAP[p.nodeId];
    p.money -= fare;
    this.renderer.addFloatingText(n.x, n.y, (kind === 'rail' ? '🚝' : kind === 'tetsu' ? '🚆' : '🚕') + ' 運賃 -' + yen(fare), '#ffcc80');
    if (kind === 'rail') {
      ns.sound.chime();
      this.addLog('🚝 ' + p.name + 'はゆいレールで【' + ns.NODE_MAP[path[path.length - 1]].shortName + '】へ！ 運賃 ' + yen(fare), 'info');
      this._talk(p, 'rail');
    } else if (kind === 'tetsu') {
      ns.sound.whistle();
      this.addLog('🚆 ' + p.name + 'は縦断鉄道で【' + ns.NODE_MAP[path[path.length - 1]].shortName + '】へ！ ' + (fare ? '運賃 ' + yen(fare) + ' は' + owner.name + 'へ' : '自分の鉄道なので無料！'), 'info');
      this._talk(p, 'rail');
    } else {
      ns.sound.taxi();
      this.addLog('🚕 ' + p.name + 'はタクシーで' + path.length + 'マス進む！ 運賃 ' + yen(fare), 'info');
      this._talk(p, 'taxi');
      this._dialog(icon('🚕'), 'タクシーの運転手', '#ffb300', pick(DRIVER));
    }
    this.updateHUD();
    await this._delay(900);
    this.renderer.rideKind = kind === 'tetsu' ? 'rail' : kind;
    try { await this._autoWalkPath(p, path); } finally { this.renderer.rideKind = null; }
    await this._arriveAtNode(p, ns.NODE_MAP[p.nodeId]);
  };
  P._rideRail = function (p, toId) {
    var i = R.indexOf(p.nodeId), j = R.indexOf(toId), path = [];
    for (var k = i; k !== j;) { k += j > i ? 1 : -1; path.push(R[k]); }
    return this._ride(p, 'rail', path, this._railFare(path.length));
  };
  P._rideTaxi = function (p) { return this._ride(p, 'taxi', this._taxiPath(p, 4 + Math.floor(Math.random() * 7)), this._taxiFare()); };

  // 「乗り物」ボタン
  P._openRide = async function () {
    var p = this.state.players[this.state.currentPlayerIndex], dest = this.state.destinationId, stops = this._railStops(p), list = [], self = this;
    var tx = this._taxiPath(p, 10).length, fare = this._taxiFare();
    if (tx && p.money >= fare) list.push({ label: '🚕 タクシーをよぶ（目的地の方へ' + (tx < 5 ? '最大' + tx : '4〜' + tx) + 'マス・' + yen(fare) + '）', value: 'taxi' });
    var ts = this._tetsuStops(p);
    ts.sort(function (a, b) { return ns.getDistance(a.id, dest) - ns.getDistance(b.id, dest); }).forEach(function (x) {
      list.push({ label: '🚆 縦断鉄道で ' + ns.NODE_MAP[x.id].shortName + '（' + (x.fare ? yen(x.fare) : '無料') + '・目的地まで' + ns.getDistance(x.id, dest) + 'マス）' + (x.id === dest ? ' 🎯' : ''), value: 't:' + x.id });
    });
    stops.sort(function (a, b) { return ns.getDistance(a.id, dest) - ns.getDistance(b.id, dest); }).forEach(function (x) {
      list.push({ label: '🚝 ' + ns.NODE_MAP[x.id].shortName + '（' + x.n + '駅・' + yen(x.fare) + '・目的地まで' + ns.getDistance(x.id, dest) + 'マス）' + (x.id === dest ? ' 🎯' : ''), value: x.id });
    });
    if (!list.length) {
      this.showToast(p.money < fare ? '💸 お金がたりなくて乗れません' : '🚕 ここからは、船・飛行機かサイコロで進もう！');
      return;
    }
    var v = await this._askChoiceModal('🚕🚝 乗り物をえらぶ', stops.length ? 'サイコロの代わりに乗れます。ゆいレールは、好きな駅にぴったり止まれます' : 'サイコロの代わりに乗れます。ゆいレールは🚝の駅にいるときだけ乗れます', list);
    if (v === null || v === undefined || self.phase !== 'command') return;
    if (v === 'taxi') await this._rideTaxi(p); else if (v.slice(0, 2) === 't:') await this._rideTetsu(p, v.slice(2)); else await this._rideRail(p, v);
  };

  // COMも乗り物を使う
  var run0 = P._runComTurn;
  P._runComTurn = async function (p) {
    var st = this.state, dest = st.destinationId, lv = { easy: 0.3, normal: 0.6, hard: 1 }[st.difficulty] || 0.6, d = ns.getDistance(p.nodeId, dest);
    var stop = this._railStops(p).filter(function (x) { return x.id === dest; })[0];
    if (stop && Math.random() < lv) return this._rideRail(p, dest);
    var tb = this._tetsuStops(p).sort(function (a, b) { return ns.getDistance(a.id, dest) - ns.getDistance(b.id, dest); })[0];
    if (tb && d - ns.getDistance(tb.id, dest) >= 7 && Math.random() < lv) return this._rideTetsu(p, tb.id);
    if (d >= 12 && p.money > this._taxiFare() * 6 && Math.random() < 0.2 * lv && this._taxiPath(p, 10).length >= 8) return this._rideTaxi(p);
    return run0.call(this, p);
  };

  // ご当地イベント（新しい駅の分）
  var more = {
    take_mura: ['🐃', '竹富の水牛車', '水牛が「どこへ行きたい？」という顔で見ています。', ['のんびり一周する', '三線の歌にいやされて、元気いっぱい！', { g: 2 }], ['水牛と綱引き', 0.45, 'まさかの勝利！ 島の伝説になった！', { m: 2400 }, '水牛は、びくともしなかった…', { m: -300 }]],
    iri_mihara: ['🐃', '由布島行きの行列', '水牛車のりばに観光客がずらり。', ['列の整理を手伝う', 'お礼にカードをもらった！', { card: 1 }], ['水牛車の御者に挑戦', 0.55, '歌までうたって大かっさい！', { m: 1900 }, '水牛が海のまんなかで昼寝をはじめた…', { m: -400 }]],
    iri_pinai: ['🏞️', 'ピナイサーラの滝', '高い滝から、水しぶきが飛んできます。', ['滝つぼで休む', 'マイナスイオンで生き返った！', { g: 3 }], ['滝の上まで登る', 0.5, '絶景の写真が大人気に！', { m: 2300 }, '足がガクガクで動けない…', { m: -500 }]],
    kume_tatami: ['🐢', '畳石のカメの甲ら', '海辺に、カメの甲らのような石がびっしり。', ['石の数をかぞえる', '数えているうちに心が落ちついた。', { guard: 2 }], ['石けりで対岸まで行く', 0.5, '一度も落ちずに成功！', { m: 1900 }, 'つるっとすべって、ずぶぬれ…', { m: -300 }]],
    mda_ooike: ['🛶', '大池のカヌー', '南の島に、こんなに大きな池が！', ['岸で水鳥をながめる', '鳥が幸運のカードを運んできた！', { card: 1 }], ['カヌーで横断レース', 0.5, '島の人に勝ってしまった！', { m: 3200 }, '同じ所をぐるぐる回っていた…', { m: -500 }]],
    mda_kaigunbo: ['🌊', '岩をくりぬいたプール', '外の海は大波。プールの中は静かです。', ['そっとつかる', '太平洋をひとりじめ！', { g: 3 }], ['大波を待って飛びこむ', 0.45, '最高の波！ みんなが拍手！', { m: 3000 }, '波にもまれて海パンが…', { m: -600 }]],
    kda_higashi: ['🌅', '沖縄でいちばん早い朝日', '水平線が金色に光りはじめました。', ['手を合わせる', 'ごりやくがありそう。', { guard: 3 }], ['初日の出ツアーを売る', 0.55, '全国から申しこみが来た！', { m: 3000 }, '曇りだった…', { m: -500 }]],
    miya_shigira: ['♨️', '海を見ながら温泉', '宮古の海の前で、ゆげがもくもく。', ['ゆっくりつかる', 'つかれが飛んだ！', { g: 2 }], ['がまん大会に出る', 0.5, '優勝！ 賞金だ！', { m: 2100 }, 'ゆでダコになった…', { m: -300 }]],
    yon_ayami: ['🦋', '世界最大級の蛾', 'ヨナグニサンが羽を広げました。大きい！', ['息をひそめて見る', '肩にとまってくれた！', { g: 2 }], ['となりで羽ばたきの芸', 0.5, '子どもたちに大うけ！', { m: 1900 }, '蛾にそっぽを向かれた…', { m: -300 }]],
    hater_nishi: ['🏖️', '波照間ブルー', '青すぎて、ことばが出ません。', ['夕方までぼんやり', '売店のおばぁがカードをくれた。', { card: 1 }], ['海の青を絵にかく', 0.5, '絵が高く売れた！', { m: 2300 }, '青い絵の具がたりない…', { m: -400 }]],
    ie_wajii: ['💧', '海辺にわく真水', '崖の下から、こんこんと水がわいています。', ['一口いただく', '体の中からきれいになった！', { g: 2 }], ['水でサイダーを作る', 0.55, '島のヒット商品に！', { m: 1900 }, 'びんのふたが飛んでいった…', { m: -400 }]],
    tedako: ['☀️', 'ゆいレールの終点', '「てだこ」は太陽の子という意味だそうです。', ['太陽にあいさつ', 'ぽかぽかパワーをもらった！', { g: 2 }], ['一日駅長をつとめる', 0.6, '出発の合図がきまった！', { m: 1700 }, '緊張して「出発」をかんだ…', { m: -200 }]]
  };
  Object.keys(more).forEach(function (k) { if (ns.NODE_MAP[k]) ns.SPOTS[k] = more[k]; });

  // ボタンと、画面の端でのスクロールの条件
  window.addEventListener('DOMContentLoaded', function () {
    var g = ns.game, b = document.getElementById('btn-ride');
    b.addEventListener('click', function () { if (g.phase !== 'command') return; ns.sound.click(); g._openRide(); });
    g.renderer.canEdgeScroll = function () { return (g.phase === 'command' || g.phase === 'moving') && !g.el.modalBackdrop.classList.contains('open') && !document.querySelector('.stagefx'); };
  });
})(window.OkinawaBusTetsu);

// ==================== 沖縄縦断鉄道（夢の大事業）と、右下の小さな地図 ====================
(function (ns) {
  var P = ns.Game.prototype, R = ns.MapRenderer.prototype, T = ns.TETSU, PJ = 'pj_chatan', yen = ns.formatMoney;
  // 駅と駅をなめらかに結ぶ線（マスの道には入れない。乗り物ボタンでだけ乗れる）
  var E = {}, pt = T.map(function (id) { var n = ns.NODE_MAP[id]; return [n.x, n.y]; });
  for (var i = 0; i + 1 < T.length; i++) {
    var a = pt[Math.max(0, i - 1)], b = pt[i], c = pt[i + 1], d = pt[Math.min(pt.length - 1, i + 2)], path = [], len = 0;
    for (var k = 0; k <= 14; k++) {
      var t = k / 14, t2 = t * t, t3 = t2 * t, q = [0, 1].map(function (j) { return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * (c[j] - a[j]) * 0.4 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * (d[j] - b[j]) * 0.4; });
      if (k) len += Math.hypot(q[0] - path[k - 1][0], q[1] - path[k - 1][1]);
      path.push(q);
    }
    E[T[i] + '__' + T[i + 1]] = { kind: 'rail', len: len, fare: 0, path: path };
  }
  var get0 = ns.getEdge;
  ns.getEdge = function (a, b) {
    var e = get0(a, b);
    if (e) return e;
    if (E[a + '__' + b]) return E[a + '__' + b];
    e = E[b + '__' + a];
    return e ? { kind: e.kind, len: e.len, fare: 0, path: e.path.slice().reverse() } : null;
  };
  ns.tetsuOwner = function (st) { var o = st && st.ownership[PJ]; return o === undefined ? null : o; };

  P._tetsuStops = function (p) {
    var i = T.indexOf(p.nodeId), o = ns.tetsuOwner(this.state), eco = this._eco();
    if (i < 0 || o === null) return [];
    return T.map(function (id, j) { var n = Math.abs(j - i); return { id: id, n: n, fare: o === p.id ? 0 : Math.round(n * 500 * eco / 100) * 100 }; }).filter(function (x) { return x.n && p.money >= x.fare; });
  };
  P._rideTetsu = function (p, toId) {
    var i = T.indexOf(p.nodeId), j = T.indexOf(toId), path = [], s = this._tetsuStops(p).filter(function (x) { return x.id === toId; })[0], o = this.state.players[ns.tetsuOwner(this.state)];
    while (i !== j) { i += j > i ? 1 : -1; path.push(T[i]); }
    if (s.fare) o.money += s.fare;
    return this._ride(p, 'tetsu', path, s.fare, o);
  };

  // 完成したら、開通のお祝い
  var build0 = P._buildProject;
  P._buildProject = async function (p, j) {
    var ok = await build0.call(this, p, j);
    if (!ok || j.id !== PJ) return ok;
    this.addLog('🚆 沖縄縦断鉄道が開通！ 那覇から名護まで、だれでも乗れます。運賃は' + p.name + 'へ！', 'goal');
    this.renderer.fitNodes([T[0], T[T.length - 1]]);
    ns.sound.whistle();
    await this._banner('🚆', '沖縄縦断鉄道 開通！！', '那覇BT〜' + T.slice(1, -1).map(function (id) { return ns.NODE_MAP[id].shortName; }).join('〜') + '〜名護BT');
    this.renderer.focusNode(p.nodeId, 0.92);
    return ok;
  };

  // 地図に線路と電車を出す
  var edges0 = R._drawEdges;
  R._drawEdges = function (ctx, t) {
    var o = ns.tetsuOwner(this.gameState), self = this;
    if (o !== null) {
      if (!this._tp) { this._tp = new Path2D(); T.slice(1).forEach(function (id, i) { E[T[i] + '__' + id].path.forEach(function (q, k) { if (k) self._tp.lineTo(q[0], q[1]); else if (!i) self._tp.moveTo(q[0], q[1]); }); }); }
      var k = this.markScale();
      ctx.save(); ctx.lineJoin = 'round';
      [['#ffffff', 17], [ns.CHARACTERS[o].color, 12], ['#ffffff', 4, [14, 14]]].forEach(function (s) { ctx.strokeStyle = s[0]; ctx.lineWidth = s[1] * k; ctx.setLineDash(s[2] ? s[2].map(function (v) { return v * k; }) : []); ctx.stroke(self._tp); });
      ctx.restore();
    }
    if (this._lines && this._lines.length > 2 !== (o !== null)) {
      if (o === null) this._lines.length = 2;
      else {
        var pts = [], cum = [0];
        T.slice(1).forEach(function (id, i) { E[T[i] + '__' + id].path.forEach(function (q, k) { if (k || !i) pts.push(q); }); });
        for (var q = 1; q < pts.length; q++) cum.push(cum[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
        this._lines.push({ kind: 'rail', pts: pts, cum: cum, v: 190, n: 3 });
      }
    }
    edges0.call(this, ctx, t);
  };

  // ---------- 右下の小さな地図：台風・目的地・社長・貧乏神・届け先を描く ----------
  var LAB = [['沖縄本島', 'nago_bt', 66, 14], ['宮古', 'hirara', 8, 26], ['八重山', 'ishigaki_port', 0, 28], ['大東', 'mdaito', -4, 30], ['久米', 'kume_port', -18, -20]];
  function txt(g, s, x, y, size, col) { g.font = '900 ' + size + 'px "Hiragino Maru Gothic ProN", sans-serif'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,30,70,.85)'; g.strokeText(s, x, y); g.fillStyle = col || '#fff'; g.fillText(s, x, y); }
  var mini0 = R._drawMinimap;
  R._drawMinimap = function () {
    var st = this.gameState;
    this.gameState = null;                      // 点は下で描き直す
    mini0.call(this);
    this.gameState = st;
    var c = this.minimap, self = this;
    if (!c || !this.overview.naturalWidth || !st) return;
    var g = c.getContext('2d'), k = c.width / ns.WORLD_WIDTH, W = c.width, H = c.height, t = this.animTime, cl = function (v, m) { return Math.max(14, Math.min(m - 14, v)); };
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    LAB.forEach(function (l) { var n = ns.NODE_MAP[l[1]]; txt(g, l[0], cl(n.x * k + l[2], W - 14), cl(n.y * k + l[3], H), 20, '#e1f5fe'); });
    if (st.typhoon) {
      var z = ns.REGION_CENTER[st.typhoon.region], x = z.x * k, y = z.y * k;
      g.fillStyle = 'rgba(213,0,0,' + (0.22 + 0.12 * Math.sin(t * 4)) + ')'; g.strokeStyle = '#ff5252'; g.lineWidth = 3; g.setLineDash([7, 5]);
      g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(x, y); g.rotate(-t * 2); g.font = '40px sans-serif'; g.fillStyle = '#000'; g.fillText('🌀', 0, 2); g.restore();
      txt(g, '欠航 あと' + st.typhoon.left + 'か月', Math.max(92, Math.min(W - 92, x)), y > H / 2 ? y - 52 : y + 52, 22, '#ffeb3b');
    }
    var cur = st.players[st.currentPlayerIndex], me = cur && cur.isHuman ? cur : st.players.filter(function (p) { return p.isHuman; })[0];
    if (me && me.quest) { var qn = ns.NODE_MAP[me.quest.toId]; g.font = '22px sans-serif'; g.fillStyle = '#000'; g.fillText('📦', cl(qn.x * k, W), cl(qn.y * k - 10, H)); }
    // 社長：同じ所にいるときは、ずらして4つとも見えるようにする
    var pos = st.players.map(function (p) { var q = self.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId]; return { p: p, x: q.x * k, y: q.y * k }; });
    pos.forEach(function (a, i) { var near = pos.filter(function (b, j) { return j < i && Math.hypot(a.x - b.x, a.y - b.y) < 15; }).length; a.x += near * 15; });
    pos.forEach(function (a) {
      var on = cur && a.p.id === cur.id, r = on ? 11 : 8;
      if (on) { g.strokeStyle = '#ffeb3b'; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, 14 + Math.abs(Math.sin(t * 4)) * 6, 0, 7); g.stroke(); }
      g.fillStyle = ns.CHARACTERS[a.p.id].color; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, r, 0, 7); g.fill(); g.stroke();
      if (st.binbougami && st.binbougami.holderId === a.p.id) { g.font = '20px sans-serif'; g.fillStyle = '#000'; g.fillText(st.binbougami.isKing ? '🌪️' : '👹', a.x, a.y - 19); }
    });
    if (!this.hideDest) {
      var d = ns.NODE_MAP[st.destinationId], dx = d.x * k, dy = d.y * k - Math.abs(Math.sin(t * 4)) * 6;
      g.fillStyle = '#ff1744'; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx - 9, dy - 16); g.arc(dx, dy - 20, 10, Math.PI * 0.85, Math.PI * 0.15); g.closePath(); g.stroke(); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(dx, dy - 20, 4, 0, 7); g.fill();
    }
    g.restore();
  };

  // ---------- 前の版のセーブ：なくなったマスを近くのマスに置きかえる ----------
  var ens0 = P._ensureState;
  P._ensureState = function () {
    var st = this.state, G = ns.GONE, ok = function (id) { return !!ns.NODE_MAP[id]; }, back = 0;
    if (!ok(st.destinationId)) st.destinationId = G[st.destinationId] || 'makishi';
    st.players.forEach(function (p) {
      if (!ok(p.nodeId)) p.nodeId = G[p.nodeId] || 'naha_bt';
      if (p.quest && !ok(p.quest.toId)) p.quest = null;
      if (p.stamps) Object.keys(p.stamps).forEach(function (id) { if (!ok(id)) delete p.stamps[id]; });
    });
    Object.keys(st.ownership).forEach(function (k) {
      if (ns.PROPERTY_MAP[k]) return;
      var v = [1500, 5000, 14000, 40000][(+k.split('_').pop() || 1) - 1] || 5000;   // なくなった駅の物件は、おおよその値段で払いもどす
      if (st.players[st.ownership[k]]) st.players[st.ownership[k]].money += v;
      delete st.ownership[k]; back++;
    });
    ens0.call(this);
    if (back) this.showToast('🚝 那覇の駅を整理しました。なくなった駅の物件' + back + '件は、お金で払いもどしました');
  };
})(window.OkinawaBusTetsu);
