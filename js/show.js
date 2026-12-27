// 沖縄バス鉄 - 演出（到着のお祝い・目的地ルーレット・サイコロ・金額スロット・独占・表彰台など）
(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function el(cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; document.body.appendChild(d); return d; }
  function letters(t) { return t.split('').map(function (c, i) { return '<span style="animation-delay:' + (i * 0.07) + 's">' + c + '</span>'; }).join(''); }

  // ---------- 演出の進み方 ----------
  // 画面をクリックすると残りを早回しにする
  P._beat = function (ms) {
    var k = this._hurry ? 0.12 : this._comSkipping() ? 0.45 : { slow: 1.8, fast: 0.7 }[this.speedMode] || 1.3;
    return new Promise(function (r) { setTimeout(r, ms * k); });
  };
  P._openStage = function (cls, html, color) {
    var self = this, d = el('stagefx ' + cls, '<canvas class="fx"></canvas>' + html);
    if (color) d.style.setProperty('--c', color);
    d._fx = new Fx(d.querySelector('.fx'));
    this._hurry = false;
    d._key = function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) d._tap();
    };
    d._tap = function () { if (d._go) d._go(); else self._hurry = true; };
    d.addEventListener('click', function () { d._tap(); });
    window.addEventListener('keydown', d._key, true);
    return d;
  };
  P._closeStage = function (d) {
    window.removeEventListener('keydown', d._key, true);
    this._hurry = false;
    d.classList.add('out');
    d._fx.stop();
    setTimeout(function () { d.remove(); }, 260);
  };
  // 「つぎへ」が押されるまで待つ。全員COMの観戦中は自動で進む
  P._press = function (d, label) {
    var watch = !this.state.players.some(function (p) { return p.isHuman; });
    var self = this;
    return new Promise(function (r) {
      var b = document.createElement('button');
      b.className = 'btn-primary show-next';
      b.textContent = '▶ ' + label;
      d.appendChild(b);
      var done = function () { d._go = null; ns.sound.click(); r(); };
      setTimeout(function () { d._go = done; if (watch) setTimeout(async function () { await self._holdIfPaused(); if (d._go) done(); }, 1600 * self._watchK()); }, 250);
    });
  };

  // ---------- 花火・紙ふぶき・コイン ----------
  function Fx(c) {
    var self = this, g = c.getContext('2d');
    this.p = []; this.on = true; this.c = c;
    c.width = innerWidth; c.height = innerHeight;
    var last = performance.now();
    (function loop(now) {
      if (!self.on) return;
      var dt = Math.min(0.04, ((now || last) - last) / 1000); last = now || last;
      g.clearRect(0, 0, c.width, c.height);
      self.p = self.p.filter(function (q) {
        if (q.wait > 0) { q.wait -= dt; return true; }
        q.life -= dt; q.vy += q.g * dt; q.vx *= 1 - q.drag * dt; q.vy *= 1 - q.drag * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        if (q.life <= 0 || q.y > c.height + 60) return false;
        g.globalAlpha = Math.min(1, q.life * 2);
        if (q.e === 'coin') { g.save(); g.translate(q.x, q.y); g.scale(Math.max(0.15, Math.abs(Math.cos(q.r * 2))), 1); g.fillStyle = '#ffc107'; g.strokeStyle = '#e65100'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, q.s * 0.5, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff59d'; g.font = '900 ' + q.s * 0.6 + 'px sans-serif'; g.textAlign = 'center'; g.fillText('¥', 0, q.s * 0.21); g.restore(); }
        else if (q.e) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.font = q.s + 'px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(q.e, 0, 0); g.restore(); }
        else if (q.flat) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.scale(1, Math.cos(q.r * 2.3)); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * 0.66); g.restore(); }
        else { g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s, 0, 7); g.fill(); }
        return true;
      });
      g.globalAlpha = 1;
      requestAnimationFrame(loop);
    })();
  }
  var COL = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab', '#ffffff', '#b388ff'];
  Fx.prototype.stop = function () { this.on = false; };
  Fx.prototype.boom = function (x, y, big, wait) {
    var a = pick(COL), b = pick(COL);
    for (var i = 0; i < (big ? 90 : 55); i++) {
      var th = Math.random() * 6.283, v = (big ? 420 : 290) * (0.35 + Math.random() * 0.65);
      this.p.push({ x: x, y: y, vx: Math.cos(th) * v, vy: Math.sin(th) * v, g: 150, drag: 1.4, life: 1 + Math.random() * 0.7, s: 2 + Math.random() * 2.4, c: i % 2 ? a : b, r: 0, vr: 0, wait: wait || 0 });
    }
  };
  Fx.prototype.rain = function (n, emojis) {
    for (var i = 0; i < n; i++) this.p.push({ x: Math.random() * this.c.width, y: -30, vx: (Math.random() - 0.5) * 70, vy: 60 + Math.random() * 90, g: emojis ? 420 : 40, drag: emojis ? 0.1 : 0.4, life: emojis ? 3 : 7, s: emojis ? 24 + Math.random() * 18 : 9 + Math.random() * 7, c: pick(COL), e: emojis ? pick(emojis) : null, flat: 1, r: Math.random() * 6, vr: (Math.random() - 0.5) * 6, wait: Math.random() * 1.6 });
  };
  Fx.prototype.burst = function (x, y, n, emojis) {
    for (var i = 0; i < n; i++) this.p.push({ x: x, y: y, vx: (Math.random() - 0.5) * 620, vy: -260 - Math.random() * 420, g: 900, drag: 0.1, life: 2.2, s: emojis ? 26 : 11, c: pick(COL), e: emojis ? pick(emojis) : null, flat: 1, r: 0, vr: (Math.random() - 0.5) * 9 });
  };

  // 金額を数え上げる
  P._countUp = async function (node, to, ms, prefix) {
    var N = 16;
    for (var i = 1; i <= N; i++) {
      node.textContent = prefix + yen(Math.round(to * (1 - Math.pow(1 - i / N, 2)) / 100) * 100);
      if (i % 2) ns.sound.coin();
      await this._beat(ms / N);
    }
    node.textContent = prefix + yen(to);
  };

  // ---------- 目的地に到着！ ----------
  var FOLK = ['💃', '🕺', '👵', '👴', '🧑‍🌾', '👩‍🍳', '👮', '🧒', '👧', '🐓', '🐐', '🐈', '🐕', '🥁', '🪕'];
  P._handleDestinationGoal = async function (player, node) {
    var st = this.state, ch = ns.CHARACTERS[player.id];
    st.players.forEach(function (p) { if (p.id !== player.id) p.goalStreak = 0; });
    player.goalCount++;
    player.goalStreak++;
    var carry = st.carry || 0, baseBonus = this._getGoalBonus(node.id, player), spurt = this._spurtMul(player);
    st.carry = 0;
    var streakBonus = player.goalStreak >= 2 ? Math.round((player.goalStreak - 1) * 15 * this._eco()) * 100 : 0, total = baseBonus + streakBonus;
    this.renderer.addConfetti(node.x, node.y, 70);
    this.renderer.focusNode(node.id, 1.1);
    this.addLog('🎉 ' + player.name + 'が目的地【' + node.name + '】に一番乗り！援助金 ' + yen(total) + ' 獲得！', 'goal');
    await this._beat(450);

    // 1幕：お祝い
    var gift = node.properties[0], far = node.region === '大東' || node.id === 'sea_nirai';
    var crowd = FOLK.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 11);
    var d = this._openStage('goal' + (far ? ' far' : ''), '<div class="rays"></div>' +
      '<div class="kusu"><i class="kl"></i><i class="kr"></i><div class="tare">祝 ' + node.shortName + ' 一番乗り</div></div>' +
      '<h1 class="g-title">' + letters('とうちゃ〜く！！') + '</h1>' +
      '<div class="g-main">' + ns.face(player.id, 'l', 'g-hero') + '<div class="g-text"><div class="g-name">' + player.name + '</div><div class="g-quote">「' + ns.lineOf(player, 'goal', st) + '」</div>' +
      '<div class="g-money"><small>援助金</small><b>＋0円</b></div><div class="g-extra"></div></div></div>' +
      '<div class="g-folk">「' + pick(['めんそーれ〜！ よく来たね〜！', 'まってたさ〜！ 島じゅうでお祝いだよ！', 'はいさい！ カチャーシーで歓迎するよ〜！', 'いっぺー にふぇーでーびる！（ほんとうにありがとう）']) + ' 名物の <strong>' + gift.icon + ' ' + gift.name + '</strong> もどうぞ！」</div>' +
      '<div class="crowd">' + crowd.map(function (e, i) { return '<span style="animation-delay:' + (-i * 0.13) + 's">' + e + '</span>'; }).join('') + '</div><div class="g-others"></div>', ch.color);
    var W = innerWidth, H = innerHeight, fx = d._fx;
    ns.sound.fanfare();
    fx.rain(150);
    [[0.2, 0.25, 0.1], [0.82, 0.22, 0.35], [0.5, 0.15, 0.7], [0.12, 0.4, 1.2], [0.9, 0.42, 1.5], [0.34, 0.2, 2.1], [0.68, 0.25, 2.6], [0.5, 0.3, 3.2]].forEach(function (b, i) { fx.boom(W * b[0], H * b[1], i % 3 === 2, b[2]); });
    await this._beat(1150);
    var money = d.querySelector('.g-money');
    money.classList.add('on');
    fx.rain(46, ['💰', 'coin', 'coin', 'coin', gift.icon]);
    await this._countUp(money.querySelector('b'), total, 1300, '＋');
    ns.sound.don();
    player.money += total;
    this.updateHUD();
    var ex = [];
    if (far) ex.push('🌺 はるかな目的地！ 援助金' + (node.id === 'sea_nirai' ? 4 : 3) + '倍');
    if (this.isLastSpurt()) ex.push('🔥 ラストスパート ' + spurt + '倍！');
    if (carry >= 0.05) ex.push('📈 つみたて ＋' + Math.round(carry * 100) + '%');
    if (streakBonus) ex.push('🔥 ' + player.goalStreak + '回連続！ +' + yen(streakBonus) + ' 込み');
    if (ex.length) d.querySelector('.g-extra').innerHTML = ex.map(function (x) { return '<span>' + x + '</span>'; }).join('');
    var others = st.players.filter(function (q) { return q.id !== player.id; }), box = d.querySelector('.g-others');
    for (var i = 0; i < others.length; i++) {
      await this._beat(280);
      box.innerHTML += '<div class="g-oth" style="--c:' + ns.CHARACTERS[others[i].id].color + '">' + ns.face(others[i].id, 'cao'.charAt(i)) + '<p>' + ns.lineOf(others[i], 'goalLose', st, player) + '</p></div>';
    }
    if (!this._comSkipping()) await this._press(d, '次の目的地は…？'); else await this._beat(1200);
    this._closeStage(d);

    // 2幕：次の目的地をルーレットで決める
    var next = this._pickNewDestination(node.id);
    await this._destRoulette(next, node.id);
    this.addLog('🎯 新しい目的地は【' + ns.NODE_MAP[next].name + '】に決定！', 'goal');

    // 3幕：いちばん遠い社長に貧乏神
    var farthest = null, maxDist = -1;
    st.players.forEach(function (p) {
      if (p.id === player.id) return; // 一番乗りした社長には憑かない！
      var q = ns.getDistance(p.nodeId, next);
      if (q > maxDist || (q === maxDist && Math.random() < 0.5)) { maxDist = q; farthest = p; }
    });
    if (farthest) {
      var bg = st.binbougami, prev = bg.holderId;
      await this._binbouShow(farthest, maxDist, bg.isKing && prev === farthest.id, others);
      bg.holderId = farthest.id;
      bg.turnsOnHolder = 0;
      if (prev !== farthest.id) { bg.isKing = false; bg.kingTurnsLeft = 0; this._bgm(); }
      this.addLog('👹 次の目的地から一番遠い ' + farthest.name + ' にキジムナー貧乏神が憑りついた！', 'bad');
    }
    this.updateHUD();
    this.renderer.focusNode(player.nodeId, ns.ZOOM);
    await this._beat(400);
  };

  // 地図の上をルーレットの輪が飛びまわって、次の目的地で止まる
  P._destRoulette = async function (nextId, fromId, first) {
    var st = this.state, n = ns.NODE_MAP[nextId], r = this.renderer, far = n.region === '大東' || nextId === 'sea_nirai';
    var d = this._openStage('roul', '<div class="r-head">' + (first ? '最初の目的地は…？' : '次の目的地は…？') + '</div><div class="r-ring"><i></i></div><div class="r-slot"><small>　</small><b>？？？</b></div><div class="r-card"></div>');
    var ring = d.querySelector('.r-ring'), slot = d.querySelector('.r-slot'), small = slot.querySelector('small'), b = slot.querySelector('b');
    this._hideDest = r.hideDest = true;
    this.updateHUD();
    r.fitWholeIsland();
    await this._beat(900);
    var pool = ns.STATIONS.filter(function (s) { return s.id !== nextId && s.id !== fromId && !s.isAbroad; }), N = 22, self = this;
    var show = function (s) {
      var q = r.worldToScreen(s.x, s.y), box = r.canvas.getBoundingClientRect();
      ring.style.transform = 'translate(' + (q.x + box.left) + 'px,' + (q.y + box.top) + 'px)';
      small.textContent = s.region; b.textContent = s.shortName;
    };
    ns.sound.drumroll(this._comSkipping() ? 1.2 : 2.7);
    for (var i = 0; i < N; i++) { show(pick(pool)); ns.sound.diceTick(); await this._beat(48 + Math.pow(i / N, 3) * 270); }
    await this._beat(260);
    show(n);
    st.destinationId = nextId;
    this._hideDest = r.hideDest = false;
    d.classList.add('hit');
    ns.sound.don(); ns.sound.goal();
    var q = r.worldToScreen(n.x, n.y), box = r.canvas.getBoundingClientRect();
    d._fx.boom(q.x + box.left, q.y + box.top, true);
    await this._beat(850);
    // 寄って見せる
    r.focusOn(n.x, n.y + r.viewH * 0.27 / 0.62, 0.62); // 名札に隠れないよう、上のほうに映す
    ring.style.display = 'none';
    var list = st.players.map(function (p) { return { p: p, d: ns.getDistance(p.nodeId, nextId) }; }).sort(function (a, c) { return a.d - c.d; });
    var card = d.querySelector('.r-card');
    card.innerHTML = '<div class="r-region">' + (far ? '🌺 はるかな目的地！' : '📍 ' + n.region + 'エリア') + '</div><h2>🎯 ' + n.name + '</h2><p class="r-tri">' + n.trivia + '</p>' +
      '<div class="r-bonus">一番乗りの援助金 <b>' + yen(this._getGoalBonus(nextId)) + '</b>' + (far ? '<em>' + (nextId === 'sea_nirai' ? 4 : 3) + '倍！</em>' : '') + '</div>' +
      '<div class="r-dist">' + list.map(function (x, k) { return '<div style="--c:' + ns.CHARACTERS[x.p.id].color + '"><img src="' + ns.CHARACTERS[x.p.id].avatar + '" alt=""><b>あと' + x.d + '</b><small>マス</small>' + (k === 0 && x.d < list[1].d ? '<u>いちばん近い！</u>' : '') + '</div>'; }).join('') + '</div>' +
      '<div class="r-talk"></div>';
    d.classList.add('card');
    this.updateHUD();
    await this._beat(700);
    var talk = card.querySelector('.r-talk'), two = [list[0].p, list[3].p], keys = first || list[0].d === list[3].d ? ['turn', 'turn'] : ['nextNear', 'nextFar'];
    for (var t = 0; t < 2; t++) {
      talk.innerHTML += '<div style="--c:' + ns.CHARACTERS[two[t].id].color + '"><img src="' + ns.CHARACTERS[two[t].id].avatar + '" alt=""><p>' + ns.lineOf(two[t], keys[t], st) + '</p></div>';
      ns.sound.blip(3 + t);
      await self._beat(420);
    }
    await this._press(d, first ? '出発進行！' : 'よし、行くぞ！');
    this._closeStage(d);
  };

  // 貧乏神がだれに憑くか
  P._binbouShow = async function (target, dist, isKing, list) {
    var name = isKing ? 'キングキジムナー' : 'キジムナー貧乏神', self = this;
    var d = this._openStage('bin', '<div class="b-head">' + name + 'の足音が近づいてくる…</div><div class="b-row">' + list.map(function (p) { return '<div class="b-p" data-p="' + p.id + '" style="--c:' + ns.CHARACTERS[p.id].color + '"><img src="' + ns.CHARACTERS[p.id].avatar + '" alt=""><b>' + p.name + '</b></div>'; }).join('') + '</div><img class="b-god" src="assets/' + (isKing ? 'king_typhoon' : 'binbougami') + '.jpg" alt=""><div class="b-text"></div>');
    var cards = [].slice.call(d.querySelectorAll('.b-p')), idx = cards.findIndex(function (c) { return +c.dataset.p === target.id; }), N = cards.length * 3 + idx;
    ns.sound.binbou();
    await this._beat(750);
    for (var i = 0; i <= N; i++) {
      cards.forEach(function (c, k) { c.classList.toggle('lit', k === i % cards.length); });
      ns.sound.playTone(180 + i % cards.length * 40, 0.07, 'square', 0.05);
      await this._beat(90 + Math.pow(i / N, 3) * 330);
    }
    var hit = cards[idx], bx = hit.getBoundingClientRect(), god = d.querySelector('.b-god');
    hit.classList.add('hit');
    god.style.left = bx.left + bx.width / 2 + 'px'; god.style.top = bx.top + 'px';
    d.classList.add('on');
    ns.sound.thunder();
    await this._beat(500);
    d.querySelector('.b-text').innerHTML = '<p>目的地からいちばん遠い <strong>' + target.name + '</strong>（あと' + dist + 'マス）に、' + name + 'がとりついた！！</p><div class="b-lines"><span class="gl">👹「' + pick(['きょうから ずっと いっしょさー！', 'さみしそうだから 来てあげたさ〜！', 'おさいふ、かるくしてあげるね〜！', 'おれと いっしょに あそぶさー！']) + '」</span><span style="--c:' + ns.CHARACTERS[target.id].color + '">' + ns.CHARACTERS[target.id].emoji + '「' + ns.lineOf(target, 'binbouGet', this.state) + '」</span></div><small>すれちがえば、ほかの社長になすりつけられます</small>';
    if (!self._comSkipping() || target.isHuman) await this._press(d, target.isHuman ? 'かんべんして〜！' : 'つぎへ'); else await this._beat(1300);
    this._closeStage(d);
  };

  // ---------- サイコロ（目で見せる立体のサイコロ） ----------
  var PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  // 向かい合う面の合計が7になるように置く
  var TURN = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(-90deg)', 4: 'rotateY(90deg)', 5: 'rotateX(-90deg)', 2: 'rotateX(90deg)' };
  function dieFace(v) { return '<div class="df df' + v + '">' + PIPS[v].map(function (g) { return '<i style="grid-area:' + (Math.ceil(g / 3)) + '/' + ((g - 1) % 3 + 1) + '"></i>'; }).join('') + '</div>'; }
  ns.dieHtml = function () { return '<div class="die3"><div class="cube">' + [1, 2, 3, 4, 5, 6].map(dieFace).join('') + '</div></div>'; };
  ns.dieChar = function (v) { return '⚀⚁⚂⚃⚄⚅'[v - 1]; };
  P._animateDice = async function (count) {
    var ov = this.el.diceOverlay, box = this.el.diceContainer, tot = this.el.diceTotalText, res = [], self = this, stop = false, fast = this.speedMode === 'fast';
    for (var i = 0; i < count; i++) res.push(1 + Math.floor(Math.random() * 6));
    box.className = 'dice-container n' + count;
    box.innerHTML = res.map(ns.dieHtml).join('');
    tot.textContent = 'コロコロ…';
    ov.classList.add('open');
    var cubes = [].slice.call(box.querySelectorAll('.cube')), tap = function () { stop = true; };
    cubes.forEach(function (c, k) { c.style.animationDuration = (0.42 + k * 0.05) + 's'; c.classList.add('roll'); });
    ov.addEventListener('click', tap);
    var key = function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', key, true);
    for (var t = 0; t < (fast ? 7 : 14) && !stop; t++) { ns.sound.diceTick(); await self._wait(60); }
    // 1個ずつ止まる
    for (var j = 0; j < count; j++) {
      cubes[j].classList.remove('roll');
      cubes[j].style.transform = 'rotateX(' + (Math.random() * 90 - 45) + 'deg) rotateY(' + (Math.random() * 90 - 45) + 'deg)';
      void cubes[j].offsetWidth;
      cubes[j].style.transition = 'transform .28s cubic-bezier(.2,1.6,.5,1)';
      cubes[j].style.transform = TURN[res[j]];
      cubes[j].parentNode.classList.add('land');
      ns.sound.dieLand();
      await self._wait(fast ? 60 : count > 1 ? 210 : 130);
    }
    var sum = res.reduce(function (a, b) { return a + b; }, 0);
    ns.sound.diceDone();
    tot.innerHTML = (count > 1 ? '合計 ' : '') + '<b>' + sum + '</b> マス進む！' + (count === 1 && sum === 6 ? ' 🎉' : count > 1 && sum === count * 6 ? ' 🎉 ぜんぶ6！！' : '');
    await self._wait(fast ? 500 : 1300 * (this._isWatch() ? 1 : this._pace()));
    ov.removeEventListener('click', tap);
    window.removeEventListener('keydown', key, true);
    ov.classList.remove('open');
    return res;
  };
  P._wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // ---------- プラス駅・マイナス駅の金額スロット ----------
  P._slot = async function (p, amount, good, title, reason) {
    if (this._comSkipping()) return;
    var ch = ns.CHARACTERS[p.id], slow = p.isHuman ? 1 : 0.8;
    var d = el('slot ' + (good ? 'good' : 'badd'), ns.face(p.id, good ? 'l' : 'c') + '<div><div class="s-t">' + title + '</div><div class="s-r">' + reason + '</div><div class="s-n">' + (good ? '＋' : '−') + '？？？</div><div class="s-q"></div></div>');
    var num = d.querySelector('.s-n');
    for (var i = 0; i < 11; i++) { num.textContent = (good ? '＋' : '−') + yen(Math.round(amount * (0.35 + Math.random() * 1.3) / 100) * 100); ns.sound.playTone(520 + i * 34, 0.05, 'square', 0.05); await this._beat((42 + i * 10) * slow); }
    num.textContent = (good ? '＋' : '−') + yen(amount);
    d.classList.add('done');
    d.querySelector('.s-q').textContent = '「' + ns.lineOf(p, good ? 'plus' : 'minus', this.state) + '」';
    if (good) ns.sound.plus(); else ns.sound.minus();
    for (var k = 0; k < 14; k++) { var c = document.createElement('i'); c.textContent = good ? '¥' : '💸'; if (good) c.className = 'coin'; c.style.cssText = 'left:' + (8 + Math.random() * 84) + '%;animation-delay:' + Math.random() * 0.35 + 's'; d.appendChild(c); }
    await this._beat(Math.max(1900, ns.readMs(title + reason + d.querySelector('.s-q').textContent) * 0.75));
    d.classList.add('out');
    setTimeout(function () { d.remove(); }, 250);
  };

  // ---------- 番の始まり ----------
  P._turnShow = function (p) {
    var line = ns.lineOf(p, this._turnLine(p), this.state), q = document.getElementById('turn-quote'), ch = ns.CHARACTERS[p.id];
    q.textContent = '「' + line + '」';
    if (this._comSkipping()) return;
    this.renderer.say(p.id, line);
    var b = document.getElementById('turn-banner');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (!p.isHuman || document.querySelector('.mcard') || ns.coachOpen && ns.coachOpen()) return;      // 月の札や案内と重ねない
    var d = el('tband', '<div><img src="' + ch.avatar + '" alt=""><span>' + p.name + 'の番！</span></div>');
    d.style.setProperty('--c', ch.color);
    setTimeout(function () { d.remove(); }, 1900);
  };

  // ---------- 月がわり ----------
  P._monthShow = function () {
    var st = this.state, m = ns.MONTH_INFO[st.month], y = st.month === 4;
    if (!st.players.some(function (p) { return p.isHuman; })) return;
    var d = el('mcard' + (y ? ' newyear' : ''), (y ? '<em>' + st.year + '年目 スタート！</em>' : '') + '<b>' + st.month + '<small>月</small></b><span>' + m.icon + ' ' + m.note + '</span>');
    d.style.setProperty('--c', m.theme);
    setTimeout(function () { d.remove(); }, 4200);
  };

  // ---------- 独占・買い物・大きな知らせ ----------
  P._monoShow = function (p, node) {
    if (this._comSkipping()) return;
    var ch = ns.CHARACTERS[p.id], d = el('mono', '<div class="m-band"><img src="' + ch.avatar + '" alt=""><div><small>' + node.shortName + ' を</small><b>' + letters('独占！！') + '</b><p>「' + ns.lineOf(p, 'mono', this.state) + '」</p></div><div class="m-ic">' + node.properties.map(function (q, i) { return '<span style="animation-delay:' + (0.25 + i * 0.16) + 's">' + q.icon + '</span>'; }).join('') + '</div></div><div class="m-sub">👑 収益2倍！　ライバルは買収できません</div>');
    d.style.setProperty('--c', ch.color);
    setTimeout(function () { d.remove(); }, 4200);
  };
  P._shake = function (dark) {
    if (this._comSkipping()) return;
    var g = this.el.gameScreen;
    g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
    setTimeout(function () { g.classList.remove('shake'); }, 650);
    if (dark) { var d = el('bolt'); setTimeout(function () { d.remove(); }, 1000); }
  };
  // ニュースの見出しに合わせて演出を足す
  var log0 = P.addLog;
  P.addLog = function (msg, kind) {
    log0.call(this, msg, kind);
    if (!this.state) return;
    var st = this.state, by = function (n) { return st.players.filter(function (p) { return p.name === n; })[0]; }, m;
    if ((m = msg.match(/^👑 (.+)が【(.+)】を独占/))) { var nd = ns.STATIONS.filter(function (s) { return s.name === m[2]; })[0]; if (by(m[1]) && nd) this._monoShow(by(m[1]), nd); }
    else if ((m = msg.match(/^👹 キジムナー貧乏神「(.+?)」/))) { this._dialog('assets/binbougami.jpg', 'キジムナー貧乏神', '#8e24aa', m[1]); this._shake(); }
    else if (/^⚡🌀 警報発令/.test(msg)) { this._shake(true); ns.sound.thunder(); this._react('king', -1, 2); }
    else if (/^🌀 台風発生/.test(msg)) this._react('typhoon', -1, 1);
  };

  // 最初の目的地は、ルーレットが止まるまでひみつ
  var hud0 = P.updateHUD;
  P.updateHUD = function () {
    hud0.call(this);
    if (this._hideDest && this.state) { this.el.hudDestName.textContent = '？？？'; this.el.hudDestDist.textContent = 'ルーレットで決定！'; this.el.hudBonus.textContent = ''; }
  };
  // 目的地から空へのびる光の柱
  var R = ns.MapRenderer.prototype, pin0 = R._drawDestinationPin;
  R._drawDestinationPin = function (ctx, id, t) {
    var n = ns.NODE_MAP[id];
    if (!n || this.hideDest) return;
    var k = this.markScale(), w = (30 + Math.sin(t * 3) * 5) * k, h = 620 * k, g = ctx.createLinearGradient(0, n.y - h, 0, n.y);
    g.addColorStop(0, 'rgba(255,235,59,0)'); g.addColorStop(1, 'rgba(255,235,59,0.62)');
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(n.x - w, n.y); ctx.lineTo(n.x - w * 1.7, n.y - h); ctx.lineTo(n.x + w * 1.7, n.y - h); ctx.lineTo(n.x + w, n.y); ctx.fill();
    for (var i = 0; i < 3; i++) {
      var q = (t * 0.6 + i / 3) % 1;
      ctx.strokeStyle = 'rgba(255,23,68,' + (1 - q) * 0.7 + ')'; ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.ellipse(n.x, n.y, (24 + q * 80) * k, (24 + q * 80) * k * 0.55, 0, 0, 7); ctx.stroke();
    }
    ctx.restore();
    pin0.call(this, ctx, id, t);
  };

  // ---------- 総合結果：表彰台 ----------
  P._podium = async function (ranking) {
    var st = this.state, self = this, order = [3, 2, 1, 0];
    var d = this._openStage('podium', '<div class="p-head">総合結果発表！！</div><div class="p-row">' + [1, 0, 2, 3].map(function (i) {
      var p = ranking[i].player;
      return '<div class="p-col r' + i + '" style="--c:' + ns.CHARACTERS[p.id].color + '"><p class="p-q"></p>' + ns.face(p.id, 'lgwc'.charAt(i)) + '<b>' + p.name + '</b><div class="p-step"><i>' + (i + 1) + '</i><span></span></div></div>';
    }).join('') + '</div>');
    await this._beat(700);
    for (var k = 0; k < 4; k++) {
      var i = order[k], c = d.querySelector('.r' + i);
      if (i === 0) { ns.sound.drumroll(1.7); await this._beat(1800); }
      c.classList.add('on');
      ns.sound.don();
      c.querySelector('.p-step span').textContent = yen(ranking[i].total);
      c.querySelector('.p-q').textContent = ns.lineOf(ranking[i].player, i ? 'lose' : 'win', st);
      if (i === 0) {
        ns.sound.fanfare(); d.classList.add('win'); d._fx.rain(200);
        for (var b = 0; b < 12; b++) d._fx.boom(innerWidth * (0.1 + Math.random() * 0.8), innerHeight * (0.1 + Math.random() * 0.35), b % 3 === 0, b * 0.3);
      }
      await self._beat(950);
    }
    await this._press(d, 'くわしい結果を見る');
    this._closeStage(d);
  };
})(window.OkinawaBusTetsu);
