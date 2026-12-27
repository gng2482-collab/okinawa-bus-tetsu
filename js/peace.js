// 沖縄バス鉄 - 島の記憶のマス
// 買い物の対象にはしない。止まったら、BGMを止めて、しずかに読む。
// 読み終わったあとに「記憶のスタンプ」が1つたまり、カードや、友好都市への空の便が手に入る（説明の画面には、ごほうびを出さない）。
// 数字は下の src の資料で確かめたもの（2026年12月）。資料によって数がちがうものは、文の中でそう書いた。
(function (ns) {
  var P = ns.Game.prototype;
  // id: 絵, 読み, 場所, 文, 考えてみよう, 出典[名前, URL]
  ns.PEACE = {
    c_heiwa: { icon: 'ishiji', kana: 'へいわのいしじ', place: '糸満市摩文仁・平和祈念公園', title: '平和の礎',
      text: ['沖縄戦などで亡くなった人の名前が、海に向かって広がる黒い石に刻まれています。住民か軍人か、どの国の人かを問わず、同じように名前が並びます。', 'その数は<strong>24万2,659人</strong>（2026年6月23日現在）。戦後80年をすぎたいまも、新しい名前が毎年加えられています。', '1995年6月23日、「慰霊の日」に除幕されました。'],
      ask: '敵と味方に分かれていた人たちの名前が、同じ場所に並んでいるのは、なぜだと思いますか。', src: ['沖縄県「平和の礎」刻銘者数一覧', 'https://www.pref.okinawa.jp/heiwakichi/jinken/1008269/1008287/1008288/1008292.html'] },
    himeyuri: { icon: 'himeyuri', kana: 'ひめゆりのとう', place: '糸満市伊原', title: 'ひめゆりの塔',
      text: ['「塔」といっても高い建物ではなく、第三外科壕というガマのそばに立つ、小さな慰霊碑です。', '沖縄師範学校女子部と県立第一高等女学校の生徒と先生<strong>240人</strong>が、陸軍病院で負傷兵の看護にあたりました。そのうち<strong>136人</strong>が亡くなりました。', 'そのうち117人は、1945年6月18日に「解散命令」が出て、戦場のまん中に放り出されたあとに亡くなりました。'],
      ask: '生徒の多くは10代でした。いまの自分と同じ年ごろの人が戦場に行くことを、どう思いますか。', src: ['琉球新報 コラム（ひめゆり学徒隊の墓碑銘）', 'https://ryukyushimpo.jp/news/entry-1535732.html'] },
    pc_chibichiri: { icon: 'gama', kana: 'ちびちりがま・しむくがま', place: '読谷村波平', title: '生死を分けた二つのガマ',
      text: ['1945年4月1日、米軍は読谷の海岸に上陸しました。同じ波平の人たちが、二つの自然の洞くつ（ガマ）に分かれて避難していました。', '<strong>シムクガマ</strong>には約1,000人。ハワイから帰ってきていた2人が、米兵に「中に日本兵はいない」と話し、住民を説得しました。ここでは「集団自決」は起きず、多くの命が助かりました。', '<strong>チビチリガマ</strong>では翌2日、約140人のうち<strong>83人</strong>が「集団自決（強制集団死）」に追いこまれました。その約6割は18歳以下の子どもでした。'],
      ask: '「つかまったら殺される」と教えられていた人たち。正しい情報を知ることは、なぜ大切なのでしょう。', note: 'チビチリガマの中は、ご遺族の願いで立ち入ることができません。', src: ['総務省「読谷村における戦災の状況」', 'https://www.soumu.go.jp/main_sosiki/daijinkanbou/sensai/situation/state/okinawa_09.html'] },
    pc_kaigun: { icon: 'gama', kana: 'きゅうかいぐんしれいぶごう', place: '豊見城市・海軍壕公園', title: '旧海軍司令部壕',
      text: ['日本海軍がつるはしなどで丘の中に掘った、長さ約450mの地下の司令部です。約4,000人が入っていたとされ、いまは約300mが公開されています。', '司令官の大田實少将は、亡くなる前に海軍次官へ電報を打ちました。軍への報告ではなく、沖縄の人たちがどれほど苦しみ、協力したかを伝え、「後世特別の御高配を」と結ばれています。'],
      ask: '電報は「この先、沖縄の人たちに特別な心づかいを」と求めました。その願いは、かなえられたと思いますか。', src: ['那覇市「旧海軍司令部壕」（PDF）', 'https://www.city.naha.okinawa.jp/_res/projects/default_project/_page_/001/008/596/kyukaigungou.pdf'] },
    pc_tsushima: { icon: 'kinenkan', kana: 'つしままるきねんかん', place: '那覇市若狭', title: '対馬丸記念館',
      text: ['1944年8月22日、那覇から九州へ疎開する子どもたちを乗せた船「対馬丸」が、アメリカの潜水艦の魚雷で沈みました。', '名前が分かっているだけで<strong>1,484人</strong>が亡くなり、そのうち<strong>784人</strong>が学校の子どもたちでした（数は資料により少しちがいます）。', '助かった人は約280人。船が沈んだことは「かん口令」でかくされ、生き残った人は話すことを禁じられました。'],
      ask: '安全のための疎開が、なぜ危険な船旅になったのでしょう。話すことを止められた人は、どんな気持ちだったでしょう。', src: ['琉球新報「対馬丸事件から80年」', 'https://ryukyushimpo.jp/news/entry-3391374.html'] },
    c_shintoshin: { g: 'gusuku', icon: 'gusuku', kana: 'うらそえじょうあと・まえだこうち', place: '浦添市仲間', title: '浦添城跡（前田高地）',
      text: ['首里に都がうつる前、琉球の王さまがいたと伝わるグスクです。北側の崖には、王さまの墓<strong>「浦添ようどれ」</strong>があり、英祖王（えいそおう）と、浦添出身の尚寧王（しょうねいおう）がねむるといわれます。', '1945年の沖縄戦では、この丘は「前田高地」とよばれる激しい戦いの場になりました。米軍は切り立った崖を「ハクソー・リッジ（のこぎりの崖）」とよびました。', '当時の浦添村では、住民9,217人のうち<strong>4,112人</strong>が亡くなりました。いまは石垣の一部が復元されています。'],
      ask: '王さまの城と、戦いの場。同じ丘に残る二つの歴史から、何を感じますか。', src: ['浦添市の平和学習資料（PDF）', 'https://www.city.urasoe.lg.jp/doc/609e75063d59ae2434bfddb4/file_contents/002-003.pdf'] },
    pc_miyamori: { icon: 'zuru', kana: 'みやもりしょうがっこう', place: 'うるま市石川', title: '宮森小学校 米軍機墜落事故',
      text: ['戦争が終わって14年。1959年6月30日の午前、嘉手納基地の米軍ジェット機が、家なみと宮森小学校に落ちました。ミルク給食の時間でした。', '児童12人をふくむ<strong>18人</strong>が亡くなり、<strong>210人</strong>が重軽傷を負いました（後遺症でのちに亡くなった1人をふくみます）。パイロットは脱出して無事でした。', '米軍は「避けられない事故」と発表しましたが、のちに整備のミスが大きな原因だったことが分かりました。'],
      ask: '戦争が終わったあとも、沖縄の暮らしのとなりには何がありましたか。いまはどうでしょう。', src: ['琉球新報「石川・宮森小 米軍機墜落」', 'https://ryukyushimpo.jp/special/miyamori630.html'] },
    pc_airakuen: { icon: 'yuri', kana: 'おきなわあいらくえん', place: '名護市済井出・屋我地島', title: '沖縄愛楽園',
      text: ['ハンセン病の人たちの療養所です。青木恵哉さんたちが苦労して開いた土地に、1938年にできました。', '国の決まりで、入った人は外へ出ることも許されず、家族とも引きはなされました。沖縄戦では空襲と砲撃で建物が破壊され、栄養失調や病気で多くの人が亡くなりました。', 'とじこめる決まり（らい予防法）がなくなったのは、1996年のことです。'],
      ask: '病気を理由に人を遠ざけたことは、昔だけの話でしょうか。', src: ['琉球新報「沖縄愛楽園」', 'https://ryukyushimpo.jp/news/entry-832106.html'] },
    pc_tokashiki: { icon: 'ishibumi', kana: 'しらたまのとう', place: '渡嘉敷村', title: '白玉之塔',
      text: ['1945年3月27日、米軍が渡嘉敷島に上陸しました。住民は日本軍の命令で、島の北の山に集められました。', '行き場をなくした人たちは28日、「集団自決（強制集団死）」に追いこまれ、<strong>約330人</strong>が亡くなりました。', '村では毎年3月28日、白玉之塔で慰霊祭が開かれます。'],
      ask: '「集団自決」には「強制集団死」という言い方もあります。二つの言葉は、どうちがうでしょう。', src: ['琉球新報「沖縄の地上戦開始」', 'https://ryukyushimpo.jp/news/national/entry-4091780.html'] },
    pc_yaeyama: { icon: 'kinenkan', kana: 'やえやまへいわきねんかん', place: '石垣市新栄町', title: '八重山平和祈念館と戦争マラリア',
      text: ['八重山では大きな地上戦はありませんでした。けれども日本軍の命令で、住民はマラリアの流行する山の中などへ移され、次々と病気になりました。', 'これが<strong>「戦争マラリア」</strong>です。約1万6,800人がかかり、<strong>3,647人</strong>が亡くなりました。八重山の人の5人に1人にあたります。', '館では、その記録と証言を伝えています。'],
      ask: 'たまや爆弾ではなく、病気や飢えで亡くなることも、戦争の被害です。ほかにどんな被害があるでしょう。', src: ['総務省「石垣市における戦災の状況」', 'https://www.soumu.go.jp/main_sosiki/daijinkanbou/sensai/situation/state/okinawa_13.html'] },
    // ---------- グスク（城跡） ----------
    shuri: { g: 'gusuku', icon: 'shurijo', kana: 'しゅりじょう', place: '那覇市首里', title: '首里城',
      text: ['約450年続いた琉球王国の中心。王さまの住まいであり、政治や祭りの場でもありました。朱色の正殿は、中国と日本の建て方をあわせた、琉球だけの形です。', '沖縄戦（地下に日本軍の司令部壕がありました）で焼け落ち、1992年に復元されましたが、2019年の火事で正殿などがまた失われました。力を合わせて、復元が進められてきました。', 'すぐそばの<strong>園比屋武御嶽（そのひゃんうたき）の石門</strong>は、王さまが旅に出るとき、道中の無事を祈った場所です。'],
      ask: '何度失われても、もう一度建てようとするのは、なぜでしょう。', src: ['国土交通省 多言語解説「首里城及び琉球王国の概要」', 'https://www.mlit.go.jp/tagengo-db/R2-00479.html'] },
    nakijin: { g: 'gusuku', icon: 'gusuku', kana: 'なきじんじょうあと', place: '今帰仁村', title: '今帰仁城跡',
      text: ['沖縄が三つの国（北山・中山・南山）に分かれていたころの、<strong>北山王</strong>の城です。竜のようにうねる石垣が、約1.5km続きます。', '1416年、中山の尚巴志（しょうはし）にほろぼされました。その力は、与論島や沖永良部島までおよんでいたとされます。', '日本の城とちがい、天守閣（てんしゅかく）はありません。曲線の石垣が、グスクの特ちょうです。'],
      ask: 'まっすぐではなく、曲がった石垣にすると、どんなよいことがあるでしょう。', src: ['琉球新報「与論城跡 国史跡へ」', 'https://ryukyushimpo.jp/news/entry-3785628.html'] },
    zakimi: { g: 'gusuku', icon: 'gusuku', kana: 'ざきみじょうあと', place: '読谷村座喜味', title: '座喜味城跡',
      text: ['築城の名人といわれた武将、<strong>護佐丸（ごさまる）</strong>が、15世紀のはじめに築きました。', '分厚い石垣が、なめらかな曲線をえがきます。アーチの門にはくさび形の石がはめられ、とても古い造りです。', '沖縄戦のころは日本軍の陣地に、戦後は米軍のレーダー基地になりました。いまは世界遺産です。'],
      ask: '同じ場所が、城、陣地、基地、世界遺産と変わってきました。次の500年は、どうなっていてほしいですか。', src: ['文化遺産オンライン「座喜味城跡」', 'https://online.bunka.go.jp/db/heritages/detail/173575'] },
    katsuren: { g: 'gusuku', icon: 'gusuku', kana: 'かつれんじょうあと', place: 'うるま市勝連', title: '勝連城跡',
      text: ['海外との貿易で栄えた、<strong>阿麻和利（あまわり）</strong>の城です。1458年、首里の王府軍に敗れました。', '2016年、ここから<strong>ローマ帝国</strong>とオスマン帝国の銅貨が見つかりました。日本の遺跡では、はじめてのことです。', '遠いヨーロッパのお金が、アジアの海をいくつもわたって、この丘にたどり着いたと考えられています。'],
      ask: 'ローマのコインは、だれの手をわたって沖縄まで来たのでしょう。想像してみよう。', src: ['琉球新報「勝連城からローマ銅貨」', 'https://ryukyushimpo.jp/news/entry-364707.html'] },
    nakagusuku: { g: 'gusuku', icon: 'gusuku', kana: 'なかぐすくじょうあと', place: '中城村・北中城村', title: '中城城跡',
      text: ['護佐丸が座喜味城から移ってきて、広げた城です。3種類の石の積み方が見られ、昔のすがたがよく残っています。', '1853年、アメリカの<strong>ペリー</strong>の探検隊がここを訪れ、アーチの門などを記録しました。黒船が浦賀へ行く、少し前のことです。'],
      ask: 'ペリーは、なぜ日本へ行く前に琉球へ寄ったのでしょう。', src: ['琉球新報 コラム（中城ハンタ道とペリー探検隊）', 'https://ryukyushimpo.jp/column/prentry-235108.html'] },
    tamagusuku: { g: 'gusuku', icon: 'gusuku', kana: 'たまぐすくじょうあと', place: '南城市玉城', title: '玉城城跡',
      text: ['琉球の歴史書に、国づくりの神<strong>アマミキヨ</strong>が築いたと伝えられる、とても古いグスクです。', '自然の岩をくりぬいた門は、夏至（げし）の朝日がまっすぐさしこむ向きにあいています。', '石垣の多くは、戦後、米軍基地を造るために運び出されてしまいました。'],
      ask: '夏至の太陽に門を向けたのは、どんな願いからだったのでしょう。', src: ['サライ「玉城城跡」', 'https://serai.jp/tour/142368'] },
    kume_gushikawa: { g: 'gusuku', icon: 'gusuku', kana: 'ぐしかわじょうあと', place: '久米島町', title: '具志川城跡（久米島）',
      text: ['海に突き出た断崖の上に、石垣が残っています。久米島の按司（あじ＝その土地を治めた人）の城でした。', '中国の青磁などの焼き物がたくさん見つかっていて、この小さな島も、海の貿易とつながっていたことが分かります。'],
      ask: '敵から守りやすいこの場所。くらすには、どんなことがたいへんだったでしょう。', src: ['文化遺産オンライン（久米島町の文化財）', 'https://online.bunka.go.jp/heritages/region/47'] },
    gs_yoron: { g: 'gusuku', icon: 'gusuku', kana: 'よろんじょうあと', place: '鹿児島県与論町', title: '与論城跡（与論島）',
      text: ['鹿児島県の与論島にある、いちばん北の大きな<strong>琉球式グスク</strong>です。14世紀の前半から中ごろに築かれたとされます。', 'ここが北山王の力のおよぶ所だったころの城で、2024年に国の史跡にする答申が出ました。', '県の境はあっても、石垣の曲線は同じ。奄美と沖縄が、ひとつの文化でつながっていたしるしです。'],
      ask: '県のちがいと、文化のつながり。どちらも本当です。ほかにも例をさがしてみよう。', src: ['琉球新報「与論城跡 国史跡へ」', 'https://ryukyushimpo.jp/news/entry-3785628.html'] },
    // ---------- 御嶽（うたき） ----------
    sefa_utaki: { g: 'gusuku', icon: 'utaki', kana: 'せーふぁうたき', place: '南城市知念', title: '斎場御嶽',
      text: ['琉球王国で、いちばん位の高い祈りの場所です。国の最高の神女<strong>聞得大君（きこえおおきみ）</strong>が、ここでその位につく儀式を行いました。', '御嶽（うたき）は、森や岩、泉そのものが祈りの場所です。鳥居や社殿はありません。二つの大岩がもたれ合う三庫理（さんぐーい）から、かつては久高島をおがみました。', '琉球では、祈りの中心は女性でした。'],
      ask: '建物がないのに、なぜここが特別な場所だと伝わってきたのでしょう。', note: '訪ねるときは、しずかに。石や木を持ち帰らず、祈っている人の写真をとらないようにしましょう。', src: ['国土交通省 多言語解説（沖縄の聖地）', 'https://www.mlit.go.jp/tagengo-db/common/001553900.pdf'] },
    kudaka: { g: 'gusuku', icon: 'kuba', kana: 'くだかじま', place: '南城市・久高島', title: '神の島 久高島',
      text: ['国づくりの神アマミキヨが、はじめに降り立ったと伝えられる島です。', '島の女性が神女になる祭り「イザイホー」は、12年に一度、うま年に行われてきましたが、1978年が最後になっています。', '島でいちばん大切な<strong>フボー（クボー）御嶽</strong>には、だれも入ることができません。'],
      ask: '「見せない」「入らない」と決めて守ることには、どんな意味があるでしょう。', src: ['琉球新報（久高島の聖域）', 'https://ryukyushimpo.jp/news/entry-1023103.html'] },
    hamahiga: { g: 'gusuku', icon: 'utaki', kana: 'はまひがじま シルミチュー', place: 'うるま市勝連', title: '浜比嘉島 シルミチュー',
      text: ['アマミキヨ（この島ではアマミチュー）とシルミチューの二人の神が、くらしたと伝えられる洞くつです。子どもをさずかる願いの場所としても大切にされています。', '昔から、正月には島のノロ（神女）が中心になって、祈りがささげられてきました。'],
      ask: 'あなたの住む町にも、国や村のはじまりの話がありますか。', src: ['観光スポット情報「ニッポン旅マガジン」', 'https://tabi-mag.jp/on0267/'] },
    daiseki: { g: 'gusuku', icon: 'utaki', kana: 'あすむいうたき', place: '国頭村辺戸', title: '安須森御嶽（あすむい）',
      text: ['本島の北のはし、するどくとがった岩山の聖地です。琉球王国の歴史書『中山世鑑（ちゅうざんせいかん）』に、アマミキヨが<strong>いちばん最初につくった御嶽</strong>と書かれています。', 'いまも祈りをささげる場所が40以上あるとされます。'],
      ask: '山や岩に神さまがいると感じるのは、どんなときでしょう。', src: ['国土交通省 多言語解説（辺戸岬）', 'https://www.mlit.go.jp/tagengo-db/R1-03018.html'] },
    hirara: { g: 'gusuku', icon: 'utaki', kana: 'はりみずうたき（ぴゃるみずうたき）', place: '宮古島市平良', title: '漲水御嶽',
      text: ['宮古島をつくった二人の神、古意角（こいつの）と姑依玉（こいたま）がまつられています。', '大蛇に化けた神と島のむすめの間に生まれた三人の子が、島の守り神になったという話も伝わります。', '宮古には宮古の、八重山には八重山の、島のはじまりの話があります。'],
      ask: '「沖縄」とひとまとめにされがちですが、島ごとに何がちがうでしょう。', src: ['ニッポン旅マガジン「漲水御嶽」', 'https://tabi-mag.jp/on0082/'] },
    // ---------- 戦後と、いま ----------
    yara: { g: 'now', icon: 'hikoki', kana: 'かでなひこうじょう', place: '嘉手納町・沖縄市・北谷町', title: '嘉手納飛行場',
      text: ['約3,700mの滑走路が2本ある、極東で最大級の米空軍基地です。広さは約1,986ヘクタール。', '嘉手納町は、町の土地の<strong>82%</strong>が米軍基地です。残りの18%ほどの土地に、町の人がくらしています。', '道の駅かでなの展望台からは、飛行機が飛び立つようすが見えます。基地で働く人もいれば、騒音に苦しみ、裁判で飛行の差し止めを求めてきた人もいます。'],
      ask: 'もし自分の町の8割が使えなかったら、くらしはどう変わるでしょう。', src: ['沖縄県「沖縄の米軍及び自衛隊基地（統計資料集）」令和8年', 'https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/039/499/r8_okinawa_kichi_toukeisiryousyu1.pdf'] },
    futenma: { g: 'now', icon: 'hikoki', kana: 'ふてんまひこうじょう・へのこ', place: '宜野湾市・名護市', title: '普天間飛行場と辺野古の海',
      text: ['宜野湾市のまん中にある米海兵隊の飛行場です。市の面積の約4分の1をしめ、まわりを住宅や学校がかこんでいます。2004年8月13日には、となりの沖縄国際大学に米軍のヘリコプターが墜落しました。', '1996年に日本とアメリカは「返す」ことで合意しましたが、代わりの施設を名護市辺野古につくることが条件とされ、いまも返っていません。辺野古では、サンゴや、天然記念物のジュゴンが確認されてきた海の埋め立てが進められています。', '2019年2月24日の県民投票では、埋め立てに<strong>「反対」が約72%</strong>、「賛成」が19%、「どちらでもない」が9%でした（投票率は約52%）。政府は「普天間の危険をなくす、ただ一つの方法」とし、県は反対してきました。地元にも、さまざまな意見があります。'],
      ask: '賛成の人、反対の人、迷っている人。それぞれの理由を調べて、くらべてみよう。', src: ['防衛省「普天間飛行場代替施設について」', 'https://www.mod.go.jp/j/approach/zaibeigun/frf/'], src2: ['琉球新報「県民投票 反対72%」', 'https://ryukyushimpo.jp/news/entry-880357.html'] },
    koza: { g: 'now', icon: 'eisa', kana: 'こざぼうどう', place: '沖縄市', title: 'コザ騒動（暴動）',
      text: ['アメリカに治められていた時代、米軍の事件や事故が起きても、沖縄の人には裁く権利がありませんでした。', '1970年12月20日の未明、米兵の車が人をはねた事故をきっかけに、集まった人びとの怒りが爆発。米軍関係の車<strong>75台</strong>（80台以上とする資料もあります）が焼かれました。', 'その少し前、糸満で女性をひいて死なせた米兵が、無罪になったばかりでした。'],
      ask: '話を聞いてもらえないとき、人はどんな方法で気持ちを伝えられるでしょう。', src: ['琉球新報「基地の街を包んだ怒りの炎」', 'https://ryukyushimpo.jp/special/kozariot1970.html'] },
    makishi: { g: 'now', icon: 'shisa', kana: 'こくさいどおり・きせきのいちマイル', place: '那覇市', title: '国際通りと、基地の島のいま',
      text: ['焼け野原から、めざましい速さで立ち直ったこの通りは「奇跡の1マイル」とよばれました。', 'いまも、国土の約0.6%の沖縄県に、日本の米軍専用施設の面積の<strong>約70%</strong>が集まっています。本島では、土地の約15%が米軍基地です。', '地図でうすいもも色にぬられた所が、米軍の施設です。'],
      ask: '地図のもも色の所をたどってみよう。道は、どうなっていますか。', src: ['沖縄県「沖縄の米軍及び自衛隊基地（統計資料集）」令和8年', 'https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/039/499/r8_okinawa_kichi_toukeisiryousyu1.pdf'] },
    euglena: { g: 'now', icon: 'bus', kana: 'ナナサンマル', place: '石垣市', title: '730（ナナサンマル）',
      text: ['沖縄が日本に復帰したのは、1972年5月15日。けれども車は、そのあとも6年間、アメリカ式の右側通行のままでした。', '<strong>1978年7月30日</strong>の朝6時、県内の道路がいっせいに左側通行へ変わりました。バスも、ドアの位置が反対の新しい車に入れかわりました。', '石垣島の「730交差点」には、その記念碑が立っています。'],
      ask: '一晩で道の決まりを反対にする。どんな準備がいると思いますか。', src: ['JAF Mate「沖縄730で何があったのか」', 'https://jafmate.jp/essay/road_trivia_20240725.html'] },
    pc_amami: { g: 'now', icon: 'ishibumi', kana: 'あまみのふっき・おがみやま', place: '鹿児島県奄美市名瀬', title: '奄美の日本復帰',
      text: ['奄美群島も、1946年から日本と切りはなされ、アメリカに治められました。', '復帰を求める署名には、わずか3か月で、14歳以上の<strong>99.8%</strong>が名前を書きました。人びとは断食をして祈ったともいわれます。', '<strong>1953年12月25日</strong>、奄美は沖縄より19年早く日本へ復帰しました。1609年まで、奄美は琉球王国の一部でした。'],
      ask: '奄美が先に復帰した日、沖縄の人たちは、どんな気持ちだったでしょう。', src: ['鹿児島県 大島教育事務所の資料（PDF）', 'https://www.pref.kagoshima.jp/aa02/kyoiku/jimusho/oshima/documents/19072_20250611110040-1.pdf'] }
  };
  if (ns.KIDS) ns.kidsPeace(ns.PEACE);
  Object.keys(ns.PEACE).forEach(function (id) { ns.PEACE[id].g = ns.PEACE[id].g || (/miyamori|airakuen/.test(id) ? 'now' : 'war'); });
  // 一覧に並べる順。グスクは首里城を先頭に、離島の城（久米島・与論島）は並べて置く
  var ORDER = ['shuri', 'c_shintoshin', 'nakagusuku', 'katsuren', 'zakimi', 'nakijin', 'tamagusuku', 'kume_gushikawa', 'gs_yoron', 'sefa_utaki', 'kudaka', 'hamahiga', 'daiseki', 'hirara',
    'makishi', 'koza', 'yara', 'futenma', 'pc_miyamori', 'pc_airakuen', 'euglena', 'pc_amami'];
  var at = function (id) { var i = ORDER.indexOf(id); return i < 0 ? 99 : i; };
  ns.MEM_IDS = ns.PEACE_NODES.concat(ns.MEMORY_STATIONS).filter(function (id) { return ns.PEACE[id] && ns.NODE_MAP[id]; }).map(function (id, i) { return [id, at(id), i]; }).sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; }).map(function (a) { return a[0]; });
  var GROUPS = [['gusuku', 'グスクと御嶽めぐり', 'gusuku'], ['now', '戦後と、いま', 'cho'], ['war', '沖縄戦', 'gama']];

  function page(d) {
    return '<div class="peace-head">' + ns.icon(d.icon, 96) + '<div><div class="peace-place">' + d.place + '</div><h2>' + d.title + '</h2><div class="peace-kana">' + d.kana + '</div></div></div>' +
      '<div class="peace-text">' + d.text.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
      '<div class="peace-ask"><strong>考えてみよう</strong><p>' + d.ask + '</p></div>' + (d.note ? '<p class="peace-note">' + d.note + '</p>' : '') +
      '<p class="peace-src">出典：' + [d.src, d.src2].filter(Boolean).map(function (r) { return '<a href="' + encodeURI(r[1]) + '" target="_blank" rel="noopener noreferrer">' + r[0] + '</a>'; }).join('、') + '</p>';
  }
  P._peacePanel = function (html, label) {
    var self = this;
    return new Promise(function (resolve) {
      self._showRawModal('<div class="peace">' + html + '</div><div class="modal-footer"><button class="btn-primary btn-peace" id="btn-peace">' + (label || '閉じる') + '</button></div>');
      self._peaceClose(function () { self._closeModal(); resolve(); });
    });
  };

  // 右上の×と、Esc キーでも閉じられるようにする
  P._peaceClose = function (fn) {
    var box = this.el.modalBox, x = document.createElement('button'), done = false, pc = box.querySelector('.peace');
    var go = function () { if (done) return; done = true; window.removeEventListener('keydown', key, true); fn(); };
    var key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); go(); } };
    if (pc) pc.scrollTop = 0;
    x.type = 'button'; x.className = 'peace-x'; x.textContent = '×'; x.setAttribute('aria-label', '閉じる');
    x.addEventListener('click', go);
    box.appendChild(x);
    document.getElementById('btn-peace').addEventListener('click', go);
    window.addEventListener('keydown', key, true);
  };

  // マスに止まったとき
  P._peace = async function (p, node) {
    var d = ns.PEACE[node.id];
    if (!d) return;
    var first = !(p.peace && p.peace[node.id]);
    (p.peace = p.peace || {})[node.id] = 1;
    this.addLog('🦋 ' + p.name + 'は【' + node.name + (d.g === 'war' ? '】で手を合わせた' : '】を訪ねた'), 'info');
    this.renderer.addFloatingText(node.x, node.y, '🦋 ' + d.title, '#ffffff');
    if (!p.isHuman) { await this._delay(900); if (first) await this._peaceReward(p, node.id); return; }
    // 前に読んだ所では、画面を止めない（スタンプだけ押す）
    if ((this._getRec().peace || {})[node.id]) {
      this.showToast('📔 ' + d.title + '（「島の記憶」で、いつでも読み直せます）');
      if (first) await this._peaceReward(p, node.id);
      return;
    }
    this._rec({ peace: node.id });
    var on = ns.sound.bgmEnabled && d.g === 'war';
    if (on) ns.sound.stopBgm();
    await this._peacePanel(page(d), 'つづける');
    if (first) await this._peaceReward(p, node.id);
    if (on) this._bgm();
    this.updateHUD();
  };

  // ---------- 記憶のスタンプ ----------
  function count(p) { return Object.keys(p.peace || {}).filter(function (id) { return ns.PEACE[id]; }).length; }
  function doneGroup(p, g) { var l = ns.MEM_IDS.filter(function (id) { return ns.PEACE[id].g === g; }); return l.every(function (id) { return p.peace[id]; }); }
  ns.peaceCountOf = count;
  var OPEN = { 3: ['ab_fuzhou'], 6: ['ab_honolulu'], 10: ['ab_saopaulo', 'ab_colonia'] };
  function names(l) { return l.map(function (id) { return ns.NODE_MAP[id].shortName; }).join('・'); }
  P._peaceReward = async function (p, id0) {
    var c = count(p), open = OPEN[c], lines = [], all = c === ns.MEM_IDS.length, gr = id0 && doneGroup(p, ns.PEACE[id0].g) && GROUPS.filter(function (g) { return g[0] === ns.PEACE[id0].g; })[0];
    ns.peaceCount = c;
    if (open) open.forEach(function (o) { this._openRoute(ns.NODE_MAP[o].region, true); }, this);
    this._syncRoutes();
    if (open) lines.push('✈️ 沖縄とつながる街、<strong>' + names(open) + '</strong>への空の便が開きました。那覇空港の「乗り物」ボタンから、直行便に乗れます。');
    if (c % 2 === 0 || all) {
      if (p.cards.length < 8) { var id = ns.CARD_POOL_NICE[Math.floor(Math.random() * ns.CARD_POOL_NICE.length)]; p.cards.push(id); lines.push(ns.CARDS[id].icon + ' 【' + ns.CARDS[id].name + '】を受け取りました。'); }
      else { p.gauge = 6; lines.push('カードがいっぱいなので、かわりに⚡必殺技ゲージが満タンになりました。'); }
    }
    if (gr) { p.gauge = 6; p.guard = Math.max(p.guard || 0, 4); lines.push('🎖️ <strong>「' + gr[1] + '」をすべてめぐりました！</strong> ⚡必殺技ゲージが満タンになり、4ターンのあいだ、いたずらから守られます。'); this.addLog('🎖️ ' + p.name + 'が「' + gr[1] + '」を達成！', 'goal'); }
    if (all) lines.push('🦋 すべてをめぐり、<strong>平和の親善大使</strong>になりました。');
    this.addLog('🦋 ' + p.name + 'の記憶のスタンプが' + c + 'つに' + (open ? '。' + names(open) + 'への空の便が開いた！' : ''), open || all ? 'good' : 'info');
    this.updateHUD();
    if (!p.isHuman) return;
    // 大きなごほうびのときだけ画面を出す。あとは、短い知らせですませる
    if (!open && !gr && !all) { this.showToast('📔 記憶のスタンプ ' + c + 'つ' + (lines.length ? '。' + lines[0].replace(/<[^>]+>/g, '') : '')); return; }
    await this._peacePanel('<div class="peace-head">' + ns.icon('cho', 72) + '<div><h2>記憶のスタンプ　' + c + ' / ' + ns.MEM_IDS.length + '</h2></div></div><div class="peace-text">' + lines.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>', 'つづける');
  };
  // ミッション欄の1行
  P._peaceRow = function (p) {
    var c = count(p), next = Object.keys(OPEN).map(Number).filter(function (n) { return n > c; })[0];
    return '<div class="ms-row">' + ns.icon('cho', 20) + ' 島の記憶 <strong>' + c + '</strong> / ' + ns.MEM_IDS.length + (next ? '<br><small>あと' + (next - c) + 'つで ' + names(OPEN[next]) + 'への空の便</small>' : '') + '</div>';
  };
  // まだ読んでいない島の記憶のマスには、目があまっていても止まれる
  P._peaceStops = function (path, left, reach) {
    var p = this.state.players[this.state.currentPlayerIndex], from = path[path.length - 1], seen = {}, q = [[from, []]], out = [];
    if (p.trip) return;
    path.forEach(function (id) { seen[id] = 1; });
    while (q.length) {
      var a = q.shift(), n = ns.NODE_MAP[a[0]];
      if (ns.PEACE[n.id] && !(p.peace && p.peace[n.id]) && (a[1].length || path.length > 1) ) { if (!reach[n.id]) reach[n.id] = a[1]; out.push(n.id); }
      if (a[1].length < left) ns.openEdges(a[0]).forEach(function (to) { if (!seen[to]) { seen[to] = 1; q.push([to, a[1].concat(to)]); } });
    }
    if (this.moveSession && this.moveSession.reachable === reach) this.moveSession.stops = out;
  };
  var turn0 = P._turnStart;
  P._turnStart = function (p) { ns.peaceCount = count(p); this._syncRoutes(); return turn0.call(this, p); };

  // 6月23日「慰霊の日」。1回のプレイで1回だけ、画面で伝える
  P._ireiNoHi = async function () {
    if ((this.state.done || {}).irei) return;
    this.addLog('🌺 6月23日は慰霊の日。沖縄戦で亡くなった人をしのび、正午に黙とうをささげます', 'info');
    if (this._skipCom) return;      // 早送り中で見せられなかったときは、次の年に見せる
    this._once('irei');
    if (!this.state.players.some(function (p) { return p.isHuman; })) return;
    var on = ns.sound.bgmEnabled;
    if (on) ns.sound.stopBgm();
    await this._peacePanel('<div class="peace-head">' + ns.icon('ishiji', 96) + '<div><div class="peace-place">6月23日</div><h2>慰霊の日</h2><div class="peace-kana">いれいのひ</div></div></div><div class="peace-text"><p>1945年の沖縄戦では、住民をふくむ20万人をこえる人が亡くなりました。6月23日は、沖縄県の「慰霊の日」。学校や役所は休みになり、正午に黙とうをささげます。</p></div><p class="peace-src">出典：<a href="https://www.pref.okinawa.jp/heiwakichi/jinken/1008269/1008287/1008288/1008294.html" target="_blank" rel="noopener noreferrer">沖縄県「平和の礎」事業の経過</a></p>', 'つづける');
    if (on) this._bgm();
  };

  // タイトル画面とミッション欄から開く「島の記憶」のまとめ
  P.openPeaceBook = function () {
    if (this.state && this.el.modalBackdrop.classList.contains('open')) return;
    var self = this, seen = this._getRec().peace || {};
    var row = function (k, d) { return '<button class="peace-item" data-peace="' + k + '">' + ns.icon(d.icon, 52) + '<div class="pi-text"><strong>' + d.title + '</strong><small>' + d.place + '</small></div>' + (seen[k] ? '<em>読んだ</em>' : '') + '</button>'; };
    this._showRawModal('<div class="peace"><div class="peace-head">' + ns.icon('cho', 84) + '<div><h2>島の記憶</h2><div class="peace-kana">沖縄と奄美の、歴史といまを伝える' + ns.MEM_IDS.length + 'か所</div></div></div>' +
      GROUPS.map(function (g) { return '<h3 class="peace-group">' + ns.icon(g[2], 34) + g[1] + '</h3><div class="peace-list">' + ns.MEM_IDS.filter(function (id) { return ns.PEACE[id].g === g[0]; }).map(function (id) { return row(id, ns.PEACE[id]); }).join('') + '</div>'; }).join('') +
      '<p class="peace-note">数字は2026年12月に、行政や報道機関の資料で確かめたものです。資料によってちがうことがあります。学習で使うときは、各館や自治体の最新の資料もあわせて確かめてください。米軍施設のおおよその範囲：© OpenStreetMap contributors。</p></div><div class="modal-footer"><button class="btn-primary btn-peace" id="btn-peace">とじて、もどる</button></div>');
    this._peaceClose(function () { self._closeModal(); });
    this.el.modalBox.querySelectorAll('[data-peace]').forEach(function (b) {
      b.addEventListener('click', function () { var k = b.dataset.peace; self._rec({ peace: k }); self._peacePanel(page(ns.PEACE[k]), '一覧にもどる').then(function () { self.openPeaceBook(); }); });
    });
  };

  window.addEventListener('DOMContentLoaded', function () {
    var g = ns.game;
    ['btn-peace-title', 'btn-peace-side'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener('click', function () { g.openPeaceBook(); });
    });
  });
})(window.OkinawaBusTetsu);
