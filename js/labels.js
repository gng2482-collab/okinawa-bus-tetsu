// 沖縄バス鉄 - 地図の文字の置き場所。駅名どうし・マス・絵と重ならない所を、はじめに1回だけ計算する
(function (ns) {
  var R = ns.MapRenderer.prototype, FONT = '"Hiragino Maru Gothic ProN", "Yu Gothic", sans-serif', lay = null;
  function hit(a, b) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); }
  function sized(n) { return n.type === 'station' ? 12.5 : n.type === 'peace' ? 12 : 10.5; }
  function named(n) { return n.type === 'station' || !n.isWay && (n.type === 'shop' || n.type === 'nice' || n.type === 'peace' || n.isHighway && !ns.KIDS); }

  // 駅名を置く四角を決める。候補は、下・上・右・左と、少しずらした下と上
  function plan(self, ctx) {
    var C = 200, grid = {}, put = function (box, w, own) {
      var b = [box[0], box[1], box[2], box[3], w, own];
      for (var i = Math.floor(b[0] / C); i <= Math.floor(b[2] / C); i++) for (var j = Math.floor(b[1] / C); j <= Math.floor(b[3] / C); j++) (grid[i + '_' + j] = grid[i + '_' + j] || []).push(b);
      return b;
    };
    var mark = {};
    Object.keys(ns.SPOTS).forEach(function (id) { mark[id] = 1; });
    ns.PROJECTS.forEach(function (j) { mark[j.nodeId] = 1; });
    ns.FEST.forEach(function (f) { f.at.forEach(function (id) { mark[id] = 1; }); });
    ns.NODES.forEach(function (n) {
      if (n.type === 'sky') return;
      var st = n.type === 'station', r = st ? 18 : n.type === 'peace' ? 14 : 12;
      put([n.x - r, n.y - r, n.x + r, n.y + r + (st ? 7 : 0)], 6, n.id);
      if (mark[n.id]) put([n.x - 31, n.y - 35, n.x - 4, n.y - 6], 6, n.id);      // 「!」と行事の印
      if (n.isPort || n.isAirport) put([n.x + 12, n.y - 28, n.x + (n.isPort && n.isAirport ? 50 : 32), n.y - 4], 2, n.id);
    });
    (self._marks || []).forEach(function (m) { var h = 25 * m.s; put([m.x - h, m.y - h, m.x + h, m.y + h], 2, 0); });
    lay = {};
    ctx.save();
    ns.NODES.filter(named).sort(function (a, b) { return (b.type === 'station') - (a.type === 'station'); }).forEach(function (n) {
      var f = sized(n), h = f * 1.25, r = n.type === 'station' ? 18 : n.type === 'peace' ? 14 : 12, dn = n.type === 'station' ? 27 : r + 2, up = ns.KIDS ? f * 0.6 : 0, best = null;
      ctx.font = 'bold ' + f + 'px ' + FONT;
      var w = ctx.measureText(n.shortName).width, s = w / 2;
      [[0, dn, 0], [0, -r - 3 - h, 5], [r + 6 + s, -h / 2, 8], [-r - 6 - s, -h / 2, 8], [s * 0.6, dn, 4], [-s * 0.6, dn, 4], [s * 0.7 + 8, -r - 2 - h, 9], [-s * 0.7 - 8, -r - 2 - h, 9], [0, dn + 13, 10], [0, -r - 17 - h, 12], [r + 6 + s, dn - 8, 11], [-r - 6 - s, dn - 8, 11]].forEach(function (c) {
        var x = n.x + c[0], y = n.y + c[1], b = [x - s - 2, y - 1 - up, x + s + 2, y + h + 1], cost = c[2], seen = [];
        for (var i = Math.floor(b[0] / C); i <= Math.floor(b[2] / C); i++) for (var j = Math.floor(b[1] / C); j <= Math.floor(b[3] / C); j++) (grid[i + '_' + j] || []).forEach(function (o) {
          if (seen.indexOf(o) !== -1) return;
          seen.push(o); cost += hit(b, o) * o[4] / 10;
        });
        if (!best || cost < best.cost) best = { x: x, y: y, box: b, cost: cost, f: f };
      });
      lay[n.id] = best;
      put(best.box, 8, 0);
    });
    ctx.restore();
  }
  ns.labelPlan = function () { return lay; };

  // 画面の上にのっているボタンや小さな地図の場所（0.4秒ごとに測る）
  function overlays(self) {
    var now = performance.now();
    if (self._ovAt && now - self._ovAt < 400) return self._ov;
    self._ovAt = now;
    var o = self.canvas.getBoundingClientRect();
    self._ov = [].slice.call(document.querySelectorAll('.map-controls > *, .minimap, #turn-banner, .map-legend, #action-panel, #watch-bar, #move-guide-bar')).map(function (e) { var b = e.getBoundingClientRect(); return [b.left - o.left, b.top - o.top, b.right - o.left, b.bottom - o.top]; }).filter(function (b) { return b[2] > b[0]; });
    return self._ov;
  }
  ns.overlays = overlays;
  // 地図の座標で、いま文字を置けない四角（バスと顔・ボタンの下）
  function busy(self) {
    var k = self.markScale(), z = self.zoom, st = self.gameState, l = [];
    if (st) {
      var at = {};
      st.players.forEach(function (p) { (at[p.nodeId] = at[p.nodeId] || []).push(p); });
      st.players.forEach(function (p) {
        var q = self.busVisualPos[p.id] || ns.NODE_MAP[p.nodeId], g = at[p.nodeId], a = g.indexOf(p) / g.length * Math.PI * 2 - Math.PI / 2, m = g.length > 1, x = q.x + (m ? Math.cos(a) * 20 * k : 0), y = q.y - 16 + (m ? Math.sin(a) * 14 * k : 0);
        l.push([x - 22 * k, y - 40 * k, x + 22 * k, y + 15 * k]);
      });
    }
    var now = performance.now();
    Object.keys(self.bubbles).forEach(function (id) { var b = self.bubbles[id]; if (b.box && b.until > now) l.push(b.box); });      // 吹き出しの下
    overlays(self).forEach(function (b) { l.push([(b[0] - self.viewW / 2) / z + self.camX, (b[1] - self.viewH / 2) / z + self.camY, (b[2] - self.viewW / 2) / z + self.camX, (b[3] - self.viewH / 2) / z + self.camY]); });
    return l;
  }
  // 駅名は、マスを全部描いたあとに、まとめて描く。バスやボタンに一部がかくれる名前は、出さない
  var nodes0 = R._drawNodes;
  R._drawNodes = function (ctx, t) {
    nodes0.call(this, ctx, t);
    this._labBox = [];
    if (this.zoom < 0.42 || !this._marks) return;
    if (!lay) plan(this, ctx);
    var V = this.view, no = busy(this), self = this, order = this._drawOrder;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
    order.forEach(function (n) {
      var l = lay[n.id];
      if (!l || n.x < V.x0 || n.x > V.x1 || n.y < V.y0 || n.y > V.y1 || ns.hidden(n) || no.some(function (b) { return hit(b, l.box) > 6; })) return;
      var st = n.type === 'station';
      self._labBox.push(l.box);
      ctx.font = 'bold ' + l.f + 'px ' + FONT;
      ctx.lineWidth = st ? 4 : 3.2; ctx.strokeStyle = 'rgba(255,255,255,.96)';
      ctx.strokeText(n.shortName, l.x, l.y);
      ctx.fillStyle = st ? '#1a237e' : n.type === 'peace' ? '#1d5f66' : n.type === 'shop' ? '#1b5e20' : n.type === 'nice' ? '#ad1457' : '#263238';
      ctx.fillText(n.shortName, l.x, l.y);
    });
    ctx.restore();
  };

  // ---------- うかび上がる文字：ほかの文字・吹き出し・バスと重ならないように、下へ積む ----------
  R._drawFloats = function (ctx) {
    var k = this.markScale(), used = [], self = this, now = performance.now(), st = this.gameState, F = 27;
    ctx.save();
    ctx.font = '900 ' + F * k + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    this.floatingTexts.slice().sort(function (a, b) { return a.t0 - b.t0; }).forEach(function (ft) {
      var w = ctx.measureText(ft.text).width / 2 + 8 * k, h = F * 0.72 * k, x = ft.x, y = ft.y0 + 46 * k;      // バスの下から始める
      for (var i = 0; i < 12; i++) {
        var o = used.filter(function (u) { return Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < u[3] + h; })[0];
        if (!o) break;
        y = o[1] + o[3] + h + 2 * k;
      }
      used.push([x, y, w, h]);
      var a = now - ft.t0;
      ctx.globalAlpha = Math.min(1, ft.life * 5, a / 160 + 0.2);
      ctx.fillStyle = 'rgba(16,28,52,.86)';                                                                  // 地図の文字とまざらないよう、うしろに板をしく
      self._roundRect(ctx, x - w - 4 * k, y - h, w * 2 + 8 * k, h * 2, h); ctx.fill();
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, x, y + k);
    });
    ctx.restore();
  };
})(window.OkinawaBusTetsu);
