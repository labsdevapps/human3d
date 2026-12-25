import { parseWish, applyWish } from './wish.js';
import { loadData, Body, ageFromYears } from './morph.js';
import { View } from './view.js';
import { CATEGORIES, CLIPS } from './anim.js';
import { buildGLB, saveGLB, saveGLTF } from './export.js';
import { nextExportNo } from './saved.js';
import { EYE_COLORS } from './eye.js';
import { isMinorYears, minorAllows } from './minor.js';

const $ = s => document.querySelector(s);
const err = m => { const e = $('#err'); e.textContent = String(m); e.hidden = false; };
addEventListener('error', e => err(e.message));
addEventListener('unhandledrejection', e => err(e.reason));

// Yüz özellikleri: [anahtar, ad] — kaydırıcı -100..100, 0 = varsayılan (hedefler: tools/convert_makehuman.py FACE)
const FACE = [['eyesize', 'Göz boyutu'], ['eyeopen', 'Göz açıklığı'], ['eyedist', 'Göz aralığı'], ['eyetilt', 'Göz eğimi'],
  ['brow', 'Kaş yüksekliği'], ['nosesize', 'Burun boyutu'], ['nosewidth', 'Burun genişliği'], ['nosetip', 'Burun ucu'],
  ['mouthw', 'Ağız genişliği'], ['lips', 'Dudak kalınlığı'], ['chinw', 'Çene genişliği'], ['chinfwd', 'Çene öne çıkıklığı'],
  ['cheek', 'Yanak dolgunluğu'], ['ear', 'Kulak boyutu'], ['forehead', 'Alın yüksekliği'], ['headw', 'Kafa genişliği']];
const FACE_GROUPS = [
 {title:'Gözler',keys:['eyesize','eyeopen','eyedist','eyetilt']},
 {title:'Kaşlar',keys:['brow']},
 {title:'Burun',keys:['nosesize','nosewidth','nosetip']},
 {title:'Ağız ve dudaklar',keys:['mouthw','lips']},
 {title:'Çene ve yanaklar',keys:['chinw','chinfwd','cheek']},
 {title:'Kafa oranları',keys:['ear','forehead','headw']}
];
const FACE_PRESETS = [
 {id:'natural',name:'Doğal',values:{}},
 {id:'soft',name:'Yumuşak',values:{eyesize:10,eyeopen:8,brow:8,nosesize:-7,nosewidth:-5,lips:12,cheek:18,chinw:-8,chinfwd:-5}},
 {id:'defined',name:'Belirgin',values:{eyesize:-5,eyetilt:10,brow:-10,nosesize:7,nosewidth:-8,nosetip:8,lips:-7,chinw:14,chinfwd:16,cheek:-8,headw:-5}},
 {id:'broad',name:'Geniş',values:{eyedist:8,nosewidth:14,mouthw:10,chinw:16,cheek:10,headw:12}}
];
const GROUPS = { bebek: 1, cocuk: 8, ergen: 15, yetiskin: 30, yasli: 70 };
let body, view, raf = 0, heightScale = 1;

function refresh(fit = false) {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    view.update(body.apply(), body.p.age, heightScale);
    { const cc = CLIPS.find(c => c.id === view.cur); if (cc && cc.adult && body.years() < 18) view.play(null); }
    if (fit) view.fit();
    $('#yearsOut').textContent = Math.round(body.years()) + ' yaş';
    $('#age').value = Math.round(body.years());
    $('#gender').value = Math.round(body.p.gender * 100);
    mark('#sexRow', body.p.gender < 0.5 ? 'kiz' : 'erkek');
    fillCloth();
    fillBody();
    syncSkin();
    const y = body.years();
    mark('#groupRow', y < 4 ? 'bebek' : y < 13 ? 'cocuk' : y < 20 ? 'ergen' : y < 60 ? 'yetiskin' : 'yasli');
  });
}
function syncInset() {
  view.setInset(innerHeight - $('#panel').getBoundingClientRect().top); view.fit();
}
function mark(row, key) {
  document.querySelectorAll(row + ' button').forEach(b => b.classList.toggle('on', b.dataset.k === key));
}
// Cilt dokusu: ırk (raceRow) + cinsiyet + yaşa göre otomatik; eksik kombinasyonda en yakın doku
const SKIN_NAMES = { old_african_female: 'Yaşlı · Afrikalı kadın', old_african_male: 'Yaşlı · Afrikalı erkek', old_asian_female: 'Yaşlı · Asyalı kadın', old_asian_male: 'Yaşlı · Asyalı erkek', old_caucasian_female: 'Yaşlı · Avrupalı kadın', old_caucasian_male: 'Yaşlı · Avrupalı erkek', middleage_african_female: 'Orta yaş · Afrikalı kadın', middleage_african_male: 'Orta yaş · Afrikalı erkek', middleage_asian_female: 'Orta yaş · Asyalı kadın', middleage_asian_male: 'Orta yaş · Asyalı erkek', middleage_caucasian_female: 'Orta yaş · Avrupalı kadın', middleage_caucasian_male: 'Orta yaş · Avrupalı erkek', young_african_female: 'Genç · Afrikalı kadın', young_african_male: 'Genç · Afrikalı erkek', young_asian_female: 'Genç · Asyalı kadın', young_asian_male: 'Genç · Asyalı erkek', young_caucasian_female: 'Genç · Avrupalı kadın', young_caucasian_male: 'Genç · Avrupalı erkek' };
let skinMode = 'auto', skinKey;   // 'auto' | '' (düz ten) | doku anahtarı
function autoSkin() {
  const r = body.p.race, ra = r[0] >= 0.5 ? 'african' : r[1] >= 0.5 ? 'asian' : 'caucasian';
  const g = body.p.gender >= 0.5 ? 'male' : 'female', y = body.years();
  const ages = y < 30 ? ['young', 'middleage', 'old'] : y < 60 ? ['middleage', 'young', 'old'] : ['old', 'middleage', 'young'];
  for (const race of [ra, 'caucasian']) for (const age of ages) { const k = age + '_' + race + '_' + g; if (SKIN_NAMES[k]) return k; }
  return null;
}
async function syncSkin() {
  const key = skinMode === 'auto' ? autoSkin() : (skinMode || null);
  if (key === skinKey) return; skinKey = key;
  await view.setSkin(key); refresh();
}
// Vücut modeli: Standart (taban) veya kas gövdesi; cinsiyete göre filtrelenir
const BODY_NAMES = { male_muscle_13290: 'Kas gövde (erkek)', female_muscle_13442: 'Kas gövde (kadın)' };
let bodySide = null;
function fillBody() {
  const side = body.p.gender >= 0.5 ? 'male' : 'female';
  const minor = isMinorYears(body.years()), key = side + (minor ? '-' : '+');
  if (key === bodySide) return;
  bodySide = key;
  const sel = $('#bodySel'), prev = sel.value;
  const list = view.d.bodies.variants.filter(v => v.gender === side && !minor);
  sel.innerHTML = '<option value="">Standart</option>' + list.map(v => `<option value="${v.name}">${BODY_NAMES[v.name] || v.name}</option>`).join('');
  const pick = list.some(v => v.name === prev) ? prev : '';
  sel.value = pick; view.setBody(pick || null);
}
// Giysi seçicileri: cinsiyet kaydırıcısına göre (erkek / kadın) + unisex giysiler
const CLOTH_NAMES = { female_elegantsuit01: 'Kadın şık takım 01', female_sportsuit01: 'Kadın spor takım 01', fedora_cocked: 'Fötr şapka (eğik)', fedora01: 'Fötr şapka 01', male_casualsuit01: 'Günlük takım 01', male_casualsuit02: 'Günlük takım 02', male_casualsuit03: 'Günlük takım 03', male_casualsuit04: 'Günlük takım 04', male_casualsuit05: 'Günlük takım 05', male_worksuit01: 'İş takımı 01', male_elegantsuit01: 'Şık takım 01', shoes02: 'Ayakkabı 02', shoes03: 'Ayakkabı 03', shoes04: 'Ayakkabı 04', shoes05: 'Ayakkabı 05', shoes06: 'Ayakkabı 06', female_casualsuit01: 'Kadın takım 01', female_casualsuit02: 'Kadın takım 02', male_casualsuit06: 'Günlük takım 06', male_shoes01: 'Erkek ayakkabı 01', 'elvs_crude_t-shirt_male': 'Basit tişört (erkek)', 'joepal_crude_t-shirt_female': 'Basit tişört (kadın)', skalldyrssuppe_tube_top_funky_colors: 'Straplez üst', 'toigo_basic_tucked_t-shirt': 'Tişört (içeri atılmış)', 'toigo_bodice-style_top': 'Korse üst', toigo_fisherman_sweater: 'Balıkçı kazağı', cortu_cargo_pants: 'Kargo pantolon', cortu_jeans_shorts: 'Kot şort', toigo_wool_pants: 'Yün pantolon', elvs_emt_uniform_jacket_female: 'Kurtarma ceketi (kadın)', elvs_emt_uniform_jacket_male: 'Kurtarma ceketi (erkek)', elvs_emt_uniform_pants_female: 'Kurtarma pantolonu (kadın)', elvs_emt_uniform_pants_male: 'Kurtarma pantolonu (erkek)', elvs_male_coveralls_1: 'Tulum (erkek)', elvs_racing_fire_suit_female1: 'Yarış tulumu (kadın)', elvs_racing_fire_suit_male1: 'Yarış tulumu (erkek)', punkduck_tennis_dress: 'Tenis elbisesi', uniform_doctor: 'Doktor önlüğü', uniform_police: 'Polis üniforması', uniform_chef: 'Aşçı kıyafeti', uniform_nurse: 'Hemşire forması', uniform_teacher: 'Öğretmen takımı', uniform_mechanic: 'Tamirci tulumu', uniform_construction: 'İnşaat tulumu', uniform_waiter: 'Garson kıyafeti', uniform_farmer: 'Çiftçi salopeti', uniform_tracksuit: 'Eşofman takımı', uniform_hat_police: 'Polis kepi', uniform_hat_hard: 'İnşaat kaskı', uniform_hat_chef: 'Aşçı şapkası' };
const UNIFORM = /^(elvs_emt|elvs_racing|elvs_male_cover|punkduck_tennis|uniform_|adult_)/;  // mesleki kıyafetler: rastgele karakterde çıkmaz
const RANDOM_CLOTH_EXCLUDE = /bikini|swim|swimsuit|lingerie|bra|panty|thong|micro/i;
const CLOTH_QUALITY_BLOCKLIST = new Set(['toigo_fisherman_sweater', 'skalldyrssuppe_tube_top_funky_colors', 'cortu_cargo_pants', 'cortu_jeans_shorts', 'toigo_wool_pants', 'toigo_bodice-style_top']);
Object.assign(CLOTH_NAMES, {
  'elvs_crude_t-shirt_male': 'Erkek basic tişört', 'joepal_crude_t-shirt_female': 'Kadın basic tişört',
  namuhekam_male_polo_shirt: 'Erkek polo yaka', 'toigo_basic_tucked_t-shirt': 'İçeri sokulmuş tişört',
  toigo_camisole_top: 'Askılı bluz', toigo_keyhole_tank_top: 'Dekolteli atlet',
  toigo_turtleneck_halter_top: 'Boyundan bağlı üst',
  drednicolson_asymmetric_tunic_and_sash: 'Asimetrik tunik', 'drednicolson_short-tail_camo_tee': 'Kamuflaj tişört',
  elvs_disco_top2: 'Disko üstü', elvs_disco_top_1_butterfly: 'Kelebek desenli gece üstü',
  elvs_ladies_tank1: 'Kadın atlet', elvs_lara_tank1: 'Kadın askılı üst',
  elvs_male_athletic_tank1: 'Erkek spor atleti', elvs_male_logo_tshirt1: 'Erkek logolu tişört',
  elvs_male_muscle_shirt1: 'Erkek kas atleti', elvs_male_tankshirt1: 'Erkek atlet',
  elvs_ruffle_sleeve_peasant_blouse_1: 'Fırfırlı bluz', mindfront_tank_top_01: 'Askılı spor üst',
  punkduck_high_neck_crop_top: 'Yüksek yakalı kısa üst', punkduck_retro_top: 'Retro üst',
  punkduck_sleeveless_crop_top: 'Kolsuz kısa üst', punkduck_sleeveless_shirt: 'Kolsuz gömlek',
  punkduck_spaghetti_strap_tank_top: 'İnce askılı üst', punkduck_tube_top: 'Straplez üst',
  punkduck_v_neck_top: 'V yaka üst', 'cortu_t-bar': 'T-bar ayakkabı',
  elvs_male_swim_shorts1: 'Erkek deniz şortu', elvs_male_trouser_short_1: 'Erkek günlük şort 1',
  elvs_male_trouser_short_2: 'Erkek günlük şort 2', elvs_retro_girly_shorts1: 'Retro kadın şortu',
  mindfront_male_swimming_trunks_01: 'Erkek mayo şortu 1', mindfront_male_swimming_trunks_02: 'Erkek mayo şortu 2',
  mindfront_male_swimming_trunks_03: 'Erkek mayo şortu 3', punkduck_female_short_jeans: 'Kadın kot şort',
  elvs_all_tied_up_bikini: 'Bağlamalı bikini', elvs_bandeau_swimwear_top_1: 'Bandeau mayo üstü',
  elvs_camisole1: 'Kadın askılı bluz', joepal_plain_bra: 'Basic sütyen', punkduck_shapewear: 'Şekillendirici iç giyim', elvs_swimwear_micro_shorts: 'Plaj şortu',
  elvs_vintage_swimwear1_50s_strapless: 'Retro tek parça mayo',
  'mindfront_f_one-piece_swimsuit_01': 'Tek parça mayo',
  punkduck_female_strapless_bodysuit: 'Straplez bodysuit', punkduck_halterneck_romper: 'Boyundan bağlı tulum',
  punkduck_one_piece_bikini01: 'Tek parça bikini',
  aethelraed_flapper_dress: 'Flapper gece elbisesi', mindfront_kimono: 'Kimono',
  toigo_bodice_dress_with_lace_ruffle_skirt: 'Dantelli etekli elbise',
  toigo_camisole_dress_with_full_skirt: 'Uzun etekli askılı elbise', toigo_cut_out_dress: 'Kesik detaylı elbise',
  toigo_dress_with_tiered_skirt: 'Katlı etekli elbise', toigo_halter_dress_knee_length: 'Diz boyu elbise',
  toigo_halter_dress_midi: 'Midi elbise', toigo_halter_dress_with_fluted_skirt: 'Volanlı elbise',
  toigo_keyhole_neck_dress: 'Dekolteli yaka elbise', toigo_shift_dress: 'Düz kesim elbise',
  toigo_strapless_ruffle_top_dress: 'Straplez fırfırlı elbise', wdg_mycenaean_tunic: 'Antik tunik',
  frankyaye_mini_skirt_01: 'Mini etek 1', frankyaye_mini_skirt_02: 'Mini etek 2',
  toigo_long_full_skirt: 'Uzun etek', toigo_skirt_with_lace_ruffle: 'Dantelli etek',
  toigo_tiered_mini_skirt: 'Katlı mini etek', toigo_tiered_skirt: 'Katlı uzun etek',
  culturalibre_sneakers: 'Spor ayakkabı', punkduck_comfortable_sneakers: 'Günlük sneaker',
  punkduck_running_shoes_01: 'Koşu ayakkabısı', punkduck_tennis_shoes: 'Tenis ayakkabısı',
  elvs_male_flip_flop_sandals1: 'Erkek parmak arası terlik', elvs_caesar_sandals1: 'Sandalet',
  dressupdoc_sandals1: 'Günlük sandalet', elvs_flatshoe_plain1: 'Düz ayakkabı',
  elvs_flatshoe_bow1: 'Fiyonklu babet', mindfront_shoes_oxford_male: 'Erkek klasik ayakkabı',
  mindfront_shoes_oxford_female: 'Kadın klasik ayakkabı'
});
const isFullBodyCloth = name => typeof name === 'string' &&
  (/^(?:uniform_|elvs_racing_fire_suit_|elvs_male_coveralls_1$|punkduck_tennis_dress$|(?:male|female)_(?:casualsuit|elegantsuit|sportsuit|worksuit))/.test(name) ||
   /(?:_dress|_gown|_kimono|_romper|_coverall|bodysuit|shapewear|one[-_]piece_swimsuit|one[-_]piece_bikini|all_tied_up_bikini|vintage_swimwear)/i.test(name));
let clothSide = null;
function clothGroup(kind, name) {
  const n = name.toLowerCase();
  if (kind === 'suit') {
    if (/bikini|swim|swimsuit/.test(n)) return 'Plaj & Mayo';
    if (/dress|gown|kimono|romper|tunic/.test(n)) return 'Elbise & Tunik';
    if (/shirt|t-shirt|tee|polo|top|tank|blouse|camisole|sweater|cardigan|hoodie/.test(n)) return 'Tişört & Üst Giyim';
    if (/uniform|coverall|racing|worksuit|doctor|police|chef|nurse|teacher|mechanic|construction|waiter|farmer/.test(n)) return 'İş & Üniforma';
    if (/sport|tracksuit|tennis|athletic/.test(n)) return 'Spor';
    return 'Takım & Dış Giyim';
  }
  if (kind === 'pants') {
    if (/skirt/.test(n)) return 'Etek';
    if (/short|swim|trouser_short/.test(n)) return 'Şort & Deniz';
    if (/sport|legging/.test(n)) return 'Spor Alt Giyim';
    return 'Pantolon & Kot';
  }
  if (kind === 'shoes') {
    if (/sandal|flip_flop|slipper/.test(n)) return 'Sandalet & Terlik';
    if (/sneaker|running|tennis|sport|cycling/.test(n)) return 'Spor Ayakkabı';
    if (/boot|heel|stiletto|overknee/.test(n)) return 'Bot & Topuklu';
    return 'Günlük & Klasik';
  }
  return 'Şapka & Başlık';
}
function clothLabel(name) {
  if (CLOTH_NAMES[name]) return CLOTH_NAMES[name];
  return name.replace(/^(elvs|mindfront|punkduck|toigo|cortu|drednicolson|namuhekam|joepal|frankyaye|wdg)_/i, '')
    .replace(/_/g, ' ').replace(/\b\w/g, c => c.toLocaleUpperCase('tr-TR'));
}
function fillCloth(force = false) {
  const side = body.p.gender >= 0.5 ? 'male' : 'female';
  const adult = !isMinorYears(body.years());             // 18 yaş altında kısıtlı giysi listesi kullanılır
  const key = side + (adult ? '+' : '-');
  if (key === clothSide && !force) return;
  const init = clothSide === null;
  clothSide = key;
  for (const [kind, id] of [['suit', 'suitSel'], ['shoes', 'shoeSel'], ['hat', 'hatSel'], ['pants', 'pantsSel']]) {
    const sel = $('#' + id), prev = sel.value;
    const list = view.d.clothes.variants.filter(v => v.kind === kind && !CLOTH_QUALITY_BLOCKLIST.has(v.name) && (v.gender === 'unisex' || v.gender === side) && (adult || (kind !== 'pants' && minorAllows(v))));
    const mustWear = !adult && kind === 'suit';          // 18 yaş altında takım için "Yok" seçeneği yoktur
    const grouped = new Map();
    for (const item of list) {
      const group = clothGroup(kind, item.name);
      if (!grouped.has(group)) grouped.set(group, []);
      grouped.get(group).push(item);
    }
    const options = [...grouped].map(([group, items]) =>
      '<optgroup label="' + group + '">' + items.map(v =>
        '<option value="' + v.name + '">' + clothLabel(v.name) + '</option>'
      ).join('') + '</optgroup>'
    ).join('');
    sel.innerHTML = (mustWear ? '' : '<option value="">Yok</option>') + options;
    const preferred = kind === 'suit'
      ? (side === 'male'
        ? list.find(v => v.gender === 'male' && !isFullBodyCloth(v.name))
        : list.find(v => v.gender === 'female' && isFullBodyCloth(v.name)) || list.find(v => v.gender === 'female' && !isFullBodyCloth(v.name)))
      : kind === 'pants'
        ? list.find(v => v.gender === side && !isFullBodyCloth(v.name)) || list.find(v => v.gender === 'unisex' && !isFullBodyCloth(v.name))
        : kind === 'shoes'
          ? list.find(v => v.gender === side) || list.find(v => v.gender === 'unisex')
          : null;
    const fallback = preferred || (kind === 'suit' ? list.find(v => !isFullBodyCloth(v.name)) || list[0] : kind === 'pants' || kind === 'shoes' ? list[0] : null);
    const pick = list.some(v => v.name === prev) ? prev : (!init && prev === '' && !mustWear) ? '' : (fallback ? fallback.name : '');
    sel.value = pick; view.setCloth(kind, pick || null);
  }
}
function bindRange(id, fn) { $(id).addEventListener('input', e => { fn(+e.target.value); refresh(); }); }

(async () => {
  try {
    const data = await loadData('data/');
    body = new Body(data);
    view = new View($('#c'), data);
    document.querySelectorAll('#sexRow button').forEach(b => b.onclick = () => { body.p.gender = b.dataset.k === 'kiz' ? 0 : 1; refresh(); });
    document.querySelectorAll('#groupRow button').forEach(b => b.onclick = () => { body.p.age = ageFromYears(GROUPS[b.dataset.k]); refresh(true); });
    document.querySelectorAll('#raceRow button').forEach(b => b.onclick = () => {
      body.p.race = { eu: [0, 0, 1], as: [0, 1, 0], af: [1, 0, 0], mix: [1 / 3, 1 / 3, 1 / 3] }[b.dataset.k];
      mark('#raceRow', b.dataset.k); refresh();
    });
    bindRange('#age', v => { body.p.age = ageFromYears(v); });
    bindRange('#gender', v => { body.p.gender = v / 100; });
    const REGION_CONTROLS = [
      ['shoulders', 'regionShoulders'], ['chest', 'regionChest'], ['waist', 'regionWaist'],
      ['hips', 'regionHips'], ['arms', 'regionArms'], ['thighs', 'regionThighs'], ['calves', 'regionCalves']
    ];
    const syncRegionControls = () => {
      for (const [key, id] of REGION_CONTROLS) {
        const value = Math.round(body.p.regions[key] ?? 50);
        $('#' + id).value = value; $('#' + id + 'Out').textContent = value + '%';
      }
    };
    for (const [key, id] of REGION_CONTROLS) {
      $('#' + id).addEventListener('input', e => {
        body.p.regions[key] = +e.target.value;
        $('#' + id + 'Out').textContent = e.target.value + '%';
        refresh(true);
      });
    }
    $('#regionReset').addEventListener('click', () => {
      for (const [key] of REGION_CONTROLS) body.p.regions[key] = 50;
      syncRegionControls(); refresh(true);
    });
    const BODY_PROFILES = {
      natural: { weight: 50, muscle: 50, height: 100 },
      slim: { weight: 22, muscle: 34, height: 100 },
      athletic: { weight: 43, muscle: 78, height: 102 },
      strong: { weight: 58, muscle: 94, height: 103 },
      heavy: { weight: 84, muscle: 30, height: 100 }
    };
    let activeBodyPreset = 'natural';
    const syncBodyPreset = () => $('#bodyPresets').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.bodyPreset === activeBodyPreset));
    const syncBodyControls = () => {
      $('#weight').value = Math.round(body.p.weight * 100);
      $('#muscle').value = Math.round(body.p.muscle * 100);
      $('#height').value = Math.round(heightScale * 100);
      $('#weightOut').textContent = $('#weight').value + '%';
      $('#muscleOut').textContent = $('#muscle').value + '%';
      $('#heightOut').textContent = $('#height').value + '%';
    };
    bindRange('#weight', v => { body.p.weight = v / 100; $('#weightOut').textContent = v + '%'; activeBodyPreset = ''; syncBodyPreset(); });
    bindRange('#muscle', v => { body.p.muscle = v / 100; $('#muscleOut').textContent = v + '%'; activeBodyPreset = ''; syncBodyPreset(); });
    bindRange('#height', v => { heightScale = v / 100; $('#heightOut').textContent = v + '%'; activeBodyPreset = ''; syncBodyPreset(); });
    $('#bodyPresets').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const p = BODY_PROFILES[b.dataset.bodyPreset]; if (!p) return;
      body.p.weight = p.weight / 100; body.p.muscle = p.muscle / 100; heightScale = p.height / 100;
      activeBodyPreset = b.dataset.bodyPreset; syncBodyControls(); syncBodyPreset(); refresh(true);
    }));
    $('#bodyReset').addEventListener('click', () => {
      body.p.weight = 0.5; body.p.muscle = 0.5; heightScale = 1;
      for (const [key] of REGION_CONTROLS) body.p.regions[key] = 50;
      syncRegionControls();
      $('#bodySel').value = ''; view.setBody(null); bodySide = null;
      activeBodyPreset = 'natural'; syncBodyControls(); syncBodyPreset(); refresh(true);
    });
    $('#age').addEventListener('change', () => refresh(true));
    $('#height').addEventListener('change', () => view.fit());
    // yüz özellikleri: göz rengi + kaydırıcılar
    const eyeRow = $('#eyeRow'), faceBox = $('#faceBox'), faceOut = {};
    const setEye = k => { view.setEyeColor(k); $('#eyeName').textContent = EYE_COLORS[k][0]; mark('#eyeRow', k); };
    for (const [k, [name, hex]] of Object.entries(EYE_COLORS)) {
      const b = document.createElement('button'); b.dataset.k = k; b.title = name; b.setAttribute('aria-label', name);
      b.style.background = hex; b.onclick = () => setEye(k); eyeRow.append(b);
    }
    const presetBox = $('#facePresets');
    let activeFacePreset = 'natural';
    const syncPreset = () => presetBox.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.preset === activeFacePreset));
    for (const p of FACE_PRESETS) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.preset = p.id; b.textContent = p.name;
      b.onclick = () => {
        body.p.face = { ...p.values };
        for (const [k] of FACE) { const v = p.values[k] || 0; $('#f_' + k).value = v; faceOut[k].textContent = v > 0 ? '+' + v : String(v); }
        activeFacePreset = p.id; syncPreset(); refresh();
      };
      presetBox.append(b);
    }
    for (const group of FACE_GROUPS) {
      const section = document.createElement('section'); section.className = 'faceGroup';
      const head = document.createElement('div'); head.className = 'faceGroupHead';
      const title = document.createElement('h4'); title.textContent = group.title;
      const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'faceGroupReset'; reset.textContent = 'Sıfırla';
      head.append(title, reset); section.append(head);
      for (const k of group.keys) {
        const name = FACE.find(x => x[0] === k)[1];
        section.insertAdjacentHTML('beforeend', `<label for="f_${k}">${name} <span id="f_${k}_o" role="button" tabindex="0" aria-label="${name} değerini sıfırla">0</span></label><input id="f_${k}" aria-label="${name}" type="range" min="-100" max="100" step="1" value="0">`);
        // Bu kontroller section henüz DOM'a eklenmeden oluşturuluyor; belge genelinde değil,
        // doğrudan geçici section içinden aranmalılar.
        const faceInput = section.querySelector('#f_' + k);
        const faceOutput = section.querySelector('#f_' + k + '_o');
        if (!faceInput || !faceOutput) throw new Error('Yüz kontrolü oluşturulamadı: ' + k);
        faceOut[k] = faceOutput;
        const resetValue = () => { faceInput.value = 0; delete body.p.face[k]; faceOutput.textContent = '0'; activeFacePreset = ''; syncPreset(); refresh(); };
        faceOutput.addEventListener('click', resetValue);
        faceOutput.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); resetValue(); } });
        faceInput.addEventListener('input', e => { const v = +e.target.value; body.p.face[k] = v / 100; faceOutput.textContent = v > 0 ? '+' + v : String(v); activeFacePreset = ''; syncPreset(); refresh(); });
      }
      reset.onclick = () => { for (const k of group.keys) { delete body.p.face[k]; $('#f_' + k).value = 0; faceOut[k].textContent = '0'; } activeFacePreset = ''; syncPreset(); refresh(); };
      faceBox.append(section);
    }
    const mouthSection = document.createElement('section'); mouthSection.className = 'faceGroup';
    mouthSection.innerHTML = '<div class="faceGroupHead"><h4>Çene hareketi</h4><button type="button" class="faceGroupReset" id="mouthReset">Sıfırla</button></div><label for="mouth">Ağız açıklığı <span id="mouth_o">0</span></label><input id="mouth" aria-label="Ağız açıklığı" type="range" min="0" max="100" value="0">';
    faceBox.append(mouthSection);
    const mouthInput = mouthSection.querySelector('#mouth');
    const mouthOutput = mouthSection.querySelector('#mouth_o');
    const mouthReset = mouthSection.querySelector('#mouthReset');
    if (!mouthInput || !mouthOutput || !mouthReset) throw new Error('Yüz paneli başlatılamadı: ağız kontrolleri eksik.');
    mouthInput.addEventListener('input', e => { const v = +e.target.value; mouthOutput.textContent = v; view.setMouth(v / 100); });
    mouthReset.addEventListener('click', () => { mouthInput.value = 0; mouthOutput.textContent = '0'; view.setMouth(0); });
    // kaş + kirpik: biçim seçimi ve kaş rengi
    const hv = data.hair.variants, opts = k => '<option value="">Yok</option>' + hv.filter(x => x.kind === k).map((x, i) => `<option value="${x.name}">${i + 1}</option>`).join('');
    const hairNames = { afro01: 'Afro', bob01: 'Bob 1', bob02: 'Bob 2', braid01: 'Örgü', long01: 'Uzun', ponytail01: 'At kuyruğu', short01: 'Kısa 1', short02: 'Kısa 2', short03: 'Kısa 3', short04: 'Kısa 4' };
    faceBox.insertAdjacentHTML('beforeend', `<label>Saç</label><select id="hairSel"><option value="">Yok</option>${hv.filter(x => x.kind === 'hair').map(x => `<option value="${x.name}">${hairNames[x.name] || x.name}</option>`).join('')}</select><label>Saç rengi</label><div class="sw" id="hairRow"></div>`);
    for (const [name, hex] of [['Siyah', '#1c1613'], ['Koyu kahve', '#3b2a20'], ['Kahve', '#6a4630'], ['Kızıl', '#8a3f1f'], ['Sarı', '#c9a35a'], ['Gri', '#9a9893']]) {
      const b = document.createElement('button'); b.dataset.k = hex; b.title = name; b.setAttribute('aria-label', name); b.style.background = hex;
      b.onclick = () => { view.setHairColor(hex); mark('#hairRow', hex); }; $('#hairRow').append(b);
    }
    $('#hairSel').onchange = e => view.setHair('hair', e.target.value || null);
    $('#hairSel').value = 'short01'; mark('#hairRow', '#3b2a20'); view.setHair('hair', 'short01');
    faceBox.insertAdjacentHTML('beforeend', `<label>Kaş biçimi</label><select id="browSel">${opts('brow')}</select><label>Kaş rengi</label><div class="sw" id="browRow"></div><label>Kirpik</label><select id="lashSel">${opts('lash')}</select>`);
    for (const [name, hex] of [['Siyah', '#1c1613'], ['Koyu kahve', '#3b2a20'], ['Kahve', '#5a3d2b'], ['Sarı', '#b08a4a'], ['Gri', '#8a8782']]) {
      const b = document.createElement('button'); b.dataset.k = hex; b.title = name; b.setAttribute('aria-label', name); b.style.background = hex;
      b.onclick = () => { view.setBrowColor(hex); mark('#browRow', hex); }; $('#browRow').append(b);
    }
    $('#browSel').onchange = e => view.setHair('brow', e.target.value || null);
    $('#lashSel').onchange = e => view.setHair('lash', e.target.value || null);
    $('#browSel').value = 'eyebrow001'; $('#lashSel').value = 'eyelashes01'; mark('#browRow', '#3b2a20');
    view.setHair('brow', 'eyebrow001'); view.setHair('lash', 'eyelashes01');
    $('#faceReset').onclick = () => {
      $('#mouth').value = 0; $('#mouth_o').textContent = '0'; view.setMouth(0);
      body.p.face = {};
      for (const [k] of FACE) { $('#f_' + k).value = 0; faceOut[k].textContent = '0'; }
      activeFacePreset = 'natural'; syncPreset(); refresh();
    };
    $('#faceFocus').onclick = () => view.focusFace();
    // Üst kıyafet ve pantolon ayrı katmanlardır; yalnızca tam vücut kıyafeti seçildiğinde pantolon kapatılır.
    $('#suitSel').onchange = e => { view.setCloth('suit', e.target.value || null); if (isFullBodyCloth(e.target.value)) { $('#pantsSel').value = ''; view.setCloth('pants', null); } };
    $('#shoeSel').onchange = e => view.setCloth('shoes', e.target.value || null);
    $('#hatSel').onchange = e => view.setCloth('hat', e.target.value || null);
    $('#pantsSel').onchange = e => {
      // Tam vücut tulum/elbise altına ikinci bir pantolon bindirilmesin.
      if (e.target.value && isFullBodyCloth($('#suitSel').value)) { e.target.value = ''; view.setCloth('pants', null); return; }
      view.setCloth('pants', e.target.value || null);
    };
    // giysi rengi: orijinal + hazir renkler (secili giysiye uygulanir, giysi degisince renk korunur)
    const CLOTH_COLORS = [['Orijinal', ''], ['Siyah', '#2a2a2e'], ['Gri', '#8d8f94'], ['Beyaz', '#f2f2f2'], ['Kırmızı', '#c0392b'], ['Pembe', '#d96fa0'], ['Mavi', '#2f6fb5'], ['Yeşil', '#3f8f4f'], ['Sarı', '#e0b830'], ['Kahve', '#7a5230']];
    for (const [kind, rowId] of [['suit', 'suitRow'], ['shoes', 'shoeRow'], ['hat', 'hatRow'], ['pants', 'pantsRow']]) {
      for (const [name, hex] of CLOTH_COLORS) {
        const b = document.createElement('button'); b.dataset.k = hex; b.title = name; b.setAttribute('aria-label', name);
        b.style.background = hex || 'linear-gradient(135deg,#d9a891 50%,#4f6f9f 50%)';
        b.onclick = () => { view.setClothColor(kind, hex || null); mark('#' + rowId, hex); };
        $('#' + rowId).append(b);
      }
      mark('#' + rowId, '');
    }
    $('#skinSel').innerHTML = '<option value="auto">Otomatik</option><option value="none">Düz ten</option>' + Object.entries(SKIN_NAMES).map(([k, n]) => '<option value="' + k + '">' + n + '</option>').join('');
    $('#bodySel').onchange = e => view.setBody(e.target.value || null);
    $('#skinSel').onchange = e => { skinMode = e.target.value === 'none' ? '' : e.target.value; skinKey = undefined; syncSkin(); };
    setEye('brown');
    // hareket listesi (kategorilere göre)
    const box = $('#animBox'), chosen = new Set();
    const none = document.createElement('div'); none.className = 'anim';
    none.innerHTML = '<button class="on" data-id="">Hareketsiz (T-poz)</button>'; box.append(none);
    const setOn = id => box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    none.firstChild.onclick = () => { view.play(null); setOn(''); };
    for (const cat of CATEGORIES) {
      if (!CLIPS.some(x => x.cat === cat.id)) continue;
      const h = document.createElement('h4'); h.textContent = cat.name; box.append(h);
      for (const c of CLIPS.filter(x => x.cat === cat.id)) {
        const row = document.createElement('div'); row.className = 'anim';
        row.innerHTML = `<button data-id="${c.id}">${c.name}</button><input type="checkbox" aria-label="${c.name} GLB'ye ekle">`;
        row.firstChild.onclick = () => { if (c.adult && body.years() < 18) return toast('Bu hareket yalnızca 18 yaş ve üzeri karakterler için açıktır.'); view.play(c.id); setOn(c.id); if (c.cat === 'cift' || c.cat === 'yetiskin') toast('Çift hareket: eş görünmez. Erkek ve kadın rolünü ayrı GLB olarak dışa aktarıp sahnede aynı orijine koyun.'); };
        row.lastChild.onchange = e => e.target.checked ? chosen.add(c.id) : chosen.delete(c.id);
        box.append(row);
      }
    }
    const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => e.hidden = true, Math.max(3500, t.length * 70)); };
    const doExport = async fmt => {
      const btns = [$('#export'), $('#exportGltf')]; btns.forEach(x => x.disabled = true);
      try {
        const minor = body.years() < 18, ids = CLIPS.filter(c => chosen.has(c.id) && !(c.adult && minor)).map(c => c.id);
        if (minor && CLIPS.some(c => chosen.has(c.id) && c.adult)) toast('18 yaş altı karakterde yetişkin hareketleri dışa aktarılmaz.');
        const no = nextExportNo();
        const age = Math.round(body.years());
        const sex = body.p.gender < 0.5 ? 'kadin' : 'erkek';
        const name = `${sex}_${String(no).padStart(4, '0')}_${age}yas.${fmt}`;
        const out = await buildGLB(view, ids, fmt === 'glb');
        const msg = await (fmt === 'glb' ? saveGLB(out, name) : saveGLTF(out, name));
        toast(msg + (ids.length ? ` (${ids.length} hareket)` : ' (hareketsiz)'));
      } catch (e) { err(e); } finally { btns.forEach(x => x.disabled = false); }
    };
    const AB = window.AndroidBridge;
    window.onAdInfo = m => toast(m);
    window.onExportGranted = k => Promise.resolve(doExport(k)).then(() => { try { AB.showInterstitial(); } catch (e) {} });
    const gated = k => (AB && AB.requestExport) ? AB.requestExport(k) : doExport(k);
    $('#export').onclick = () => gated('glb');
    $('#exportGltf').onclick = () => gated('gltf');
    const pb = $('#privBtn'), ab = $('#aboutBtn');
    const privSync = () => { try { if (pb && AB && AB.privacyRequired) pb.hidden = !AB.privacyRequired(); } catch (e) {} };
    if (pb) pb.onclick = () => { try { AB.showPrivacyOptions(); } catch (e) {} };
    if (ab) ab.addEventListener('click', privSync);
    if ($('#adFreeBtn')) $('#adFreeBtn').onclick = () => AB && AB.watchForAdFree && AB.watchForAdFree();
    if ($('#adFreeExp')) $('#adFreeExp').onclick = () => AB && AB.offerRewardedInterstitial && AB.offerRewardedInterstitial();
    
    /* panel yüksekliği ve sekmeler: js/ui.js */
    addEventListener('resize', syncInset);
    // ---- karakter ayarlarını uygulama (yazıdan ve rastgele üretim) ----
    const HAIR_C = { black: '#1c1613', darkbrown: '#3b2a20', brown: '#6a4630', red: '#8a3f1f', blond: '#c9a35a', gray: '#9a9893' };
    const BROW_C = { black: '#1c1613', darkbrown: '#3b2a20', brown: '#5a3d2b', blond: '#b08a4a', gray: '#8a8782' };
    const CLOTH_C = { original: '', white: '#f2f2f2', black: '#2a2a2e', gray: '#8d8f94', red: '#c0392b', pink: '#d96fa0', blue: '#2f6fb5', green: '#3f8f4f', yellow: '#e0b830', brown: '#7a5230' };
    // 18 yas alti karakterlere uygunsuz giysi engeli
function minorSafe(o) {
  if (!o) return o;
  const fem = Number(o.gender) < 50;
  const okG = g => !g || g === 'unisex' || (fem ? g === 'female' : g === 'male');
  for (const kind of ['suit', 'shoes', 'hat', 'pants']) {
    const cur = (data.clothes.variants || []).find(x => x.kind === kind && x.name === o[kind]);
    if (cur && !okG(cur.gender)) {
      const alt = (data.clothes.variants || []).find(x => x.kind === kind && okG(x.gender));
      o[kind] = alt ? alt.name : 'none';
    }
  }
  if (!fem && o.hair && /long|bob|braid|ponytail/i.test(o.hair) && !o.hairLocked) o.hair = 'short01';
  // Iskelet eslesmesi dusuk kiyafetler gecici olarak devre disi (kopuk/delik gorunumu)
  for (const kind of ['suit', 'shoes', 'hat', 'pants']) {
    if (CLOTH_QUALITY_BLOCKLIST.has(o[kind])) {
      const alt = (data.clothes.variants || []).find(x => x.kind === kind && !CLOTH_QUALITY_BLOCKLIST.has(x.name) && okG(x.gender));
      o[kind] = alt ? alt.name : 'none';
    }
  }
  if (isFullBodyCloth(o.suit)) o.pants = 'none';
  if (!isMinorYears(Number(o.age))) return o;
  const safeOf = kind => { const v = (data.clothes.variants || []).find(x => x.kind === kind && minorAllows(x) && okG(x.gender) && !CLOTH_QUALITY_BLOCKLIST.has(x.name)); return v ? v.name : 'none'; };
  for (const kind of ['suit', 'hat', 'shoes']) {
    const cur = data.clothes.variants.find(x => x.kind === kind && x.name === o[kind]);
    if (cur && !minorAllows(cur)) o[kind] = safeOf(kind);
  }
  if (!o.suit || o.suit === 'none') o.suit = safeOf('suit');
  o.pants = 'none';
  o.body = 'standard';
  return o;
}
// Gorunum tipi: dort secenek esit olasilikli
const RACE_WEIGHTS = [['as', 25], ['af', 25], ['mix', 25], ['eu', 25]];
function pickRaceWeighted() {
  const total = RACE_WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [name, w] of RACE_WEIGHTS) { if ((r -= w) < 0) return name; }
  return 'as';
}
// Yuz ozelliklerinde dogal cesitlilik (milliyete gore degil, sinirli rastgele kayma)
function faceVary(f) {
  const out = {};
  for (const [k] of FACE) {
    const base = Number((f && f[k]) || 0);
    const v = base + (Math.random() * 2 - 1) * 0.25;
    out[k] = Math.max(-1, Math.min(1, +v.toFixed(3)));
  }
  return out;
}
const firstCloth = (kind, gender) => {
      const list = data.clothes.variants.filter(v => v.kind === kind &&
        (v.gender === gender || v.gender === 'unisex') &&
        !CLOTH_QUALITY_BLOCKLIST.has(v.name) && !RANDOM_CLOTH_EXCLUDE.test(v.name) &&
        (kind !== 'suit' || !UNIFORM.test(v.name)));
      const preferred = list.find(v => v.gender === gender) || list[0];
      return preferred ? preferred.name : 'none';
    };
    const num = (v, lo, hi) => { const n = typeof v === 'string' ? parseFloat(v) : v; return typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
    const pick = (v, list) => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; return list.includes(s) ? s : null; };
    const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
    const applyChar = async (o, options = {}) => {
      let n;
      if ((n = num(o.gender, 0, 100)) !== null) body.p.gender = n / 100;
      if ((n = num(o.age, 1, 90)) !== null) body.p.age = ageFromYears(n);
      if ((n = num(o.weight, 0, 100)) !== null) { body.p.weight = n / 100; $('#weight').value = Math.round(n); }
      if ((n = num(o.muscle, 0, 100)) !== null) { body.p.muscle = n / 100; $('#muscle').value = Math.round(n); }
      if ((n = num(o.height, 90, 110)) !== null) { heightScale = n / 100; $('#height').value = Math.round(n); $('#heightOut').textContent = Math.round(n) + '%'; }
      activeBodyPreset = ''; syncBodyControls(); syncBodyPreset(); syncRegionControls();
      const rc = pick(o.race, ['eu', 'as', 'af', 'mix']);
      if (rc) { body.p.race = { eu: [0, 0, 1], as: [0, 1, 0], af: [1, 0, 0], mix: [1 / 3, 1 / 3, 1 / 3] }[rc]; mark('#raceRow', rc); }
      if (o.face && typeof o.face === 'object' && !Array.isArray(o.face)) {
        body.p.face = {};
        for (const [k] of FACE) {
          const v = Math.round(num(o.face[k], -100, 100) || 0);
          if (v) body.p.face[k] = v / 100;
          $('#f_' + k).value = v; faceOut[k].textContent = v > 0 ? '+' + v : v;
        }
      }
      refresh(true);
      await nextFrame(); await nextFrame();   // cinsiyete göre giysi/vücut listeleri dolsun
      const ey = pick(o.eye, Object.keys(EYE_COLORS)); if (ey) setEye(ey);
      if (typeof o.hair === 'string') {
        const h = o.hair.trim().toLowerCase(), names = data.hair.variants.filter(v => v.kind === 'hair').map(v => v.name);
        const name = (h === 'none' || h === '') ? '' : names.includes(h) ? h : null;
        if (name !== null) { $('#hairSel').value = name; view.setHair('hair', name || null); }
      }
      const hc = pick(o.hair_color, Object.keys(HAIR_C));
      if (hc) { view.setHairColor(HAIR_C[hc]); mark('#hairRow', HAIR_C[hc]); }
      const bc = pick(o.brow_color, Object.keys(BROW_C)) || (hc ? (hc === 'red' ? 'brown' : hc) : null);
      if (bc) { view.setBrowColor(BROW_C[bc]); mark('#browRow', BROW_C[bc]); }
      const bd = pick(o.body, ['standard', 'muscle']);
      if (bd) {
        const sel = $('#bodySel'), opt = [...sel.options].find(x => x.value !== '');
        const v = bd === 'muscle' && opt ? opt.value : '';
        sel.value = v; view.setBody(v || null);
      }
      for (const [kind, id, rowId] of [['suit', 'suitSel', 'suitRow'], ['shoes', 'shoeSel', 'shoeRow'], ['hat', 'hatSel', 'hatRow'], ['pants', 'pantsSel', 'pantsRow']]) {
        const sel = $('#' + id);
        if (typeof o[kind] === 'string') {
          const t = o[kind].trim().toLowerCase(), val = t === 'none' ? '' : t;
          if (val === '' || [...sel.options].some(x => x.value === val)) { sel.value = val; view.setCloth(kind, val || null); }
        }
        const cc = pick(o[kind + '_color'], Object.keys(CLOTH_C));
        if (cc) { view.setClothColor(kind, CLOTH_C[cc] || null); mark('#' + rowId, CLOTH_C[cc]); }
      }
      refresh();
      if (!options.silent) toast(typeof o.not === 'string' && o.not.trim() ? o.not.trim().slice(0, 240) : 'Karakter hazır');
    };

    // Kontrollü kombinasyon üretimi: uyumlu karakter temaları + geniş varyasyon havuzu.
    const randomPick = list => list[Math.floor(Math.random() * list.length)];
    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const vary = (base, spread, min = -100, max = 100) => Math.max(min, Math.min(max, base + randomInt(-spread, spread)));
    const RANDOM_ARCHETYPES = [
      { gender: 0, ageMin: 7, ageMax: 12, muscle: 32, weight: 40, height: 96, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 8, ageMax: 13, muscle: 45, weight: 45, height: 98, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 14, ageMax: 19, muscle: 36, weight: 42, height: 99, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 15, ageMax: 19, muscle: 55, weight: 48, height: 103, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 21, ageMax: 29, muscle: 34, weight: 43, height: 101, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 22, ageMax: 30, muscle: 60, weight: 50, height: 105, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 30, ageMax: 39, muscle: 43, weight: 52, height: 99, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 31, ageMax: 40, muscle: 50, weight: 56, height: 101, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 40, ageMax: 49, muscle: 38, weight: 48, height: 98, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 41, ageMax: 50, muscle: 54, weight: 58, height: 102, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 65, ageMax: 78, muscle: 30, weight: 54, height: 96, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 66, ageMax: 80, muscle: 38, weight: 58, height: 99, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 75, ageMax: 90, muscle: 25, weight: 62, height: 94, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 76, ageMax: 90, muscle: 32, weight: 64, height: 97, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 50, ageMax: 64, muscle: 42, weight: 58, height: 97, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 51, ageMax: 64, muscle: 48, weight: 60, height: 100, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 20, ageMax: 28, muscle: 55, weight: 48, height: 105, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 20, ageMax: 29, muscle: 78, weight: 43, height: 108, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 25, ageMax: 35, muscle: 28, weight: 38, height: 103, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 27, ageMax: 37, muscle: 42, weight: 62, height: 98, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 35, ageMax: 45, muscle: 60, weight: 66, height: 96, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 36, ageMax: 46, muscle: 35, weight: 42, height: 104, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 45, ageMax: 55, muscle: 48, weight: 57, height: 100, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 45, ageMax: 55, muscle: 65, weight: 52, height: 106, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 55, ageMax: 65, muscle: 25, weight: 48, height: 94, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 55, ageMax: 65, muscle: 28, weight: 50, height: 97, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 6, ageMax: 10, muscle: 42, weight: 46, height: 94, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 10, ageMax: 14, muscle: 52, weight: 49, height: 97, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 11, ageMax: 15, muscle: 30, weight: 38, height: 96, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 12, ageMax: 16, muscle: 65, weight: 55, height: 100, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 16, ageMax: 20, muscle: 48, weight: 50, height: 101, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 17, ageMax: 21, muscle: 40, weight: 43, height: 103, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 22, ageMax: 32, muscle: 70, weight: 58, height: 106, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 24, ageMax: 34, muscle: 30, weight: 36, height: 102, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 32, ageMax: 42, muscle: 32, weight: 62, height: 95, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 33, ageMax: 43, muscle: 82, weight: 55, height: 109, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 42, ageMax: 52, muscle: 50, weight: 44, height: 104, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 43, ageMax: 53, muscle: 44, weight: 66, height: 96, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 52, ageMax: 62, muscle: 35, weight: 64, height: 95, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 53, ageMax: 63, muscle: 70, weight: 46, height: 108, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 62, ageMax: 72, muscle: 55, weight: 52, height: 101, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 63, ageMax: 73, muscle: 58, weight: 60, height: 103, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 70, ageMax: 82, muscle: 20, weight: 70, height: 92, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 70, ageMax: 82, muscle: 24, weight: 68, height: 95, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 18, ageMax: 25, muscle: 45, weight: 55, height: 97, face: { eyesize: 10, eyeopen: 8, eyetilt: 5, brow: 4, mouthw: 7, lips: 9, cheek: 8 } },
      { gender: 100, ageMin: 19, ageMax: 26, muscle: 68, weight: 47, height: 107, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } },
      { gender: 0, ageMin: 28, ageMax: 38, muscle: 25, weight: 35, height: 105, face: { eyesize: 5, eyeopen: 5, nosesize: 3, mouthw: 5, lips: 6, cheek: 4 } },
      { gender: 100, ageMin: 29, ageMax: 39, muscle: 35, weight: 70, height: 94, face: { brow: -7, nosewidth: 5, chinw: 9, chinfwd: 9, headw: 3 } },
      { gender: 0, ageMin: 38, ageMax: 48, muscle: 75, weight: 60, height: 108, face: { eyesize: 3, eyeopen: -8, eyedist: -6, eyetilt: -7, brow: 10, nosesize: 12, nosewidth: 10, mouthw: -8, lips: -6, chinw: 12, cheek: -10, headw: 8 } },
      { gender: 100, ageMin: 39, ageMax: 49, muscle: 25, weight: 38, height: 100, face: { brow: -4, nosewidth: 3, mouthw: 4, chinw: 8, chinfwd: 7 } }
    ];
    const randomColor = list => randomPick(list);
    // Kıyafet renkleri: giysi başına ayrı, doğal paletler ('original' = giysinin kendi dokusu).
    // Canlı renkler (kırmızı, pembe, mavi, yeşil, sarı) iki parçada tekrar etmez; üç parça asla aynı renk olmaz.
    const VIVID = ['red', 'pink', 'blue', 'green', 'yellow'];
    const SUIT_PAL = ['original', 'original', 'black', 'gray', 'white', 'red', 'pink', 'blue', 'green', 'yellow', 'brown'];
    const PANTS_PAL = ['original', 'original', 'black', 'gray', 'blue', 'brown', 'green', 'white'];
    const SHOES_PAL = ['original', 'black', 'black', 'brown', 'brown', 'gray', 'white'];
    function randomOutfitColors() {
      let s, p, h;
      for (let i = 0; i < 30; i++) {
        s = randomPick(SUIT_PAL); p = randomPick(PANTS_PAL); h = randomPick(SHOES_PAL);
        const cs = [s, p, h].filter(c => c !== 'original'), vv = cs.filter(c => VIVID.includes(c));
        const dupVivid = new Set(vv).size < vv.length;
        const allSame = cs.length === 3 && new Set(cs).size === 1;
        const twoSame = s !== 'original' && s === h && VIVID.includes(s);
        if (!dupVivid && !allSame && !twoSame) break;
      }
      return { suit: s, pants: p, shoes: h };
    }
    let randomGenerationInProgress = false;
    $('#randomChar').onclick = async () => {
      const btn = $('#randomChar');
      // Çift dokunma veya eşzamanlı çağrılar ikinci üretimi başlatamasın.
      if (randomGenerationInProgress || btn.disabled) return;
      randomGenerationInProgress = true;
      btn.disabled = true;
      window.__communityThemeResult = null;
      let activeCommunityTheme = null;
      try {
        const wv = (window.__wish && window.__wish.ov) || {};
        activeCommunityTheme = window.__communityTheme || null;
        const themeMatchedSlots = [];
        const themeFallbackSlots = [];
        let pool = RANDOM_ARCHETYPES;
        if (wv.gender !== undefined) pool = pool.filter(a => a.gender === wv.gender);
        if (wv.age !== undefined) pool = pool.slice().sort((a, b) => Math.abs((a.ageMin + a.ageMax) / 2 - wv.age) - Math.abs((b.ageMin + b.ageMax) / 2 - wv.age)).slice(0, 4);
        const base = randomPick(pool);
        const genderValue = base.gender;
        const gender = genderValue >= 50 ? 'male' : 'female';
        const clothing = (kind, allowFullBody = true) => {
          const list = data.clothes.variants.filter(v => v.kind === kind &&
            !UNIFORM.test(v.name) && !RANDOM_CLOTH_EXCLUDE.test(v.name) &&
            !CLOTH_QUALITY_BLOCKLIST.has(v.name) &&
            (v.gender === gender || v.gender === 'unisex') &&
            (kind !== 'suit' || allowFullBody || !isFullBodyCloth(v.name)));
          if (!list.length) return 'none';
          const keywords = activeCommunityTheme && activeCommunityTheme.keywords && activeCommunityTheme.keywords[kind];
          if (keywords && keywords.length) {
            const themed = list.filter(v => {
              const name = String(v.name || '').toLowerCase();
              return keywords.some(word => name.includes(String(word).toLowerCase()));
            });
            if (themed.length) {
              if (!themeMatchedSlots.includes(kind)) themeMatchedSlots.push(kind);
              const specificThemed = themed.filter(v => v.gender === gender);
              return randomPick(specificThemed.length ? specificThemed : themed).name;
            }
            if (!themeFallbackSlots.includes(kind)) themeFallbackSlots.push(kind);
          }
          const specific = list.filter(v => v.gender === gender);
          return randomPick(specific.length ? specific : list).name;
        };
        const hairs = data.hair.variants.filter(v => v.kind === 'hair');
        const brows = data.hair.variants.filter(v => v.kind === 'brow');
        const lashes = data.hair.variants.filter(v => v.kind === 'lash');
        const hair = hairs.length ? randomPick(hairs).name : 'none';
        const race = pickRaceWeighted();
        const hairColor = randomColor(['black', 'darkbrown', 'brown', 'red', 'blond', 'gray']);
        const face = {};
        for (const [key, value] of Object.entries(base.face)) face[key] = vary(value, 12);
        // Her üretimde yüzün birkaç özelliği de bağımsız ama ölçülü değişir.
        for (const [key, spread] of Object.entries({ eyesize: 8, eyeopen: 8, eyedist: 7, eyetilt: 8, brow: 8, nosesize: 9, nosewidth: 8, nosetip: 8, mouthw: 8, lips: 8, chinw: 8, chinfwd: 8, cheek: 8, ear: 6, forehead: 7, headw: 7 })) {
          if (face[key] === undefined || Math.random() < 0.42) face[key] = randomInt(-spread, spread);
        }
        const hat = clothing('hat');
        const themeColors = activeCommunityTheme && activeCommunityTheme.colors;
        const oc = themeColors ? {
          suit: randomColor(themeColors.suit || SUIT_PAL),
          pants: randomColor(themeColors.pants || PANTS_PAL),
          shoes: randomColor(themeColors.shoes || SHOES_PAL)
        } : randomOutfitColors();
        const o = {
          age: randomInt(base.ageMin, base.ageMax), gender: genderValue,
          weight: vary(base.weight, 10, 30, 68), muscle: vary(base.muscle, 13, 20, 88),
          height: vary(base.height, 6, 94, 108), race,
          body: base.ageMin >= 18 && base.ageMax <= 60 && base.muscle > 68 && Math.random() < 0.55 ? 'muscle' : 'standard',
          eye: randomColor(Object.keys(EYE_COLORS)), hair,
          hair_color: hairColor, brow_color: hairColor === 'red' ? 'brown' : hairColor,
          face: faceVary(face), suit: clothing('suit'), suit_color: oc.suit,
          shoes: clothing('shoes'), shoes_color: oc.shoes,
          pants: 'none', pants_color: oc.pants,
          hat, hat_color: randomColor(['black', 'gray', 'red', 'blue', 'brown'])
        };
        if (isFullBodyCloth(o.suit)) o.pants = 'none';
        else {
          const bottom = clothing('pants');
          o.pants = bottom !== 'none' ? bottom : firstCloth('pants', gender);
        }
        applyWish(o, window.__wish && window.__wish.ov, data);
        // Topluluk teması, metin isteğinden sonra da kıyafetleri kendi uyumlu havuzundan seçer.
        if (activeCommunityTheme && activeCommunityTheme.id !== 'mixed') {
          themeMatchedSlots.length = 0;
          themeFallbackSlots.length = 0;
          const themeGender = Number(o.gender) >= 50 ? 'male' : 'female';
          // Topluluk karakterinin son cinsiyetine göre doğru kıyafet havuzu kullanılır.
          const pickThemeClothing = kind => {
            const beachAllow = activeCommunityTheme.id === 'beach' && activeCommunityTheme.allowedModels;
            if (beachAllow) {
              const allowed = (beachAllow[themeGender] && beachAllow[themeGender][kind]) || [];
              const exact = data.clothes.variants.filter(v => v.kind === kind &&
                allowed.includes(v.name) &&
                (v.gender === themeGender || v.gender === 'unisex'));
              if (exact.length) {
                if (!themeMatchedSlots.includes(kind)) themeMatchedSlots.push(kind);
                return randomPick(exact).name;
              }
              if (allowed.length && !themeFallbackSlots.includes(kind)) themeFallbackSlots.push(kind);
              return 'none';
            }
            const candidates = data.clothes.variants.filter(v => v.kind === kind &&
              !UNIFORM.test(v.name) && !RANDOM_CLOTH_EXCLUDE.test(v.name) &&
              !CLOTH_QUALITY_BLOCKLIST.has(v.name) &&
              (v.gender === themeGender || v.gender === 'unisex'));
            const words = activeCommunityTheme.keywords && activeCommunityTheme.keywords[kind];
            const themed = words && words.length ? candidates.filter(v => words.some(word => String(v.name || '').toLowerCase().includes(String(word).toLowerCase()))) : [];
            if (themed.length) {
              if (!themeMatchedSlots.includes(kind)) themeMatchedSlots.push(kind);
              const exact = themed.filter(v => v.gender === themeGender);
              return randomPick(exact.length ? exact : themed).name;
            }
            if (words && words.length && !themeFallbackSlots.includes(kind)) themeFallbackSlots.push(kind);
            if (activeCommunityTheme.strict) return 'none';
            const exact = candidates.filter(v => v.gender === themeGender);
            return randomPick(exact.length ? exact : candidates)?.name || 'none';
          };
          if (activeCommunityTheme.id === 'beach') {
            // Plaj: ayakkabı/şapka yok. Kadınlarda mayo/bikini/askılı + kısa alt;
            // erkeklerde yalnızca deniz şortu/kısa şort, üst giyim yok.
            o.suit = pickThemeClothing('suit');
            const onePieceModels = ['elvs_vintage_swimwear1_50s_strapless', 'mindfront_f_one-piece_swimsuit_01', 'punkduck_one_piece_bikini01'];
            o.pants = onePieceModels.includes(o.suit) ? 'none' : pickThemeClothing('pants');
            o.shoes = 'none';
            o.hat = 'none';
          } else {
            o.suit = pickThemeClothing('suit');
            o.shoes = pickThemeClothing('shoes');
            o.hat = pickThemeClothing('hat');
            if (isFullBodyCloth(o.suit)) o.pants = 'none';
            else o.pants = pickThemeClothing('pants');
          }
        }
        // Metinle verilen isteklerden sonra da cinsiyet/tek parça kurallarını koru.
        const finalGender = Number(o.gender) >= 50 ? 'male' : 'female';
        const validCloth = (kind, name) => data.clothes.variants.some(v =>
          v.kind === kind && v.name === name &&
          (v.gender === finalGender || v.gender === 'unisex') &&
          !CLOTH_QUALITY_BLOCKLIST.has(v.name));
        for (const kind of ['suit', 'pants', 'shoes', 'hat']) {
          if (o[kind] && o[kind] !== 'none' && !validCloth(kind, o[kind])) {
            o[kind] = (activeCommunityTheme?.id === 'beach' || activeCommunityTheme?.strict) ? 'none' : firstCloth(kind, finalGender);
          }
        }
        if (activeCommunityTheme?.id === 'beach') {
          // Son doğrulama aşamasında da plaj kuralları korunur; genel gardırop fallback'i yasak.
          o.shoes = 'none';
          o.hat = 'none';
          if (finalGender === 'male') o.suit = 'none';
          if (!o.pants || o.pants === 'none') {
            const allowed = activeCommunityTheme.allowedModels?.[finalGender]?.pants || [];
            const valid = data.clothes.variants.filter(v => v.kind === 'pants' && allowed.includes(v.name) &&
              (v.gender === finalGender || v.gender === 'unisex'));
            o.pants = valid.length ? randomPick(valid).name : 'none';
          }
        } else if (isFullBodyCloth(o.suit)) o.pants = 'none';
        else if ((!o.pants || o.pants === 'none') && !activeCommunityTheme?.strict) o.pants = firstCloth('pants', finalGender);
        await applyChar(minorSafe(o), { silent: true });
        window.__communityThemeResult = activeCommunityTheme ? {
          matchedSlots: [...themeMatchedSlots],
          fallbackSlots: [...themeFallbackSlots]
        } : null;
        // Kaş ve kirpik varyasyonlarını da mevcut seçim alanlarına uygula.
        if (brows.length) { const b = randomPick(brows).name; $('#browSel').value = b; view.setHair('brow', b); }
        if (lashes.length) { const l = randomPick(lashes).name; $('#lashSel').value = l; view.setHair('lash', l); }
      } catch (e) {
        const message = e.message || String(e);
        window.__communityThemeResult = activeCommunityTheme ? { error: message } : null;
        toast('Karakter oluşturulamadı: ' + message);
      }
      finally { randomGenerationInProgress = false; btn.disabled = false; }
    };
    $('#applyChar').onclick = async () => {
      const btn = $('#applyChar'), text = $('#wish').value.trim();
      if (!text) { toast('Önce istediğin karakteri yaz'); return; }
      const w = parseWish(text);
      btn.disabled = true; window.__wish = w;
      try { await $('#randomChar').onclick(); }
      finally { window.__wish = null; btn.disabled = false; }
      toast((w.summary.length ? 'Anlaşılan: ' + w.summary.join(', ') + '. Yazmadıkların rastgele seçildi.' : 'Yazıdan bir özellik anlaşılamadı, rastgele oluşturuldu.') + (w.notes ? ' ' + w.notes : '') + (w.ov.missing && w.ov.missing.length ? ' ' + w.ov.missing.join(', ') + ' uygulamada yok.' : ''));
    };
    mark('#raceRow', 'eu');
    window.mh = { view, body };
    $('#loading').remove(); refresh(true); requestAnimationFrame(() => requestAnimationFrame(syncInset));
  } catch (e) { err(e); }
})();
