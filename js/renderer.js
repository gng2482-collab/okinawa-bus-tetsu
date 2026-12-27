// 沖縄バス鉄 - 高精細Canvas沖縄マップ・バスコマ・エフェクト描画エンジン
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  function MapRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    // カメラ状態（ワールド座標の中心点とズーム倍率）
    this.camX = ns.NODE_MAP.naha_bt.x;
    this.camY = ns.NODE_MAP.naha_bt.y;
    this.zoom = 0.92;
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.targetZoom = this.zoom;

    // ドラッグ＆ホバー状態
    this.isDragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.camStartX = 0;
    this.camStartY = 0;
    this.hoveredNodeId = null;

    // 描画用インタラクション状態（game.jsから更新）
    this.gameState = null;
    this.nextStepNodeIds = [];     // 1歩進める隣接候補
    this.reachableNodeIds = [];    // 残り歩数で最終到達可能なマス
    this.previewPath = [];         // ホバー中のプレビュー経路
    this.onNodeClick = null;       // ノードクリックコールバック
    this.onNodeHover = null;       // ノードホバーコールバック

    // アニメーション用
    this.animTime = 0;
    this.floatingTexts = [];
    this.particles = [];
    this.busVisualPos = {}; // playerId -> {x, y} スムーズ補間用
    this.moves = {};        // playerId -> 走行中の線上アニメーション
    this.bubbles = {};      // playerId -> 吹き出し
    this.tiles = {};        // 地図画像（見えた分だけ読み込む）
    this.overview = new Image();
    this.overview.src = 'assets/map/overview.jpg';
    this._initAmbient();

    // 画像キャッシュ
    this.images = {};
    this._loadImages();
    this._bindEvents();
    this.resize();
  }

  MapRenderer.prototype._loadImages = function () {
    var sources = {
      char_0: 'assets/char_shisa.jpg',
      char_1: 'assets/char_kuina.jpg',
      char_2: 'assets/char_jinbei.jpg',
      char_3: 'assets/char_umigame.jpg',
      binbougami: 'assets/binbougami.jpg',
      king_typhoon: 'assets/king_typhoon.jpg'
    };
    var self = this;
    Object.keys(sources).forEach(function (key) {
      var img = new Image();
      img.src = sources[key];
      self.images[key] = img;
    });
  };

  MapRenderer.prototype.resize = function () {
    var parent = this.canvas.parentElement;
    if (!parent) return;
    var rect = parent.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(300, Math.floor(rect.width));
    this.viewH = Math.max(300, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.canvas.style.width = this.viewW + 'px';
    this.canvas.style.height = this.viewH + 'px';
    this.dpr = dpr;
  };

  MapRenderer.prototype.screenToWorld = function (sx, sy) {
    return {
      x: (sx - this.viewW / 2) / this.zoom + this.camX,
      y: (sy - this.viewH / 2) / this.zoom + this.camY
    };
  };

  MapRenderer.prototype.worldToScreen = function (wx, wy) {
    return {
      x: (wx - this.camX) * this.zoom + this.viewW / 2,
      y: (wy - this.camY) * this.zoom + this.viewH / 2
    };
  };

  MapRenderer.prototype.focusOn = function (wx, wy, zoom) {
    if (this.lockCam && !document.querySelector('.stagefx')) return; // 観戦で「全体」や「この社長を追う」を選んでいるとき
    this.targetCamX = wx;
    this.targetCamY = wy;
    if (zoom !== undefined) {
      this.targetZoom = Math.max(this.minZoom(), Math.min(1.8, zoom));
    }
  };

  MapRenderer.prototype.focusNode = function (nodeId, zoom) {
    var node = ns.NODE_MAP[nodeId];
    if (!node) return;
    this.focusOn(node.x, node.y, zoom);
  };

  MapRenderer.prototype.minZoom = function () {
    return Math.min(this.viewW / ns.WORLD_WIDTH, this.viewH / ns.WORLD_HEIGHT) * 0.98;
  };

  MapRenderer.prototype.fitWholeIsland = function () {
    this.focusOn(ns.WORLD_WIDTH / 2, ns.WORLD_HEIGHT / 2, this.minZoom());
  };

  // 2地点が両方おさまるように引く
  MapRenderer.prototype.fitPoints = function (a, b, maxZoom) {
    var z = Math.min((this.viewW - 260) / (Math.abs(a.x - b.x) + 1), (this.viewH - 300) / (Math.abs(a.y - b.y) + 1), maxZoom || 0.9);
    this.focusOn((a.x + b.x) / 2, (a.y + b.y) / 2, z);
  };

  // いまいるマスと、次に進めるマスが全部見えるように引く
  MapRenderer.prototype.fitNodes = function (ids) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    ids.forEach(function (id) { var n = ns.NODE_MAP[id]; x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); });
    this.fitPoints({ x: x0, y: y0 }, { x: x1, y: y1 }, 0.92);
  };

  // マスからマスへ、線に沿って走らせる（bus / ship / plane）
  MapRenderer.prototype.moveAlong = function (playerId, fromId, toId, ms) {
    var e = ns.getEdge(fromId, toId), self = this;
    if (!e) return Promise.resolve();
    var cum = [0];
    for (var i = 1; i < e.path.length; i++) cum.push(cum[i - 1] + Math.hypot(e.path[i][0] - e.path[i - 1][0], e.path[i][1] - e.path[i - 1][1]));
    return new Promise(function (resolve) {
      self.moves[playerId] = { path: e.path, cum: cum, kind: self.rideKind && e.kind !== 'sea' && e.kind !== 'air' ? self.rideKind : e.kind, t0: performance.now(), ms: ms };
      // 画面が裏に回って描画が止まっても、ゲームは進むようにタイマーで終える
      setTimeout(function () { delete self.moves[playerId]; var n = ns.NODE_MAP[toId]; self.busVisualPos[playerId] = { x: n.x, y: n.y, dir: (self.busVisualPos[playerId] || {}).dir }; resolve(); }, ms);
    });
  };

  MapRenderer.prototype.say = function (playerId, text, ms) {
    this.bubbles[playerId] = { text: text, until: performance.now() + (ms || 2600) };
  };

  MapRenderer.prototype.zoomBy = function (factor) {
    this.targetZoom = Math.max(this.minZoom(), Math.min(1.8, this.targetZoom * factor));
  };

  MapRenderer.prototype.addFloatingText = function (wx, wy, text, color) {
    this.floatingTexts.push({
      x: wx,
      y: wy - 20,
      text: text,
      color: color || '#ffffff',
      life: 1.0
    });
  };

  MapRenderer.prototype.addConfetti = function (wx, wy, count) {
    var colors = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab', '#ffffff'];
    var n = count || 45;
    for (var i = 0; i < n; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 1.5 + Math.random() * 5;
      this.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1.0
      });
    }
  };

  MapRenderer.prototype._findNodeAt = function (wx, wy) {
    var best = null;
    var k = Math.max(1, 0.42 / this.zoom);
    var bestDist = 34 * k;
    for (var i = 0; i < ns.NODES.length; i++) {
      var n = ns.NODES[i];
      if (this.zoom < 0.16 && this.reachableNodeIds.indexOf(n.id) === -1 && this.nextStepNodeIds.indexOf(n.id) === -1) continue;
      var hitR = (n.type === 'station' ? 32 : 24) * k;
      var dx = n.x - wx;
      var dy = n.y - wy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d <= hitR && d < bestDist) {
        best = n;
        bestDist = d;
      }
    }
    return best;
  };

  MapRenderer.prototype._bindEvents = function () {
    var self = this;
    var c = this.canvas;

    c.addEventListener('mousedown', function (e) {
      self.isDragging = true;
      self.dragMoved = false;
      self.dragStartX = e.clientX;
      self.dragStartY = e.clientY;
      self.camStartX = self.targetCamX;
      self.camStartY = self.targetCamY;
    });

    window.addEventListener('mousemove', function (e) {
      var rect = c.getBoundingClientRect();
      var sx = e.clientX - rect.left;
      var sy = e.clientY - rect.top;
      // ボタンや案内の上では動かさない
      self.mouse = { x: sx, y: sy, on: e.target === c };

      if (self.isDragging) {
        var dx = e.clientX - self.dragStartX;
        var dy = e.clientY - self.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
          self.dragMoved = true;
        }
        self.targetCamX = Math.max(80, Math.min(ns.WORLD_WIDTH - 80, self.camStartX - dx / self.zoom));
        self.targetCamY = Math.max(80, Math.min(ns.WORLD_HEIGHT - 80, self.camStartY - dy / self.zoom));
        self.camX = self.targetCamX;
        self.camY = self.targetCamY;
        return;
      }

      if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
        var w = self.screenToWorld(sx, sy);
        var hit = self._findNodeAt(w.x, w.y);
        var newId = hit ? hit.id : null;
        if (newId !== self.hoveredNodeId) {
          self.hoveredNodeId = newId;
          if (self.onNodeHover) self.onNodeHover(hit, e.clientX, e.clientY);
        } else if (hit && self.onNodeHover) {
          self.onNodeHover(hit, e.clientX, e.clientY);
        }
        c.style.cursor = hit ? 'pointer' : 'grab';
      }
    });

    document.addEventListener('mouseleave', function () { self.mouse = null; });
    window.addEventListener('blur', function () { self.mouse = null; });

    window.addEventListener('mouseup', function (e) {
      if (!self.isDragging) return;
      self.isDragging = false;
      if (!self.dragMoved) {
        var rect = c.getBoundingClientRect();
        var sx = e.clientX - rect.left;
        var sy = e.clientY - rect.top;
        if (sx >= 0 && sy >= 0 && sx <= rect.width && sy <= rect.height) {
          var w = self.screenToWorld(sx, sy);
          var hit = self._findNodeAt(w.x, w.y);
          if (hit && self.onNodeClick) {
            self.onNodeClick(hit);
          }
        }
      }
    });

    c.addEventListener('wheel', function (e) {
      e.preventDefault();
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      var rect = c.getBoundingClientRect(), old = self.targetZoom;
      self.zoomBy(factor);
      var ox = e.clientX - rect.left - self.viewW / 2, oy = e.clientY - rect.top - self.viewH / 2;
      self.targetCamX += ox / old - ox / self.targetZoom;
      self.targetCamY += oy / old - oy / self.targetZoom;
    }, { passive: false });

    // タッチ操作対応（iPad/トラックパッド等）
    var lastTouch = null;
    c.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY, moved: false };
        self.camStartX = self.targetCamX;
        self.camStartY = self.targetCamY;
      }
    }, { passive: true });
    c.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2) {
        var pd = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (self._pinch) self.zoomBy(pd / self._pinch);
        self._pinch = pd;
        lastTouch = null;
        return;
      }
      if (e.touches.length === 1 && lastTouch) {
        var dx = e.touches[0].clientX - lastTouch.x;
        var dy = e.touches[0].clientY - lastTouch.y;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) lastTouch.moved = true;
        self.targetCamX = Math.max(80, Math.min(ns.WORLD_WIDTH - 80, self.camStartX - dx / self.zoom));
        self.targetCamY = Math.max(80, Math.min(ns.WORLD_HEIGHT - 80, self.camStartY - dy / self.zoom));
        self.camX = self.targetCamX;
        self.camY = self.targetCamY;
      }
    }, { passive: true });
    c.addEventListener('touchend', function (e) {
      // このあとブラウザが送る「マウスのまね」を止める（同じマスを2回押したことになる・端スクロールが続くのを防ぐ）
      if (e.cancelable) e.preventDefault();
      self.mouse = null;
      self._pinch = 0;
      if (lastTouch && !lastTouch.moved && e.changedTouches.length === 1) {
        var rect = c.getBoundingClientRect();
        var sx = e.changedTouches[0].clientX - rect.left;
        var sy = e.changedTouches[0].clientY - rect.top;
        var w = self.screenToWorld(sx, sy);
        var hit = self._findNodeAt(w.x, w.y);
        if (hit && self.onNodeClick) self.onNodeClick(hit);
      }
      lastTouch = null;
    });

    window.addEventListener('resize', function () {
      self.resize();
    });
  };

  // カーソルを地図の端に近づけると、その方向へ自動で動く。端に近いほど速い
  var EDGE_PX = 46;
  MapRenderer.prototype._edgeScroll = function () {
    var m = this.mouse, now = performance.now(), dt = Math.min(50, now - (this._edgeT || now));
    this._edgeT = now;
    var dx = 0, dy = 0;
    if (m && m.on && !this.isDragging && !Object.keys(this.moves).length && (!this.canEdgeScroll || this.canEdgeScroll())) {
      var f = function (v, size) { return v < EDGE_PX ? -(1 - v / EDGE_PX) : v > size - EDGE_PX ? 1 - (size - v) / EDGE_PX : 0; };
      dx = f(m.x, this.viewW); dy = f(m.y, this.viewH);
    }
    if (!dx && !dy) { this._edgeWait = 0; this.edgeDir = null; return; }
    // 通りすがりで動かないよう、少しとどまってから
    this._edgeWait = (this._edgeWait || 0) + dt;
    this.edgeDir = [dx, dy];
    if (this._edgeWait < 160) return;
    var sp = 1.25 * dt / this.zoom * Math.min(1, (this._edgeWait - 160) / 350);
    this.targetCamX += dx * sp; this.targetCamY += dy * sp;
    this.camX += dx * sp; this.camY += dy * sp;
  };
  // 動いている方向を、画面の端の光る帯と矢印で示す
  MapRenderer.prototype._drawEdgeGlow = function (ctx, w, h) {
    var d = this.edgeDir;
    if (!d) return;
    ctx.save();
    ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [[d[0] < 0, 0, 0, 46, h, 0, 0, 46, 0, '◀', 20, h / 2], [d[0] > 0, w - 46, 0, 46, h, w, 0, w - 46, 0, '▶', w - 20, h / 2], [d[1] < 0, 0, 0, w, 46, 0, 0, 0, 46, '▲', w / 2, 20], [d[1] > 0, 0, h - 46, w, 46, 0, h, 0, h - 46, '▼', w / 2, h - 20]].forEach(function (a) {
      if (!a[0]) return;
      var g = ctx.createLinearGradient(a[5], a[6], a[7], a[8]);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(a[1], a[2], a[3], a[4]);
      ctx.fillStyle = 'rgba(2,60,110,0.75)'; ctx.fillText(a[9], a[10], a[11]);
    });
    ctx.restore();
  };

  MapRenderer.prototype.startLoop = function () {
    var self = this;
    function tick() {
      self.animTime += 0.016;
      self._update();
      self._draw();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  MapRenderer.prototype._update = function () {
    this._edgeScroll();
    // 地図の外を映しすぎないようにする
    var mx = Math.min(ns.WORLD_WIDTH / 2, this.viewW / 2 / this.targetZoom), my = Math.min(ns.WORLD_HEIGHT / 2, this.viewH / 2 / this.targetZoom);
    this.targetCamX = Math.max(mx, Math.min(ns.WORLD_WIDTH - mx, this.targetCamX));
    this.targetCamY = Math.max(my, Math.min(ns.WORLD_HEIGHT - my, this.targetCamY));
    // スムーズカメラ補間
    if (!this.isDragging) {
      this.camX += (this.targetCamX - this.camX) * 0.12;
      this.camY += (this.targetCamY - this.camY) * 0.12;
    }
    this.zoom += (this.targetZoom - this.zoom) * 0.14;

    // バス位置のスムーズ補間
    if (this.gameState && this.gameState.players) {
      for (var i = 0; i < this.gameState.players.length; i++) {
        var p = this.gameState.players[i];
        var node = ns.NODE_MAP[p.nodeId];
        if (!node) continue;
        var mv = this.moves[p.id];
        if (mv) {
          var k = Math.min(1, (performance.now() - mv.t0) / mv.ms);
          if (mv.kind === 'air') k = k * k * (3 - 2 * k);
          var L = mv.cum[mv.cum.length - 1] * k, q = 1;
          while (q < mv.cum.length - 1 && mv.cum[q] < L) q++;
          var A = mv.path[q - 1], B = mv.path[q], f = (L - mv.cum[q - 1]) / (mv.cum[q] - mv.cum[q - 1] || 1);
          var ob = this.busVisualPos[p.id] || {};
          this.busVisualPos[p.id] = {
            x: A[0] + (B[0] - A[0]) * f, y: A[1] + (B[1] - A[1]) * f, kind: mv.kind,
            dir: Math.abs(B[0] - A[0]) > 1 ? (B[0] < A[0] ? -1 : 1) : ob.dir, alt: mv.kind === 'air' ? Math.sin(Math.PI * k) : 0,
            ang: Math.atan2(B[1] - A[1], B[0] - A[0])
          };
          if (p.id === this.gameState.currentPlayerIndex && !this.lockCam) { this.targetCamX = this.busVisualPos[p.id].x; this.targetCamY = this.busVisualPos[p.id].y; }
          if (mv.kind !== 'air' && Math.random() < 0.3) this.particles.push({ x: this.busVisualPos[p.id].x, y: this.busVisualPos[p.id].y, vx: (Math.random() - .5), vy: -0.4, size: 5, color: mv.kind === 'sea' || mv.kind === 'cow' ? '#ffffff' : '#d7ccc8', rot: 0, vrot: 0, life: 0.5 });
          continue;
        }
        if (!this.busVisualPos[p.id]) {
          this.busVisualPos[p.id] = { x: node.x, y: node.y };
        } else {
          this.busVisualPos[p.id].kind = null; this.busVisualPos[p.id].alt = 0;
          this.busVisualPos[p.id].x += (node.x - this.busVisualPos[p.id].x) * 0.25;
          this.busVisualPos[p.id].y += (node.y - this.busVisualPos[p.id].y) * 0.25;
        }
      }
    }

    // フローティングテキスト更新
    for (var j = this.floatingTexts.length - 1; j >= 0; j--) {
      var ft = this.floatingTexts[j];
      ft.y -= 0.55 * this.markScale();
      ft.life -= 0.0085;
      if (ft.life <= 0) this.floatingTexts.splice(j, 1);
    }

    // 紙吹雪パーティクル更新
    for (var k = this.particles.length - 1; k >= 0; k--) {
      var pt = this.particles[k];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.12;
      pt.rot += pt.vrot;
      pt.life -= 0.012;
      if (pt.life <= 0) this.particles.splice(k, 1);
    }
  };

  // 引いたときにマスやコマが小さくなりすぎないようにする倍率
  MapRenderer.prototype.nodeScale = function () {
    return Math.max(1, Math.min(2.4, 0.42 / this.zoom));
  };
  // コマや目印は、どれだけ引いても画面上で同じ大きさに見せる
  MapRenderer.prototype.markScale = function () {
    return Math.max(1, 0.88 / this.zoom);
  };

  MapRenderer.prototype._initAmbient = function () {
    // 雲の絵を1枚つくって使い回す
    var c = document.createElement('canvas');
    c.width = 420; c.height = 240;
    var g = c.getContext('2d');
    for (var i = 0; i < 90; i++) {
      var th = Math.random() * 6.28, q = Math.sqrt(Math.random());
      var x = 210 + Math.cos(th) * q * 140, y = 125 + Math.sin(th) * q * 42 - (1 - q) * 18, rr = 26 + (1 - q) * 46;
      var gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 420, 240);
    }
    this.cloudSprite = c;
    this.clouds = [];
    for (var j = 0; j < 9; j++) this.clouds.push({ x: Math.random() * 5200, y: Math.random() * 3200, s: 0.8 + Math.random() * 1.6, v: 7 + Math.random() * 9 });
    // 海の生きもの（見た目だけ）
    this.animals = [];
    [['🐋', 26.24, 127.42], ['🐋', 26.10, 127.32], ['🐬', 26.40, 127.35], ['🐬', 26.30, 127.02], ['🐢', 26.23, 127.33], ['🐢', 24.37, 124.02], ['🐠', 24.35, 124.10], ['🐡', 24.49, 124.10], ['🦈', 26.70, 127.72], ['🐬', 26.02, 128.6],
     ['🐋', 25.95, 129.6], ['🐬', 26.25, 129.2], ['🐋', 26.0, 130.6], ['🐬', 24.93, 125.33], ['🐢', 24.72, 125.20], ['🦈', 24.42, 123.35], ['🐬', 24.20, 124.0], ['🐋', 25.6, 126.4], ['🐬', 26.9, 127.85], ['🐢', 26.33, 127.98], ['🐠', 26.52, 127.84]].forEach(function (a, i) {
      var q = ns.ll(a[1], a[2]);
      this.animals.push({ e: a[0], x: q.x, y: q.y, p: i * 1.7 });
    }, this);
  };

  MapRenderer.prototype._draw = function () {
    var ctx = this.ctx, w = this.viewW, h = this.viewH, t = this.animTime;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = '#1690d2';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);
    var hw = w / 2 / this.zoom, hh = h / 2 / this.zoom, m = 90 * this.markScale();
    this.view = { x0: this.camX - hw - m, x1: this.camX + hw + m, y0: this.camY - hh - m, y1: this.camY + hh + m };

    this._drawTiles(ctx);
    this._drawOceanLife(ctx, t);
    this._drawRegionLabels(ctx);
    this._drawEdges(ctx, t);
    this._drawLandmarks(ctx, t);
    if (this.previewPath && this.previewPath.length > 1) this._drawPreview(ctx);
    this._drawNodes(ctx, t);
    if (this.gameState && this.gameState.destinationId) this._drawDestinationPin(ctx, this.gameState.destinationId, t);
    if (this.gameState && this.gameState.players) {
      this._drawSpotMarks(ctx, t);
      this._drawQuestMark(ctx, t);
      this._drawTyphoon(ctx, t);
      this._drawPlayers(ctx, t);
    }
    this._drawClouds(ctx, t);
    this._drawEffects(ctx);
    ctx.restore();

    this._drawWeatherOverlay(ctx, w, h, t);
    this._drawTyphoonNote(ctx, w);
    this._drawDestinationArrow(ctx, w, h, t);
    this._drawEdgeGlow(ctx, w, h);
    ctx.restore();
    if ((this._mmTick = (this._mmTick || 0) + 1) % 6 === 0) this._drawMinimap();
  };

  MapRenderer.prototype._drawTiles = function (ctx) {
    var G = ns.MAPGEO, ts = G.T / G.S, V = this.view;
    if (this.overview.naturalWidth) ctx.drawImage(this.overview, 0, 0, ns.WORLD_WIDTH, ns.WORLD_HEIGHT);
    if (this.zoom * this.dpr < 0.12) return;
    if (!this._has) { this._has = {}; G.tiles.forEach(function (k) { this._has[k] = 1; }, this); }
    for (var ty = Math.max(0, Math.floor(V.y0 / ts)); ty * ts < V.y1; ty++) {
      for (var tx = Math.max(0, Math.floor(V.x0 / ts)); tx * ts < V.x1; tx++) {
        var k = tx + '_' + ty, im = this.tiles[k];
        if (!this._has[k]) continue;
        if (!im) { im = this.tiles[k] = new Image(); im.src = 'assets/map/t_' + k + '.jpg'; }
        // つなぎ目に線が出ないよう、ほんの少し重ねる
        if (im.complete && im.naturalWidth) ctx.drawImage(im, tx * ts, ty * ts, im.naturalWidth / G.S + 0.6, im.naturalHeight / G.S + 0.6);
      }
    }
  };

  MapRenderer.prototype._drawOceanLife = function (ctx, t) {
    var V = this.view;
    if (this.zoom > 0.3) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var gy = Math.floor(V.y0 / 150) * 150; gy < V.y1; gy += 150) {
        for (var gx = Math.floor(V.x0 / 240) * 240; gx < V.x1; gx += 240) {
          var ox = gx + ((gy / 150) & 1) * 110 + Math.sin(t * 1.2 + gy * 0.02) * 14, oy = gy + Math.cos(t + gx * 0.01) * 5;
          var c = ns.MAPGEO && this._isLand(ox + 25, oy);
          if (c) continue;
          ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + 13, oy - 6, ox + 26, oy); ctx.quadraticCurveTo(ox + 39, oy + 6, ox + 52, oy);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.textAlign = 'center';
    this.animals.forEach(function (a) {
      if (a.x < V.x0 || a.x > V.x1 || a.y < V.y0 || a.y > V.y1) return;
      var ph = (t * 0.35 + a.p) % 6;
      if (ph > 3) return;
      ctx.globalAlpha = Math.sin(ph / 3 * Math.PI) * 0.95;
      ctx.font = '44px sans-serif';
      ctx.fillText(a.e, a.x + ph * 34, a.y - Math.sin(ph / 3 * Math.PI) * 26);
    });
    ctx.restore();
  };

  // 名所のイラスト（ポップな飾り）。バス停の近くの空いた場所に置く
  var MARKS = { shuri: '🏯', churaumi: '🐋', chatan: '🎡', okinawa_world: '🐍', kin: '🌮', hedo_misaki: '🐦', higashi_village: '🍍', ogimi: '🍋', nago_pine: '🍍', junglia: '🦖', zanpa: '🗼', kouri_island: '💖', koza: '🎸', itoman_bt: '🐟',
    kodomo: '🦁', busena: '🐠', tsuken: '🥕', ie_yuri: '🌼', ie_tacchu: '⛰️', nento: '🌲', izena_port: '👑', kudaka: '⛩️', aka: '🦌', zamami: '🐳', tonaki: '🏘️', aguni: '🧂', kume_port: '🦐', mdaito: '🎋', kdaito: '⛏️', hirara: '🥭', hennazaki: '🗼',
    maehama: '🏖️', ueno: '🏰', ogami: '🐙', tarama: '🐐', kabira: '🚤', hirakubo: '🐎', euglena: '🐂', taketomi: '🐃', kuroshima: '🐄', kohama: '🌺', yubu: '🦋', uehara: '🐱', hateruma: '🌟', kubura: '🌞', agarizaki: '🐴', yaedake: '🌸', ginowan: '⚾\uFE0F', gushikawa: '🐂', sea_nirai: '🌈', sea_iseki: '🗿', sea_yabiji: '🐚', sea_manta: '🐡', ojima: '🍤', bios: '🛶', p_yanbaru_cross: '🌳', c_gesashi: '🌿', oku: '🍃' };
  Object.keys(ns.MARKS2).forEach(function (id) { MARKS[id] = MARKS[id] || ns.MARKS2[id]; });
  MapRenderer.prototype._drawLandmarks = function (ctx, t) {
    var V = this.view, self = this;
    if (!this._marks) {
      // 線路と他のマスからいちばん離れた方向を選んで置く
      var pts = ns.NODES.map(function (n) { return [n.x, n.y]; });
      Object.keys(ns.EDGE).forEach(function (k) { if (ns.EDGE[k].kind !== 'air') ns.EDGE[k].path.forEach(function (p) { pts.push(p); }); });
      this._marks = Object.keys(MARKS).map(function (id, i) {
        var n = ns.NODE_MAP[id], best = null, near = pts.filter(function (p) { return Math.abs(p[0] - n.x) < 130 && Math.abs(p[1] - n.y) < 130; });
        for (var a = 0; a < 16; a++) {
          var x = n.x + Math.cos(a * Math.PI / 8) * 62, y = n.y + Math.sin(a * Math.PI / 8) * 62, m = 60;
          near.forEach(function (p) { m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); });
          m -= Math.abs(Math.sin(a * Math.PI / 8)) * 8;
          if (!best || m > best.m) best = { x: x, y: y, m: m, e: MARKS[id], p: i, s: Math.max(0.55, Math.min(1, (m + 4) / 40)) };
        }
        pts.push([best.x, best.y]);
        return best;
      });
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var size = 40 * Math.max(1, Math.min(2.6, 0.36 / this.zoom));
    var size0 = size;
    this._marks.forEach(function (m) {
      size = size0 * m.s;
      if (m.x < V.x0 || m.x > V.x1 || m.y < V.y0 || m.y > V.y1 || self.zoom < 0.2) return;
      ctx.save();
      ctx.font = size + 'px sans-serif';
      ctx.fillStyle = 'rgba(0,30,20,0.22)';
      ctx.beginPath(); ctx.ellipse(m.x, m.y + size * 0.46, size * 0.4, size * 0.12, 0, 0, 7); ctx.fill();
      ctx.translate(m.x, m.y + size * 0.4);
      ctx.rotate(Math.sin(t * 1.8 + m.p) * 0.07);
      ctx.fillStyle = '#000';
      ctx.fillText(m.e, 0, -size * 0.4);
      ctx.restore();
    });
    ctx.restore();
  };

  // 島の近くかどうかのおおまかな判定（波の線を陸に描かないため）
  MapRenderer.prototype._isLand = function (x, y) {
    if (!this._grid) {
      this._grid = {};
      var g = this._grid;
      Object.keys(ns.EDGE).forEach(function (k) {
        var e = ns.EDGE[k];
        if (e.kind === 'air' || e.kind === 'sea') return;
        e.path.forEach(function (p) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) g[(Math.floor(p[0] / 120) + a) + '_' + (Math.floor(p[1] / 120) + b)] = 1; });
      });
    }
    return this._grid[Math.floor(x / 120) + '_' + Math.floor(y / 120)];
  };

  MapRenderer.prototype._drawClouds = function (ctx, t) {
    if (this.zoom > 1.25 || this.zoom < 0.2) return;
    var V = this.view, mod = function (a, n) { return ((a % n) + n) % n; };
    ctx.save();
    ctx.globalAlpha = 0.28;
    for (var i = 0; i < this.clouds.length; i++) {
      var c = this.clouds[i], x = V.x0 - 700 + mod(c.x + t * c.v - V.x0, 5200), y = V.y0 - 400 + mod(c.y - V.y0, 3200);
      ctx.drawImage(this.cloudSprite, x, y, 420 * c.s, 240 * c.s);
    }
    ctx.restore();
  };

  // 地域ごとの中心（台風・地名の表示に使う）
  ns.REGION_CENTER = {};
  ns.NODES.forEach(function (n) {
    if (n.region === '海の上' || n.region === '空の上') return;
    var c = ns.REGION_CENTER[n.region] = ns.REGION_CENTER[n.region] || { x: 0, y: 0, n: 0 };
    c.x += n.x; c.y += n.y; c.n++;
  });
  Object.keys(ns.REGION_CENTER).forEach(function (k) { var c = ns.REGION_CENTER[k]; c.x /= c.n; c.y /= c.n; });

  MapRenderer.prototype._drawTyphoon = function (ctx, t) {
    var ty = this.gameState.typhoon;
    if (!ty) return;
    var c = ns.REGION_CENTER[ty.region], R = 2300;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(-t * 0.5);
    for (var a = 0; a < 3; a++) {
      ctx.rotate(Math.PI * 2 / 3);
      for (var i = 3; i < 30; i++) {
        var th = i * 0.15, rr = R * i / 30, sz = 130 + i * 12;
        ctx.globalAlpha = 0.55 * (1 - i / 34);
        var x = Math.cos(th) * rr, y = Math.sin(th) * rr, g = ctx.createRadialGradient(x, y, 0, x, y, sz);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, sz, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    // 全体図では渦の上側に札を出す。近くで見ているときは _drawTyphoonNote が画面の上に出す
    if (this.zoom < 0.12) this._pill(ctx, '🌀 欠航中', c.x, c.y - R * 0.95, 13 / this.zoom, '#b71c1c');
  };

  // 角の丸い札（背景つきなので、島の名前やピンと重なっても読める）
  MapRenderer.prototype._pill = function (ctx, text, x, y, size, color) {
    ctx.save();
    ctx.font = 'bold ' + size + 'px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width + size * 1.4, h = size * 1.9;
    ctx.fillStyle = color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.16;
    this._roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y + size * 0.05);
    ctx.restore();
    return w;
  };

  // ここからは画面の座標で描く
  MapRenderer.prototype._drawTyphoonNote = function (ctx, w) {
    var ty = this.gameState && this.gameState.typhoon;
    if (!ty || this.zoom < 0.12) return;
    var c = ns.REGION_CENTER[ty.region];
    if (Math.hypot(this.camX - c.x, this.camY - c.y) > 3000 + w / 2 / this.zoom) return;
    this._pill(ctx, '🌀 ' + ty.region + '：船・飛行機は欠航中', w / 2, 158, 17, '#b71c1c');
  };

  // 目的地が画面の外にあるとき、そちらの方向と実際の距離を矢印で知らせる
  MapRenderer.prototype._drawDestinationArrow = function (ctx, w, h, t) {
    var st = this.gameState, n = st && !this.hideDest && st.destinationId && ns.NODE_MAP[st.destinationId];
    if (!n || this.zoom < 0.12) return;
    var dx = (n.x - this.camX) * this.zoom, dy = (n.y - this.camY) * this.zoom;
    if (Math.abs(dx) < w / 2 - 20 && Math.abs(dy) < h / 2 - 20) return;
    var p = st.players[st.currentPlayerIndex], from = p && ns.NODE_MAP[p.nodeId];
    var km = from ? Math.round(Math.hypot(n.x - from.x, n.y - from.y) / 44) : 0;
    var text = '🎯 ' + n.shortName + (km ? '　約' + km + 'km' : '');
    ctx.save();
    ctx.font = 'bold 17px "Hiragino Maru Gothic ProN", sans-serif';
    // 右上のボタンの左どなりに固定（駅や案内の枠と重ならない場所）
    var half = (ctx.measureText(text).width + 20) / 2, a = Math.atan2(dy, dx);
    var x = w / 2, y = 116;   // 真ん中の上、番の表示のすぐ下
    if (matchMedia('(max-width: 1000px), (max-height: 520px)').matches) y = 108;
    var pw = this._pill(ctx, text, x, y, 17, '#d50000');
    // 札のふちから外へ三角の矢じり
    var hw = pw / 2 + 5, hh = 18, q = Math.min(hw / Math.max(0.001, Math.abs(Math.cos(a))), hh / Math.max(0.001, Math.abs(Math.sin(a))));
    q += 2 + Math.sin(t * 5) * 2;
    ctx.translate(x + Math.cos(a) * q, y + Math.sin(a) * q);
    ctx.rotate(a);
    ctx.fillStyle = '#ffeb3b'; ctx.strokeStyle = '#d50000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(0, -11); ctx.lineTo(0, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };

  MapRenderer.prototype._outlined = function (ctx, text, x, y, size, color) {
    ctx.save();
    ctx.font = 'bold ' + size + 'px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.26;
    ctx.strokeStyle = 'rgba(6,40,80,0.8)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  // 名前, 緯度, 経度, 種類（1=諸島名 0=島名 2=海の名）
  var LABELS = [
    ['沖縄本島', 26.55, 128.25, 1], ['宮古諸島', 24.62, 125.35, 1], ['八重山諸島', 24.13, 124.25, 1], ['慶良間諸島', 26.07, 127.28, 1], ['大東諸島', 25.70, 131.18, 1], ['与那国島', 24.36, 122.99, 1], ['久米島', 26.24, 126.78, 1],
    ['久米島', 26.43, 126.80, 0], ['粟国島', 26.62, 127.23, 0], ['渡名喜島', 26.40, 127.145, 0], ['伊平屋島', 27.07, 127.93, 0], ['伊是名島', 26.955, 127.90, 0], ['伊江島', 26.75, 127.80, 0],
    ['石垣島', 24.42, 124.20, 0], ['西表島', 24.33, 123.83, 0], ['与那国島', 24.485, 123.0, 0], ['波照間島', 24.035, 123.76, 0], ['多良間島', 24.635, 124.70, 0], ['宮古島', 24.77, 125.345, 0], ['伊良部島', 24.855, 125.18, 0],
    ['黒島', 24.215, 124.01, 0], ['竹富島', 24.31, 124.075, 0], ['小浜島', 24.36, 123.975, 0], ['南大東島', 25.80, 131.24, 0], ['北大東島', 25.965, 131.31, 0], ['久高島', 26.15, 127.905, 0], ['津堅島', 26.235, 127.945, 0],
    ['渡嘉敷島', 26.21, 127.385, 0], ['座間味島', 26.25, 127.30, 0], ['水納島', 26.66, 127.81, 0],
    ['東シナ海', 26.35, 125.2, 2], ['太平洋', 25.0, 128.8, 2]
  ];
  MapRenderer.prototype._drawRegionLabels = function (ctx) {
    var z = this.zoom;
    if (!this._labels) this._labels = LABELS.map(function (l) { var q = ns.ll(l[1], l[2]); return [l[0], q.x, q.y, l[3]]; });
    this._labels.forEach(function (l) {
      if (l[3] === 1 && z < 0.12) this._outlined(ctx, l[0], l[1], l[2], 14 / z, '#fffde7');
      else if (l[3] === 0 && z >= 0.12) this._outlined(ctx, l[0], l[1], l[2], Math.max(24, 14 / z), 'rgba(255,255,255,0.95)');
      else if (l[3] === 2 && z < 0.4) {
        ctx.save(); ctx.font = 'italic bold ' + 26 / z + 'px "Hiragino Mincho ProN", serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(225,245,255,0.45)'; ctx.fillText(l[0], l[1], l[2]); ctx.restore();
      }
    }, this);
    if (z > 0.12) return;
    // 全体図のときだけ：県の東西の長さと、ものさし
    var a = ns.NODE_MAP.kubura, b = ns.NODE_MAP.kdaito_airport, y = ns.WORLD_HEIGHT * 0.955, PK = 44;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2 / z;
    ctx.setLineDash([5 / z, 5 / z]);
    [a, b].forEach(function (n) { ctx.beginPath(); ctx.moveTo(n.x, n.y + 14 / z); ctx.lineTo(n.x, y); ctx.stroke(); });
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(a.x, y); ctx.lineTo(b.x, y);
    [[a.x, 1], [b.x, -1]].forEach(function (q) { ctx.moveTo(q[0] + q[1] * 8 / z, y - 5 / z); ctx.lineTo(q[0], y); ctx.lineTo(q[0] + q[1] * 8 / z, y + 5 / z); });
    ctx.stroke();
    var sx = ns.WORLD_WIDTH * 0.05, sy = ns.WORLD_HEIGHT * 0.12;
    ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy, 100 * PK, 5 / z); ctx.fillStyle = '#1a237e'; ctx.fillRect(sx, sy, 50 * PK, 5 / z);
    ctx.restore();
    this._outlined(ctx, '100km', sx + 50 * PK, sy + 20 / z, 11 / z);
    this._outlined(ctx, '日本最西端・与那国島 ←  約' + Math.round((b.x - a.x) / PK / 10) * 10 + 'km（東京〜福岡とほぼ同じ！） → 北大東島', (a.x + b.x) / 2, y - 7 / z, 14 / z, '#ffeb3b');
  };

  MapRenderer.prototype._drawPreview = function (ctx) {
    ctx.save();
    ctx.strokeStyle = '#ffeb3b';
    ctx.lineWidth = 10 * this.nodeScale();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (var i = 1; i < this.previewPath.length; i++) {
      var e = ns.getEdge(this.previewPath[i - 1], this.previewPath[i]);
      if (e) e.path.forEach(function (p, j) { if (i === 1 && j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    }
    ctx.stroke();
    ctx.restore();
  };

  var STYLE = {
    road: [['rgba(40,30,20,0.55)', 13], ['#f3efe2', 9.5], ['#8a8f96', 6.5]],
    hw: [['#0b3d14', 15], ['#2e9e47', 11], ['#fff176', 2, [10, 8]]],
    bridge: [['rgba(0,30,60,0.5)', 17], ['#ffffff', 13], ['#90a4ae', 7]],
    sea: [['rgba(255,255,255,0.85)', 4, [16, 13]]],
    air: [['rgba(255,235,120,0.9)', 3.5, [4, 13]]],
    cow: [['rgba(255,248,225,0.95)', 9], ['#a1887f', 3, [3, 9]]],
    sugar: [['rgba(50,30,20,0.5)', 13], ['#efe0c4', 9.5], ['#6d4c41', 8, [3, 6]], ['#4e342e', 2]],
    rail: [['rgba(60,0,10,0.45)', 14], ['#ffffff', 11], ['#e53935', 7], ['#ffffff', 2.4, [7, 8]]]
  };
  MapRenderer.prototype._drawEdges = function (ctx, t) {
    var V = this.view, k = Math.max(1, Math.min(9, 0.30 / this.zoom)), by = { sea: [], cow: [], road: [], sugar: [], bridge: [], hw: [], rail: [], air: [] }, T = ns.typhoonRegion;
    if (!this._paths) {
      this._paths = {};
      Object.keys(ns.EDGE).forEach(function (id) {
        var p = new Path2D();
        ns.EDGE[id].path.forEach(function (q, i) { if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); });
        this._paths[id] = p;
      }, this);
    }
    Object.keys(ns.EDGE).forEach(function (id) {
      var e = ns.EDGE[id], b = e.box;
      if (b[2] < V.x0 || b[0] > V.x1 || b[3] < V.y0 || b[1] > V.y1) return;
      by[e.kind].push(id);
    });
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    Object.keys(by).forEach(function (kind) {
      STYLE[kind].forEach(function (st) {
        ctx.strokeStyle = st[0];
        ctx.lineWidth = st[1] * k;
        ctx.setLineDash(st[2] ? st[2].map(function (d) { return d * k; }) : []);
        ctx.lineDashOffset = kind === 'sea' || kind === 'air' ? -t * 16 : 0;
        by[kind].forEach(function (id) {
          var e = ns.EDGE[id];
          // 欠航中の便は薄くする
          ctx.globalAlpha = T && (kind === 'air' || kind === 'sea') && [ns.NODE_MAP[e.a], ns.NODE_MAP[e.b]].some(function (n) { return n.region === T || (n.laneRegions && n.laneRegions.indexOf(T) !== -1); }) ? 0.18 : 1;
          ctx.stroke(this._paths[id]);
        }, this);
      }, this);
    }, this);
    this._drawTrains(ctx, t, k);
    ctx.restore();
  };

  // 線路を行ったり来たりする電車（見た目だけ）
  MapRenderer.prototype._drawTrains = function (ctx, t, k) {
    if (this.zoom < 0.2) return;
    var V = this.view, self = this;
    if (!this._lines) {
      this._lines = [['rail', ns.RAIL, 95, 2], ['sugar', ns.SUGAR, 34, 1]].map(function (l) {
        var pts = [], cum = [0], ids = l[1][0].split('-');
        for (var i = 0; i + 1 < ids.length; i++) ns.getEdge(ids[i], ids[i + 1]).path.forEach(function (p, j) { if (j || !i) pts.push(p); });
        for (var q = 1; q < pts.length; q++) cum.push(cum[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
        return { kind: l[0], pts: pts, cum: cum, v: l[2], n: l[3] };
      });
    }
    ctx.setLineDash([]);
    this._lines.forEach(function (l) {
      var total = l.cum[l.cum.length - 1], at = function (d) {
        d = Math.max(0, Math.min(total, d));
        for (var q = 1; q < l.cum.length - 1 && l.cum[q] < d;) q++;
        var A = l.pts[q - 1], B = l.pts[q], f = (d - l.cum[q - 1]) / (l.cum[q] - l.cum[q - 1] || 1);
        return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, Math.atan2(B[1] - A[1], B[0] - A[0])];
      };
      for (var i = 0; i < l.n; i++) {
        var u = (t * l.v + i * total) % (total * 2), back = l.kind === 'rail' && u > total, d = l.kind === 'rail' ? (back ? total * 2 - u : u) : u % total;
        for (var c = 0; c < 2; c++) {
          var p = at(d + (back ? 1 : -1) * c * 21 * k);
          if (p[0] < V.x0 || p[0] > V.x1 || p[1] < V.y0 || p[1] > V.y1) continue;
          ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); ctx.scale(k, k);
          ctx.fillStyle = l.kind === 'rail' ? '#fafafa' : c ? '#8d6e63' : '#37474f'; ctx.strokeStyle = l.kind === 'rail' ? '#b71c1c' : '#212121'; ctx.lineWidth = 1.6;
          self._roundRect(ctx, -10, -5.5, 20, 11, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = l.kind === 'rail' ? '#37474f' : '#a5d6a7'; if (l.kind === 'rail' || c) ctx.fillRect(-7, -3, 14, 6);
          ctx.restore();
          if (l.kind === 'sugar' && !c && Math.random() < 0.05) self.particles.push({ x: p[0], y: p[1] - 8, vx: 0.2, vy: -1, size: 7, color: '#eceff1', rot: 0, vrot: 0.02, life: 0.6 });
        }
      }
    });
  };

  // 人間プレイヤーの依頼の届け先
  // まだ体験していない「ご当地イベント」の目印
  MapRenderer.prototype._drawSpotMarks = function (ctx, t) {
    if (this.zoom < 0.2) return;
    var st = this.gameState, p = st.players[st.currentPlayerIndex], V = this.view, ks = this.markScale();
    if (!p || !p.isHuman) p = st.players.filter(function (q) { return q.isHuman; })[0];
    if (!p || !p.spots) return;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + 15 * ks + 'px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.lineWidth = 2 * ks; ctx.strokeStyle = '#fff';
    Object.keys(ns.SPOTS).forEach(function (id, i) {
      var n = ns.NODE_MAP[id];
      if (p.spots[id] || n.x < V.x0 || n.x > V.x1 || n.y < V.y0 || n.y > V.y1) return;
      var x = n.x + 17 * ks, y = n.y - 17 * ks - Math.abs(Math.sin(t * 3 + i)) * 4 * ks;
      ctx.fillStyle = '#ff4081';
      ctx.beginPath(); ctx.arc(x, y, 10 * ks, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText('!', x, y + ks);
    });
    // 夢の大事業：まだなら工事の印、できたら大きな建物
    ns.PROJECTS.forEach(function (j) {
      var n = ns.NODE_MAP[j.nodeId], o = st.ownership[j.id], done = o !== undefined, r = (done ? 25 : 11) * ks;
      if (n.x < V.x0 || n.x > V.x1 || n.y < V.y0 || n.y > V.y1) return;
      var x = n.x - (done ? 62 : 19) * ks, y = n.y - (done ? 44 : 17) * ks;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = done ? '#fffde7' : '#ffca28'; ctx.fill();
      ctx.lineWidth = (done ? 4 : 2) * ks; ctx.strokeStyle = done ? ns.CHARACTERS[o].color : '#fff'; ctx.stroke();
      ctx.font = (done ? 30 : 12) * ks + 'px sans-serif'; ctx.fillStyle = '#000';
      ctx.fillText(done ? j.icon : '🏗️', x, y + ks);
    });
    ctx.restore();
  };

  MapRenderer.prototype._drawQuestMark = function (ctx, t) {
    var st = this.gameState, p = st.players[st.currentPlayerIndex];
    if (!p || !p.isHuman) p = st.players.filter(function (q) { return q.isHuman; })[0];
    if (!p || !p.quest) return;
    var n = ns.NODE_MAP[p.quest.toId], ks = this.markScale(), y = n.y - (40 + Math.sin(t * 4) * 4) * ks;
    ctx.save();
    ctx.fillStyle = '#6a1b9a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * ks;
    this._roundRect(ctx, n.x - 34 * ks, y - 13 * ks, 68 * ks, 24 * ks, 9 * ks); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + 12 * ks + 'px "Hiragino Maru Gothic ProN", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.quest.icon + ' 届け先', n.x, y);
    ctx.restore();
  };

  MapRenderer.prototype._drawMinimap = function () {
    var c = this.minimap = this.minimap || document.getElementById('minimap');
    if (!c || !this.overview.naturalWidth) return;
    if (!c._bound) {
      c._bound = true;
      var self = this, jump = function (e) {
        var b = c.getBoundingClientRect();
        self.focusOn((e.clientX - b.left) / b.width * ns.WORLD_WIDTH, (e.clientY - b.top) / b.height * ns.WORLD_HEIGHT);
      };
      c.addEventListener('mousedown', jump);
      c.addEventListener('mousemove', function (e) { if (e.buttons) jump(e); });
    }
    var g = c.getContext('2d'), k = c.width / ns.WORLD_WIDTH;
    g.drawImage(this.overview, 0, 0, c.width, c.height);
    var st = this.gameState;
    if (st) {
      var d = ns.NODE_MAP[st.destinationId], pr = 5 + Math.abs(Math.sin(this.animTime * 4)) * 5;
      if (!this.hideDest) {
        g.strokeStyle = '#ff1744'; g.lineWidth = 3; g.beginPath(); g.arc(d.x * k, d.y * k, pr, 0, 7); g.stroke();
        g.fillStyle = '#ff1744'; g.beginPath(); g.arc(d.x * k, d.y * k, 4, 0, 7); g.fill();
      }
      st.players.forEach(function (p) {
        var q = this.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId];
        g.fillStyle = ns.CHARACTERS[p.id].color; g.strokeStyle = '#fff'; g.lineWidth = 2;
        g.beginPath(); g.arc(q.x * k, q.y * k, 5.5, 0, 7); g.fill(); g.stroke();
      }, this);
    }
    g.strokeStyle = '#ffeb3b'; g.lineWidth = 2;
    g.strokeRect((this.camX - this.viewW / 2 / this.zoom) * k, (this.camY - this.viewH / 2 / this.zoom) * k, this.viewW / this.zoom * k, this.viewH / this.zoom * k);
  };

  MapRenderer.prototype._getStationOwnershipInfo = function (node) {
    if (!this.gameState || !this.gameState.ownership || !node.properties) {
      return { owners: [], monopolyOwner: null };
    }
    var ownership = this.gameState.ownership;
    var owners = [];
    var firstOwner = null;
    var allSame = true;
    for (var i = 0; i < node.properties.length; i++) {
      var o = ownership[node.properties[i].id];
      owners.push(o !== undefined ? o : null);
      if (o === undefined || o === null) {
        allSame = false;
      } else {
        if (firstOwner === null) firstOwner = o;
        else if (firstOwner !== o) allSame = false;
      }
    }
    return {
      owners: owners,
      monopolyOwner: (allSame && firstOwner !== null) ? firstOwner : null
    };
  };

  MapRenderer.prototype._drawNodes = function (ctx, t) {
    var pulse = 0.5 + 0.5 * Math.sin(t * 6), ks = this.nodeScale(), V = this.view;
    var nextSet = {};
    this.nextStepNodeIds.forEach(function (id) { nextSet[id] = true; });
    var reachSet = {};
    this.reachableNodeIds.forEach(function (id) { reachSet[id] = true; });

    // 駅の名前が、となりのマスに隠れないよう、駅をあとから描く
    var order = this._drawOrder || (this._drawOrder = ns.NODES.slice().sort(function (a, b) { return (a.type === 'station') - (b.type === 'station'); }));
    for (var i = 0; i < order.length; i++) {
      var n = order[i];
      if (n.x < V.x0 || n.x > V.x1 || n.y < V.y0 || n.y > V.y1) continue;
      var isNext = !!nextSet[n.id];
      var lit = isNext || reachSet[n.id];
      ks = lit ? Math.max(this.nodeScale(), 0.42 / this.zoom) : this.nodeScale();
      if (this.zoom < 0.16 && !lit) {
        // 引きの地図では点だけ
        if (n.type !== 'station' && n.type !== 'sea' && n.type !== 'sky') continue;
        ctx.fillStyle = n.type === 'station' ? '#ff6f00' : 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(n.x, n.y, (n.type === 'station' ? 1.9 : 1.3) / this.zoom, 0, 7); ctx.fill();
        continue;
      }
      var isReach = !!reachSet[n.id];
      var isHover = this.hoveredNodeId === n.id;

      ctx.save();
      ctx.translate(n.x * (1 - ks), n.y * (1 - ks));
      ctx.scale(ks, ks);
      // 到達可能／次の一歩ハイライトリング
      if (isReach) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, (n.type === 'station' ? 27 : 20) + pulse * 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 238, 88, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#ffca28';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
      if (isNext) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, (n.type === 'station' ? 29 : 22) + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#ff3d00';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();
      }

      if (n.type === 'station') {
        this._drawStationNode(ctx, n, isHover, isNext || isReach);
      } else {
        this._drawSpecialNode(ctx, n, isHover, t);
      }
      ctx.restore();
    }
  };

  MapRenderer.prototype._drawStationNode = function (ctx, n, isHover, isHighlighted) {
    var info = this._getStationOwnershipInfo(n);
    var r = isHover ? 19 : 16.5;

    ctx.save();
    // ドロップシャドウ
    ctx.beginPath();
    ctx.arc(n.x, n.y + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();

    // 海上駅：黄色い浮き輪とブイに載っている
    if (n.isSea) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(n.x, n.y + 9, r + 15, 13, 0, 0, 7); ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = '#ffca28';
      ctx.beginPath(); ctx.arc(n.x, n.y, r + 5, 0, 7); ctx.stroke();
      ctx.setLineDash([9, 9]); ctx.strokeStyle = '#ff5252';
      ctx.stroke(); ctx.setLineDash([]);
    }
    // 駅プレート本体（沖縄のバス停風：オレンジ＆白）
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fillStyle = info.monopolyOwner !== null
      ? ns.CHARACTERS[info.monopolyOwner].color
      : '#fff8e1';
    ctx.fill();
    ctx.lineWidth = isHighlighted ? 4 : 3.2;
    ctx.strokeStyle = info.monopolyOwner !== null ? '#ffd740' : '#ff6f00';
    ctx.stroke();

    // バス停アイコン記号
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = info.monopolyOwner !== null ? '#ffffff' : '#e65100';
    ctx.fillText(info.monopolyOwner !== null ? '👑' : n.isSea ? '🎣' : n.isRail ? '🚝' : '🚌', n.x, n.y + 0.5);

    // 物件所有インジケータ（小さな丸を下に並べる）
    var count = info.owners.length;
    if (count > 0) {
      var spacing = 8;
      var startX = n.x - ((count - 1) * spacing) / 2;
      for (var i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.arc(startX + i * spacing, n.y + r + 5, 3.2, 0, Math.PI * 2);
        var oId = info.owners[i];
        ctx.fillStyle = oId !== null ? ns.CHARACTERS[oId].color : '#eceff1';
        ctx.fill();
        ctx.strokeStyle = '#37474f';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 船・飛行機の乗り場マーク
    if (n.isPort || n.isAirport) {
      ctx.font = '13px sans-serif';
      ctx.fillText((n.isPort ? '⚓' : '') + (n.isAirport ? '✈️' : ''), n.x + r + 3, n.y - r + 1);
    }
    if (this.zoom < 0.42) { ctx.restore(); return; }
    // 駅名ラベル（白フチ付きくっきり表示）
    ctx.font = 'bold 12.5px "Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    var labelY = n.y + r + 10;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.strokeText(n.shortName, n.x, labelY);
    ctx.fillStyle = '#1a237e';
    ctx.fillText(n.shortName, n.x, labelY);
    ctx.restore();
  };

  MapRenderer.prototype._drawSpecialNode = function (ctx, n, isHover, t) {
    var r = isHover ? 14.5 : 12;
    var fill = '#1e88e5';
    var border = '#ffffff';
    var symbol = '＋';

    if (n.type === 'plus') {
      fill = '#1e88e5';
      symbol = '＋';
    } else if (n.type === 'minus') {
      fill = '#e53935';
      symbol = '−';
    } else if (n.type === 'card') {
      fill = '#fbc02d';
      symbol = '★';
    } else if (n.type === 'shop') {
      fill = '#2e7d32';
      symbol = '売';
    } else if (n.type === 'quiz') {
      fill = '#8e24aa';
      symbol = '？';
    } else if (n.type === 'sea') {
      fill = '#00838f';
      symbol = '〜';
      border = '#b2ebf2';
    } else if (n.type === 'sky') {
      fill = '#5c9ded';
      symbol = '☁';
      border = '#fff59d';
    } else if (n.type === 'happen') {
      fill = '#ffffff';
      border = '#ff6d00';
      symbol = '❗';
    } else if (n.type === 'duel') {
      fill = '#37474f';
      symbol = '⚔';
      border = '#ffca28';
    } else if (n.type === 'luck') {
      fill = '#ec407a';
      symbol = '宝';
    } else if (n.type === 'nice') {
      var hue = (t * 140) % 360;
      fill = 'hsl(' + hue + ', 88%, 55%)';
      symbol = '✨';
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(n.x, n.y + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.font = 'bold 12px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = n.type === 'card' ? '#4e342e' : '#ffffff';
    ctx.fillText(symbol, n.x, n.y + 0.5);

    // カード売り場・高速IC・ナイスカード駅は小さいラベル表示
    if (this.zoom >= 0.42 && ((n.type === 'shop' || n.type === 'nice') && !n.isWay || n.isHighway)) {
      ctx.font = 'bold 10.5px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeText(n.shortName, n.x, n.y + r + 3);
      ctx.fillStyle = n.type === 'shop' ? '#1b5e20' : (n.type === 'nice' ? '#ad1457' : '#263238');
      ctx.fillText(n.shortName, n.x, n.y + r + 3);
    }
    ctx.restore();
  };

  MapRenderer.prototype._drawDestinationPin = function (ctx, destId, t) {
    var n = ns.NODE_MAP[destId];
    if (!n) return;
    var bounce = Math.abs(Math.sin(t * 4.5)) * 12;
    var px = n.x;
    var py = n.y - 36 - bounce;
    var ks = this.markScale();

    ctx.save();
    ctx.translate(n.x * (1 - ks), n.y * (1 - ks));
    ctx.scale(ks, ks);
    // キラキラ外輪
    ctx.beginPath();
    ctx.arc(n.x, n.y, 26 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 23, 68, 0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // ピン本体
    ctx.fillStyle = '#d50000';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py + 24);
    ctx.lineTo(px - 14, py + 4);
    ctx.arc(px, py - 4, 17, Math.PI * 0.78, Math.PI * 0.22, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // ゴールフラッグ文字
    ctx.fillStyle = '#ffeb3b';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎯', px, py - 3);

    // 「目的地」バナー
    var bw = 66, bh = 21;
    var bx = px - bw / 2, by = py - 42;
    ctx.fillStyle = '#d50000';
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 2.2;
    this._roundRect(ctx, bx, by, bw, bh, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11.5px "Hiragino Maru Gothic ProN", sans-serif';
    ctx.fillText('目的地！', px, by + bh / 2 + 0.5);
    ctx.restore();
  };

  MapRenderer.prototype._drawPlayers = function (ctx, t) {
    var players = this.gameState.players;
    // 同じノードにいるプレイヤーをグループ化して見やすくずらす
    var groups = {};
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (!groups[p.nodeId]) groups[p.nodeId] = [];
      groups[p.nodeId].push(p.id);
    }

    var currentIdx = this.gameState.currentPlayerIndex;
    // 現在のターンプレイヤーを一番手前に描くため順序調整
    var drawOrder = players.slice().sort(function (a, b) {
      if (a.id === currentIdx) return 1;
      if (b.id === currentIdx) return -1;
      return a.id - b.id;
    });

    for (var j = 0; j < drawOrder.length; j++) {
      var pl = drawOrder[j];
      var pos = this.busVisualPos[pl.id] || ns.NODE_MAP[pl.nodeId];
      if (!pos) continue;

      var group = groups[pl.nodeId] || [pl.id];
      var idxInGroup = group.indexOf(pl.id);
      var offX = 0, offY = 0;
      if (group.length > 1) {
        var angle = (idxInGroup / group.length) * Math.PI * 2 - Math.PI / 2;
        offX = Math.cos(angle) * 20;
        offY = Math.sin(angle) * 14;
      }

      var isActive = pl.id === currentIdx;
      var bob = isActive ? Math.sin(t * 7) * 3.5 : 0;
      var ks = this.markScale();
      var bx = pos.x + offX * ks;
      var by = pos.y - 16 + offY * ks + bob;
      ctx.save();
      ctx.translate(bx * (1 - ks), by * (1 - ks));
      ctx.scale(ks, ks);

      // 貧乏神 / 台風大魔王が憑いていたら背後に描く
      if (this.gameState.binbougami && this.gameState.binbougami.holderId === pl.id) {
        this._drawBinbougami(ctx, bx + 24, by - 22, this.gameState.binbougami.isKing, t);
      }

      this._drawBusToken(ctx, pl, bx, by, isActive, pos);
      var bub = this.bubbles[pl.id];
      if (bub && bub.until > performance.now()) this._drawBubble(ctx, bub.text, bx, by - 52);
      ctx.restore();
    }
  };

  MapRenderer.prototype._drawBusToken = function (ctx, player, x, y, isActive, pos) {
    var ch = ns.CHARACTERS[player.id];
    ctx.save();

    // アクティブプレイヤーの発光リング
    if (isActive) {
      ctx.beginPath();
      ctx.ellipse(x, y + 14, 24, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 235, 59, 0.55)';
      ctx.fill();
      ctx.strokeStyle = '#ff6f00';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    var nd = ns.NODE_MAP[player.nodeId];
    var kind = { rail: 'train', sugar: 'loco', cow: 'cow', taxi: 'taxi' }[pos.kind] || ((pos.kind === 'air' || (!pos.kind && nd && nd.type === 'sky')) ? 'plane' : (pos.kind === 'sea' || (!pos.kind && nd && nd.laneRegions && nd.type !== 'sky')) ? 'ship' : 'bus');
    var alt = pos.kind === 'air' ? 26 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, kind === 'plane' ? 24 : 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    y -= alt;
    ctx.save();
    ctx.translate(x, y);
    if (pos.dir === -1) ctx.scale(-1, 1);
    this['_body_' + kind](ctx, ch);
    ctx.restore();

    // バスの上に社長アバター丸バッジ
    var ar = isActive ? 17 : 14;
    var ay = y - 21;
    var img = this.images['char_' + player.id];

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, ay, ar + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = ch.color;
    ctx.fill();
    ctx.strokeStyle = isActive ? '#ffeb3b' : '#ffffff';
    ctx.lineWidth = isActive ? 3 : 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, ay, ar, 0, Math.PI * 2);
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x - ar, ay - ar, ar * 2, ar * 2);
    } else {
      ctx.fillStyle = ch.lightColor;
      ctx.fillRect(x - ar, ay - ar, ar * 2, ar * 2);
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch.emoji, x, ay);
    }
    ctx.restore();

    // 渋滞休みマーク
    if (player.skipTurns > 0) {
      ctx.fillStyle = '#d32f2f';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      this._roundRect(ctx, x - 20, ay - ar - 16, 40, 16, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('渋滞中', x, ay - ar - 8);
    }

    ctx.restore();
  };

  MapRenderer.prototype._body_bus = function (ctx, ch) {
    var bw = 36, bh = 20, left = -18, top = -6;
    ctx.fillStyle = ch.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    this._roundRect(ctx, left, top, bw, bh, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.busStripe; ctx.fillRect(left + 2, top + 11, bw - 4, 3.5);
    ctx.fillStyle = '#e1f5fe';
    this._roundRect(ctx, left + 4, top + 3, 8, 7, 2); ctx.fill();
    this._roundRect(ctx, left + 14, top + 3, 8, 7, 2); ctx.fill();
    this._roundRect(ctx, left + 25, top + 3, 9, 8, 2); ctx.fill();
    ctx.fillStyle = '#fff59d'; ctx.fillRect(left + bw - 3, top + 14, 3, 3);
    [left + 9, left + bw - 9].forEach(function (wx) {
      ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(wx, top + bh, 4.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(wx, top + bh, 1.8, 0, 7); ctx.fill();
    });
  };

  MapRenderer.prototype._body_train = function (ctx, ch) {
    ctx.fillStyle = '#90a4ae'; ctx.fillRect(-34, 13, 68, 5);
    ctx.fillStyle = '#fafafa'; ctx.strokeStyle = '#78909c'; ctx.lineWidth = 2;
    this._roundRect(ctx, -30, -8, 29, 21, 5); ctx.fill(); ctx.stroke();
    this._roundRect(ctx, 1, -8, 29, 21, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#263238'; ctx.fillRect(-26, -4, 21, 7); ctx.fillRect(5, -4, 22, 7);
    ctx.fillStyle = ch.color; ctx.fillRect(-29, 6, 27, 4); ctx.fillRect(2, 6, 27, 4);
    ctx.fillStyle = '#fff59d'; ctx.fillRect(27, 4, 3, 3);
  };
  MapRenderer.prototype._body_loco = function (ctx, ch) {
    ctx.fillStyle = '#37474f'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    this._roundRect(ctx, -8, -4, 30, 14, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.color; this._roundRect(ctx, -24, -12, 18, 22, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e1f5fe'; ctx.fillRect(-20, -8, 9, 7);
    ctx.fillStyle = '#212121'; ctx.fillRect(11, -14, 7, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; [0, 1, 2].forEach(function (i) { ctx.beginPath(); ctx.arc(10 - i * 9, -20 - i * 6, 5 + i * 2, 0, 7); ctx.fill(); });
    [-18, -4, 9, 18].forEach(function (x) { ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(x, 13, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#ef5350'; ctx.beginPath(); ctx.arc(x, 13, 2, 0, 7); ctx.fill(); });
  };
  MapRenderer.prototype._body_cow = function (ctx, ch) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(0, 16, 38, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = ch.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; this._roundRect(ctx, -32, -12, 32, 6, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8d6e63'; ctx.fillRect(-30, 4, 30, 6); ctx.fillRect(-29, -7, 2.5, 12); ctx.fillRect(-4, -7, 2.5, 12);
    ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.arc(-16, 12, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#d7ccc8'; ctx.beginPath(); ctx.arc(-16, 12, 3, 0, 7); ctx.fill();
    ctx.save(); ctx.scale(-1, 1); ctx.font = '27px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText('🐃', -18, 4); ctx.restore();
  };
  MapRenderer.prototype._body_taxi = function (ctx, ch) {
    ctx.fillStyle = '#ffca28'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    this._roundRect(ctx, -11, -9, 21, 13, 5); ctx.fill(); ctx.stroke();
    this._roundRect(ctx, -20, 0, 40, 13, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e1f5fe'; ctx.fillRect(-8, -5, 7, 6); ctx.fillRect(1, -5, 7, 6);
    ctx.fillStyle = ch.color; ctx.fillRect(-19, 6, 38, 3);
    ctx.fillStyle = '#d50000'; ctx.fillRect(-5, -13, 9, 4);
    [-11, 11].forEach(function (x) { ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(x, 14, 4.4, 0, 7); ctx.fill(); });
  };

  MapRenderer.prototype._body_ship = function (ctx, ch) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-4, 15, 30, 5, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#fafafa'; this._roundRect(ctx, -15, -7, 26, 11, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4fc3f7'; for (var i = 0; i < 4; i++) ctx.fillRect(-12 + i * 6, -4, 4, 4);
    ctx.fillStyle = ch.color; ctx.beginPath(); ctx.moveTo(-24, 3); ctx.lineTo(28, 3); ctx.lineTo(19, 15); ctx.lineTo(-20, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.busStripe; ctx.fillRect(-20, 7, 41, 2.6);
  };

  MapRenderer.prototype._body_plane = function (ctx, ch) {
    ctx.lineWidth = 2; ctx.strokeStyle = '#90a4ae';
    ctx.fillStyle = ch.color; ctx.beginPath(); ctx.moveTo(-28, 2); ctx.lineTo(-34, -14); ctx.lineTo(-24, -14); ctx.lineTo(-15, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-30, 2); ctx.quadraticCurveTo(-18, -5, 12, -5); ctx.quadraticCurveTo(29, -4, 32, 4); ctx.quadraticCurveTo(26, 11, 8, 11); ctx.lineTo(-18, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ch.color; ctx.fillRect(-20, 4, 44, 2.4);
    ctx.fillStyle = '#29b6f6'; for (var i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-12 + i * 6, 0, 1.7, 0, 7); ctx.fill(); }
    ctx.fillStyle = ch.darkColor; ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(-10, 6); ctx.lineTo(-20, 20); ctx.lineTo(-12, 20); ctx.closePath(); ctx.fill();
  };

  // 吹き出し。1行13文字くらいで折り返す
  MapRenderer.prototype._drawBubble = function (ctx, text, x, y) {
    var F = 21, LH = 28, N = 13, lines = [], cut = Math.ceil(text.length / Math.ceil(text.length / N));
    for (var i = 0; i < text.length;) {
      var e = Math.min(text.length, i + cut);
      while (e < text.length && /[、。！？!?…ー〜♪」）ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/.test(text[e])) e++;   // 行の頭に来ると読みにくい文字
      lines.push(text.slice(i, e).trim()); i = e;
    }
    ctx.save();
    ctx.font = '900 ' + F + 'px "Hiragino Maru Gothic ProN", sans-serif';
    var w = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; })) + 34, h = lines.length * LH + 16, top = y - h;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#263238'; ctx.lineWidth = 3;
    this._roundRect(ctx, x - w / 2, top, w, h, 16); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x, y + 12); ctx.lineTo(x + 10, y - 2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x, y + 12); ctx.lineTo(x + 10, y); ctx.stroke();
    ctx.fillStyle = '#1a237e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach(function (l, i) { ctx.fillText(l, x, top + 9 + LH * (i + 0.5)); });
    ctx.restore();
  };

  MapRenderer.prototype._drawBinbougami = function (ctx, x, y, isKing, t) {
    var floatY = y + Math.sin(t * 5) * 5;
    var r = isKing ? 21 : 16;
    var img = isKing ? this.images.king_typhoon : this.images.binbougami;

    ctx.save();
    // 台風大魔王の回転オーラ
    if (isKing) {
      ctx.save();
      ctx.translate(x, floatY);
      ctx.rotate(t * 4);
      ctx.strokeStyle = 'rgba(171, 71, 188, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(x, floatY, r + 2.5, 0, Math.PI * 2);
    ctx.fillStyle = isKing ? '#4a148c' : '#6a1b9a';
    ctx.fill();
    ctx.strokeStyle = isKing ? '#ffea00' : '#e1bee7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, floatY, r, 0, Math.PI * 2);
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x - r, floatY - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = '#4a148c';
      ctx.fillRect(x - r, floatY - r, r * 2, r * 2);
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isKing ? '🌀' : '👹', x, floatY);
    }
    ctx.restore();
  };

  MapRenderer.prototype._drawEffects = function (ctx) {
    // 紙吹雪
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      ctx.restore();
    }

    // フローティング金額・通知テキスト
    for (var j = 0; j < this.floatingTexts.length; j++) {
      var ft = this.floatingTexts[j];
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.4);
      var fk = this.markScale();   // どれだけ引いた地図でも同じ大きさに見せる
      ctx.font = '900 ' + 30 * fk + 'px "Hiragino Maru Gothic ProN", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 8 * fk;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  };

  MapRenderer.prototype._drawWeatherOverlay = function (ctx, w, h, t) {
    // 朝→昼→夕→夜とゆっくり移り変わる光
    var day = (t % 200) / 200, night = Math.max(0, Math.sin((day - 0.55) / 0.45 * Math.PI)) * (day > 0.55 ? 1 : 0);
    this.night = night;
    if (night > 0) {
      ctx.fillStyle = day < 0.68 ? 'rgba(255,112,67,' + (night * 0.22) + ')' : 'rgba(10,20,80,' + (night * 0.42) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (!this.gameState) return;
    // 梅雨（6月）の雨エフェクト
    if (this.gameState.month === 6) {
      ctx.save();
      ctx.strokeStyle = 'rgba(225, 245, 254, 0.35)';
      ctx.lineWidth = 1.6;
      for (var i = 0; i < 45; i++) {
        var rx = ((i * 97 + t * 180) % (w + 100)) - 50;
        var ry = ((i * 131 + t * 520) % (h + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 20);
        ctx.stroke();
      }
      ctx.restore();
    }
    // 台風大魔王降臨時の画面端オーラ
    if (this.gameState.binbougami && this.gameState.binbougami.isKing) {
      ctx.save();
      var grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.7);
      grad.addColorStop(0, 'rgba(74, 20, 140, 0)');
      grad.addColorStop(1, 'rgba(74, 20, 140, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };

  MapRenderer.prototype._roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  ns.MapRenderer = MapRenderer;
})(window.OkinawaBusTetsu);
