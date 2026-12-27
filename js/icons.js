// 沖縄バス鉄 - 地図と画面で使う絵（assets/icons.webp を切り出して使う）
// 絵は Gemini で作成し、同じ画風でそろえた。元になった自作の SVG は _old/手描きSVGアイコン_2026-12-27/
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};
(function (ns) {
  var A = ns.ATLAS, img = null;
  if (typeof Image !== 'undefined') { img = new Image(); img.src = 'assets/icons.webp'; }
  ns.hasIcon = function (k) { return !!A.pos[k]; };
  // 地図に描く（中心 x, y と大きさ）。まだ読み込めていないときは false
  ns.drawIcon = function (ctx, k, x, y, size) {
    var p = A.pos[k];
    if (!p || !img || !img.complete || !img.naturalWidth) return false;
    ctx.imageSmoothingQuality = 'high';   // 小さく縮めても、にじまないように
    ctx.drawImage(img, p[0], p[1], A.size, A.size, x - size / 2, y - size / 2, size, size);
    return true;
  };
  // 文章の中に出す
  ns.icon = function (k, px) {
    var p = A.pos[k], s = (px || 28) / A.size;
    return p ? '<span class="oki-icon" aria-hidden="true" style="width:' + (px || 28) + 'px;height:' + (px || 28) + 'px;background-size:' + A.w * s + 'px ' + A.h * s + 'px;background-position:' + -p[0] * s + 'px ' + -p[1] * s + 'px"></span>' : '';
  };

  // マスの近くに置く名所の絵
  var M = {};
  ('naha_bt:soba shuri:shurijo makishi:shisa naminoue:naminoue shikina:niwa itoman_bt:sabani okinawa_world:shonyudo ojima:tempura sefa_utaki:utaki kudaka:kuba chinen:para karate:karate kyan:todai yonabaru:tsuna haebaru:kasuri tamagusuku:gusuku ' +
    'chatan:kanransha araha:fune koza:eisa kodomo:lion ginowan:yakyu yomitan_bt:yachimun zakimi:gusuku zanpa:todai murasaki:sanshin nakagusuku:gusuku katsuren:gusuku gushikawa:togyu tedako:asahi ayahashi:kaichu tsuken:ninjin kafu_banta:gake yara:beniimo ' +
    'ryukyumura:shisa maeda:dokutsu manza_beach:manzamo onna_eki:zenzai kin:taco matsuda:shonyudo bios:canoe busena:kumanomi yaedake:sakura nagojo:sakura nago_pine:pine neopark:flamingo junglia:kyoryu churaumi:jinbe bise_fukugi:fukugi nakijin:gusuku kouri_island:heart oura:hirugi ' +
    'ogimi:shikuwasa kijoka:basho hiji:taki higashi_village:hirugi p_yanbaru_cross:gajumaru kuina_mori:kuina adan:beach oku:ocha daiseki:gajumaru hedo_misaki:kuina ' +
    'ie_tacchu:tacchu nento:matsu izena_port:okan izena_mura:akagawara aka:shika zamami:kujira zama_ama:inu tonaki:akagawara aguni:shio kume_port:ebi kume_eef:kame kume_gushikawa:gusuku kume_banta:gake ' +
    'mdaito:kibi mda_ooike:komori mda_rum:rum kdaito:torokko kda_higashi:asahi ' +
    'hirara:mango miya_sunayama:beach ikema:fusha ogami:tako hennazaki:todai ueno:doitsu maehama:beach irabu:hashi miya_aragusuku:kumanomi shimoji:sashiba tarama:yagi ' +
    'ishigaki_port:sabani euglena:togyu isg_yaima:akagawara kabira:boat hirakubo:todai tamatori:hibiscus taketomi:akagawara take_kondoi:hoshizuna kohama:kibi koh_haimuru:hoshizora kuroshima:togyu ohara:hirugi iri_mihara:suigyu yubu:suigyu uehara:yamaneko urauchi:canoe hatoma:yashigani hateruma:hoshizora hater_nishi:beach kubura:yuhi yon_sonai:uma yon_tategami:tategami agarizaki:uma ' +
    'sea_tomari_tokashiki_1:sango sea_tomari_aka_2:kujira sea_tomari_mdaito_4:harpuun sea_hirara_tarama_1:harpuun sea_ishigaki_port_kohama_1:sango sea_yabiji:sango sea_iseki:iseki sea_manta:manta sea_nirai:nirai ' +
    'am_yoron:beach am_yuri:hoshizuna am_shoryu:shonyudo am_kametsu:togyu am_inutabu:gake am_naze:keihan am_tsumugi:tsumugi am_airport:hikoki am_mangrove:hirugi am_koniya:harpuun am_kakeroma:hibiscus am_kikai:kibi gs_yoron:gusuku pc_amami:ishibumi ab_sf:ab_la ' +
    'c_heiwa:ishiji himeyuri:himeyuri pc_chibichiri:gama pc_abuchira:gama pc_todoroki:gama pc_kaigun:gama pc_haebaru:gama kakazu:ishibumi c_shintoshin:gusuku pc_miyamori:zuru pc_tsushima:kinenkan pc_airakuen:yuri pc_tokashiki:ishibumi pc_zamami:ishibumi pc_yaeyama:kinenkan pc_wasurena:ishibumi'
  ).split(' ').forEach(function (s) { var a = s.split(':'); M[a[0]] = a[1]; });
  ns.LANDMARK = function (id) { return id.indexOf('ab_') === 0 && A.pos[id] ? id : A.pos[M[id]] ? M[id] : null; };   // 本土・海外の街は、駅の名前と同じ絵

  // HTML の中の data-icon="bus" などを、絵にする
  if (typeof window.addEventListener === 'function') window.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-icon]').forEach(function (e) { e.innerHTML = ns.icon(e.dataset.icon, +e.dataset.px || 22); });
  });
})(window.OkinawaBusTetsu);
