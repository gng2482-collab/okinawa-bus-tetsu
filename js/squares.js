// 沖縄バス鉄 - 道・海・空の途中のマス
// 桃太郎電鉄と同じ「物件・プラス（青）・マイナス（赤）・カード（黄）・売り場」を基本にし、
// びっくり・勝負・宝くじ・クイズは「イベント駅」1種類にまとめる（止まるまで、どれが起きるか分からない）
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  // 種類と割合（％）。高速と空は、速く進めるかわりにマイナスを多くする
  var MIX = {
    road: { plus: 36, minus: 26, card: 22, event: 14, shop: 1.5 },
    hw: { minus: 80, event: 20 }
  };
  // 海・空のマスの中身。null は、いつもの海・空のできごと
  var LANE = { sea: ['minus', null, 'plus', null, 'card', 'minus', null, 'plus'], sky: ['minus', 'minus', 'card', 'minus', null, 'minus', 'plus'] };
  var laneN = { sea: 0, sky: 0 };
  ns.laneEffect = function (kind) { return LANE[kind][laneN[kind]++ % LANE[kind].length]; };
  ns.SQUARE = {
    plus: 'プラス駅', minus: 'マイナス駅', card: 'カード駅', nice: 'ナイスカード駅', shop: 'カード売場', event: 'イベント駅', peace: '島の記憶'
  };
  // ナイスカード駅は、遠くまで行ったごほうびの場所だけに残す
  ns.NICE_KEEP = ['nice_kaichu', 'nice_yanbaru', 'kaberu', 'toka_south', 'hatenohama', 'hoshino', 'toriike', 'uganzaki', 'saisan', 'kume_ara'];
  var SHOPS = [['kyuko', 'tokkyu', 'bus111', 'freepass', 'shisa_charm', 'route58_jam'], ['tokkyu', 'yanbaru_exp', 'yuirail_13', 'sky_ticket', 'osusowake', 'uchina_discount'], ['kyuko', 'bus111', 'ferry_pass', 'airport_shuttle', 'card_steal', 'typhoon_call']];
  var GAP = 58, STEP = { road: 112, bridge: 112, hw: 330 };   // マスとマスの、いちばん近くてよい間隔・ならべる間隔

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
    var made = { road: {}, hw: {} }, total = { road: 0, hw: 0 }, shopN = 0, grid = {}, C = 80;
    var cell = function (x, y) { return Math.floor(x / C) + '_' + Math.floor(y / C); };
    var put = function (n) { var k = cell(n.x, n.y); (grid[k] = grid[k] || []).push(n); };
    var free = function (x, y) {
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
        if ((grid[cell(x + i * C, y + j * C)] || []).some(function (n) { return Math.hypot(n.x - x, n.y - y) < GAP; })) return false;
      }
      return true;
    };
    ns.NODES.forEach(put);
    // となりと同じ種類が続かないようにしながら、割合にいちばん足りないものを選ぶ
    var choose = function (near, k) {
      var best = null, bs = -1e9, M = MIX[k];
      Object.keys(M).forEach(function (t) {
        if (t === 'shop' && 100 * (made[k][t] || 0) / (total[k] + 20) >= M[t]) return;
        var s = M[t] - 100 * (made[k][t] || 0) / (total[k] + 1) - (near.indexOf(t) === -1 || k === 'hw' && t === 'minus' ? 0 : t === 'shop' ? 99 : 26) + rnd() * 9;
        if (s > bs) { bs = s; best = t; }
      });
      made[k][best] = (made[k][best] || 0) + 1; total[k]++;
      return best;
    };
    // 高速は下道のマスと重なりやすいので、先に置く。2回目は、すき間の長い所だけ、間隔をつめて置く
    [[GAP, 0], [43, 168]].forEach(function (pass) {
    GAP = pass[0];
    Object.keys(ns.EDGE).sort(function (a, b) { return (ns.EDGE[b].kind === 'hw') - (ns.EDGE[a].kind === 'hw'); }).forEach(function (key) {
      var e = ns.EDGE[key], step = STEP[e.kind];
      if (!step || e.len < pass[1] || pass[1] && e.kind === 'hw') return;
      // いくつ置くかを多いほうから試し、いちばん多く置けた並べ方にする
      var pts = [];
      for (var want = Math.min(6, Math.floor(e.len / step + 0.12)); want > pts.length; want--) {
        var tryPts = [];
        for (var i = 1; i <= want; i++) {
          var c = e.len * i / (want + 1), got = null;
          [0, 8, -8, 16, -16, 26, -26, 38, -38].some(function (o) {
            if (c + o < GAP * 0.9 || c + o > e.len - GAP * 0.9) return false;
            var q = pointAt(e.path, c + o);
            if (!free(q.p[0], q.p[1]) || tryPts.some(function (w) { return Math.hypot(w.p[0] - q.p[0], w.p[1] - q.p[1]) < GAP; })) return false;
            got = q; return true;
          });
          if (got) tryPts.push(got);
        }
        if (tryPts.length > pts.length) pts = tryPts;
      }
      if (!pts.length) return;
      var A = ns.NODE_MAP[e.a], B = ns.NODE_MAP[e.b], ids = [e.a], start = 0, from = e.path[0], k = e.kind === 'hw' ? 'hw' : 'road';
      delete ns.EDGE[key];
      A.edges.splice(A.edges.indexOf(e.b), 1);
      B.edges.splice(B.edges.indexOf(e.a), 1);
      var near = A.edges.concat(B.edges).map(function (id) { return ns.NODE_MAP[id].type; }).concat(A.type, B.type);
      pts.forEach(function (q, i) {
        var t = choose(near, k), home = i < pts.length / 2 ? A : B;
        near.push(t);
        var n = { id: 'way_' + e.a + '_' + e.b + '_' + (i + 1), type: t, name: A.shortName + '〜' + B.shortName + ' の道', shortName: ns.SQUARE[t], region: home.region, busRoute: k === 'hw' ? '高速バス' : '路線バス', edges: [], x: q.p[0], y: q.p[1], isWay: true };
        if (k === 'hw') n.isHighway = true;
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
    });
  };
  ns.SHOP_EXTRA = {};
})(window.OkinawaBusTetsu);
