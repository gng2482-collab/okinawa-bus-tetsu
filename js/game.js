// 沖縄バス鉄 - メインゲームロジック＆UI制御エンジン
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  var SAVE_KEY = 'okinawa_bus_tetsu_save_v2' + (ns.KIDS ? '_kids' : '');

  function OkinawaBusGame() {
    this.state = null;
    this.renderer = null;
    this.phase = 'title'; // 'title' | 'idle' | 'command' | 'moving' | 'animating' | 'modal' | 'gameover'
    this.speedMode = 'normal'; // 'slow' | 'normal' | 'fast' | 'com'
    this.moveSession = null;   // { path: [], remaining: 0, reachable: {} }
    this.pendingModalResolve = null;

    this._cacheDom();
    this._initRenderer();
    this._bindUI();
    this._renderTitleSetup();
    this._checkSavedGame();
  }

  OkinawaBusGame.prototype._cacheDom = function () {
    this.el = {
      titleScreen: document.getElementById('title-screen'),
      gameScreen: document.getElementById('game-screen'),
      btnStartGame: document.getElementById('btn-start-game'),
      btnContinueGame: document.getElementById('btn-continue-game'),
      btnTitleHelp: document.getElementById('btn-title-help'),
      setupPlayers: document.getElementById('setup-players'),
      yearsSelect: document.getElementById('years-select'),
      diffSelect: document.getElementById('diff-select'),

      // ヘッダー
      hudDate: document.getElementById('hud-date'),
      hudSeason: document.getElementById('hud-season'),
      hudDestName: document.getElementById('hud-dest-name'),
      hudDestDist: document.getElementById('hud-dest-dist'),
      btnBgm: document.getElementById('btn-bgm'),
      btnSound: document.getElementById('btn-sound'),
      btnSpeed: document.getElementById('btn-speed'),
      btnHelp: document.getElementById('btn-help'),
      btnSave: document.getElementById('btn-save'),
      btnQuit: document.getElementById('btn-quit'),

      // マップ操作ボタン
      btnCamCurrent: document.getElementById('btn-cam-current'),
      btnCamDest: document.getElementById('btn-cam-dest'),
      btnCamAll: document.getElementById('btn-cam-all'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomOut: document.getElementById('btn-zoom-out'),

      // ターンバナー＆移動HUD
      turnBanner: document.getElementById('turn-banner'),
      turnAvatar: document.getElementById('turn-avatar'),
      turnTitle: document.getElementById('turn-title'),
      turnSub: document.getElementById('turn-sub'),
      moveGuideBar: document.getElementById('move-guide-bar'),
      moveStepsLeft: document.getElementById('move-steps-left'),
      btnUndoStep: document.getElementById('btn-undo-step'),

      // アクションパネル
      actionPanel: document.getElementById('action-panel'),
      btnRollDice: document.getElementById('btn-roll-dice'),
      btnUseCard: document.getElementById('btn-use-card'),
      cardCountBadge: document.getElementById('card-count-badge'),
      btnAssetsModal: document.getElementById('btn-assets-modal'),
      btnSkill: document.getElementById('btn-skill'),
      skillLabel: document.getElementById('skill-label'),
      btnStamps: document.getElementById('btn-stamps'),
      btnRecord: document.getElementById('btn-record'),
      missionBox: document.getElementById('mission-box'),
      moveChips: document.getElementById('move-chips'),
      btnSkipCom: document.getElementById('btn-skip-com'),
      regionBanner: document.getElementById('region-banner'),
      hudBonus: document.getElementById('hud-bonus'),

      // サイドバー（4社長＆ニュースログ）
      playersList: document.getElementById('players-list'),
      newsLog: document.getElementById('news-log'),

      // ツールチップ＆モーダル
      tooltip: document.getElementById('map-tooltip'),
      diceOverlay: document.getElementById('dice-overlay'),
      diceContainer: document.getElementById('dice-container'),
      diceTotalText: document.getElementById('dice-total-text'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalBox: document.getElementById('modal-box'),
      toast: document.getElementById('toast-msg')
    };
  };

  OkinawaBusGame.prototype._initRenderer = function () {
    var canvas = document.getElementById('map-canvas');
    this.renderer = new ns.MapRenderer(canvas);
    var self = this;

    this.renderer.onNodeClick = function (node) {
      self._handleNodeClick(node);
    };
    this.renderer.onNodeHover = function (node, cx, cy) {
      self._handleNodeHover(node, cx, cy);
    };
    canvas.addEventListener('pointerdown', function () { self._readTill = 0; });   // 読み終わったら、地図をさわって先へ進める
    this.renderer.startLoop();
  };

  OkinawaBusGame.prototype._bindUI = function () {
    var self = this;

    this.el.btnStartGame.addEventListener('click', function () {
      ns.sound.init();
      ns.sound.click();
      self.startNewGame();
    });

    this.el.btnContinueGame.addEventListener('click', function () {
      ns.sound.init();
      ns.sound.click();
      self.loadSavedGame();
    });

    this.el.btnTitleHelp.addEventListener('click', function () {
      ns.sound.click();
      self.showHelpModal();
    });

    this.el.btnRollDice.addEventListener('click', function () {
      if (self.phase !== 'command') return;
      ns.sound.click();
      self.rollAndMove(1);
    });

    this.el.btnUseCard.addEventListener('click', function () {
      if (self.phase !== 'command') return;
      ns.sound.click();
      self.openCardModal();
    });

    this.el.btnAssetsModal.addEventListener('click', function () {
      ns.sound.click();
      self.openAssetsModal();
    });

    this.el.btnSkill.addEventListener('click', function () {
      if (self.phase !== 'command') return;
      ns.sound.click();
      self.useSkill(self.state.players[self.state.currentPlayerIndex]);
    });
    this.el.btnStamps.addEventListener('click', function () { ns.sound.click(); self.openStampBook(); });
    this.el.btnRecord.addEventListener('click', function () { ns.sound.init(); ns.sound.click(); self.openRecordBook(); });
    this.el.moveChips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) self._handleNodeClick(ns.NODE_MAP[b.getAttribute('data-go')]);
    });
    this.el.moveChips.addEventListener('mouseover', function (e) {
      var b = e.target.closest('[data-go]'), ms = self.moveSession;
      if (b && ms && self.phase === 'moving') self.renderer.previewPath = [ms.path[ms.path.length - 1]].concat(ms.reachable[b.getAttribute('data-go')] || []);
    });

    this.el.btnUndoStep.addEventListener('click', function () {
      if (self.phase !== 'moving' || !self.moveSession) return;
      ns.sound.click();
      self._undoMoveStep();
    });

    // カメラボタン
    this.el.btnCamCurrent.addEventListener('click', function () {
      ns.sound.click();
      if (!self.state) return;
      var p = self.state.players[self.state.currentPlayerIndex];
      self.renderer.focusNode(p.nodeId, ns.ZOOM);
    });
    this.el.btnCamDest.addEventListener('click', function () {
      ns.sound.click();
      if (!self.state) return;
      self.renderer.focusNode(self.state.destinationId, ns.ZOOM);
    });
    this.el.btnCamAll.addEventListener('click', function () {
      ns.sound.click();
      self.renderer.fitWholeIsland();
    });
    this.el.btnZoomIn.addEventListener('click', function () { self.renderer.zoomBy(1.22); });
    this.el.btnZoomOut.addEventListener('click', function () { self.renderer.zoomBy(0.82); });

    // ヘッダーコントロール
    this.el.btnBgm.addEventListener('click', function () {
      var on = ns.sound.toggleBgm();
      self.el.btnBgm.textContent = on ? '🎵 BGM 入' : '🎵 BGM 切';
      self.el.btnBgm.classList.toggle('is-off', !on);
    });
    this.el.btnSound.addEventListener('click', function () {
      var on = ns.sound.toggleEffects();
      self.el.btnSound.textContent = on ? '🔊 効果音 入' : '🔇 効果音 切';
      self.el.btnSound.classList.toggle('is-off', !on);
    });
    this.el.btnSpeed.addEventListener('click', function () {
      self._setSpeed({ normal: 'slow', slow: 'fast', fast: 'com', com: 'normal' }[self.speedMode]);
      self.showToast({ normal: 'ゲーム速度を「ふつう」にしました', slow: 'ゲーム速度を「ゆっくり」にしました', fast: 'ゲーム速度を「はやい」にしました', com: 'COMの番だけ早送りにします' }[self.speedMode]);
    });
    try { var sp = localStorage.getItem('okinawa_bus_tetsu_speed'); if (sp === 'slow' || sp === 'fast' || sp === 'com') this._setSpeed(sp); } catch (e) {}
    // このターンのCOMだけ早送り（ボタンか Space）。自分の番が来たら元に戻る
    this._skipNow = function () { self._skipCom = true; self.el.btnSkipCom.style.display = 'none'; };
    this.el.btnSkipCom.addEventListener('click', function () { ns.sound.click(); self._skipNow(); });
    this.el.btnHelp.addEventListener('click', function () {
      ns.sound.click();
      self.showHelpModal();
    });
    this.el.btnSave.addEventListener('click', function () {
      ns.sound.click();
      self.saveGame(true);
    });
    this.el.btnQuit.addEventListener('click', function () {
      ns.sound.click();
      self.confirmReturnToTitle();
    });

    // キーボードショートカット（矢印キーでの移動・Enter/Spaceでのサイコロ）
    // 年数：「自分で決める」を選んだら、数字の欄を出す
    this.el.yearsSelect.addEventListener('change', function () {
      var free = this.value === 'free', num = document.getElementById('years-num');
      document.getElementById('years-free').hidden = !free;
      if (free) { num.focus(); num.select(); }
    });
    document.getElementById('years-num').addEventListener('change', function () { this.value = Math.max(1, Math.min(99, parseInt(this.value, 10) || 3)); });
    window.addEventListener('keydown', function (e) {
      // Enter / Space：サイコロを振る・お知らせを閉じる
      if ((e.key === 'Enter' || e.key === ' ') && !/INPUT|SELECT/.test(document.activeElement.tagName)) {
        if (self.el.modalBackdrop.classList.contains('open')) {
          if (self._mini) return;
          var main = self.el.modalBox.querySelector('.btn-primary');
          if (main && !e.repeat) { e.preventDefault(); main.click(); }
          return;
        }
        if (self.phase === 'command' && !e.repeat) { e.preventDefault(); self.rollAndMove(1); return; }
        if (self.el.btnSkipCom.style.display !== 'none' && !e.repeat) { e.preventDefault(); self._skipNow(); return; }
      }
      if (self.phase === 'moving' && self.moveSession && !self.el.modalBackdrop.classList.contains('open')) {
        var dirMap = {
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0]
        };
        if (dirMap[e.key]) {
          e.preventDefault();
          self._stepByDirection(dirMap[e.key][0], dirMap[e.key][1]);
        } else if (e.key === 'Backspace' || e.key === 'z' || e.key === 'Z') {
          self._undoMoveStep();
        }
      }
    });
  };

  // 演出の長さの倍率。COMの番だけ早送りにできる
  OkinawaBusGame.prototype._comSkipping = function () {
    var st = this.state;
    if (!st || st.ended || !(this.speedMode === 'com' || this._skipCom)) return false;
    return !st.players[Math.min(st.currentPlayerIndex, st.players.length - 1)].isHuman && st.players.some(function (p) { return p.isHuman; });
  };
  OkinawaBusGame.prototype._rate = function () {
    return this._comSkipping() ? 0.06 : this._pace();
  };
  // 速さのボタンの倍率（「ふつう」を1とした、かかる時間）
  OkinawaBusGame.prototype._pace = function () { return { slow: 1.5, fast: 0.45 }[this.speedMode] || 1; };
  // 文を読むのにかかる時間（ミリ秒）。1秒に約7文字で、目を向ける時間を足す
  ns.readMs = function (text) { return 1000 + String(text).replace(/<[^>]+>/g, '').length * 140; };
  // 画面に出した文を、読み終わる時こく。番がかわる前に、ここまで待つ（地図をさわると、待たずに進む）
  OkinawaBusGame.prototype._noteRead = function (text) { this._readTill = Math.max(this._readTill || 0, performance.now() + ns.readMs(text) * this._pace()); };
  OkinawaBusGame.prototype._readDone = async function () {
    var t0 = performance.now();
    while (!this._comSkipping() && performance.now() < Math.min(this._readTill || 0, t0 + 6000 * this._pace())) await new Promise(function (r) { setTimeout(r, 80); });
    this._readTill = 0;
  };
  OkinawaBusGame.prototype._setSpeed = function (mode) {
    this.speedMode = mode;
    this.el.btnSpeed.textContent = { normal: '▶ 速度:ふつう', slow: '🐢 速度:ゆっくり', fast: '⚡ 速度:はやい', com: '⏩ COMだけ早送り' }[mode];
    try { localStorage.setItem('okinawa_bus_tetsu_speed', mode); } catch (e) {}
  };

  OkinawaBusGame.prototype._delay = function (ms) {
    var factor = this._rate();
    return new Promise(function (resolve) {
      setTimeout(resolve, Math.max(factor < 0.2 ? 15 : 40, Math.floor(ms * factor * 1.6)));
    });
  };

  OkinawaBusGame.prototype._renderTitleSetup = function () {
    var html = '';
    ns.CHARACTERS.forEach(function (ch, idx) {
      html += '<div class="setup-player-row" title="' + (ch.bio || '') + '" style="border-left: 5px solid ' + ch.color + ';">' +
        '<img src="' + ch.avatar + '" alt="' + ch.defaultName + '" class="setup-avatar">' +
        '<div class="setup-player-info">' +
          '<div class="setup-company">' + ch.company + '　<b>' + (ch.type || '') + '</b></div>' +
          '<input type="text" id="pname-' + idx + '" class="setup-name-input" value="' + ch.defaultName + '" maxlength="10">' +
        '</div>' +
        '<select id="ptype-' + idx + '" class="setup-type-select">' +
          '<option value="human"' + (idx === 0 ? ' selected' : '') + '>👤 プレイヤー</option>' +
          '<option value="com"' + (idx > 0 ? ' selected' : '') + '>🤖 COM</option>' +
        '</select>' +
      '</div>';
    });
    this.el.setupPlayers.innerHTML = html;
  };

  OkinawaBusGame.prototype._checkSavedGame = function () {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.players && parsed.year) {
          this.el.btnContinueGame.style.display = 'inline-flex';
          this.el.btnContinueGame.textContent = 'つづきから（' + parsed.year + '年目 ' + parsed.month + '月）';
          return;
        }
      }
    } catch (e) {}
    this.el.btnContinueGame.style.display = 'none';
  };

  OkinawaBusGame.prototype.saveGame = function (notify) {
    if (!this.state || this.phase === 'gameover') return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      if (notify) this.showToast('💾 セーブしました！');
    } catch (e) {
      if (notify) this.showToast('⚠️ セーブに失敗しました');
    }
  };

  OkinawaBusGame.prototype.loadSavedGame = function () {
    this._hideDest = this.renderer.hideDest = false;
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      this.state = JSON.parse(raw);
      this._ensureState();
      this._enterGameScreen();
      this.addLog('セーブデータから再開しました！（' + this.state.year + '年目' + this.state.month + '月）', 'info');
      this._beginTurn();
    } catch (e) {
      this.showToast('セーブデータの読み込みに失敗しました');
    }
  };

  OkinawaBusGame.prototype.startNewGame = function () {
    var ys = this.el.yearsSelect.value, totalYears = Math.max(1, Math.min(99, parseInt(ys === 'free' ? document.getElementById('years-num').value : ys, 10) || 3));
    var difficulty = this.el.diffSelect.value || 'normal';
    var players = [];

    for (var i = 0; i < ns.CHARACTERS.length; i++) {
      var ch = ns.CHARACTERS[i];
      var nameInput = document.getElementById('pname-' + i);
      var typeInput = document.getElementById('ptype-' + i);
      var name = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : ch.defaultName;
      var isHuman = typeInput ? (typeInput.value === 'human') : (i === 0);

      players.push({
        id: i,
        name: name,
        isHuman: isHuman,
        nodeId: 'naha_bt',
        money: 10000, // 初期資金 1億円（10,000万円）
        cards: ['kyuko', 'yuirail_13'], // 最初から急行＋ゆいレール券を1枚ずつ所持！
        skipTurns: 0,
        discountActive: false,
        goalCount: 0,
        goalStreak: 0
      });
      if (isHuman && !players.slice(0, i).some(function (q) { return q.isHuman; })) this._rec({ plays: 1 });
    }

    // 最初の目的地を選ぶ（那覇BTから7〜16マス離れた主要バス停）
    var firstDest = this._pickNewDestination('naha_bt', true);

    this.state = {
      year: 1,
      month: 4,
      totalYears: totalYears,
      difficulty: difficulty,
      currentPlayerIndex: 0,
      destinationId: firstDest,
      players: players,
      ownership: {}, // propertyId -> playerId
      binbougami: {
        holderId: null, // 最初の目的地到着後から出現！
        isKing: false,
        turnsOnHolder: 0,
        kingTurnsLeft: 0
      },
      assetHistory: [
        { label: '開始', values: players.map(function (p) { return p.money; }) }
      ],
      logs: []
    };
    this._ensureState();

    this._hideDest = this.renderer.hideDest = true;
    this._enterGameScreen();
    this.addLog('🚌 沖縄バス鉄 スタート！全' + totalYears + '年間の総資産バトル開幕！', 'highlight');
    var self = this;
    this.showEventModal({
      badge: 'めんそーれ！出発進行！',
      title: '沖縄いちの社長をめざせ！',
      image: 'assets/title_hero.jpg',
      wideImage: true,
      body: '<p>那覇バスターミナルから一斉スタート！</p>' +
        '<p>🎯目的地に<strong>一番乗り</strong>すると<strong>援助金</strong>がもらえます。もうけたお金で物件を買って、' + totalYears + '年後の総資産を競います！</p>' +
        '<p>🚌バス・🚝モノレール・⛴️船・✈️飛行機・🚕タクシーで、沖縄の全部の島へ行けます！</p>' +
        '<p class="sub-note">💡 はじめから「急行バスカード」と「ゆいレール指定券」を持っています。どんどん使ってみよう！</p>',
      buttonText: '最初の目的地は…？'
    }).then(function () {
      return self._destRoulette(firstDest, 'naha_bt', true);
    }).then(function () {
      setTimeout(function () {
        self._beginTurn();
      }, 600);
    });
  };

  OkinawaBusGame.prototype._enterGameScreen = function () {
    this.el.titleScreen.style.display = 'none';
    this.el.gameScreen.style.display = 'flex';
    this.renderer.gameState = this.state;
    this.renderer.busVisualPos = {};
    this.renderer.resize();
    this.renderer.focusNode('naha_bt', ns.ZOOM);
    this.renderer.zoom = this.renderer.minZoom();
    this._bgm();
    this.updateHUD();
  };

  // 最初の目的地だけは、操作に慣れてもらうため、那覇から道路だけで行ける駅（本島と橋でつながる島）から選ぶ
  var _roadSet = null;
  function byRoad(id) {
    if (!_roadSet) {
      var next = {};
      Object.keys(ns.EDGE).forEach(function (k) {
        var e = ns.EDGE[k];
        if (e.kind === 'sea' || e.kind === 'air') return;
        (next[e.a] = next[e.a] || []).push(e.b); (next[e.b] = next[e.b] || []).push(e.a);
      });
      _roadSet = { naha_bt: true };
      for (var q = ['naha_bt']; q.length;) (next[q.pop()] || []).forEach(function (n) { if (!_roadSet[n]) { _roadSet[n] = true; q.push(n); } });
    }
    return _roadSet[id];
  }
  OkinawaBusGame.prototype._pickNewDestination = function (excludeId, first) {
    // near：いちばん近い社長からも、これだけは離す（だれかの目の前に決まって、すぐ終わらないように）
    var ps = !first && this.state ? this.state.players : [];
    var pick = function (lo, hi, near) {
      return ns.STATIONS.filter(function (st) {
        if (st.isAbroad) return false;   // 本土と海外は目的地にならない
        var d = ns.getDistance(excludeId, st.id);
        return st.id !== excludeId && d >= lo && d <= hi && (!first || byRoad(st.id) && !st.isSea) && ps.every(function (p) { return ns.getDistance(p.nodeId, st.id) >= near; });
      });
    };
    // 1割は「はるかな目的地」（大東・ニライカナイ）。桃鉄のハワイのような特別枠
    if (!first && Math.random() < 0.10) {
      var far = ns.STATIONS.filter(function (s) { return (s.region === '大東' || s.id === 'sea_nirai') && ps.every(function (p) { return ns.getDistance(p.nodeId, s.id) >= 9; }); });
      if (far.length) return far[Math.floor(Math.random() * far.length)].id;
    }
    var c = first ? pick(13, 19, 0) : pick(ns.DEST[0], ns.DEST[1], ns.DEST[2]);
    if (!c.length) c = pick(12, 40, 9);
    if (!c.length) c = pick(8, 60, 0);
    // 離島は駅が多いので、駅の数ではなく「島の集まり」ごとに選ぶ。本島が約半分になるようにする
    var by = {};
    c.forEach(function (n) { var k = /^(那覇|南部|中部|北部|やんばる)$/.test(n.region) ? '本島' : n.region; (by[k] = by[k] || []).push(n); });
    var ks = Object.keys(by), w = ks.map(function (k) { return k === '本島' ? 6 : k === '大東' ? 0.3 : k === '宮古' || k === '八重山' ? 1.5 : k === '奄美' ? 0.8 : 1; }), r = Math.random() * w.reduce(function (x, y) { return x + y; }, 0), i = 0;
    while (i < ks.length - 1 && (r -= w[i]) > 0) i++;
    c = by[ks[i]];
    return c[Math.floor(Math.random() * c.length)].id;
  };

  // 目的地の援助金。遠い島ほど高く、だれも着かない月が続くと増える（キャリーオーバー）。最後の3か月は順位で倍率が変わる
  OkinawaBusGame.prototype._getGoalBonus = function (destId, player) {
    var n = ns.NODE_MAP[destId || this.state.destinationId], y = this.state ? this.state.year : 1;
    var mul = n.id === 'sea_nirai' ? 4 : n.region === '大東' ? 3 : n.isSea ? 1.8 : /那覇|南部|中部|北部$|やんばる/.test(n.region) ? 1 : 1.4;
    return Math.round(ns.GOAL_BASE * Math.max(1 + (y - 1) * 0.6, (this.state && this.state.econ) || 0) * mul * (1 + ((this.state && this.state.carry) || 0)) * this._spurtMul(player) / 100) * 100;
  };

  ns.GOAL_BASE = 7000;
  ns.DEST = [20, 42, 18];   // 次の目的地：着いた所からの最短・最長、いちばん近い社長からの最短（マス）

  OkinawaBusGame.prototype.isLastSpurt = function () {
    var st = this.state;
    return !!st && st.year === st.totalYears && st.month <= 3;
  };

  OkinawaBusGame.prototype.updateHUD = function () {
    if (!this.state) return;
    var st = this.state;
    var mInfo = ns.MONTH_INFO[st.month] || ns.MONTH_INFO[4];
    var currP = st.players[st.currentPlayerIndex];
    var destNode = ns.NODE_MAP[st.destinationId];

    this.el.hudDate.textContent = st.year + '年目 / ' + st.totalYears + '年　' + st.month + '月';
    this.el.hudSeason.innerHTML = mInfo.icon + ' ' + mInfo.season + '<span class="season-note">（' + mInfo.note + '）</span>';
    this.el.hudSeason.title = mInfo.note;
    this.el.hudSeason.style.background = mInfo.theme;
    this.el.hudDestName.textContent = destNode ? destNode.name : '---';
    var dist = currP ? ns.getDistance(currP.nodeId, st.destinationId) : 0;
    this.el.hudDestDist.textContent = 'あと ' + dist + ' マス';
    this.el.hudBonus.textContent = '💰' + ns.formatMoney(this._getGoalBonus(null, currP)) + (this.isLastSpurt() ? ' 🔥' + this._spurtMul(currP) + '倍' : st.carry >= 0.12 ? ' 📈+' + Math.round(st.carry * 100) + '%' : '');
    this._updateFunHUD(currP);

    // ターンバナー
    var ch = ns.CHARACTERS[currP.id];
    this.el.turnAvatar.src = ch.avatar;
    this.el.turnBanner.style.borderColor = ch.color;
    this.el.turnTitle.textContent = currP.name + (currP.isHuman ? 'のターン！' : currP.auto ? '（おまかせ中）' : '（COM）のターン');
    var subText = '現在地: ' + ns.NODE_MAP[currP.nodeId].name + '　／　目的地まであと ' + dist + ' マス';
    if (currP.discountActive) subText += '　🏷️物件半額中！';
    this.el.turnSub.textContent = subText;

    // カード枚数バッジ
    this.el.cardCountBadge.textContent = currP.cards.length + '/8';
    this.el.btnUseCard.disabled = !currP.isHuman || currP.cards.length === 0;

    // 4社長ランキング＆ステータスカード
    var ranked = st.players.slice().sort(function (a, b) {
      return ns.calcTotalAssets(st, b) - ns.calcTotalAssets(st, a);
    });
    var rankMap = {};
    var secret = this._secret();
    ranked.forEach(function (p, i) { rankMap[p.id] = secret ? '？' : i + 1; });

    var html = '';
    st.players.forEach(function (p) {
      var pch = ns.CHARACTERS[p.id];
      var isTurn = p.id === st.currentPlayerIndex;
      var propVal = ns.calcPropertyValue(st, p.id);
      var total = p.money + propVal;
      var propCount = 0;
      Object.keys(st.ownership).forEach(function (k) { if (st.ownership[k] === p.id) propCount++; });
      var pDist = ns.getDistance(p.nodeId, st.destinationId);
      var hasBinbou = st.binbougami && st.binbougami.holderId === p.id;
      var binbouBadge = '';
      if (hasBinbou) {
        binbouBadge = st.binbougami.isKing
          ? '<span class="badge-king">🌀キングキジムナー</span>'
          : '<span class="badge-binbou">👹貧乏神</span>';
      }

      html += '<div class="player-card' + (isTurn ? ' active-turn' : '') + '" style="border-left: 5px solid ' + pch.color + ';">' +
        '<div class="pc-top">' +
          '<div class="pc-rank rank-' + rankMap[p.id] + '">' + rankMap[p.id] + '位</div>' +
          '<img src="' + pch.avatar + '" class="pc-avatar" alt="' + p.name + '">' +
          '<div class="pc-name-wrap">' +
            '<div class="pc-name">' + p.name + (p.isHuman ? '' : '<span class="tag-com">' + (p.auto ? 'おまかせ' : 'COM') + '</span>') + '</div>' +
            '<div class="pc-loc">📍 ' + ns.NODE_MAP[p.nodeId].shortName + '（残' + pDist + '）</div>' +
          '</div>' +
          binbouBadge +
        '</div>' +
        '<div class="pc-stats">' +
          '<div class="pc-stat"><span class="lbl">持ち金</span><span class="val ' + (p.money < 0 ? 'neg' : '') + '">' + (secret && !p.isHuman ? '？？？' : ns.formatMoney(p.money)) + '</span></div>' +
          '<div class="pc-stat"><span class="lbl">総資産</span><span class="val total">' + (secret ? '？？？' : ns.formatMoney(total)) + '</span></div>' +
          '<div class="pc-stat-mini">🏢 物件 ' + propCount + '件　🃏 カード ' + p.cards.length + '枚' + (p.skipTurns > 0 ? '　🚦渋滞中' : '') + '<br>📔 スタンプ ' + Object.keys(p.stamps).length + (p.guard > 0 ? '　🛡️守り中' : '') + '</div>' +
        '</div>' +
      '</div>';
    });
    this.el.playersList.innerHTML = html;
  };

  OkinawaBusGame.prototype.addLog = function (msg, kind) {
    if (!this.state) return;
    var entry = {
      time: this.state.year + '年' + this.state.month + '月',
      msg: msg,
      kind: kind || 'normal'
    };
    this.state.logs.unshift(entry);
    if (this.state.logs.length > 40) this.state.logs.pop();

    var html = '';
    for (var i = 0; i < Math.min(20, this.state.logs.length); i++) {
      var l = this.state.logs[i];
      html += '<div class="log-item log-' + l.kind + '"><span class="log-date">' + l.time + '</span> ' + l.msg + '</div>';
    }
    this.el.newsLog.innerHTML = html;
  };

  OkinawaBusGame.prototype.showToast = function (msg) {
    var t = this.el.toast;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(function () {
      t.classList.remove('show');
    }, Math.max(2600, ns.readMs(msg)) + 600);
    this._noteRead(msg);
  };

  // ==================== ターン進行 ====================
  OkinawaBusGame.prototype._beginTurn = async function () {
    if (!this.state) return;
    this.saveGame(false);
    this.updateHUD();

    var player = this.state.players[this.state.currentPlayerIndex];
    this.renderer.nextStepNodeIds = [];
    this.renderer.reachableNodeIds = [];
    this.renderer.previewPath = [];
    this.el.moveGuideBar.style.display = 'none';
    this.renderer.focusNode(player.nodeId, ns.ZOOM);
    this._comRecap(player);
    if (player.isHuman) this._skipCom = false;
    this.el.btnSkipCom.style.display = !player.isHuman && !this._comSkipping() && this.state.players.some(function (p) { return p.isHuman; }) ? '' : 'none';
    this._turnStart(player);
    this._checkTitles(player);

    // 渋滞休みチェック
    if (player.skipTurns > 0) {
      player.skipTurns--;
      this.phase = 'animating';
      this.el.actionPanel.style.display = 'none';
      this.addLog('🚦 ' + player.name + 'は国道58号の大渋滞で1回休み！', 'bad');
      this.renderer.addFloatingText(ns.NODE_MAP[player.nodeId].x, ns.NODE_MAP[player.nodeId].y, '渋滞で1回休み…', '#ff5252');
      ns.sound.minus();
      await this._delay(1100);
      await this._endOfTurnPhase(player);
      return;
    }

    if (player.isHuman) {
      this.phase = 'animating';
      this.phase = 'command';
      this.el.actionPanel.style.display = 'flex';
      this.updateHUD();
      this._showGuide();
    } else {
      // COMのターン
      this.phase = 'animating';
      this.el.actionPanel.style.display = 'none';
      await this._delay(650);
      await this._runComTurn(player);
    }
  };

  OkinawaBusGame.prototype._runComTurn = async function (player) {
    if (await this._comTrySkill(player)) return;
    var cardDecision = ns.AI.decideCardAction(this.state, player);
    if (cardDecision) {
      await this._executeCard(player, cardDecision.cardIndex, cardDecision);
      return;
    }
    await this.rollAndMove(1);
  };

  // ==================== サイコロ＆移動 ====================
  OkinawaBusGame.prototype.rollAndMove = async function (diceCount) {
    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    var player = this.state.players[this.state.currentPlayerIndex];

    // 早送り中はサイコロの演出を出さず、目だけ決める
    var rolls = this._comSkipping() ? Array.from({ length: diceCount }, function () { return 1 + Math.floor(Math.random() * 6); }) : await this._animateDice(diceCount);
    var total = rolls.reduce(function (a, b) { return a + b; }, 0);
    this.addLog('🎲 ' + player.name + 'のサイコロ <span class="dice-log">' + rolls.map(ns.dieChar).join('') + '</span> ＝ ' + total + 'マス！', 'info');
    if (rolls.length === 1 && (total === 6 || total === 1)) this._talk(player, 'dice' + total, 0.6);

    await this._startMovement(player, total);
  };

  OkinawaBusGame.prototype._startMovement = async function (player, steps) {
    this.el.actionPanel.style.display = 'none';
    var reachable = ns.findReachableTargets([player.nodeId], steps, this.state.destinationId);
    if (Object.keys(reachable).length === 0) {
      // 台風で船も飛行機も出ない島にいる
      this.phase = 'animating';
      this.renderer.say(player.id, '欠航だ… 動けないさー！');
      this.addLog('🌀 ' + player.name + 'は台風による欠航で【' + ns.NODE_MAP[player.nodeId].shortName + '】に足止め！', 'bad');
      ns.sound.typhoon();
      await this._delay(1500);
      await this._arriveAtNode(player, ns.NODE_MAP[player.nodeId]);
      return;
    }

    if (!player.isHuman) {
      this._peaceStops([player.nodeId], steps, reachable);
      // COMは最適ルートを自動でトコトコ走行
      var bestPath = ns.AI.chooseBestPath(this.state, player, reachable);
      await this._autoWalkPath(player, bestPath);
      await this._arriveAtNode(player, ns.NODE_MAP[player.nodeId]);
      return;
    }

    // 人間プレイヤーの移動セッション開始
    this.phase = 'moving';
    this.moveSession = {
      startNodeId: player.nodeId,
      path: [player.nodeId],
      totalSteps: steps,
      remaining: steps,
      reachable: reachable
    };
    this._refreshMoveGuides();
  };

  OkinawaBusGame.prototype._refreshMoveGuides = function () {
    if (!this.moveSession) return;
    var ms = this.moveSession;
    var nexts = ns.getNextStepCandidates(ms.path);
    ms.reachable = ns.findReachableTargets(ms.path, ms.remaining, this.state.destinationId);
    this._peaceStops(ms.path, ms.remaining, ms.reachable);

    this.renderer.nextStepNodeIds = nexts;
    this.renderer.reachableNodeIds = Object.keys(ms.reachable);
    this.renderer.previewPath = [];

    this.el.moveGuideBar.style.display = 'flex';
    this.el.moveStepsLeft.textContent = 'あと ' + ms.remaining + ' マス';
    this.el.btnUndoStep.disabled = ms.path.length <= 1;

    var currId = ms.path[ms.path.length - 1];
    this.renderer.fitNodes([currId].concat(nexts));
    this._renderMoveChips(ms);
  };

  OkinawaBusGame.prototype._handleNodeHover = function (node, cx, cy) {
    var tip = this.el.tooltip;
    if (matchMedia('(hover: none)').matches) node = null;   // 指でさわる画面では出さない（行き先ボタンにかぶさるため。駅をさわれば、くわしい画面が開く）
    if (!node || !this.state) {
      tip.style.display = 'none';
      if (this.phase === 'moving') this.renderer.previewPath = [];
      return;
    }

    // 移動中かつ到達可能マスをホバーしたら黄色いルート線プレビューを表示！
    if (this.phase === 'moving' && this.moveSession && this.moveSession.reachable[node.id]) {
      var currId = this.moveSession.path[this.moveSession.path.length - 1];
      this.renderer.previewPath = [currId].concat(this.moveSession.reachable[node.id]);
    } else if (this.phase === 'moving') {
      this.renderer.previewPath = [];
    }

    var typeNames = {
      station: '🚌 主要バス停（物件駅）',
      plus: '🔵 プラス駅（収入）',
      minus: '🔴 マイナス駅（支出）',
      card: '🟡 カード駅',
      shop: '🟢 カード売り場',
      nice: '✨ ナイスカード駅',
      event: '🟠 イベント駅（びっくり・勝負・宝くじ・クイズのどれか）',
      peace: '🦋 島の記憶（まだのマスは、目の数があまっていても止まれます）',
      sea: '🌊 海マス（釣りや海のできごと）',
      sky: '☁️ 空マス（機内サービス）'
    };

    var destDist = ns.getDistance(node.id, this.state.destinationId);
    var html = '<div class="tt-title">' + node.name + '</div>' +
      '<div class="tt-type">' + (node.eff ? typeNames[node.eff] : typeNames[node.type] || '') + ' ・ ' + node.region + '</div>';
    if (node.busRoute) {
      html += '<div class="tt-route">系統: ' + node.busRoute + '</div>';
    }
    html += '<div class="tt-dist">🎯 目的地まで: ' + (destDist === 0 ? 'ここが目的地！' : destDist + 'マス') + '</div>';

    if (this.phase === 'moving' && this.moveSession && this.moveSession.reachable[node.id]) {
      var fare = ns.pathFare(this.moveSession.path.concat(this.moveSession.reachable[node.id]));
      if (fare) html += '<div class="tt-dist">✈️ 飛行機代: ' + ns.formatMoney(fare) + '</div>';
    }
    if (node.type === 'station' && node.properties) {
      html += '<div class="tt-props">';
      for (var i = 0; i < node.properties.length; i++) {
        var pr = node.properties[i];
        var own = this.state.ownership[pr.id];
        var ownText = (own !== undefined && own !== null)
          ? '<span style="color:' + ns.CHARACTERS[own].color + '">●' + this.state.players[own].name + '</span>'
          : '<span class="tt-free">未購入</span>';
        html += '<div class="tt-prop-row">' + pr.icon + ' ' + pr.name + ' (' + ns.formatMoney(pr.price) + '/' + pr.rate + '%) ' + ownText + '</div>';
      }
      html += '</div>';
    }
    if (this.phase === 'moving' && this.moveSession) {
      if (this.moveSession.reachable[node.id]) {
        html += '<div class="tt-action-hint">👆 クリックしてここへ到着！</div>';
      } else if (this.renderer.nextStepNodeIds.indexOf(node.id) !== -1) {
        html += '<div class="tt-action-hint">👆 クリックして1マス進む</div>';
      }
    }

    tip.innerHTML = html;
    tip.style.display = 'block';
    var left = Math.min(window.innerWidth - 290, cx + 16);
    var top = Math.min(window.innerHeight - 220, cy + 16);
    tip.style.left = Math.max(10, left) + 'px';
    tip.style.top = Math.max(10, top) + 'px';
  };

  OkinawaBusGame.prototype._handleNodeClick = async function (node) {
    if (!this.state) return;

    // 移動フェーズ中のクリック
    if (this.phase === 'moving' && this.moveSession) {
      var player = this.state.players[this.state.currentPlayerIndex];
      var ms = this.moveSession;

      // 1) 最終到達可能マスを直接クリック → 一気走行！
      if (ms.reachable[node.id]) {
        var fullSuffix = ms.reachable[node.id];
        this.phase = 'animating';
        this.renderer.nextStepNodeIds = [];
        this.renderer.reachableNodeIds = [];
        this.renderer.previewPath = [];
        this.el.moveGuideBar.style.display = 'none';
        this.el.tooltip.style.display = 'none';
        this.moveSession = null;

        await this._autoWalkPath(player, fullSuffix, ms.path);
        await this._arriveAtNode(player, ns.NODE_MAP[player.nodeId]);
        return;
      }

      // 2) 隣接する次の一歩マスをクリック → 1マス前進
      if (this.renderer.nextStepNodeIds.indexOf(node.id) !== -1) {
        await this._advanceOneManualStep(player, node.id);
        return;
      }
      return;
    }

    // コマンドフェーズ中などに物件駅をクリックしたら詳細情報をチラ見できる
    if (this.phase === 'command' && node.type === 'station') {
      this._showStationPreviewModal(node);
    }
  };

  OkinawaBusGame.prototype._stepByDirection = function (dx, dy) {
    if (!this.moveSession) return;
    var curr = ns.NODE_MAP[this.moveSession.path[this.moveSession.path.length - 1]];
    var cands = this.renderer.nextStepNodeIds;
    if (!cands || cands.length === 0) return;

    var bestId = null;
    var bestDot = 0.25;
    for (var i = 0; i < cands.length; i++) {
      var nb = ns.NODE_MAP[cands[i]];
      var vx = nb.x - curr.x;
      var vy = nb.y - curr.y;
      var len = Math.sqrt(vx * vx + vy * vy) || 1;
      var dot = (vx / len) * dx + (vy / len) * dy;
      if (dot > bestDot) {
        bestDot = dot;
        bestId = nb.id;
      }
    }
    if (bestId) {
      var player = this.state.players[this.state.currentPlayerIndex];
      this._advanceOneManualStep(player, bestId);
    }
  };

  OkinawaBusGame.prototype._advanceOneManualStep = async function (player, nextNodeId) {
    var ms = this.moveSession;
    this.phase = 'animating';
    ns.sound.step(ms.totalSteps - ms.remaining);
    await this._travel(player, nextNodeId);
    this.phase = 'moving';
    ms.path.push(nextNodeId);
    ms.remaining--;
    this.updateHUD();

    if (ms.remaining <= 0) {
      // 到着！すれ違い貧乏神チェックは途中通過マスも含めて確定
      var walked = ms.path.slice(1);
      this.phase = 'animating';
      this.renderer.nextStepNodeIds = [];
      this.renderer.reachableNodeIds = [];
      this.renderer.previewPath = [];
      this.el.moveGuideBar.style.display = 'none';
      this.moveSession = null;

      await this._settleWalk(player, ms.path);
      await this._arriveAtNode(player, ns.NODE_MAP[player.nodeId]);
    } else {
      this._refreshMoveGuides();
    }
  };

  OkinawaBusGame.prototype._undoMoveStep = function () {
    var ms = this.moveSession;
    if (!ms || ms.path.length <= 1) return;
    ms.path.pop();
    ms.remaining++;
    var player = this.state.players[this.state.currentPlayerIndex];
    player.nodeId = ms.path[ms.path.length - 1];
    this.updateHUD();
    this._refreshMoveGuides();
  };

  OkinawaBusGame.prototype._autoWalkPath = async function (player, stepIds, donePath) {
    var path = (donePath || [player.nodeId]).slice();
    for (var i = 0; i < stepIds.length; i++) {
      ns.sound.step(i);
      await this._travel(player, stepIds[i]);
      path.push(stepIds[i]);
      this.updateHUD();
    }
    await this._settleWalk(player, path);
  };

  // すれ違い・同マスでの貧乏神なすりつけ判定
  OkinawaBusGame.prototype._checkPassByBinbougami = async function (mover, walkedNodes) {
    var bg = this.state.binbougami;
    if (!bg || bg.holderId === null) return;

    if (bg.holderId === mover.id) {
      // 貧乏神を持っている社長が他の社長とすれ違った／重なった！
      for (var i = 0; i < walkedNodes.length; i++) {
        var nid = walkedNodes[i];
        for (var p = 0; p < this.state.players.length; p++) {
          var other = this.state.players[p];
          if (other.id !== mover.id && other.nodeId === nid && !(other.guard > 0)) {
            bg.holderId = other.id;
            bg.turnsOnHolder = 0;
            var name = bg.isKing ? 'キングキジムナー' : 'キジムナー貧乏神';
            ns.sound.binbou();
            this.addLog('👻 ' + mover.name + 'が' + other.name + 'に' + name + 'をなすりつけた！！', 'bad');
            this.renderer.addFloatingText(ns.NODE_MAP[nid].x, ns.NODE_MAP[nid].y, name + 'がなすりついた！', '#e040fb');
            this._talk(other, 'binbouGet');
            if (!this._comSkipping()) { this._say(mover, ns.lineOf(mover, 'binbouPass', this.state, other)); this._shake(); }
            this.updateHUD();
            await this._delay(700);
            return;
          }
        }
      }
    } else {
      // 逆に、貧乏神持ちの社長がいるマスにピタリ止まってしまったらうつる！
      var holder = this.state.players[bg.holderId];
      if (holder && holder.nodeId === mover.nodeId && !(mover.guard > 0)) {
        bg.holderId = mover.id;
        bg.turnsOnHolder = 0;
        var bName = bg.isKing ? 'キングキジムナー' : 'キジムナー貧乏神';
        ns.sound.binbou();
        this.addLog('😱 ' + mover.name + 'は' + holder.name + 'と同じマスに止まり、' + bName + 'をもらってしまった！', 'bad');
        this.renderer.addFloatingText(ns.NODE_MAP[mover.nodeId].x, ns.NODE_MAP[mover.nodeId].y, bName + 'がうつった！', '#e040fb');
        this.updateHUD();
        await this._delay(700);
      }
    }
  };

  // ==================== マス到着イベント ====================
  OkinawaBusGame.prototype._arriveAtNode = async function (player, node) {
    this.updateHUD();
    this.renderer.focusNode(node.id);

    if (node.type === 'peace') {   // 島の記憶のマスでは、会話も貧乏神のいたずらもなし
      await this._peace(player, node);
      await this._endOfTurnPhase(player, true);
      return;
    }
    this._banter(player);
    // 1. 目的地ピタリ到着チェック！
    if (node.id === this.state.destinationId) {
      await this._handleDestinationGoal(player, node);
    }

    // 2. マス種別ごとの処理
    var fest = node.type !== 'sky' && await this._festEvent(player, node);   // 今月の島の行事
    if (node.type === 'station') {
      if (ns.PEACE[node.id]) await this._peace(player, node);   // 城跡・御嶽・戦後の場所
      await this._abroadGift(player, node);
      if (!fest) await this._spotEvent(player, node);
      await this._handleStationArrive(player, node);
    } else if (node.type === 'plus' || node.eff === 'plus') {
      await this._handlePlusNode(player, node);
    } else if (node.type === 'minus' || node.eff === 'minus') {
      await this._handleMinusNode(player, node);
    } else if (node.type === 'card' || node.type === 'nice' || node.eff === 'card') {
      await this._handleCardNode(player, node, node.type === 'nice');
    } else if (node.type === 'shop') {
      await this._handleShopNode(player, node);
    } else if (node.type === 'event') {
      // どれが起きるかは、止まってのお楽しみ
      var ev = Math.random();
      if (ev < 0.48) { if (await this._happening(player)) { await this.rollAndMove(1); return; } }
      else if (ev < 0.68) await this._duel(player);
      else if (ev < 0.86) await this._lucky(player);
      else await this.playQuiz(player, node);
    } else if (node.type === 'sea') {
      await this.seaEvent(player, node);
    } else if (node.type === 'sky') {
      await this.skyEvent(player, node);
    }

    // 3. ターン終了時の貧乏神＆次ターンへ
    await this._endOfTurnPhase(player);
  };

  OkinawaBusGame.prototype._handlePlusNode = async function (player, node) {
    var mInfo = ns.MONTH_INFO[this.state.month] || ns.MONTH_INFO[4];
    var base = (800 + Math.floor(Math.random() * 1400)) * this._eco();
    var amount = Math.round((base * mInfo.plusMul) / 100) * 100;
    await this._slot(player, amount, true, '🔵 プラス駅', node.name);
    player.money += amount;
    this.renderer.addFloatingText(node.x, node.y, '+' + ns.formatMoney(amount), '#40c4ff');
    this.addLog('🔵 ' + player.name + 'は【' + node.name + '】で ' + ns.formatMoney(amount) + ' の臨時収入！', 'good');
    this.updateHUD();
    await this._delay(650);
  };

  OkinawaBusGame.prototype._handleMinusNode = async function (player, node) {
    var mInfo = ns.MONTH_INFO[this.state.month] || ns.MONTH_INFO[4];
    var reasons = node.isHighway
      ? ['高速道路の通行料', '伊芸サービスエリアで買いすぎた出費', '高速の工事渋滞で燃料費アップ', '高速バスのタイヤ交換代']
      : node.type === 'sky' ? ['乱気流で遠回りした燃料費', '手荷物オーバーの追加料金', '機内販売で買いすぎ', '出発おくれで飛んだ予約の取り直し', '空港の売店で買いすぎ']
      : node.type === 'sea' ? ['しけで遠回りした燃料費', '船よいの薬代', '波をかぶったエンジンの修理代', '港の使用料']
      : ['国道58号の大渋滞で燃料費アップ', '急なスコールで雨具をまとめ買い', '沖縄そばとぜんざいを食べ歩き', 'バスのエアコン整備費用'];
    var reason = reasons[Math.floor(Math.random() * reasons.length)];
    var base = (700 + Math.floor(Math.random() * 1300)) * this._eco();
    var amount = Math.round((base * mInfo.minusMul) / 100) * 100;
    await this._slot(player, amount, false, node.type === 'sky' ? '🔴 空のマイナス' : node.type === 'sea' ? '🔴 海のマイナス' : '🔴 マイナス駅', reason);
    player.money -= amount;
    player.gauge = Math.min(6, player.gauge + 1);
    this.renderer.addFloatingText(node.x, node.y, '-' + ns.formatMoney(amount), '#ff5252');
    this.addLog('🔴 ' + player.name + 'は【' + node.name + '】で' + reason + '… ' + ns.formatMoney(amount) + ' の出費！', 'bad');
    this.updateHUD();
    await this._delay(650);
  };

  OkinawaBusGame.prototype._handleCardNode = async function (player, node, isNice) {
    var pool = isNice ? ns.CARD_POOL_NICE : ns.CARD_POOL_NORMAL;
    var cardId = pool[Math.floor(Math.random() * pool.length)];
    var cardDef = ns.CARDS[cardId];
    ns.sound.card();
    this.renderer.addFloatingText(node.x, node.y, cardDef.icon + ' ' + cardDef.name, '#ffd740');

    if (player.cards.length < 8) {
      player.cards.push(cardId);
      this.addLog((isNice ? '✨ ' : '🟡 ') + player.name + 'は【' + cardDef.name + '】を手に入れた！', 'good');
      this.updateHUD();
      if (player.isHuman) {
        await this.showEventModal({
          badge: isNice ? '✨ ナイスカード駅！' : '🟡 カード駅！',
          title: cardDef.icon + ' ' + cardDef.name + ' をゲット！',
          body: '<p>' + cardDef.desc + '</p>',
          buttonText: 'OK！'
        });
      } else {
        await this._delay(650);
      }
    } else {
      // 8枚満タン
      if (player.isHuman) {
        await this._openCardOverflowModal(player, cardId);
      } else {
        // COMは一番レア度の低いカードと入れ替え
        var minIdx = 0;
        var minR = 99;
        for (var i = 0; i < player.cards.length; i++) {
          var r = ns.CARDS[player.cards[i]].rarity;
          if (r < minR) { minR = r; minIdx = i; }
        }
        if (cardDef.rarity >= minR) {
          player.cards[minIdx] = cardId;
          this.addLog('🃏 ' + player.name + 'はカードを入れ替えて【' + cardDef.name + '】を入手！', 'info');
        }
        await this._delay(500);
      }
    }
  };

  OkinawaBusGame.prototype._handleStationArrive = async function (player, stationNode) {
    if (!player.isHuman) {
      // COMの物件購入
      var toBuy = ns.AI.choosePropertiesToBuy(this.state, player, stationNode);
      var disc = player.discountActive ? 0.5 : 1;
      if (toBuy.length > 0) {
        var boughtNames = [];
        for (var i = 0; i < toBuy.length; i++) {
          var prop = ns.PROPERTY_MAP[toBuy[i]];
          var cost = Math.floor(prop.price * disc);
          if (player.money >= cost) {
            player.money -= cost;
            this.state.ownership[prop.id] = player.id;
            boughtNames.push(prop.name);
          }
        }
        if (boughtNames.length > 0) {
          player.discountActive = false;
          ns.sound.buy();
          this.addLog('🏢 ' + player.name + 'が【' + stationNode.shortName + '】で ' + boughtNames.join('、') + ' を購入！', 'good');
          this.renderer.addFloatingText(stationNode.x, stationNode.y, '物件 ' + boughtNames.length + '件購入！', '#69f0ae');
          if (ns.isStationMonopolizedBy(this.state, stationNode.id, player.id)) {
            ns.sound.monopoly();
            this.renderer.addConfetti(stationNode.x, stationNode.y, 45);
            this.addLog('👑 ' + player.name + 'が【' + stationNode.name + '】を独占！収益率2倍！', 'goal');
          }
          this._talk(player, 'buy', 0.6);
          this.updateHUD();
        }
      }
      this._comUpgrade(player, stationNode);
      await this._comBig(player, stationNode);
      await this._delay(650);
      return;
    }

    // 人間プレイヤーの物件購入モーダル
    await this._openPropertyBuyModal(player, stationNode);
  };

  OkinawaBusGame.prototype._openPropertyBuyModal = function (player, stationNode) {
    var self = this;
    var boughtAny = false;

    return new Promise(function (resolve) {
      function render() {
        var disc = player.discountActive ? 0.5 : 1;
        var isMono = ns.isStationMonopolizedBy(self.state, stationNode.id, player.id);

        var rows = '';
        stationNode.properties.forEach(function (prop) {
          var owner = self.state.ownership[prop.id];
          var cost = Math.floor(prop.price * disc);
          var annual = Math.round(ns.propValue(self.state, prop) * (prop.rate / 100));
          var statusHtml = '';
          if (owner !== undefined && owner !== null) {
            var och = ns.CHARACTERS[owner], lv = self.state.levels[prop.id] || 0, up = Math.round(prop.price * 0.6 / 100) * 100;
            if (owner === player.id && lv < 3) statusHtml = '<button class="btn-buy-prop btn-up" data-up="' + prop.id + '"' + (player.money < up ? ' disabled' : '') + '>★増資 (' + ns.formatMoney(up) + ')</button>';
            else if (ns.canBuyout(self.state, player, stationNode, prop)) {
              var bp = ns.buyoutPrice(self.state, prop);
              statusHtml = '<span class="owner-pill" style="background:' + och.color + ';">' + self.state.players[owner].name + '所有</span><button class="btn-buy-prop btn-out" data-out="' + prop.id + '"' + (player.money < bp ? ' disabled' : '') + '>🤝買収 (' + ns.formatMoney(bp) + ')</button>';
            } else statusHtml = '<span class="owner-pill" style="background:' + och.color + ';">' + self.state.players[owner].name + '所有</span>';
          } else if (player.money >= cost) {
            statusHtml = '<button class="btn-buy-prop" data-prop-id="' + prop.id + '">購入 (' + ns.formatMoney(cost) + ')</button>';
          } else {
            statusHtml = '<button class="btn-buy-prop disabled" disabled>資金不足</button>';
          }

          rows += '<div class="prop-row">' +
            '<div class="prop-icon">' + prop.icon + '</div>' +
            '<div class="prop-info">' +
              '<div class="prop-name">' + prop.name + ' <span class="stars">' + '★★★'.slice(0, self.state.levels[prop.id] || 0) + '</span></div>' +
              '<div class="prop-meta">価格: ' + ns.formatMoney(cost) + (disc < 1 ? ' <span class="badge-half">半額!</span>' : '') +
              ' ／ 収益率: <strong>' + prop.rate + '%</strong>（年間 +' + ns.formatMoney(annual) + '）</div>' +
            '</div>' +
            '<div class="prop-action">' + statusHtml + '</div>' +
          '</div>';
        });

        // 夢の大事業（この駅にあるとき）
        var pj = ns.projectAt(stationNode.id), pjo = pj && self.state.ownership[pj.id];
        if (pj) rows += '<div class="prop-row pj-row"><div class="prop-icon">' + pj.icon + '</div><div class="prop-info"><div class="prop-name">🏗️ 夢の大事業「' + pj.name + '」</div><div class="prop-meta">費用: ' + ns.formatMoney(pj.price) + ' ／ 毎年 +' + ns.formatMoney(Math.round(pj.price * pj.rate / 100)) + '。地図に大きくのる！</div></div><div class="prop-action">' +
          (pjo !== undefined ? '<span class="owner-pill" style="background:' + ns.CHARACTERS[pjo].color + ';">' + self.state.players[pjo].name + '所有</span>' : '<button class="btn-buy-prop btn-pj" data-pj="1"' + (player.money < pj.price ? ' disabled' : '') + '>' + (player.money < pj.price ? 'お金をためよう' : '建てる！') + '</button>') + '</div></div>';

        var html = '<div class="modal-header station-header">' +
            '<div class="modal-badge">🚌 ' + stationNode.region + 'エリア ・ ' + stationNode.busRoute + '</div>' +
            '<h2>' + stationNode.name + (isMono ? ' 👑独占中！' : '') + '</h2>' +
            '<p class="station-trivia">' + (stationNode.trivia || '') + '</p>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="wallet-bar">💰 ' + player.name + 'の持ち金：<strong>' + ns.formatMoney(player.money) + '</strong>' +
            (player.discountActive ? ' <span class="badge-half">🏷️ うちなー割（全物件半額）発動中！</span>' : '') + '</div>' +
            '<div class="prop-list">' + rows + '</div>' + ns.areaHtml(self.state, stationNode, player.id) +
            '<p class="sub-note">💡 1つのバス停の物件をすべて買うと「独占」となり、毎年の収益が<strong>2倍</strong>！ 自分の物件は<strong>★増資</strong>（3回まで）で、価値と収益が60%ずつ上がります。' + (self.state.year >= 2 ? 'ライバルの物件は価値の2倍で<strong>買収</strong>できます（独占中の駅はだめ）。' : '') + '</p>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<button class="btn-primary" id="btn-close-station">買い物を終える</button>' +
          '</div>';

        self._showRawModal(html);

        self.el.modalBox.querySelectorAll('[data-out]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (self._buyout(player, stationNode, ns.PROPERTY_MAP[btn.getAttribute('data-out')])) render();
          });
        });
        var pjBtn = self.el.modalBox.querySelector('[data-pj]');
        if (pjBtn) pjBtn.addEventListener('click', function () {
          self._closeModal();
          self._buildProject(player, pj).then(render);
        });

        var buyBtns = self.el.modalBox.querySelectorAll('.btn-buy-prop[data-prop-id]');
        buyBtns.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var pid = btn.getAttribute('data-prop-id');
            var prop = ns.PROPERTY_MAP[pid];
            var cost = Math.floor(prop.price * (player.discountActive ? 0.5 : 1));
            if (player.money < cost || self.state.ownership[pid] !== undefined) return;

            player.money -= cost;
            self.state.ownership[pid] = player.id;
            boughtAny = true;
            ns.sound.buy();
            self.addLog('🏢 ' + player.name + 'が【' + stationNode.shortName + '】の「' + prop.name + '」を ' + ns.formatMoney(cost) + ' で購入！', 'good');

            if (ns.isStationMonopolizedBy(self.state, stationNode.id, player.id)) {
              ns.sound.monopoly();
              self.renderer.addConfetti(stationNode.x, stationNode.y, 55);
              self.addLog('👑 ' + player.name + 'が【' + stationNode.name + '】を独占！収益2倍！', 'goal');
              self.showToast('👑 ' + stationNode.name + ' を独占しました！収益率2倍！');
            }
            self.updateHUD();
            render();
          });
        });

        self.el.modalBox.querySelectorAll('[data-up]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            if (self._upgrade(player, ns.PROPERTY_MAP[btn.getAttribute('data-up')])) render();
          });
        });

        document.getElementById('btn-close-station').addEventListener('click', function () {
          ns.sound.click();
          if (boughtAny && player.discountActive) {
            player.discountActive = false;
          }
          self._closeModal();
          resolve();
        });
      }
      render();
    });
  };

  OkinawaBusGame.prototype._handleShopNode = async function (player, shopNode) {
    if (!player.isHuman) {
      var buyCardId = ns.AI.chooseCardToBuy(this.state, player, shopNode.id);
      if (buyCardId) {
        var cDef = ns.CARDS[buyCardId];
        player.money -= cDef.price;
        player.cards.push(buyCardId);
        ns.sound.buy();
        this.addLog('🟢 ' + player.name + 'は【' + shopNode.name + '】で「' + cDef.name + '」を購入！', 'info');
        this.updateHUD();
      }
      await this._delay(600);
      return;
    }

    var self = this;
    var inv = ns.SHOP_INVENTORY[shopNode.id] || ['kyuko', 'tokkyu', 'buttobi'];
    return new Promise(function (resolve) {
      function render() {
        var buyRows = '';
        inv.forEach(function (cid) {
          var c = ns.CARDS[cid];
          var canBuy = player.money >= c.price && player.cards.length < 8;
          buyRows += '<div class="prop-row">' +
            '<div class="prop-icon">' + c.icon + '</div>' +
            '<div class="prop-info">' +
              '<div class="prop-name">' + c.name + '</div>' +
              '<div class="prop-meta">' + c.desc + '</div>' +
            '</div>' +
            '<div class="prop-action">' +
              '<button class="btn-buy-prop' + (canBuy ? '' : ' disabled') + '" data-buy-card="' + cid + '"' + (canBuy ? '' : ' disabled') + '>' +
              (player.cards.length >= 8 ? '満タン' : ns.formatMoney(c.price)) + '</button>' +
            '</div>' +
          '</div>';
        });

        var sellRows = '';
        if (player.cards.length > 0) {
          player.cards.forEach(function (cid, idx) {
            var c = ns.CARDS[cid];
            var sellPrice = Math.floor(c.price * 0.5);
            sellRows += '<button class="btn-sell-chip" data-sell-idx="' + idx + '">' + c.icon + ' ' + c.name + '（+' + ns.formatMoney(sellPrice) + 'で売る）</button>';
          });
        } else {
          sellRows = '<span class="sub-note">売れるカードがありません</span>';
        }

        var html = '<div class="modal-header shop-header">' +
            '<div class="modal-badge">🟢 カード売り場</div>' +
            '<h2>' + shopNode.name + '</h2>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div class="wallet-bar">💰 持ち金：<strong>' + ns.formatMoney(player.money) + '</strong>　🃏 所持カード：<strong>' + player.cards.length + '/8</strong></div>' +
            '<h3 class="section-sub">カードを買う</h3>' +
            '<div class="prop-list">' + buyRows + '</div>' +
            '<h3 class="section-sub">いらないカードを売る（半額）</h3>' +
            '<div class="sell-chips">' + sellRows + '</div>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<button class="btn-primary" id="btn-close-shop">お店を出る</button>' +
          '</div>';

        self._showRawModal(html);

        self.el.modalBox.querySelectorAll('[data-buy-card]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var cid = btn.getAttribute('data-buy-card');
            var c = ns.CARDS[cid];
            if (player.money < c.price || player.cards.length >= 8) return;
            player.money -= c.price;
            player.cards.push(cid);
            ns.sound.buy();
            self.addLog('🟢 ' + player.name + 'が「' + c.name + '」を購入！', 'good');
            self.updateHUD();
            render();
          });
        });

        self.el.modalBox.querySelectorAll('[data-sell-idx]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = parseInt(btn.getAttribute('data-sell-idx'), 10);
            var cid = player.cards[idx];
            if (!cid) return;
            var sellPrice = Math.floor(ns.CARDS[cid].price * 0.5);
            player.cards.splice(idx, 1);
            player.money += sellPrice;
            ns.sound.plus();
            self.updateHUD();
            render();
          });
        });

        document.getElementById('btn-close-shop').addEventListener('click', function () {
          ns.sound.click();
          self._closeModal();
          resolve();
        });
      }
      render();
    });
  };

  // ==================== カード使用 ====================
  OkinawaBusGame.prototype.openCardModal = function () {
    var self = this;
    var player = this.state.players[this.state.currentPlayerIndex];
    if (!player || player.cards.length === 0) return;

    var rows = '';
    player.cards.forEach(function (cid, idx) {
      var c = ns.CARDS[cid];
      rows += '<div class="prop-row card-item-row">' +
        '<div class="prop-icon">' + c.icon + '</div>' +
        '<div class="prop-info">' +
          '<div class="prop-name">' + c.name + '</div>' +
          '<div class="prop-meta">' + c.desc + '</div>' +
        '</div>' +
        '<div class="prop-action">' +
          '<button class="btn-use-card-item" data-cidx="' + idx + '">つかう</button>' +
        '</div>' +
      '</div>';
    });

    var html = '<div class="modal-header card-header">' +
        '<div class="modal-badge">🃏 カードを使う（' + player.cards.length + '/8）</div>' +
        '<h2>' + player.name + 'の手持ちカード</h2>' +
      '</div>' +
      '<div class="modal-body"><div class="prop-list">' + rows + '</div></div>' +
      '<div class="modal-footer"><button class="btn-secondary" id="btn-cancel-card">やめる</button></div>';

    this._showRawModal(html);

    this.el.modalBox.querySelectorAll('[data-cidx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-cidx'), 10);
        ns.sound.click();
        self._closeModal();
        self._prepareHumanCardUse(player, idx);
      });
    });

    document.getElementById('btn-cancel-card').addEventListener('click', function () {
      ns.sound.click();
      self._closeModal();
    });
  };

  OkinawaBusGame.prototype._prepareHumanCardUse = async function (player, cardIdx) {
    var cid = player.cards[cardIdx];
    var c = ns.CARDS[cid];
    if (!c) return;

    // 歩数指定カード
    if (c.type === 'choose_move') {
      var steps = await this._askChoiceModal(
        c.icon + ' ' + c.name,
        '進みたいマス数を選んでください！',
        Array.from({ length: c.maxSteps - c.minSteps + 1 }, function (_, i) {
          var v = c.minSteps + i;
          return { label: v + ' マス進む', value: v };
        })
      );
      if (steps === null) return;
      await this._executeCard(player, cardIdx, { chosenSteps: steps });
      return;
    }

    // ライバル選択が必要なカード
    if (c.type === 'attack_skip' || c.type === 'steal_card' || c.type === 'binbou_transfer') {
      if (c.type === 'binbou_transfer' && this.state.binbougami.holderId !== player.id) {
        this.showToast('いま自分に貧乏神は憑いていません！（持っているとキングキジムナーを自動防御します）');
        return;
      }
      var rivals = this.state.players.filter(function (p) {
        if (p.id === player.id) return false;
        if (c.type === 'steal_card' && p.cards.length === 0) return false;
        return true;
      });
      if (rivals.length === 0) {
        this.showToast('対象にできるライバルがいません！');
        return;
      }
      var targetId = await this._askChoiceModal(
        c.icon + ' ' + c.name,
        'どの社長に使いますか？',
        rivals.map(function (r) {
          return {
            label: ns.CHARACTERS[r.id].emoji + ' ' + r.name + '（残' + ns.getDistance(r.nodeId, this.state.destinationId) + 'マス / カード' + r.cards.length + '枚）',
            value: r.id
          };
        }, this)
      );
      if (targetId === null) return;
      await this._executeCard(player, cardIdx, { targetPlayerId: targetId });
      return;
    }

    if (c.type === 'warp_choose') {
      var hub = await this._askHub(player, c);
      if (hub !== null) await this._executeCard(player, cardIdx, { targetNodeId: hub });
      return;
    }
    if (c.type === 'typhoon_call') {
      if (this.state.typhoon) { this.showToast('台風はもう来ています！'); return; }
      var reg = await this._askChoiceModal(c.icon + ' ' + c.name, 'どの地域に台風を呼びますか？（船と飛行機が2か月止まります）', ns.TYPHOON_REGIONS.map(function (q) {
        var who = this.state.players.filter(function (p) { return ns.NODE_MAP[p.nodeId].region === q; }).map(function (p) { return p.name; });
        return { label: '🌀 ' + q + (who.length ? '（いま ' + who.join('・') + ' がいる）' : ''), value: q };
      }, this));
      if (reg !== null) await this._executeCard(player, cardIdx, { region: reg });
      return;
    }

    // ダビングカード
    if (c.type === 'duplicate_card') {
      if (player.cards.length <= 1) {
        this.showToast('コピーできる他のカードがありません！');
        return;
      }
      var opts = [];
      player.cards.forEach(function (otherId, i) {
        if (i !== cardIdx) {
          opts.push({ label: ns.CARDS[otherId].icon + ' ' + ns.CARDS[otherId].name, value: i });
        }
      });
      var dupIdx = await this._askChoiceModal(c.icon + ' ダビングカード', 'どのカードをコピーして増やしますか？', opts);
      if (dupIdx === null) return;
      await this._executeCard(player, cardIdx, { duplicateIndex: dupIdx });
      return;
    }

    // その他は即実行
    await this._executeCard(player, cardIdx, {});
  };

  OkinawaBusGame.prototype._executeCard = async function (player, cardIdx, opts) {
    var cid = player.cards[cardIdx];
    var c = ns.CARDS[cid];
    if (!c) return;

    // カードを消費（ダビングの場合はコピー対象を先に取得）
    var copyTargetCardId = (c.type === 'duplicate_card' && opts.duplicateIndex !== undefined)
      ? player.cards[opts.duplicateIndex] : null;
    player.cards.splice(cardIdx, 1);

    this.phase = 'animating';
    this.el.actionPanel.style.display = 'none';
    ns.sound.card();
    this.addLog('🃏 ' + player.name + 'が【' + c.name + '】を使った！', 'highlight');
    this.updateHUD();
    await this._delay(450);

    // === 効果分岐 ===
    if (c.type === 'move') {
      await this.rollAndMove(c.diceCount);
      return;
    }

    if (c.type === 'choose_move') {
      var steps = opts.chosenSteps || c.minSteps;
      this.addLog('🚝 ' + player.name + 'は指定歩数 ' + steps + ' マスで出発！', 'info');
      await this._startMovement(player, steps);
      return;
    }

    if (c.type === 'warp_random') {
      var others = ns.STATIONS.filter(function (s) { return s.id !== player.nodeId && !ns.shut(s); });
      var target = others[Math.floor(Math.random() * others.length)];
      player.nodeId = target.id;
      this.renderer.focusNode(target.id);
      this.renderer.addFloatingText(target.x, target.y, 'ぶっ飛び到着！', '#40c4ff');
      this.addLog('🌀 ' + player.name + 'は【' + target.name + '】へ大ワープ！', 'highlight');
      this.updateHUD();
      await this._delay(800);
      await this._arriveAtNode(player, target);
      return;
    }

    if (c.type === 'warp_near_dest') {
      var destId = this.state.destinationId;
      var nearNodes = ns.NODES.filter(function (n) {
        var d = ns.getDistance(n.id, destId);
        return d >= 2 && d <= 7 && !ns.shut(n);
      });
      var land = nearNodes[Math.floor(Math.random() * nearNodes.length)] || ns.NODE_MAP[destId];
      player.nodeId = land.id;
      this.renderer.focusNode(land.id);
      this.renderer.addFloatingText(land.x, land.y, '空港シャトル到着！', '#ffd740');
      this.addLog('✈️ ' + player.name + 'は目的地のすぐ近く【' + land.name + '】へワープ！', 'goal');
      this.updateHUD();
      await this._delay(800);
      await this._arriveAtNode(player, land);
      return;
    }

    if (c.type === 'warp_choose') {
      await this._flyTo(player, opts.targetNodeId, c.place === 'air');
      await this._settleWalk(player, [player.nodeId]);
      await this._arriveAtNode(player, ns.NODE_MAP[player.nodeId]);
      return;
    }

    if (c.type === 'typhoon_call') {
      this._setTyphoon(opts.region, 2);
      this.renderer.focusOn(ns.REGION_CENTER[opts.region].x, ns.REGION_CENTER[opts.region].y, 0.15);
      ns.sound.typhoon();
      this.addLog('🌀 ' + player.name + 'が【' + opts.region + '】に台風を呼んだ！ 船と飛行機は2か月欠航！', 'bad');
      await this._delay(1800);
      await this._endOfTurnPhase(player);
      return;
    }

    if (c.type === 'attack_skip') {
      var victim = this.state.players[opts.targetPlayerId];
      if (victim && victim.guard > 0) {
        this.addLog('🛡️ ' + victim.name + 'はシーサーの守りで渋滞をはね返した！', 'good');
        this._talk(victim, 'skill');
        await this._delay(900);
      } else if (victim) {
        victim.skipTurns += 1;
        this._talk(victim, 'jam');
        ns.sound.minus();
        var vn = ns.NODE_MAP[victim.nodeId];
        this.renderer.focusNode(victim.nodeId);
        this.renderer.addFloatingText(vn.x, vn.y, '国道58号大渋滞！', '#ff5252');
        this.addLog('🚦 ' + victim.name + 'は国道58号の大渋滞に巻き込まれ1回休み！', 'bad');
        this.updateHUD();
        await this._delay(900);
      }
      await this._endOfTurnPhase(player);
      return;
    }

    if (c.type === 'binbou_transfer') {
      var targetP = this.state.players[opts.targetPlayerId];
      if (targetP && this.state.binbougami.holderId === player.id) {
        this.state.binbougami.holderId = targetP.id;
        this.state.binbougami.turnsOnHolder = 0;
        ns.sound.binbou();
        var tn = ns.NODE_MAP[targetP.nodeId];
        this.renderer.focusNode(targetP.nodeId);
        this.renderer.addFloatingText(tn.x, tn.y, 'シーサーが貧乏神を飛ばした！', '#ffd740');
        this.addLog('🦁 シーサーのお守りで貧乏神を ' + targetP.name + ' へ吹き飛ばした！', 'good');
        this.updateHUD();
        await this._delay(900);
      }
      // お守り使用後はそのままサイコロへ！
      if (player.isHuman) {
        this.phase = 'command';
        this.el.actionPanel.style.display = 'flex';
      } else {
        await this.rollAndMove(1);
      }
      return;
    }

    if (c.type === 'buff_discount') {
      player.discountActive = true;
      ns.sound.plus();
      this.addLog('🏷️ ' + player.name + 'は次の物件購入が全品半額になった！', 'good');
      this.updateHUD();
      await this._delay(500);
      if (player.isHuman) {
        this.phase = 'command';
        this.el.actionPanel.style.display = 'flex';
        this.showToast('🏷️ うちなー割発動！そのままサイコロを振れます！');
      } else {
        await this.rollAndMove(1);
      }
      return;
    }

    if (c.type === 'steal_money') {
      var richest = null;
      this.state.players.forEach(function (p) {
        if (p.id !== player.id && (!richest || p.money > richest.money)) richest = p;
      });
      if (richest && richest.money > 0) {
        var share = Math.max(500, Math.round((richest.money * 0.15) / 100) * 100);
        richest.money -= share;
        player.money += share;
        ns.sound.plus();
        var pn = ns.NODE_MAP[player.nodeId];
        this.renderer.addFloatingText(pn.x, pn.y, '+' + ns.formatMoney(share), '#69f0ae');
        this.addLog('💰 ゆいまーるの心！' + richest.name + 'から ' + ns.formatMoney(share) + ' をおすそ分け！', 'good');
        this.updateHUD();
        await this._delay(850);
      }
      await this._endOfTurnPhase(player);
      return;
    }

    if (c.type === 'gain_money') {
      var gain = Math.round(15 * this._eco()) * 100;
      player.money += gain;
      ns.sound.plus();
      var pNode = ns.NODE_MAP[player.nodeId];
      this.renderer.addFloatingText(pNode.x, pNode.y, '+' + ns.formatMoney(gain), '#69f0ae');
      this.addLog('🎁 臨時ボーナス！' + player.name + 'は ' + ns.formatMoney(gain) + ' を獲得！', 'good');
      this.updateHUD();
      await this._delay(800);
      await this._endOfTurnPhase(player);
      return;
    }

    if (c.type === 'steal_card') {
      var targetPl = this.state.players[opts.targetPlayerId];
      if (targetPl && targetPl.cards.length > 0 && !(targetPl.guard > 0)) {
        var rIdx = Math.floor(Math.random() * targetPl.cards.length);
        var stolenId = targetPl.cards.splice(rIdx, 1)[0];
        player.cards.push(stolenId);
        ns.sound.card();
        this.addLog('🖐️ ' + player.name + 'が' + targetPl.name + 'から【' + ns.CARDS[stolenId].name + '】を奪った！', 'highlight');
        this.updateHUD();
        await this._delay(800);
      }
      await this._endOfTurnPhase(player);
      return;
    }

    if (c.type === 'duplicate_card') {
      if (copyTargetCardId && player.cards.length < 8) {
        player.cards.push(copyTargetCardId);
        ns.sound.card();
        this.addLog('📋 ' + player.name + 'が【' + ns.CARDS[copyTargetCardId].name + '】をダビングして増やした！', 'good');
        this.updateHUD();
        await this._delay(700);
      }
      if (player.isHuman) {
        this.phase = 'command';
        this.el.actionPanel.style.display = 'flex';
      } else {
        await this.rollAndMove(1);
      }
      return;
    }
  };

  // ==================== 貧乏神＆キングキジムナー＆ターン終了 ====================
  OkinawaBusGame.prototype._endOfTurnPhase = async function (player, quiet) {
    var bg = this.state.binbougami;
    if (!quiet && bg && bg.holderId === player.id) {
      await this._triggerBinbougami(player);
    }

    // 次のプレイヤーへ
    this.state.currentPlayerIndex++;
    if (this.state.currentPlayerIndex >= this.state.players.length) {
      this.state.currentPlayerIndex = 0;
      await this._advanceMonth();
    }

    if (!this.state.ended) {
      await this._beginTurn();
    }
  };

  OkinawaBusGame.prototype._triggerBinbougami = async function (player) {
    var bg = this.state.binbougami;
    bg.turnsOnHolder++;
    var node = ns.NODE_MAP[player.nodeId];
    this.renderer.focusNode(player.nodeId);

    // 変身チェック（通常 → キングキジムナー / キングキジムナー → 通常）
    if (!bg.isKing && bg.turnsOnHolder >= 3 && Math.random() < 0.34) {
      bg.isKing = true;
      bg.kingTurnsLeft = 2 + Math.floor(Math.random() * 2);
      ns.sound.typhoon();
      ns.sound.startBgm('typhoon');
      this.addLog('⚡🌀 警報発令！キジムナー貧乏神が【キングキジムナー】に変身した！！', 'bad');
      this.updateHUD();
      await this.showEventModal({
        badge: '⚡ 緊急警報！！',
        title: 'キングキジムナー降臨！！',
        image: 'assets/king_kijimuna.jpg',
        body: '<p>ドスン、ドスン……！</p>' +
          '<p><strong>' + player.name + '</strong> についていたキジムナー貧乏神が、山より大きないたずら大王<strong>キングキジムナー</strong>に変身！「にひひ、あそぼうさー！」</p>' +
          '<p class="sub-note">いたずらの大きさも、キング級！ お金や物件を飛ばされる前に、だれかとすれちがって、なすりつけよう！</p>',
        buttonText: 'ひええええ！'
      });
    } else if (bg.isKing) {
      bg.kingTurnsLeft--;
      if (bg.kingTurnsLeft < 0) {
        bg.isKing = false;
        this._bgm();
        this.addLog('🌤️ 台風一過！キングキジムナーが元のキジムナー貧乏神に戻った！', 'info');
        this.updateHUD();
      }
    }

    // シーサーのお守りによる自動防御（キングキジムナー時）
    if (bg.isKing) {
      var charmIdx = player.cards.indexOf('shisa_charm');
      if (charmIdx !== -1) {
        player.cards.splice(charmIdx, 1);
        ns.sound.monopoly();
        this.addLog('🦁 ' + player.name + 'の「シーサーのお守り」が光り、キングキジムナーのいたずらを防いだ！', 'good');
        if (player.isHuman) {
          await this.showEventModal({
            badge: '🦁 シーサーの守り！',
            title: 'キングキジムナーの攻撃をブロック！',
            image: 'assets/char_shisa.jpg',
            body: '<p>持っていた<strong>シーサーのお守り</strong>が身代わりになり、キングキジムナーのいたずらを防ぎました！</p>',
            buttonText: '助かった！'
          });
        }
        this.updateHUD();
        return;
      }
    }

    // 悪行実行
    if (bg.isKing) {
      await this._kingTyphoonAction(player, node);
    } else {
      await this._kijimunaAction(player, node);
    }
    this.updateHUD();
  };

  OkinawaBusGame.prototype._kijimunaAction = async function (player, node) {
    var roll = Math.random();
    var yearScale = this._eco();
    ns.sound.binbou();

    if (roll < 0.40) {
      // 小遣い散財
      var loss = Math.round(((900 + Math.floor(Math.random() * 1400)) * yearScale) / 100) * 100;
      player.money -= loss;
      this.renderer.addFloatingText(node.x, node.y, '貧乏神 -' + ns.formatMoney(loss), '#ce93d8');
      this.addLog('👹 キジムナー貧乏神「サーターアンダギー1000個買ってきたさー！」' + player.name + 'は ' + ns.formatMoney(loss) + ' を失った！', 'bad');
    } else if (roll < 0.65 && player.cards.length > 0) {
      // カードを勝手に捨てる
      var dropIdx = Math.floor(Math.random() * player.cards.length);
      var dropped = ns.CARDS[player.cards.splice(dropIdx, 1)[0]];
      this.renderer.addFloatingText(node.x, node.y, 'カード消失！', '#ce93d8');
      this.addLog('👹 キジムナー貧乏神「カードで紙飛行機つくったよ〜」【' + dropped.name + '】が飛んでいった！', 'bad');
    } else if (roll < 0.85) {
      // 目的地から遠ざかる方向へ1〜2マス移動
      var steps = 1 + Math.floor(Math.random() * 2);
      for (var s = 0; s < steps; s++) {
        var edges = ns.openEdges(player.nodeId);
        if (!edges.length) edges = ns.NODE_MAP[player.nodeId].edges;
        var worst = edges[0];
        var maxD = -1;
        for (var e = 0; e < edges.length; e++) {
          var d = ns.getDistance(edges[e], this.state.destinationId);
          if (d > maxD) { maxD = d; worst = edges[e]; }
        }
        player.nodeId = worst;
      }
      this.renderer.focusNode(player.nodeId);
      this.addLog('👹 キジムナー貧乏神「あっちのビーチに行こうさー！」' + player.name + 'は【' + ns.NODE_MAP[player.nodeId].shortName + '】まで連れて行かれた！', 'bad');
    } else {
      // ほっこり良いこと
      var gift = Math.round((600 * yearScale) / 100) * 100;
      player.money += gift;
      ns.sound.plus();
      this.renderer.addFloatingText(node.x, node.y, '貧乏神 +' + ns.formatMoney(gift), '#69f0ae');
      this.addLog('👹 キジムナー貧乏神「道でシークヮーサー拾って売ったさー！」' + player.name + 'は ' + ns.formatMoney(gift) + ' もらった！', 'good');
    }
    await this._delay(850);
  };

  OkinawaBusGame.prototype._kingTyphoonAction = async function (player, node) {
    ns.sound.typhoon();
    var myProps = Object.keys(this.state.ownership).filter(function (pid) {
      return this.state.ownership[pid] === player.id && ns.PROPERTY_MAP[pid].category !== 'project';
    }, this);
    var roll = Math.random();
    var desc = '';

    if (roll < 0.35 && myProps.length > 0) {
      // 物件吹き飛ばし！
      var victimPropId = myProps[Math.floor(Math.random() * myProps.length)];
      var prop = ns.PROPERTY_MAP[victimPropId];
      delete this.state.ownership[victimPropId];
      delete this.state.levels[victimPropId];
      desc = '猛烈な暴風で <strong>' + player.name + '</strong> の物件【<strong>' + prop.name + '</strong>（' + ns.formatMoney(prop.price) + '）】が吹き飛ばされた！！';
      this.addLog('🌀 キングキジムナーの暴風で ' + player.name + ' の「' + prop.name + '」が吹き飛ばされた！！', 'bad');
    } else if (roll < 0.72) {
      // サイコロ5個ぶんどり！
      var diceSum = 0;
      for (var i = 0; i < 5; i++) diceSum += 1 + Math.floor(Math.random() * 6);
      var loss = Math.round(diceSum * 2.5 * this._eco()) * 100;
      player.money -= loss;
      desc = 'キングキジムナーがサイコロ5個を振った！（合計' + diceSum + '）<br><strong>' + player.name + '</strong> は台風被害で <strong class="neg">' + ns.formatMoney(loss) + '</strong> を奪われた！！';
      this.renderer.addFloatingText(node.x, node.y, '台風 -' + ns.formatMoney(loss), '#ff1744');
      this.addLog('🌀 キングキジムナーが ' + player.name + ' から ' + ns.formatMoney(loss) + ' を奪い去った！！', 'bad');
    } else if (roll < 0.88 && player.cards.length > 0) {
      // カード吹き飛ばし
      var removeCount = Math.min(3, player.cards.length);
      var removedNames = [];
      for (var r = 0; r < removeCount; r++) {
        var idx = Math.floor(Math.random() * player.cards.length);
        removedNames.push(ns.CARDS[player.cards.splice(idx, 1)[0]].name);
      }
      desc = '突風で手持ちカード ' + removeCount + ' 枚（' + removedNames.join('、') + '）が海に吹き飛ばされた！！';
      this.addLog('🌀 キングキジムナーが ' + player.name + ' のカードを ' + removeCount + ' 枚吹き飛ばした！！', 'bad');
    } else {
      // 最北端or伊計島へ吹き飛ばし
      var farSpots = ['hedo_misaki', 'kubura', 'hateruma', 'kdaito', 'nento'];
      var dest = farSpots[Math.floor(Math.random() * farSpots.length)];
      player.nodeId = dest;
      this.renderer.focusNode(dest);
      desc = '巨大竜巻で <strong>' + player.name + '</strong> が【<strong>' + ns.NODE_MAP[dest].name + '</strong>】まで吹き飛ばされた！！';
      this.addLog('🌀 キングキジムナーが ' + player.name + ' を【' + ns.NODE_MAP[dest].name + '】まで吹き飛ばした！！', 'bad');
    }

    if (player.isHuman || (this.speedMode !== 'fast' && !this._comSkipping())) {
      await this.showEventModal({
        badge: '🌀 キングキジムナーのいたずら！',
        title: 'ガハハハ！沖縄台風パワーを見せてやる！',
        image: 'assets/king_kijimuna.jpg',
        body: '<p>' + desc + '</p>',
        buttonText: 'うわあああ！'
      });
    } else {
      await this._delay(700);
    }
  };

  // ==================== 月進行・沖縄季節イベント・年度末決算 ====================
  OkinawaBusGame.prototype._advanceMonth = async function () {
    // 3月終了時は年度末決算！
    if (this.state.month === 3) {
      if (this.state.year >= this.state.totalYears) await this._lastBattle();
      await this._runAnnualSettlement();
      if (this.state.year >= this.state.totalYears) {
        await this._showFinalEnding();
        return;
      }
      this.state.year++;
      this.state.month = 4;
      this.addLog('🌸 ' + this.state.year + '年目がスタートしました！', 'highlight');
    } else {
      this.state.month = this.state.month === 12 ? 1 : this.state.month + 1;
    }

    this._monthTick();
    this.updateHUD();
    this._monthShow();
    await this._triggerSeasonalEvent();
  };

  // 季節のイベントは、1回のプレイで1回だけ。はじめてなら true（新しく始めると、また起きる）
  OkinawaBusGame.prototype._once = function (key) {
    var d = this.state.done = this.state.done || {};
    if (d[key]) return false;
    d[key] = 1;
    return true;
  };

  OkinawaBusGame.prototype._triggerSeasonalEvent = async function () {
    var m = this.state.month;
    var st = this.state;

    // 2月：プロ野球沖縄キャンプ開幕！（sports / hotel物件に大臨時収入！）
    if (m === 2 && !(st.done || {}).camp) {
      var msgs = [];
      st.players.forEach(function (p) {
        var bonus = 0;
        Object.keys(st.ownership).forEach(function (pid) {
          if (st.ownership[pid] === p.id) {
            var prop = ns.PROPERTY_MAP[pid];
            if (prop && (prop.category === 'sports' || prop.category === 'hotel')) {
              bonus += Math.round(prop.price * 0.12);
            }
          }
        });
        if (bonus > 0) {
          p.money += bonus;
          msgs.push('<strong>' + p.name + '</strong>：+' + ns.formatMoney(bonus));
        }
      });
      if (msgs.length > 0 && this._once('camp')) {
        ns.sound.plus();
        this.addLog('⚾ プロ野球沖縄キャンプ開幕！球場・ホテルオーナーに大臨時収入！', 'good');
        await this.showEventModal({
          badge: '⚾ 2月の沖縄名物イベント',
          title: 'プロ野球沖縄春季キャンプ開幕！',
          body: '<p>全国から野球ファンが沖縄へ集結！野球場やホテル物件を持つ社長に臨時収入が入りました！</p><div class="event-list">' + msgs.join('<br>') + '</div>',
          buttonText: 'やったね！'
        });
      }
    }

    // 7月：夏休みビーチリゾート大盛況！
    if (m === 7 && !(st.done || {}).summer) {
      var summerMsgs = [];
      st.players.forEach(function (p) {
        var bonus = 0;
        Object.keys(st.ownership).forEach(function (pid) {
          if (st.ownership[pid] === p.id) {
            var prop = ns.PROPERTY_MAP[pid];
            if (prop && (prop.category === 'leisure' || prop.category === 'food')) {
              bonus += Math.round(prop.price * 0.10);
            }
          }
        });
        if (bonus > 0) {
          p.money += bonus;
          summerMsgs.push('<strong>' + p.name + '</strong>：+' + ns.formatMoney(bonus));
        }
      });
      if (summerMsgs.length > 0 && this._once('summer')) {
        ns.sound.plus();
        this.addLog('🌺 夏本番！観光ラッシュでグルメ・レジャー物件に臨時収入！', 'good');
        await this.showEventModal({
          badge: '🌺 7月の季節イベント',
          title: '夏休み沖縄観光ラッシュ！',
          body: '<p>青い海を求めて観光客が殺到！グルメ＆レジャー物件を持つ社長に臨時収入！</p><div class="event-list">' + summerMsgs.join('<br>') + '</div>',
          buttonText: 'めんそーれ！'
        });
      }
    }

    // 9月：台風接近イベント（50%で発生）
    if (m === 9 && Math.random() < 0.55 && this._once('typhoon')) {
      var lucky = Math.random() < 0.35;
      if (lucky) {
        ns.sound.plus();
        this.addLog('☀️ 台風は沖縄本島を逸れて快晴に！全員に観光ボーナス！', 'good');
        var sunny = Math.round(10 * this._eco()) * 100;
        st.players.forEach(function (p) { p.money += sunny; });
        await this.showEventModal({
          badge: '☀️ 9月の天気ニュース',
          title: '台風が逸れて快晴ボーナス！',
          body: '<p>接近していた台風が進路を変更！観光客が戻り、全社長に <strong>+' + ns.formatMoney(sunny) + '</strong> のボーナス！</p>',
          buttonText: 'ラッキー！'
        });
      } else {
        ns.sound.typhoon();
        var regions = ['南部', '那覇', '中部', '北部', 'やんばる', '宮古', '八重山', '大東', '慶良間・久米'];
        var hitRegion = regions[Math.floor(Math.random() * regions.length)];
        var repair = Math.round(12 * this._eco()) * 100;
        var hitNames = [];
        st.players.forEach(function (p) {
          if (ns.NODE_MAP[p.nodeId].region === hitRegion) {
            p.money -= repair;
            hitNames.push(p.name);
          }
        });
        this.addLog('🌀 沖縄台風接近！【' + hitRegion + 'エリア】にいたバスに暴風対策費が発生！', 'bad');
        await this.showEventModal({
          badge: '🌀 9月の台風ニュース',
          title: '沖縄に台風が接近！',
          body: '<p><strong>' + hitRegion + 'エリア</strong> が暴風域に！</p>' +
            (hitNames.length > 0
              ? '<p>' + hitNames.join('、') + ' は暴風対策費として <strong>' + ns.formatMoney(repair) + '</strong> の出費！</p>'
              : '<p>幸い、どの社長のバスも暴風域の外でした！被害なし！</p>'),
          buttonText: '気をつけよう'
        });
      }
    }

    if (m === 5 && this._once('harii')) await this.playHarii();
    if (m === 6) await this._ireiNoHi();
    if (m === 8 && this._once('eisa')) await this.playEisa();
    if (m === 10 && this._once('tsuna')) await this.playTsunahiki();

    this.updateHUD();
  };

  // ==================== 年度末決算＆グラフ発表 ====================
  OkinawaBusGame.prototype._runAnnualSettlement = async function () {
    ns.sound.settlement();
    var st = this.state;
    var incomes = [];

    st.players.forEach(function (p) {
      var res = ns.calcAnnualIncome(st, p.id);
      p.money += res.total;
      incomes.push({
        player: p,
        income: res.total,
        details: res.details,
        totalAssets: ns.calcTotalAssets(st, p)
      });
    });

    // 来年の景気：みんなの年間収入の平均に合わせて、援助金やできごとの金額を上げる
    var avgInc = incomes.reduce(function (a, r) { return a + r.income; }, 0) / incomes.length, ecoOld = Math.max(1 + (st.year - 1) * 0.6, st.econ || 0);
    st.econ = Math.max(st.econ || 0, 1 + st.year * 0.6, Math.round(avgInc * 0.2 / 300) / 10);
    var ecoRow = st.year < st.totalYears && st.econ > ecoOld ? '<div class="event-list">📈 沖縄の景気が上昇！ 来年の目的地の援助金は、1年目の約<strong>' + st.econ.toFixed(1).replace('.0', '') + '倍</strong>になります。</div>' : '';

    st.assetHistory.push({
      label: st.year + '年目',
      values: st.players.map(function (p) { return ns.calcTotalAssets(st, p); })
    });

    incomes.sort(function (a, b) { return b.totalAssets - a.totalAssets; });
    var last = st.year >= st.totalYears;   // 最後の決算では、順位と総資産を表彰台まで見せない
    if (last) { incomes.sort(function (a, b) { return a.player.id - b.player.id; }); this.addLog('📊 最後の決算が終わった！ 優勝はだれだ…！？', 'goal'); }
    else this.addLog('📊 ' + st.year + '年目の決算発表！現在トップは ' + incomes[0].player.name + '（総資産 ' + ns.formatMoney(incomes[0].totalAssets) + '）！', 'goal');
    this.updateHUD();

    var maxAsset = Math.max(10000, incomes[0].totalAssets);
    var barRows = '';
    incomes.forEach(function (row, idx) {
      var ch = ns.CHARACTERS[row.player.id];
      var pct = Math.max(6, Math.min(100, Math.round((Math.max(0, row.totalAssets) / maxAsset) * 100)));
      barRows += '<div class="settle-row" style="animation-delay:' + ((incomes.length - 1 - idx) * 0.5 + 0.2) + 's">' +
        '<div class="settle-rank">' + (last ? '？' : idx + 1 + '位') + '</div>' +
        '<img src="' + ch.avatar + '" class="mini-portrait" alt="">' +
        '<div class="settle-info">' +
          '<div class="settle-top-line"><strong>' + row.player.name + '</strong>' +
            '<span class="settle-inc">年間収益 ＋' + ns.formatMoney(row.income) + '</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' + (last ? 100 : pct) + '%; background:' + ch.color + ';animation-delay:' + ((incomes.length - 1 - idx) * 0.5 + 0.4) + 's"></div></div>' +
          '<div class="settle-quote">「' + ns.lineOf(row.player, last ? 'near' : row.player.money < 0 ? 'poor' : idx === 0 ? 'top' : idx === 3 ? 'last' : 'plus', st) + '」</div>' +
          '<div class="settle-total">' + (last ? '総資産：<strong>？？？</strong>' : '総資産：<strong>' + ns.formatMoney(row.totalAssets) + '</strong>（現金 ' + ns.formatMoney(row.player.money) + '）') + '</div>' +
        '</div>' +
      '</div>';
    });

    var chartSvg = this._buildAssetChartSvg();

    await this.showEventModal({
      badge: '📊 ' + st.year + '年目 年度末決算！',
      title: last ? '最後の決算！ 優勝はだれだ！？' : st.year + '年目の収益＆総資産ランキング',
      body: '<div class="settle-list">' + barRows + '</div>' + ecoRow +
        (last ? '<p class="quest-talk">このあと、いよいよ結果発表！</p>' : '<h3 class="section-sub">総資産の推移グラフ</h3>' + chartSvg),
      buttonText: st.year >= st.totalYears ? '🏆 最終結果発表へ！' : (st.year + 1) + '年目へ進む！'
    });
  };

  OkinawaBusGame.prototype._buildAssetChartSvg = function () {
    var hist = this.state.assetHistory;
    // 目盛りは「18.3億」のように短く書く
    var shortYen = function (v) { return Math.abs(v) >= 10000 ? (v / 10000).toFixed(Math.abs(v) >= 1000000 ? 0 : 1) + '億' : Math.round(v / 100) * 100 + '万'; };
    if (!hist || hist.length < 2) return '';
    var w = 480, h = 165, padL = 55, padR = 20, padT = 16, padB = 26;
    var maxV = 15000, minV = 0;
    hist.forEach(function (pt) {
      pt.values.forEach(function (v) {
        if (v > maxV) maxV = v;
        if (v < minV) minV = v;
      });
    });
    var range = Math.max(1000, maxV - minV);

    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" class="asset-chart-svg">';
    // グリッド線
    for (var g = 0; g <= 3; g++) {
      var gy = padT + ((h - padT - padB) * g) / 3;
      var val = Math.round(maxV - (range * g) / 3);
      svg += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padR) + '" y2="' + gy + '" stroke="#cfd8dc" stroke-dasharray="3,3"/>';
      svg += '<text x="' + (padL - 6) + '" y="' + (gy + 4) + '" font-size="9.5" fill="#546e7a" text-anchor="end">' + shortYen(val) + '</text>';
    }

    // X軸ラベル
    var step = Math.ceil((hist.length - 1) / 8), few = hist.length <= 12;      // 年数が多いときは、目もりと点をまびく
    for (var x = 0; x < hist.length; x++) {
      if ((hist.length - 1 - x) % step) continue;
      var lx = padL + ((w - padL - padR) * x) / (hist.length - 1);
      svg += '<text x="' + lx + '" y="' + (h - 6) + '" font-size="10" fill="#455a64" text-anchor="middle">' + hist[x].label + '</text>';
    }

    // 各プレイヤーの折れ線
    ns.CHARACTERS.forEach(function (ch, pid) {
      var pts = [];
      for (var i = 0; i < hist.length; i++) {
        var px = padL + ((w - padL - padR) * i) / (hist.length - 1);
        var py = padT + (h - padT - padB) * (1 - (hist[i].values[pid] - minV) / range);
        pts.push(px.toFixed(1) + ',' + py.toFixed(1));
      }
      svg += '<polyline fill="none" stroke="' + ch.color + '" stroke-width="' + (few ? 3 : 2) + '" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '"/>';
      if (few) pts.forEach(function (pt) {
        var c = pt.split(',');
        svg += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="' + ch.color + '" stroke="#fff" stroke-width="1.5"/>';
      });
    });

    svg += '</svg>';
    return svg;
  };

  OkinawaBusGame.prototype._showFinalEnding = async function () {
    this.phase = 'gameover';
    this.state.ended = true;
    ns.sound.goal();
    if (!this.state.watch) try { localStorage.removeItem(SAVE_KEY); } catch (e) {}

    var st = this.state;
    await this._finalAwards();
    var ranking = st.players.map(function (p) {
      var props = 0;
      Object.keys(st.ownership).forEach(function (k) { if (st.ownership[k] === p.id) props++; });
      var monos = ns.STATIONS.filter(function (s) { return ns.isStationMonopolizedBy(st, s.id, p.id); }).length;
      return {
        player: p,
        total: ns.calcTotalAssets(st, p),
        props: props,
        monos: monos
      };
    }).sort(function (a, b) { return b.total - a.total; });

    ns.sound.applause();
    await this._podium(ranking);
    var champ = ranking[0], titles = [];
    if (champ.player.isHuman) this._rec({ wins: 1 });
    ranking.forEach(function (q) {
      if (!q.player.isHuman) return;
      this._rec({ best: q.total });
      titles = titles.concat(this._checkTitles(q.player, { win: q === champ, total: q.total }));
    }, this);
    var rec = this._getRec(), tc = Object.keys(rec.ach).length;
    var titleRow = st.players.some(function (p) { return p.isHuman; }) ? '<div class="event-list">' + (titles.length ? '🎖️ 新しい称号！ <strong>' + titles.map(function (t) { return t[1] + ' ' + t[2]; }).join('、') + '</strong><br>' : '') + 'いまの肩書き：<strong>' + ns.titleRank(tc) + '</strong>（称号 ' + tc + '/' + ns.TITLES.length + '）</div>' : '';
    var rows = '';
    ranking.forEach(function (r, idx) {
      var medal = ['🥇', '🥈', '🥉', '4位'][idx];
      rows += '<div class="ending-row">' +
        '<span class="ending-medal">' + medal + '</span>' +
        '<img src="' + ns.CHARACTERS[r.player.id].avatar + '" class="mini-portrait" alt="">' +
        '<div class="ending-info">' +
          '<strong>' + r.player.name + '</strong>' +
          '<div>総資産: <strong>' + ns.formatMoney(r.total) + '</strong> ／ 物件 ' + r.props + '件（独占 ' + r.monos + '駅） ／ ゴール ' + r.player.goalCount + '回 ／ スタンプ ' + Object.keys(r.player.stamps).length + '</div>' +
        '</div>' +
      '</div>';
    });

    await this.showEventModal({
      badge: '🏆 全' + st.totalYears + '年間 終了！総合結果発表！',
      title: '優勝は【' + champ.player.name + '】！！',
      image: ns.CHARACTERS[champ.player.id].avatar,
      body: '<p class="big-money-gain">最終総資産：' + ns.formatMoney(champ.total) + '！</p>' +
        '<div class="ending-list">' + rows + '</div>' + titleRow +
        st.players.filter(function (p) { return p.isHuman; }).map(function (p) { return this._travelMemory(p); }, this).join('') +
        this._buildAssetChartSvg(),
      buttonText: 'タイトルへ戻る'
    });

    this._returnToTitle();
  };

  // ==================== 各種便利モーダル ====================
  OkinawaBusGame.prototype.openAssetsModal = function () {
    var self = this;
    var st = this.state;
    var html = '<div class="modal-header">' +
        '<div class="modal-badge">📊 資産・物件データ</div>' +
        '<h2>全社長の資産と所有物件</h2>' +
      '</div><div class="modal-body">';

    var secret = this._secret();
    if (secret) html += '<p class="quest-talk">🔥 ラストスパート中！ ライバルの資産は、最後の発表までひみつです。</p>';
    st.players.forEach(function (p) {
      if (secret && !p.isHuman) return;
      var ch = ns.CHARACTERS[p.id];
      var myProps = [];
      Object.keys(st.ownership).forEach(function (pid) {
        if (st.ownership[pid] === p.id) myProps.push(ns.PROPERTY_MAP[pid]);
      });
      var ann = ns.calcAnnualIncome(st, p.id);
      var monoStations = ns.STATIONS.filter(function (s) { return ns.isStationMonopolizedBy(st, s.id, p.id); });

      html += '<div class="asset-block" style="border-left:5px solid ' + ch.color + ';">' +
        '<div class="asset-head">' +
          '<img src="' + ch.avatar + '" class="mini-portrait" alt="">' +
          '<div><strong>' + p.name + '</strong>（総資産 ' + (secret ? '？？？' : ns.formatMoney(ns.calcTotalAssets(st, p))) + '）' +
          '<div class="sub-note">現金: ' + ns.formatMoney(p.money) + ' ／ 年間予定収益: +' + ns.formatMoney(ann.total) +
          ' ／ 独占駅: ' + monoStations.length + '駅</div></div>' +
        '</div>';
      if (myProps.length > 0) {
        html += '<div class="asset-chips">';
        myProps.forEach(function (pr) {
          html += '<span class="asset-chip">' + pr.icon + ' ' + pr.name + '★★★'.slice(0, st.levels[pr.id] || 0) + '（' + pr.stationName.replace(/（.*）/, '') + '）</span>';
        });
        html += '</div>';
      } else {
        html += '<div class="sub-note">まだ物件を所有していません</div>';
      }
      html += '</div>';
    });

    html += '</div><div class="modal-footer"><button class="btn-primary" id="btn-close-assets">閉じる</button></div>';
    this._showRawModal(html);
    document.getElementById('btn-close-assets').addEventListener('click', function () {
      ns.sound.click();
      self._closeModal();
    });
  };

  OkinawaBusGame.prototype._showStationPreviewModal = function (stationNode) {
    var self = this;
    var rows = '';
    stationNode.properties.forEach(function (prop) {
      var owner = self.state.ownership[prop.id];
      var ownBadge = (owner !== undefined && owner !== null)
        ? '<span class="owner-pill" style="background:' + ns.CHARACTERS[owner].color + ';">' + self.state.players[owner].name + '</span>'
        : '<span class="tt-free">未購入</span>';
      rows += '<div class="prop-row">' +
        '<div class="prop-icon">' + prop.icon + '</div>' +
        '<div class="prop-info"><div class="prop-name">' + prop.name + '</div>' +
        '<div class="prop-meta">' + '★★★'.slice(0, self.state.levels[prop.id] || 0) + ' 価格: ' + ns.formatMoney(ns.propValue(self.state, prop)) + ' ／ 収益率: ' + prop.rate + '%</div></div>' +
        '<div class="prop-action">' + ownBadge + '</div>' +
      '</div>';
    });

    var pj = ns.projectAt(stationNode.id), pjo = pj && this.state.ownership[pj.id];
    if (pj) rows += '<div class="prop-row pj-row"><div class="prop-icon">' + pj.icon + '</div><div class="prop-info"><div class="prop-name">🏗️ 夢の大事業「' + pj.name + '」</div><div class="prop-meta">費用: ' + ns.formatMoney(pj.price) + ' ／ 毎年 +' + ns.formatMoney(Math.round(pj.price * pj.rate / 100)) + '</div></div><div class="prop-action">' + (pjo !== undefined ? '<span class="owner-pill" style="background:' + ns.CHARACTERS[pjo].color + ';">' + this.state.players[pjo].name + '</span>' : '<span class="tt-free">まだ夢のまま</span>') + '</div></div>';

    var html = '<div class="modal-header station-header">' +
        '<div class="modal-badge">🚌 バス停情報（閲覧） ・ ' + stationNode.busRoute + '</div>' +
        '<h2>' + stationNode.name + '</h2>' +
        '<p class="station-trivia">' + (stationNode.trivia || '') + '</p>' +
      '</div><div class="modal-body"><div class="prop-list">' + rows + '</div>' + ns.areaHtml(self.state, stationNode, (self.state.players.filter(function (p) { return p.isHuman; })[0] || self.state.players[0]).id) + '</div>' +
      '<div class="modal-footer"><button class="btn-primary" id="btn-close-preview">閉じる</button></div>';

    this._showRawModal(html);
    document.getElementById('btn-close-preview').addEventListener('click', function () {
      ns.sound.click();
      self._closeModal();
    });
  };

  OkinawaBusGame.prototype._openCardOverflowModal = function (player, newCardId) {
    var self = this;
    var newC = ns.CARDS[newCardId];
    return new Promise(function (resolve) {
      var opts = '<button class="choice-btn" data-drop="-1">❌ 新しい【' + newC.name + '】をあきらめる</button>';
      player.cards.forEach(function (cid, i) {
        var c = ns.CARDS[cid];
        opts += '<button class="choice-btn" data-drop="' + i + '">🗑️ ' + c.icon + ' ' + c.name + ' を捨てて入れ替える</button>';
      });
      var html = '<div class="modal-header card-header">' +
          '<div class="modal-badge">🃏 カードがいっぱい（8/8）</div>' +
          '<h2>新しいカード：' + newC.icon + ' ' + newC.name + '</h2>' +
        '</div><div class="modal-body"><p>' + newC.desc + '</p><p>捨てるカードを選んでください：</p><div class="choice-list">' + opts + '</div></div>';
      self._showRawModal(html);
      self.el.modalBox.querySelectorAll('[data-drop]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = parseInt(b.getAttribute('data-drop'), 10);
          if (idx >= 0) {
            player.cards[idx] = newCardId;
            self.addLog('🃏 ' + player.name + 'はカードを入れ替えて【' + newC.name + '】を手に入れた！', 'info');
          }
          self.updateHUD();
          self._closeModal();
          resolve();
        });
      });
    });
  };

  OkinawaBusGame.prototype.showHelpModal = function () {
    var self = this;
    var html = '<div class="modal-header">' +
        '<div class="modal-badge">📖 あそびかたガイド</div>' +
        '<h2>沖縄バス鉄のルール</h2>' +
      '</div><div class="modal-body help-body">' +
        '<h4>🎯 1. 目的地を目指そう！</h4>' +
        '<p>赤いピンの「目的地」にピタリ止まると<strong>援助金</strong>！ バス停は沖縄の島々と奄美、あとから開く本土と海外まで、合わせて' + ns.STATIONS.length + 'か所。遠い<strong>大東諸島</strong>が目的地になると援助金3倍、伝説の<strong>ニライカナイ</strong>は4倍です。</p>' +
        '<h4>🎲 2. 進み方</h4>' +
        '<p>サイコロ（<strong>Space / Enter</strong> でも振れます）のあと、<strong>黄色く光るマス</strong>か、画面下の<strong>行き先ボタン</strong>をクリック。矢印キーで1マスずつも進めます。地図は<strong>ドラッグ</strong>か、カーソルを<strong>画面の端</strong>に置くと動きます。</p>' +
        '<p>マスの種類：🚌 バス停（物件が買える）／🔵 お金がもらえる／🔴 お金が減る／🟡 カードがもらえる／🟢 カード売り場／🟠 イベント／' + ns.icon('cho', 22) + ' 島の記憶</p>' +
        '<p>🟠 <strong>イベント駅</strong>：止まるまで、どれが起きるか分かりません。びっくりのできごと（' + ns.HAPPENINGS.length + '種類。順位が下の社長には巻き返しも！）、ライバルとのサイコロ勝負、宝くじ、クイズの4つです。</p>' +
        '<p>📢 2〜3か月ごとに<strong>月の大ニュース</strong>が起きます。💎<strong>宝船</strong>は、最初に通った社長のもの。目的地にだれも着かない月が続くと、援助金は少しずつ増えます（📈の表示）。</p>' +
        '<h4>✈️⛴️ 3. 飛行機と船</h4>' +
        '<p>✈️の空港から飛行機、⚓の港から船に乗れます。赤い線が<strong>ゆいレール</strong>（那覇空港〜てだこ浦西。実際は19駅ですが、このゲームでは主な7駅）。飛行機は速いけれど<strong>運賃</strong>がかかり、空のマスの半分以上は<strong>マイナス</strong>です。🛣️ 高速道路はずっと近道ですが、入るたびに<strong>総資産の5%</strong>の通行料がかかります（つづけて走っているあいだは1回だけ）。飛行機の運賃は、空のマス1つごとにかかります。空港や港のそばの<strong>案内板</strong>が、それぞれの道の行き先です。船は無料で、釣りや宝箱の<strong>海のできごと</strong>が楽しめます。台風が来た地域は<strong>欠航</strong>します。</p>' +
        '<p>🌏 那覇空港からは<strong>本土・アジア・世界</strong>へも飛べます。沖縄の地図では、本土のほうがわくの中。片道は遠く、目的地にもなりませんが、物件のもうけは大きく、はじめて着くと記念のおみやげがもらえます。帰りは「乗り物」ボタンから、那覇への<strong>直行便</strong>に乗れます。</p>' +
        '<h4>🚕🚝 乗り物ボタン</h4><p>サイコロの代わりに乗れます。<strong>ゆいレール</strong>は🚝の駅にいるとき、好きな駅にぴったり止まれます。<strong>タクシー</strong>は目的地の方へ4〜10マス（目的地の1つ手前まで）。どちらも運賃がかかります。夢の大事業<strong>「沖縄縦断鉄道」</strong>（北谷）を建てると、那覇〜名護の鉄道が開通！ だれでも乗れて、運賃は持ち主に入ります。</p>' +
        '<h4>🏢 4. 物件・独占・増資</h4>' +
        '<p>物件を買うと毎年3月の<strong>決算</strong>で収益が入ります。1か所を全部買うと<strong>独占で収益2倍</strong>、自分の物件に止まると<strong>★増資</strong>で育てられます。</p>' +
        '<p>🗺️ バス停は' + ns.AREAS.length + 'の<strong>地域</strong>に分かれています。地域の全部の駅で1件ずつ買うと、その地域のもうけが<strong>1.5倍</strong>。全部買いしめる<strong>地域独占</strong>なら<strong>2倍</strong>で、駅の独占と合わせて4倍です。</p>' +
        '<p>2年目からは、止まった駅にあるライバルの物件を、価値の2倍で<strong>🤝買収</strong>できます（独占中の駅はだめ）。お金がたまったら、地図の🟠❗が付いた大きな駅で<strong>夢の大事業</strong>（全' + ns.PROJECTS.length + 'こ、早い者勝ち）を建てよう！ 賞金やできごとの金額も、みんなの収入に合わせて毎年上がります。</p>' +
        '<h4>📔 5. スタンプ</h4>' +
        '<p>バス停を通るとスタンプがたまり、10個ごとにごほうび！ <strong>スタンプ帳は、次に遊ぶときにも引き継がれます。</strong>何回かかけて地域を全部そろえても、制覇ボーナスがもらえます。</p>' +
        '<p>🗣️ はじめての駅に止まると、その地域の<strong>しまくとぅば</strong>（島の言葉）を1つ覚えます（全' + ns.KOTOBA.length + '語）。覚えたら、駅でクイズも出ます。スタンプ帳の「しまくとぅば」で見られ、これもずっと残ります。</p>' +
        '<h4>🎊 10年以上のゲーム</h4><p>10〜29年は5年ごと、30年以上は10年ごとに<strong>ふし目</strong>が来ます。みんながよく止まった町が育って物件のもうけが増え、社長は<strong>代がわり</strong>して家訓を1つ選び、新しい時代が始まります。下の順位の社長には、お祝い金も出ます。</p>' +
        '<h4>❗ 6. ご当地イベントと称号</h4>' +
        '<p>地図で🟠❗が付いた名所（' + Object.keys(ns.SPOTS).length + 'か所）にはじめて止まると、2択の出来事が起きます。確実に得をとるか、勝負に出るか！ 条件を満たすと<strong>称号</strong>がもらえて、「スタンプ帳」にずっと残ります。</p>' +
        '<p>📅 <strong>島の行事</strong>もあります。12月の那覇ではNAHAマラソン、1〜3月の慶良間ではクジラ、宮古ではオトーリ。その月に、会場の近く（3マス以内）へ止まると参加できます。今月の行事は、右の「ミッション」に出ます。</p>' +
        '<h4>⚡ 7. 必殺技</h4>' +
        '<p>毎ターンたまるゲージが満タンになると、社長ごとに違う必殺技が使えます。</p>' +
        '<h4>👹 8. キジムナー貧乏神＆キングキジムナー！</h4>' +
        '<p>目的地から一番遠い社長に憑きます。ほかの社長とすれ違ってなすりつけよう。放っておくと<strong>キングキジムナー</strong>に変身！</p>' +
        '<h4>🔥 9. ラストスパート</h4><p>最後の年の1〜3月は、<strong>全員の資産と順位がひみつ</strong>になり、援助金も大幅アップ（1月に1位なら1.5倍、2位2倍、3位2.5倍、4位3倍）。決算の前には、持ち金を賭けた<strong>キングキジムナーとの大勝負</strong>。最後に特別表彰のボーナスもあります。</p>' +
        '<h4>' + ns.icon('cho', 24) + ' 島の記憶</h4><p>グスク（城跡）と御嶽（祈りの場所）、戦後といま、沖縄戦を伝える' + ns.MEM_IDS.length + 'か所です。はじめての所には、<strong>サイコロの目があまっていても止まれます</strong>。1か所で記憶のスタンプが1つ。2つごとにカードがもらえ、3つで福州、6つでホノルル、10でサンビセンテとコロニア・オキナワへの空の便が開きます（沖縄の友好都市・姉妹都市と、ゆかりの町）。</p><h4>✈️ 本土と海外</h4><p>はじめは、沖縄と奄美だけです。本土、アジア、世界への路線は、年月がたつと順に開き、地図にも出てきます。記憶のスタンプを集めると、早く開くこともあります。</p>' +
        '<h4>👀 観戦モード</h4><p>タイトルの「観戦モード」で、COMどうしの勝負を実況つきで見られます。倍速、一時停止（Space）、カメラの切りかえ、優勝予想ができ、途中から「乱入」もできます。</p><h4>🤖 途中でコンピュータにまかせる</h4><p>遊んでいる途中でも、上の「まかせる」を押すと、あとはコンピュータが代わりに進めます。見ているだけで大丈夫です。「自分で続ける」を押せば、いつでも元にもどれます。右下の2つの小さな地図（いま見ている地域と、沖縄県全体）には、🌀台風・📍目的地・4人の場所・👹貧乏神が出ます。</p>' +
        '<h4>⏩ 10. 待ち時間を短く</h4><p>COMの番に<strong>Space</strong>か「早送り」ボタンを押すと、自分の番まで一気に進みます。上の「速度」で「COMだけ早送り」にすれば、いつも早送りです。</p>' +
        '<p class="sub-note">地図データ：国土地理院（標高タイル・全国最新写真）を加工して作成。本土と世界の陸地：Natural Earth。場所の位置の一部：© OpenStreetMap contributors。島の位置と縮尺は実際どおり、形は見やすいように少しなめらかにしています（混み合う所のバス停は少しずらしています。わくの中の本土・アジア・世界は縮尺がちがいます）。企業・店舗名はゲーム用のもじりです。物件価格・収益・運行内容は架空で、実在の企業とは関係ありません。</p>' +
      '</div><div class="modal-footer"><button class="btn-primary" id="btn-close-help">わかった！</button></div>';
    this._showRawModal(html);
    document.getElementById('btn-close-help').addEventListener('click', function () {
      ns.sound.click();
      self._closeModal();
    });
  };

  OkinawaBusGame.prototype.confirmReturnToTitle = function () {
    var self = this;
    var html = '<div class="modal-header"><h2>タイトル画面に戻りますか？</h2></div>' +
      '<div class="modal-body"><p>現在の進行状況は自動でセーブされています。あとから「つづきから遊ぶ」で再開できます。</p></div>' +
      '<div class="modal-footer">' +
        '<button class="btn-secondary" id="btn-stay">ゲームを続ける</button>' +
        '<button class="btn-danger" id="btn-go-title">タイトルへ戻る</button>' +
      '</div>';
    this._showRawModal(html);
    document.getElementById('btn-stay').addEventListener('click', function () { self._closeModal(); });
    document.getElementById('btn-go-title').addEventListener('click', function () {
      // COMの番の途中でも裏で進み続けないよう、画面ごと開き直す（セーブは毎ターンの始めに済んでいる）
      location.reload();
    });
  };

  OkinawaBusGame.prototype._returnToTitle = function () {
    ns.sound.stopBgm();
    ns.sound.offsets = {};
    this.phase = 'title';
    this.el.gameScreen.style.display = 'none';
    this.el.titleScreen.style.display = 'flex';
    this._checkSavedGame();
  };

  OkinawaBusGame.prototype.showEventModal = function (opts) {
    var self = this;
    return new Promise(function (resolve) {
      var imgHtml = '';
      if (opts.image) {
        imgHtml = '<div class="modal-img-wrap">' +
          '<img src="' + opts.image + '" class="' + (opts.wideImage ? 'modal-hero-img' : 'modal-portrait-img') + '" alt="">' +
        '</div>';
      }
      var html = '<div class="modal-header">' +
          (opts.badge ? '<div class="modal-badge">' + opts.badge + '</div>' : '') +
          '<h2>' + opts.title + '</h2>' +
        '</div>' +
        '<div class="modal-body">' + imgHtml + opts.body + '</div>' +
        '<div class="modal-footer"><button class="btn-primary" id="btn-event-ok">' + (opts.buttonText || 'OK') + '</button></div>';
      self._showRawModal(html);
      document.getElementById('btn-event-ok').addEventListener('click', function () {
        ns.sound.click();
        self._closeModal();
        resolve();
      });
    });
  };

  OkinawaBusGame.prototype._askChoiceModal = function (title, subtitle, choices) {
    var self = this;
    return new Promise(function (resolve) {
      var btns = '';
      choices.forEach(function (ch, i) {
        btns += '<button class="choice-btn" data-choice-i="' + i + '">' + ch.label + '</button>';
      });
      var html = '<div class="modal-header card-header"><h2>' + title + '</h2></div>' +
        '<div class="modal-body"><p>' + subtitle + '</p><div class="choice-list">' + btns + '</div></div>' +
        '<div class="modal-footer"><button class="btn-secondary" id="btn-choice-cancel">やめる</button></div>';
      self._showRawModal(html);

      self.el.modalBox.querySelectorAll('[data-choice-i]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = parseInt(b.getAttribute('data-choice-i'), 10);
          ns.sound.click();
          self._closeModal();
          resolve(choices[i].value);
        });
      });
      document.getElementById('btn-choice-cancel').addEventListener('click', function () {
        ns.sound.click();
        self._closeModal();
        resolve(null);
      });
    });
  };

  OkinawaBusGame.prototype._showRawModal = function (html) {
    this.el.modalBox.innerHTML = html;
    this.el.modalBackdrop.classList.add('open');
  };

  OkinawaBusGame.prototype._closeModal = function () {
    this.el.modalBackdrop.classList.remove('open');
  };

  ns.Game = OkinawaBusGame;

  window.addEventListener('DOMContentLoaded', function () {
    ns.game = new OkinawaBusGame();
  });
})(window.OkinawaBusTetsu);
