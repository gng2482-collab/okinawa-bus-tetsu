// 沖縄バス鉄 - 道の途中のマス。駅と駅のあいだの道に、物件ではないマスを足す（駅の数と地図はそのまま）
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  // 種類と割合（足すマスのうち何％か）
  var MIX = { happen: 25, plus: 18, minus: 15, card: 13, duel: 11, luck: 9, quiz: 4, nice: 3, shop: 2 };
  ns.SQUARE = {
    plus: 'プラス駅', minus: 'マイナス駅', card: 'カード駅', nice: 'ナイスカード駅', shop: 'カード売場', quiz: 'クイズ駅',
    happen: 'びっくり駅', duel: '勝負駅', luck: '宝くじ駅'
  };
  var SHOPS = [['kyuko', 'tokkyu', 'bus111', 'freepass', 'shisa_charm', 'route58_jam'], ['tokkyu', 'yanbaru_exp', 'yuirail_13', 'sky_ticket', 'osusowake', 'uchina_discount'], ['kyuko', 'bus111', 'ferry_pass', 'airport_shuttle', 'card_steal', 'typhoon_call']];
  var GAP = 35;   // マスとマスの、いちばん近くてよい間隔

  // 道の線を長さ d の所で分けるための点を返す
  function pointAt(path, d) {
    for (var i = 1, s = 0; i < path.length; i++) {
      var a = path[i - 1], b = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (s + l >= d || i === path.length - 1) { var f = l ? Math.min(1, (d - s) / l) : 0; return { i: i, p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] }; }
      s += l;
    }
  }

  ns.addSquares = function (addEdge) {
    var seed = 20261227, rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    var made = {}, total = 0, shopN = 0, grid = {};
    var cell = function (x, y) { return Math.floor(x / 60) + '_' + Math.floor(y / 60); };
    var put = function (n) { var k = cell(n.x, n.y); (grid[k] = grid[k] || []).push(n); };
    var free = function (x, y) {
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
        if ((grid[cell(x + i * 60, y + j * 60)] || []).some(function (n) { return Math.hypot(n.x - x, n.y - y) < GAP; })) return false;
      }
      return true;
    };
    ns.NODES.forEach(put);
    // となりと同じ種類が続かないようにしながら、割合にいちばん足りないものを選ぶ
    var choose = function (near) {
      var best = null, bs = -1e9;
      Object.keys(MIX).forEach(function (t) {
        var s = MIX[t] / 100 * (total + 6) - (made[t] || 0) + rnd() * 1.6 - (near.indexOf(t) !== -1 ? 50 : 0);
        if (s > bs) { bs = s; best = t; }
      });
      made[best] = (made[best] || 0) + 1; total++;
      return best;
    };
    Object.keys(ns.EDGE).forEach(function (key) {
      var e = ns.EDGE[key];
      if (e.kind !== 'road' && e.kind !== 'bridge' && e.kind !== 'hw') return;
      var want = e.len < 72 ? 0 : e.len < 165 ? 1 : e.len < 300 ? 2 : 3, pts = [];
      for (; want > 0 && !pts.length; want--) {
        for (var i = 1; i <= want; i++) {
          var c = e.len * i / (want + 1), got = null;
          [0, 8, -8, 16, -16, 26, -26].some(function (o) {
            var q = pointAt(e.path, c + o);
            if (!free(q.p[0], q.p[1]) || pts.some(function (w) { return Math.hypot(w.p[0] - q.p[0], w.p[1] - q.p[1]) < GAP; })) return false;
            got = q; return true;
          });
          if (got) pts.push(got);
        }
      }
      if (!pts.length) return;
      var A = ns.NODE_MAP[e.a], B = ns.NODE_MAP[e.b], ids = [e.a], start = 0, from = e.path[0];
      delete ns.EDGE[key];
      A.edges.splice(A.edges.indexOf(e.b), 1);
      B.edges.splice(B.edges.indexOf(e.a), 1);
      var near = A.edges.concat(B.edges).map(function (id) { return ns.NODE_MAP[id].type; }).concat(A.type, B.type);
      pts.forEach(function (q, i) {
        var t = choose(near), home = i < pts.length / 2 ? A : B;
        near.push(t);
        var n = { id: 'way_' + e.a + '_' + e.b + '_' + (i + 1), type: t, name: A.shortName + '〜' + B.shortName + ' の道', shortName: ns.SQUARE[t], region: home.region, busRoute: '路線バス', edges: [], x: q.p[0], y: q.p[1], isWay: true };
        // もとの両端がマイナス駅などのときは、駅名の代わりにいる場所の名前を使う
        if (A.type !== 'station' || B.type !== 'station') n.name = (A.type === 'station' ? A.shortName : A.name) + '〜' + (B.type === 'station' ? B.shortName : B.name);
        if (t === 'shop') ns.SHOP_EXTRA[n.id] = SHOPS[shopN++ % SHOPS.length];
        ns.NODES.push(n); ns.NODE_MAP[n.id] = n; put(n);
        ids.push(n.id);
        addEdge(ids[i], n.id, e.kind, [from].concat(e.path.slice(start + (i ? 0 : 1), q.i), [q.p]));
        from = q.p; start = q.i;
      });
      addEdge(ids[ids.length - 1], e.b, e.kind, [from].concat(e.path.slice(start)));
    });
  };
  ns.SHOP_EXTRA = {};
})(window.OkinawaBusTetsu);
