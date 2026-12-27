// 沖縄バス鉄 - 船と飛行機の移動・依頼・スタンプ・必殺技・ミニゲーム・会話・記録帳
(function (ns) {
  var P = ns.Game.prototype;
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var yen = function (v) { return ns.formatMoney(v); };
  var round100 = function (v) { return Math.round(v / 100) * 100; };
  var REC_KEY = 'okinawa_bus_tetsu_record';

  ns.TYPHOON_REGIONS = ['那覇', '慶良間・久米', '宮古', '八重山', '大東', '北部離島'];
  ns.REGIONS = ['那覇', '南部', '中部', '北部', 'やんばる', '北部離島', '慶良間・久米', '大東', '宮古', '八重山', '海の上'];
  var REGION_INFO = {
    '那覇': ['🏯', '琉球王国の都へ'], '南部': ['🌾', '祈りと海人の里'], '中部': ['🎸', 'チャンプルー文化の街'], '北部': ['🐋', '美ら海リゾート'], 'やんばる': ['🌳', '世界自然遺産の森'],
    '北部離島': ['⛰️', 'タッチューと古王の島'], '慶良間・久米': ['🐢', 'ケラマブルーの海'], '大東': ['🎋', '絶海の孤島！ 沖縄のはるか東'], '宮古': ['🏖️', '東洋一の白い砂浜'], '八重山': ['🐃', '日本の南と西の果て'], '海の上': ['🎣', '海の上にも駅がある！']
  };

  // ---------- 必殺技 ----------
  ns.SKILLS = [
    { name: '魔よけの咆哮', icon: '🦁', desc: '貧乏神を一番の金持ちへ吹き飛ばし、3ターンのあいだ妨害と貧乏神を寄せつけない！ 魔よけのお礼金ももらえる。このあとサイコロも振れる。' },
    { name: '韋駄天ダッシュ', icon: '💨', desc: '1〜8マスの好きな数だけ進める！ 走ったマスの数だけ、速達のごほうびももらえる。' },
    { name: '黒潮ビッグウェーブ', icon: '🌊', desc: 'ライバル全員から持ち金の5%をさらう！ このあとサイコロも振れる。' },
    { name: '竜宮の使い', icon: '🐢', desc: '目的地にいちばん近い港か空港までひとっ泳ぎ！ このあとサイコロも振れる。' }
  ];
  var GAUGE = 6;

  P._ensureState = function () {
    var st = this.state;
    st.levels = st.levels || {};
    ns.setProjectPrices(st.totalYears);
    if (st.typhoon === undefined) st.typhoon = null;
    ns.typhoonRegion = st.typhoon ? st.typhoon.region : null;
    st.players.forEach(function (p) {
      p.gauge = p.gauge || 0;
      p.guard = p.guard || 0;
      p.stamps = p.stamps || {};
      p.spots = p.spots || {};
      p.regions = p.regions || {};
      p.regionDone = p.regionDone || {};
      p.questsDone = p.questsDone || 0;
      p.fishTotal = p.fishTotal || 0;
      p.quest = p.quest || null;
      p.regions[ns.NODE_MAP[p.nodeId].region] = 1;
      p.stamps[p.nodeId] = 1;
    });
  };

  // 景気：できごとの金額の倍率。1年目は1倍で、決算のたびにみんなの収入に合わせて上がる
  // （目的地の援助金は state.econ をそのまま使い、できごとはその半分。ゴールがいちばん得になるように）
  P._eco = function () { return Math.max(1 + (this.state.year - 1) * 0.4, (this.state.econ || 0) * 0.5); };

  P._monthNo = function () { return this.state.year * 12 + (this.state.month + 8) % 12; };

  P._turnStart = function (p) {
    p.gauge = Math.min(GAUGE, p.gauge + 1);
    if (p.guard > 0) p.guard--;
    if (p.quest && this._monthNo() > p.quest.until) {
      this.addLog('📦 ' + p.name + 'の依頼「' + p.quest.item + '」は期限切れ…', 'bad');
      p.quest = null;
    }
    if (!p.isHuman && !p.quest) p.quest = this._makeQuests(p)[0];
    this._turnShow(p);
    this._bgm();
    this.updateHUD();
  };

  P._bgm = function () {
    var st = this.state;
    if (!st) return;
    var r = ns.NODE_MAP[st.players[st.currentPlayerIndex].nodeId].region;
    var mode = st.binbougami.isKing || st.typhoon ? 'typhoon' : this.isLastSpurt() ? 'final' : /那覇|南部|中部|北部$|やんばる/.test(r) ? 'normal' : 'island';
    ns.sound.startBgm(mode);
  };

  P.useSkill = async function (p) {
    if (p.gauge < GAUGE) { this.showToast('⚡ 必殺技ゲージがまだたまっていません（' + p.gauge + '/' + GAUGE + '）'); return false; }
    var sk = ns.SKILLS[p.id], st = this.state, self = this;
    if (p.isHuman) {
      if (p.id === 3 && this._turtleHub() === null) { this.showToast('台風で海が荒れていて使えません！'); return false; }
      var ok = await this._askChoiceModal(sk.icon + ' 必殺技「' + sk.name + '」', sk.desc, p.id === 1
        ? [1, 2, 3, 4, 5, 6, 7, 8].map(function (v) { return { label: v + ' マス進む', value: v }; })
        : [{ label: '⚡ 発動する！', value: 1 }]);
      if (ok === null) return false;
    }
    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    p.gauge = 0;
    this._talk(p, 'skill');
    await this._cutIn(ns.CHARACTERS[p.id].avatar, sk.icon + ' ' + sk.name + '！！', ns.CHARACTERS[p.id].color);
    this.addLog('⚡ ' + p.name + 'の必殺技「' + sk.name + '」が炸裂！', 'highlight');
    if (p.id === 1) {
      var steps = p.isHuman ? ok : Math.min(8, Math.max(1, ns.getDistance(p.nodeId, st.destinationId)));
      var tip = round100(300 * steps * this._eco()), from = ns.NODE_MAP[p.nodeId];
      p.money += tip;
      this.renderer.addFloatingText(from.x, from.y, '💨 速達 +' + yen(tip), '#40c4ff');
      this.addLog('💨 ' + p.name + 'は速達のごほうび ' + yen(tip) + ' をもらった！', 'good');
      await this._startMovement(p, steps);
      return true;
    }
    if (p.id === 0) {
      p.guard = 3;
      var bg = st.binbougami;
      if (bg.holderId === p.id) {
        bg.holderId = ns.AI._pickBestRival(st, p);
        bg.turnsOnHolder = 0;
        this.addLog('🦁 貧乏神は ' + st.players[bg.holderId].name + ' へ飛んでいった！', 'good');
        this._talk(st.players[bg.holderId], 'binbouGet');
      }
      var th = round100(3600 * this._eco()), at = ns.NODE_MAP[p.nodeId];
      p.money += th;
      this.renderer.addFloatingText(at.x, at.y, '🙏 お礼金 +' + yen(th), '#40c4ff');
      this.addLog('🙏 島の人たちから ' + p.name + ' へ魔よけのお礼 ' + yen(th) + '！', 'good');
    } else if (p.id === 2) {
      var sum = 0;
      st.players.forEach(function (q) {
        if (q.id === p.id) return;
        if (q.guard > 0) { self.addLog('🛡️ ' + q.name + 'は波をはね返した！', 'good'); return; }
        var v = round100(Math.max(300 * self._eco(), q.money * 0.05));
        q.money -= v;
        sum += v;
      });
      p.money += sum;
      var n = ns.NODE_MAP[p.nodeId];
      this.renderer.addFloatingText(n.x, n.y, '+' + yen(sum), '#40c4ff');
      this.addLog('🌊 大波で合計 ' + yen(sum) + ' をさらった！', 'good');
    } else {
      await this._flyTo(p, this._turtleHub(), false);
      await this._settleWalk(p, [p.nodeId]);
    }
    this.updateHUD();
    await this._delay(700);
    if (p.isHuman) {
      this.phase = 'command';
      this.el.actionPanel.style.display = 'flex';
      this.updateHUD();
    }
    return false;
  };

  P._turtleHub = function () {
    var id = ns.nearestHub(this.state.destinationId);
    return ns.typhoonRegion && ns.NODE_MAP[id].region === ns.typhoonRegion ? null : id;
  };

  // COMの必殺技。その番の行動を使い切ったら true
  P._comTrySkill = async function (p) {
    if (p.gauge < GAUGE) return false;
    var st = this.state, d = ns.getDistance(p.nodeId, st.destinationId);
    if (p.id === 1 && d > 8) return false;
    if (p.id === 0 && st.binbougami.holderId !== p.id && Math.random() < 0.3) return false;
    if (p.id === 3) {
      var h = this._turtleHub();
      if (h === null || ns.getDistance(h, st.destinationId) > d - 5) return false;
    }
    return this.useSkill(p);
  };

  // 画面を横切るカットイン
  P._cutIn = async function (img, text, color) {
    var d = document.createElement('div');
    d.className = 'cutin';
    d.style.setProperty('--c', color);
    d.innerHTML = '<div class="cutin-band"><img src="' + img + '" alt=""><span>' + text + '</span></div>';
    document.body.appendChild(d);
    ns.sound.monopoly();
    await this._delay(1500);
    d.remove();
  };

  // ---------- 移動（バス・船・飛行機） ----------
  P._travel = async function (p, toId) {
    var from = p.nodeId, e = ns.getEdge(from, toId), r = this.renderer, fast = this._rate(), ms;
    if (e.kind === 'air') ms = Math.max(650, Math.min(1500, e.len * 0.16));
    else if (e.kind === 'sea') ms = Math.max(420, Math.min(1200, 260 + e.len * 0.3));
    else ms = Math.max(210, Math.min(520, e.len * 1.9));
    if (!r.lockCam) r.targetZoom = Math.max(0.1, Math.min(0.92, e.kind === 'air' || e.kind === 'sea' ? 900 / e.len : 0.92));
    var kind0 = this._lastKind;
    this._lastKind = e.kind;
    if (!kind0 && /^(road|bridge|hw)$/.test(e.kind)) ns.sound.bus();
    if (e.kind === 'air' && kind0 !== 'air') { ns.sound.plane(); this._talk(p, 'air'); }
    if (e.kind === 'sea' && kind0 !== 'sea') { ns.sound.horn(); this._talk(p, 'sea'); }
    await r.moveAlong(p.id, from, toId, ms * fast);
    p.nodeId = toId;
    if (e.kind === "air" || e.kind === "sea") this._bgm();
  };

  // 通った道のりの精算：運賃・スタンプ・依頼・上陸・貧乏神
  P._settleWalk = async function (p, path) {
    this._lastKind = null;
    var fare = round100(ns.pathFare(path) * Math.max(1, this._eco() * 0.6)), n = ns.NODE_MAP[p.nodeId];
    if (fare > 0) {
      p.money -= fare;
      this.renderer.addFloatingText(n.x, n.y + 26, '✈️ 運賃 -' + yen(fare), '#ffcc80');
      this.addLog('✈️ ' + p.name + 'は飛行機で移動！ 運賃 ' + yen(fare), 'info');
    }
    await this._checkPassByBinbougami(p, path.slice(1));
    for (var i = 0; i < path.length; i++) await this._visit(p, ns.NODE_MAP[path[i]]);
    this.updateHUD();
  };

  P._visit = async function (p, n) {
    var st = this.state;
    // はじめての地域に上陸
    if (!p.regions[n.region] && n.region !== '空の上' && n.region !== '海の上') {
      this._talk(p, 'island');
      p.regions[n.region] = 1;
      var gift = round100((n.region === '大東' ? 4000 : 1000) * this._eco());
      p.money += gift;
      this.addLog((n.region === '大東' ? '🌺 ' + p.name + 'がはるばる大東へ初上陸！' : '🏝️ ' + p.name + 'が【' + n.region + '】に初上陸！') + ' 記念に ' + yen(gift), 'good');
      if (p.isHuman) await this._banner(REGION_INFO[n.region][0], n.region + (n.region === '大東' ? '諸島 上陸！！' : ' エリア到着！'), REGION_INFO[n.region][1] + '　上陸記念 +' + yen(gift));
    }
    if (n.type === 'station' && !p.stamps[n.id]) {
      p.stamps[n.id] = 1;
      if (p.isHuman) { this._rec({ st: n.id }); ns.sound.stamp(); this.renderer.addFloatingText(n.x, n.y - 30, '📔 スタンプ！', '#ff80ab'); }
      var c = Object.keys(p.stamps).length;
      if (c % 10 === 0) {
        var b = round100(c * 120 * this._eco()), card = pick(ns.CARD_POOL_NICE);
        p.money += b;
        if (p.cards.length < 8) p.cards.push(card); else card = null;
        this.addLog('📔 ' + p.name + 'のスタンプが' + c + '個！ ' + yen(b) + (card ? 'と【' + ns.CARDS[card].name + '】' : '') + 'を獲得！', 'goal');
        if (p.isHuman) this.showToast('📔 スタンプ' + c + '個達成！ +' + yen(b) + (card ? '＋' + ns.CARDS[card].name : ''));
      }
      var all = ns.STATIONS.filter(function (s) { return s.region === n.region; });
      if (!p.regionDone[n.region] && all.every(function (s) { return p.stamps[s.id]; })) {
        p.regionDone[n.region] = 1;
        var g = round100(all.length * 900 * this._eco());
        p.money += g;
        this.addLog('🏅 ' + p.name + 'が【' + n.region + '】のスタンプを全部集めた！ ' + yen(g) + ' 獲得！', 'goal');
        if (p.isHuman) {
          ns.sound.goal();
          this.renderer.addConfetti(n.x, n.y, 60);
          await this.showEventModal({ badge: '🏅 スタンプ制覇！', title: '【' + n.region + '】を完全制覇！', body: '<p class="big-money-gain">制覇ボーナス ＋' + yen(g) + '！</p><p>全' + all.length + 'か所のスタンプがそろいました！</p>', buttonText: 'やったー！' });
        }
      }
    }
    if (p.quest && p.quest.toId === n.id) {
      var q = p.quest;
      p.quest = null;
      p.money += q.reward;
      p.questsDone++;
      p.gauge = Math.min(GAUGE, p.gauge + 1);
      ns.sound.buy();
      this.renderer.addFloatingText(n.x, n.y, q.icon + ' 配達完了 +' + yen(q.reward), '#ea80fc');
      this.addLog('📦 ' + p.name + 'が「' + q.item + '」を【' + n.shortName + '】へ配達！ 報酬 ' + yen(q.reward) + '！', 'good');
      if (p.isHuman) await this.showEventModal({ badge: '📦 依頼達成！', title: q.icon + ' ' + q.item + 'を届けた！', body: '<p class="quest-talk">「' + pick(['にふぇーでーびる！（ありがとう）', '待ってたさ〜！ 助かったよ', '遠い所からありがとうねぇ', 'これこれ！ これが食べたかったわけよ']) + '」</p><p class="big-money-gain">報酬 ＋' + yen(q.reward) + '！</p><p class="sub-note">⚡ 必殺技ゲージも1つたまりました</p>', buttonText: 'また来るね！' });
    }
  };

  P._banner = async function (icon, title, sub) {
    var b = this.el.regionBanner;
    b.innerHTML = '<div class="rb-icon">' + icon + '</div><div><div class="rb-title">' + title + '</div><div class="rb-sub">' + sub + '</div></div>';
    b.classList.add('show');
    ns.sound.settlement();
    await this._delay(2300);
    b.classList.remove('show');
  };

  // 空港・港へひとっ飛び（道を通らない移動）
  P._flyTo = async function (p, toId, air) {
    var kb = !air && ns.KEEBIN.indexOf(toId) !== -1;
    if (air) ns.sound.plane(); else if (kb) ns.sound.whistle(); else ns.sound.horn();
    this.renderer.fitNodes([p.nodeId, toId]);
    await this._delay(700);
    p.nodeId = toId;
    if (e.kind === "air" || e.kind === "sea") this._bgm();
    await this._delay(900);
    this.renderer.focusNode(toId, 0.92);
    this.addLog((air ? '🛫 ' : kb ? '🚂 ' : '⛴️ ') + p.name + 'は【' + ns.NODE_MAP[toId].name + '】へひとっ飛び！', 'highlight');
    this.updateHUD();
  };

  P._askHub = function (p, card) {
    var air = card.place === 'air', kb = card.place === 'keebin', dest = this.state.destinationId;
    var list = ns.NODES.filter(function (n) { return (kb ? ns.KEEBIN.indexOf(n.id) !== -1 : air ? n.isAirport : n.isPort) && n.id !== p.nodeId && n.region !== ns.typhoonRegion; });
    list.sort(function (a, b) { return ns.getDistance(a.id, dest) - ns.getDistance(b.id, dest); });
    return this._askChoiceModal(card.icon + ' ' + card.name, '行き先を選んでください（目的地に近い順）', list.map(function (n) {
      return { label: (kb ? '🚂 ' : air ? '✈️ ' : '⚓ ') + n.name + '（' + n.region + '・目的地まで' + ns.getDistance(n.id, dest) + 'マス）', value: n.id };
    }));
  };

  // ---------- 台風 ----------
  P._setTyphoon = function (region, months) {
    this.state.typhoon = region ? { region: region, left: months } : null;
    ns.typhoonRegion = region || null;
    this._bgm();
  };
  P._monthTick = function () {
    var st = this.state, m = st.month;
    if (st.typhoon && --st.typhoon.left <= 0) {
      this.addLog('🌤️ 【' + st.typhoon.region + '】の台風が去り、船と飛行機が動きだした！', 'good');
      this._setTyphoon(null);
    } else if (!st.typhoon && m >= 7 && m <= 10 && Math.random() < 0.45) {
      this._setTyphoon(pick(ns.TYPHOON_REGIONS), 1 + Math.floor(Math.random() * 2) + 1);
      ns.sound.typhoon();
      this.addLog('🌀 台風発生！ 【' + st.typhoon.region + '】の船と飛行機が欠航！', 'bad');
      this.showToast('🌀 ' + st.typhoon.region + 'に台風！ 船・飛行機は欠航です');
    }
    if (this.isLastSpurt() && m === 1) {
      this.addLog('🔥 ラストスパート！ ここから目的地の援助金が2倍！', 'goal');
      this._banner('🔥', 'ラストスパート！！', '3月の決算まで、目的地の援助金が2倍！');
    }
  };

  // ---------- 依頼（配達） ----------
  var GOODS = {
    '那覇': [['ちんすこう', '🍪'], ['やちむんの壺', '🏺'], ['紅型の着物', '👘']], '南部': [['とれたてイマイユ（鮮魚）', '🐟'], ['琉球ガラス', '🥃'], ['沖縄天ぷら', '🍤']], '中部': [['紅いもタルト', '🍠'], ['エイサー太鼓', '🥁'], ['島にんじん', '🥕']],
    '北部': [['パイナップル', '🍍'], ['オリヨンな生ビール', '🍺'], ['ジンベエぬいぐるみ', '🦈']], 'やんばる': [['シークヮーサー', '🍋'], ['芭蕉布', '🧶'], ['奥みどりの新茶', '🍵']], '北部離島': [['島らっきょう', '🧅'], ['伊江牛', '🥩'], ['ピーナツ菓子', '🥜']],
    '慶良間・久米': [['粟国の塩', '🧂'], ['車エビ', '🦐'], ['久米島紬', '👘']], '大東': [['大東寿司', '🍣'], ['ラム酒', '🍾'], ['月桃せっけん', '🧼']], '宮古': [['完熟マンゴー', '🥭'], ['雪塩', '🧂'], ['宮古上布', '🧣']], '八重山': [['石垣牛', '🐂'], ['八重山ミンサー', '🎀'], ['黒真珠', '🖤']],
    '海の上': [['とれたてマグロ', '🐟'], ['サンゴの苗', '🪸']], '空の上': [['空弁', '🍱']]
  };
  P._makeQuests = function (p) {
    var self = this, here = ns.NODE_MAP[p.nodeId], out = [], used = {};
    [[3, 6, '🚌 近場'], [7, 11, '🚀 中距離'], [12, 20, '🌏 大冒険']].forEach(function (rg) {
      var c = ns.STATIONS.filter(function (s) { var d = ns.getDistance(p.nodeId, s.id); return d >= rg[0] && d <= rg[1] && s.id !== self.state.destinationId && !used[s.id]; });
      if (!c.length) return;
      var t = pick(c), d = ns.getDistance(p.nodeId, t.id), g = pick(GOODS[here.region] || GOODS['那覇']);
      used[t.id] = 1;
      out.push({ item: g[0], icon: g[1], toId: t.id, kind: rg[2], dist: d, reward: round100((500 + d * 260) * self._eco()), until: self._monthNo() + 3 + Math.ceil(d / 3) });
    });
    return out;
  };
  P.openQuestBoard = async function (p, reselect) {
    var qs = this._makeQuests(p), self = this;
    if (reselect && p.quest) {
      var q0 = p.quest, a = await this._askChoiceModal('📦 いまの依頼', q0.icon + ' <strong>' + q0.item + '</strong> を <strong>' + ns.NODE_MAP[q0.toId].name + '</strong>（' + ns.NODE_MAP[q0.toId].region + '）へ。報酬 ' + yen(q0.reward) + '、残り ' + (q0.until - this._monthNo()) + 'か月。', [{ label: '🗺️ 届け先を地図で見る', value: 'map' }, { label: '🔁 この依頼をやめて、新しい依頼を選ぶ', value: 'new' }]);
      if (a === 'map') { this.renderer.focusNode(q0.toId, 0.7); return; }
      if (a !== 'new') return;
    }
    if (!qs.length) return;
    var pickQ = await this._askChoiceModal('📦 依頼けいじ板', '届け先を<strong>通りすぎるだけ</strong>で配達完了！ どれを引き受けますか？', qs.map(function (q) {
      var n = ns.NODE_MAP[q.toId];
      return { label: '<span class="q-kind">' + q.kind + '</span> ' + q.icon + ' ' + q.item + ' → <strong>' + n.name + '</strong><br><small>' + n.region + '・' + q.dist + 'マス先・期限' + (q.until - self._monthNo()) + 'か月</small> <span class="q-pay">' + yen(q.reward) + '</span>', value: q };
    }));
    if (pickQ) { p.quest = pickQ; this.addLog('📦 ' + p.name + 'が依頼を引き受けた：' + pickQ.item + ' → ' + ns.NODE_MAP[pickQ.toId].shortName, 'info'); }
    this.updateHUD();
  };

  // ---------- 増資 ----------
  P._upgrade = function (p, prop) {
    var st = this.state, lv = st.levels[prop.id] || 0, cost = round100(prop.price * 0.6);
    if (lv >= 3 || p.money < cost || st.ownership[prop.id] !== p.id) return false;
    p.money -= cost;
    st.levels[prop.id] = lv + 1;
    ns.sound.buy();
    this.addLog('★ ' + p.name + 'が「' + prop.name + '」に増資！ ' + '★'.repeat(lv + 1), 'good');
    this.updateHUD();
    return true;
  };
  P._comUpgrade = function (p, node) {
    var self = this, df = this.state.difficulty;
    if (df === 'easy' || (df === 'normal' && Math.random() < 0.75)) return;
    node.properties.slice().sort(function (a, b) { return b.rate - a.rate; }).forEach(function (pr) {
      if (self.state.ownership[pr.id] === p.id && p.money > pr.price * 0.6 + 6000) self._upgrade(p, pr);
    });
  };

  // ---------- HUD（依頼・ゲージ・スタンプ・行き先ボタン） ----------
  P._updateFunHUD = function (cur) {
    var st = this.state, sk = ns.SKILLS[cur.id];
    this.el.skillLabel.innerHTML = sk.name + '<span class="gauge">' + '●'.repeat(cur.gauge) + '○'.repeat(GAUGE - cur.gauge) + '</span>';
    this.el.btnSkill.querySelector('.ab-icon').textContent = sk.icon;
    this.el.btnSkill.classList.toggle('ready', cur.gauge >= GAUGE);
    var me = cur.isHuman ? cur : st.players.filter(function (p) { return p.isHuman; })[0];
    if (!me) { this.el.missionBox.innerHTML = '<div class="sub-note">全員COMの観戦モードです</div>'; return; }
    var q = me.quest, c = Object.keys(me.stamps).length;
    this.el.missionBox.innerHTML = '<div class="ms-row">📦 ' + (q ? q.icon + ' <strong>' + q.item + '</strong> → ' + ns.NODE_MAP[q.toId].shortName + '（' + ns.NODE_MAP[q.toId].region + '）<br><small>あと' + ns.getDistance(me.nodeId, q.toId) + 'マス・残り' + (q.until - this._monthNo()) + 'か月・報酬' + yen(q.reward) + '</small>' : '依頼なし') + '</div>' +
      '<div class="ms-row">📔 スタンプ <strong>' + c + '</strong> / ' + ns.STATIONS.length + '<div class="ms-bar"><i style="width:' + (c / ns.STATIONS.length * 100) + '%"></i></div></div>' +
      (st.typhoon ? '<div class="ms-row ms-ty">🌀 ' + st.typhoon.region + '：船・飛行機 欠航中</div>' : '');
  };

  P._renderMoveChips = function (ms) {
    var dest = this.state.destinationId, ids = Object.keys(ms.reachable), me = this.state.players[this.state.currentPlayerIndex];
    ids.sort(function (a, b) { return ns.getDistance(a, dest) - ns.getDistance(b, dest); });
    var icon = { station: '🚌', plus: '🔵', minus: '🔴', card: '🟡', shop: '🟢', nice: '✨', quiz: '🟣', sea: '🌊', sky: '☁️' };
    this.el.moveChips.innerHTML = ids.slice(0, 6).map(function (id, i) {
      var n = ns.NODE_MAP[id], full = ms.path.concat(ms.reachable[id]), fare = ns.pathFare(full), q = me.quest && full.indexOf(me.quest.toId) !== -1;
      return '<button class="chip' + (id === dest ? ' chip-goal' : i === 0 ? ' chip-best' : '') + '" data-go="' + id + '">' + (id === dest ? '🎯' : n.isSea ? '🎣' : icon[n.type]) + ' ' + (n.type === 'station' ? n.shortName : n.type === 'sky' ? ns.NODE_MAP[n.id.replace(/^sky_naha_airport_|_\d+$/g, '')].shortName + '方面の空' : n.name.replace(/（.*）/, '')) + (q ? ' 📦' : '') + (fare ? ' <small>✈️' + yen(fare) + '</small>' : '') + ' <small>残' + ns.getDistance(id, dest) + '</small></button>';
    }).join('');
  };

  // ---------- 早送りしたCOMの動きのまとめ（自分の番の始めに数秒だけ出す） ----------
  P._comRecap = function (player) {
    var st = this.state, box = document.getElementById('com-recap'), notes = this._comNotes || (this._comNotes = []);
    var count = function (id) { return Object.keys(st.ownership).filter(function (k) { return st.ownership[k] === id; }).length; };
    if (!player.isHuman) {
      notes.push({ p: player, from: player.nodeId, props: count(player.id), goals: player.goalCount, assets: ns.calcTotalAssets(st, player) });
      return;
    }
    this._comNotes = [];
    clearTimeout(this._recapTimer);
    if (!notes.length || !(this.speedMode === 'com' || this._skipCom)) { box.classList.remove('show'); return; }
    box.innerHTML = '<b>⏩ 早送り中のできごと</b>' + notes.map(function (n) {
      var d = ns.calcTotalAssets(st, n.p) - n.assets, b = count(n.p.id) - n.props, here = ns.NODE_MAP[n.p.nodeId];
      return '<div>' + ns.CHARACTERS[n.p.id].emoji + ' ' + (n.p.goalCount > n.goals ? '🎉 ゴール！ ' : '') + (n.from === n.p.nodeId ? here.shortName + 'に滞在' : '→ ' + here.shortName) + (b ? '　🏢' + (b > 0 ? '+' : '') + b : '') +
        ' <i class="' + (d < 0 ? 'dn' : 'up') + '">' + (d < 0 ? '−' : '＋') + yen(Math.abs(d)) + '</i></div>';
    }).join('');
    box.classList.add('show');
    this._recapTimer = setTimeout(function () { box.classList.remove('show'); }, 7000);
  };

  // ---------- はじめてガイド（最初の2回のゲームだけ、手番ごとに1つずつ） ----------
  var GUIDE_KEY = 'okinawa_bus_tetsu_guide_off';
  var GUIDE = [
    '<strong>🎲サイコロ</strong>をふって、出た数だけ進もう！ 右上の<strong>赤い札の矢印</strong>が、🎯目的地の方向だよ。',
    '<strong>オレンジのバス停</strong>では物件が買えるよ。買っておくと、毎年3月の決算で収入が入るさー！',
    '地図の<strong>❗</strong>は<strong>ご当地イベント</strong>。ぴったり止まると、2択の出来事が起きるよ！',
    '遠いときは<strong>🃏カード</strong>！ 急行バスカードならサイコロを2個ふれるよ。',
    '<strong>⚓港</strong>から船、<strong>✈️空港</strong>から飛行機に乗れるよ。船は無料、飛行機は運賃がかかるけど速い！',
    '<strong>📦依頼</strong>の荷物は、紫の「届け先」を通るだけで配達完了。目的地のついでに寄ってみて！',
    '地図の<strong>🏗️</strong>は「夢の大事業」。とても高いけど、建てると毎年大きな収入が入るよ。いつか目指してみて！',
    '<strong>⚡必殺技</strong>は、毎ターンたまる●が6つそろうと使えるよ。ここぞという時にどうぞ！'
  ];
  P._showGuide = function () {
    var st = this.state, box = document.getElementById('guide-tip'), off = false;
    try { off = !!localStorage.getItem(GUIDE_KEY); } catch (e) {}
    var i = st.guideNo || 0;
    if (off || i >= GUIDE.length || this._getRec().plays > 2) { box.style.display = 'none'; return; }
    st.guideNo = i + 1;
    box.innerHTML = '<span class="gt-face">👩‍✈️</span><div><b>バスガイドのひとこと ' + (i + 1) + '/' + GUIDE.length + '</b><p>' + GUIDE[i] + '</p></div><button type="button" class="gt-off">もう出さない</button>';
    box.style.display = 'flex';
    box.querySelector('.gt-off').onclick = function () {
      try { localStorage.setItem(GUIDE_KEY, '1'); } catch (e) {}
      box.style.display = 'none';
    };
  };

  // ---------- ミニゲームの共通部分 ----------
  P._miniModal = function (title, badge, inner) {
    this._mini = true;
    this._showRawModal('<div class="modal-header mini-header"><div class="modal-badge">' + badge + '</div><h2>' + title + '</h2></div><div class="modal-body mini-body">' + inner + '</div>');
  };
  // 押すたびに fn を呼ぶ（クリック・タップ・Space・Enter）。戻り値を呼ぶと解除
  P._onPress = function (fn) {
    var box = this.el.modalBox;
    var k = function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); fn(); } };
    var c = function (e) { if (e.target.closest('.mini-body')) { e.preventDefault(); fn(); } };
    window.addEventListener('keydown', k);
    box.addEventListener('pointerdown', c);
    return function () { window.removeEventListener('keydown', k); box.removeEventListener('pointerdown', c); };
  };
  P._miniEnd = function () { this._mini = false; this._closeModal(); };
  // 1フレームごとに step(経過秒) を呼び、true が返ったら終わる
  P._loop = function (step) {
    return new Promise(function (res) {
      var t0 = performance.now(), id = setInterval(function () { if (step((performance.now() - t0) / 1000)) { clearInterval(id); res(); } }, 16);
    });
  };
  P._countdown = async function (elId, text) {
    var el = document.getElementById(elId);
    for (var i = 3; i > 0; i--) { el.textContent = text + '　' + i; ns.sound.click(); await new Promise(function (r) { setTimeout(r, 550); }); }
    el.textContent = 'スタート！！';
    ns.sound.diceDone();
  };

  // ---------- 釣り ----------
  ns.FISH = [['長ぐつ', '👢', 0], ['グルクン（県の魚）', '🐟', 500], ['島ダコ', '🐙', 800], ['イラブチャー', '🐠', 1000], ['セーイカ（ソデイカ）', '🦑', 1700], ['アカジン（スジアラ）', '🐡', 2300], ['ガーラ（GT）', '🐟', 3000], ['キハダマグロ', '🍣', 4200], ['巨大カジキ', '🗡️', 6500]];
  P.playFishing = async function (p, node, payao) {
    var q; // 出来ばえ 0〜1
    if (p.isHuman) {
      this._miniModal(payao ? '🎣 パヤオで大物ねらい！' : '🎣 船の上から一本釣り！', '赤い所でとめると大物！', '<div class="fish-sea"><div class="fish-em">🌊🐟🌊🐠🌊</div></div><div class="tbar"><div class="tzone" id="tz2"></div><div class="tzone hot" id="tz1"></div><div class="tmark" id="tmk"></div></div><p id="tmsg">画面をクリック（またはSpace）で引き上げろ！</p>');
      var c = 22 + Math.random() * 56, z1 = document.getElementById('tz1'), z2 = document.getElementById('tz2'), mk = document.getElementById('tmk'), x = 0, hit = null, sp = 1.5 + Math.random() * 0.9;
      z1.style.left = (c - 4) + '%'; z1.style.width = '8%'; z2.style.left = (c - 13) + '%'; z2.style.width = '26%';
      var off = null;
      setTimeout(function () { off = this._onPress(function () { if (hit === null) hit = x; }); }.bind(this), 350);
      await this._loop(function (t) { x = 50 + 50 * Math.sin(t * sp * 2 - 1.57); mk.style.left = x + '%'; return hit !== null || t > 12; });
      if (off) off();
      var d = hit === null ? 99 : Math.abs(hit - c);
      q = d <= 4 ? 1 : d <= 13 ? 0.6 : d < 30 ? 0.25 : 0;
      document.getElementById('tmsg').innerHTML = '<strong>' + (q === 1 ? '🔥 ジャストミート！！' : q > 0.5 ? '👍 いい引きだ！' : q > 0 ? 'ちょっと早い…？' : 'スカッ…') + '</strong>';
      if (q === 1) ns.sound.monopoly(); else ns.sound.step(2);
      await new Promise(function (r) { setTimeout(r, 850); });
      this._miniEnd();
    } else q = pick([0, 0.25, 0.25, 0.6, 0.6, 1]);
    var max = ns.FISH.length - 1, i = q === 1 ? max - Math.floor(Math.random() * (payao ? 2 : 3)) : q > 0.5 ? 3 + Math.floor(Math.random() * 3) : q > 0 ? 1 + Math.floor(Math.random() * 2) : 0;
    var f = ns.FISH[i], v = round100(f[2] * (payao ? 1.4 : 1) * this._eco());
    p.money += v;
    p.fishTotal += v;
    this.renderer.addFloatingText(node.x, node.y, f[1] + ' ' + (v ? '+' + yen(v) : f[0]), '#80d8ff');
    this.addLog('🎣 ' + p.name + 'が【' + f[0] + '】を釣った！' + (v ? ' ' + yen(v) + 'で売れた！' : '（売れない…）'), v ? 'good' : 'normal');
    if (p.isHuman) {
      this._rec({ fish: f[0] });
      await this.showEventModal({ badge: '🎣 釣果', title: f[1] + ' ' + f[0] + (i === max ? ' 大漁だー！！' : i ? ' が釣れた！' : '…'), body: '<div class="fish-big">' + f[1] + '</div><p class="big-money-gain">' + (v ? '＋' + yen(v) : '海をきれいにしました！（0円）') + '</p>', buttonText: 'よし！' });
    } else await this._delay(600);
    this.updateHUD();
  };

  // ---------- 海マス・空マス ----------
  P.seaEvent = async function (p, node) {
    var r = Math.random(), s = this._eco(), v;
    if (r < 0.5) return this.playFishing(p, node, false);
    var ev;
    if (r < 0.66) {
      v = round100((900 + Math.random() * 1500) * s);
      p.money += v;
      ev = pick([['🐬', 'イルカの群れと並走！', '動画が大バズり！'], ['🐋', 'クジラのジャンプを目撃！', 'お客さんから大拍手！'], ['🐢', 'ウミガメを助けた！', '竜宮城からお礼が届いた！']]).concat(['＋' + yen(v), 1]);
    } else if (r < 0.84) {
      var id = pick(ns.CARD_POOL_NICE);
      if (p.cards.length < 8) { p.cards.push(id); ev = ['🧰', '漂流する宝箱を発見！', '中から【' + ns.CARDS[id].name + '】が出てきた！', 'カードGET！', 1]; }
      else { v = round100(2500 * s); p.money += v; ev = ['🧰', '漂流する宝箱を発見！', '中には金貨がざくざく！', '＋' + yen(v), 1]; }
    } else {
      v = round100((600 + Math.random() * 900) * s);
      p.money -= v;
      p.gauge = Math.min(GAUGE, p.gauge + 2);
      ev = ['🌊', 'しけで船が大ゆれ！', '船酔いの薬代がかかった… でも根性がついた！（⚡ゲージ+2）', '−' + yen(v), 0];
    }
    if (ev[4]) ns.sound.plus(); else ns.sound.minus();
    this.renderer.addFloatingText(node.x, node.y, ev[0] + ' ' + ev[3], ev[4] ? '#69f0ae' : '#ff8a80');
    this.addLog(ev[0] + ' ' + p.name + '：' + ev[1] + ' ' + ev[3], ev[4] ? 'good' : 'bad');
    if (p.isHuman) await this.showEventModal({ badge: '🌊 海のできごと', title: ev[1], body: '<div class="fish-big">' + ev[0] + '</div><p>' + ev[2] + '</p><p class="big-money-gain">' + ev[3] + '</p>', buttonText: 'つづける' });
    else await this._delay(700);
    this.updateHUD();
  };
  P.skyEvent = async function (p, node) {
    var r = Math.random(), t;
    if (r < 0.45) { p.gauge = Math.min(GAUGE, p.gauge + 2); t = '🥤 機内サービスのシークヮーサージュースで元気回復！（⚡ゲージ+2）'; }
    else if (r < 0.75) { var v = round100(800 * this._eco()); p.money += v; t = '📷 窓から撮った島の写真がコンテスト入賞！ +' + yen(v); }
    else if (p.cards.length < 8) { p.cards.push('kyuko'); t = '🎟️ 機内くじで【急行バスカード】が当たった！'; }
    else { p.money += 500; t = '🍬 キャビンアテンダントさんから黒糖をもらった！ +500万円'; }
    ns.sound.plus();
    this.renderer.addFloatingText(node.x, node.y, t.split('！')[0] + '！', '#fff59d');
    this.addLog(p.name + '：' + t, 'good');
    if (p.isHuman) this.showToast(t);
    this.updateHUD();
    await this._delay(1100);
  };

  // ---------- クイズ（先頭が正解） ----------
  var QUIZ = [
    ['沖縄県の「県の魚」グルクン。和名は？', 'タカサゴ', 'アオブダイ', 'スジアラ', 'トビウオ'], ['「めんそーれ」の意味は？', 'いらっしゃいませ', 'ありがとう', 'さようなら', 'おいしい'], ['「にふぇーでーびる」の意味は？', 'ありがとうございます', 'ごめんなさい', 'おはよう', 'がんばって'],
    ['日本最西端の島は？', '与那国島', '波照間島', '久米島', '石垣島'], ['人が住む日本最南端の島は？', '波照間島', '与那国島', '黒島', '南大東島'], ['無料で渡れる橋で日本最長（3,540m）なのは？', '伊良部大橋', '古宇利大橋', '池間大橋', '海中道路'],
    ['沖縄県で本島の次に大きな島は？', '西表島', '石垣島', '宮古島', '久米島'], ['沖縄県でいちばん長い川は？', '浦内川', '比謝川', '国場川', '名蔵川'], ['本島最北端の岬は？', '辺戸岬', '残波岬', '喜屋武岬', '真栄田岬'],
    ['沖縄が日本に復帰したのは何年？', '1972年', '1945年', '1960年', '1978年'], ['車が左側通行に変わった「730」。何年の7月30日？', '1978年', '1972年', '1968年', '1985年'], ['世界遺産「斎場御嶽」の読みは？', 'せーふぁうたき', 'さいじょうおんたけ', 'いつきばみたけ', 'さいばうがん'],
    ['沖縄の伝統的な弦楽器「三線」の胴に張る皮は？', 'ヘビの皮', '牛の皮', 'サメの皮', '和紙'], ['「ちむどんどん」の意味は？', '胸がドキドキする', 'おなかがすく', '太鼓の音', '走りまわる'], ['沖縄の家の屋根にいる魔よけは？', 'シーサー', 'キジムナー', 'マジムン', 'ケンムン'],
    ['ガジュマルの木にすむといわれる妖精は？', 'キジムナー', 'シーサー', 'アマミキヨ', 'カッパ'], ['沖縄県の県花は？', 'デイゴ', 'ハイビスカス', 'ブーゲンビリア', 'サンダンカ'], ['沖縄県の県鳥は？', 'ノグチゲラ', 'ヤンバルクイナ', 'カンムリワシ', 'アカショウビン'],
    ['ゴーヤーチャンプルーの「チャンプルー」の意味は？', 'まぜこぜにしたもの', '苦いもの', 'いためた肉', '夏のごちそう'], ['琉球王国を統一した王は？', '尚巴志', '護佐丸', '尚円', '阿麻和利'], ['沖縄そばの麺のおもな原料は？', '小麦粉', 'そば粉', '米粉', 'いも'],
    ['ゆいレールの終点「てだこ浦西」。「てだこ」の意味は？', '太陽の子', '大きなタコ', '手のひら', '高い丘'], ['イリオモテヤマネコがすむ島は？', '西表島', '石垣島', '沖縄本島', '宮古島'], ['宮古島の宴会で、口上をのべて泡盛を回し飲む風習は？', 'オトーリ', 'カチャーシー', 'モーアシビ', 'ユンタク'],
    ['南大東島の港で、人が上陸するときに使うのは？', 'クレーンで吊るゴンドラ', '長いはしご', '水牛車', 'ロープウェイ'], ['パヤオとは何のこと？', '魚を集める浮き漁礁', '海の神様', '島の方言で「船」', '大きな波'], ['旧暦5月4日ごろに行う、船の競漕は？', 'ハーリー', 'エイサー', 'ウンガミ', 'シーミー'], ['沖縄料理「ラフテー」は何の肉？', '豚肉', '牛肉', '鶏肉', 'ヤギ肉'],
    ['沖縄県の「県の木」は？', 'リュウキュウマツ', 'ガジュマル', 'フクギ', 'ソテツ'], ['沖縄県の「県の蝶」は？', 'オオゴマダラ', 'アゲハチョウ', 'モンシロチョウ', 'オオムラサキ'], ['日本でいちばん南にある駅は？', '赤嶺駅', '那覇空港駅', '首里駅', '西大山駅'],
    ['日本でいちばん西にある駅は？', '那覇空港駅', '赤嶺駅', 'てだこ浦西駅', '長崎駅'], ['伊江島の「タッチュー」（城山）の高さは？', '172m', '72m', '572m', '972m'], ['西表島から由布島へ渡る名物の乗り物は？', '水牛車', 'ロープウェイ', '人力車', '気球'],
    ['住民でお金を出しあう「共同店」が生まれた集落は？', '奥（国頭村）', '糸満', '石川', '嘉手納'], ['国道58号の起点がある県は？', '鹿児島県', '沖縄県', '宮崎県', '福岡県'], ['日本のパヤオ漁発祥の地といわれる島は？', '伊良部島', '久米島', '伊江島', '黒島'],
    ['与那国島から台湾までは、およそ何km？', '111km', '11km', '511km', '911km'], ['石垣島の白保で見つかった全身の人骨は、約何年前？', '2万7千年前', '700年前', '3千年前', '100万年前'], ['国の天然記念物「念頭平松」がある島は？', '伊平屋島', '伊江島', '津堅島', '久高島'],
    ['重要無形民俗文化財の「八月踊り」が伝わる島は？', '多良間島', '渡嘉敷島', '北大東島', '小浜島'], ['タコライスが生まれた町は？', '金武町', '北谷町', '本部町', '与那原町'], ['「パイナップル生産日本一の村」とよばれるのは？', '東村', '読谷村', '恩納村', '座間味村'],
    ['南大東島と北大東島の間は、およそ何km？', '12km', '1km', '120km', '360km'], ['日本最大級のサンゴ礁群「八重干瀬」は、どの島の北にある？', '池間島', '久米島', '波照間島', '久高島'], ['明治6年、難破したドイツ商船の人々を助けたのは？', '宮古島の人々', '石垣島の人々', '久米島の人々', '伊江島の人々'],
    ['沖縄の言葉で「ちむ」とは？', '心', '頭', 'おなか', '足'], ['約2万年前の「港川人」が見つかった町は？', '八重瀬町', '金武町', '本部町', '竹富町'], ['八重山で南十字星が見えるのは、だいたいいつごろ？', '12月〜6月ごろ', '7月〜9月ごろ', '10月だけ', '一年じゅう'],
    ['うるま市の「海中道路」の長さは、およそ？', '4.7km', '470m', '14km', '47km'],
    ['戦前の沖縄を走っていた「県営軽便鉄道」の愛称は？', 'ケービン', 'ゆいレール', 'ちんちん号', 'シュガートレイン'], ['「ピナイサーラの滝」がある島は？', '西表島', '石垣島', '久米島', '渡嘉敷島'], ['ゆいレールの「ゆい」のもとになった言葉「ゆいまーる」の意味は？', '助け合い', '急ぐこと', '丸い線路', '空の道']
  ];
  P.playQuiz = async function (p, node) {
    var v = round100(2200 * this._eco()), ok;
    if (p.isHuman) {
      if (!this._qz || !this._qz.length) this._qz = QUIZ.slice().sort(function () { return Math.random() - 0.5; });
      var q = this._qz.pop(), ch = q.slice(1).sort(function () { return Math.random() - 0.5; }), self = this;
      this._miniModal('🟣 うちなークイズ！', '正解で ' + yen(v) + '！', '<p class="quiz-q">' + q[0] + '</p><div class="quiz-grid">' + ch.map(function (c, i) { return '<button class="choice-btn" data-q="' + i + '">' + c + '</button>'; }).join('') + '</div>');
      ok = await new Promise(function (res) {
        self.el.modalBox.querySelectorAll('[data-q]').forEach(function (b, i, all) {
          b.addEventListener('click', function () {
            if (b.disabled) return;
            all.forEach(function (x, j) { x.disabled = true; if (ch[j] === q[1]) x.classList.add('q-ok'); });
            var good = ch[i] === q[1];
            if (!good) b.classList.add('q-ng');
            if (good) ns.sound.goal(); else ns.sound.minus();
            setTimeout(function () { res(good); }, 1700);
          });
        });
      });
      this._miniEnd();
    } else { ok = Math.random() < 0.55; await this._delay(600); }
    if (ok) { p.quizOk = (p.quizOk || 0) + 1; p.money += v; p.gauge = Math.min(GAUGE, p.gauge + 1); }
    this.renderer.addFloatingText(node.x, node.y, ok ? '⭕ +' + yen(v) : '❌ ざんねん！', ok ? '#ea80fc' : '#b0bec5');
    this.addLog('🟣 ' + p.name + 'はうちなークイズに' + (ok ? '正解！ ' + yen(v) + ' 獲得！' : '不正解…'), ok ? 'good' : 'normal');
    this.updateHUD();
    await this._delay(500);
  };

  // ---------- 5月：ハーリー（連打レース） ----------
  P.playHarii = async function () {
    var st = this.state, hs = st.players.filter(function (p) { return p.isHuman; }), prog = {}, order = [];
    var eco = this._eco(), lv = { easy: 0.8, normal: 1, hard: 1.18 }[st.difficulty] || 1, prize = [4000, 2000, 1000, 500].map(function (v) { return round100(v * eco); });
    var speed = {};
    st.players.forEach(function (p) { prog[p.id] = 0; speed[p.id] = (15 + Math.random() * 5) * lv; });
    if (hs.length) {
      var me = hs[Math.floor(Math.random() * hs.length)];
      this._miniModal('🚣 那覇ハーリー大会！', '5月のお祭り', '<div class="race">' + st.players.map(function (p) { return '<div class="lane" style="--c:' + ns.CHARACTERS[p.id].color + '"><span>' + ns.CHARACTERS[p.id].emoji + p.name + '</span><i id="bo' + p.id + '">🚣</i></div>'; }).join('') + '</div><p class="mini-hint" id="mh"></p><p>' + me.name + 'の番！ 画面かSpaceキーを<strong>連打</strong>してこげ！</p>');
      await this._countdown('mh', '位置について…');
      var off = this._onPress(function () { prog[me.id] += 2.6; ns.sound.paddle(); }), last = 0;
      await this._loop(function (t) {
        var dt = t - last;
        last = t;
        st.players.forEach(function (p) {
          if (p !== me && prog[p.id] < 100) prog[p.id] += speed[p.id] * dt * (0.7 + Math.random() * 0.6);
          if (prog[p.id] >= 100 && order.indexOf(p) === -1) order.push(p);
          document.getElementById('bo' + p.id).style.left = 'calc((100% - 34px) * ' + Math.min(100, prog[p.id]) / 100 + ')';
        });
        return order.length >= 3 || t > 14 || order.indexOf(me) !== -1;
      });
      off();
      await new Promise(function (r) { setTimeout(r, 500); });
      this._miniEnd();
    } else st.players.forEach(function (p) { prog[p.id] = Math.random() * 90; });
    st.players.filter(function (p) { return order.indexOf(p) === -1; }).sort(function (a, b) { return prog[b.id] - prog[a.id]; }).forEach(function (p) { order.push(p); });
    order.forEach(function (p, i) { p.money += prize[i]; });
    ns.sound.goal();
    this.addLog('🚣 ハーリー大会は ' + order[0].name + ' が優勝！ 賞金 ' + yen(prize[0]) + '！', 'good');
    this.updateHUD();
    await this.showEventModal({ badge: '🚣 5月 那覇ハーリー', title: '優勝は ' + order[0].name + '！', image: ns.CHARACTERS[order[0].id].avatar, body: '<div class="event-list">' + order.map(function (p, i) { return (i + 1) + '着　<strong>' + p.name + '</strong>　+' + yen(prize[i]); }).join('<br>') + '</div>', buttonText: 'サーサー！' });
  };

  // ---------- 8月：エイサー（リズム） ----------
  P.playEisa = async function () {
    var st = this.state, hs = st.players.filter(function (p) { return p.isHuman; }), rows = [], self = this;
    var unit = round100(450 * this._eco());
    if (hs.length) {
      var me = pick(hs), score = 0, N = 8, gap = 0.95, beats = [], k = 0;
      for (var i = 0; i < N; i++) beats.push(1.4 + i * gap - (i % 4 === 3 ? gap * 0.25 : 0));
      this._miniModal('🥁 全島エイサーまつり！', '8月のお祭り', '<div class="drum"><div class="ring" id="ring"></div><div class="skin">🥁</div></div><p class="mini-hint" id="mh">白い輪が太鼓に重なった瞬間にたたけ！</p><p>' + me.name + '　<span id="esc"></span></p>');
      var ring = document.getElementById('ring'), mh = document.getElementById('mh'), esc = document.getElementById('esc'), now = 0;
      var judge = function (d) {
        var s = d < 0.1 ? 3 : d < 0.2 ? 2 : d < 0.32 ? 1 : 0;
        score += s;
        mh.textContent = ['💦 はずれ', 'おしい！', '👍 いいね！', '🔥 イーヤーサーサー！'][s];
        esc.textContent = '★'.repeat(s) + '　合計 ' + score + '点';
        k++;
      };
      var off = this._onPress(function () { if (k < N && beats[k] - now < 0.5) { ns.sound.drum(); judge(Math.abs(beats[k] - now)); } });
      await this._loop(function (t) {
        now = t;
        if (k < N && t > beats[k] + 0.32) judge(9);
        if (k < N) { var r = Math.max(0, beats[k] - t); ring.style.transform = 'scale(' + (1 + r * 1.9) + ')'; ring.style.opacity = r < 0.9 ? 1 : 0.15; }
        return k >= N;
      });
      off();
      await new Promise(function (r) { setTimeout(r, 700); });
      this._miniEnd();
      me.money += score * unit;
      rows.push([me, score]);
    }
    st.players.forEach(function (p) { if (rows.length && rows[0][0] === p) return; var s = 7 + Math.floor(Math.random() * 13); p.money += s * unit; rows.push([p, s]); });
    rows.sort(function (a, b) { return b[1] - a[1]; });
    ns.sound.goal();
    this.addLog('🥁 エイサーまつり！ 一番の盛り上げ役は ' + rows[0][0].name + '！', 'good');
    this.updateHUD();
    await this.showEventModal({ badge: '🥁 8月 全島エイサー', title: '最優秀演舞は ' + rows[0][0].name + '！', image: ns.CHARACTERS[rows[0][0].id].avatar, body: '<div class="event-list">' + rows.map(function (r) { return '<strong>' + r[0].name + '</strong>　' + r[1] + '点　+' + yen(r[1] * unit); }).join('<br>') + '</div>', buttonText: 'イーヤーサーサー！' });
  };

  // ---------- 10月：大綱挽（つなひき） ----------
  P.playTsunahiki = async function () {
    var st = this.state, hs = st.players.filter(function (p) { return p.isHuman; }), prize = round100(5000 * this._eco()), win = Math.random() < 0.5, me = hs.length ? pick(hs) : pick(st.players);
    if (hs.length) {
      var x = 0, lv = { easy: 11, normal: 15, hard: 19 }[st.difficulty] || 15;
      this._miniModal('🪢 那覇大綱挽！', '10月のお祭り', '<div class="tug"><span>🟥 西</span><div class="rope"><i id="knot">🪢</i></div><span>東 🟦</span></div><p class="mini-hint" id="mh"></p><p>' + me.name + 'は<strong>西（左）</strong>チーム！ <strong>連打</strong>で綱を左へ引っぱれ！</p>');
      await this._countdown('mh', 'ハーイヤ！');
      var off = this._onPress(function () { x -= 2.9; ns.sound.paddle(); }), last = 0, knot = document.getElementById('knot'), mh = document.getElementById('mh');
      await this._loop(function (t) {
        x += (t - last) * lv * (0.6 + Math.sin(t * 2.3) * 0.35 + t * 0.05);
        last = t;
        x = Math.max(-50, Math.min(50, x));
        knot.style.left = 'calc(' + (50 + x) + '% - 18px)';
        mh.textContent = 'のこり ' + Math.max(0, 8 - t).toFixed(1) + ' 秒';
        return Math.abs(x) >= 50 || t >= 8;
      });
      off();
      win = x < 0;
      await new Promise(function (r) { setTimeout(r, 500); });
      this._miniEnd();
    }
    if (win) me.money += prize; else st.players.forEach(function (p) { if (p !== me) p.money += round100(prize / 3); });
    if (win) ns.sound.goal(); else ns.sound.minus();
    this.addLog('🪢 那覇大綱挽は' + (win ? me.name + 'の西チームが勝利！ ' + yen(prize) + '！' : '東チームの勝ち！ ' + me.name + '以外に賞金！'), win ? 'good' : 'normal');
    this.updateHUD();
    await this.showEventModal({ badge: '🪢 10月 那覇大綱挽', title: win ? '西チームの勝利！' : '東チームの勝利…', image: ns.CHARACTERS[me.id].avatar, body: win ? '<p class="big-money-gain">' + me.name + ' ＋' + yen(prize) + '！</p><p>切り取った綱は、幸運のお守りになるそうです。</p>' : '<p>' + me.name + 'は力つきた！ ほかの社長に ' + yen(round100(prize / 3)) + ' ずつ賞金が入りました。</p>', buttonText: 'ハーイヤ！' });
  };

  // ---------- 最後の特別表彰 ----------
  P._finalAwards = async function () {
    var st = this.state, v = round100(6000 * Math.max(Math.min(3, st.totalYears), this._eco())), rows = [];
    [['📔 島めぐり大賞', function (p) { return Object.keys(p.stamps).length; }, '個'], ['📦 配達名人賞', function (p) { return p.questsDone; }, '件'], ['🎣 海んちゅ賞', function (p) { return p.fishTotal; }, null], ['🎯 目的地キング賞', function (p) { return p.goalCount; }, '回']].forEach(function (a) {
      var best = Math.max.apply(null, st.players.map(a[1]));
      if (best <= 0) return;
      var w = st.players.filter(function (p) { return a[1](p) === best; });
      w.forEach(function (p) { p.money += round100(v / w.length); });
      rows.push('<strong>' + a[0] + '</strong>　' + w.map(function (p) { return ns.CHARACTERS[p.id].emoji + p.name; }).join('・') + '（' + (a[2] ? best + a[2] : yen(best)) + '）　+' + yen(round100(v / w.length)));
    });
    ns.sound.settlement();
    await this.showEventModal({ badge: '🎖️ 特別表彰', title: '最後の大逆転なるか！？', body: '<p>がんばった社長に特別ボーナス！</p><div class="event-list">' + rows.join('<br>') + '</div>', buttonText: '🏆 総合結果へ！' });
  };

  // ---------- スタンプ帳（今回のゲーム）と記録帳（ずっと残る） ----------
  function stampHtml(has) {
    return ns.REGIONS.map(function (r) {
      var l = ns.STATIONS.filter(function (s) { return s.region === r; }), c = l.filter(function (s) { return has[s.id]; }).length;
      return '<h3 class="section-sub">' + REGION_INFO[r][0] + ' ' + r + '　' + c + '/' + l.length + (c === l.length ? ' 🏅制覇！' : '') + '</h3><div class="stamps">' + l.map(function (s) {
        return '<div class="stamp' + (has[s.id] ? ' on' : '') + '" title="' + (has[s.id] ? s.trivia : 'まだ行っていません') + '">' + (has[s.id] ? s.properties[0].icon : '？') + '<span>' + (s.shortName) + '</span></div>';
      }).join('') + '</div>';
    }).join('');
  }
  P._simpleModal = function (badge, title, body) {
    var self = this;
    this._showRawModal('<div class="modal-header"><div class="modal-badge">' + badge + '</div><h2>' + title + '</h2></div><div class="modal-body">' + body + '</div><div class="modal-footer"><button class="btn-primary" id="btn-x">閉じる</button></div>');
    document.getElementById('btn-x').addEventListener('click', function () { ns.sound.click(); self._closeModal(); });
  };
  P.openStampBook = function () {
    // イベント表示中は開かない（進行を止めないため）
    if (!this.state || this.el.modalBackdrop.classList.contains('open')) return;
    var cur = this.state.players[this.state.currentPlayerIndex], me = cur.isHuman ? cur : this.state.players.filter(function (p) { return p.isHuman; })[0] || cur;
    this._simpleModal('📔 バス停を通るとスタンプ！', me.name + 'のスタンプ帳（' + Object.keys(me.stamps).length + '/' + ns.STATIONS.length + '）', '<p class="sub-note">10個ごとに賞金とレアカード。地域を全部そろえると制覇ボーナス！</p>' + stampHtml(me.stamps));
  };
  P._getRec = function () {
    try { return Object.assign({ st: {}, fish: {}, ach: {}, plays: 0, wins: 0, best: 0 }, JSON.parse(localStorage.getItem(REC_KEY) || '{}')); } catch (e) { return { st: {}, fish: {}, ach: {}, plays: 0, wins: 0, best: 0 }; }
  };
  P._rec = function (d) {
    var r = this._getRec();
    if (d.st) r.st[d.st] = 1;
    if (d.fish) r.fish[d.fish] = (r.fish[d.fish] || 0) + 1;
    (d.ach || []).forEach(function (a) { r.ach[a] = 1; });
    r.plays += d.plays || 0;
    r.wins += d.wins || 0;
    r.best = Math.max(r.best, d.best || 0);
    try { localStorage.setItem(REC_KEY, JSON.stringify(r)); } catch (e) {}
  };
  P.openRecordBook = function () {
    var r = this._getRec(), n = ns.STATIONS.filter(function (s) { return r.st[s.id]; }).length;
    this._simpleModal('📔 遊ぶたびに増えていく記録', '旅の記録帳', '<div class="event-list">🎮 遊んだ回数 <strong>' + r.plays + '回</strong>　🏆 優勝 <strong>' + r.wins + '回</strong><br>💰 最高総資産 <strong>' + yen(r.best) + '</strong><br>🗺️ 訪れたバス停 <strong>' + n + ' / ' + ns.STATIONS.length + '</strong></div>' + ns.titlesHtml(r) + '<h3 class="section-sub">🎣 釣り図鑑</h3><div class="stamps">' +
      ns.FISH.map(function (f) { var c = r.fish[f[0]]; return '<div class="stamp' + (c ? ' on' : '') + '">' + (c ? f[1] : '？') + '<span>' + (c ? f[0].replace(/（.*）/, '') + ' ×' + c : '？？？') + '</span></div>'; }).join('') + '</div>' + stampHtml(r.st));
  };
})(window.OkinawaBusTetsu);
