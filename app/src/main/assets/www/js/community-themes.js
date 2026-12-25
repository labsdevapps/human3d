// Human3D topluluk temaları. Kıyafet anahtarları mevcut 3B gardırop varyant adlarında aranır.
export const COMMUNITY_THEMES = Object.freeze({
  beach: {
    id: 'beach', name: 'Plaj', slug: 'plaj',
    description: 'Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir.',
    // Plajda yalnızca deniz/plaj kıyafetleri. Eşleşmeyen parça "none" kalır;
    // günlük pantolon, elbise, mont veya ayakkabıyla doldurulmaz.
    allowedModels: {
      female: {
        suit: ['elvs_all_tied_up_bikini', 'elvs_bandeau_swimwear_top_1', 'elvs_vintage_swimwear1_50s_strapless', 'mindfront_f_one-piece_swimsuit_01', 'punkduck_one_piece_bikini01', 'elvs_ladies_tank1', 'elvs_lara_tank1', 'punkduck_spaghetti_strap_tank_top', 'punkduck_tube_top', 'punkduck_sleeveless_crop_top', 'mindfront_tank_top_01'],
        pants: ['elvs_retro_girly_shorts1', 'punkduck_female_short_jeans']
      },
      male: {
        suit: [],
        pants: ['elvs_male_swim_shorts1', 'mindfront_male_swimming_trunks_01', 'mindfront_male_swimming_trunks_02', 'mindfront_male_swimming_trunks_03', 'elvs_male_trouser_short_1', 'elvs_male_trouser_short_2']
      }
    },
    colors: {
      suit: ['original', 'white', 'blue', 'pink', 'yellow', 'green'],
      pants: ['original', 'blue', 'white', 'black']
    }
  },
  city: {
    id: 'city', name: 'Şehir yaşamı', slug: 'sehir',
    description: 'Günlük şehir giyimi ve modern kombinler.',
    strict: true,
    keywords: {
      suit: ['casual', 'shirt', 'tshirt', 'jacket', 'hoodie', 'top', 'blouse', 'sweater', 'cardigan', 'dress', 'skirt'],
      pants: ['jean', 'denim', 'trouser', 'pants', 'pant', 'skirt', 'short'],
      shoes: ['sneaker', 'shoe', 'boot', 'loafer', 'heel', 'flat'],
      hat: ['cap', 'hat', 'beanie', 'fedora']
    },
    colors: { suit: ['original', 'black', 'gray', 'white', 'blue', 'brown'], pants: ['original', 'black', 'blue', 'gray'], shoes: ['original', 'white', 'black', 'brown'] }
  },
  sport: {
    id: 'sport', name: 'Spor', slug: 'spor',
    description: 'Antrenman, koşu ve takım sporlarına uygun spor giyimi.',
    strict: true,
    keywords: {
      suit: ['sport', 'sportsuit', 'athletic', 'tracksuit', 'jersey', 'tennis'],
      pants: ['sport', 'tracksuit', 'legging', 'athletic', 'tennis', 'short'],
      shoes: ['sneaker', 'running', 'tennis', 'trainer', 'sport'],
      hat: ['sport', 'cap']
    },
    colors: {
      suit: ['original', 'blue', 'red', 'black', 'white', 'green', 'yellow'],
      pants: ['original', 'black', 'blue', 'gray', 'red'],
      shoes: ['original', 'white', 'black', 'gray']
    }
  },
  business: {
    id: 'business', name: 'İş dünyası', slug: 'is_dunyasi',
    description: 'Ofis, iş görüşmesi ve profesyonel çalışma ortamına uygun resmi giyim.',
    strict: true,
    keywords: {
      suit: ['business', 'formal', 'office', 'blazer', 'suit', 'dress shirt', 'pencil skirt', 'formal dress'],
      pants: ['formal', 'business', 'trouser', 'slack', 'suit pants', 'pencil skirt'],
      shoes: ['formal', 'dress shoe', 'oxford', 'loafer', 'heel', 'pump'],
      hat: ['formal', 'business']
    },
    colors: {
      suit: ['original', 'black', 'gray', 'blue', 'white', 'brown'],
      pants: ['original', 'black', 'gray', 'blue'],
      shoes: ['original', 'black', 'brown']
    }
  },
  events: {
    id: 'events', name: 'Düğün ve davet', slug: 'dugun_davet',
    description: 'Düğün, nişan, gala, mezuniyet ve özel davetler için şık/resmî giyim.',
    strict: true,
    keywords: {
      suit: ['wedding', 'gown', 'evening', 'formal', 'elegant', 'dress', 'suit', 'female_elegantsuit', 'male_elegantsuit'],
      pants: ['formal', 'suit', 'trouser', 'slack', 'elegant'],
      shoes: ['heel', 'formal', 'dress', 'shoe', 'elegant'],
      hat: ['formal', 'fascinator', 'elegant']
    },
    colors: {
      suit: ['original', 'black', 'white', 'blue', 'pink', 'red', 'purple', 'silver'],
      pants: ['original', 'black', 'gray', 'blue'],
      shoes: ['original', 'black', 'brown', 'white']
    }
  },
  village: {
    id: 'village', name: 'Köy yaşamı', slug: 'koy_yasami',
    description: 'Köy gündeliği, tarla ve çiftlik işleri için sade, rahat kırsal giyim.',
    strict: true,
    keywords: {
      suit: ['farmer', 'work', 'overall', 'coverall', 'shirt', 'tunic', 'casual'],
      pants: ['work', 'overall', 'coverall', 'jean', 'casual', 'trouser'],
      shoes: ['boot', 'work', 'shoe'],
      hat: ['farmer', 'straw', 'hat']
    },
    colors: {
      suit: ['original', 'brown', 'green', 'blue', 'gray', 'beige'],
      pants: ['original', 'blue', 'brown', 'gray'],
      shoes: ['original', 'brown', 'black']
    }
  },
  winter: {
    id: 'winter', name: 'Kış yaşamı', slug: 'kis',
    description: 'Soğuk havaya uygun kalın dış giyim ve uzun pantolon tonlarında kış kombinleri.',
    strict: true,
    keywords: {
      // Yalnızca depodaki mevcut kıyafet adlarıyla eşleşen parçalar seçilir.
      suit: ['jacket', 'coat', 'winter', 'sweater', 'cardigan', 'hoodie'],
      pants: ['winter', 'trouser', 'jean', 'warm', 'coveralls'],
      shoes: ['boot', 'winter', 'shoe'],
      hat: ['beanie', 'winter', 'hat', 'cap']
    },
    colors: {
      suit: ['original', 'black', 'gray', 'blue', 'brown', 'red', 'green'],
      pants: ['original', 'black', 'blue', 'gray', 'brown'],
      shoes: ['original', 'black', 'brown']
    }
  },
  tourism: {
    id: 'tourism', name: 'Turizm', slug: 'turizm',
    description: 'Şehir gezisi, kültür turu, doğa yürüyüşü ve tatil seyahatleri için rahat günlük kombinler.',
    strict: true,
    keywords: {
      suit: ['travel', 'casual', 'shirt', 'tshirt', 'jacket', 'top', 'blouse', 'sweater'],
      pants: ['short', 'casual', 'jean', 'trouser', 'pant'],
      shoes: ['sneaker', 'sandal', 'shoe', 'boot', 'hiking'],
      hat: ['sun', 'cap', 'hat']
    },
    colors: {
      suit: ['original', 'blue', 'white', 'green', 'yellow', 'beige'],
      pants: ['original', 'blue', 'black', 'white', 'gray'],
      shoes: ['original', 'white', 'brown', 'black']
    }
  },
  education: {
    id: 'education', name: 'Eğitim', slug: 'egitim',
    description: 'Öğretmen, öğrenci ve akademik personel için okul, kampüs ve sınıf ortamına uygun sade günlük giyim.',
    strict: true,
    keywords: {
      suit: ['teacher', 'school', 'casual', 'shirt', 'sweater', 'cardigan', 'blouse', 'tshirt'],
      pants: ['casual', 'trouser', 'jean', 'skirt', 'pant'],
      shoes: ['flat', 'sneaker', 'shoe', 'loafer'],
      hat: ['teacher', 'school', 'hat', 'cap']
    },
    colors: {
      suit: ['original', 'blue', 'gray', 'black', 'white', 'brown'],
      pants: ['original', 'blue', 'black', 'gray'],
      shoes: ['original', 'black', 'white', 'brown']
    }
  },
  fantasy: {
    id: 'fantasy', name: 'Fantastik', slug: 'fantastik',
    description: 'Fantastik, masalsı ve Orta Çağ esintili karakter kostümleri.',
    strict: true,
    keywords: {
      suit: ['fantasy', 'medieval', 'robe', 'tunic', 'cloak', 'armor', 'dress', 'wizard'],
      pants: ['medieval', 'fantasy', 'trouser', 'robe', 'armor'],
      shoes: ['boot', 'medieval', 'fantasy'],
      hat: ['wizard', 'medieval', 'hat', 'hood', 'fantasy']
    },
    colors: {
      suit: ['original', 'black', 'brown', 'red', 'green', 'blue', 'purple', 'gold'],
      pants: ['original', 'black', 'brown', 'gray'],
      shoes: ['original', 'black', 'brown']
    }
  },
  mixed: {
    id: 'mixed', name: 'Karışık topluluk', slug: 'karisik',
    description: 'Farklı giyim tarzları aynı toplulukta rastgele karıştırılır.',
    keywords: {}, colors: null
  }
});

const normalize = value => String(value || '').toLocaleLowerCase('tr')
  .replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const CUSTOM_ALIASES = [
  ['beach', ['plaj', 'sahil', 'deniz', 'yaz tatili', 'havuz']],
  ['city', ['sehir', 'sokak', 'gundelik', 'mahalle']],
  ['sport', ['spor', 'fitness', 'futbol', 'basketbol', 'tenis']],
  ['business', ['is dunyasi', 'ofis', 'is yeri', 'kurumsal']],
  ['events', ['dugun', 'davet', 'tören', 'toren', 'mezuniyet']],
  ['village', ['koy', 'kirsal', 'ciftlik', 'tarim']],
  ['winter', ['kis', 'kar', 'soguk', 'dag']],
  ['tourism', ['turizm', 'gezi', 'seyahat', 'tatil']],
  ['education', ['egitim', 'okul', 'universite', 'kampus']],
  ['fantasy', ['fantastik', 'orta cag', 'buyu', 'buyucu', 'tarihsel']]
];

export function resolveCommunityTheme(id, customName = '') {
  if (id !== 'custom') return COMMUNITY_THEMES[id] || COMMUNITY_THEMES.mixed;
  const name = String(customName || '').trim().slice(0, 32);
  const normalized = normalize(name);
  const match = CUSTOM_ALIASES.find(([, words]) => words.some(word => normalized.includes(normalize(word))));
  const base = match ? COMMUNITY_THEMES[match[0]] : COMMUNITY_THEMES.mixed;
  const slug = normalized.replace(/\s+/g, '_').slice(0, 28) || 'ozel';
  return { ...base, id: 'custom', baseId: base.id, name, slug, custom: true };
}
