// 沖縄バス鉄 - 離島の駅の統合・島の記憶のマス・本土と海外・地域（買い占めの単位）
// worldData2.js の後、mapGeo.js の前に読み込む。直したら tools/build_map.py で位置と線を計算し直す
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};
(function (ns) {
  var X = ns.EXTRA_NODES, GEO = ns.GEO;

  // ==================== 1. 近くの駅をまとめる（残す駅: まとめる駅…） ====================
  var MERGE = {
    // 離島
    ie_port: 'ie_beach ie_nyatiya', ie_tacchu: 'ie_wajii ie_light', iheya_port: 'iheya_yonezaki', nento: 'iheya_kumaya iheya_yahe', izena_mura: 'izena_futami izena_uchihana',
    tokashiki: 'toka_north', aharen: 'toka_tokashiku', zamami: 'zama_takatsuki zama_asa', zama_ama: 'zama_inazaki', aka: 'aka_nishibama', tonaki: 'tona_omoto', aguni: 'agu_ugu', agu_mahana: 'agu_terabuta',
    kume_airport: 'kume_shinri', kume_gushikawa: 'kume_goeda', kume_banta: 'kume_tachijami', kume_eef: 'kume_tatami kume_maja', kume_port: 'kume_shimajiri',
    mdaito: 'mda_shioya mda_hinomaru', mda_ooike: 'mda_baribari mda_kaigunbo', kdaito: 'kda_joriku kda_museum', kdaito_airport: 'kda_daitogu',
    miyako_airport: 'miya_botanic', hirara: 'miya_toriba', ikema: 'miya_nishihenna ike_funakusu miya_kaichu', ueno: 'miya_shigira miya_imgya', kurima: 'miya_maiba', irabu: 'ira_makiyama ira_toguchi', shimoji: 'ira_sawada shi_nakanoshima', tarama: 'tar_yaeyama tar_futenma', miya_aragusuku: 'miya_yoshino',
    ishigaki_airport: 'shiraho isg_miyara', ishigaki_port: 'isg_maezato', isg_yaima: 'isg_fusaki isg_omoto', euglena: 'isg_limestone', kabira: 'isg_sukuji', tamatori: 'isg_nosoko', hirakubo: 'isg_akashi isg_sabichi',
    taketomi: 'take_mura', take_kondoi: 'take_kaiji', kohama: 'koh_sugar', koh_haimuru: 'koh_ufudaki koh_kubazaki', kuroshima: 'kur_iko kur_kenkyu kur_nakamoto',
    ohara: 'iri_otomi', iri_mihara: 'iri_komi iri_takana', uehara: 'iri_pinai iri_tsuki', urauchi: 'iri_sonai', funauki: 'iri_ida', hater_nishi: 'hater_mura hater_pemuchi',
    yon_sonai: 'yon_tinda', yon_tategami: 'yon_ayami yon_kotou', kudaka: 'kud_ishiki', tsuken: 'tsu_tomai', hamahiga: 'hama_shirumi',
    // 本島（駅が混み合っていた所）
    kodomo: 'tonan undopark', chatan: 'sunabe', yomitan_bt: 'toya', gushikawa: 'uken', ishikawa: 'ishikawadake kurashiki yaka_beach', kin: 'igei okukubi', ginoza: 'gino_port', matsuda: 'kushi_mura',
    kayo: 'banzaki', kyoda_ic: 'todoroki', seragaki: 'kenmin_mori', motobu_port: 'gorilla', nago_pine: 'izumi', nakijin: 'akahaka', unten: 'nak_uppama', kouri_island: 'tinu_hama', moonbeach: 'oist',
    higashi_village: 'ges_uppama hig_miyagi fukuchi', kuina_mori: 'aha_dam fungawa', hetona_bt: 'yona', adan: 'sosu benoki', ogimi: 'taiho taataki'
  };
  // まとめた駅が物件駅だったが、島の記憶のマスに変わるもの・なくなる小さなマス
  var DROP = 'iri_haemida iri_utara izena_serikyaku tona_anjera agu_mura kume_gima kume_nakadomari tar_maedomari isg_itona isg_inoda take_aiyaru kur_agari ira_shiratori kud_roman ie_runway kda_byobu miya_kawamitsu iheya_dana geruma_fukaji hater_airport iri_toyohara p_yomitan_onna ie_yuri'.split(' ');
  var GONE = ns.GONE, removed = {};
  ns.MERGED = {};
  Object.keys(MERGE).forEach(function (k) { MERGE[k].split(' ').forEach(function (g) { removed[g] = k; GONE[g] = k; (ns.MERGED[k] = ns.MERGED[k] || []).push(g); }); });
  DROP.forEach(function (g) { removed[g] = ''; });

  // ==================== 2. 島の記憶のマス（物件はなし。内容は peace.js） ====================
  // id|名前|短い名前|緯度,経度|地域|系統|つなぐ先
  ns.PEACE_NODES = [];
  [
    'pc_tsushima|対馬丸記念館|対馬丸記念館|26.2202,127.6729|那覇|2・5・15番 西武門|naminoue',
    'pc_kaigun|旧海軍司令部壕|海軍司令部壕|26.1862,127.6767|南部|33・46・101番 豊見城公園前|m_naha_south,karate',
    'pc_haebaru|南風原の道|=card|26.1869,127.7305|南部|309番 福祉センター入口|haebaru,p_shuri_yonabaru',
    'pc_todoroki|糸満・伊敷の道|=plus|26.1082,127.6762|南部|108番 伊敷|p_itoman_himeyuri,itoman_bt',
    'pc_abuchira|玉城・糸数の道|=card|26.1552,127.7560|南部|51番 糸数入口|okinawa_world,tamagusuku',
    'pc_chibichiri|チビチリガマ・シムクガマ|読谷のガマ|26.4030,127.7230|中部|29番 波平|toya_x',
    'pc_miyamori|宮森小学校（630館）|宮森小学校|26.4263,127.8259|中部|22番 石川|ishikawa',
    'pc_iejima|伊江島・東江前の道|=card|26.7192,127.8219|北部離島|伊江島バス|ie_port,ie_tacchu',
    'pc_airakuen|沖縄愛楽園|沖縄愛楽園|26.6780,128.0188|北部|屋我地島|yagaji',
    'pc_tokashiki|白玉之塔（渡嘉敷島）|白玉之塔|26.2080,127.3560|慶良間・久米|渡嘉敷島 島内|tokashiki',
    'pc_yaeyama|八重山平和祈念館|八重山平和祈念館|24.3400,124.1450|八重山|石垣市 新栄町|ishigaki_port,isg_yaima'
  ].forEach(function (l) {
    var a = l.split('|');
    GEO[a[0]] = a[3].split(',').map(Number);
    // 短い名前が「=card」などのものは、ふつうのマス
    var plain = a[2].charAt(0) === '=' ? a[2].slice(1) : '';
    X.push({ id: a[0], name: a[1], shortName: plain ? { card: 'カード駅', plus: 'プラス駅' }[plain] : a[2], type: plain || 'peace', region: a[4], busRoute: a[5], edges: [] });
    if (!plain) ns.PEACE_NODES.push(a[0]);
    a[6].split(',').forEach(function (to) { if (to === 'toya_x') to = 'yomitan_bt'; ns.ROADS.push(a[0] + '-' + to); });
    if (a[0] === 'pc_chibichiri') ns.ROADS.push(a[0] + '-murasaki');
  });
  // 奄美群島（鹿児島県）。1609年まで琉球王国の一部で、言葉や歌、グスクなど、沖縄と通じるものが多い
  function AM(id, name, short, la, lo, route, trivia, props) {
    GEO[id] = [la, lo];
    X.push({ id: id, name: name, shortName: short, type: 'station', region: '奄美', busRoute: route, edges: [], trivia: trivia, properties: props.split('/').map(function (t, i) { var a = t.split(','); return { id: id + '_' + (i + 1), name: a[0], category: a[1], price: +a[2], rate: +a[3], icon: a[4] }; }) });
  }
  AM('am_yoron', '与論島（茶花）', '与論島', 27.052, 128.408, '南陸運 与論島内線', '鹿児島県でいちばん南の島。沖縄本島の辺戸岬から見えます。復帰前は、この海が日本とアメリカ統治の沖縄との境目でした。', 'もずくそば屋,food,1200,80,🍜/与論焼の窯元,shop,5000,50,🏺/ギリシャ風ホテル,hotel,14000,35,🏨');
  AM('am_yuri', '百合ヶ浜', '百合ヶ浜', 27.038, 128.455, '与論島 グラスボート', '春から夏の大潮のころ、沖に真っ白な砂浜がぽっかりとあらわれます。', '星砂の小びん屋,shop,1300,79,⭐/グラスボート,leisure,4500,52,🚤/海の家,food,11000,37,🏖️');
  AM('am_wadomari', '沖永良部島（和泊）', '沖永良部島', 27.392, 128.655, '沖永良部バス 和泊線', '花の島。明治のころからユリの球根を世界へ送り出してきました。', 'えらぶゆりの花屋,shop,1500,77,🌼/きくらげ農園,food,5000,50,🍄/花の宿,hotel,13000,35,🏨');
  AM('am_shoryu', '昇竜洞', '昇竜洞', 27.372, 128.560, '沖永良部バス 知名線', '島の地下には200をこえる鍾乳洞があるといわれ、「ケイビングの聖地」とよばれます。', '洞くつ探検ツアー,leisure,2000,70,🔦/田いも屋,food,5000,50,🍠/ウミガメの見える宿,hotel,12000,36,🐢');
  AM('am_kametsu', '徳之島（亀津）', '徳之島', 27.727, 129.018, '徳之島総合陸運 亀津線', '長寿と子だから、そして闘牛の島。闘牛は沖縄のうるま市などとも交流があります。', '島豆腐の店,food,1400,78,🫘/黒糖焼酎の蔵,food,6000,48,🍶/コーヒー農園,food,13000,36,☕');
  AM('am_inutabu', '犬田布岬', '犬田布岬', 27.697, 128.885, '徳之島総合陸運 平土野線', '断崖の岬。沖合には、戦艦大和の戦没者をいたむ慰霊塔が建っています。', '岬の休けい所,food,1200,80,🍧/闘牛グッズ店,shop,4500,52,🐂/夕日のコテージ,hotel,12000,36,🌇');
  AM('am_naze', '奄美市名瀬', '名瀬', 28.378, 129.494, 'しまバス 名瀬市街地線', '奄美群島でいちばん大きな町。鶏飯（けいはん）は、薩摩の役人をもてなした料理がもとといわれます。', '鶏飯の名店,food,2000,72,🍚/黒糖焼酎バー,food,7000,46,🥃/名瀬の市場,shop,18000,32,🐟');
  AM('am_airport', '奄美空港（あやまる岬）', '奄美空港', 28.430, 129.712, 'しまバス 空港線', '奄美の空の玄関。近くのあやまる岬からは、喜界島が見えます。', '島バナナジュース,food,1500,77,🍌/田中さんの美術館カフェ,leisure,8000,43,🖼️/海辺のリゾート,hotel,26000,30,🏨');
  AM('am_tsumugi', '大島紬の里（龍郷）', '大島紬の里', 28.420, 129.590, 'しまバス 龍郷線', '大島紬は、泥で染めた糸で織る絹の布。1300年の歴史があるといわれます。', '泥染め体験,leisure,2000,70,🧵/大島紬の工房,shop,9000,42,🧣/紬の資料館,shop,18000,32,🏛️');
  AM('am_mangrove', '住用マングローブ', 'マングローブ原生林', 28.257, 129.408, 'しまバス 古仁屋線', '国内で西表島に次ぐ大きさのマングローブ林。奄美・徳之島・沖縄島北部・西表島は、いっしょに世界自然遺産になりました。', 'カヌー体験,leisure,2200,70,🛶/タンカン農園,food,5500,49,🍊/森のロッジ,hotel,14000,35,🏕️');
  AM('am_koniya', '古仁屋（せとうち海の駅）', '古仁屋', 28.146, 129.312, 'しまバス 古仁屋線', '大島海峡をへだてて加計呂麻島と向かいあう港町。クロマグロの養殖がさかんです。', 'まぐろ丼の店,food,2000,72,🐟/海上タクシー,biz,7000,46,🚤/クロマグロ養殖場,biz,28000,29,🎣');
  AM('am_kakeroma', '加計呂麻島', '加計呂麻島', 28.128, 129.262, '加計呂麻バス', 'デイゴ並木の島。旧暦9月9日には「諸鈍シバヤ」という芝居がおどられます。', 'きび酢の工場,food,1500,77,🫙/デイゴ茶屋,food,4500,52,🌺/入り江の宿,hotel,12000,36,🏡');
  AM('am_kikai', '喜界島', '喜界島', 28.318, 129.935, '喜界バス 本線', 'サンゴ礁が隆起してできた島。いまも世界でもめずらしい速さで高くなっています。', '白ゴマの製菓店,food,1600,76,🍪/サトウキビ一本道カフェ,food,5000,50,☕/サンゴ研究の宿,hotel,13000,35,🪸');
  X.push({ id: 'gs_yoron', name: '与論城跡', shortName: '与論城跡', type: 'peace', region: '奄美', busRoute: '南陸運', edges: [] }); GEO.gs_yoron = [27.026, 128.425];
  X.push({ id: 'pc_amami', name: 'おがみ山公園（奄美の復帰）', shortName: 'おがみ山', type: 'peace', region: '奄美', busRoute: 'しまバス', edges: [] }); GEO.pc_amami = [28.362, 129.510];
  ns.PEACE_NODES.push('gs_yoron', 'pc_amami');
  ns.ROADS.push('am_yoron-gs_yoron-am_yuri-am_yoron', 'am_wadomari-am_shoryu', 'am_kametsu-am_inutabu', 'am_naze-am_tsumugi-am_airport', 'am_naze-pc_amami-am_mangrove-am_koniya', 'am_tsumugi-pc_amami');
  // もとからあるマスのうち、島の記憶のマスにするもの（mapData.js の本島の基本マス）
  ns.TO_PEACE = {
    himeyuri: { name: 'ひめゆりの塔', shortName: 'ひめゆりの塔' },
    c_heiwa: { name: '平和の礎（平和祈念公園）', shortName: '平和の礎' },
    c_shintoshin: { name: '浦添城跡（前田高地）', shortName: '浦添城跡' }
  };
  Object.keys(ns.TO_PEACE).forEach(function (id) { ns.PEACE_NODES.push(id); });
  GEO.himeyuri = [26.0966, 127.6885]; GEO.c_heiwa = [26.0959, 127.7243]; GEO.kakazu = [26.2583, 127.7363]; GEO.c_shintoshin = [26.2475, 127.7300]; GEO.c_henoko = [26.5290, 128.0370];
  // 駅（物件もある）だけれど、はじめて止まると「島の記憶」も読めるところ
  ns.MEMORY_STATIONS = ['shuri', 'nakijin', 'zakimi', 'katsuren', 'nakagusuku', 'tamagusuku', 'kume_gushikawa', 'sefa_utaki', 'kudaka', 'hamahiga', 'daiseki', 'hirara', 'yara', 'futenma', 'koza', 'makishi', 'euglena'];

  // ==================== 道のつなぎ直し（なくなったマスの両どなりを、つなぐ） ====================
  var adj = {}, link = function (a, b) { if (a === b) return; (adj[a] = adj[a] || {})[b] = 1; (adj[b] = adj[b] || {})[a] = 1; };
  ns.ROADS.forEach(function (r) { r.split('-').forEach(function (id, i, a) { if (i) link(a[i - 1], id); }); });
  var near = function (a, b) { var p = GEO[a], q = GEO[b]; return p && q ? Math.hypot((p[0] - q[0]) * 1.1, p[1] - q[1]) : 9; };
  function contract(g, keep) {
    var nb = Object.keys(adj[g] || {});
    nb.forEach(function (n) { delete adj[n][g]; });
    delete adj[g];
    if (nb.length < 2) return;
    var hub = nb.indexOf(keep) !== -1 ? keep : nb.slice().sort(function (a, b) { return near(a, g) - near(b, g); })[0];
    nb.forEach(function (n) { if (n !== hub) link(hub, n); });
  }
  Object.keys(removed).forEach(function (g) { contract(g, removed[g]); });
  // 残った小さなマスのうち、となりに近すぎるものもはずす（道の途中のマスは squares.js が間隔をそろえて置く）
  var STAY = /^(hw_|pc_|c_henoko|shop_|yukishio|yonehara|p_yanbaru_cross|furuzamami|hatenohama|shimajiri|hikawa|shirahama|tarama_airport|hoshino|aragusuku|nice_|kaberu|saisan|toriike|c_shintoshin|c_heiwa|kakazu|yagaji|gusukube|m_naha_south|p_itoman_himeyuri)/;
  var BASE = {}; Object.keys(GEO).forEach(function (id) { BASE[id] = 1; }); X.forEach(function (n) { delete BASE[n.id]; });
  X.slice().forEach(function (n) {
    if (removed[n.id] !== undefined || n.type === 'station' || n.type === 'peace' || STAY.test(n.id) || !adj[n.id]) return;
    var nb = Object.keys(adj[n.id]);
    if (nb.length > 2) return;
    if (nb.length < 2 || nb.some(function (b) { return near(b, n.id) < 0.022; })) { removed[n.id] = ''; contract(n.id, ''); }
  });
  ns.ROADS = [];
  Object.keys(adj).forEach(function (a) { Object.keys(adj[a]).forEach(function (b) { if (a < b) ns.ROADS.push(a + '-' + b); }); });
  // 特別な線は、駅が残っているので そのまま。シュガートレインの星野洞も残す
  ns.MERGED_PROPS = {};
  X.forEach(function (n) { if (removed[n.id] !== undefined && n.properties) ns.MERGED_PROPS[n.id] = { props: n.properties, name: n.shortName }; });
  // 国頭村の与那は、与那原と物件の番号（yona_1…）が重なっていたので付け直す
  ns.MERGED_PROPS.yona.props.forEach(function (p, i) { p.id = 'yonakunjan_' + (i + 1); });
  ns.EXTRA_NODES = X = X.filter(function (n) { return removed[n.id] === undefined; });
  Object.keys(removed).forEach(function (g) { delete GEO[g]; });

  // 組み立てのとき（mapData.js）に、本島の基本マスも合わせて直す
  ns.patchNodes = function (M) {
    Object.keys(ns.TO_PEACE).forEach(function (id) {
      var n = M[id], t = ns.TO_PEACE[id];
      n.type = 'peace'; n.name = t.name; n.shortName = t.shortName; delete n.properties; delete n.trivia;
    });
    Object.keys(ns.MERGED).forEach(function (k) {
      var n = M[k], names = [], cap = 5;
      if (!n || !n.properties) return;
      ns.MERGED[k].forEach(function (g) {
        var m = ns.MERGED_PROPS[g];
        if (!m) return;
        names.push(m.name);
        // 名物（いちばん高いもの）と、手ごろなもの
        m.props.slice().sort(function (a, b) { return b.price - a.price; }).filter(function (_, i, a) { return i === 0 || i === a.length - 1; }).forEach(function (p) { (n.moreProps = n.moreProps || []).push(p); });
      });
      // 高いものから順に足して、全部で5件まで
      (n.moreProps || []).sort(function (a, b) { return b.price - a.price; }).forEach(function (p) { if (n.properties.length < cap) n.properties.push(p); });
      delete n.moreProps;
      n.properties.sort(function (a, b) { return a.price - b.price; });
      if (names.length) n.trivia += '（' + names.join('・') + 'もこの駅です）';
    });
  };

  // ==================== 3. 本土・アジア・世界（いわくの中は縮尺がちがう） ====================
  // 日本地図ではいつも沖縄が四角いわくの中。このゲームでは反対に、本土と世界がわくの中に入る
  ns.INSETS = [
    { id: 'hondo', region: '本土', title: '本土', x0: 17400, y0: 450, x1: 20950, y1: 4350, lon0: 128.4, lat0: 46.2, k: 238, c: 0.79 },
    { id: 'asia', region: 'アジア', title: 'アジア', x0: 1000, y0: 450, x1: 8080, y1: 9400, lon0: 96, lat0: 40.2, k: 215, c: 0.94 },
    { id: 'world', region: '世界', title: '世界のウチナーンチュ', x0: 24800, y0: 16900, x1: 33800, y1: 22950, lon0: -166, lat0: 49, k: 72, c: 0.95 }
  ];
  ns.insetXY = function (b, la, lo) { return [b.x0 + (lo - b.lon0) * b.c * b.k, b.y0 + (b.lat0 - la) * b.k]; };
  ns.ABROAD = {};   // 位置（地図の座標）
  function CITY(box, id, name, short, la, lo, trivia, props, mark) {
    var b = ns.INSETS.filter(function (q) { return q.id === box; })[0], q = ns.insetXY(b, la, lo);
    ns.ABROAD[id] = { x: Math.round(q[0]), y: Math.round(q[1]) };
    X.push({ id: id, name: name, shortName: short, type: 'station', region: b.region, busRoute: '国際線・国内線', edges: [], trivia: trivia, isAbroad: true, properties: props.split('/').map(function (s, i) {
      var a = s.split(',');
      return { id: id + '_' + (i + 1), name: a[0], category: a[1], price: +a[2], rate: +a[3], icon: a[4] };
    }) });
    if (mark) ns.MARKS2[id] = mark;
  }
  CITY('hondo', 'ab_fukuoka', '福岡（博多）', '福岡', 33.59, 130.40, '那覇から約860km。台北のほうが、福岡よりも那覇に近いんです。', '屋台のとんこつラーメン,food,3000,75,🍜/明太子の工場,food,9000,55,🌶️/博多の織物問屋,shop,18000,46,🧵/駅前の大型商業ビル,biz,60000,36,🏢');
  CITY('hondo', 'ab_kagoshima', '鹿児島', '鹿児島', 31.59, 130.56, '奄美の島々をへて、那覇まで船で約25時間。1609年、薩摩藩は琉球へ攻め入り、琉球王国を支配下に置きました。', '黒豚とんかつ,food,3000,76,🐖/さつまいも菓子,food,9000,55,🍠/桜島の温泉宿,hotel,24000,44,🌋/フェリー会社,biz,55000,37,⛴️');
  CITY('hondo', 'ab_nagoya', '名古屋', '名古屋', 34.86, 136.81, '那覇から約1,300km。', 'みそカツの店,food,3500,75,🍛/ういろう本舗,food,9000,55,🍡/陶磁器の会社,shop,24000,44,🏺/自動車の工場,biz,90000,35,🚗');
  CITY('hondo', 'ab_osaka', '大阪（大正区）', '大阪', 34.65, 135.47, '大正区には沖縄出身の人やその家族が多く住み、「リトル沖縄」と呼ばれています。', 'リトル沖縄のそば屋,food,3000,78,🍜/たこ焼きチェーン,food,9000,55,🐙/お笑い劇場,leisure,22000,45,🎤/天空の展望ビル,biz,80000,35,🏙️');
  CITY('hondo', 'ab_tokyo', '東京（羽田）', '東京', 35.60, 139.78, '那覇から約1,550km。那覇から見ると、東京より台北・上海・ソウルのほうが近い所にあります。', '沖縄のアンテナショップ,shop,5000,70,🌺/江戸前の寿司屋,food,15000,50,🍣/下町のホテル,hotel,40000,40,🏨/都心の高層ビル,biz,150000,33,🏙️');
  CITY('hondo', 'ab_sapporo', '札幌', '札幌', 43.06, 141.35, '那覇から約2,200km。サトウキビの島と、テンサイ（砂糖大根）の大地。どちらも日本の砂糖のふるさとです。', 'みそラーメン横丁,food,4000,76,🍜/テンサイの砂糖工場,biz,15000,52,🍬/雪まつりの宿,hotel,36000,43,⛄/牧場リゾート,leisure,70000,38,🐄');
  CITY('asia', 'ab_taipei', '台北（台湾）', '台北', 25.05, 121.52, '那覇から約630km。いちばん近い外国への空の便です。与那国島からなら、台湾まで約110kmしかありません。', '夜市の屋台,food,3000,80,🏮/小籠包の名店,food,10000,56,🥟/烏龍茶の茶園,food,20000,47,🍵/超高層タワー,biz,90000,36,🏙️');
  CITY('asia', 'ab_taichung', '台中（台湾）', '台中', 24.26, 120.62, '那覇からも、宮古の下地島からも直行便があります。タピオカミルクティーが生まれた街のひとつといわれます。', 'タピオカミルクティー,food,3000,82,🧋/パイナップルケーキ,food,9000,58,🍍/虹色の村,leisure,20000,48,🌈/自転車の工場,biz,65000,39,🚲');
  CITY('asia', 'ab_kaohsiung', '高雄・台南（台湾）', '高雄・台南', 22.58, 120.35, '2026年に、那覇からも石垣島からも高雄への便が増えました。石垣島のパイナップル作りは、戦前に台湾から来た人たちが広めたものです。', '六合の夜市,food,3000,82,🍢/サバヒー粥,food,8000,60,🍲/港の芸術村,leisure,21000,48,🎨/造船所,biz,70000,38,🚢');
  CITY('asia', 'ab_busan', '釜山（韓国）', '釜山', 35.18, 129.08, '那覇から直行便があり、2026年4月には宮古の下地島からの便も始まりました。', '海鮮の市場,food,3200,79,🦑/チーズホットク,food,9000,57,🥞/海辺の映画祭,leisure,26000,46,🎬/国際フェリー,biz,72000,38,⛴️');
  CITY('asia', 'ab_cheongju', '清州（韓国）', '清州', 36.72, 127.50, '韓国のまん中あたりの街。世界最古の金属活字の本「直指」が印刷されたところです。', 'ナツメ茶の店,food,3000,80,🍵/活字の工房,shop,11000,55,📖/湖の別荘,hotel,28000,45,🏡/電池の工場,biz,75000,38,🔋');
  CITY('asia', 'ab_manila', 'マニラ（フィリピン）', 'マニラ', 14.51, 121.02, '2027年3月、約20年ぶりの直行便が始まる予定です。戦前は、沖縄から多くの人がフィリピンのダバオなどへ移り住みました。', 'ハロハロの店,food,3000,84,🍧/マンゴー農園,food,10000,60,🥭/ジプニーの会社,biz,26000,50,🚌/湾の大ホテル,hotel,90000,40,🏨');
  CITY('asia', 'ab_fuzhou', '福州（中国・福建省）', '福州', 26.07, 119.30, '那覇市の友好都市で、福建省は沖縄県の友好都市です。琉球王国の使いや留学生は、この街の「琉球館」に泊まりました。', '魚のつみれスープ,food,3000,84,🍲/ジャスミン茶の店,shop,11000,60,🍵/古い町なみの宿,hotel,32000,50,🏨/漆器の工房,shop,64000,42,🏺');
  CITY('asia', 'ab_shanghai', '上海（中国）', '上海', 31.23, 121.47, '那覇から約820km。琉球王国は約500年のあいだ、中国の明や清と行き来していました。', '朝の点心屋,food,4000,76,🥟/シルクの店,shop,14000,52,🧵/川ぞいのホテル,hotel,45000,41,🏨/貿易センター,biz,120000,34,🏢');
  CITY('asia', 'ab_hongkong', '香港', '香港', 22.30, 114.17, '那覇から約1,440km。港の夜景で知られる貿易の街です。', '飲茶レストラン,food,4000,76,🥟/二階建てトラム,biz,15000,51,🚋/夜景クルーズ,leisure,42000,42,🚢/金融センター,biz,140000,34,🏦');
  CITY('asia', 'ab_seoul', 'ソウル（韓国）', 'ソウル', 37.55, 126.99, '那覇から約1,260km。15世紀、琉球の使いは朝鮮王朝もたびたび訪ねました。', 'キムチの店,food,3500,77,🥬/焼肉レストラン,food,12000,53,🥩/コスメの店,shop,28000,45,💄/音楽スタジオ,leisure,85000,37,🎧');
  CITY('asia', 'ab_bangkok', 'バンコク（タイ）', 'バンコク', 13.75, 100.50, '琉球王国の船は、シャム（いまのタイ）とも貿易をしました。泡盛はいまも多くがタイのお米から造られます。', '屋台のタイ料理,food,3000,82,🍛/泡盛用のお米問屋,food,13000,56,🌾/水上マーケット,shop,30000,47,🛶/川べりの大ホテル,hotel,75000,39,🏨');
  CITY('asia', 'ab_singapore', 'シンガポール', 'シンガポール', 1.35, 103.82, 'すぐ近くのマラッカまで、15〜16世紀の琉球の船は貿易に来ていました。大交易時代と呼ばれます。', 'チキンライスの店,food,4000,80,🍗/植物園カフェ,leisure,16000,54,🌿/香辛料の貿易会社,biz,38000,46,🌶️/海をながめる大ホテル,hotel,160000,36,🏨');
  CITY('world', 'ab_honolulu', 'ホノルル（ハワイ）', 'ホノルル', 21.31, -157.86, '那覇市の姉妹都市です。1900年、沖縄からの最初の海外移民26人がハワイに着きました。いまも多くの沖縄系の人が暮らしています。', 'オキナワン・フェスの屋台,food,5000,85,🍩/サーフショップ,shop,18000,58,🏄/パイナップル農園,food,40000,50,🍍/ビーチの大ホテル,hotel,160000,40,🏖️', '🌺');
  CITY('world', 'ab_sf', 'サンフランシスコ', 'サンフランシスコ', 37.62, -122.38, '2027年3月、沖縄とアメリカ本土を結ぶ、はじめての定期直行便が始まる予定です。カリフォルニアには沖縄県人会もあります。', 'クラムチャウダー,food,5000,80,🥣/ケーブルカー,leisure,18000,57,🚋/ワイン農園,food,55000,46,🍇/IT企業のビル,biz,170000,38,💻');
  CITY('world', 'ab_colonia', 'コロニア・オキナワ（ボリビア）', 'コロニア・オキナワ', -17.23, -62.90, '沖縄県と姉妹提携を結ぶ、サンタクルス州の町。1954年から、沖縄の人たちが森を切りひらいてつくりました。', '日本語とスペイン語の食堂,food,4000,88,🍲/大豆の農場,food,20000,60,🌱/小麦の製粉工場,biz,48000,50,🌾/大農場の組合,biz,110000,43,🚜');
  CITY('world', 'ab_saopaulo', 'サンビセンテ（ブラジル）', 'サンビセンテ', -23.96, -46.39, '那覇市の姉妹都市です。となりのサントス港に、1908年、最初の移民船「笠戸丸」が着きました。乗っていた781人のうち、325人が沖縄の人でした。', '市場の沖縄そば屋,food,4000,88,🍜/コーヒー農園,food,22000,59,☕/県人会の大ホール,leisure,45000,50,🥁/サッカー場,sports,130000,42,⚽');

  // ==================== 4. 船と飛行機（途中のマスを、きょりに合わせて増やす） ====================
  ns.FIXED.sea_nirai = [25.62, 129.62];
  // 海の分かれ道（緯度, 経度）。船の道も、とちゅうまでは同じ道を通る
  ns.SEA_JUNCTION = {
    sea_j_kerama: [26.262, 127.425, 'ケラマ沖'], sea_j_unten: [26.880, 127.960, '伊是名沖'],
    sea_j_sekisei: [24.290, 124.045, '石西礁湖のまん中'], sea_j_iriomote: [24.270, 123.945, '西表島の沖'], sea_j_north: [24.455, 123.935, '鳩間島の沖'], sea_j_tokara: [28.52, 129.38, '奄美の北の沖']
  };
  // [どこから, どこへ, とちゅうの海マス数, 海上のバス停 {番号: 位置 0〜1}]
  ns.SEA = [
    ['tomari', 'sea_j_kerama', 3, { sea_tomari_tokashiki_1: 0.3 }], ['sea_j_kerama', 'tokashiki', 0], ['sea_j_kerama', 'zamami', 1, { sea_tomari_aka_2: 0.5 }], ['zamami', 'aka', 1], ['sea_j_kerama', 'tonaki', 2], ['tonaki', 'kume_port', 3], ['tonaki', 'aguni', 2],
    ['tomari', 'mdaito', 17, { sea_tomari_mdaito_4: 0.5 }], ['mdaito', 'kdaito', 1], ['azama', 'kudaka', 1], ['heshikiya', 'tsuken', 1], ['motobu_port', 'ie_port', 1], ['motobu_port', 'minna', 1],
    ['unten', 'sea_j_unten', 1], ['sea_j_unten', 'izena_port', 0], ['sea_j_unten', 'iheya_port', 1], ['kume_eef', 'hatenohama', 1], ['shimajiri', 'ogami', 1], ['hirara', 'tarama', 5, { sea_hirara_tarama_1: 0.4 }],
    ['ishigaki_port', 'taketomi', 1], ['ishigaki_port', 'sea_j_sekisei', 1, { sea_ishigaki_port_kohama_1: 0.5 }], ['sea_j_sekisei', 'kohama', 0], ['sea_j_sekisei', 'kuroshima', 1], ['kuroshima', 'aragusuku', 1], ['sea_j_sekisei', 'sea_j_iriomote', 1], ['sea_j_iriomote', 'ohara', 0], ['sea_j_iriomote', 'hateruma', 2],
    ['sea_j_sekisei', 'sea_j_north', 1], ['sea_j_north', 'uehara', 0], ['sea_j_north', 'hatoma', 0], ['sea_j_north', 'kubura', 6], ['shirahama', 'funauki', 1],
    ['ikema', 'sea_yabiji', 0], ['hikawa', 'sea_iseki', 0], ['kabira', 'sea_manta', 0], ['kudaka', 'sea_nirai', 5], ['sea_nirai', 'kdaito', 5],
    // 鹿児島航路（那覇〜本部〜与論〜沖永良部〜徳之島〜名瀬〜鹿児島）
    ['tomari', 'motobu_port', 11], ['motobu_port', 'am_yoron', 4], ['am_yoron', 'am_wadomari', 2], ['am_wadomari', 'am_kametsu', 3], ['am_kametsu', 'am_naze', 5], ['am_naze', 'sea_j_tokara', 1], ['sea_j_tokara', 'ab_kagoshima', 9], ['am_naze', 'am_kikai', 3], ['am_koniya', 'am_kakeroma', 0]
  ];
  var AT = {};
  ns.SEA.forEach(function (l) { Object.keys(l[3] || {}).forEach(function (id) { AT[id] = l[3][id]; }); });
  X = ns.EXTRA_NODES = X.filter(function (n) { return !/^sea_.*_\d+$/.test(n.id) || AT[n.id]; });
  // 航路のマスの名前を、a の側から順に返す
  ns.seaIds = function (l) {
    var out = [];
    for (var i = 1; i <= l[2]; i++) out.push('sea_r_' + l[0] + '_' + l[1] + '_' + i);
    Object.keys(l[3] || {}).forEach(function (id) { out[Math.min(l[2] - 1, Math.floor(l[3][id] * l[2]))] = id; });
    return out;
  };
  // 空の道：幹線を1本にまとめ、分かれ道（jc_…）から、それぞれの空港へ分かれる
  // 分かれ道の位置。zone は、わくの中にあるもの
  ns.JUNCTION = {
    jc_miyako: { x: 11700, y: 17750, name: '宮古への分かれ道' }, jc_yaeyama: { x: 7300, y: 19350, name: '八重山への分かれ道' }, jc_daito: { x: 35400, y: 12950, name: '大東への分かれ道' },
    jc_pacific: { x: 26600, y: 13500, name: '太平洋への分かれ道' }, jc_hondo: { x: 20300, y: 5000, name: '本土への分かれ道' }, jc_shikoku: { x: 18750, y: 3650, zone: '本土', name: '四国沖の分かれ道' },
    jc_asia: { x: 9500, y: 6700, name: 'アジアへの分かれ道' }, jc_taiwan: { x: 6900, y: 4150, zone: 'アジア', name: '台湾沖の分かれ道' }, jc_shanghai: { x: 7050, y: 2250, zone: 'アジア', name: '東シナ海の分かれ道' }
  };
  // [どこから, どこへ, 途中のマス数, 行き先の地域（台風で止まるかどうか）, 曲げる点（本島の上を横切らないよう回りこむ）]
  // 国際線は、2026年12月に飛んでいる便と、2027年春に始まる予定の便（マニラ・サンフランシスコ）。友好都市への便は架空のものもある
  ns.AIR = [
    ['naha_airport', 'jc_miyako', 8, '那覇'], ['jc_miyako', 'miyako_airport', 1, '宮古'], ['jc_miyako', 'shimoji', 1, '宮古'], ['jc_miyako', 'jc_yaeyama', 3, '空'], ['jc_yaeyama', 'ishigaki_airport', 1, '八重山'], ['jc_yaeyama', 'yonaguni_airport', 4, '八重山'], ['miyako_airport', 'tarama_airport', 3, '宮古'],
    ['naha_airport', 'kume_airport', 3, '慶良間・久米'],
    ['naha_airport', 'jc_pacific', 3, '那覇', [20850, 14450]], ['jc_pacific', 'jc_daito', 6, '空'], ['jc_daito', 'mdaito_airport', 1, '大東'], ['jc_daito', 'kdaito_airport', 1, '大東'], ['mdaito_airport', 'kdaito_airport', 1, '大東'],
    ['naha_airport', 'jc_hondo', 6, '那覇'], ['jc_hondo', 'am_airport', 5, '奄美', [23500, -900]], ['jc_hondo', 'ab_kagoshima', 1, '本土'], ['jc_hondo', 'ab_fukuoka', 2, '本土'], ['jc_hondo', 'jc_shikoku', 2, '本土'], ['jc_shikoku', 'ab_osaka', 1, '本土'], ['jc_shikoku', 'ab_nagoya', 1, '本土'], ['jc_shikoku', 'ab_tokyo', 2, '本土'], ['ab_tokyo', 'ab_sapporo', 4, '本土'],
    ['naha_airport', 'jc_asia', 6, '那覇'], ['jc_miyako', 'jc_asia', 5, '宮古'], ['jc_yaeyama', 'ab_kaohsiung', 7, '八重山'], ['jc_asia', 'jc_taiwan', 2, 'アジア'], ['jc_taiwan', 'ab_taipei', 0, 'アジア'], ['jc_taiwan', 'ab_taichung', 0, 'アジア'], ['jc_taiwan', 'ab_kaohsiung', 0, 'アジア'], ['ab_taipei', 'ab_fuzhou', 0, 'アジア'], ['jc_taiwan', 'ab_hongkong', 2, 'アジア', [5600, 5000]], ['ab_hongkong', 'ab_bangkok', 5, 'アジア'], ['ab_bangkok', 'ab_singapore', 4, 'アジア'], ['jc_asia', 'ab_manila', 3, 'アジア'],
    ['jc_asia', 'jc_shanghai', 3, 'アジア'], ['jc_shanghai', 'ab_shanghai', 0, 'アジア'], ['jc_shanghai', 'ab_busan', 1, 'アジア'], ['jc_shanghai', 'ab_seoul', 1, 'アジア'], ['ab_seoul', 'ab_cheongju', 0, 'アジア'],
    ['jc_pacific', 'ab_sf', 14, '世界'], ['jc_pacific', 'ab_honolulu', 13, '世界'], ['ab_honolulu', 'ab_sf', 8, '世界'], ['ab_sf', 'ab_colonia', 11, '世界'], ['ab_colonia', 'ab_saopaulo', 1, '世界']
  ];
  // 島の記憶のスタンプで開く、友好都市・姉妹都市（必要なスタンプの数）。提携は那覇市市勢要覧と自治体国際化協会の一覧で確認
  ns.FRIEND = { ab_fuzhou: 3, ab_honolulu: 6, ab_colonia: 10, ab_saopaulo: 10 };
  // 本土・アジア・世界の駅は、よその空港から行く駅なので、とちゅうの空マスも別あつかい（台風で止まらない）

  // ==================== 5. 地域（この中の駅を買い占めると、もうけが増える） ====================
  ns.AREAS = [
    ['那覇の港と空', 'naha_airport akamine naha_bt naminoue tomari'], ['国際通り・首里', 'makishi omoromachi shuri shikina'],
    ['糸満・豊崎', 'toyosaki itoman_bt kyan karate'], ['玉泉洞・奥武島', 'okinawa_world gushichan ojima tamagusuku'], ['神の島と聖地', 'sefa_utaki chinen kakinohana azama kudaka'], ['与那原・西原', 'yonabaru haebaru nishihara'],
    ['浦添・宜野湾', 'urasoe parco_city tedako ginowan futenma'], ['北谷・嘉手納', 'chatan araha yara'], ['読谷', 'yomitan_bt zakimi zanpa murasaki'], ['コザ', 'koza kodomo rycom nakagusuku'],
    ['勝連半島', 'gushikawa katsuren yakena_bt heshikiya tsuken'], ['海中道路の島々', 'ayahashi henza hamahiga ikei_island kafu_banta'],
    ['恩納リゾート', 'ryukyumura maeda onna_eki moonbeach manza_beach seragaki'], ['石川・金武', 'ishikawa bios kin ginoza matsuda'], ['名護', 'nago_bt kyoda_ic busena nagojo neopark nago_pine'], ['本部', 'motobu_port sesoko churaumi bise_fukugi'], ['今帰仁・古宇利', 'nakijin junglia unten kouri_island'], ['大浦湾・東村', 'kanucha oura kayo higashi_village'],
    ['大宜味・辺土名', 'ogimi kijoka hetona_bt hiji'], ['国頭の森', 'hedo_misaki daiseki oku adan kuina_mori'],
    ['伊江島・水納島', 'ie_port ie_tacchu minna'], ['伊平屋・伊是名', 'iheya_port nento izena_port izena_mura'],
    ['慶良間諸島', 'tokashiki aharen zamami zama_ama aka'], ['渡名喜・粟国', 'tonaki aguni agu_mahana'], ['久米島', 'kume_airport kume_port kume_eef kume_gushikawa kume_banta'],
    ['南大東島', 'mdaito_airport mdaito mda_rum mda_ooike'], ['北大東島', 'kdaito_airport kdaito kda_higashi'],
    ['平良・池間島', 'miyako_airport hirara miya_sunayama ikema ogami'], ['宮古の南海岸', 'ueno maehama kurima hennazaki miya_aragusuku'], ['伊良部・多良間', 'irabu shimoji tarama'],
    ['石垣の街', 'ishigaki_airport ishigaki_port euglena isg_yaima'], ['石垣の北', 'kabira tamatori hirakubo'], ['竹富・小浜・黒島', 'taketomi take_kondoi kohama koh_haimuru kuroshima'], ['西表島', 'ohara iri_mihara yubu uehara urauchi funauki hatoma'], ['波照間・与那国', 'hateruma hater_nishi yonaguni_airport kubura yon_sonai yon_tategami'],
    ['本島の海', 'sea_tomari_tokashiki_1 sea_tomari_aka_2 sea_tomari_mdaito_4 sea_nirai'], ['先島の海', 'sea_hirara_tarama_1 sea_ishigaki_port_kohama_1 sea_yabiji sea_iseki sea_manta'],
    ['与論・沖永良部', 'am_yoron am_yuri am_wadomari am_shoryu'], ['徳之島・喜界島', 'am_kametsu am_inutabu am_kikai'], ['奄美大島', 'am_naze am_airport am_tsumugi am_mangrove am_koniya am_kakeroma'],
    ['西日本', 'ab_kagoshima ab_fukuoka ab_osaka'], ['中部・東日本', 'ab_nagoya ab_tokyo ab_sapporo'], ['台湾・福州', 'ab_taipei ab_taichung ab_kaohsiung ab_fuzhou'], ['韓国', 'ab_seoul ab_busan ab_cheongju'], ['上海・香港', 'ab_shanghai ab_hongkong'], ['東南アジア', 'ab_bangkok ab_singapore ab_manila'], ['世界のウチナーンチュ', 'ab_honolulu ab_sf ab_colonia ab_saopaulo']
  ].map(function (a, i) { return { id: i, name: a[0], stations: a[1].split(' ') }; });
  ns.AREA_OF = {};
  ns.AREAS.forEach(function (a) { a.stations.forEach(function (id) { ns.AREA_OF[id] = a; }); });
})(window.OkinawaBusTetsu);
