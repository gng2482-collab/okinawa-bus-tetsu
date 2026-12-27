// 沖縄バス鉄 - 逆転とハラハラ：びっくり駅・勝負駅・宝くじ駅・月の大ニュース・宝船・最後の大勝負
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function r100(v) { return Math.round(v / 100) * 100; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------- 順位と差 ----------
  P._order = function () {
    var st = this.state, t = st.players.map(function (p) { return ns.calcTotalAssets(st, p); });
    return st.players.slice().sort(function (a, b) { return t[b.id] - t[a.id]; });
  };
  P._rankOf = function (p) { return this._order().indexOf(p); };
  // 首位との差（万円）
  P._gap = function (p) { return Math.max(0, ns.calcTotalAssets(this.state, this._order()[0]) - ns.calcTotalAssets(this.state, p)); };
  // 最後の3か月は、だれがいくら持っているかを隠す
  P._secret = function () { return this.isLastSpurt() && !this.state.ended; };
  // ラストスパートの援助金の倍率。1月の時点の順位で決まり、下の順位ほど大きい
  ns.SPURT = [1.5, 2, 2.5, 3];
  P._spurtMul = function (p) {
    if (!this.isLastSpurt()) return 1;
    var o = this.state.spurtOrder;
    return p && o ? ns.SPURT[o.indexOf(p.id)] : 2;
  };

  // ---------- できごとを画面の真ん中に大きく見せる ----------
  P._scene = async function (p, badge, icon, title, text, result, good) {
    var plain = String(result || '').replace(/<[^>]+>/g, '');
    this.addLog(icon + ' ' + (p ? p.name + '：' : '') + title + (plain ? ' → ' + plain : ''), good ? 'good' : 'bad');
    this.updateHUD();
    if (this._comSkipping()) return;
    if (good) ns.sound.plus(); else ns.sound.minus();
    if (!p || p.isHuman) {
      await this.showEventModal({ badge: badge, title: title, body: '<div class="fish-big">' + icon + '</div><p class="quest-talk">' + text + '</p>' + (result ? '<p class="scene-res ' + (good ? 'up' : 'dn') + '">' + result + '</p>' : ''), buttonText: good ? 'やったー！' : 'なんくるないさ〜' });
      return;
    }
    var d = document.createElement('div');
    d.className = 'scene ' + (good ? 'good' : 'badd');
    d.innerHTML = '<div class="sc-top"><img src="' + ns.CHARACTERS[p.id].avatar + '" alt=""><b>' + p.name + '</b><i>' + icon + '</i></div><h3>' + title + '</h3><p>' + text + '</p>' + (result ? '<strong>' + result + '</strong>' : '');
    document.body.appendChild(d);
    await this._beat(1500 + (text + plain).length * 28);
    d.classList.add('out');
    setTimeout(function () { d.remove(); }, 260);
  };

  // ---------- びっくり駅 ----------
  // w=出やすさ low=3位・4位だけ top=1位だけ。run は結果の文と、よいことかどうかを返す
  function money(g, p, v) { v = r100(v * g._eco()); p.money += v; return (v >= 0 ? '＋' : '−') + yen(Math.abs(v)); }
  function card(p, pool) { var id = pick(pool); if (p.cards.length < 8) { p.cards.push(id); return '【' + ns.CARDS[id].name + '】をもらった'; } p.money += 1000; return 'カードがいっぱいなので ＋1,000万円'; }
  function rivals(g, p) { return g.state.players.filter(function (q) { return q.id !== p.id; }); }
  function far(from, lo, hi) { return ns.STATIONS.filter(function (s) { var d = ns.getDistance(from, s.id); return d >= lo && d <= hi && !s.isSea && !s.isAbroad; }); }
  function land(id) { return ns.NODE_MAP[id].name; }
  // 目的地へ n マス近づいた所（目的地の手前で止まる）
  function closer(g, id, n) {
    var dest = g.state.destinationId;
    for (; n > 0; n--) {
      var d = ns.getDistance(id, dest);
      if (d <= 2) break;
      id = ns.openEdges(id).filter(function (e) { return ns.getDistance(e, dest) < d; })[0] || id;
    }
    return id;
  }
  ns.closerTo = closer;
  function away(g, id, n) {
    for (; n > 0; n--) id = ns.openEdges(id).slice().sort(function (a, b) { return ns.getDistance(b, g.state.destinationId) - ns.getDistance(a, g.state.destinationId); })[0] || id;
    return id;
  }
  ns.HAPPENINGS = [
    { w: 5, i: '🍬', t: '黒糖工場のお手伝い', x: 'サトウキビをしぼって、甘いごほうび！', run: function (g, p) { return [money(g, p, rnd(1200, 2600)), 1]; } },
    { w: 4, i: '🥬', t: '道の駅で大もうけ', x: 'バスで運んだ野菜が、飛ぶように売れた！', run: function (g, p) { return [money(g, p, rnd(1500, 3200)), 1]; } },
    { w: 5, i: '🔧', t: 'エンジントラブル', x: 'プスン… 山道でバスが止まってしまった。', run: function (g, p) { return [money(g, p, -rnd(900, 2000)), 0]; } },
    { w: 4, i: '🐐', t: 'ヤギに切符を食べられた', x: 'メェ〜。目をはなしたすきに、むしゃむしゃ。', run: function (g, p) {
      if (!p.cards.length) return [money(g, p, -600), 0];
      return ['【' + ns.CARDS[p.cards.splice(Math.floor(Math.random() * p.cards.length), 1)[0]].name + '】がなくなった', 0]; } },
    { w: 4, i: '🚌', t: '貸し切りツアーの予約！', x: '物件をたくさん持つ社長ほど、お客さんが集まる！', run: function (g, p) {
      var n = Object.keys(g.state.ownership).filter(function (k) { return g.state.ownership[k] === p.id; }).length; return [money(g, p, 800 + Math.min(20, n) * 130), 1]; } },
    { w: 5, i: '🛤️', t: 'おばぁの近道', x: '「こっちが早いさ〜」と、知らない道を教わった！', run: function (g, p) { var a = p.nodeId; p.nodeId = closer(g, a, 4 + Math.floor(Math.random() * 4)); return [p.nodeId === a ? money(g, p, 1000) : '目的地に ' + (ns.getDistance(a, g.state.destinationId) - ns.getDistance(p.nodeId, g.state.destinationId)) + 'マス近づいた！', 1]; } },
    { w: 3, i: '🌫️', t: '道にまよった！', x: 'キビ畑のまんなかで、ぐるぐる、ぐるぐる…', run: function (g, p) { var s = pick(far(p.nodeId, 4, 9)); if (!s) return [money(g, p, -500), 0]; p.nodeId = s.id; return ['【' + land(s.id) + '】に出てしまった', 0]; } },
    { w: 4, i: '🎂', t: 'カジマヤーのお祝い', x: '風車を持ってパレード！ みんながお祝いをくれた！', run: function (g, p) { var v = r100(700 * g._eco()); rivals(g, p).forEach(function (q) { q.money -= v; }); p.money += v * 3; return ['みんなから ＋' + yen(v * 3), 1]; } },
    { w: 3, i: '🍜', t: '全員に沖縄そばをおごる', x: '「社長、太っ腹！」と言われて、つい…', run: function (g, p) { var v = r100(400 * g._eco()); rivals(g, p).forEach(function (q) { q.money += v; }); p.money -= v * 3; return ['−' + yen(v * 3) + '（みんなに配った）', 0]; } },
    { w: 4, i: '👹', t: 'キジムナーの引っこし', x: '貧乏神が「あきたさ〜」と言って、とび出した！', run: function (g) {
      var bg = g.state.binbougami, q; if (bg.holderId === null) return ['まだだれにも憑いていなかった。ほっ', 1];
      q = pick(g.state.players.filter(function (x) { return x.id !== bg.holderId && !(x.guard > 0); })); if (!q) return ['みんな守られていた！', 1];
      bg.holderId = q.id; bg.turnsOnHolder = 0; return ['貧乏神は ' + q.name + ' のところへ！', 0]; } },
    { w: 4, i: '🔄', t: '席がえタイム！', x: '目がまわる〜！ だれかと場所が入れかわった！', run: function (g, p) { var q = pick(rivals(g, p)), a = p.nodeId, d0 = ns.getDistance(a, g.state.destinationId); p.nodeId = q.nodeId; q.nodeId = a; return [q.name + 'と入れかわり、【' + land(p.nodeId) + '】へ！', ns.getDistance(p.nodeId, g.state.destinationId) <= d0]; } },
    { w: 2, i: '🃏', t: 'カードまるごと交換', x: '風が吹いて、カードがごちゃまぜに！', run: function (g, p) { var q = pick(rivals(g, p)), a = p.cards; p.cards = q.cards; q.cards = a; return [q.name + 'の' + p.cards.length + '枚と、自分の' + a.length + '枚が入れかわった！', p.cards.length >= a.length]; } },
    { w: 4, i: '🍩', t: '揚げたてサーターアンダギー', x: 'さくさく、ほかほか。力がわいてきた！', run: function (g, p) { p.gauge = 6; return ['⚡ 必殺技ゲージが満タン！', 1]; } },
    { w: 3, i: '🦁', t: '村のシーサーがついてきた', x: '屋根からぴょん。しばらく守ってくれるらしい。', run: function (g, p) { p.guard = Math.max(p.guard, 4); return ['🛡️ 4ターン、妨害と貧乏神から守られる', 1]; } },
    { w: 4, i: '🎁', t: '旅の人のおとしもの', x: '交番にとどけたら、お礼をくれた！', run: function (g, p) { return [card(p, ns.CARD_POOL_NICE), 1]; } },
    { w: 4, i: '🎲', t: '追い風が吹いた！', x: 'バスがぐんぐん進む。もう1回サイコロが振れる！', run: function () { return ['🎲 もう1回！', 1, 'again']; } },
    { w: 3, i: '💤', t: 'ガジュマルの木かげで昼寝', x: 'あまりに気持ちがよくて… ぐう。', run: function (g, p) { p.skipTurns++; p.gauge = Math.min(6, p.gauge + 3); return ['次の番はお休み（⚡ゲージ＋3）', 0]; } },
    { w: 3, i: '🏷️', t: '不動産屋のおじさん', x: '「あんた気に入ったよ。次は半額でいいさ」', run: function (g, p) { p.discountActive = true; return ['🏷️ 次に買う物件が半額！', 1]; } },
    { w: 3, i: '🐖', t: 'アグーの大行進', x: 'ブタの群れが道をふさいだ。ライバルたちが足止め！', run: function (g, p) { rivals(g, p).forEach(function (q) { if (!(q.guard > 0)) q.nodeId = away(g, q.nodeId, 2); }); return ['ライバル全員が2マス後ろへ！', 1]; } },
    { w: 3, i: '💰', t: '援助金つみまし', x: '島の人たちが「次の社長に」とカンパしてくれた！', run: function (g) { g.state.carry = Math.min(1.5, (g.state.carry || 0) + 0.4); return ['目的地の援助金が ＋40%！（だれが取るかな？）', 1]; } },
    { w: 2, i: '🎯', t: '目的地が変わった！', x: '「ごめん、お祭りの場所まちがえた」', run: function () { return ['次の目的地を決めなおし！', 1, 'dest']; } },
    // 下の順位だけに起きる、巻き返しのできごと
    { w: 7, low: 1, i: '🤝', t: '投資家があらわれた！', x: '「負けてる人を応援したくなるのさ。使いなさい」', run: function (g, p) { var v = r100(1500 * g._eco() + g._gap(p) * 0.12); p.money += v; return ['＋' + yen(v), 1]; } },
    { w: 6, low: 1, i: '🏠', t: '店をゆずってもらった！', x: '「もう年だから、あんたに任せるよ」', run: function (g, p) {
      var cap = 5000 * g._eco() + g._gap(p) * 0.15, c = ns.STATIONS.reduce(function (a, s) { return a.concat(s.properties); }, []).filter(function (q) { return g.state.ownership[q.id] === undefined && q.price <= cap && q.price >= cap * 0.35; });
      if (!c.length) return [money(g, p, 3000), 1];
      var q = pick(c); g.state.ownership[q.id] = p.id; return [q.icon + ' ' + q.stationName + 'の「' + q.name + '」（' + yen(q.price) + '）が手に入った！', 1]; } },
    { w: 5, low: 1, i: '🐉', t: 'ハーリー船に乗せてもらった', x: 'ドン、ドン、ドン！ 力を合わせて、ひとっ飛び！', run: function (g, p) { var a = p.nodeId; p.nodeId = closer(g, a, 12); return ['目的地まで あと' + ns.getDistance(p.nodeId, g.state.destinationId) + 'マス！', 1]; } },
    { w: 7, top: 1, i: '🧾', t: '税務署がやってきた', x: '「社長、もうかってますね〜」にこにこ。', run: function (g, p) { var v = r100(Math.max(800 * g._eco(), Math.max(0, p.money) * 0.12)); p.money -= v; return ['−' + yen(v), 0]; } },
    { w: 4, top: 1, i: '📣', t: '町内会の寄付', x: '「いちばんの社長さん、お願いします！」', run: function (g, p) { var v = r100(Math.max(600 * g._eco(), Math.max(0, p.money) * 0.08)), l = g._order()[3]; p.money -= v; l.money += v; return [yen(v) + ' を ' + l.name + ' へ', 0]; } }
  ];
  P._happening = async function (p) {
    var rk = this._rankOf(p), from = p.nodeId, last = this._lastHap || [];
    var pool = ns.HAPPENINGS.filter(function (h) { return last.indexOf(h.t) === -1 && (!h.low || rk >= 2) && (!h.top || rk === 0); });
    var sum = pool.reduce(function (a, h) { return a + h.w; }, 0), r = Math.random() * sum, k = 0;
    while (k < pool.length - 1 && (r -= pool[k].w) > 0) k++;
    var h = pool[k];
    this._lastHap = last.concat(h.t).slice(-5);
    if (!this._comSkipping()) { this.renderer.addFloatingText(ns.NODE_MAP[from].x, ns.NODE_MAP[from].y, '❗ びっくり！', '#ffeb3b'); ns.sound.drumroll(0.6); await this._beat(700); }
    var res = h.run(this, p);
    if (p.nodeId !== from) this.renderer.focusNode(p.nodeId, ns.ZOOM);
    await this._scene(p, '❗ びっくりイベント', h.i, h.t, h.x, res[0], res[1]);
    if (res[2] === 'dest') await this._changeDest();
    return res[2] === 'again';
  };
  P._changeDest = async function () {
    var next = this._pickNewDestination(this.state.destinationId);
    await this._destRoulette(next, this.state.destinationId);
    this.addLog('🎯 新しい目的地は【' + ns.NODE_MAP[next].name + '】に決定！', 'goal');
    this.renderer.focusNode(this.state.players[Math.min(3, this.state.currentPlayerIndex)].nodeId, ns.ZOOM);
  };

  // ---------- サイコロ勝負の舞台 ----------
  function die(v) { return ns.dieHtml().replace('class="cube"', 'class="cube roll" data-v="' + v + '"'); }
  var FACE = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(-90deg)', 4: 'rotateY(90deg)', 5: 'rotateX(-90deg)', 2: 'rotateX(90deg)' };
  P._land = async function (box) {
    var l = [].slice.call(box.querySelectorAll('.cube'));
    for (var i = 0; i < l.length; i++) { l[i].classList.remove('roll'); l[i].style.transition = 'transform .28s'; l[i].style.transform = FACE[l[i].dataset.v]; ns.sound.dieLand(); await this._beat(330); }
  };
  // a,b = { name, img, color, dice, human }。大きい目が勝ち。引き分けは振り直し。戻り値は a が勝ったか
  P._versus = async function (title, stake, a, b, quick) {
    var roll = function (n) { return Array.from({ length: n }, function () { return 1 + Math.floor(Math.random() * 6); }); }, sum = function (l) { return l.reduce(function (x, y) { return x + y; }, 0); };
    var x, y;
    do { x = roll(a.dice); y = roll(b.dice); } while (sum(x) === sum(y));
    if (quick) return sum(x) > sum(y);
    var side = function (q, c) { return '<div class="v-side ' + c + '" style="--c:' + q.color + '"><img src="' + q.img + '" alt=""><b>' + q.name + '</b><div class="v-dice"></div><em></em></div>'; };
    var d = this._openStage('versus', '<div class="v-head">' + title + '</div><div class="v-stake">' + stake + '</div><div class="v-row">' + side(a, 'va') + '<div class="v-vs">VS</div>' + side(b, 'vb') + '</div><div class="v-res"></div>');
    ns.sound.drum();
    await this._beat(600);
    if (a.human || b.human) await this._press(d, 'サイコロを振る！');
    [].forEach.call(d.querySelectorAll('.show-next'), function (e) { e.remove(); });
    var sides = [['.vb', y], ['.va', x]];
    for (var i = 0; i < 2; i++) {
      var s = d.querySelector(sides[i][0]), box = s.querySelector('.v-dice');
      box.innerHTML = sides[i][1].map(die).join('');
      ns.sound.drumroll(0.8);
      await this._beat(850);
      await this._land(box);
      s.querySelector('em').textContent = sum(sides[i][1]);
      await this._beat(i ? 350 : 700);
    }
    var win = sum(x) > sum(y), w = win ? a : b;
    d.querySelector(win ? '.va' : '.vb').classList.add('win');
    d.querySelector(win ? '.vb' : '.va').classList.add('lose');
    d.querySelector('.v-res').textContent = w.name + ' の勝ち！！';
    if (win ? a.human : b.human) { ns.sound.fanfare(); d._fx.rain(90); } else ns.sound.don();
    if (a.human || b.human) await this._press(d, 'つぎへ'); else await this._beat(1500);
    this._closeStage(d);
    return win;
  };
  function side(p, dice) { return { name: p.name, img: ns.CHARACTERS[p.id].avatar, color: ns.CHARACTERS[p.id].color, dice: dice, human: p.isHuman }; }

  // ---------- 勝負駅 ----------
  P._duelProp = function (p, aim) {
    var st = this.state;
    return Object.keys(st.ownership).filter(function (k) { return st.ownership[k] === p.id && ns.PROPERTY_MAP[k].category !== 'project'; }).map(function (k) { return ns.PROPERTY_MAP[k]; }).sort(function (a, b) { return Math.abs(ns.propValue(st, a) - aim) - Math.abs(ns.propValue(st, b) - aim); })[0];
  };
  P._duel = async function (p) {
    var st = this.state, self = this, foes = rivals(this, p).filter(function (q) { return !(q.guard > 0); }), base = r100(1500 * this._eco()), order = this._order();
    if (!foes.length) { await this._scene(p, '⚔️ 勝負イベント', '🛡️', '相手がいない！', 'みんな守られていて、勝負にならなかった。', money(this, p, 1000), 1); return; }
    // 順位が上の相手に勝つと「大金星」で、差に応じて多くもらえる
    var prize = function (q) { var up = order.indexOf(p) > order.indexOf(q); return { up: up, win: r100(Math.max(base, up ? base + Math.max(0, q.money) * 0.12 : base)), lose: base }; };
    var foe, bet = 'money';
    if (p.isHuman) {
      var hide = this._secret(), v = await this._askChoiceModal('⚔️ 勝負イベント！ だれに挑む？', 'サイコロ1個ずつの真剣勝負。<strong>大きい目が勝ち！</strong> 自分より順位が上の相手に勝つと<strong>大金星</strong>です。', foes.map(function (q) {
        var z = prize(q); return { label: ns.CHARACTERS[q.id].emoji + ' <strong>' + q.name + '</strong>' + (hide ? '' : '（' + (order.indexOf(q) + 1) + '位）' + (z.up ? ' ⭐大金星' : '')) + '<br><small>' + (hide ? '勝ったときの金額は、おたのしみ' : '勝てば ＋' + yen(z.win)) + '／負けると −' + yen(z.lose) + '</small>', value: q.id }; }));
      if (v === null) { this.addLog('⚔️ ' + p.name + 'は勝負をやめておいた', 'info'); return; }
      foe = st.players[v];
      var mine = this._duelProp(p, base * 3), his = this._duelProp(foe, base * 3);
      if (mine && his) {
        bet = await this._askChoiceModal('⚔️ なにを賭ける？', foe.name + 'との勝負', [{ label: '💰 お金を賭ける', value: 'money' }, { label: '🏢 物件を賭ける<br><small>勝てば ' + his.icon + ' ' + his.name + '（' + yen(ns.propValue(st, his)) + '）、負けると ' + mine.icon + ' ' + mine.name + '（' + yen(ns.propValue(st, mine)) + '）</small>', value: 'prop' }]);
        if (bet === null) bet = 'money';
      }
    } else foe = foes.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); })[Math.random() < 0.7 ? 0 : Math.floor(Math.random() * foes.length)];
    var z = prize(foe), a = this._duelProp(p, base * 3), b = this._duelProp(foe, base * 3);
    var win = await this._versus('⚔️ サイコロ勝負！', bet === 'prop' ? '🏢 物件を賭けた真剣勝負！' : z.up && !this._secret() ? '⭐ 大金星なるか！？ 勝てば ' + yen(z.win) : '💰 お金を賭けた真剣勝負！', side(p, 1), side(foe, 1), this._comSkipping());
    if (bet === 'prop') {
      var got = win ? b : a, to = win ? p : foe;
      st.ownership[got.id] = to.id;
      this.addLog('⚔️ ' + to.name + 'が勝負に勝ち、' + (win ? foe : p).name + 'の「' + got.name + '」を手に入れた！', win ? 'good' : 'bad');
      if (ns.isStationMonopolizedBy(st, got.stationId, to.id)) this.addLog('👑 ' + to.name + 'が【' + ns.NODE_MAP[got.stationId].name + '】を独占！収益2倍！', 'goal');
    } else {
      var m = win ? z.win : z.lose;
      p.money += win ? m : -m; foe.money += win ? -m : m;
      this.addLog('⚔️ ' + p.name + (win ? 'が' + foe.name + 'に勝って ' + (z.up ? '大金星！ ' : '') + '＋' : 'は' + foe.name + 'に負けて −') + yen(m) + '！', win ? 'good' : 'bad');
      var n = ns.NODE_MAP[p.nodeId]; this.renderer.addFloatingText(n.x, n.y, (win ? '＋' : '−') + yen(m), win ? '#69f0ae' : '#ff8a80');
    }
    this._talk(p, win ? 'plus' : 'minus');
    this.updateHUD();
    await this._delay(900);
  };

  // ---------- 宝くじ駅 ----------
  P._lucky = async function (p) {
    var s = this._eco(), l = [['🥭', r100(4500 * s)], ['🍍', r100(1500 * s)], ['🥒', 0]].sort(function () { return Math.random() - 0.5; }), k, self = this;
    if (p.isHuman) {
      this._showRawModal('<div class="modal-header spot-header"><div class="modal-badge">🎫 宝くじイベント</div><h2>箱を1つえらぼう！</h2></div><div class="modal-body"><p>🥭 大当たり <strong>' + yen(r100(4500 * s)) + '</strong>／🍍 当たり ' + yen(r100(1500 * s)) + '／🥒 はずれ</p><div class="lucky">' + [0, 1, 2].map(function (i) { return '<button data-b="' + i + '">🎁</button>'; }).join('') + '</div></div>');
      k = await new Promise(function (res) { self.el.modalBox.querySelectorAll('[data-b]').forEach(function (b) { b.addEventListener('click', function () { self._lk = true; res(+b.dataset.b); }, { once: true }); }); });
      ns.sound.drumroll(0.8);
      await this._beat(800);
      this.el.modalBox.querySelectorAll('[data-b]').forEach(function (b, i) { b.textContent = l[i][0]; b.disabled = true; b.className = i === k ? 'on' : 'off'; });
      ns.sound.don();
      await this._beat(1300);
      this._closeModal();
    } else k = Math.floor(Math.random() * 3);
    var v = l[k][1], step = 0;
    if (!v) { p.gauge = Math.min(6, p.gauge + 2); await this._scene(p, '🎫 宝くじイベント', '🥒', 'はずれ… ゴーヤーだった', 'にがい！ でも体にはいい。', '⚡ 必殺技ゲージ ＋2', 0); return; }
    // 当たったら、3回まで「倍にするか、もらって帰るか」
    while (step < 3) {
      var go = p.isHuman ? await this._askChoiceModal('🎫 いま ＋' + yen(v) + '！', '倍に挑戦しますか？ <strong>成功率は50%</strong>。失敗すると、この賞金は0になります。', [{ label: '🔥 倍にする！（' + yen(v * 2) + '）', value: 1 }, { label: '🍀 もらって帰る（' + yen(v) + '）', value: 0 }]) : Math.random() < (this._rankOf(p) >= 2 ? 0.6 : 0.3) ? 1 : 0;
      if (!go) break;
      step++;
      if (!this._comSkipping()) { ns.sound.drumroll(1.1); await this._beat(1200); }
      if (Math.random() < 0.5) { v *= 2; ns.sound.goal(); if (p.isHuman) this.renderer.addConfetti(ns.NODE_MAP[p.nodeId].x, ns.NODE_MAP[p.nodeId].y, 50); } else { v = 0; break; }
    }
    p.money += v;
    await this._scene(p, '🎫 宝くじイベント', v ? '🎉' : '💥', v ? (step ? step + '回連続で成功！' : '当たり！') : '欲ばりすぎた…！', v ? '賞金を持って帰ります！' : '賞金は風に乗って、海のむこうへ。', v ? '＋' + yen(v) : '賞金 0', !!v);
  };

  // ---------- 月の大ニュース（全員に起きる） ----------
  var CAT = { food: ['🍽️', 'グルメ'], leisure: ['🏖️', 'レジャー'], hotel: ['🏨', 'ホテル'] };
  ns.WORLD_NEWS = [
    ['📺', 'テレビで沖縄特集！', function (g) {
      var st = g.state, c = pick(Object.keys(CAT)), rows = [];
      st.players.forEach(function (p) { var v = 0; Object.keys(st.ownership).forEach(function (k) { var q = ns.PROPERTY_MAP[k]; if (st.ownership[k] === p.id && q && q.category === c) v += ns.propValue(st, q) * 0.12; }); v = r100(v); if (v) { p.money += v; rows.push(p.name + '　＋' + yen(v)); } });
      return [CAT[c][0] + ' ' + CAT[c][1] + 'の物件にお客さんが殺到！ 持っている社長に臨時収入です。', rows.length ? rows.join('<br>') : 'でも、まだだれも持っていなかった…', 1]; }],
    ['🤲', 'ゆいまーる基金', function (g) {
      var o = g._order(), v = r100(Math.max(1000 * g._eco(), Math.max(0, o[0].money) * 0.15)); o[0].money -= v; o[3].money += r100(v * 0.65); o[2].money += v - r100(v * 0.65);
      return ['1位の社長から、3位と4位の社長へ。助け合いの心です！', (g._secret() ? '' : o[0].name + '　−' + yen(v) + '<br>') + o[3].name + '　＋' + yen(r100(v * 0.65)) + '<br>' + o[2].name + '　＋' + yen(v - r100(v * 0.65)), 1]; }],
    ['🌪️', '大シャッフル！', function (g) {
      var l = g.state.players, a = l.map(function (p) { return p.nodeId; }); a.push(a.shift()); l.forEach(function (p, i) { p.nodeId = a[i]; });
      return ['ものすごい つむじ風！ 4人の場所がぐるっと入れかわりました！', l.map(function (p) { return p.name + ' → ' + ns.NODE_MAP[p.nodeId].shortName + '（あと' + ns.getDistance(p.nodeId, g.state.destinationId) + 'マス）'; }).join('<br>'), 1]; }],
    ['💰', '目的地に大きなスポンサー！', function (g) { g.state.carry = Math.min(1.5, (g.state.carry || 0) + 0.8); return ['いまの目的地の援助金が、いっきに増えました！', '🎯 ' + ns.NODE_MAP[g.state.destinationId].shortName + '　援助金 ' + yen(g._getGoalBonus()), 1]; }],
    ['🃏', 'カードのたなばた', function (g) { return ['空からカードがひらひら。全員に1枚ずつ！', g.state.players.map(function (p) { return p.name + '　' + card(p, ns.CARD_POOL_NICE); }).join('<br>'), 1]; }],
    ['⚡', '必殺技まつり', function (g) { g.state.players.forEach(function (p) { p.gauge = 6; }); return ['島じゅうの太鼓が鳴りひびく！ 全員のゲージが満タンに！', '⚡ 次の番で、全員が必殺技を使えます', 1]; }],
    ['🚌', '全線フリーの日', function (g) { g.state.free = g._monthNo(); return ['今月は、どの道もすいすい！', '🎲 今月はサイコロが1個ふえます', 1]; }],
    ['🏷️', '不動産フェア', function (g) { g.state.players.forEach(function (p) { p.discountActive = true; }); return ['島じゅうの物件が大安売り！', '🏷️ 全員、次に買う物件が半額', 1]; }],
    ['👹', '貧乏神の親分がやってきた', function (g) {
      var bg = g.state.binbougami, p = g._order()[0]; if (p.guard > 0) return ['いちばんのお金持ちをねらったけれど…', '🛡️ シーサーの守りで追い返した！', 1];
      bg.holderId = p.id; bg.turnsOnHolder = 0; return ['「いちばんのお金持ちは、だ〜れだ？」', '貧乏神は ' + p.name + ' のところへ！', 0]; }],
    ['⛽', 'ガソリンが急に値上がり', function (g) { var v = r100(900 * g._eco()); g.state.players.forEach(function (p) { p.money -= v; }); return ['バス会社には、つらいニュース…', '全員　−' + yen(v), 0]; }],
    ['🚢', '宝船があらわれた！', function (g) { return g._newTreasure(); }],
    ['🚢', '宝船が帰ってきた！', function (g) { return g._newTreasure(); }],
    ['📣', '最下位おうえん団', function (g) { var p = g._order()[3], v = r100(2000 * g._eco() + g._gap(p) * 0.12); p.money += v; card(p, ns.CARD_POOL_NICE); p.gauge = 6; return ['「がんばれー！」島じゅうから声援がとどきました！', p.name + '　＋' + yen(v) + '、カード1枚、ゲージ満タン', 1]; }],
    ['🎯', '目的地が変更に！', function () { return ['「やっぱり、あっちの島にしよう」と実行委員会。', '全員いっせいに、行き先が変わります！', 1, 'dest']; }]
  ];
  P._worldNews = async function () {
    var st = this.state;
    if (st.newsWait === undefined) st.newsWait = 2;
    if (--st.newsWait > 0) return;
    st.newsWait = this.isLastSpurt() ? 1 : 2 + Math.floor(Math.random() * 2);
    var used = st.newsUsed || (st.newsUsed = []), self = this;
    var pool = ns.WORLD_NEWS.map(function (_, i) { return i; }).filter(function (i) {
      return used.indexOf(i) === -1 && !(ns.WORLD_NEWS[i][0] === '🚢' && st.treasure) && !(ns.WORLD_NEWS[i][0] === '👹' && st.binbougami.holderId === null);
    });
    if (!pool.length) { st.newsUsed = used.slice(-4); return; }      // 全部のニュースが出るまで、同じものは出さない
    var k = pick(pool), n = ns.WORLD_NEWS[k];
    st.newsUsed.push(k);
    if (!this._comSkipping()) { ns.sound.settlement(); await this._banner('📢', '月の大ニュース！', '全員に関係のあるできごとです'); }
    var r = n[2](this);
    if (r[0] === null) return;
    await this._scene(null, '📢 月の大ニュース', n[0], n[1], r[0], r[1], r[2]);
    if (r[3] === 'dest') await this._changeDest();
  };

  // ---------- 宝船：地図のどこかに出て、最初に通った社長がもらう ----------
  P._newTreasure = function () {
    var st = this.state, l = this._order()[3], c = far(l.nodeId, 7, 13);   // 最下位の社長が、少しだけ有利な所に出る
    if (!c.length) c = ns.STATIONS;
    var s = pick(c);
    st.treasure = { id: s.id, until: this._monthNo() + 7, v: 7000 };
    this.renderer.focusOn(s.x, s.y, 0.3);
    return ['お宝を積んだ船が、【' + s.name + '】に着きました！ 最初に<strong>通った</strong>社長のものです。', '💎 ' + yen(r100(7000 * this._eco())) + '（7か月以内）', 1];
  };
  var visit0 = P._visit;
  P._visit = async function (p, n) {
    var t = this.state.treasure;
    if (t && t.id === n.id) {
      var v = r100(t.v * this._eco());
      this.state.treasure = null;
      p.money += v;
      this.renderer.addConfetti(n.x, n.y, 90);
      ns.sound.goal();
      await this._scene(p, '🚢 宝船', '💎', '宝船のお宝を手に入れた！！', '金銀サンゴが、ざっくざく！', '＋' + yen(v), 1);
    }
    return visit0.call(this, p, n);
  };

  // ---------- 月がわり ----------
  var tick0 = P._monthTick;
  P._monthTick = function () {
    var st = this.state, t = st.treasure;
    st.carry = Math.min(1.5, (st.carry || 0) + 0.06);
    if (t && this._monthNo() > t.until) { st.treasure = null; this.addLog('🚢 宝船は、だれにも見つからずに帰っていった…', 'bad'); }
    if (this.isLastSpurt() && !st.spurtOrder) st.spurtOrder = this._order().map(function (p) { return p.id; });
    tick0.call(this);
  };
  var season0 = P._triggerSeasonalEvent;
  P._triggerSeasonalEvent = async function () {
    await season0.call(this);
    var st = this.state;
    if (this.isLastSpurt() && st.month === 1) {
      var self = this;
      await this.showEventModal({ badge: '🔥 のこり3か月！', title: 'ラストスパート！！', body: '<p>ここから決算まで、<strong>全員の資産と順位をかくします。</strong> だれが勝っているかは、最後の発表まで分かりません！</p><p>目的地の援助金も大幅アップ。<strong>順位が下の社長ほど大きい</strong>ので、まだまだ逆転できます！</p><div class="spurt">' +
        st.spurtOrder.map(function (id, i) { return '<div style="--c:' + ns.CHARACTERS[id].color + '"><img src="' + ns.CHARACTERS[id].avatar + '" alt=""><b>援助金<br><i>' + ns.SPURT[i] + '倍</i></b></div>'; }).join('') + '</div>', buttonText: '最後の勝負だ！' });
      this.updateHUD();
      return;
    }
    if ([5, 8, 10].indexOf(st.month) === -1) await this._worldNews();
    this.updateHUD();
  };

  // ---------- 最後の大勝負（最終年の3月の終わり、決算の前） ----------
  P._lastBattle = async function () {
    var st = this.state, order = (st.spurtOrder || this._order().map(function (p) { return p.id; })).slice().reverse(), self = this, skip = false;
    var human = st.players.some(function (p) { return p.isHuman; });
    await this.showEventModal({ badge: '⚔️ 最終決戦', title: 'キングキジムナーとの大勝負！！', image: 'assets/king_kijimuna.jpg', body: '<p>「さいごに、オレさまと勝負するさー！」</p><p>持ち金の一部を賭けて、サイコロ勝負。<strong>勝てば賭け金が増え、負ければ失います。</strong> 見送ってもかまいません。</p><p class="sub-note">1月の時点で3位・4位だった社長は、サイコロが3個（ほかは2個）。大魔王は2個です。</p>', buttonText: 'うけて立つ！' });
    for (var i = 0; i < 4; i++) {
      var p = st.players[order[i]], dice = i < 2 ? 3 : 2, cash = Math.max(0, p.money), max = ns.calcTotalAssets(st, p) * 0.2, rate;   // 賭けられるのは、総資産の2割まで（長い年数で持ち金ばかりになっても、ここだけで決まらないように）
      if (cash < 1000) { this.addLog('⚔️ ' + p.name + 'は持ち金が足りず、大勝負を見送った', 'info'); continue; }
      if (p.isHuman) rate = await this._askChoiceModal('⚔️ ' + p.name + 'の大勝負', 'サイコロは <strong>' + dice + '個</strong>（キングは2個）。合計が大きいほうが勝ち！　いまの持ち金は ' + yen(cash) + ' です。', [0.5, 0.25, 0.1].filter(function (r, i, a) { return !i || cash * a[i - 1] <= max || cash * r < max; }).map(function (r) { return { label: (cash * r > max ? '🔥 上限（総資産の2割）' : r === 0.5 ? '🔥 半分' : r === 0.25 ? '⚔️ 4分の1' : '🍀 1割') + 'を賭ける（' + yen(r100(Math.min(max, cash * r))) + '）', value: r }; }).concat([{ label: '🙅 見送る', value: 0 }]));
      else rate = i < 2 ? pick([0.5, 0.5, 0.25]) : pick([0, 0.1, 0.25]);
      if (!rate) { this.addLog('🙅 ' + p.name + 'は大勝負を見送った', 'info'); continue; }
      var v = r100(Math.min(max, cash * rate)), win = await this._versus('⚔️ 最後の大勝負！', p.name + 'が ' + yen(v) + ' を賭けた！', side(p, dice), { name: 'キングキジムナー', img: 'assets/king_kijimuna.jpg', color: '#4a148c', dice: 2 }, false);
      p.money += win ? v : -v;
      this.addLog('⚔️ ' + p.name + 'はキングに' + (win ? '勝って ＋' : '負けて −') + yen(v) + '！', win ? 'good' : 'bad');
      this.updateHUD();
    }
  };

  // ---------- 今月だけサイコロが1個ふえる ----------
  var roll0 = P.rollAndMove;
  P.rollAndMove = function (n) { return roll0.call(this, n + (this.state.free === this._monthNo() ? 1 : 0)); };

  // ---------- リーチと首位交代の知らせ ----------
  function band(cls, img, text, color, ms) {
    var d = document.createElement('div');
    d.className = 'reach ' + cls; d.style.setProperty('--c', color);
    d.innerHTML = '<div><img src="' + img + '" alt=""><span>' + text + '</span></div>';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, ms);
  }
  var turn0 = P._turnStart;
  P._turnStart = function (p) {
    turn0.call(this, p);
    if (this._comSkipping()) return;
    var d = ns.getDistance(p.nodeId, this.state.destinationId), st = this.state, top = this._order()[0].id, c = ns.CHARACTERS;
    if (st.year * 12 + st.month > 18 && !this._secret() && st.topId !== undefined && st.topId !== top) { band('top', c[top].avatar, '首位交代！ ' + st.players[top].name + 'が1位に！', c[top].color, 2300); ns.sound.monopoly(); }
    else if (d >= 1 && d <= 6) { band('', c[p.id].avatar, 'リーチ！ 目的地まで あと' + d + 'マス', c[p.id].color, 1900); ns.sound.drum(); }
    st.topId = top;
  };

  // ---------- 番の終わりに、会話を読み終わるまで待つ ----------
  var endTurn0 = P._endOfTurnPhase;
  P._endOfTurnPhase = async function (p, quiet) { await this._talkDone(); if (!quiet) await this._readDone(); return endTurn0.call(this, p, quiet); };

  // ---------- 地図の宝船 ----------
  var R = ns.MapRenderer.prototype;
  R._drawTreasure = function (ctx, t) {
    var q = this.gameState.treasure;
    if (!q) return;
    var n = ns.NODE_MAP[q.id], k = this.markScale(), y = n.y - (46 + Math.sin(t * 3) * 5) * k;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#ff8a2b'; ctx.lineWidth = 4 * k;
    ctx.beginPath(); ctx.arc(n.x, y, 24 * k, 0, 7); ctx.fill(); ctx.stroke();
    ns.drawIcon(ctx, 'takarabune', n.x, y, 42 * k);
    ctx.restore();
  };
})(window.OkinawaBusTetsu);
