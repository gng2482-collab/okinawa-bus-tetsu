// 沖縄バス鉄 - ご当地イベント（名所で起きる2択の出来事）・買収・夢の大事業・称号
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  var P = ns.Game.prototype, yen = ns.formatMoney;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------- ご当地イベント ----------
  // id: [絵, 題, 文, [手堅い案, 結果の文, 効果], [勝負の案, 成功率, 成功の文, 効果, 失敗の文, 効果]]
  // 効果：m=お金（万円。年が進むと増える） card=カード1枚 g=必殺技ゲージ half=次の物件が半額 guard=守り（ターン数）
  ns.SPOTS = {
    shuri: ['🧱', '首里城の瓦ひろい', '復興を手伝う人をさがしているそうです。', ['瓦を1枚きふする', '「にふぇーでーびる！」城のシーサーが見守ってくれることに。', { guard: 3 }], ['お城の前で琉舞をおどる', 0.55, '拍手かっさい！ おひねりが山ほど！', { m: 1800 }, '足がもつれて、すってんころり。', { m: -300 }]],
    makishi: ['🛍️', '国際通りの客引き', 'お店のおばぁが「見ていきなさいね〜」と手まねき。', ['おみやげを仕入れる', '島とうがらしが飛ぶように売れた！', { m: 900 }], ['ねぎり勝負をいどむ', 0.5, 'おばぁが根負け。次の買い物が半額に！', { half: 1 }, 'おばぁの勝ち。いっぱい買わされた…', { m: -500 }]],
    itoman_bt: ['🐟', '糸満のセリ市', '大きなマグロがドーン！ とセリに出ています。', ['小魚をまとめ買い', '食堂に売って、ほどよいもうけ。', { m: 800 }], ['マグロに大勝負！', 0.5, '極上のトロだった！ 大もうけ！', { m: 2600 }, 'せりで熱くなりすぎた…', { m: -900 }]],
    okinawa_world: ['🐍', 'ハブとにらめっこ', 'ガラスごしに、ハブと目が合いました。', ['そっと目をそらす', 'ハブに気に入られた？ 度胸がついた。', { g: 2 }], ['にらめっこで勝負', 0.5, 'ハブが先に目をそらした！ 伝説の社長だ！', { m: 1500, g: 2 }, 'ハブは、まばたきしない生き物だった…', { m: -300 }]],
    ojima: ['🍤', '揚げたて天ぷら', 'ネコたちも行列にならんでいます。', ['ネコと半分こ', 'ネコが拾ったカードをくれた！', { card: 1 }], ['50個まとめ買いして配る', 0.6, 'バスの宣伝になって大人気！', { m: 1600 }, '自分でぜんぶ食べてしまった…', { m: -400 }]],
    ginowan: ['⚾', '海ぞいの野球場', '「社長、代打たのむ！」と声がかかりました。', ['ベンチで大声援', '選手にも観客にも喜ばれた！', { g: 2 }], ['バットをにぎる', 0.4, '場外ホームラン！！', { m: 3000 }, '三振… でもいい風が吹いた。', { m: -300 }]],
    chatan: ['🎡', '夕日のサンセットビーチ', '海も空もまっ赤。人が集まってきました。', ['夕日をながめる', '心がすっきり。次の一手が見えた！', { g: 2 }], ['路上ライブを開く', 0.55, 'アンコールの嵐！', { m: 1700 }, '三線の弦が切れた…', { m: -300 }]],
    koza: ['🎸', 'コザのロックの夜', 'ライブハウスから爆音がひびきます。', ['客席で盛り上がる', 'となりの席の人がカードをくれた！', { card: 1 }], ['ステージに飛び入り', 0.5, '伝説の一夜になった！', { m: 2200, g: 1 }, 'アンプがこわれて弁償…', { m: -700 }]],
    kodomo: ['🦁', 'ライオンのお昼寝', '飼育員さんがエサやりを手伝ってほしいそうです。', ['ゾウにエサをあげる', 'ゾウが鼻でなでてくれた。元気百倍！', { g: 3 }], ['ライオンと記念写真', 0.6, '迫力の1枚がポスターに採用！', { m: 1600 }, 'ほえられて、カメラを落とした…', { m: -400 }]],
    zanpa: ['🌊', '残波岬の灯台', 'のぼると、水平線がぐるりと見えます。', ['のんびり海をながめる', 'いい風。バスも快調！', { g: 2 }], ['岬で大声大会', 0.5, '海のむこうまで届いて優勝！', { m: 1700 }, '波の音に負けた…', { m: 0 }]],
    onna_eki: ['🍧', '山もりマンゴーかき氷', '「大食いチャレンジ、やってみる？」', ['ふつう盛りを味わう', '甘くてしあわせ。力がわいてきた！', { g: 2 }], ['超特大にいどむ', 0.5, '完食！ 賞金ゲット！', { m: 1900 }, '頭がキーン… 降参！', { m: -400 }]],
    kin: ['🌮', 'タコライス早食い', 'タコライスが生まれた町で、大盛り大会です。', ['味わって食べる', 'お店の人と仲よくなってカードをもらった！', { card: 1 }], ['大盛りで出場', 0.5, '優勝！ 店に写真がかざられた！', { m: 1800 }, 'チーズの海にしずんだ…', { m: -300 }]],
    churaumi: ['🐋', 'ジンベエザメの水槽', '大水槽の前で、みんなが上を見上げています。', ['静かに見とれる', '心がおだやかに。貧乏神もよりつかない！', { guard: 3 }], ['バスツアーを売りこむ', 0.6, '予約がどっさり入った！', { m: 2200 }, '見とれて、売るのを忘れた…', { m: 0 }]],
    bise_fukugi: ['🌳', 'フクギのまよい道', '緑のトンネルの分かれ道です。', ['水牛車でゆっくり', '水牛が落とし物のカードを見つけた！', { card: 1 }], ['勘で進む', 0.55, '夫婦フクギを発見！ いいことありそう！', { m: 1500, g: 1 }, 'ぐるぐる回って元の場所…', { m: 0 }]],
    nago_pine: ['🍍', 'パイン食べ放題', '甘い香りがただよっています。', ['3切れでがまん', 'ごほうびにパインジュースの割引券！', { half: 1 }], ['30切れいただく', 0.5, '「いい食べっぷり！」宣伝部長に任命！', { m: 1700 }, '舌がピリピリ…', { m: -300 }]],
    junglia: ['🦖', '恐竜から逃げろ！', '森の奥から、ドシン、ドシンと足音が…！', ['車でそーっと逃げる', '無事に脱出！ 度胸がついた。', { g: 2 }], ['恐竜と写真をとる', 0.5, '大迫力の写真が話題に！', { m: 2400 }, 'カメラをパクリと食べられた…', { m: -600 }]],
    kouri_island: ['💖', 'ハートロックのちかい', '潮がひいて、ハートの岩のそばまで行けそうです。', ['岩に願いごと', '願いがかなう気がする！', { g: 3 }], ['ウニ丼の屋台を出す', 0.55, '行列ができて大繁盛！', { m: 1900 }, '潮がみちて、びしょぬれ…', { m: -400 }]],
    ogimi: ['🍋', 'おばぁの長寿の秘けつ', '「シークヮーサーと、おしゃべりさぁ」', ['じっくり話を聞く', '人生の知恵をさずかった！', { g: 3 }], ['シークヮーサー一気飲み', 0.6, 'すっぱーい！ でも元気モリモリ！', { m: 1300, g: 1 }, 'すっぱすぎて動けない…', { m: 0 }]],
    hedo_misaki: ['🌊', '本島のてっぺん', '海のむこうに与論島が見えるかも？', ['かがり火の昔に思いをはせる', '心が大きくなった！', { g: 2 }], ['与論島に手をふる', 0.5, '見えた！ 新聞にのって有名に！', { m: 1800 }, '霧でまっ白…', { m: 0 }]],
    higashi_village: ['🛶', 'マングローブのカヌー', 'ヒルギの林に、カヌーがうかんでいます。', ['ゆっくりこぐ', 'カニが拾い物のカードをはこんできた！', { card: 1 }], ['ガイドと競争', 0.45, 'まさかの勝利！', { m: 1900 }, 'ひっくり返ってどろんこ…', { m: -300 }]],
    ie_tacchu: ['⛰️', 'タッチューに登れ', '急な階段が、空まで続いています。', ['休み休み登る', '360度の大パノラマ！ 元気が出た！', { g: 2 }], ['一気にかけ登る', 0.5, '新記録！ 賞金が出た！', { m: 1700 }, 'ひざが笑って下りられない…', { m: -200 }]],
    izena_port: ['👑', '尚円王の里', '王さまになった若者の話を聞きました。', ['出世話を学ぶ', 'やる気が満ちてきた！', { g: 3 }], ['「ワシも王になる！」と宣言', 0.5, '島の人が応援してくれた！', { m: 1700 }, '「まず田んぼを手伝って」', { m: 0 }]],
    tsuken: ['🥕', 'ニンジン掘り大会', '島じゅうがニンジンの葉でふさふさです。', ['1本ずつていねいに', 'おみやげに、どっさりもらった！', { m: 900 }], ['大物ねらい', 0.5, '社長より大きいニンジンが！', { m: 2100 }, 'ぬけた勢いで、しりもち…', { m: -200 }]],
    zamami: ['🐳', 'クジラを待つ船', '海がしずかです。クジラはあらわれるでしょうか。', ['のんびり待つ', '遠くに潮ふきが見えた！', { g: 2 }], ['歌でよびかける', 0.45, 'ザッパーン！ 大ジャンプ！！', { m: 2300, g: 1 }, 'トビウオが歌に合わせてはねた。', { m: 0 }]],
    aka: ['🦌', 'ケラマジカのおじぎ', '道のまん中に、シカが立っています。', ['おじぎを返す', 'シカが道をゆずってくれた。守られている気がする。', { guard: 3 }], ['そっと後をつける', 0.5, 'ひみつの展望台を発見！', { m: 1600 }, '見うしなって日がくれた…', { m: 0 }]],
    kume_eef: ['🐢', 'ウミガメの浜', '砂の上に、カメの足あとがあります。', ['足あとを消さず見守る', '夜、子ガメがいっせいに海へ！', { g: 3 }], ['浜のそうじ大会を開く', 0.7, '浜がピカピカ！ 表彰された！', { m: 1500 }, '宝の地図… と思ったらチラシだった。', { m: 0 }]],
    mdaito: ['🌾', '絶海のサトウキビ畑', 'ようこそ、本島からはるか東の島へ！', ['収穫を手伝う', 'お礼に黒糖をどっさり！', { m: 2200 }], ['大東寿司で宴会', 0.65, '島じゅうの人と友だちに！', { m: 4000, g: 2 }, '楽しすぎて、財布がからっぽ…', { m: -800 }]],
    kdaito: ['⛏️', '石づくりの遺跡', 'リン鉱石でにぎわった時代の跡です。', ['静かに見学', '歴史の重みを感じた。', { g: 4 }], ['島の釣り名人に弟子入り', 0.55, '巨大マグロを釣り上げた！', { m: 4200 }, '竿ごと海へ…', { m: -700 }]],
    hirara: ['🥭', '完熟マンゴーの朝市', '甘い香りに、足が止まります。', ['1箱おみやげに', '高く買ってくれる人がいた！', { m: 1000 }], ['目かくし味くらべ', 0.5, '全問正解！ マンゴー大使に！', { m: 2000 }, 'それはパパイヤだった…', { m: -200 }]],
    maehama: ['🏊', '白い砂浜の大会', '島をぐるっと回るレースの日です。', ['水くみボランティア', '選手から「ありがとう！」の大合唱。', { g: 3 }], ['飛び入り参加', 0.4, 'まさかの完走！ 感動の涙！', { m: 2700 }, '100メートルで足がつった…', { m: 0 }]],
    tarama: ['🐐', 'ヤギの大脱走', '道がヤギでいっぱいです！', ['そっと通り道をあける', '持ち主がお礼にカードをくれた！', { card: 1 }], ['ヤギ追い名人に挑戦', 0.5, 'みごと全頭つかまえた！', { m: 1900 }, 'ヤギに切符を食べられた…', { m: -300 }]],
    kabira: ['🚤', '川平湾のグラスボート', '船の底から、サンゴの森が見えます。', ['海中さんぽを楽しむ', 'クマノミと目が合った。いい気分！', { g: 2 }], ['黒真珠くじを引く', 0.35, '大粒の黒真珠！！', { m: 3600 }, 'きれいな小石だった…', { m: -300 }]],
    taketomi: ['🐃', '水牛の花子さん', '「安里屋ユンタ」を歌いながら進みます。', ['いっしょに歌う', '花子さんもごきげん！', { g: 2 }], ['三線で伴奏する', 0.5, '名演奏！ チップがいっぱい！', { m: 1700 }, '花子さんが昼寝を始めた…', { m: 0 }]],
    kuroshima: ['🐄', '牛とかけっこ', '人より牛のほうが多い島です。', ['牛をなでる', '牛がなついて、ついてきた。心強い！', { guard: 3 }], ['かけっこ勝負', 0.45, '勝った！ 牛もびっくり！', { m: 1900 }, '牛は、とっても速かった…', { m: 0 }]],
    uehara: ['🐱', 'ヤマネコの足あと', '森の入口に、小さな足あとが。', ['夜道はゆっくり走る', '安全運転で表彰された！', { m: 1000, g: 1 }], ['しずかにカメラをしかける', 0.35, '写った！ 世紀の大スクープ！', { m: 3400 }, '写っていたのは自分だった…', { m: 0 }]],
    hateruma: ['🌟', '南十字星の夜', '日本の南の果て。星がふってきそうです。', ['寝ころんで見上げる', '流れ星に願いをかけた！', { g: 4 }], ['星空ツアーを開く', 0.6, '大人気！ 満員御礼！', { m: 2200 }, 'くもり空… 歌でごまかした。', { m: 0 }]],
    kubura: ['🌅', '日本最後の夕日', '西の果ての岬。水平線に日がしずみます。', ['最後まで見とどける', '力がみなぎってきた！', { g: 4 }], ['カジキ釣り大会に出る', 0.4, '200キロの大物！！', { m: 3800 }, '船よい…', { m: -400 }]],
    nento: ['🌲', '大きな松の木かげ', 'かさのように広がった松の下は、すずしい風。', ['お昼寝する', '夢で松の精に守りをもらった。', { guard: 3 }], ['木かげで落語会', 0.55, 'ドッカンドッカン大ウケ！', { m: 1600 }, 'みんな気持ちよく寝てしまった…', { m: 0 }]],
    sea_nirai: ['🌈', '神々の国の宴', '見たこともないごちそうと、やさしい歌声。', ['ていねいにあいさつする', '「よい旅を」と加護をさずかった。', { g: 6, guard: 4 }], ['宝の玉手箱を開ける', 0.6, 'まばゆい光！ 黄金があふれだす！', { m: 7000 }, '白いけむりがモクモク… なにもない！', { m: 0 }]]
  };

  P._applyFx = function (p, fx) {
    var out = [], v;
    if (fx.m) { v = Math.round(fx.m * this._eco() / 100) * 100; p.money += v; out.push(v > 0 ? '💰 ＋' + yen(v) : '💸 －' + yen(-v)); }
    if (fx.g) { p.gauge = Math.min(6, p.gauge + fx.g); out.push('⚡ 必殺技ゲージ ＋' + fx.g); }
    if (fx.half) { p.discountActive = true; out.push('🏷️ 次の物件が半額！'); }
    if (fx.guard) { p.guard = Math.max(p.guard, fx.guard); out.push('🛡️ ' + fx.guard + 'ターン、妨害と貧乏神から守られる'); }
    if (fx.card) {
      if (p.cards.length < 8) { v = pick(ns.CARD_POOL_NICE); p.cards.push(v); out.push('🃏 【' + ns.CARDS[v].name + '】をもらった'); }
      else { p.money += 1000; out.push('💰 カードがいっぱいなので ＋' + yen(1000)); }
    }
    return out;
  };

  // 名所にはじめて止まったときに1回だけ起きる
  P._spotEvent = async function (p, node) {
    var s = ns.SPOTS[node.id];
    if (!s || p.spots[node.id]) return;
    p.spots[node.id] = 1;
    await this._playSpot(p, node, s, 'ご当地イベント');
  };
  P._playSpot = async function (p, node, s, label) {
    var risky, ok, fx, text;
    if (p.isHuman) {
      ns.sound.stamp();
      risky = await this._askSpot(s, node, label);
    } else risky = Math.random() < 0.5;
    ok = !risky || Math.random() < s[4][1];
    text = !risky ? s[3][1] : ok ? s[4][2] : s[4][4];
    fx = this._applyFx(p, !risky ? s[3][2] : ok ? s[4][3] : s[4][5]);
    this.addLog(s[0] + ' ' + p.name + 'が【' + node.shortName + '】で「' + (risky ? s[4][0] : s[3][0]) + '」→ ' + (fx.join('、') || 'なにも起きなかった'), ok ? 'good' : 'bad');
    this.updateHUD();
    if (p.isHuman) {
      if (ok) { ns.sound.goal(); this.renderer.addConfetti(node.x, node.y, 40); } else ns.sound.minus();
      await this.showEventModal({ badge: s[0] + ' ' + s[1], title: risky ? (ok ? '大成功！！' : 'ざんねん…！') : 'いい時間でした', body: '<p class="quest-talk">' + text + '</p>' + (fx.length ? '<div class="event-list">' + fx.join('<br>') + '</div>' : ''), buttonText: ok ? 'やったー！' : 'なんくるないさ〜' });
    } else await this._delay(500);
  };
  P._askSpot = function (s, node, label) {
    var self = this, pct = Math.round(s[4][1] * 100);
    this._showRawModal('<div class="modal-header spot-header"><div class="modal-badge">❗ ' + label + '・' + node.shortName + '</div><h2>' + (label === 'ご当地イベント' && ns.icon(ns.LANDMARK(node.id), 56) || s[0]) + ' ' + s[1] + '</h2></div><div class="modal-body"><p class="quest-talk">' + s[2] + '</p><div class="choice-list">' +
      '<button class="choice-btn" data-s="0">🍀 ' + s[3][0] + '<br><small>かならずいいことがある</small></button>' +
      '<button class="choice-btn" data-s="1">🔥 ' + s[4][0] + '<br><small>成功率 ' + pct + '%。うまくいけば大きい！</small></button></div></div>');
    return new Promise(function (res) {
      self.el.modalBox.querySelectorAll('[data-s]').forEach(function (b) {
        b.addEventListener('click', function () { ns.sound.click(); self._closeModal(); res(b.getAttribute('data-s') === '1'); });
      });
    });
  };

  // ---------- 夢の大事業（後半の大きなお金の使い道。すべて架空） ----------
  ns.PROJECTS = [
    ['naha_bt', '那覇ベイ・スカイトレイン', '🚝', 50000], ['itoman_bt', '海人シーフードワールド', '🦐', 70000], ['ie_port', 'タッチュー空中ブランコ', '🎠', 70000], ['chatan', '沖縄縦断鉄道', '🚆', 240000], ['koza', 'コザ・ロックドーム', '🏟️', 80000], ['hetona_bt', 'やんばる樹上ホテル', '🛖', 80000],
    ['nago_bt', '美ら海ロープウェイ', '🚡', 100000], ['kume_port', 'ケラマ海中トンネル', '🐠', 150000], ['hirara', '宮古メガクルーズ港', '🛳️', 200000], ['ishigaki_port', '南ぬ島 海上鉄道', '🚆', 300000], ['mdaito', '大東宇宙港', '🚀', 400000], ['sea_tomari_mdaito_4', '海底都市リュウグウ', '🏰', 500000]
  ].filter(function (a) { return ns.NODE_MAP[a[0]]; }).map(function (a) {
    var j = { id: 'pj_' + a[0], nodeId: a[0], name: a[1], icon: a[2], base: a[3], price: a[3], rate: 25, category: 'project', stationName: ns.NODE_MAP[a[0]].name };
    ns.PROPERTY_MAP[j.id] = j;
    return j;
  });
  // 値段は遊ぶ年数に合わせる（どの長さでも、後半に手が届くように）
  ns.setProjectPrices = function (years) {
    var k = years <= 1 ? 0.14 : years <= 3 ? 0.36 : 0.85;
    ns.PROJECTS.forEach(function (j) { j.price = Math.round(j.base * k / 1000) * 1000; });
  };
  ns.projectAt = function (nodeId) { return ns.PROJECTS.filter(function (j) { return j.nodeId === nodeId; })[0]; };

  P._buildProject = async function (p, j) {
    if (this.state.ownership[j.id] !== undefined || p.money < j.price) return false;
    var n = ns.NODE_MAP[j.nodeId];
    p.money -= j.price;
    this.state.ownership[j.id] = p.id;
    p.gauge = 6;
    this.addLog('🏗️ ' + p.name + 'が夢の大事業「' + j.icon + ' ' + j.name + '」を完成させた！！', 'goal');
    this.updateHUD();
    ns.sound.goal();
    this.renderer.focusNode(j.nodeId, ns.ZOOM);
    this.renderer.addConfetti(n.x, n.y, 110);
    await this._cutIn(ns.CHARACTERS[p.id].avatar, j.icon + ' ' + j.name + ' 完成！！', ns.CHARACTERS[p.id].color);
    await this.showEventModal({ badge: '🏗️ 夢の大事業', title: j.icon + ' ' + j.name + ' 完成！！', body: '<p class="quest-talk">' + n.shortName + 'に新しい名所が生まれました！</p><p>' + p.name + 'に、毎年 <strong>＋' + yen(Math.round(j.price * j.rate / 100)) + '</strong> の収入が入ります。地図にも大きくのります。</p><p class="sub-note">⚡ 完成のお祝いで、必殺技ゲージが満タンに！</p>', buttonText: p.isHuman ? '夢がかなった！' : 'すごい…！' });
    return true;
  };

  // ---------- 買収（2年目から。独占中の駅と、守られている社長の物件は買えない） ----------
  ns.buyoutPrice = function (st, prop) { return Math.round(ns.propValue(st, prop) * 2 / 100) * 100; };
  ns.canBuyout = function (st, p, node, prop) {
    var o = st.ownership[prop.id];
    return st.year >= 2 && o !== undefined && o !== null && o !== p.id && !(st.players[o].guard > 0) && !ns.isStationMonopolizedBy(st, node.id, o);
  };
  P._buyout = function (p, node, prop) {
    var st = this.state, cost = ns.buyoutPrice(st, prop), o = st.players[st.ownership[prop.id]];
    if (!ns.canBuyout(st, p, node, prop) || p.money < cost) return null;
    p.money -= cost;
    o.money += cost;
    p.buyouts = (p.buyouts || 0) + 1;
    st.ownership[prop.id] = p.id;
    ns.sound.buy();
    this._talk(p, 'buy');
    this.addLog('🤝 ' + p.name + 'が ' + o.name + ' の「' + prop.name + '」を ' + yen(cost) + ' で買収！', 'highlight');
    if (ns.isStationMonopolizedBy(st, node.id, p.id)) {
      ns.sound.monopoly();
      this.renderer.addConfetti(node.x, node.y, 55);
      this.addLog('👑 ' + p.name + 'が【' + node.name + '】を独占！収益2倍！', 'goal');
    }
    this.updateHUD();
    return { owner: o, cost: cost };
  };
  // COMの大きな買い物：大事業 → だめなら買収
  P._comBig = async function (p, node) {
    var st = this.state, df = st.difficulty, j = ns.projectAt(node.id);
    if (j && st.ownership[j.id] === undefined && p.money >= j.price * 1.15 && Math.random() < { easy: 0.4, normal: 0.6, hard: 0.95 }[df]) { await this._buildProject(p, j); return; }
    if (df === 'easy' || Math.random() > (df === 'hard' ? 0.7 : 0.35)) return;
    var c = node.properties.filter(function (q) { return ns.canBuyout(st, p, node, q) && p.money > ns.buyoutPrice(st, q) * 1.6; });
    c.sort(function (a, b) { return b.price * b.rate - a.price * a.rate; });
    var r = c.length && this._buyout(p, node, c[0]);
    if (r && r.owner.isHuman) await this.showEventModal({ badge: '🤝 買収された！', title: p.name + 'に物件を買われた！', image: ns.CHARACTERS[p.id].avatar, body: '<p>【' + node.shortName + '】の「<strong>' + c[0].name + '</strong>」が買収されました。</p><p class="big-money-gain">代金 ＋' + yen(r.cost) + '</p><p class="sub-note">💡 駅の物件を全部そろえて独占すれば、買収されません。同じ駅に止まれば買い返せます。</p>', buttonText: 'おぼえてろ〜！' });
  };

  // ---------- 旅のふりかえり（結果発表に出す地図） ----------
  // スタンプは訪れた順に並んでいるので、順に結ぶと旅の跡になる
  P._travelMemory = function (p) {
    var W = ns.WORLD_WIDTH, H = ns.WORLD_HEIGHT, l = Object.keys(p.stamps).map(function (id) { return ns.NODE_MAP[id]; }).filter(Boolean), km = 0, far = null, fd = -1, c = ns.CHARACTERS[p.id].color, home = ns.NODE_MAP.naha_bt;
    if (l.length < 2) return '';
    l.forEach(function (n, i) {
      if (i) km += ns.km(n, l[i - 1]);
      var d = ns.km(n, home);
      if (d > fd) { fd = d; far = n; }
    });
    var lands = ns.REGIONS.filter(function (r) { return p.regions[r]; }).length;
    return '<h3 class="section-sub">🗺️ ' + p.name + 'の旅のふりかえり</h3><svg class="memory-map" viewBox="0 0 ' + W + ' ' + H + '"><image href="assets/map/overview.webp" width="' + W + '" height="' + H + '" preserveAspectRatio="none"/>' + ns.insetSvg() +
      '<polyline points="' + l.map(function (n) { return Math.round(n.x) + ',' + Math.round(n.y); }).join(' ') + '" fill="none" stroke="#fff" stroke-width="110" stroke-opacity="0.75" stroke-linejoin="round"/>' +
      l.map(function (n) { return '<circle cx="' + Math.round(n.x) + '" cy="' + Math.round(n.y) + '" r="190" fill="' + c + '" stroke="#fff" stroke-width="60"/>'; }).join('') + '</svg>' +
      '<div class="event-list">🚌 訪れたバス停 <strong>' + l.length + 'か所</strong>、' + lands + 'の地域をめぐりました。訪れた順に結ぶと <strong>約' + Math.round(km).toLocaleString('ja-JP') + 'km</strong>！' + (fd > 30 ? '<br>🧭 いちばん遠くは <strong>' + far.name + '</strong>（那覇から約' + Math.round(fd) + 'km）' : '') + '<br>🎯 一番乗り ' + p.goalCount + '回　❗ ご当地イベント ' + Object.keys(p.spots).length + 'か所</div>';
  };

  // ---------- 称号（ずっと残る） ----------
  function owned(st, p) { return Object.keys(st.ownership).filter(function (k) { return st.ownership[k] === p.id; }); }
  // [id, 絵, 名前, 条件の説明, 判定(p, st, rec, end)]  end は総合結果のときだけ { win, total }
  ns.TITLES = [
    ['goal1', '🎯', 'はじめの一歩', '目的地に一番乗りする', function (p) { return p.goalCount >= 1; }],
    ['goal5', '🚩', 'ゴールハンター', '1回のゲームで5回一番乗り', function (p) { return p.goalCount >= 5; }],
    ['spot5', '❗', '寄り道上手', '1回のゲームでご当地イベント5か所', function (p) { return Object.keys(p.spots).length >= 5; }],
    ['spot15', '🗺️', '沖縄まるごと通', '1回のゲームでご当地イベント15か所', function (p) { return Object.keys(p.spots).length >= 15; }],
    ['quiz5', '🎓', 'うちなー博士', '1回のゲームでクイズ5問正解', function (p) { return (p.quizOk || 0) >= 5; }],
    ['stamp50', '📔', 'スタンプ名人', '1回のゲームでスタンプ50個', function (p) { return Object.keys(p.stamps).length >= 50; }],
    ['region', '🏅', '地域の顔', 'どこかの地域のスタンプを全部集める', function (p) { return Object.keys(p.regionDone).length > 0; }],
    ['daito', '🌺', 'はるかなる大東', '大東諸島に上陸する', function (p) { return !!p.regions['大東']; }],
    ['nirai', '🌈', '伝説の旅人', 'ニライカナイにたどり着く', function (p) { return !!p.stamps.sea_nirai; }],
    ['edge', '🧭', '日本の果てを見た', '1回のゲームで日本最西端（久部良）と波照間島の両方へ', function (p) { return !!(p.stamps.kubura && p.stamps.hateruma); }],
    ['mono3', '🏢', '独占社長', '3つの駅を同時に独占する', function (p, st) { return ns.STATIONS.filter(function (s) { return ns.isStationMonopolizedBy(st, s.id, p.id); }).length >= 3; }],
    ['star3', '⭐', '増資の鬼', '1つの物件を★3まで育てる', function (p, st) { return owned(st, p).some(function (k) { return st.levels[k] >= 3; }); }],
    ['dream', '🏗️', '夢をかなえた社長', '夢の大事業を1つ完成させる', function (p, st) { return ns.PROJECTS.some(function (j) { return st.ownership[j.id] === p.id; }); }],
    ['buyout', '🤝', '買収王', '1回のゲームで物件を3件買収する', function (p) { return (p.buyouts || 0) >= 3; }],
    ['oku10', '💰', '10億円社長', '総資産10億円', function (p, st) { return ns.calcTotalAssets(st, p) >= 100000; }],
    ['oku50', '💎', '50億円社長', '総資産50億円', function (p, st) { return ns.calcTotalAssets(st, p) >= 500000; }],
    ['fish', '🎣', '釣り図鑑コンプリート', '魚を全種類釣る（何回かかってもよい）', function (p, st, r) { return ns.FISH.every(function (f) { return r.fish[f[0]]; }); }],
    ['allst', '👑', '沖縄全島制覇', '沖縄県の全部のバス停を訪れる（何回かかってもよい）', function (p, st, r) { return ns.STATIONS.every(function (s) { return s.isAbroad || r.st[s.id]; }); }],
    ['win', '🏆', '沖縄いちの社長', '優勝する', function (p, st, r, end) { return !!(end && end.win); }],
    ['winhard', '🔥', '最強のバス王', 'COMが「つよい」のとき、3年以上のゲームで優勝する', function (p, st, r, end) { return !!(end && end.win && st.difficulty === 'hard' && st.totalYears >= 3 && st.players.some(function (q) { return !q.isHuman; })); }]
  ];
  var RANKS = [[0, '見習い運転手'], [3, '一人前の運転手'], [6, 'ベテラン運転手'], [10, '名物社長'], [14, '沖縄の名士'], [21, '生ける伝説']];
  ns.titleRank = function (c) { return RANKS.filter(function (r) { return c >= r[0]; }).pop()[1]; };

  // 新しく取った称号の一覧を返す
  P._checkTitles = function (p, end) {
    if (!p.isHuman) return [];
    var r = this._getRec(), st = this.state, got = ns.TITLES.filter(function (t) { return !r.ach[t[0]] && t[4](p, st, r, end); });
    if (!got.length) return got;
    this._rec({ ach: got.map(function (t) { return t[0]; }) });
    got.forEach(function (t) { this.addLog('🎖️ ' + p.name + 'が称号「' + t[1] + ' ' + t[2] + '」を手に入れた！', 'goal'); }, this);
    if (!end) {
      ns.sound.monopoly();
      var n = ns.NODE_MAP[p.nodeId];
      this.renderer.addConfetti(n.x, n.y, 30);
      this.showToast('🎖️ 称号ゲット！ ' + got.map(function (t) { return t[1] + ' ' + t[2]; }).join('　'));
    }
    return got;
  };
  ns.titlesHtml = function (r) {
    var c = ns.TITLES.filter(function (t) { return r.ach[t[0]]; }).length;
    return '<h3 class="section-sub">🎖️ 称号　' + c + '/' + ns.TITLES.length + '　いまの肩書き：' + ns.titleRank(c) + '</h3><div class="titles">' + ns.TITLES.map(function (t) {
      return '<div class="ttl' + (r.ach[t[0]] ? ' on' : '') + '"><b>' + (r.ach[t[0]] ? t[1] : '🔒') + ' ' + t[2] + '</b><small>' + t[3] + '</small></div>';
    }).join('') + '</div>';
  };
})(window.OkinawaBusTetsu);
