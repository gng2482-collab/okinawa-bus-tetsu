// 沖縄バス鉄 - マップ・主要バス停・物件・カード・キャラクターデータ
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  // 地図の大きさ・座標は mapGeo.js（実際の地形から自動生成）
  ns.WORLD_WIDTH = ns.MAPGEO.W;
  ns.WORLD_HEIGHT = ns.MAPGEO.H;

  // 4人の社長キャラクター定義（沖縄のバス4社カラーにオマージュ）
  ns.CHARACTERS = [
    {
      id: 0,
      defaultName: 'シーサー社長',
      company: '琉球レッドバス',
      color: '#e53935',
      lightColor: '#ffebee',
      darkColor: '#b71c1c',
      busStripe: '#ffd54f',
      avatar: 'assets/char_shisa.jpg',
      emoji: '🦁',
      personality: 'balanced'
    },
    {
      id: 1,
      defaultName: 'クイナ社長',
      company: 'おきなわブルーバス',
      color: '#1e88e5',
      lightColor: '#e3f2fd',
      darkColor: '#0d47a1',
      busStripe: '#ffffff',
      avatar: 'assets/char_kuina.jpg',
      emoji: '🐦',
      personality: 'aggressive'
    },
    {
      id: 2,
      defaultName: 'ジンベエ社長',
      company: 'ちゅらイエローバス',
      color: '#f9a825',
      lightColor: '#fffde7',
      darkColor: '#e65100',
      busStripe: '#0288d1',
      avatar: 'assets/char_jinbei.jpg',
      emoji: '🦈',
      personality: 'investor'
    },
    {
      id: 3,
      defaultName: 'ウミガメ社長',
      company: 'やんばるグリーンバス',
      color: '#2e7d32',
      lightColor: '#e8f5e9',
      darkColor: '#1b5e20',
      busStripe: '#a5d6a7',
      avatar: 'assets/char_umigame.jpg',
      emoji: '🐢',
      personality: 'careful'
    }
  ];

  // 本島の基本マス（離島や追加分は worldData.js。座標とつながりは下で上書きする）
  // 単位: 物件価格(price)は万円、収益率(rate)は%
  ns.NODES = [
    // ==================== 那覇エリア ====================
    {
      id: 'naha_bt',
      name: '那覇バスターミナル',
      shortName: '那覇BT',
      type: 'station',
      x: 345, y: 1580,
      region: '那覇',
      busRoute: '全路線の中枢（旭橋駅直結）',
      trivia: '沖縄本島の路線バス網の中心！ほぼすべての主要路線がここから出発します。',
      edges: ['naha_airport', 'kencho_kitaguchi', 'm_naha_south', 'p_naha_yonabaru'],
      properties: [
        { id: 'naha_bt_1', name: '老舗沖縄そば屋', category: 'food', price: 1000, rate: 80, icon: '🍜' },
        { id: 'naha_bt_2', name: 'ちゅら土産デパート', category: 'shop', price: 3000, rate: 50, icon: '🛍️' },
        { id: 'naha_bt_3', name: '旭橋シティホテル', category: 'hotel', price: 8000, rate: 30, icon: '🏨' },
        { id: 'naha_bt_4', name: '那覇オーバ商業ビル', category: 'biz', price: 20000, rate: 25, icon: '🏢' },
        { id: 'naha_bt_5', name: 'おきなわバス丸本社ビル', category: 'biz', price: 50000, rate: 20, icon: '🚌' }
      ]
    },
    {
      id: 'naha_airport',
      name: '那覇空港',
      shortName: '那覇空港',
      type: 'station',
      x: 230, y: 1575,
      region: '那覇',
      busRoute: '111/117/120番・空港シャトル',
      trivia: '沖縄の空の玄関口！ここから高速バスやリムジンバスで本島各地へ直行できます。',
      edges: ['naha_bt', 'c_toyosaki_road'],
      properties: [
        { id: 'airport_1', name: 'ポーたまん専門店', category: 'food', price: 1500, rate: 70, icon: '🍙' },
        { id: 'airport_2', name: 'ブルーシーサー空港店', category: 'food', price: 3000, rate: 55, icon: '🍦' },
        { id: 'airport_3', name: 'めんそーれ免税店', category: 'shop', price: 12000, rate: 30, icon: '💎' },
        { id: 'airport_4', name: 'リゾートレンタカー本社', category: 'biz', price: 25000, rate: 25, icon: '🚗' },
        { id: 'airport_5', name: '那覇空港ターミナル', category: 'biz', price: 80000, rate: 18, icon: '✈️' }
      ]
    },
    {
      id: 'makishi',
      name: '牧志（国際通り）',
      shortName: '国際通り',
      type: 'station',
      x: 440, y: 1525,
      region: '那覇',
      busRoute: 'トランジットモール・市内主要線',
      trivia: '「奇跡の1マイル」と呼ばれる国際通り！お土産屋やステーキ店がずらりと並びます。',
      edges: ['kencho_kitaguchi', 'omoromachi', 'shuri'],
      properties: [
        { id: 'makishi_1', name: 'サーターアンダギー屋', category: 'food', price: 1000, rate: 80, icon: '🍩' },
        { id: 'makishi_2', name: 'ちんすこう本舗', category: 'shop', price: 2500, rate: 55, icon: '🍪' },
        { id: 'makishi_3', name: '三線・民謡ライブ酒場', category: 'food', price: 4500, rate: 45, icon: '🎶' },
        { id: 'makishi_4', name: '第一牧志公設市場', category: 'shop', price: 15000, rate: 30, icon: '🐟' },
        { id: 'makishi_5', name: '沖縄老舗ステーキハウス', category: 'food', price: 22000, rate: 28, icon: '🥩' }
      ]
    },
    {
      id: 'omoromachi',
      name: 'おもろまち駅前',
      shortName: 'おもろまち',
      type: 'station',
      x: 455, y: 1455,
      region: '那覇',
      busRoute: '228番読谷線・新都心循環バス',
      trivia: '那覇新都心の中心！美術館や大型免税店があり、中部方面へのバスも豊富です。',
      edges: ['makishi', 'shuri', 'p_naha_58', 'c_shintoshin'],
      properties: [
        { id: 'omoro_1', name: '新都心タピオカ黒糖店', category: 'food', price: 1500, rate: 65, icon: '🧋' },
        { id: 'omoro_2', name: '県立博物館ミュージアム店', category: 'shop', price: 5000, rate: 40, icon: '🏛️' },
        { id: 'omoro_3', name: 'Tギャラリヤ沖縄', category: 'shop', price: 30000, rate: 24, icon: '👜' },
        { id: 'omoro_4', name: 'おもろまちシネマ複合施設', category: 'biz', price: 20000, rate: 25, icon: '🎬' }
      ]
    },
    {
      id: 'shuri',
      name: '首里城公園入口',
      shortName: '首里城',
      type: 'station',
      x: 545, y: 1475,
      region: '那覇',
      busRoute: '1/14/17番 首里城下町線',
      trivia: '琉球王国の歴史を伝える首里城！復興が進み、歴史情緒あふれる石畳が魅力です。',
      edges: ['makishi', 'omoromachi', 'p_shuri_yonabaru', 'm_shuri_futenma'],
      properties: [
        { id: 'shuri_1', name: 'ぶくぶく茶屋', category: 'food', price: 1200, rate: 75, icon: '🍵' },
        { id: 'shuri_2', name: '首里琉球紅型工房', category: 'shop', price: 4500, rate: 45, icon: '🧵' },
        { id: 'shuri_3', name: '瑞仙・首里泡盛蔵元', category: 'food', price: 9000, rate: 35, icon: '🍶' },
        { id: 'shuri_4', name: '首里城下町高級旅館', category: 'hotel', price: 24000, rate: 25, icon: '🏨' }
      ]
    },

    // ==================== 南部ループ ====================
    {
      id: 'c_toyosaki_road',
      name: '瀬長島ウミカジ',
      shortName: 'カード駅',
      type: 'card',
      x: 245, y: 1630,
      region: '南部',
      busRoute: 'TK02 ウミカジライナー',
      edges: ['naha_airport', 'toyosaki']
    },
    {
      id: 'm_naha_south',
      name: '小禄バイパス',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 325, y: 1640,
      region: '南部',
      busRoute: '89番 糸満線',
      edges: ['naha_bt', 'toyosaki', 'itoman_bt']
    },
    {
      id: 'toyosaki',
      name: '豊崎美らSUNビーチ',
      shortName: '豊崎ビーチ',
      type: 'station',
      x: 280, y: 1690,
      region: '南部',
      busRoute: '55/56/98番 豊崎線',
      trivia: '那覇空港からすぐの人工ビーチ＆アウトレットモール・水族館が集まる人気エリア！',
      edges: ['c_toyosaki_road', 'm_naha_south', 'itoman_bt'],
      properties: [
        { id: 'toyo_1', name: 'マンゴーかき氷スタンド', category: 'food', price: 1200, rate: 80, icon: '🍧' },
        { id: 'toyo_2', name: 'DNNかりゆし水族館', category: 'leisure', price: 16000, rate: 28, icon: '🐠' },
        { id: 'toyo_3', name: 'あしびにゃーアウトレット', category: 'shop', price: 22000, rate: 25, icon: '🛒' }
      ]
    },
    {
      id: 'itoman_bt',
      name: '糸満バスターミナル',
      shortName: '糸満BT',
      type: 'station',
      x: 335, y: 1745,
      region: '南部',
      busRoute: '89番 糸満線・82番 玉泉洞糸満線',
      trivia: '海人（うみんちゅ）の町・糸満の拠点！新鮮な魚市場や琉球ガラス島が有名です。',
      edges: ['m_naha_south', 'toyosaki', 'shop_itoman', 'p_itoman_himeyuri'],
      properties: [
        { id: 'itoman_1', name: '海人かまぼこ工場', category: 'food', price: 1500, rate: 70, icon: '🍥' },
        { id: 'itoman_2', name: '糸満お魚センター', category: 'food', price: 5000, rate: 45, icon: '🦐' },
        { id: 'itoman_3', name: '琉球ガラス島工房', category: 'shop', price: 9000, rate: 35, icon: '🥃' },
        { id: 'itoman_4', name: '名城ビーチリゾートホテル', category: 'hotel', price: 26000, rate: 25, icon: '🏖️' }
      ]
    },
    {
      id: 'shop_itoman',
      name: '道の駅いとまん売店',
      shortName: 'カード売場',
      type: 'shop',
      x: 410, y: 1710,
      region: '南部',
      busRoute: '南部観光バス連絡所',
      edges: ['itoman_bt', 'okinawa_world']
    },
    {
      id: 'p_itoman_himeyuri',
      name: '喜屋武岬通り',
      shortName: 'プラス駅',
      type: 'plus',
      x: 390, y: 1785,
      region: '南部',
      busRoute: '82番 玉泉洞糸満線',
      edges: ['itoman_bt', 'himeyuri']
    },
    {
      id: 'himeyuri',
      name: 'ひめゆりの塔前',
      shortName: 'ひめゆりの塔',
      type: 'station',
      x: 475, y: 1785,
      region: '南部',
      busRoute: '82番・南部戦跡ルート',
      trivia: '平和の尊さを今に伝える歴史あるスポット。周辺には黒糖やパインの農園も広がります。',
      edges: ['p_itoman_himeyuri', 'c_heiwa'],
      properties: [
        { id: 'hime_1', name: '黒糖さとうきび茶屋', category: 'food', price: 1000, rate: 80, icon: '🟫' },
        { id: 'hime_2', name: '南部フルーツ直売所', category: 'food', price: 3500, rate: 50, icon: '🍍' },
        { id: 'hime_3', name: '平和祈念公園レストラン', category: 'food', price: 7000, rate: 38, icon: '🕊️' }
      ]
    },
    {
      id: 'c_heiwa',
      name: '平和祈念堂入口',
      shortName: 'カード駅',
      type: 'card',
      x: 560, y: 1755,
      region: '南部',
      busRoute: '82番 玉泉洞糸満線',
      edges: ['himeyuri', 'okinawa_world']
    },
    {
      id: 'okinawa_world',
      name: 'おきなわワイド前',
      shortName: '玉泉洞',
      type: 'station',
      x: 615, y: 1690,
      region: '南部',
      busRoute: '54/83番 玉泉洞線',
      trivia: '国内最大級の鍾乳洞「玉泉洞」や迫力のスーパーエイサーが楽しめる南部の定番！',
      edges: ['c_heiwa', 'shop_itoman', 'p_nanjo_m'],
      properties: [
        { id: 'gyoku_1', name: 'ガンガラー洞窟カフェ', category: 'food', price: 2000, rate: 60, icon: '☕' },
        { id: 'gyoku_2', name: 'ハブ酒醸造所', category: 'food', price: 5000, rate: 45, icon: '🐍' },
        { id: 'gyoku_3', name: '玉泉洞テーマパーク', category: 'leisure', price: 18000, rate: 28, icon: '💎' }
      ]
    },
    {
      id: 'p_nanjo_m',
      name: '新原ビーチ前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 685, y: 1645,
      region: '南部',
      busRoute: 'Nバス（南城市コミュニティバス）',
      edges: ['okinawa_world', 'sefa_utaki']
    },
    {
      id: 'sefa_utaki',
      name: '斎場御嶽入口',
      shortName: '斎場御嶽',
      type: 'station',
      x: 740, y: 1590,
      region: '南部',
      busRoute: '38番 志喜屋線・Nバス',
      trivia: '世界遺産・琉球王国最高の聖地！すぐそばの知念岬からは神の島・久高島を望みます。',
      edges: ['p_nanjo_m', 'm_nanjo_yona'],
      properties: [
        { id: 'sefa_1', name: '海ぶどう・もずく養殖場', category: 'food', price: 2000, rate: 65, icon: '🌿' },
        { id: 'sefa_2', name: '知念岬オーシャンカフェ', category: 'food', price: 4500, rate: 45, icon: '🌊' },
        { id: 'sefa_3', name: '久高島フェリー会社', category: 'biz', price: 12000, rate: 32, icon: '⛴️' }
      ]
    },
    {
      id: 'm_nanjo_yona',
      name: '南城市役所前',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 680, y: 1555,
      region: '南部',
      busRoute: '38番・Nバスハブ',
      edges: ['sefa_utaki', 'yonabaru']
    },
    {
      id: 'yonabaru',
      name: '与那原',
      shortName: '与那原',
      type: 'station',
      x: 615, y: 1530,
      region: '南部',
      busRoute: '30/38/191番 東海岸入口',
      trivia: '戦前は軽便鉄道の駅もあった交通の要衝！大綱曳きで有名な活気ある町です。',
      edges: ['m_nanjo_yona', 'p_naha_yonabaru', 'p_shuri_yonabaru', 'c_nishihara'],
      properties: [
        { id: 'yona_1', name: '与那原そば名店', category: 'food', price: 1200, rate: 75, icon: '🍜' },
        { id: 'yona_2', name: '東浜マリンパーク', category: 'leisure', price: 6000, rate: 40, icon: '⛵' },
        { id: 'yona_3', name: '大綱曳き資料館・物産店', category: 'shop', price: 9000, rate: 35, icon: '🪢' }
      ]
    },
    {
      id: 'p_naha_yonabaru',
      name: '一日橋',
      shortName: 'プラス駅',
      type: 'plus',
      x: 495, y: 1580,
      region: '那覇',
      busRoute: '30/38番 与那原線',
      edges: ['naha_bt', 'yonabaru']
    },
    {
      id: 'p_shuri_yonabaru',
      name: '南風原バイパス',
      shortName: 'プラス駅',
      type: 'plus',
      x: 590, y: 1495,
      region: '那覇',
      busRoute: '191番 城間線',
      edges: ['shuri', 'yonabaru']
    },

    // ==================== 中部・西海岸（国道58号ルート） ====================
    {
      id: 'p_naha_58',
      name: '安謝（国道58号）',
      shortName: 'プラス駅',
      type: 'plus',
      x: 400, y: 1455,
      region: '那覇',
      busRoute: '20/28/120番 国道58号線',
      edges: ['kencho_kitaguchi', 'omoromachi', 'urasoe']
    },
    {
      id: 'urasoe',
      name: '浦添（屋富祖）',
      shortName: '浦添',
      type: 'station',
      x: 420, y: 1385,
      region: '中部',
      busRoute: '20/28/120番・パルゴシティ連絡',
      trivia: 'ブルーシーサー本店やサンビーパルゴシティ、港川外人住宅街などおしゃれスポット満載！',
      edges: ['p_naha_58', 'm_58_makiminato', 'c_shintoshin'],
      properties: [
        { id: 'ura_1', name: '港川おしゃれタルト店', category: 'food', price: 1500, rate: 70, icon: '🥧' },
        { id: 'ura_2', name: 'ブルーシーサー牧港本店', category: 'food', price: 6000, rate: 45, icon: '🍨' },
        { id: 'ura_3', name: '浦添パルゴシティ', category: 'shop', price: 28000, rate: 25, icon: '🏬' }
      ]
    },
    {
      id: 'm_58_makiminato',
      name: '牧港（58号渋滞）',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 435, y: 1335,
      region: '中部',
      busRoute: '20/28/120番 国道58号線',
      edges: ['urasoe', 'ginowan']
    },
    {
      id: 'ginowan',
      name: '宜野湾（大山）',
      shortName: '宜野湾',
      type: 'station',
      x: 450, y: 1280,
      region: '中部',
      busRoute: '20/28/120番・コンベンション線',
      trivia: 'トロピカルビーチやプロ野球キャンプ地・宜野湾球場がある海辺の街！',
      edges: ['m_58_makiminato', 'p_58_chatan', 'futenma'],
      properties: [
        { id: 'gino_1', name: '大山ターンム（田芋）菓子店', category: 'food', price: 1500, rate: 70, icon: '🍠' },
        { id: 'gino_2', name: '宜野湾コンベンション館', category: 'biz', price: 12000, rate: 30, icon: '🏟️' },
        { id: 'gino_3', name: '宜野湾海浜野球場', category: 'sports', price: 16000, rate: 28, icon: '⚾' },
        { id: 'gino_4', name: 'ラグニャビーチホテル', category: 'hotel', price: 22000, rate: 25, icon: '🏨' }
      ]
    },
    {
      id: 'p_58_chatan',
      name: '北谷ハンビー前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 455, y: 1230,
      region: '中部',
      busRoute: '20/28/120番',
      edges: ['ginowan', 'chatan']
    },
    {
      id: 'chatan',
      name: '美浜アメリカンビレッジ',
      shortName: '北谷・美浜',
      type: 'station',
      x: 465, y: 1175,
      region: '中部',
      busRoute: '20/28/43/120番 桑江・軍病院前',
      trivia: '異国情緒あふれるカラフルな街並みとサンセットビーチが大人気のリゾートタウン！',
      edges: ['p_58_chatan', 'c_kadena', 'p_chatan_koza'],
      properties: [
        { id: 'cha_1', name: 'サンセットタコライス店', category: 'food', price: 1500, rate: 75, icon: '🌮' },
        { id: 'cha_2', name: 'デボアイランド雑貨店', category: 'shop', price: 4500, rate: 48, icon: '🎡' },
        { id: 'cha_3', name: '北谷ドラゴーンズ球場', category: 'sports', price: 14000, rate: 30, icon: '⚾' },
        { id: 'cha_4', name: 'ヒルドン北谷リゾート', category: 'hotel', price: 32000, rate: 24, icon: '🌅' }
      ]
    },
    {
      id: 'c_kadena',
      name: '嘉手納ロータリー',
      shortName: 'カード駅',
      type: 'card',
      x: 465, y: 1120,
      region: '中部',
      busRoute: '20/28/29/120番',
      edges: ['chatan', 'yomitan_bt', 'm_kadena_koza']
    },
    {
      id: 'yomitan_bt',
      name: '読谷バスターミナル',
      shortName: '読谷BT',
      type: 'station',
      x: 435, y: 1060,
      region: '中部',
      busRoute: '28/29/228番 読谷線',
      trivia: '紅いもタルト発祥の地・読谷村！やちむんの里や残波岬など沖縄の魅力が凝縮！',
      edges: ['c_kadena', 'p_yomitan_onna'],
      properties: [
        { id: 'yomi_1', name: '元祖紅いもタルト工場', category: 'food', price: 3000, rate: 55, icon: '🍠' },
        { id: 'yomi_2', name: 'やちむんの里窯元', category: 'shop', price: 6500, rate: 42, icon: '🏺' },
        { id: 'yomi_3', name: '残羽泡盛酒造所', category: 'food', price: 11000, rate: 35, icon: '🍶' },
        { id: 'yomi_4', name: '残波岬ロイヤルリゾート', category: 'hotel', price: 26000, rate: 25, icon: '🌊' }
      ]
    },

    // ==================== 中部・中央（国道330号 & ライカム & コザ） ====================
    {
      id: 'c_shintoshin',
      name: '浦添てだこ通り',
      shortName: 'カード駅',
      type: 'card',
      x: 495, y: 1390,
      region: '中部',
      busRoute: '21/90番 国道330号線',
      edges: ['omoromachi', 'urasoe', 'futenma']
    },
    {
      id: 'm_shuri_futenma',
      name: '西原入口坂道',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 560, y: 1410,
      region: '中部',
      busRoute: '25/97番',
      edges: ['shuri', 'futenma', 'nishihara']
    },
    {
      id: 'futenma',
      name: '普天間',
      shortName: '普天間',
      type: 'station',
      x: 545, y: 1325,
      region: '中部',
      busRoute: '21/23/27/90番 幹線合流点',
      trivia: '国道330号の重要結節点！普天満宮の鍾乳洞や老舗ぜんざい屋さんが有名です。',
      edges: ['c_shintoshin', 'm_shuri_futenma', 'ginowan', 'rycom'],
      properties: [
        { id: 'fute_1', name: '黒糖ぜんざいパーラー', category: 'food', price: 1000, rate: 80, icon: '🍧' },
        { id: 'fute_2', name: '普天間ヴィンテージ雑貨店', category: 'shop', price: 4000, rate: 45, icon: '🎸' },
        { id: 'fute_3', name: '普天満宮門前茶屋', category: 'food', price: 7500, rate: 38, icon: '🍵' }
      ]
    },
    {
      id: 'rycom',
      name: 'イヨンモール沖縄ライカム',
      shortName: 'ライカム',
      type: 'station',
      x: 615, y: 1265,
      region: '中部',
      busRoute: '21/23/27/92/152番 ライカム発着',
      trivia: '沖縄最大級のリゾートモール！巨大水槽やたくさんのバス路線が集まる中部観光拠点。',
      edges: ['futenma', 'shop_rycom', 'koza', 'nakagusuku'],
      properties: [
        { id: 'ryc_1', name: 'ライカムフードコート', category: 'food', price: 2500, rate: 55, icon: '🍔' },
        { id: 'ryc_2', name: '熱帯魚巨大水槽カフェ', category: 'leisure', price: 7000, rate: 40, icon: '🐠' },
        { id: 'ryc_3', name: 'イヨンモール沖縄ライカム', category: 'shop', price: 45000, rate: 22, icon: '🏬' }
      ]
    },
    {
      id: 'shop_rycom',
      name: 'ライカムカード売店',
      shortName: 'カード売場',
      type: 'shop',
      x: 560, y: 1220,
      region: '中部',
      busRoute: '中部バスターミナル案内所',
      edges: ['rycom', 'p_chatan_koza']
    },
    {
      id: 'p_chatan_koza',
      name: '球陽高校前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 540, y: 1175,
      region: '中部',
      busRoute: '62番 中部線',
      edges: ['chatan', 'shop_rycom', 'koza']
    },
    {
      id: 'm_kadena_koza',
      name: 'コザゲート通り',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 555, y: 1125,
      region: '中部',
      busRoute: '23/75番',
      edges: ['c_kadena', 'koza']
    },
    {
      id: 'koza',
      name: 'コザ（胡屋）',
      shortName: 'コザ・胡屋',
      type: 'station',
      x: 640, y: 1165,
      region: '中部',
      busRoute: '23/27/31/77/90番 沖縄市中心',
      trivia: 'エイサーとロック音楽の街・コザ！沖縄アリーナもあり熱気あふれる文化都市です。',
      edges: ['rycom', 'p_chatan_koza', 'm_kadena_koza', 'hw_okinawa_minami', 'p_koza_gushikawa'],
      properties: [
        { id: 'koza_1', name: 'コザ老舗タコス屋', category: 'food', price: 1200, rate: 75, icon: '🌮' },
        { id: 'koza_2', name: '全島エイサー太鼓工房', category: 'shop', price: 4500, rate: 48, icon: '🥁' },
        { id: 'koza_3', name: 'ゲート通りロックライブ館', category: 'leisure', price: 9000, rate: 36, icon: '🎸' },
        { id: 'koza_4', name: '沖縄アリーナ', category: 'sports', price: 30000, rate: 25, icon: '🏀' }
      ]
    },

    // ==================== 中部・東海岸 & 海中道路（国道329号・27/80番） ====================
    {
      id: 'c_nishihara',
      name: 'マリンタウン東浜',
      shortName: 'カード駅',
      type: 'card',
      x: 645, y: 1455,
      region: '中部',
      busRoute: '30/333番 東海岸線',
      edges: ['yonabaru', 'nishihara']
    },
    {
      id: 'nishihara',
      name: '西原（琉大入口）',
      shortName: '西原',
      type: 'station',
      x: 640, y: 1380,
      region: '中部',
      busRoute: '97/98番 琉大線',
      trivia: '文教の町・西原町！きらきらビーチやさわふじマルシェが地元の人に愛されています。',
      edges: ['c_nishihara', 'm_shuri_futenma', 'p_nishi_naka'],
      properties: [
        { id: 'nishi_1', name: '学生街デカ盛り食堂', category: 'food', price: 1000, rate: 80, icon: '🍛' },
        { id: 'nishi_2', name: '黒糖サンゴ製糖工場', category: 'food', price: 5500, rate: 42, icon: '🍬' },
        { id: 'nishi_3', name: 'きらきらビーチ施設', category: 'leisure', price: 10000, rate: 32, icon: '🏖️' }
      ]
    },
    {
      id: 'p_nishi_naka',
      name: '中城モール前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 685, y: 1330,
      region: '中部',
      busRoute: '30番 泡瀬東線',
      edges: ['nishihara', 'nakagusuku']
    },
    {
      id: 'nakagusuku',
      name: '中城城跡',
      shortName: '中城城跡',
      type: 'station',
      x: 705, y: 1265,
      region: '中部',
      busRoute: '30番・護佐丸バス',
      trivia: '世界遺産・中城城跡！美しい曲線を描く石垣から太平洋と東シナ海の両方を一望できます。',
      edges: ['p_nishi_naka', 'rycom', 'c_awase'],
      properties: [
        { id: 'naka_1', name: '島にんじん農園', category: 'food', price: 1500, rate: 70, icon: '🥕' },
        { id: 'naka_2', name: '世界遺産グスク資料館', category: 'leisure', price: 6500, rate: 40, icon: '🏛️' },
        { id: 'naka_3', name: 'ENウェルネスリゾート', category: 'hotel', price: 15000, rate: 28, icon: '🌿' }
      ]
    },
    {
      id: 'c_awase',
      name: '泡瀬ビジュル前',
      shortName: 'カード駅',
      type: 'card',
      x: 760, y: 1215,
      region: '中部',
      busRoute: '30/52番 泡瀬線',
      edges: ['nakagusuku', 'katsuren']
    },
    {
      id: 'katsuren',
      name: '勝連城跡前',
      shortName: '勝連城跡',
      type: 'station',
      x: 825, y: 1175,
      region: '中部',
      busRoute: '27/80番 屋慶名線',
      trivia: '英雄・阿麻和利の居城として名高い世界遺産！目の前に広がる青い海は絶景です。',
      edges: ['c_awase', 'yakena_bt', 'p_koza_gushikawa'],
      properties: [
        { id: 'katsu_1', name: '勝連産もずく加工場', category: 'food', price: 2000, rate: 65, icon: '🥢' },
        { id: 'katsu_2', name: 'あまわりパーク歴史館', category: 'leisure', price: 7500, rate: 38, icon: '⚔️' },
        { id: 'katsu_3', name: 'うるま闘牛ドーム', category: 'sports', price: 14000, rate: 30, icon: '🐂' }
      ]
    },
    {
      id: 'yakena_bt',
      name: '屋慶名バスターミナル',
      shortName: '屋慶名BT',
      type: 'station',
      x: 895, y: 1130,
      region: '中部',
      busRoute: '27/80番 屋慶名線・離島バス乗換',
      trivia: '勝連半島東部のバスターミナル！ここから絶景の「海中道路」を渡って離島群へ！',
      edges: ['katsuren', 'gushikawa', 'ayahashi'],
      properties: [
        { id: 'yake_1', name: '屋慶名ぜんざい本舗', category: 'food', price: 1200, rate: 75, icon: '🍧' },
        { id: 'yake_2', name: '勝連漁協てんぷら店', category: 'food', price: 3000, rate: 55, icon: '🍤' },
        { id: 'yake_3', name: '海中道路クルーズ会社', category: 'leisure', price: 11000, rate: 34, icon: '🚤' }
      ]
    },
    {
      id: 'ayahashi',
      name: 'あやはし館（海中道路）',
      shortName: '海中道路',
      type: 'station',
      x: 995, y: 1110,
      region: '中部',
      busRoute: 'うるま市伊計屋慶名線',
      isBridge: true,
      trivia: '全長約4.7kmの青い海を貫く絶景ロード！潮風を感じながらのバス旅は最高！',
      edges: ['yakena_bt', 'nice_kaichu'],
      properties: [
        { id: 'aya_1', name: '海の駅あやはし物産館', category: 'shop', price: 3500, rate: 55, icon: '🐚' },
        { id: 'aya_2', name: 'ぬちま〜る観光製塩工場', category: 'food', price: 12000, rate: 38, icon: '🧂' },
        { id: 'aya_3', name: '果報バンタ展望テラス', category: 'leisure', price: 16000, rate: 32, icon: '🌅' }
      ]
    },
    {
      id: 'nice_kaichu',
      name: '宮城島（ナイスカード）',
      shortName: 'ナイスカード',
      type: 'nice',
      x: 1065, y: 1095,
      region: '中部',
      busRoute: '伊計屋慶名線',
      isBridge: true,
      edges: ['ayahashi', 'ikei_island']
    },
    {
      id: 'ikei_island',
      name: '伊計島（伊計ビーチ）',
      shortName: '伊計島',
      type: 'station',
      x: 1130, y: 1070,
      region: '中部',
      busRoute: '伊計屋慶名線 終点',
      isBridge: true,
      trivia: '海中道路の終着点！透明度抜群の伊計ビーチと黄金いもが名物の絶景離島！',
      edges: ['nice_kaichu'],
      properties: [
        { id: 'ikei_1', name: '黄金いもスイーツ工房', category: 'food', price: 2000, rate: 75, icon: '🍠' },
        { id: 'ikei_2', name: '伊計ビーチマリンクラブ', category: 'leisure', price: 8000, rate: 45, icon: '🤿' },
        { id: 'ikei_3', name: 'AKリゾートアイランド伊計島', category: 'hotel', price: 24000, rate: 30, icon: '🏝️' }
      ]
    },
    {
      id: 'p_koza_gushikawa',
      name: '安慶名十字路',
      shortName: 'プラス駅',
      type: 'plus',
      x: 735, y: 1125,
      region: '中部',
      busRoute: '27/77番',
      edges: ['koza', 'katsuren', 'gushikawa']
    },
    {
      id: 'gushikawa',
      name: '具志川（うるま）',
      shortName: '具志川',
      type: 'station',
      x: 785, y: 1045,
      region: '中部',
      busRoute: '27/77番 名護東線',
      trivia: 'うるま市の商業中心地！ビオズの丘やうるマルシェなど見どころいっぱい。',
      edges: ['p_koza_gushikawa', 'yakena_bt', 'm_east_ishikawa'],
      properties: [
        { id: 'gushi_1', name: 'うるマルシェ農産市場', category: 'shop', price: 3000, rate: 55, icon: '🥬' },
        { id: 'gushi_2', name: 'ビオズの丘亜熱帯植物園', category: 'leisure', price: 10000, rate: 35, icon: '🌺' },
        { id: 'gushi_3', name: 'うるまシティプラザ', category: 'biz', price: 16000, rate: 28, icon: '🏢' }
      ]
    },

    // ==================== 北部西海岸（恩納村リゾートライン 20/120番） ====================
    {
      id: 'p_yomitan_onna',
      name: '山田（58号海岸）',
      shortName: 'プラス駅',
      type: 'plus',
      x: 470, y: 995,
      region: '北部',
      busRoute: '20/120番 名護西線',
      edges: ['yomitan_bt', 'ryukyumura']
    },
    {
      id: 'ryukyumura',
      name: '琉球村',
      shortName: '琉球村',
      type: 'station',
      x: 515, y: 940,
      region: '北部',
      busRoute: '20/120番 恩納村入口',
      trivia: '赤瓦の古民家や道ジュネー体験で昔の沖縄へタイムスリップ！',
      edges: ['p_yomitan_onna', 'onna_eki'],
      properties: [
        { id: 'ryu_1', name: 'シーサー絵付け体験工房', category: 'shop', price: 1800, rate: 65, icon: '🦁' },
        { id: 'ryu_2', name: '真栄田岬・青の洞窟ダイブ', category: 'leisure', price: 6500, rate: 45, icon: '🤿' },
        { id: 'ryu_3', name: '琉球村文化テーマパーク', category: 'leisure', price: 15000, rate: 30, icon: '🎶' }
      ]
    },
    {
      id: 'onna_eki',
      name: 'おんなの駅前',
      shortName: 'おんなの駅',
      type: 'station',
      x: 560, y: 880,
      region: '北部',
      busRoute: '20/120番 なかゆくい市場前',
      trivia: 'グルメ天国「なかゆくい市場」！てんこ盛りのマンゴーかき氷や海ぶどうが大人気！',
      edges: ['ryukyumura', 'c_onna_resort', 'hw_ishikawa'],
      properties: [
        { id: 'onna_1', name: 'トロピカルフルーツ氷店', category: 'food', price: 1500, rate: 80, icon: '🥭' },
        { id: 'onna_2', name: 'おんなの駅なかゆくい市場', category: 'shop', price: 6000, rate: 45, icon: '🧺' },
        { id: 'onna_3', name: 'ムーンピーチホテル', category: 'hotel', price: 22000, rate: 26, icon: '🌙' }
      ]
    },
    {
      id: 'c_onna_resort',
      name: '冨着ビーチ通り',
      shortName: 'カード駅',
      type: 'card',
      x: 595, y: 825,
      region: '北部',
      busRoute: '20/120番 リゾートライン',
      edges: ['onna_eki', 'manza_beach']
    },
    {
      id: 'manza_beach',
      name: '万座ビーチ前',
      shortName: '万座ビーチ',
      type: 'station',
      x: 635, y: 775,
      region: '北部',
      busRoute: '20/120番・空港リムジンバス',
      trivia: '象の岩「万座毛」と超一流ビーチリゾートが並ぶ、沖縄屈指のリゾートベルト！',
      edges: ['c_onna_resort', 'p_kariyushi'],
      properties: [
        { id: 'manza_1', name: '恩納村海ぶどう農園', category: 'food', price: 2500, rate: 60, icon: '🍇' },
        { id: 'manza_2', name: '万座毛絶景展望ショップ', category: 'shop', price: 7000, rate: 40, icon: '🐘' },
        { id: 'manza_3', name: 'ハレクラミ風五つ星ホテル', category: 'hotel', price: 45000, rate: 24, icon: '🌴' },
        { id: 'manza_4', name: 'ANB万座ビーチリゾート', category: 'hotel', price: 55000, rate: 22, icon: '🏨' }
      ]
    },
    {
      id: 'p_kariyushi',
      name: 'かりゆしビーチ前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 685, y: 725,
      region: '北部',
      busRoute: '20/120番',
      edges: ['manza_beach', 'kyoda_ic', 'nago_bt']
    },

    // ==================== 沖縄自動車道（高速111番・117番ショートカット！） ====================
    {
      id: 'hw_okinawa_minami',
      name: '沖縄南IC（高速）',
      shortName: '沖縄南IC',
      type: 'minus',
      x: 670, y: 1085,
      region: '中部',
      busRoute: '高速111番・117番（通行料注意！）',
      isHighway: true,
      edges: ['koza', 'hw_ishikawa']
    },
    {
      id: 'hw_ishikawa',
      name: '石川IC（高速）',
      shortName: '石川IC',
      type: 'plus',
      x: 685, y: 960,
      region: '北部',
      busRoute: '高速111番・伊芸SA休憩',
      isHighway: true,
      edges: ['hw_okinawa_minami', 'onna_eki', 'hw_yaka', 'kin']
    },
    {
      id: 'hw_yaka',
      name: '宜野座IC（高速）',
      shortName: '宜野座IC',
      type: 'minus',
      x: 725, y: 855,
      region: '北部',
      busRoute: '高速111番（料金所）',
      isHighway: true,
      edges: ['hw_ishikawa', 'kyoda_ic']
    },
    {
      id: 'kyoda_ic',
      name: '道の駅許田（許田IC）',
      shortName: '道の駅許田',
      type: 'station',
      x: 760, y: 755,
      region: '北部',
      busRoute: '111/117番 高速終点・やんばる玄関',
      isHighway: true,
      trivia: '沖縄県で最初にできた道の駅！サーターアンダギーと天ぷらは必食！',
      edges: ['hw_yaka', 'p_kariyushi', 'nago_bt'],
      properties: [
        { id: 'kyoda_1', name: '許田名物おっぱぁ乳業ソフト', category: 'food', price: 1500, rate: 75, icon: '🍦' },
        { id: 'kyoda_2', name: '道の駅許田やんばる物産', category: 'shop', price: 7000, rate: 45, icon: '🛒' },
        { id: 'kyoda_3', name: 'ブセニャ海中公園リゾート', category: 'hotel', price: 38000, rate: 25, icon: '🐠' }
      ]
    },

    // ==================== 北部東海岸（国道329号・77番名護東線） ====================
    {
      id: 'm_east_ishikawa',
      name: '石川バイパス',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 795, y: 985,
      region: '北部',
      busRoute: '77番 名護東線',
      edges: ['gushikawa', 'kin']
    },
    {
      id: 'kin',
      name: '金武（タコライス発祥）',
      shortName: '金武町',
      type: 'station',
      x: 815, y: 910,
      region: '北部',
      busRoute: '77番 名護東線',
      trivia: '沖縄名物「タコライス」発祥の町！鍾乳洞で泡盛を熟成させる古酒蔵も有名です。',
      edges: ['m_east_ishikawa', 'hw_ishikawa', 'p_ginoza_road'],
      properties: [
        { id: 'kin_1', name: '元祖パーラータコライス', category: 'food', price: 1500, rate: 80, icon: '🌮' },
        { id: 'kin_2', name: '金武鍾乳洞・古酒貯蔵庫', category: 'food', price: 6500, rate: 42, icon: '🏺' },
        { id: 'kin_3', name: '億首川マングローブ体験', category: 'leisure', price: 8500, rate: 36, icon: '🛶' }
      ]
    },
    {
      id: 'p_ginoza_road',
      name: '道の駅ぎのざ',
      shortName: 'プラス駅',
      type: 'plus',
      x: 850, y: 840,
      region: '北部',
      busRoute: '77番 名護東線',
      edges: ['kin', 'ginoza']
    },
    {
      id: 'ginoza',
      name: '宜野座',
      shortName: '宜野座',
      type: 'station',
      x: 880, y: 765,
      region: '北部',
      busRoute: '77番 名護東線',
      trivia: '阪神タイガースの春季キャンプ地！2月になると全国からファンが詰めかけます！',
      edges: ['p_ginoza_road', 'c_henoko'],
      properties: [
        { id: 'ginoza_1', name: '宜野座いちご狩り農園', category: 'food', price: 2000, rate: 65, icon: '🍓' },
        { id: 'ginoza_2', name: '宜野座ドーム野球場', category: 'sports', price: 15000, rate: 35, icon: '⚾' },
        { id: 'ginoza_3', name: '東海岸ヴィラリゾート', category: 'hotel', price: 20000, rate: 26, icon: '🏡' }
      ]
    },
    {
      id: 'c_henoko',
      name: '二見・久志',
      shortName: 'カード駅',
      type: 'card',
      x: 865, y: 695,
      region: '北部',
      busRoute: '77番・78番',
      edges: ['ginoza', 'nago_bt', 'p_gesashi_south']
    },

    // ==================== 名護バスターミナル（北部最大のハブ！） ====================
    {
      id: 'nago_bt',
      name: '名護バスターミナル',
      shortName: '名護BT',
      type: 'station',
      x: 785, y: 660,
      region: '北部',
      busRoute: '20/65/66/67/77/111/120番 北部総本山',
      trivia: 'やんばる・本部半島への乗り換え大拠点！オリヨンビール工場やパイナップルパークも！',
      edges: ['p_kariyushi', 'kyoda_ic', 'c_henoko', 'shop_nago', 'm_nago_motobu', 'p_nago_yagaji', 'p_nago_ogimi'],
      properties: [
        { id: 'nago_1', name: '名護あぐー豚しゃぶ店', category: 'food', price: 2500, rate: 60, icon: '🐷' },
        { id: 'nago_2', name: 'ナゴパインアップルパーク', category: 'leisure', price: 10000, rate: 38, icon: '🍍' },
        { id: 'nago_3', name: 'タピッグスタジアム名護', category: 'sports', price: 16000, rate: 32, icon: '⚾' },
        { id: 'nago_4', name: 'オリヨンハッピーパーク工場', category: 'food', price: 32000, rate: 28, icon: '🍺' }
      ]
    },
    {
      id: 'shop_nago',
      name: '名護十字路カード売店',
      shortName: 'カード売場',
      type: 'shop',
      x: 715, y: 650,
      region: '北部',
      busRoute: '名護市街地ルート',
      edges: ['nago_bt', 'm_nago_motobu']
    },

    // ==================== 本部半島ループ & 古宇利島（65/66/117番） ====================
    {
      id: 'm_nago_motobu',
      name: '部間海岸',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 635, y: 695,
      region: '北部',
      busRoute: '65番 本部半島線（渡久地廻り）',
      edges: ['nago_bt', 'shop_nago', 'motobu_port']
    },
    {
      id: 'motobu_port',
      name: '本部港（渡久地）',
      shortName: '本部港',
      type: 'station',
      x: 540, y: 700,
      region: '北部',
      busRoute: '65/66番・伊江島フェリー接続',
      trivia: '伊江島へのフェリーが出航し、沖縄そばの名店が集まる「そば街道」でも有名！',
      edges: ['m_nago_motobu', 'p_motobu_west'],
      properties: [
        { id: 'moto_1', name: '本部そば街道名店', category: 'food', price: 1500, rate: 75, icon: '🍜' },
        { id: 'moto_2', name: 'かつお節・なまり節工場', category: 'food', price: 4500, rate: 48, icon: '🐟' },
        { id: 'moto_3', name: '瀬底島リゾートホテル', category: 'hotel', price: 24000, rate: 26, icon: '🏖️' }
      ]
    },
    {
      id: 'p_motobu_west',
      name: 'ハナサキマルシェ前',
      shortName: 'プラス駅',
      type: 'plus',
      x: 475, y: 655,
      region: '北部',
      busRoute: '65/117番・やんばる急走バス',
      edges: ['motobu_port', 'churaumi']
    },
    {
      id: 'churaumi',
      name: '記念公園前（美ら海水族館）',
      shortName: '美ら海水族館',
      type: 'station',
      x: 455, y: 580,
      region: '北部',
      busRoute: '65/66/117番・沖縄エアポートシャトル',
      trivia: '沖縄観光の王様！巨大水槽を悠々と泳ぐジンベエザメに会える世界屈指の水族館！',
      edges: ['p_motobu_west', 'bise_fukugi'],
      properties: [
        { id: 'chura_1', name: 'ジンベエザメお土産屋', category: 'shop', price: 3000, rate: 60, icon: '🦈' },
        { id: 'chura_2', name: 'エメラルドビーチカフェ', category: 'food', price: 5000, rate: 48, icon: '🍹' },
        { id: 'chura_3', name: 'オリヨンホテルモトブ', category: 'hotel', price: 28000, rate: 26, icon: '🏨' },
        { id: 'chura_4', name: '沖縄美ら海水族館', category: 'leisure', price: 60000, rate: 22, icon: '🐋' }
      ]
    },
    {
      id: 'bise_fukugi',
      name: '備瀬フクギ並木入口',
      shortName: '備瀬フクギ',
      type: 'station',
      x: 500, y: 515,
      region: '北部',
      busRoute: '沖縄エアポートシャトル・66番',
      trivia: '約2万本のフクギが並ぶ癒やしの集落！水牛車に揺られてのんびり散策できます。',
      edges: ['churaumi', 'c_nakijin_west'],
      properties: [
        { id: 'bise_1', name: 'フクギ並木水牛車観光', category: 'leisure', price: 2000, rate: 70, icon: '🐃' },
        { id: 'bise_2', name: '古民家レンタサイクル店', category: 'shop', price: 3500, rate: 55, icon: '🚲' },
        { id: 'bise_3', name: '備瀬サンセットヴィラ', category: 'hotel', price: 14000, rate: 30, icon: '🏡' }
      ]
    },
    {
      id: 'c_nakijin_west',
      name: '今帰仁村役場前',
      shortName: 'カード駅',
      type: 'card',
      x: 570, y: 500,
      region: '北部',
      busRoute: '66番 本部半島線（今帰仁廻り）',
      edges: ['bise_fukugi', 'nakijin']
    },
    {
      id: 'nakijin',
      name: '今帰仁城跡',
      shortName: '今帰仁城跡',
      type: 'station',
      x: 645, y: 525,
      region: '北部',
      busRoute: '66番・やんばる急走バス',
      trivia: '世界遺産・今帰仁城跡！1月下旬には日本一早い桜（カンヒザクラ）が咲き誇ります！',
      edges: ['c_nakijin_west', 'yagaji'],
      properties: [
        { id: 'naki_1', name: '今帰仁スイカ農園', category: 'food', price: 2000, rate: 68, icon: '🍉' },
        { id: 'naki_2', name: '今帰仁アグー牧場', category: 'food', price: 6500, rate: 45, icon: '🐖' },
        { id: 'naki_3', name: '桜まつり観光会館', category: 'leisure', price: 12000, rate: 34, icon: '🌸' }
      ]
    },
    {
      id: 'yagaji',
      name: '屋我地島（運天原）',
      shortName: '屋我地島',
      type: 'plus',
      x: 770, y: 545,
      region: '北部',
      busRoute: '72番 屋我地線・やんばる急走',
      edges: ['nakijin', 'kouri_island', 'p_nago_yagaji']
    },
    {
      id: 'kouri_island',
      name: '古宇利島（古宇利大橋）',
      shortName: '古宇利島',
      type: 'station',
      x: 715, y: 455,
      region: '北部',
      busRoute: 'やんばる急走・四島線',
      isBridge: true,
      trivia: 'エメラルドの海を渡る「古宇利大橋」とハートロックで有名な恋の島！',
      edges: ['yagaji'],
      properties: [
        { id: 'kouri_1', name: 'ガーリックシュリンプ屋台', category: 'food', price: 2000, rate: 80, icon: '🍤' },
        { id: 'kouri_2', name: 'ハートロック展望カフェ', category: 'food', price: 5500, rate: 50, icon: '💖' },
        { id: 'kouri_3', name: '古宇利オーシャンタワー', category: 'leisure', price: 18000, rate: 32, icon: '🔭' }
      ]
    },
    {
      id: 'p_nago_yagaji',
      name: '羽地内海通り',
      shortName: 'プラス駅',
      type: 'plus',
      x: 790, y: 600,
      region: '北部',
      busRoute: '72番 屋我地線',
      edges: ['yagaji', 'nago_bt']
    },

    // ==================== やんばる・最北端ループ（67番辺土名線 & 東村ルート） ====================
    {
      id: 'p_nago_ogimi',
      name: '源河（国道58号北）',
      shortName: 'プラス駅',
      type: 'plus',
      x: 845, y: 545,
      region: 'やんばる',
      busRoute: '67番 辺土名線',
      edges: ['nago_bt', 'ogimi']
    },
    {
      id: 'ogimi',
      name: '大宜味（塩屋）',
      shortName: '大宜味村',
      type: 'station',
      x: 870, y: 455,
      region: 'やんばる',
      busRoute: '67番 辺土名線',
      trivia: '長寿の村・大宜味！名産のシークヮーサーと伝統織物「芭蕉布」が誇りです。',
      edges: ['p_nago_ogimi', 'm_ogimi_hetona'],
      properties: [
        { id: 'ogi_1', name: 'シークヮーサー農園', category: 'food', price: 2000, rate: 70, icon: '🍋' },
        { id: 'ogi_2', name: '喜如嘉・芭蕉布会館', category: 'shop', price: 6000, rate: 45, icon: '🧵' },
        { id: 'ogi_3', name: '長寿の里やんばる食堂', category: 'food', price: 9000, rate: 38, icon: '🥗' }
      ]
    },
    {
      id: 'm_ogimi_hetona',
      name: '道の駅おおぎみ',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 905, y: 390,
      region: 'やんばる',
      busRoute: '67番 辺土名線',
      edges: ['ogimi', 'hetona_bt']
    },
    {
      id: 'hetona_bt',
      name: '辺土名バスターミナル',
      shortName: '辺土名BT',
      type: 'station',
      x: 940, y: 325,
      region: 'やんばる',
      busRoute: '67番 終点・国頭村営バス乗換',
      trivia: '世界自然遺産「やんばるの森」の玄関口！ここから村営バスで沖縄最北端・辺戸岬へ！',
      edges: ['m_ogimi_hetona', 'c_okuma', 'p_yanbaru_cross'],
      properties: [
        { id: 'heto_1', name: '道の駅ゆいゆい国頭', category: 'shop', price: 3000, rate: 58, icon: '🐗' },
        { id: 'heto_2', name: 'やんばる学びの森ツアー', category: 'leisure', price: 8000, rate: 40, icon: '🌳' },
        { id: 'heto_3', name: 'オクマープライベートビーチ', category: 'hotel', price: 25000, rate: 28, icon: '🏖️' }
      ]
    },
    {
      id: 'c_okuma',
      name: '奥間ビーチ入口',
      shortName: 'カード駅',
      type: 'card',
      x: 985, y: 255,
      region: 'やんばる',
      busRoute: '国頭村営バス 奥線',
      edges: ['hetona_bt', 'nice_yanbaru']
    },
    {
      id: 'nice_yanbaru',
      name: '大石林山（ナイスカード）',
      shortName: 'ナイスカード',
      type: 'nice',
      x: 1025, y: 195,
      region: 'やんばる',
      busRoute: '国頭村営バス 奥線',
      edges: ['c_okuma', 'hedo_misaki']
    },
    {
      id: 'hedo_misaki',
      name: '辺戸岬（本島最北端）',
      shortName: '辺戸岬',
      type: 'station',
      x: 1075, y: 145,
      region: 'やんばる',
      busRoute: '国頭村営バス 辺戸岬',
      trivia: '沖縄本島最北端！晴れた日には海の向こうに鹿児島県・与論島が見える絶景スポット！',
      edges: ['nice_yanbaru', 'm_oku_east'],
      properties: [
        { id: 'hedo_1', name: 'ヤンバルクイナ展望台', category: 'leisure', price: 2500, rate: 75, icon: '🐦' },
        { id: 'hedo_2', name: '最北端ふしくぶカフェ', category: 'food', price: 5500, rate: 52, icon: '☕' },
        { id: 'hedo_3', name: 'やんばる世界遺産センター', category: 'leisure', price: 16000, rate: 35, icon: '🌿' }
      ]
    },
    {
      id: 'm_oku_east',
      name: '安田（くいなの森）',
      shortName: 'マイナス駅',
      type: 'minus',
      x: 1120, y: 245,
      region: 'やんばる',
      busRoute: '国頭村営バス 東線',
      edges: ['hedo_misaki', 'p_ada_south']
    },
    {
      id: 'p_ada_south',
      name: '高江（やんばる東道）',
      shortName: 'プラス駅',
      type: 'plus',
      x: 1110, y: 335,
      region: 'やんばる',
      busRoute: '東村コミュニティバス連絡',
      edges: ['m_oku_east', 'higashi_village']
    },
    {
      id: 'p_yanbaru_cross',
      name: '比地大滝入口',
      shortName: 'カード売場',
      type: 'shop',
      x: 1015, y: 355,
      region: 'やんばる',
      busRoute: 'やんばる横断ルート',
      edges: ['hetona_bt', 'higashi_village']
    },
    {
      id: 'higashi_village',
      name: '東村（パインの里）',
      shortName: '東村',
      type: 'station',
      x: 1065, y: 425,
      region: 'やんばる',
      busRoute: '73番 川田線・東村バス',
      trivia: '日本一のパイナップル生産地＆慶佐次湾の広大なマングローブ林が自慢！',
      edges: ['p_ada_south', 'p_yanbaru_cross', 'c_gesashi'],
      properties: [
        { id: 'higa_1', name: 'ゴールドバレルパイン農園', category: 'food', price: 2500, rate: 70, icon: '🍍' },
        { id: 'higa_2', name: '慶佐次マングローブカヤック', category: 'leisure', price: 6500, rate: 45, icon: '🛶' },
        { id: 'higa_3', name: 'やんばる珈琲焙煎所', category: 'food', price: 11000, rate: 36, icon: '☕' }
      ]
    },
    {
      id: 'c_gesashi',
      name: '慶佐次ヒルギ公園',
      shortName: 'カード駅',
      type: 'card',
      x: 995, y: 515,
      region: 'やんばる',
      busRoute: '73番 川田線',
      edges: ['higashi_village', 'p_gesashi_south']
    },
    {
      id: 'p_gesashi_south',
      name: '天仁屋（東海岸）',
      shortName: 'プラス駅',
      type: 'plus',
      x: 930, y: 605,
      region: '北部',
      busRoute: '78番 名護東部線',
      edges: ['c_gesashi', 'c_henoko']
    }
  ];

  // ==================== 全マスの組み立て（本島＋離島＋海の上のマス） ====================
  ns.NODES = ns.NODES.concat(ns.EXTRA_NODES).filter(function (n) { return ns.GEO[n.id] || ns.ABROAD[n.id] || n.isSea; });   // まとめて無くなったマスを除く
  if (ns.KIDS) ns.NODES = ns.NODES.filter(ns.kidsFilter);   // こどもモード（kidsData.js）
  var G = ns.MAPGEO;
  ns.NODE_MAP = {};
  ns.NODES.forEach(function (n) { ns.NODE_MAP[n.id] = n; });
  ns.patchNodes(ns.NODE_MAP);   // 駅の統合と島の記憶のマス（worldData3.js）
  if (ns.KIDS) ns.kidsNodes(ns.NODE_MAP);
  // いろいろなできごとのマスは「イベント駅」1つにまとめる
  ns.NODES.forEach(function (n) {
    if (n.type === 'quiz') { n.type = 'event'; n.shortName = 'イベント駅'; }
    if (n.type === 'nice' && ns.NICE_KEEP.indexOf(n.id) === -1) { n.type = 'card'; n.shortName = 'カード駅'; }
  });
  // 海の分かれ道
  Object.keys(ns.SEA_JUNCTION).forEach(function (id) {
    var n = { id: id, type: 'sea', isJunction: true, region: '海の上', shortName: '海の分かれ道', name: ns.SEA_JUNCTION[id][2], busRoute: '離島フェリー', laneRegions: ['海'], edges: [] };
    ns.NODES.push(n); ns.NODE_MAP[id] = n;
  });
  ns.SEA.forEach(function (l) {
    var a = ns.NODE_MAP[l[0]], b = ns.NODE_MAP[l[1]];
    [a, b].forEach(function (q) { if (!q.isSea && !q.isJunction) q.isPort = true; });
    ns.seaIds(l).forEach(function (id) {
      var made = ns.NODE_MAP[id];   // 海上駅は worldData.js で作ってある
      if (made) { made.laneRegions = [a, b].filter(function (q) { return !q.isJunction; }).map(function (q) { return q.region; }); return; }
      var n = {
        id: id, type: 'sea', region: '海の上', shortName: '海マス', eff: ns.laneEffect('sea'),
        name: a.shortName + '〜' + b.shortName + ' 航路', busRoute: '離島フェリー', laneRegions: [a, b].filter(function (q) { return !q.isJunction; }).map(function (q) { return q.region; }), edges: []
      };
      ns.NODES.push(n);
      ns.NODE_MAP[n.id] = n;
    });
  });
  ns.NODES.forEach(function (n) {
    var q = ns.ABROAD[n.id];
    n.x = q ? q.x : G.pos[n.id][0];
    n.y = q ? q.y : G.pos[n.id][1];
    n.edges = [];
    n.isBridge = n.isHighway = false;
    var r = ns.RENAME[n.id];
    if (r) Object.keys(r).forEach(function (k) { n[k] = r[k]; });
  });

  // 線（道路・高速・橋・航路・空路）。path は [x,y] の並びで a から b の向き
  ns.EDGE = {};
  function addEdge(a, b, kind, path, fare) {
    if (ns.EDGE[a + '__' + b] || ns.EDGE[b + '__' + a]) return;
    var len = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    path.forEach(function (p, i) {
      if (i) len += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
      x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
    });
    ns.EDGE[a + '__' + b] = { a: a, b: b, kind: kind, path: path, len: len, fare: fare || 0, box: [x0, y0, x1, y1] };
    ns.NODE_MAP[a].edges.push(b);
    ns.NODE_MAP[b].edges.push(a);
  }
  var hw = {};
  ns.HIGHWAY.forEach(function (r) {
    r.split('-').forEach(function (id, i, arr) { ns.NODE_MAP[id].isHighway = true; if (i) hw[arr[i - 1] + '__' + id] = 1; });
  });
  Object.keys(G.paths).forEach(function (k) {
    var ab = k.split('__'), f = G.paths[k], pts = [];
    if (!ns.NODE_MAP[ab[0]] || !ns.NODE_MAP[ab[1]]) return;   // なくしたマスへの行き止まりの道
    for (var i = 0; i < f.length; i += 2) pts.push([f[i], f[i + 1]]);
    var kind = G.special && G.special[k] ? G.special[k] : k.indexOf('sea_') !== -1 ? 'sea' : hw[k] ? 'hw' : G.bridge.indexOf(k) !== -1 ? 'bridge' : 'road';
    addEdge(ab[0], ab[1], kind, pts);
    if (kind === 'rail') ns.NODE_MAP[ab[0]].isRail = ns.NODE_MAP[ab[1]].isRail = true;
  });
  // 空の道の分かれ道
  Object.keys(ns.JUNCTION).forEach(function (id) {
    var q = ns.JUNCTION[id], n = { id: id, type: 'sky', isJunction: true, zone: q.zone, region: '空の上', name: q.name, shortName: '空の分かれ道', busRoute: '飛行機', laneRegions: ['空'], edges: [], x: q.x, y: q.y };
    ns.NODES.push(n); ns.NODE_MAP[id] = n;
  });
  // 空の道は弓なりに曲げる。ほかのマスと重ならず、本土・アジアのわくの中を横切らない曲げ方を選ぶ
  ns.AIR.forEach(function (l) {
    var a = ns.NODE_MAP[l[0]], b = ns.NODE_MAP[l[1]], pts = null, n = l[2], ids = [l[0]], best = -99;
    [a, b].forEach(function (q) { if (!q.isJunction) q.isAirport = true; });
    var dx = b.x - a.x, dy = b.y - a.y, side = dx < 0 ? 1 : -1, N = 12 * (n + 1), za = a.zone || a.region, zb = b.zone || b.region, need = Math.max(ns.FRIEND[l[0]] || 0, ns.FRIEND[l[1]] || 0);
    [0.05, 0.1, 0.16, 0, -0.06, -0.12, 0.24].forEach(function (bow) {
      bow *= side;
      var cx = l[4] ? l[4][0] : (a.x + b.x) / 2 - dy * bow, cy = l[4] ? l[4][1] : (a.y + b.y) / 2 + dx * bow, line = [], m = 110;
      for (var i = 0; i <= N; i++) {
        var t = i / N, u = 1 - t;
        line.push([u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]);
      }
      if (line.some(function (q) { return q[0] < 200 || q[1] < 200 || q[0] > ns.WORLD_WIDTH - 200 || q[1] > ns.WORLD_HEIGHT - 200 || ns.INSETS.some(function (s) { return s.region !== za && s.region !== zb && q[0] > s.x0 - 150 && q[0] < s.x1 + 150 && q[1] > s.y0 - 150 && q[1] < s.y1 + 150; }); })) m = -50;
      for (var k = 1; k <= n && m > 0; k++) ns.NODES.forEach(function (o) { m = Math.min(m, Math.hypot(o.x - line[12 * k][0], o.y - line[12 * k][1])); });
      if (m > best + 8) { best = m; pts = line; }
    });
    for (var k = 1; k <= n; k++) {
      var q = pts[12 * k];
      var s = { id: 'sky_' + l[0] + '_' + l[1] + '_' + k, type: 'sky', eff: ns.laneEffect('sky'), region: '空の上', name: '', shortName: '空マス', busRoute: '飛行機', need: need, laneRegions: [l[3]], edges: [], x: q[0], y: q[1] };
      ns.NODES.push(s);
      ns.NODE_MAP[s.id] = s;
      ids.push(s.id);
    }
    ids.push(l[1]);
    var fare = a.isAbroad || b.isAbroad || /asia|taiwan|shanghai|shikoku/.test(l[0] + l[1]) ? 140 : 90;   // 1マスごとの運賃（万円）
    for (var m = 0; m <= n; m++) addEdge(ids[m], ids[m + 1], 'air', pts.slice(12 * m, 12 * m + 13), fare);
  });
  // その道の先にある、空港や港の名前（案内板と、空のマスの名前に使う）
  ns.wayTo = function (from, first) {
    var seen = {}, out = [], q = [[first, 1]];
    seen[from] = 1; seen[first] = 1;
    while (q.length) {
      var c = q.shift(), n = ns.NODE_MAP[c[0]], stop = n.type !== 'sky' && n.type !== 'sea' && !(n.isSea && n.edges.length > 1);
      if (stop) { out.push({ id: n.id, d: c[1] }); continue; }
      n.edges.forEach(function (to) { if (!seen[to]) { seen[to] = 1; q.push([to, c[1] + 1]); } });
    }
    return out;
  };
  ns.addSquares(addEdge);   // 道の途中のマス（squares.js）

  // 本土・アジア・世界への路線は、はじめは無い。開くまでは、線もマスも街も出さず、通れない（いつ開くかは area.js）
  ns.routeOpen = { '本土': false, 'アジア': false, '世界': false };
  ns.viewPeace = 0;   // いちばん多く集めた社長の、記憶のスタンプの数
  var gateOf = function (id) { var n = ns.NODE_MAP[id]; return n.isAbroad ? n.region : n.zone || (id === 'jc_asia' ? 'アジア' : id === 'sea_j_tokara' ? '本土' : null); };
  ns.AIR.concat(ns.SEA).forEach(function (l) {
    var gate = gateOf(l[0]) || gateOf(l[1]);
    if (!gate) return;
    var air = ns.NODE_MAP['sky_' + l[0] + '_' + l[1] + '_1'];
    var ids = air ? [] : ns.SEA.indexOf(l) !== -1 ? ns.seaIds(l) : [];
    for (var i = 1; air && i <= l[2]; i++) ids.push('sky_' + l[0] + '_' + l[1] + '_' + i);
    ids.forEach(function (id) { ns.NODE_MAP[id].gate = gate; });
    [l[0], l[1]].forEach(function (id) { if (gateOf(id)) ns.NODE_MAP[id].gate = gateOf(id); });
  });
  Object.keys(ns.FRIEND).forEach(function (id) { ns.NODE_MAP[id].need = ns.FRIEND[id]; });
  ns.shut = function (n) { return !!n.gate && !ns.routeOpen[n.gate] || n.need > ns.peaceCount; };
  ns.hidden = function (n) { return !!n.gate && !ns.routeOpen[n.gate] || n.need > ns.viewPeace; };
  ns.hiddenEdge = function (e) { return (e.kind === 'air' || e.kind === 'sea') && (ns.hidden(ns.NODE_MAP[e.a]) || ns.hidden(ns.NODE_MAP[e.b])); };
  // 緯度・経度 → 地図の座標
  ns.ll = function (la, lo) { var P = G.proj; return { x: (lo - P[0]) * P[2], y: (P[1] - la) * P[3] }; };
  ns.getEdge = function (a, b) {
    var e = ns.EDGE[a + '__' + b];
    if (e) return { kind: e.kind, len: e.len, fare: e.fare, path: e.path };
    e = ns.EDGE[b + '__' + a];
    return e ? { kind: e.kind, len: e.len, fare: e.fare, path: e.path.slice().reverse() } : null;
  };

  // 台風が来ている地域では船と飛行機が出ない（海の上にいるときは先へ進める）
  ns.typhoonRegion = null;
  ns.peaceCount = 0;
  ns.openEdges = function (id) {
    var n = ns.NODE_MAP[id], T = ns.typhoonRegion;
    // まだ開いていない路線は通れない。友好都市へは、記憶のスタンプがたまってから（ns.peaceCount は、いまの番の社長の数）
    var open = n.edges.filter(function (to) { return !ns.shut(ns.NODE_MAP[to]); });
    if (!open.length) open = n.edges;
    if (!T) return open;
    var ok = open.filter(function (to) {
      var e = ns.EDGE[id + '__' + to] || ns.EDGE[to + '__' + id], m = ns.NODE_MAP[to], here = n.laneRegions && n.laneRegions.indexOf(T) !== -1;
      if (e.kind !== 'air' && e.kind !== 'sea' || here) return true;
      if (n.laneRegions && e.kind === 'sea') return true;        // 海の上にいるときは先へ進める
      return (n.type === 'sky' || n.region !== T) && m.region !== T && (!m.laneRegions || m.laneRegions.indexOf(T) === -1);
    });
    return ok.length || n.type !== 'sky' ? ok : open;
  };

  // 物件駅リスト
  ns.STATIONS = ns.NODES.filter(function (n) {
    return n.type === 'station';
  });

  // 地図で見せる範囲（ふつうは全体。こどもモードでは本島のまわり）
  ns.VIEW = { x: 0, y: 0, w: ns.WORLD_WIDTH, h: ns.WORLD_HEIGHT };
  if (ns.KIDS) {
    var vx = ns.NODES.map(function (n) { return n.x; }), vy = ns.NODES.map(function (n) { return n.y; }), M0 = 700;
    ns.VIEW = { x: Math.min.apply(null, vx) - M0, y: Math.min.apply(null, vy) - M0 }; ns.VIEW.w = Math.max.apply(null, vx) + M0 - ns.VIEW.x; ns.VIEW.h = Math.max.apply(null, vy) + M0 - ns.VIEW.y;
  }

  // 全物件のマップ（ID検索用）
  ns.PROPERTY_MAP = {};
  ns.STATIONS.forEach(function (st) {
    st.properties.forEach(function (p) {
      p.stationId = st.id;
      p.stationName = st.name;
      ns.PROPERTY_MAP[p.id] = p;
    });
  });

  // カード定義（沖縄バス鉄オリジナル！）
  ns.CARDS = {
    kyuko: {
      id: 'kyuko',
      name: '急行バスカード',
      type: 'move',
      price: 2000,
      rarity: 1,
      icon: '🚌',
      diceCount: 2,
      desc: 'サイコロを2個振って一気に進める！基本の移動カード。'
    },
    tokkyu: {
      id: 'tokkyu',
      name: '特急バスカード',
      type: 'move',
      price: 5000,
      rarity: 2,
      icon: '🚍',
      diceCount: 3,
      desc: 'サイコロを3個振ってグングン進める！'
    },
    bus111: {
      id: 'bus111',
      name: '高速111番カード',
      type: 'move',
      price: 10000,
      rarity: 3,
      icon: '🛣️',
      diceCount: 4,
      desc: '那覇〜名護を結ぶ高速バス111番！サイコロ4個で爆走！'
    },
    yanbaru_exp: {
      id: 'yanbaru_exp',
      name: 'やんばる急走カード',
      type: 'move',
      price: 18000,
      rarity: 4,
      icon: '⚡',
      diceCount: 5,
      desc: '沖縄最強の急行バス！サイコロ5個で大移動できる！'
    },
    yuirail_13: {
      id: 'yuirail_13',
      name: 'ゆいレール指定券',
      type: 'choose_move',
      price: 4000,
      rarity: 2,
      icon: '🚝',
      minSteps: 1,
      maxSteps: 3,
      desc: '1〜3マスの好きな歩数を選んで確実に止まれる！ゴール狙いに最適！'
    },
    freepass: {
      id: 'freepass',
      name: 'ちゅらフリーパス',
      type: 'choose_move',
      price: 12000,
      rarity: 4,
      icon: '🎫',
      minSteps: 1,
      maxSteps: 6,
      desc: '1〜6マスの好きな歩数を選んでピタリ停車できる超便利カード！'
    },
    buttobi: {
      id: 'buttobi',
      name: 'ぶっ飛びバスカード',
      type: 'warp_random',
      price: 3000,
      rarity: 1,
      icon: '🌀',
      desc: '沖縄全島のどこかのバス停へランダムに大ワープ！（このターン終了）'
    },
    airport_shuttle: {
      id: 'airport_shuttle',
      name: '空港シャトルカード',
      type: 'warp_near_dest',
      price: 15000,
      rarity: 4,
      icon: '✈️',
      desc: '目的地のすぐ近く（1〜4マス圏内）へワープする超レアカード！'
    },
    route58_jam: {
      id: 'route58_jam',
      name: '国道58号渋滞カード',
      type: 'attack_skip',
      price: 5000,
      rarity: 2,
      icon: '🚦',
      desc: '選んだライバル1人を国道58号の大渋滞に巻き込み、1ターン休みにする！'
    },
    shisa_charm: {
      id: 'shisa_charm',
      name: 'シーサーのお守り',
      type: 'binbou_transfer',
      price: 8000,
      rarity: 3,
      icon: '🦁',
      desc: '自分についた貧乏神をライバルへ吹き飛ばす！持っているとキングキジムナーも1回防ぐ！'
    },
    uchina_discount: {
      id: 'uchina_discount',
      name: 'うちなー割カード',
      type: 'buff_discount',
      price: 6000,
      rarity: 3,
      icon: '🏷️',
      desc: '次に物件を買うとき、全物件がなんと半額になる！（使うと即サイコロへ）'
    },
    osusowake: {
      id: 'osusowake',
      name: 'ゆいまーるカード',
      type: 'steal_money',
      price: 7000,
      rarity: 3,
      icon: '💰',
      desc: '沖縄の助け合い精神「ゆいまーる」！一番お金持ちの社長から持ち金の15%をもらう！'
    },
    bonus_money: {
      id: 'bonus_money',
      name: '臨時ボーナスカード',
      type: 'gain_money',
      price: 3000,
      rarity: 1,
      icon: '🎁',
      desc: '観光客が急増！その場で臨時収入（1,500万円〜。景気がよいほど増える）をゲット！'
    },
    card_steal: {
      id: 'card_steal',
      name: 'カチャーシー奪取カード',
      type: 'steal_card',
      price: 6000,
      rarity: 2,
      icon: '🖐️',
      desc: '選んだライバルの手持ちカードを1枚ランダムに奪い取る！'
    },
    sky_ticket: {
      id: 'sky_ticket', name: '航空券カード', type: 'warp_choose', place: 'air', price: 9000, rarity: 3, icon: '🛫',
      desc: '好きな空港を選んで、ひとっ飛び！離島が目的地のときの切り札。（到着マスの効果あり）'
    },
    ferry_pass: {
      id: 'ferry_pass', name: '離島フェリー周遊券', type: 'warp_choose', place: 'port', price: 11000, rarity: 3, icon: '⛴️',
      desc: '好きな港を選んで船で直行！小さな離島にもピタリと着ける。（到着マスの効果あり）'
    },
    typhoon_call: {
      id: 'typhoon_call', name: '台風よびカード', type: 'typhoon_call', price: 7000, rarity: 3, icon: '🌀',
      desc: '選んだ地域に台風を呼ぶ！2か月間、その地域の船と飛行機がすべて欠航。ライバルを島に閉じこめろ！'
    },
    dubbing: {
      id: 'dubbing',
      name: 'ダビングカード',
      type: 'duplicate_card',
      price: 8000,
      rarity: 3,
      icon: '📋',
      desc: '自分の手持ちの別カード1枚をコピーして増やす！'
    }
  };

  // カード売り場ごとの品揃え
  ns.SHOP_INVENTORY = {
    shop_itoman: ['kyuko', 'tokkyu', 'yuirail_13', 'buttobi', 'route58_jam', 'uchina_discount'],
    shop_rycom: ['kyuko', 'tokkyu', 'ferry_pass', 'bus111', 'freepass', 'shisa_charm', 'osusowake', 'card_steal'],
    shop_nago: ['kyuko', 'sky_ticket', 'bus111', 'yanbaru_exp', 'airport_shuttle', 'shisa_charm', 'dubbing'],
    furuzamami: ['kyuko', 'tokkyu', 'ferry_pass', 'yuirail_13', 'shisa_charm', 'typhoon_call'],
    yukishio: ['tokkyu', 'bus111', 'sky_ticket', 'ferry_pass', 'freepass', 'osusowake'],
    yonehara: ['tokkyu', 'yanbaru_exp', 'sky_ticket', 'ferry_pass', 'airport_shuttle', 'typhoon_call'],
    p_yanbaru_cross: ['tokkyu', 'yanbaru_exp', 'freepass', 'airport_shuttle', 'uchina_discount', 'dubbing']
  };

  Object.keys(ns.SHOP_EXTRA).forEach(function (id) { ns.SHOP_INVENTORY[id] = ns.SHOP_EXTRA[id]; });

  // 通常カード駅・ナイスカード駅の抽選プール
  ns.CARD_POOL_NORMAL = [
    'kyuko', 'kyuko', 'kyuko',
    'tokkyu', 'tokkyu',
    'bus111',
    'yuirail_13', 'yuirail_13',
    'buttobi', 'buttobi',
    'route58_jam',
    'uchina_discount',
    'bonus_money', 'bonus_money',
    'card_steal', 'sky_ticket', 'ferry_pass', 'typhoon_call'
  ];

  ns.CARD_POOL_NICE = [
    'bus111', 'yanbaru_exp', 'yanbaru_exp',
    'freepass', 'freepass',
    'airport_shuttle', 'airport_shuttle', 'sky_ticket', 'ferry_pass',
    'shisa_charm', 'uchina_discount', 'osusowake', 'dubbing'
  ];

  // 月別の季節設定と沖縄ご当地イベント
  ns.MONTH_INFO = {
    4:  { season: '春', icon: '🌸', plusMul: 1.0, minusMul: 1.0, theme: '#f48fb1', note: '海開き！新年度スタート' },
    5:  { season: '春', icon: '🚣', plusMul: 1.2, minusMul: 1.0, theme: '#4fc3f7', note: '那覇ハーリー祭り開催！' },
    6:  { season: '梅雨', icon: '☔', plusMul: 0.8, minusMul: 1.25, theme: '#78909c', note: '沖縄の梅雨入り（赤マス注意）' },
    7:  { season: '夏', icon: '🌺', plusMul: 1.6, minusMul: 0.9, theme: '#ff7043', note: '夏本番！観光客急増で青マスUP！' },
    8:  { season: '夏', icon: '🥁', plusMul: 1.8, minusMul: 1.0, theme: '#ff5722', note: '全島エイサー＆台風シーズン！' },
    9:  { season: '秋', icon: '🌀', plusMul: 1.3, minusMul: 1.15, theme: '#5c6bc0', note: '台風接近注意報！備えあれば憂いなし' },
    10: { season: '秋', icon: '🪢', plusMul: 1.2, minusMul: 1.0, theme: '#ffa726', note: '那覇大綱挽まつり！' },
    11: { season: '秋', icon: '🌾', plusMul: 1.1, minusMul: 1.0, theme: '#8d6e63', note: '過ごしやすい沖縄の秋' },
    12: { season: '冬', icon: '🎄', plusMul: 1.0, minusMul: 1.2, theme: '#26a69a', note: '年末商戦！赤マスやや高め' },
    1:  { season: '冬', icon: '🌸', plusMul: 1.0, minusMul: 1.3, theme: '#ec407a', note: '日本一早い桜（今帰仁・名護）開花！' },
    2:  { season: '冬', icon: '⚾', plusMul: 1.2, minusMul: 1.1, theme: '#42a5f5', note: 'プロ野球沖縄キャンプ開幕！' },
    3:  { season: '春', icon: '📊', plusMul: 1.1, minusMul: 1.1, theme: '#ab47bc', note: '年度末！ターン終了後に決算発表！' }
  };

  // BFS最短距離テーブルを事前計算（目的地までの残りマス数・AI思考・貧乏神判定に使用）
  ns.DIST_MATRIX = {};
  ns.NODES.forEach(function (startNode) {
    var dist = {};
    dist[startNode.id] = 0;
    var queue = [startNode.id];
    var head = 0;
    while (head < queue.length) {
      var curr = queue[head++];
      var d = dist[curr];
      var edges = ns.NODE_MAP[curr].edges;
      for (var i = 0; i < edges.length; i++) {
        var nxt = edges[i];
        if (dist[nxt] === undefined) {
          dist[nxt] = d + 1;
          queue.push(nxt);
        }
      }
    }
    ns.DIST_MATRIX[startNode.id] = dist;
  });

  ns.getDistance = function (fromId, toId) {
    if (!ns.DIST_MATRIX[fromId]) return 999;
    var d = ns.DIST_MATRIX[fromId][toId];
    return d === undefined ? 999 : d;
  };
})(window.OkinawaBusTetsu);
