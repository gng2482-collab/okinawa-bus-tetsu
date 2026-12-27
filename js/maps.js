// 沖縄バス鉄 - 本土・世界のわく、右下の2つの小さな地図（いま見ている地域／沖縄県全体）、海の上のスクロール
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};
(function (ns) {
  var R = ns.MapRenderer.prototype, FONT = '"Hiragino Maru Gothic ProN", sans-serif', SEA = '#8fcbe6';

  // ---------- 実際のきょり（km）。わくの中の街は、本当の緯度・経度で測る ----------
  function geo(n) {
    var a = ns.ABROAD[n.id], P = ns.MAPGEO.proj;
    if (!a) return [P[1] - n.y / P[3], P[0] + n.x / P[2]];
    var b = ns.INSETS.filter(function (q) { return q.region === n.region; })[0];
    return [b.lat0 - (a.y - b.y0) / b.k, b.lon0 + (a.x - b.x0) / b.c / b.k];
  }
  ns.km = function (a, b) {
    var p = geo(a), q = geo(b), r = Math.PI / 180, s = Math.sin((q[0] - p[0]) * r / 2), t = Math.sin((q[1] - p[1]) * r / 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(p[0] * r) * Math.cos(q[0] * r) * t * t)));
  };

  // ---------- 本土・アジア・世界のわく ----------
  var shapes = {};
  ns.INSETS.forEach(function (b) {
    var p = shapes[b.id] = new Path2D();
    ns.INSET_LAND[b.id].forEach(function (f) { for (var i = 0; i < f.length; i += 2) if (i) p.lineTo(f[i], f[i + 1]); else p.moveTo(f[i], f[i + 1]); p.closePath(); });
  });
  function inset(g, b, px) {          // px = 画面の1ピクセルが、地図のいくつ分か
    g.save();
    g.beginPath(); g.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.fillStyle = '#b5def0'; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#eef0dd'; g.strokeStyle = '#7fa99a'; g.lineWidth = 1.4 * px; g.lineJoin = 'round';
    g.fill(shapes[b.id]); g.stroke(shapes[b.id]);
    g.restore();
    g.lineWidth = 3 * px; g.strokeStyle = '#ffffff'; g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.restore();
  }
  function openBoxes() { return ns.INSETS.filter(function (b) { return ns.routeOpen[b.region]; }); }   // 路線が開いた所だけ
  R._drawInsets = function (ctx) {
    var V = this.view, z = this.zoom, self = this;
    openBoxes().forEach(function (b) {
      if (b.x1 < V.x0 || b.x0 > V.x1 || b.y1 < V.y0 || b.y0 > V.y1) return;
      inset(ctx, b, Math.max(1, 1 / z));
      var s = Math.max(30, Math.min(b.x1 - b.x0, 15 / z * 8) / 8);
      self._outlined(ctx, b.title, (b.x0 + b.x1) / 2, b.y0 + s * 1.35, s, '#fff');
      if (z > 0.1) self._outlined(ctx, 'わくの中は縮尺がちがいます', (b.x0 + b.x1) / 2, b.y1 - s * 0.6, s * 0.55, '#fffde7');
      // 引いて見ているときも、街の名前を出す
      if (z < 0.42) ns.STATIONS.forEach(function (n) { if (n.region === b.region && !ns.hidden(n)) self._outlined(ctx, n.shortName, n.x, n.y + 24 / z, Math.min(12 / z, s * 0.8), '#fff'); });
      // アジアのわくには、沖縄の場所も示す（東京より、台北や上海に近い）
      if (b.id !== 'world') { var q = ns.insetXY(b, 26.21, 127.68); if (q[0] > b.x0 && q[0] < b.x1) { ctx.fillStyle = '#e4574c'; ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(16, 4 / z), 0, 7); ctx.fill(); self._outlined(ctx, '沖縄', q[0] - s * 1.2, q[1] + s * 1.2, s * 0.7, '#ffe0db'); } }
    });
  };
  // 旅のふりかえりの地図に重ねる絵
  ns.insetSvg = function () {
    return openBoxes().map(function (b) {
      return '<rect x="' + b.x0 + '" y="' + b.y0 + '" width="' + (b.x1 - b.x0) + '" height="' + (b.y1 - b.y0) + '" fill="#b5def0" stroke="#fff" stroke-width="60"/><path fill="#eef0dd" d="' + ns.INSET_LAND[b.id].map(function (f) { var s = ''; for (var i = 0; i < f.length; i += 2) s += (i ? 'L' : 'M') + f[i] + ' ' + f[i + 1]; return s + 'Z'; }).join('') + '"/>';
    }).join('');
  };

  // ---------- 海の上のスクロール：陸の駅から離れるほど速くする ----------
  R._seaBoost = function () {
    var now = performance.now(), c = this._boost;
    if (c && now - c.t < 120) return c.v;
    var d = 1e9, x = this.camX, y = this.camY;
    if (!this._landPts) this._landPts = ns.NODES.filter(function (n) { return n.type !== 'sea' && n.type !== 'sky' && !n.isSea; }).map(function (n) { return [n.x, n.y]; });
    this._landPts.forEach(function (p) { d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); });
    var v = 1 + Math.min(5, Math.max(0, d * this.zoom - 240) / 110);
    this._boost = { t: now, v: v };
    return v;
  };
  R._pan = function (dx, dy) {
    var l = this._panLast || { x: 0, y: 0 }, k = Math.min(3, this._seaBoost()) / this.zoom;
    this.targetCamX = Math.max(ns.VIEW.x + 80, Math.min(ns.VIEW.x + ns.VIEW.w - 80, this.targetCamX - (dx - l.x) * k));
    this.targetCamY = Math.max(ns.VIEW.y + 80, Math.min(ns.VIEW.y + ns.VIEW.h - 80, this.targetCamY - (dy - l.y) * k));
    this._panLast = { x: dx, y: dy };
    this.camX = this.targetCamX; this.camY = this.targetCamY;
  };

  // ---------- 米軍施設：名前も線もつけず、おおよその範囲だけを、ごくうすく ----------
  var basePath = new Path2D();
  ns.BASES.forEach(function (f) {
    for (var i = 0; i < f.length; i += 2) if (i) basePath.lineTo(f[i], f[i + 1]); else basePath.moveTo(f[i], f[i + 1]);
    basePath.closePath();
  });
  function bases(g) { g.save(); g.fillStyle = 'rgba(214,92,120,.13)'; g.fill(basePath); g.restore(); }
  R._drawBases = function (ctx) { if (this.zoom >= 0.06) bases(ctx); };

  // ---------- 海かどうか（mapGeo.js の陸の形と、わくの中の陸地で調べる） ----------
  var landRows = null, probe = null;
  ns.onLand = function (x, y) {
    if (!landRows) landRows = ns.MAPGEO.land.map(function (r) { return r ? r.split(' ').map(function (v) { return parseInt(v, 36); }) : []; });
    for (var i = 0; i < ns.INSETS.length; i++) {
      var b = ns.INSETS[i];
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
      probe = probe || document.createElement('canvas').getContext('2d');
      return probe.isPointInPath(shapes[b.id], x, y);
    }
    var r = landRows[Math.floor(y / 40)], c = Math.floor(x / 40);
    for (var k = 0; r && k < r.length; k += 2) if (c >= r[k] && c < r[k] + r[k + 1]) return true;
    return false;
  };

  // ---------- 空港・港・分かれ道の案内板：どの道が、どこへ行くのか。海の上にだけ出す ----------
  R._drawSigns = function (ctx, w, h) {
    var z = this.zoom, self = this, st = this.gameState;
    if (z < 0.2 || !st) return;
    if (!this._signs) {
      this._signs = [];
      ns.NODES.forEach(function (n) {
        if (!n.isAirport && !n.isPort && !n.isJunction) return;
        n.edges.forEach(function (to) {
          var e = ns.getEdge(n.id, to), way, line, prev, cur, nx;
          if (e.kind !== 'air' && e.kind !== 'sea') return;
          way = ns.wayTo(n.id, to).filter(function (q) { return q.id !== n.id; });
          if (!way.length) return;
          line = e.path.slice(); prev = n.id; cur = ns.NODE_MAP[to];      // 道の線を、次の駅か分かれ道まで集める
          while ((cur.type === 'sky' || cur.type === 'sea' || cur.isSea) && cur.edges.length === 2 && line.length < 500) { nx = cur.edges[0] === prev ? cur.edges[1] : cur.edges[0]; line = line.concat(ns.getEdge(cur.id, nx).path.slice(1)); prev = cur.id; cur = ns.NODE_MAP[nx]; }
          // 那覇へもどる道は「那覇」とだけ書く。それ以外は、近い順に3つまで
          var name = function (q) { return (ns.NODE_MAP[q.id].type === 'station' ? ns.NODE_MAP[q.id].shortName : ns.NODE_MAP[q.id].name.replace(/（.*）/, '')).replace(/空港$/, '').replace('・台南', ''); }, home = way.some(function (q) { return q.id === 'naha_airport' || q.id === 'tomari'; });
          var back = e.kind === 'sea' && way.some(function (q) { return /^(tomari|ishigaki_port|unten)$/.test(q.id); }), lanes = n.edges.filter(function (q) { return ns.getEdge(n.id, q).kind === 'sea'; }).length;
          self._signs.push({ n: n, line: line, air: e.kind === 'air', minor: e.kind === 'sea' && (n.isJunction ? back : lanes < 2 || back), home: home && way.length > 3, way: way.map(function (q) { return { n: ns.NODE_MAP[q.id], name: name(q) }; }), inBox: n.isAbroad || !!n.zone });
        });
      });
    }
    var me = st.players[st.currentPlayerIndex], mn = me && ns.NODE_MAP[me.nodeId], small = w < 700, fs = small ? 11 : 12.5, sx = function (p) { return [(p[0] - self.camX) * z + w / 2, (p[1] - self.camY) * z + h / 2]; };
    var lane = mn && (mn.type === 'sky' || mn.type === 'sea' || mn.isJunction);      // 海の上・空の上を進んでいるところか
    var done = st.players.map(function (p) { var q = sx([(self.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId]).x, (self.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId]).y]); return { x: q[0] - 34, y: q[1] - 62, w: 68, h: 80 }; });
    ns.overlays(this).forEach(function (b) { done.push({ x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] }); });
    Object.keys(this.bubbles).forEach(function (id) { var b = self.bubbles[id], q, r; if (b.box && b.until > performance.now()) { q = sx(b.box); r = sx([b.box[2], b.box[3]]); done.push({ x: q[0], y: q[1], w: r[0] - q[0], h: r[1] - q[1] }); } });
    // 駅・海のマス・駅名・海の絵の上にも、案内板を重ねない
    var V = this.view, box = function (x, y, a, b) { var q = sx([x, y]); done.push({ x: q[0] - a * z, y: q[1] - a * z, w: a * 2 * z, h: (a + b) * z }); };
    ns.NODES.forEach(function (n) { if (n.x > V.x0 && n.x < V.x1 && n.y > V.y0 && n.y < V.y1 && n.type !== 'sky' && !ns.hidden(n)) box(n.x, n.y, n.type === 'station' ? 19 : 13, n.type === 'station' ? 28 : 13); });
    (this._marks || []).forEach(function (m) { if (m.x > V.x0 && m.x < V.x1 && m.y > V.y0 && m.y < V.y1 && !ns.hidden(m.n)) box(m.x, m.y, 24 * m.s, 24 * m.s); });
    (this._labBox || []).forEach(function (b) { var q = sx(b), r = sx([b[2], b[3]]); done.push({ x: q[0], y: q[1], w: r[0] - q[0], h: r[1] - q[1] }); });
    var sea = function (r) { return [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0], [0.5, 1], [0.25, 0.5], [0.75, 0.5]].every(function (q) { return !ns.onLand((r.x + r.w * q[0] - w / 2) / z + self.camX, (r.y + r.h * q[1] - h / 2) / z + self.camY); }); };
    // 島の集まりは、まとめた名前にする（その中にいるときは、1つずつの名前）
    var group = function (s, q) {
      var r = q.n.region, id = q.n.id;
      if (r === s.n.region || s.n.isJunction && id !== 'shimoji') return q.name;
      return r === '大東' ? '大東島' : r === '宮古' ? '宮古' : r === '八重山' && s.air ? '石垣' : /^(tokashiki|zamami|aka)$/.test(id) ? '慶良間諸島' : q.name;
    };
    function here0(s) { return me && me.nodeId === s.n.id; }
    // まず、出す案内板を選ぶ。同じ名前の板は1枚だけにして、飛行機と船の両方で行ける所は、絵を2つならべる
    var list = [], byText = {};
    this._signs.slice().sort(function (a, b) { return (here0(b) ? 1 : 0) - (here0(a) ? 1 : 0); }).forEach(function (s) {
      var here = here0(s), way = s.way.filter(function (q, i) {
        return !ns.hidden(q.n) && !self._signs.some(function (o) { return o !== s && o.n === s.n && o.air === s.air && o.way.some(function (v, j) { return v.n === q.n && j < i; }); });      // 遠回りになる向きには書かない
      });
      if (ns.hidden(s.n) || !way.length) return;           // まだ開いていない路線
      if (s.n.isJunction && !here && !lane) return;         // 海や空の分かれ道の案内は、船や飛行機に乗っているときだけ
      if (s.inBox && !s.n.isJunction && !here) return;      // 本土・海外の街では、そこにいるときだけ
      if (!s.air && !here && (s.minor || z < (s.n.isJunction ? 0.5 : 0.36))) return;   // 船は、港と分かれ道の「行き」の案内だけ。帰り道や、道が1本の港には出さない
      var c = sx([s.n.x, s.n.y]);
      if (c[0] < -60 || c[0] > w + 60 || c[1] < -40 || c[1] > h + 40) return;
      var l = [];
      (s.home ? [{ n: ns.NODE_MAP.naha_airport, name: '那覇' }] : way).forEach(function (q) { var g = group(s, q); if (l.indexOf(g) === -1) l.push(g); });
      var n3 = s.inBox ? 2 : 3, text = l.slice(0, n3).join('・') + (l.length > n3 ? ' ほか' : '');
      if (way.every(function (q) { return q.n.region === ns.typhoonRegion; })) text = '欠航 ' + text;
      if (byText[text]) { byText[text][s.air ? 'air' : 'sea'] = 1; return; }
      var o = byText[text] = { s: s, text: text };
      o[s.air ? 'air' : 'sea'] = 1;
      list.push(o);
    });
    ctx.save();
    ctx.font = 'bold ' + fs + 'px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    list.forEach(function (o) {
      var s = o.s, text = o.text, ic = fs + 13, both = o.air && o.sea ? 2 : 1, best = null, tw = ctx.measureText(text).width + 26 + (ic + 2) * both, th = fs + 13;
      // 線にそって先へずらしながら、海の上で、ほかの板と重ならない所をさがす
      for (var d = 60; d < 900 && !best; d += 22) for (var i = 1, sum = 0; i < s.line.length; i++) {
        var a = sx(s.line[i - 1]), b = sx(s.line[i]), q = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (sum + q >= d) {
          var f = (d - sum) / q, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          [[0, 0], [-tw * 0.42, 0], [tw * 0.42, 0]].some(function (o) {
            var r = { x: x - tw / 2 + o[0], y: y - th / 2, w: tw, h: th, a: ang };
            if (r.x < 4 || r.x + tw > w - 4 || r.y < 4 || r.y + th > h - 4 || !sea(r) || done.some(function (o) { return r.x < o.x + o.w + 5 && o.x < r.x + r.w + 5 && r.y < o.y + o.h + 4 && o.y < r.y + r.h + 4; })) return false;
            best = r; return true;
          });
          break;
        }
        sum += q;
      }
      if (!best) return;
      done.push(best);
      var col = s.air ? '#5b84bd' : '#4a9296', px = best.x + 7, my = best.y + best.h / 2;
      ctx.globalAlpha = here0(s) || lane ? 1 : 0.88;
      ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.strokeStyle = col; ctx.lineWidth = 1.3;
      self._roundRect(ctx, best.x, best.y, best.w, best.h, best.h / 2); ctx.fill(); ctx.stroke();
      [o.air && 'hikoki', o.sea && 'ferry'].forEach(function (k) { if (k) { ns.drawIcon(ctx, k, px + ic / 2, my, ic) || ctx.fillText(k === 'ferry' ? '⛴' : '✈', px, my); px += ic + 2; } });
      ctx.fillStyle = '#12305c'; ctx.fillText(text, px, my + 0.5);
      ctx.save(); ctx.translate(best.x + best.w - 11, my); ctx.rotate(best.a); ctx.scale(0.62, 0.62);      // 進む向きの矢じり
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
    });
    ctx.restore();
  };

  // ---------- 右下の小さな地図 ----------
  function txt(g, s, x, y, size, col) { g.font = '900 ' + size + 'px ' + FONT; g.lineWidth = size * 0.26; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,40,80,.8)'; g.strokeText(s, x, y); g.fillStyle = col || '#fff'; g.fillText(s, x, y); }
  // 4人・目的地・届け先・台風・貧乏神。at(x,y) は、地図の座標を小さな地図の座標に直す
  function marks(self, g, at, W, H, big) {
    var st = self.gameState, t = self.animTime, inn = function (q) { return q[0] > -20 && q[0] < W + 20 && q[1] > -20 && q[1] < H + 30; };
    var cur = st.players[st.currentPlayerIndex], me = cur && cur.isHuman ? cur : st.players.filter(function (p) { return p.isHuman; })[0];
    if (st.treasure) { var tn = ns.NODE_MAP[st.treasure.id], ta = at(tn.x, tn.y); if (inn(ta)) { ns.drawIcon(g, 'takarabune', ta[0], ta[1] + 12, 30); } }
    var pos = st.players.map(function (p) { var q = self.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId], a = at(q.x, q.y); return { p: p, x: a[0], y: a[1] }; });
    pos.forEach(function (a, i) { a.x += 15 * pos.filter(function (b, j) { return j < i && Math.hypot(a.x - b.x, a.y - b.y) < 15; }).length; });
    pos.forEach(function (a) {
      if (!inn([a.x, a.y])) return;
      var on = cur && a.p.id === cur.id;
      if (on) { g.strokeStyle = '#ffeb3b'; g.lineWidth = 4; g.beginPath(); g.arc(a.x, a.y, 15 + Math.abs(Math.sin(t * 4)) * 6, 0, 7); g.stroke(); }
      g.fillStyle = ns.CHARACTERS[a.p.id].color; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(a.x, a.y, on ? 11 : 8, 0, 7); g.fill(); g.stroke();
      if (st.binbougami && st.binbougami.holderId === a.p.id) { g.font = '20px sans-serif'; g.fillStyle = '#000'; g.fillText(st.binbougami.isKing ? '🌪️' : '👹', a.x, a.y - 19); }
    });
    if (!self.hideDest) {
      var d = ns.NODE_MAP[st.destinationId], da = at(d.x, d.y), dx = da[0], dy = da[1] - Math.abs(Math.sin(t * 4)) * 6;
      if (inn(da)) {
        g.fillStyle = '#ff1744'; g.strokeStyle = '#fff'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx - 9, dy - 16); g.arc(dx, dy - 20, 10, Math.PI * 0.85, Math.PI * 0.15); g.closePath(); g.stroke(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(dx, dy - 20, 4, 0, 7); g.fill();
        if (big) txt(g, d.shortName, Math.max(70, Math.min(W - 70, dx)), dy - 44 < 40 ? dy + 20 : dy - 44, 22, '#ffe082');
      }
    }
  }
  function frame(self, g, at) {
    var hw = self.viewW / 2 / self.zoom, hh = self.viewH / 2 / self.zoom, a = at(self.camX - hw, self.camY - hh), b = at(self.camX + hw, self.camY + hh);
    g.strokeStyle = '#ff6d00'; g.lineWidth = 3; g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
  }

  // 沖縄県全体
  var LAB = [['沖縄本島', 'nago_bt', 34, 40], ['宮古', 'hirara', 8, 28], ['八重山', 'ishigaki_port', 0, 30], ['大東', 'mdaito', -4, 30], ['久米島', 'kume_port', -28, -20], ['奄美', 'am_naze', -34, 0]];
  function prefecture(self, c) {
    var st = self.gameState, g = c.getContext('2d'), W = c.width, H = c.height, V = ns.VIEW, k = Math.min(W / V.w, H / V.h), ox = (W - V.w * k) / 2 - V.x * k, oy = (H - V.h * k) / 2 - V.y * k, t = self.animTime, at = function (x, y) { return [x * k + ox, y * k + oy]; }, cl = function (v, m) { return Math.max(14, Math.min(m - 14, v)); };
    if (ns.KIDS) { g.fillStyle = SEA; g.fillRect(0, 0, W, H); }
    self._prefAt = { k: k, ox: ox, oy: oy };
    g.drawImage(self.overview, ox, oy, ns.WORLD_WIDTH * k, ns.WORLD_HEIGHT * k);
    g.save(); g.scale(k, k); openBoxes().forEach(function (b) { inset(g, b, 1 / k); }); g.restore();
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    // 島は小さいので、駅のある所に点を打つ
    g.fillStyle = '#4c9a57';
    ns.STATIONS.forEach(function (n) { if (!n.isAbroad && !n.isSea) g.fillRect(n.x * k + ox - 1.6, n.y * k + oy - 1.6, 3.2, 3.2); });
    LAB.forEach(function (l) { var n = ns.NODE_MAP[l[1]]; if (n && !ns.KIDS) txt(g, l[0], cl(n.x * k + l[2], W - 20), cl(n.y * k + l[3], H), 20); });
    openBoxes().forEach(function (b) { txt(g, b.id === 'world' ? '世界' : b.title, (b.x0 + b.x1) / 2 * k, (b.y1 * k) - 11, 17); });
    if (st && st.typhoon) {
      var z = ns.REGION_CENTER[st.typhoon.region], x = z.x * k, y = z.y * k;
      g.fillStyle = 'rgba(213,0,0,' + (0.22 + 0.12 * Math.sin(t * 4)) + ')'; g.strokeStyle = '#ff5252'; g.lineWidth = 3; g.setLineDash([7, 5]);
      g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(x, y); g.rotate(-t * 2); g.font = '40px sans-serif'; g.fillStyle = '#000'; g.fillText('🌀', 0, 2); g.restore();
      txt(g, '欠航 あと' + st.typhoon.left + 'か月', Math.max(92, Math.min(W - 92, x)), y > H / 2 ? y - 52 : y + 52, 22, '#ffeb3b');
    }
    if (st) marks(self, g, at, W, H, false);
    frame(self, g, at);
    g.restore();
  }

  // いま見ている地域。地図の中心が入っている図を選ぶ（近い島の図があればそれを、なければまわりの海を出す）
  var OPEN = 2600;
  function pickArea(x, y) {
    var best = null, bs = 1.35;
    ns.MAPGEO.mini.concat(openBoxes().map(function (b) { return { id: b.id, name: b.title, box: [b.x0, b.y0, b.x1, b.y1], inset: b }; })).forEach(function (a) {
      var b = a.box, s = Math.max(Math.abs(x - (b[0] + b[2]) / 2) / (b[2] - b[0]) * 2, Math.abs(y - (b[1] + b[3]) / 2) / (b[3] - b[1]) * 2);
      if (s < bs) { bs = s; best = a; }
    });
    if (best) return best;
    x = Math.round(x / 1500) * 1500; y = Math.round(y / 1500) * 1500;
    return { id: 'sea' + x + '_' + y, name: '海の上', box: [x - OPEN, y - OPEN * 0.7, x + OPEN, y + OPEN * 0.7] };
  }
  var DOT = { plus: '#3c86e2', minus: '#e4574c', card: '#f8c52c', shop: '#2e7d32', event: '#ff8a2b', nice: '#a45de0', peace: '#ffffff', sea: '#00838f', sky: '#5b84d6' };
  function regional(self, c) {
    var g = c.getContext('2d'), W = c.width, H = c.height, me = self.gameState && self.busVisualPos[self.gameState.currentPlayerIndex], far = self.zoom < 0.12 && me, a = far ? pickArea(me.x, me.y) : pickArea(self.camX, self.camY), b = a.box, st = self.gameState;
    var k = Math.min(W / (b[2] - b[0]), H / (b[3] - b[1])), ox = W / 2 - (b[0] + b[2]) / 2 * k, oy = H / 2 - (b[1] + b[3]) / 2 * k, at = function (x, y) { return [x * k + ox, y * k + oy]; };
    var img = null;
    if (!a.inset && a.id.indexOf('sea') !== 0) { img = self._mini[a.id]; if (!img) { img = self._mini[a.id] = new Image(); img.src = 'assets/map/r_' + a.id + '.webp'; } }
    var own = st ? Object.keys(st.ownership).length + '_' + st.month + '_' + st.currentPlayerIndex + JSON.stringify(ns.routeOpen) + ns.viewPeace : '', key = a.id + '|' + W + '|' + own + '|' + (img && img.complete && img.naturalWidth ? 1 : 0);
    // 動かない部分は1枚の絵にして使い回す
    if (!self._reg || self._reg.key !== key) {
      var cv = (self._reg && self._reg.cv) || document.createElement('canvas');
      cv.width = W; cv.height = H;
      var q = cv.getContext('2d');
      q.fillStyle = SEA; q.fillRect(0, 0, W, H);
      q.drawImage(self.overview, ox, oy, ns.WORLD_WIDTH * k, ns.WORLD_HEIGHT * k);
      if (img && img.naturalWidth) q.drawImage(img, b[0] * k + ox, b[1] * k + oy, (b[2] - b[0]) * k, (b[3] - b[1]) * k);
      q.save(); q.translate(ox, oy); q.scale(k, k);
      openBoxes().forEach(function (s) { inset(q, s, 1 / k); });
      bases(q);
      q.lineCap = q.lineJoin = 'round';
      if (self._paths) Object.keys(ns.EDGE).forEach(function (id) {
        var e = ns.EDGE[id];
        if (!self._paths[id] || ns.hiddenEdge(e) || e.box[2] * k + ox < 0 || e.box[0] * k + ox > W || e.box[3] * k + oy < 0 || e.box[1] * k + oy > H) return;
        var air = e.kind === 'air', sea = e.kind === 'sea';
        q.strokeStyle = air ? 'rgba(62,104,190,.55)' : sea ? '#ffffff' : e.kind === 'hw' ? '#3fa368' : e.kind === 'rail' ? '#d84343' : '#8f9aa5';
        q.lineWidth = (air || sea ? 2 : e.kind === 'road' ? 3 : 4) / k; q.setLineDash(air ? [2 / k, 6 / k] : sea ? [7 / k, 6 / k] : []);
        q.stroke(self._paths[id]);
      });
      q.restore();
      ns.NODES.forEach(function (n) {
        var p = at(n.x, n.y), big = n.type === 'station';
        if (big || ns.hidden(n) || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) return;
        q.fillStyle = DOT[n.eff || n.type]; q.beginPath(); q.arc(p[0], p[1], n.type === 'peace' ? 5 : 3.4, 0, 7); q.fill();
        if (n.type === 'peace') { q.strokeStyle = '#2a7f86'; q.lineWidth = 2.4; q.stroke(); }
      });
      // 駅：持ち主がいれば、その社長の色（全部買いしめた駅は金のふち）
      ns.STATIONS.forEach(function (n) {
        var p = at(n.x, n.y);
        if (p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H || ns.hidden(n)) return;
        var o = st ? n.properties.map(function (r) { return st.ownership[r.id]; }) : [], has = [0, 1, 2, 3].map(function (i) { return o.filter(function (v) { return v === i; }).length; }), m = Math.max.apply(null, has), who = m ? has.indexOf(m) : -1;
        q.fillStyle = who < 0 ? '#ffffff' : ns.CHARACTERS[who].color; q.strokeStyle = m === n.properties.length ? '#ffd740' : '#e8730c'; q.lineWidth = m === n.properties.length ? 4 : 3;
        q.beginPath(); q.arc(p[0], p[1], 6.5, 0, 7); q.fill(); q.stroke();
      });
      self._reg = { key: key, cv: cv };
    }
    g.drawImage(self._reg.cv, 0, 0);
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (st) marks(self, g, at, W, H, true);
    frame(self, g, at);
    var fs = 12 * Math.max(2, Math.min(3.4, W / (c.clientWidth || W / 2)));   // 小さく表示する画面でも、読める大きさに
    g.font = '900 ' + fs + 'px ' + FONT;
    var w = g.measureText(a.name).width + fs;
    g.fillStyle = 'rgba(18,60,100,.86)'; g.fillRect(0, 0, w, fs * 1.5); g.fillStyle = '#fff'; g.fillText(a.name, w / 2, fs * 0.8);
    g.restore();
    self._regAt = { k: k, ox: ox, oy: oy };
  }

  R._drawMinimap = function () {
    var self = this, c = this.minimap = this.minimap || document.getElementById('minimap'), r = this.regionmap = this.regionmap || document.getElementById('regionmap');
    if (!c || !this.overview.naturalWidth) return;
    this._mini = this._mini || {};
    if (!c._bound) {
      c._bound = true;
      var bind = function (el, to) {
        var jump = function (e) { var b = el.getBoundingClientRect(), q = to((e.clientX - b.left) / b.width * el.width, (e.clientY - b.top) / b.height * el.height); self.focusOn(q[0], q[1]); };
        el.addEventListener('mousedown', jump);
        el.addEventListener('mousemove', function (e) { if (e.buttons) jump(e); });
      };
      bind(c, function (x, y) { var q = self._prefAt; return [(x - q.ox) / q.k, (y - q.oy) / q.k]; });
      bind(r, function (x, y) { var q = self._regAt; return q ? [(x - q.ox) / q.k, (y - q.oy) / q.k] : [self.camX, self.camY]; });
    }
    prefecture(this, c);
    if (r) regional(this, r);
  };
})(window.OkinawaBusTetsu);
