// 沖縄バス鉄 - 島の行事（その月、その場所でだけ起きる、ご当地イベント）
// 時期は、自治体・観光案内・琉球新報の記事で確かめたもの（2026年12月）。旧暦の行事は、いちばん多い月に置いた
(function (ns) {
  var P = ns.Game.prototype;
  // m: 月（なければ1年中） at: 駅 name: 短い名前 s: ns.SPOTS と同じ形
  ns.FEST = [
    { m: [4], at: 'maehama hirara ueno kurima', name: '宮古島トライアスロン', s: ['🏊', '宮古島トライアスロン', '泳いで3km、自転車で123km、走って42km！ 島じゅうが応援にわきます。', ['水とバナナをくばる', '「ありがとう！」の声が、いくつも。', { g: 3 }], ['応援バスを走らせる', 0.6, '沿道がバスでうまった！ 大もうけ！', { m: 2400 }, '道が選手でいっぱい。バスが動けない…', { m: -400 }]] },
    { m: [4, 5], at: 'ie_port ie_tacchu', name: '伊江島ゆり祭り', s: ['🌼', '伊江島ゆり祭り', '海をのぞむ丘が、白いテッポウユリでいっぱいです。', ['花の中をさんぽする', 'いい香り。心がすっきり！', { g: 3 }], ['ゆりソフトの屋台を出す', 0.6, '行列がとまらない！', { m: 2000 }, 'ハチも行列にならんでいた…', { m: -300 }]] },
    { m: [4, 5], at: 'kume_port kume_eef kume_gushikawa kume_banta', name: 'クメジマボタル', s: ['✨', 'クメジマボタルの夜', '世界でこの島にしかいないホタルが、川べりで光っています。', ['明かりを消して見守る', 'ひとつ、またひとつ。夢のような夜。', { g: 4 }], ['川のそうじを手伝う', 0.7, '来年は、もっと光りそう！ 島から感謝状が。', { m: 1700, guard: 3 }, '足がすべって、どろだらけ…', { m: 0 }]] },
    { m: [1, 5, 10], at: 'am_kametsu am_inutabu', name: '徳之島の闘牛大会', s: ['🐂', '徳之島の闘牛大会', '年に3回の大きな大会。「ワイド！ ワイド！」と太鼓がひびきます。', ['客席で声援を送る', '勝った牛の背中で、みんなが踊った！', { g: 3 }], ['横綱の勝負を予想する', 0.5, '大当たり！ 島じゅうが大さわぎ！', { m: 2800 }, '相手の牛が、強かった…', { m: -500 }]] },
    { m: [6], at: 'itoman_bt kyan karate toyosaki', name: '糸満ハーレー', s: ['🛶', '糸満ハーレー', '旧暦5月4日。海人（うみんちゅ）が、大漁と海の安全を願って舟をこぎます。', ['カンカンと鐘を鳴らす', '海の神さまに、とどいた気がする。', { guard: 4 }], ['わざとひっくり返る「クンヌカセー」に出る', 0.5, 'すばやく起こして、大はくしゅ！', { m: 2300 }, 'ひっくり返ったまま、進めない…', { m: -300 }]] },
    { m: [6, 7], at: 'kabira tamatori higashi_village', name: 'パインの収かく', s: ['🍍', 'パインの収かくまっさかり', '畑いちめんに、甘い香り。人手が足りないそうです。', ['収かくを手伝う', 'おみやげに、完熟パインをどっさり！', { m: 1300 }], ['手でちぎって食べる早食い', 0.5, '優勝！ パイン王のかんむりをもらった！', { m: 2100, g: 1 }, '舌が、ひりひり…', { m: 0 }]] },
    { m: [7], at: 'kubura yon_sonai yon_tategami yonaguni_airport', name: '与那国カジキ釣り大会', s: ['🎣', '国際カジキ釣り大会', '日本のいちばん西の港に、釣り人が集まりました。', ['港でカジキの丸焼きを食べる', 'ほっぺたが落ちそう！', { g: 3 }], ['船に乗って大物をねらう', 0.4, '200キロをこえる大物だ！！', { m: 4200 }, '船よいで、海にごあいさつ…', { m: -500 }]] },
    { m: [8], at: 'am_naze am_tsumugi am_airport', name: '奄美まつり', s: ['🥁', '奄美まつり', '舟こぎ競争に、花火に、八月踊り。名瀬の町が大にぎわいです。', ['八月踊りの輪に入る', 'だんだん速くなる太鼓に、足が止まらない！', { g: 3 }], ['舟こぎ競争に出る', 0.5, '息ぴったり！ 優勝だ！', { m: 2300 }, '右と左で、かけ声がずれた…', { m: -300 }]] },
    { m: [8], at: 'ishigaki_port euglena isg_yaima ishigaki_airport', name: '石垣のアンガマ', s: ['👺', 'アンガマがやってきた', '旧盆の夜。あの世から来たおじいとおばあが、ふしぎな声で問答をします。', ['いっしょに踊る', 'ご先祖さまも、にっこり。守られている気がする。', { guard: 4 }], ['おじいに珍問をぶつける', 0.55, '名答に大ばくしょう！ ごほうびが飛んできた！', { m: 1900 }, '「それは、あの世で教えよう」', { m: 0 }]] },
    { m: [9], at: 'mdaito mda_rum mda_ooike mdaito_airport kdaito kda_higashi kdaito_airport', name: '大東の島まつり', s: ['🤼', '大東の島まつり', '江戸相撲と沖縄角力（ずもう）。八丈島と沖縄、二つの文化がまざった島です。', ['赤ちゃんの土俵入りを見る', '元気な泣き声に、力がわいた！', { g: 4 }], ['沖縄角力に飛び入り', 0.45, '帯をつかんで、背中を土につけた！ 一本！', { m: 5000 }, 'ころりと投げられた…', { m: -500 }]] },
    { m: [9], at: 'tarama', name: '多良間の八月踊り', s: ['🎭', '多良間の八月踊り', '旧暦8月の3日間、島は踊りと組踊（くみおどり）につつまれます。', ['しずかに見とれる', '何百年も続く踊りに、心があらわれた。', { g: 4 }], ['お弁当の屋台を出す', 0.65, 'ヤギ汁弁当が、すぐに売り切れ！', { m: 2300 }, 'ヤギに弁当を食べられた…', { m: -400 }]] },
    { m: [10], at: 'ogami ikema miya_sunayama', name: 'パーントゥ', s: ['👹', 'パーントゥが来た！', '泥だらけの神さまが、泥をぬって回ります。ぬられると、厄（やく）が落ちるとか。', ['泥をぬってもらう', 'どろどろ！ でも、貧乏神もよりつかない！', { guard: 6 }], ['走ってにげる', 0.35, 'にげきった！ 足がきたえられた！', { g: 5 }, 'つかまった！ バスまで泥だらけ…', { m: -500, guard: 4 }]] },
    { m: [10], at: 'irabu shimoji', name: 'サシバの渡り', s: ['🦅', 'サシバの大群', '南へ旅するタカが、1万羽ほど島で羽を休めます。', ['空を見上げて数える', '一羽、二羽… 心がひろくなった。', { g: 3 }], ['バードウォッチングのバスを出す', 0.6, '空いちめんのタカ！ お客さんは大感激！', { m: 2300 }, '今日は風がなくて、飛ばなかった…', { m: 0 }]] },
    { m: [10], at: 'iheya_port nento', name: '伊平屋ムーンライトマラソン', s: ['🌕', 'ムーンライトマラソン', '夕方にスタートして、月明かりの下を走ります。', ['コースを灯りで照らす', '選手も、月も、笑っていた。', { g: 3 }], ['自分も走る', 0.5, '波の音を聞きながら完走！', { m: 2400 }, '月に見とれて、道をまちがえた…', { m: 0 }]] },
    { m: [11], at: 'taketomi take_kondoi', name: '竹富島の種子取祭', s: ['🌾', '種子取祭（タナドゥイ）', '600年続くといわれる、種まきのお祭り。芸能が、いくつも神さまにささげられます。', ['島の人と巻き歌を歌う', '「うつぐみ」の心にふれた。', { guard: 4 }], ['芸能を手伝う', 0.6, '「また来年も！」と、島じゅうから感謝された！', { m: 2300 }, 'せりふが、ぜんぶ飛んだ…', { m: 0 }]] },
    { m: [11], at: 'shuri makishi omoromachi shikina', name: '琉球王朝の行列', s: ['👑', '琉球王朝の絵巻行列', '王さまと王妃さまの行列が、国際通りを進みます。', ['旗をふって見おくる', '王さまと目が合った！', { g: 3 }], ['おともの役に立候補', 0.5, '姿勢がりっぱだと、ほめられた！', { m: 2100 }, '衣装のすそを、ふんでしまった…', { m: -300 }]] },
    { m: [12], at: 'naha_bt naminoue tomari naha_airport akamine makishi haebaru gushichan itoman_bt kyan toyosaki', name: 'NAHAマラソン', s: ['🏃', 'NAHAマラソン', '那覇から南部をまわる42.195km。道ぞいは、応援と食べ物でいっぱいです。', ['黒糖とみかんをくばる', '「おいしい！」ランナーが元気になった。', { g: 3 }], ['バスの制服で走る', 0.45, '制限時間ぎりぎりで完走！ テレビに出た！', { m: 2900 }, '応援のおそばを食べすぎて、走れない…', { m: -200 }]] },
    { m: [12], at: 'yomitan_bt zakimi zanpa murasaki', name: '読谷の陶器市', s: ['🏺', '読谷山焼の陶器市', 'やちむん（焼き物）の里に、工房の器がずらりとならびます。', ['マカイ（お茶わん）を1つ買う', '毎日のごはんが、おいしくなった。', { g: 2 }], ['ほり出し物をさがす', 0.5, '名人の大皿を発見！', { m: 2500 }, '持って帰るとちゅうで、ガシャン…', { m: -400 }]] },
    { m: [1], at: 'nago_bt nagojo motobu_port nakijin neopark', name: 'やんばるの桜まつり', s: ['🌸', '日本一早い桜まつり', 'こいピンク色のカンヒザクラ。沖縄の桜は、北から南へ、山の上から下へさいていきます。', ['お花見べんとうを広げる', '1月なのに、ぽかぽか。いい気分！', { g: 3 }], ['夜桜バスを走らせる', 0.6, 'ライトアップの城跡へ、満員御礼！', { m: 2300 }, 'メジロに席をとられた…', { m: 0 }]] },
    { m: [1, 2, 3], at: 'zamami zama_ama aka tokashiki aharen sea_tomari_aka_2 sea_tomari_tokashiki_1', name: '慶良間のクジラ', s: ['🐋', 'ザトウクジラが来た！', '子育てのため、北の海から慶良間へやって来ます。', ['そっと見守る', '親子のクジラが、ゆっくり通っていった。', { g: 4 }], ['ホエールウォッチングの船を出す', 0.6, 'ザッパーン！ 目の前で大ジャンプ！！', { m: 2900 }, '見えたのは、大きな波だけだった…', { m: -200 }]] },
    { m: [2], at: 'kuroshima', name: '黒島牛まつり', s: ['🐄', '黒島牛まつり', '人より牛のほうが、ずっと多い島。くじの1等は、なんと牛1頭！', ['牛と綱引き', '牛は、びくともしない！ 大笑い！', { g: 3 }], ['くじを引く', 0.3, '1等！ 牛が当たった！！', { m: 5000 }, 'はずれ。牛がモーとなぐさめてくれた…', { m: 0 }]] },
    { m: [1, 2, 3], at: 'mdaito mda_rum mda_ooike kdaito ueno miya_aragusuku hennazaki kohama', name: 'サトウキビの収かく', s: ['🌾', 'サトウキビの収かく', '製糖工場のえんとつから、甘い香り。島がいちばんいそがしい季節です。', ['キビたおしを手伝う', 'しぼりたての汁で、元気いっぱい！', { m: 1500 }], ['キビを運ぶバスに変身', 0.55, '工場まで何往復も！ 大かつやく！', { m: 2500 }, 'バスが、べたべたになった…', { m: -300 }]] },
    { m: [3], at: 'higashi_village kayo hiji', name: '東村つつじ祭り', s: ['🌺', '東村つつじ祭り', '丘いちめん、赤とピンクのつつじ。やんばるの春です。', ['花の道をさんぽする', '海まで見わたせて、いい気分！', { g: 3 }], ['スタンプラリーに出る', 0.6, '全部まわって、1等賞！', { m: 1900 }, '花に見とれて、時間ぎれ…', { m: 0 }]] },
    { m: [4], at: 'ikei_island hamahiga henza kafu_banta azama chinen', name: '浜下り', s: ['🐚', '浜下り（はまうり）', '旧暦3月3日。潮のひいた浜で、手足を海にひたして、健康を願います。', ['足を海につける', 'わるいものが、すうっと流れていった。', { guard: 4 }], ['貝をさがす', 0.55, 'ざるいっぱい！ お汁にして大ふるまい！', { m: 1700 }, 'ヤドカリだけだった…', { m: 0 }]] },
    { at: 'hirara miya_sunayama ueno maehama kurima irabu ikema hennazaki', name: 'オトーリ', s: ['🍶', 'オトーリがはじまった！', '「親」が口上をのべて、みんなに杯を回す、宮古の宴会です。社長は運転があるので、さんぴん茶で参加！', ['みんなの口上を聞く', '島の人と、すっかり友だちに。', { card: 1 }], ['親になって口上をのべる', 0.55, '「いい口上だった！」と大はくしゅ！', { m: 2200, g: 1 }, '話が長すぎて、みんな寝てしまった…', { m: 0 }]] }
  ];
  ns.FEST.forEach(function (f, i) { f.i = i; f.at = f.at.split(' ').filter(function (id) { return ns.NODE_MAP[id]; }); });
  // 今月の行事のうち、その社長がまだ参加していないもの（1回のプレイで1回だけ）
  ns.festNow = function (st, p) {
    return ns.FEST.filter(function (f) { return f.m && f.m.indexOf(st.month) !== -1 && !(p.fest || {})[f.i]; });
  };

  // 会場の駅から3マス以内なら、参加できる
  function close(f, id, d) { return f.at.some(function (a) { return ns.getDistance(a, id) <= d; }); }
  // 止まったとき。行事が起きたら true（その番は、名所のできごとは起きない）
  P._festEvent = async function (p, node) {
    var st = this.state, f = ns.festNow(st, p).filter(function (q) { return close(q, node.id, 3); })[0];
    p.fest = p.fest || {};
    if (!f && Math.random() < 0.5) f = ns.FEST.filter(function (q) { return !q.m && !p.fest[q.i] && close(q, node.id, 1); })[0];
    if (!f) return false;
    p.fest[f.i] = st.year;
    await this._playSpot(p, node, f.s, (f.m ? st.month + '月の' : '') + '島の行事');
    return true;
  };

  // 月のはじめの知らせ
  var show0 = P._monthShow;
  P._monthShow = function () {
    show0.call(this);
    var st = this.state, me = st.players.filter(function (p) { return p.isHuman; })[0] || st.players[0], l = ns.festNow(st, me);
    if (!l.length) return;
    this.addLog('📅 ' + st.month + '月の島の行事：' + l.map(function (f) { return f.s[0] + f.name + '（' + ns.NODE_MAP[f.at[0]].region + '）'; }).join('、'), 'info');
  };
  // ミッション欄：押すと、その場所を地図で見られる
  P._festRow = function (p) {
    var l = ns.festNow(this.state, p);
    return l.length ? '<div class="ms-row">📅 ' + this.state.month + '月の行事<div class="fest-list">' + l.map(function (f) { return '<button class="fest-chip" data-fest="' + f.i + '" title="場所を地図で見る">' + f.s[0] + ' ' + f.name + '</button>'; }).join('') + '</div></div>' : '';
  };
  ns.festGo = function (i) {
    var g = ns.game, st = g.state, l = ns.FEST[i].at.map(function (id) { return ns.NODE_MAP[id]; }), me = ns.NODE_MAP[(st.players.filter(function (p) { return p.isHuman; })[0] || st.players[st.currentPlayerIndex]).nodeId];
    l.sort(function (a, c) { return ns.getDistance(me.id, a.id) - ns.getDistance(me.id, c.id); });
    g.renderer.focusNode(l[0].id, ns.ZOOM);
    var m = ns.FEST[i].m, on = !m || m.indexOf(st.month) !== -1;
    g.showToast(ns.FEST[i].s[0] + ' ' + (on ? '' : m[0] + '月に、') + l[0].shortName + 'の近く（3マス以内）に止まると参加できます。いまの場所から あと' + ns.getDistance(me.id, l[0].id) + 'マス');
  };
  window.addEventListener('DOMContentLoaded', function () {
    document.getElementById('mission-box').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fest]');
      if (b) ns.festGo(+b.dataset.fest);
    });
  });
})(window.OkinawaBusTetsu);
