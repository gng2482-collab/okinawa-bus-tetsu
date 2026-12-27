// 沖縄バス鉄 - 行き先ボタンの名前。マスの名前ではなく「その向きに進むと、どこへ着くか」で付ける
(function (ns) {
  function short(n) { return isPlace(n) ? (n.isAirport ? n.shortName.replace(/空港$/, '') : n.shortName) : n.name.replace(/空港$/, ''); }
  function isPlace(n) { return n.type === 'station' || n.type === 'peace'; }
  // from から id へ進んだとき、その先にある駅を、近い順に返す（閉じている路線の先は数えない）。from は通ってきたマスの並びでもよい
  ns.ahead = function (from, id, max) {
    var seen = {}, out = [], q = [[id, 0]], air = ns.NODE_MAP[id].type === 'sky', sea = ns.NODE_MAP[id].type === 'sea';
    [].concat(from).forEach(function (x) { seen[x] = 1; });
    seen[id] = 1;
    while (q.length && out.length < (max || 3)) {
      var c = q.shift(), n = ns.NODE_MAP[c[0]];
      if (c[1] && (isPlace(n) || (air || sea) && n.type !== 'sky' && n.type !== 'sea')) { if (!(n.isSea && n.edges.length > 1 && sea)) { out.push(n); continue; } }
      n.edges.forEach(function (to) { if (!seen[to] && !ns.shut(ns.NODE_MAP[to])) { seen[to] = 1; q.push([to, c[1] + 1]); } });
    }
    return out;
  };
  var ARROW = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  ns.arrow = function (a, b) { return ARROW[(Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 4)) + 8) % 8]; };
  // 行き先の候補 ids に、たがいに見分けのつく名前をつける。path は今までに通ったマス、reach[id] はそこからの道
  ns.chipLabels = function (path, reach, ids) {
    var here = path[path.length - 1], res = {}, group = function () { var g = {}; ids.forEach(function (id) { (g[res[id]] = g[res[id]] || []).push(id); }); return Object.keys(g).map(function (k) { return g[k]; }).filter(function (l) { return l.length > 1; }); };
    var names = {};
    ids.forEach(function (id) {
      var n = ns.NODE_MAP[id], l = [];
      if (!isPlace(n)) ns.ahead(path.concat(reach[id]), id, 4).forEach(function (m) { var s = short(m); if (l.indexOf(s) === -1) l.push(s); });
      names[id] = l;
      res[id] = isPlace(n) ? n.shortName : l.length ? l[0] + ' 方面' : n.name.replace(/（.*）/, '');   // 行き止まりのときは、そのマスの名前
    });
    // 同じ名前があれば、もう1つ先の駅も足して見分ける
    group().forEach(function (g) {
      var t = g.map(function (id) { return names[id].slice(0, 2).join('・'); });
      if (t.every(function (v, i) { return v && t.indexOf(v) === i; })) g.forEach(function (id, i) { res[id] = t[i] + ' 方面'; });
    });
    // 同じ道の上に並んでいるときは、何マス先かを添える
    group().forEach(function (g) { g.forEach(function (id) { if (!isPlace(ns.NODE_MAP[id])) res[id] += '（' + ns.getDistance(here, id) + 'マス先）'; }); });
    // それでも同じなら、いまの道の名前か、マスの種類を添える
    group().forEach(function (g) {
      var t = g.map(function (id) { return ns.NODE_MAP[id].name.replace(/ の(道|空)$| 航路$/, ''); });
      g.forEach(function (id, i) { if (!isPlace(ns.NODE_MAP[id])) res[id] = res[id].replace(/（.*/, '') + '（' + (t.indexOf(t[i]) === t.lastIndexOf(t[i]) ? t[i] : t[i] + 'の' + ns.NODE_MAP[id].shortName) + '）'; });
    });
    group().forEach(function (g) { g.forEach(function (id, i) { res[id] += '①②③④⑤⑥'.charAt(i); }); });
    return res;
  };
  // 空のマスの名前：両はしの空港（まだ無い路線の空港は、ほかに無いときだけ使う）
  ns.NODES.forEach(function (n) {
    if (n.type !== 'sky' || n.isJunction) return;
    var end = n.edges.slice(0, 2).map(function (to) {
      var w = ns.wayTo(n.id, to), o = w.filter(function (q) { return !ns.NODE_MAP[q.id].gate; })[0];
      return short(ns.NODE_MAP[(n.gate ? w[0] : o || w[0]).id]);
    });
    n.name = end[0] === end[1] ? end[0] + 'の近くの空' : end.join('〜') + ' の空';
  });
})(window.OkinawaBusTetsu);
