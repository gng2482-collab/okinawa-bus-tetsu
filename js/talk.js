// 沖縄バス鉄 - 社長たちの性格とセリフ・かけあい
(function (ns) {
  var P = ns.Game.prototype;
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // 性格：一人称・語尾・好きなもの・苦手なものをそろえて、だれのセリフか分かるようにする
  [
    { type: '熱血！ 島の守り神', call: 'オレ様', like: '屋根の上・一番・まっすぐな勝負', hate: '水・ずる', bio: '「ガオー！」が口ぐせの熱血社長。すぐ燃えて、すぐ落ちこむ。クイナを勝手にライバルと決めている。' },
    { type: 'せっかちスピードスター', call: 'アタシ', like: '近道・新しいもの・競走', hate: '待つこと・高い所', bio: '飛べない鳥だけど足は島いちばん。口も早い。負けずぎらいで、シーサーをからかうのが好き。' },
    { type: 'のんびり食いしんぼう', call: 'ぼく', like: 'ごはん・昼寝・大きいこと', hate: '小エビの値上がり', bio: 'なにを見てもおいしそうに見える大物。おっとりしているのに、お金のにおいには鋭い。' },
    { type: '物知りおじい', call: 'ワシ', like: '昔話・貯金・温泉', hate: '急かされること', bio: '自称300さい。むかし話が長い。のろのろ見えて、最後にはちゃっかり上にいる。' }
  ].forEach(function (c, i) { Object.keys(c).forEach(function (k) { ns.CHARACTERS[i][k] = c[k]; }); });

  // {t}=相手の名前 {d}=目的地 {n}=いまいる所
  var LINES = [
    { // 0 シーサー：熱血
      turn: ['ガオー！ オレ様の番だ！', '道をあけろ！ 守り神のお通りだ！', '今日も島の平和と売上を守る！', '燃えてきたぞ、ガオー！', '{d}まで、まっすぐ行くぞ！', '屋根の上から作戦は立ててきた！'],
      near: ['{d}はもう目の前だ！ ガオー！', 'においがする… ゴールのにおいだ！', 'ここで決めなきゃ、守り神の名がすたる！'], far: ['遠い！ だが燃える！', '千里の道もガオーから！'],
      top: ['王者の貫禄だな、ガオー！', 'いちばん高い所はオレ様の定位置だ！', '見おろす景色はいいもんだ！'], last: ['最下位だと！？ ここから逆転だ！', 'ピンチほど燃えるのがオレ様だ！', 'まだだ、まだ終わらんぞ！'], poor: ['さ、財布が… ガオ…ン…', '守り神が借金とは… 屋根に帰りたい'],
      goal: ['見たかー！ 守り神の力！ ガオーー！！', '一番乗りはオレ様だ！ ガオー！', '島じゅうに響け、勝利の雄たけび！'], goalLose: ['ぐぬぬ… 次はオレ様だ！', 'くやしい！ 屋根の上で反省会だ！', '{t}め… やるじゃないか'], nextNear: ['よし、近いぞ！ もらった！', '運もオレ様の味方だ！'], nextFar: ['と、遠すぎるだろう！？', '走って行けというのか！ ガオ！'],
      plus: ['縁起がいい！', 'これも日ごろの行いだ！', '守り神への おさいせんだな！'], minus: ['ガーン…！', '守り神の財布が守れなかった…', 'なんの、かすり傷だ！（涙）'], buy: ['ここは我が縄張りだ！', 'オレ様が守ってやろう！', '屋根にシーサーをのせておけ！'], mono: ['町ごとオレ様の縄張りだ！ ガオー！！', 'この町の守り神は、このオレ様だ！'], up: ['もっと強く、もっとデカくだ！'],
      buyout: ['勝負の世界はきびしいのだ、{t}！'], buyoutLose: ['オレ様の縄張りがぁ！', '{t}… おぼえておけよ！'], binbouGet: ['魔よけが効かん！？', 'しっしっ！ あっちへ行け！'], binbouPass: ['すまん{t}！ これも勝負だ！', 'オレ様の魔よけ、成功！'], king: ['お、オレ様より こわい顔だ…！'],
      jam: ['ぐぬぬ、渋滞か…！', 'クラクションより大きく吠えるぞ！'], skill: ['魔よけの咆哮！！ ガオーーー！！'], air: ['高い所は屋根でなれている！', '雲の上から島を見守るぞ！'], sea: ['み、水はちょっと苦手だ…', 'ゆらすな！ ゆらすなよ！？'], rail: ['おお、高架！ 屋根より高いぞ！', '赤い線がオレ様とおそろいだ！'], cow: ['水牛どの、安全運転でたのむ！'], sugar: ['シュッシュッ ガオー！'], taxi: ['運転手さん、燃える走りをたのむ！'],
      island: ['この島もオレ様が守る！', '新しい縄張り、発見だ！'], dice6: ['6だ！ 気合いの6だ！'], dice1: ['い、1だと…！？ 気合いが足りん！'], quest: ['約束は守る。守り神だからな！'], typhoon: ['台風から島を守る！ …こ、こわくはない！'],
      win: ['島のみんな、ありがとう！ ガオーーー！！'], lose: ['負けた… だが、いい勝負だった！'],
      spring: ['海開きか… お、オレ様は砂浜で見張りだ'], rain: ['梅雨は毛が ぺたんこになる…'], summer: ['夏だ！ 太陽とオレ様、どっちが熱い？'], autumn: ['綱引きなら だれにも負けん！'], winter: ['さ、寒くなどない！ くしゃみガオッ！']
    },
    { // 1 クイナ：せっかち
      turn: ['はいはい、アタシの番ね！ 出発〜！', 'クイナ急便、発車しま〜す！', 'おっさきー！', '待ちくたびれちゃったよ！', '{d}？ 3秒で着くし！', '早く早く！ 時は金なりっしょ！'],
      near: ['もう見えてる！ {d}もーらいっ♪', 'ラストスパート、得意科目なんで！', 'あと ちょっと！ 足がうずうずする〜！'], far: ['遠っ！ でも走ればすぐだし！', 'こういうの、逆に燃えるんだよね'],
      top: ['追いつけるかな〜？', '先頭って風が気持ちいいね♪', 'みんな おそ〜い！'], last: ['まだ本気出してないだけ！', 'ちょっと くつひも結んでただけだし！'], poor: ['うそ、残高マイナス！？ 羽でも売る？', 'お財布まで飛べないんだけど…'],
      goal: ['いちばん乗り〜〜！！ イェーイ！', 'はやすぎてゴメンね♪', '見た！？ 今の見た！？'], goalLose: ['はぁ！？ {t}に負けた！？', '今のはナシ！ もう一回！', 'むーっ、次は本気で走る！'], nextNear: ['え、近っ！ もらったも同然♪', 'アタシのための目的地っしょ！'], nextFar: ['ちょ、遠すぎなんだけど！？', '飛べたらなぁ… って言わせないで！'],
      plus: ['ラッキー♪', 'おこづかいゲット〜！', '早起きは三文のトクってね！'], minus: ['羽がぬける〜！', 'ちょっと！ 返してよー！', 'さ、サヨナラ アタシのお金…'], buy: ['巣にしちゃお！', '早い者勝ちっしょ！', 'かわいい！ 買う！ 即決！'], mono: ['この町ぜ〜んぶアタシの巣！！', 'コンプリート！ 気持ちいい〜！'], up: ['リニューアル オープン！'],
      buyout: ['{t}、のろのろしてるからだよ〜ん♪'], buyoutLose: ['ちょっと！ そこアタシの巣なんだけど！', '{t}〜！ 絶対とり返す！'], binbouGet: ['きゃー！ ついて来ないで！', 'アタシの速さについて来るの！？'], binbouPass: ['はい{t}、プレゼント♪', 'バトンタッチ〜！ またねー！'], king: ['ムリムリムリ！ 逃げるよ！！'],
      jam: ['走ったほうが早い！', '降りていい！？ 降りていい！？'], skill: ['韋駄天ダッシュ！！ 見えた？ 見えなかったっしょ！'], air: ['とっ、飛んでる〜！ ご先祖さま見てる！？', '高い高い高い！ 下 見れない！'], sea: ['船って遅くない？', '泳いだほうが… うそ、ムリ'], rail: ['渋滞なし！ 最高じゃん！', 'モノレールって、飛んでるみたい♪'], cow: ['お、おっそ…！ でも かわいい…'], sugar: ['汽車だ！ もっと石炭くべて！'], taxi: ['運転手さん、いちばんの近道で！'],
      island: ['新しい島！ 一周タイムアタックね！', 'この島の道、ぜんぶ走る！'], dice6: ['6きたー！ さっすがアタシ！'], dice1: ['1ぃ！？ 歩幅の間違いっしょ！'], quest: ['お届けもの、最速で行ってくる！'], typhoon: ['欠航とか ありえない〜！'],
      win: ['優勝！ 当然！ …うれしい〜〜！！'], lose: ['もう一回！ 今すぐもう一回やろ！'],
      spring: ['新年度！ スタートダッシュ決めるよ！'], rain: ['雨で羽がモフモフになる〜'], summer: ['夏休みって短いよね。急ごっ！'], autumn: ['すずしい！ いちばん走りやすい季節！'], winter: ['走ればあったかいよ！ ほら！']
    },
    { // 2 ジンベエ：のんびり
      turn: ['ふぁ〜… ぼくの番かぁ', '大きくかせぐよぉ', 'よいしょっと… 出発するねぇ', '{d}って、なにがおいしいのぉ？', 'お弁当は持ったよぉ。3人前', '急がなくても、海はにげないさぁ'],
      near: ['もうすぐ{d}だねぇ。おなかすいたぁ', 'いいにおいがするよぉ'], far: ['とおいねぇ… お弁当たりるかなぁ', '着くころには3食たべてるねぇ'],
      top: ['大きいことは いいことだねぇ', 'おなかも お財布も いっぱいだよぉ'], last: ['そのうち追いつくさぁ', 'おなかがすくと、力が出ないんだぁ'], poor: ['プランクトンしか買えないよぉ…', 'お昼ごはん、ぬきかなぁ…'],
      goal: ['お〜、着いたねぇ。いただきま〜す！', 'ゴールのごちそう、ぜんぶぼくの？', 'のんびりでも、着くときは着くんだよぉ'], goalLose: ['いいなぁ{t}、ごちそう分けてぇ', '寝てたら先をこされたぁ', 'おめでとう〜。…おかしある？'], nextNear: ['あれぇ、すぐそこだぁ', '昼寝してからでも間に合うねぇ'], nextFar: ['えぇ〜… お弁当5人前いるねぇ', 'およいで行こうかなぁ…'],
      plus: ['ごちそうさま〜', 'おかわり あるかなぁ？', '今夜は大盛りだねぇ'], minus: ['小エビ代が消えたよぉ…', 'おやつ代がぁ…', 'ちょっと食べすぎたかなぁ'], buy: ['まるのみ〜！', 'おいしそうだから買うねぇ', 'ここ、ぼくの別荘にするよぉ'], mono: ['町ごと まるのみ〜！！ げっぷ', 'ぜ〜んぶ ぼくのごはんだよぉ！'], up: ['大盛りにしてもらったよぉ'],
      buyout: ['{t}のぶんも、食べちゃったぁ'], buyoutLose: ['ぼくのごはん とったねぇ…？', '{t}… 食べものの うらみは こわいよぉ'], binbouGet: ['くっつき虫だねぇ… 重いよぉ', 'いっしょに おひるねする？'], binbouPass: ['{t}に あげるねぇ。なかよくね', 'ごめんねぇ、もう おなかいっぱいで'], king: ['わぁ… ぼくより大きいねぇ…'],
      jam: ['昼寝でもするかぁ… ぐぅ', '渋滞は おやつの時間だよぉ'], skill: ['黒潮ビッグウェーブ！！ ざっぶ〜ん！'], air: ['重量オーバーって言われないかなぁ', '機内食、5つもらえる？'], sea: ['海はわが家だよぉ', '泳いだほうが速いけど、船もいいねぇ'], rail: ['2両ともぼくで うまっちゃうねぇ', '座席、3つ使ってごめんねぇ'], cow: ['このペース、ちょうどいいねぇ〜'], sugar: ['あまい においの汽車だねぇ'], taxi: ['うしろの席、せまいねぇ…'],
      island: ['この島の名物、ぜんぶ食べるよぉ', 'はじめまして〜。食堂どこぉ？'], dice6: ['わぁ、6だぁ。いっぱい進むねぇ'], dice1: ['1かぁ。ちょうどよく昼寝できるねぇ'], quest: ['とちゅうで食べないように がんばるよぉ'], typhoon: ['海の底は しずかだよぉ'],
      win: ['優勝のごちそう、食べほうだいだねぇ！！'], lose: ['楽しかったねぇ。ごはん行こうよぉ'],
      spring: ['春は お花見… の お弁当だねぇ'], rain: ['雨だぁ。空も海みたいだねぇ'], summer: ['かき氷、バケツでくださ〜い'], autumn: ['食欲の秋だねぇ。年中だけど'], winter: ['おでん… テビチ… じゅるり']
    },
    { // 3 ウミガメ：物知りおじい
      turn: ['どれ、ワシの番じゃな', 'ゆっくり確実に、じゃよ', '急がば回れ、と昔から言うてな', 'なんくるないさ〜', '{d}か… 200年前にも行ったのう', 'よっこらせ。腰にくるのう'],
      near: ['ほっほ、{d}は目と鼻の先じゃ', 'カメが勝つ昔話、知っとるかの？'], far: ['長旅は なれておるよ', 'なあに、カメの一歩も歩みのうちじゃ'],
      top: ['長生きは するもんじゃのう', 'ほっほっほ、年の功じゃ'], last: ['勝負は最後まで わからんよ', 'ウサギも昼寝をするからのう'], poor: ['年金を… 年金を前借りできんかの', '甲羅を質に入れるかのう…'],
      goal: ['ほ〜れ見い！ カメが勝つのじゃ！', '着いた着いた。茶をいっぱい たのむよ', '昔話のとおりに なったのう！'], goalLose: ['若いもんは元気じゃのう', 'ほっほ、{t}もやりおるわい', 'ワシも若いころはのう…（長くなる）'], nextNear: ['ほう、ワシの庭先じゃな', '日ごろの行いじゃよ、ほっほ'], nextFar: ['年寄りに きびしいのう…', '着くころには ひ孫が生まれるわい'],
      plus: ['コツコツが一番じゃ', 'ありがたや ありがたや', '貯金じゃ、貯金'], minus: ['甲羅に ひびが…！', '年寄りの楽しみが…', '昔はもっと安かったんじゃが'], buy: ['よい老後の備えじゃ', '土地は うそをつかんからのう', '孫の代まで残すとするか'], mono: ['町ごとワシの隠居所じゃ！ ほっほっほ！', '300年分の貯金が ものを言うのう！'], up: ['手入れをすれば100年もつわい'],
      buyout: ['{t}や、年寄りを甘く見たのう'], buyoutLose: ['ワシの隠居所がぁ…', '{t}め、年寄りをいじめおって'], binbouGet: ['甲羅に かくれたい…', '背中がこると思ったら おぬしか'], binbouPass: ['{t}や、若いうちの苦労は買うてでもせい', 'すまんのう、年寄りには重くてな'], king: ['300年生きて、あんなのは初めてじゃ！'],
      jam: ['もともと遅いから平気じゃ', '国道58号は昔からこうじゃよ'], skill: ['竜宮の使いよ、出番じゃ！！'], air: ['浦島もびっくりじゃ', '耳がキーンとするのう'], sea: ['ふるさとの海じゃ〜', '竜宮城はこの下じゃったかの'], rail: ['昔はケービンという汽車が走っとったんじゃ', 'ほう、便利な世の中になったのう'], cow: ['ワシより ゆっくりとは… 気に入った！'], sugar: ['なつかしいのう、汽車の煙じゃ'], taxi: ['運転手さんや、ゆっくりでええよ'],
      island: ['この島、むかし甲羅を干した浜じゃ', 'ほう、変わっとらんのう'], dice6: ['ほっ、腰が抜けるほど進むのう！'], dice1: ['1か。ワシらしくて ええわい'], quest: ['たしかに あずかったぞい'], typhoon: ['昔の台風は、もっとすごかったぞい'],
      win: ['ほっほっほ！ 長生きはするもんじゃ〜！'], lose: ['よい思い出が また一つ増えたわい'],
      spring: ['300回目の春じゃが、いいもんじゃ'], rain: ['梅雨のあとは、必ず晴れるもんじゃ'], summer: ['甲羅が焼けて 目玉焼きができそうじゃ'], autumn: ['月がきれいじゃのう。どれ一句…'], winter: ['沖縄の冬は 風が身にしみるのう']
    }
  ];
  ns.LINES = LINES;

  // ふたりが同じ所で出会ったときの かけあい [先に話す人のセリフ, 相手の返事]
  var DUO = {
    '01': [['おいクイナ！ 勝負だ！', 'え〜、また？ いいけど、もう負けないでね♪'], ['廊下は走るな！', 'ここ道路だけど！？'], ['オレ様の背中を見て学べ！', '後ろ姿しか見せられないのはそっちっしょ！']],
    '02': [['ジンベエ、しっかり前を見て運転しろ！', 'ふぁ〜い… むにゃむにゃ'], ['オレ様のサーターアンダギーを知らんか？', 'おいしかったよぉ'], ['海の守りは たのんだぞ！', '陸のごはんは たのんだよぉ']],
    '03': [['じいさん、荷物を持とう！', 'ほっほ、やさしい獅子じゃのう'], ['むかしのオレ様は、どんなだった？', '子シーサーで、ようおもらししとったわい'], ['守り神として たのむ、長生きしてくれ！', 'もう300年したわい']],
    '12': [['ねえ、もうちょっと速く動けないの？', 'これで全速力だよぉ'], ['かけっこしよ！ よーいドン！', '（まだ立ち上がっている）'], ['そのお弁当、何人前？', 'ひとくち前だよぉ']],
    '13': [['おじい、信号 青だよ！ 青！', 'まだ考えごとの途中じゃ'], ['昔話、10秒でまとめて！', '「むかし、カメが勝った」じゃ'], ['おじいって ほんとに300さい？', '100から先は数えとらんのじゃ']],
    '23': [['おじい、甲羅の中って おいしいのぉ？', 'かじるでないぞ！'], ['いっしょに昼寝しよぉ', 'ワシは今起きたとこじゃ'], ['竜宮城のごはんって、どんなの？', 'タイやヒラメが… おぬしは全部食うじゃろ']]
  };

  // ---------- 会話まど（顔つき） ----------
  ns.fillLine = function (text, st, player, target) {
    return text.replace('{t}', target ? target.name.replace(/社長$/, '') : 'あいつ').replace('{d}', st ? ns.NODE_MAP[st.destinationId].shortName : '目的地').replace('{n}', player ? ns.NODE_MAP[player.nodeId].shortName : 'ここ');
  };
  ns.lineOf = function (p, key, st, target) {
    var l = LINES[p.id][key];
    if (!l) return '';
    // 同じセリフが続かないようにする
    var mem = ns._lastLine || (ns._lastLine = {}), k = p.id + key, c = l.filter(function (x) { return x !== mem[k]; });
    return ns.fillLine(mem[k] = pick(c.length ? c : l), st, p, target);
  };
  P._dialog = function (img, name, color, text) {
    if (!document.getElementById('talk-box') || this._comSkipping()) return;
    var q = this._tq || (this._tq = []);
    q.push({ img: img, name: name, color: color, text: text });
    if (q.length > 3) q.shift();
    if (!this._tOn) this._talkNext();
  };
  // 1つずつ、読める長さだけ出す。待っている人が多いときは少し短くする
  P._talkNext = function () {
    var self = this, m = (this._tq || []).shift(), box = document.getElementById('talk-box');
    box.innerHTML = '';
    this._tOn = !!m;
    if (!m) return;
    var d = document.createElement('div');
    d.className = 'talk';
    d.style.setProperty('--c', m.color);
    d.innerHTML = '<img src="' + m.img + '" alt=""><div><b>' + m.name + '</b><p>' + m.text + '</p></div>';
    box.appendChild(d);
    ns.sound.blip(m.name.length);
    var go = function () { clearTimeout(self._tT); d.onclick = null; self._talkNext(); };
    d.onclick = go;   // さわると次へ
    this._tT = setTimeout(go, (1300 + m.text.length * 85) * (this._tq.length ? 0.8 : 1) * (this.speedMode === 'fast' ? 0.65 : 1));
  };
  // 会話が残っていたら、読み終わるまで番を進めない（長くても5秒）
  P._talkDone = async function () {
    if (this._comSkipping()) { this._tq = []; if (this._tOn) { clearTimeout(this._tT); this._talkNext(); } return; }
    for (var i = 0; i < 40 && this._tOn; i++) await this._wait(125);
  };
  P._say = function (p, text) { this._dialog(ns.CHARACTERS[p.id].avatar, p.name, ns.CHARACTERS[p.id].color, text); };

  // その場のひとこと（コマの上の吹き出し）
  P._talk = function (player, key, chance, target) {
    if (chance !== undefined && chance !== null && Math.random() > chance) return;
    var t = ns.lineOf(player, key, this.state, target);
    if (t) this.renderer.say(player.id, t, 2600 + t.length * 90);
  };
  // ほかの社長の反応（顔つきの会話まど）。n人までしゃべる
  P._react = function (key, except, n, target) {
    if (this._comSkipping()) return;
    var self = this, l = this.state.players.filter(function (q) { return q.id !== except; }).sort(function () { return Math.random() - 0.5; }).slice(0, n || 1);
    l.forEach(function (q, i) { setTimeout(function () { if (self.state) self._say(q, ns.lineOf(q, key, self.state, target)); }, 350 + i * 900); });
  };
  // ばったり会ったときの かけあい
  P._banter = function (p) {
    if (this._comSkipping()) return;
    var st = this.state, self = this, o = st.players.filter(function (q) { return q.id !== p.id && q.nodeId === p.nodeId; });
    if (!o.length || Math.random() > 0.75) return;
    var q = pick(o), a = p.id < q.id ? p : q, b = a === p ? q : p, d = pick(DUO['' + a.id + b.id]);
    this._say(a, d[0]);
    setTimeout(function () { if (self.state) self._say(b, d[1]); }, 1300);
  };

  // 番の始めのセリフを、状況に合わせて選ぶ
  P._turnLine = function (p) {
    var st = this.state, d = ns.getDistance(p.nodeId, st.destinationId), r = Math.random(), tot = st.players.map(function (q) { return ns.calcTotalAssets(st, q); }), rank = tot.filter(function (v) { return v > tot[p.id]; }).length;
    var season = { 4: 'spring', 5: 'spring', 6: 'rain', 7: 'summer', 8: 'summer', 9: 'autumn', 10: 'autumn', 11: 'autumn', 12: 'winter', 1: 'winter', 2: 'winter' }[st.month];
    if (p.money < 0) return 'poor';
    if (d <= 6 && r < 0.65) return 'near';
    if (d >= 16 && r < 0.4) return 'far';
    if (this._secret()) return r < 0.5 ? 'near' : 'turn';
    if (rank === 0 && st.year * 12 + st.month > 17 && r < 0.3) return 'top';
    if (rank === 3 && r < 0.4) return 'last';
    if (season && r > 0.86) return season;
    return 'turn';
  };
  // 必殺技・乗り物は会話まどにも出す
  var travel0 = P._travel;
  P._travel = async function (p, toId) {
    var e = ns.getEdge(p.nodeId, toId), ride = this.renderer.rideKind;
    if (!ride && (e.kind === 'rail' || e.kind === 'cow' || e.kind === 'sugar') && this._lastKind !== e.kind) {
      if (e.kind === 'rail') { if (Math.random() < 0.5) this._talk(p, 'rail'); ns.sound.chime(); } else { this._talk(p, e.kind); if (e.kind === 'sugar') ns.sound.whistle(); else ns.sound.moo(); }
    }
    return travel0.call(this, p, toId);
  };
})(window.OkinawaBusTetsu);
