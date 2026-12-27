// 沖縄バス鉄 - 右の「おしゃべり」。4人の顔が表情を変えながら会話する。順位や記録は、上のボタンで切り替える
// 会話の文は chatData.js、表情の絵は assets/faces.webp（1行に1人、9つの表情）
(function (ns) {
  var P = ns.Game.prototype, T = ns.TALK, KEY = 'okinawa_bus_tetsu_side', CODE = 'slacozhgw';   // 表情の並び：ほほえみ 大笑い 怒る 泣く びっくり ねむい はらぺこ 得意げ こまった
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function $(id) { return document.getElementById(id); }

  // ---------- 表情 ----------
  ns.face = function (id, f, cls) {
    var c = Math.max(0, CODE.indexOf(f || 's'));
    return '<i class="fc' + (cls ? ' ' + cls : '') + '" style="background-position:' + c * 12.5 + '% ' + id * 33.3334 + '%"></i>';
  };
  // セリフの種類から、表情を決める
  var FACE = { turn: 'sg', near: 'gl', far: 'wo', top: 'gl', last: 'wa', poor: 'cw', goal: 'l', goalLose: 'ac', nextNear: 'lg', nextFar: 'ow', plus: 'l', minus: 'co', buy: 'gl', mono: 'lg', up: 'g', buyout: 'g', buyoutLose: 'ac', binbouGet: 'oc', binbouPass: 'lg', king: 'o', jam: 'aw', skill: 'ag', air: 'ow', sea: 's', rail: 'l', cow: 's', sugar: 'l', taxi: 's', island: 'l', dice6: 'lo', dice1: 'oc', typhoon: 'wo', win: 'l', lose: 'cs', spring: 's', rain: 'w', summer: 'l', autumn: 's', winter: 'w' };
  var line0 = ns.lineOf;
  ns.lineOf = function (p, key) { ns._lineKey = key; return line0.apply(this, arguments); };
  function faceOf(key) { return pick((FACE[key] || 's').split('')); }

  // ---------- 会話の相手と、いまの顔 ----------
  var feed = null, faces = null, mood = {}, seen = {}, queue = [], nextAt = 0, busy = 0, unread = 0, lastDay = '';
  function tab() { return document.body.classList.contains('side-info') ? 'info' : 'chat'; }
  // 右の欄が見えていて、「おしゃべり」が出ているか
  function visible() { return tab() === 'chat' && !!feed && !matchMedia('(max-width: 1000px), (max-height: 520px), (max-width: 1100px) and (orientation: portrait)').matches; }
  function resting(st, p) {      // ふだんの顔：お金や順位で変わる
    if (p.money < 0) return 'c';
    if (st.binbougami.holderId === p.id) return 'w';
    var d = ns.getDistance(p.nodeId, st.destinationId);
    if (d <= 6) return 'g';
    if (ns.game._secret()) return 's';
    var r = ns.game._order().map(function (q) { return q.id; }).indexOf(p.id);
    return r === 0 && st.year * 12 + st.month > 17 ? 'g' : r === 3 && st.year * 12 + st.month > 17 ? 'w' : 's';
  }
  function paintFaces() {
    var g = ns.game, st = g.state;
    if (!st || !faces) return;
    var now = Date.now(), sec = g._secret(), ord = g._order().map(function (q) { return q.id; });
    st.players.forEach(function (p, i) {
      var b = faces.children[i], m = mood[i], talk = m && m.till > now, f = talk ? m.f : resting(st, p), rk = sec ? '？' : ord.indexOf(i) + 1, k = f + talk + rk + (st.currentPlayerIndex === i) + p.name;
      if (b._k === k) return;
      b._k = k;
      b.className = 'cf' + (st.currentPlayerIndex === i ? ' now' : '') + (talk ? ' talk-on' : '');
      b.innerHTML = ns.face(i, f) + '<b>' + rk + '位</b><span>' + p.name.replace(/社長$/, '') + '</span>';
    });
  }
  function setMood(i, f, ms) { mood[i] = { f: f, till: Date.now() + (ms || 5000) }; paintFaces(); }

  // ---------- 会話の欄に1つ足す ----------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function post(o) {
    if (!feed) return;
    var st = ns.game.state, day = st.year + '年目 ' + st.month + '月';
    if (day !== lastDay) { lastDay = day; var h = document.createElement('div'); h.className = 'c-day'; h.textContent = day; feed.appendChild(h); }
    var d = document.createElement('div'), me = o.id !== undefined && st.players[o.id].isHuman;
    d.className = 'c-msg' + (me ? ' me' : '') + (o.big ? ' big' : '');
    d.style.setProperty('--c', o.color || ns.CHARACTERS[o.id].color);
    d.innerHTML = (o.id !== undefined ? ns.face(o.id, o.f) : '<img src="' + o.img + '" alt="">') + '<div><b>' + esc(o.name || st.players[o.id].name) + '</b><p>' + (o.raw || esc(o.text)) + '</p>' +
      (o.fest !== undefined ? '<button data-fest="' + o.fest + '">📍 場所を見る</button>' : '') + '</div>';
    feed.appendChild(d);
    while (feed.children.length > 40) feed.removeChild(feed.firstChild);
    feed.scrollTop = feed.scrollHeight;
    if (o.id !== undefined) setMood(o.id, o.f, ns.readMs(o.text || o.raw) + 1200);
    if (!visible() && !document.body.classList.contains('m-side')) { unread++; badge(); }
  }
  function badge() { var b = document.querySelector('.m-chat'); if (b) b.classList.toggle('new', unread > 0); }

  // ---------- できごとへの反応（いままでの会話まど）も、右に出す ----------
  var BIG = { goal: 1, goalLose: 1, mono: 1, king: 1, binbouGet: 1, win: 1, buyoutLose: 1 };
  P._say = function (p, text, f) {
    var k = ns._lineKey; ns._lineKey = null;
    this._sayFace = { id: p.id, f: f || faceOf(k), big: !!BIG[k] };
    this._dialog(ns.CHARACTERS[p.id].avatar, p.name, ns.CHARACTERS[p.id].color, text);
    this._sayFace = null;
  };
  P._dialog = function (img, name, color, text) {
    if (!$('talk-box') || this._comSkipping()) return;
    var q = this._tq || (this._tq = []), s = this._sayFace || {};
    q.push({ img: img, name: name, color: color, text: text, id: s.id, f: s.f, big: s.big });
    if (q.length > 3) q.shift();
    queue = [];                       // ふだんの会話は、とちゅうでも切り上げる
    if (!this._tOn) this._talkNext();
  };
  var next0 = P._talkNext;
  P._talkNext = function () {
    var m = (this._tq || [])[0], self = this;
    if (m && this.state) { if (m.id !== undefined) post({ id: m.id, f: m.f, text: m.text, big: m.big }); else post({ img: m.img, name: m.name, color: m.color, raw: m.text }); }
    if (!visible()) {
      next0.call(this);
      var im = m && m.id !== undefined && document.querySelector('#talk-box .talk img');
      if (im) im.outerHTML = ns.face(m.id, m.f);
      return;
    }
    $('talk-box').innerHTML = '';
    if (!m) { this._tOn = false; nextAt = Date.now() + 4000; return; }
    this._tq.shift(); this._tOn = true;
    ns.sound.blip(m.name.length);
    this._tT = setTimeout(function () { self._talkNext(); }, ns.readMs(m.text) * 0.8 * (this.speedMode === 'fast' ? 0.6 : this._pace()));
  };

  // ---------- ふだんの会話 ----------
  function parse(s, map) {
    var fest, m = s.match(/ #(.+)$/);
    if (m) { s = s.slice(0, m.index); ns.FEST.some(function (f) { if (f.name === m[1]) { fest = f.i; return true; } }); }
    var l = s.split('|').map(function (x) { return { id: +x[0], f: x[1], text: x.slice(2).replace(/\{(\w)\}/g, function (_, k) { return map[k] === undefined ? '' : map[k]; }) }; });
    if (fest !== undefined) l[l.length - 1].fest = fest;
    return l;
  }
  // まだ出していない会話を1つ選ぶ。全部出たら、はじめから
  function bag(name, list, once) {
    if (!list || !list.length) return null;
    var s = seen[name] = seen[name] || [], c = list.filter(function (x) { return s.indexOf(x) === -1; });
    if (!c.length && once) return null;                                  // 同じ月に同じ話はしない
    if (!c.length) { seen[name] = s = s.slice(-1); c = list.filter(function (x) { return s.indexOf(x) === -1; }); if (!c.length) c = list; }
    var v = pick(c);
    s.push(v);
    return v;
  }
  function short(p) { return p.name.replace(/社長$/, ''); }
  // 4人それぞれの話し方で言う
  function voice(p, f, t) { return { id: p.id, f: f, text: t[p.id] }; }
  // いまの勝負のようすについての会話
  function live(g, st) {
    var o = g._order(), t = o.map(function (p) { return ns.calcTotalAssets(st, p); }), l = [], yen = ns.formatMoney, cur = st.players[st.currentPlayerIndex], other = pick(st.players.filter(function (p) { return p !== cur; }));
    var near = st.players.slice().sort(function (a, b) { return ns.getDistance(a.nodeId, st.destinationId) - ns.getDistance(b.nodeId, st.destinationId); })[0], nd = ns.getDistance(near.nodeId, st.destinationId), dest = ns.NODE_MAP[st.destinationId], early = st.year * 12 + st.month < 18, gap = yen(Math.max(100, t[0] - t[1]));
    var say = function (p, k, f) { return { id: p.id, f: f, text: ns.lineOf(p, k, st, near) }; };
    var far = Math.max.apply(null, st.players.map(function (p) { return ns.getDistance(p.nodeId, st.destinationId); }));
    if (near.id !== other.id && far > nd) l.push([voice(other, 'o', ns.KIDS ? ['一番近いのは、' + short(near) + 'だ！', '' + short(near) + 'が、一番近いよ！', short(near) + '、もうすぐだね〜。', short(near) + 'が、近いのう。'] : ['いちばん近いのは' + short(near) + 'か！ あと' + nd + 'マスだと！？', short(near) + '、あと' + nd + 'マスじゃん！ やばっ！', short(near) + '、もう着いちゃうのぉ？ あと' + nd + 'マスだって', '先頭は' + short(near) + 'じゃな。あと' + nd + 'マスか']), say(near, 'near', 'g')]);
    l.push([voice(other, other.id === 2 ? 'h' : 's', ns.KIDS ? ['目的地は、' + dest.shortName + 'だ！', dest.shortName + 'まで、走るよ！', dest.shortName + 'まで、行こう〜。', dest.shortName + 'まで、ゆっくり行くかの。'] : ['目的地は' + dest.shortName + '！ ' + dest.region + 'だな！ 行くぞ！', dest.shortName + 'なら、アタシの庭みたいなもんだし♪', dest.shortName + 'には、おいしいもの あるかなぁ', dest.shortName + 'か。' + dest.region + 'の、いい所じゃよ'])]);
    if (!early && !g._secret()) {
      l.push([say(o[0], 'top', 'g'), voice(o[1], 'a', ns.KIDS ? ['すぐに、おいつくぞ！', 'まけないよ！', 'まってよ〜。', 'まだ、わからんぞ。'] : ['あと' + gap + 'で、オレ様が1位だ！', 'あと' + gap + 'でしょ？ すぐ抜くし！', 'あと' + gap + 'かぁ。おかわり何杯ぶんかなぁ', 'あと' + gap + 'か。カメは最後に勝つんじゃよ'])]);
      l.push([say(o[3], 'last', 'w'), voice(o[2], 's', ns.KIDS ? ['ここからだ！', 'まだまだ、これから！', 'のんびり行こう〜。', '最後まで、わからんぞ。'] : ['その意気だ！ 勝負はこれからだ！', '最後の3か月で、大逆転あるからね！', 'いっしょに、のんびり追いかけようねぇ', '昔話では、うしろの者が勝つんじゃ'])]);
      if (t[0] - t[1] < Math.abs(t[0]) * 0.08) l.push([voice(o[1], 'g', ns.KIDS ? ['すぐうしろにいるぞ！', 'すぐうしろにいるよ！', 'もうすぐ、おいつくよ〜。', 'もうすぐじゃ。'] : [short(o[0]) + '！ うしろを見てみろ！', short(o[0]) + '、すぐ後ろにいるよ〜ん♪', short(o[0]) + '、もう背中が見えてるよぉ', short(o[0]) + 'や、うしろがカメだと油断したの']), voice(o[0], 'o', ns.KIDS ? ['なに！？', 'えっ！？', 'あれ〜？', 'なんと！'] : ['なにっ！？ いつのまに！', 'うそ、速っ！', 'あれぇ？ いつのまに？', 'なんと！'])]);
    }
    if (!early && g._secret()) l.push([voice(other, 'w', ['いまの1位は、だれなのだ…！', '順位、見えないとソワソワする〜！', 'だれが勝ってるのかなぁ', '順位が見えんと、どきどきするのう']), voice(st.players[(other.id + 1) % 4], 'g', ['発表まで、ひみつだ！', 'ふふーん、教えなーい♪', 'ひみつの味だねぇ', 'ほっほ、最後のお楽しみじゃ'])]);
    var poor = st.players.filter(function (p) { return p.money < 1500; })[0];
    if (poor) l.push([say(poor, 'poor', 'c')]);
    var bh = st.binbougami.holderId;
    if (!ns.KIDS && bh !== null && bh !== undefined) l.push([say(st.players[bh], 'binbouGet', 'c'), voice(st.players[(bh + 1) % 4], 'w', ['オレ様の屋根には、のせんぞ！', 'こっち来ないでー！ 走って逃げるよ！', 'お弁当あげるから、来ないでねぇ', 'ワシの甲羅は、満席じゃ'])]);
    return pick(l);
  }
  function choose(g) {
    var st = g.state, r = Math.random(), cur = st.players[st.currentPlayerIndex], map = { d: ns.NODE_MAP[st.destinationId].shortName, a: short(cur), n: ns.NODE_MAP[cur.nodeId].shortName }, v;
    if (st.month === 6 && !st._irei) { st._irei = 1; return parse(T.month[6][0], map); }
    // 自分の近くで、今月の行事があるとき
    var me = st.players.filter(function (p) { return p.isHuman; })[0];
    if (me && r < 0.16) {
      var f = ns.festNow(st, me).map(function (q) { return { q: q, d: Math.min.apply(null, q.at.map(function (id) { return ns.getDistance(me.nodeId, id); })) }; }).sort(function (a, b) { return a.d - b.d; })[0];
      if (f && f.d <= 14 && bag('fest' + st.month, [f.q.name], 1)) {
        var w = pick(st.players.filter(function (p) { return p !== me; }));
        if (!f.d) return [voice(w, 'l', ['ここが「' + f.q.name + '」の会場か！ にぎやかだな！', 'いいなー、「' + f.q.name + '」の会場にいるんだ！', '「' + f.q.name + '」、楽しんでるぅ？ おみやげ待ってるよぉ', 'ほう、そこが「' + f.q.name + '」か。にぎわっとるのう'])];
        return [Object.assign(voice(w, 'l', ['「' + f.q.name + '」の会場が近いぞ！ あと' + f.d + 'マスくらいだ！', 'ねえねえ、「' + f.q.name + '」やってるよ！ あと' + f.d + 'マス！', '「' + f.q.name + '」、すぐそこだよぉ。あと' + f.d + 'マス。屋台あるかなぁ', '「' + f.q.name + '」が近いのう。あと' + f.d + 'マス。寄っていくとええ']), { fest: f.q.i })];
      }
    }
    if (r < 0.42) v = bag('m' + st.month, T.month[st.month].filter(function (x) { var k = x.match(/ #(.+)$/); return !k || !me || !ns.FEST.some(function (f) { return f.name === k[1] && (me.fest || {})[f.i]; }); }), 1);
    else if (r < 0.52) v = bag('p' + ns.NODE_MAP[cur.nodeId].region, T.place[ns.NODE_MAP[cur.nodeId].region], 1);
    else if (r < 0.68) return live(g, st);
    else if (r < (st.year === 1 ? 0.8 : 0.72)) v = bag('hint', T.hint);
    return parse(v || bag('any', T.any), map);
  }
  // 会話のとちゅうで止めた方がよい場面
  function quiet(g) {
    return !g.state || g.state.ended || document.hidden || g._comSkipping() || g._paused || g.el.gameScreen.style.display === 'none' || g._hideDest ||
      g.el.modalBackdrop.classList.contains('open') || document.querySelector('.stagefx, .scene, .coach.on');
  }
  function tick() {
    var g = ns.game, now = Date.now();
    paintFaces();
    if (unread && document.body.classList.contains('m-side') && tab() === 'chat') { unread = 0; badge(); feed.scrollTop = feed.scrollHeight; }
    if (quiet(g) || g._tOn) { nextAt = Math.max(nextAt, now + 1800); return; }
    if (now < busy) return;
    if (queue.length) {
      var m = queue.shift();
      post(m);
      busy = now + ns.readMs(m.text) * 0.85 * Math.max(0.35, g._pace());
      nextAt = busy + (2800 + Math.random() * 3600) * Math.max(0.35, g._pace());
    } else if (now >= nextAt) queue = choose(g) || [];
  }

  // ---------- ニュースを見て、ひとこと ----------
  var log0 = P.addLog;
  P.addLog = function (msg, kind) {
    log0.call(this, msg, kind);
    var st = this.state, self = this, t = String(msg).replace(/<[^>]+>/g, '');
    if (!st || this._comSkipping() || queue.length || this._tOn || Date.now() < busy) return;
    T.news.some(function (n) {
      var m = t.match(n[0]);
      if (!m) return false;
      if (Math.random() > n[1]) return true;
      var who = st.players.filter(function (p) { return p.name === m[1]; })[0], l = who && n[2].filter(function (x) { return +x[0] !== who.id; });
      if (l) setTimeout(function () { if (self.state && !queue.length && !self._tOn) queue = parse(pick(l), { 2: m[2], 3: (m[3] || '').replace(/^[^ ]+ /, '') }); }, 500);
      return true;
    });
  };

  // ---------- はじまりのあいさつ ----------
  var enter0 = P._enterGameScreen;
  P._enterGameScreen = function () {
    enter0.apply(this, arguments);
    feed.innerHTML = ''; queue = []; mood = {}; seen = {}; lastDay = ''; unread = 0; badge(); nextAt = Date.now() + 1500;
    var st = this.state;
    if (st.year === 1 && st.month === 4) queue = ns.KIDS ? parse('0lよーし、出発だ！|1lまけないよ！|2sよろしくね〜。|3sみんな、なかよくな。', {}) : parse('0lガオー！ 沖縄いちの社長になるのは、オレ様だ！|1gはいはい、おっさきー！|2hお弁当もったぁ？|3sほっほ。のんびり、楽しくいこうかの', {});
    else queue = parse(ns.KIDS ? '2lおかえり〜！|0lつづきを、始めよう！' : '2lおかえり〜！ 待ってたよぉ|0lよーし、つづきを始めるぞ！', {});
    paintFaces();
  };

  function show(which) {
    document.body.classList.toggle('side-info', which === 'info');
    document.querySelectorAll('#side-tabs button').forEach(function (b) { var on = b.dataset.tab === which; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    if (which === 'chat' && feed) { feed.scrollTop = feed.scrollHeight; unread = 0; badge(); }
  }
  ns.chatPost = post;
  ns.sideTab = show;
  window.addEventListener('DOMContentLoaded', function () {
    feed = $('chat-feed'); faces = $('chat-faces');
    var g = ns.game, sv = null;
    try { sv = localStorage.getItem(KEY); } catch (e) {}
    show(sv === 'info' ? 'info' : 'chat');
    $('side-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      ns.sound.click(); show(b.dataset.tab);
      try { localStorage.setItem(KEY, b.dataset.tab); } catch (x) {}
    });
    faces.innerHTML = ns.CHARACTERS.map(function () { return '<button type="button" class="cf"></button>'; }).join('');
    faces.addEventListener('click', function (e) {      // 顔をさわると、返事をする
      var b = e.target.closest('.cf');
      if (!b || !g.state) return;
      var i = [].indexOf.call(faces.children, b), v = bag('poke' + i, T.poke[i]);
      ns.sound.blip(i + 3);
      post({ id: i, f: v[0], text: v.slice(1) });
      b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
      busy = Math.max(busy, Date.now() + 2500);
    });
    feed.addEventListener('click', function (e) { var b = e.target.closest('[data-fest]'); if (b) { ns.sound.click(); document.body.classList.remove('m-side'); ns.festGo(+b.dataset.fest); } });
    setInterval(tick, 300);
  });
})(window.OkinawaBusTetsu);
