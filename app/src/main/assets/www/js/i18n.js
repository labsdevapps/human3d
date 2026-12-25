/* Device-aware UI translations. Keeps the existing layout and controls intact. */
(() => {
  const KEY = 'mh3d.language';
  const device = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
  const supported = ['en','tr','es','pt','ru','fr','id'];
  const detected = supported.find(x => device === x || device.startsWith(x + '-')) || 'en';
  let lang = detected;
  try {
    const saved = localStorage.getItem(KEY);
    if (supported.includes(saved)) lang = saved;
  } catch (_) {}

  const phrases = {
    'Language / Dil':'Language','Dil':'Language','Yüz & Saç':'Face & Hair','İstediğim karakter':'My Character','Yazdığımdan karakteri oluştur':'Create Character from Text',
    'Rastgele karakter oluştur':'Generate Random Character','Görünüm tipi':'Appearance','Yüz özellikleri':'Facial Features',
    'Göz rengi':'Eye Color','Saç rengi':'Hair Color','Kaş biçimi':'Eyebrow Style','Kaş rengi':'Eyebrow Color',
    'Kıyafet':'Clothing','Takım':'Outfit','Ayakkabı':'Shoes','Şapka':'Hat','Alt (pantolon/şort)':'Bottom (Pants/Shorts)',
    'Hareket':'Animation','Hareket ara…':'Search animations…','Hepsini seç':'Select All','Hiçbirini seçme':'Select None',
    'Önizlemek için hareketin adına dokun. Sağdaki kutuyu işaretlersen o hareket kaydedilen dosyaya eklenir.':'Tap an animation to preview it. Check the box on the right to include it in the exported file.',
    'Aksesuar':'Accessories','Hepsini göster':'Show All','Süzmeyi aç':'Enable Filter',
    'Kaydedilenler':'Saved Characters','Hazır karakterler':'Presets','Henüz kayıtlı karakter yok.':'No saved characters yet.',
    'Soldaki Kaydet butonuna bas.':'Tap the Save button on the left.','Hakkında':'About','Menü':'Menu',
    '3B insan karakteri oluşturma ve GLB/GLTF olarak dışa aktarma uygulaması.':'A 3D human character creator with GLB/GLTF export.','Karakter verisi':'Character Data','Kurtarma ceketi ve pantolonu: Elvaerwyn, punkduck — CC BY 4.0':'Rescue jacket and trousers: Elvaerwyn, punkduck — CC BY 4.0','Erkek tulumu ve yarış tulumları: Elvaerwyn — CC BY':'Men’s coveralls and racing suits: Elvaerwyn — CC BY','Tenis elbisesi: punkduck — CC BY 3.0':'Tennis dress: punkduck — CC BY 3.0','Kaynak: makehumancommunity.org':'Source: makehumancommunity.org','three.js — © Three.js Authors, MIT lisansı.':'three.js — © Three.js Authors, MIT License.','Menüyü aç':'Open menu','Menüyü kapat':'Close menu','Paneli sürükle veya dokun':'Drag or tap the panel','Kıyafetler (CC BY)':'Clothing (CC BY)','Lisanslar':'Licenses','Yazılım':'Software',
    'Bu kıyafetler uygulama için dönüştürülerek değiştirilmiştir (model biçimi ve doku renkleri).':'These clothes were converted and modified for the app (model format and texture colors).',
    'Yaş':'Age','Cinsiyet':'Gender','Kilo':'Weight','Kas':'Muscle','Boy ayarı':'Height','Ten':'Skin','Vücut':'Body',
    'Yüzü sıfırla':'Reset Face','Yüze odaklan':'Focus Face','Kamerayı sıfırla':'Reset Camera','Karakteri kaydet':'Save Character',
    'Karakter':'Character','Yükleniyor…':'Loading…','Yaş, cinsiyet, kilo, boy, göz ve saç rengi, saç modeli, yüz özellikleri ve giysiyi yazabilirsin.':'Describe age, gender, weight, height, eye and hair color, hairstyle, facial features, and clothing.',
    'Yazmadıkların rastgele seçilir.':'Anything you leave out will be randomized.',
    'Örn: 35 yaşında, kilolu, mavi gözlü, kıvırcık saçlı bir kadın. Siyah takım elbise giysin.':'E.g. a 35-year-old woman, overweight, with blue eyes and curly hair. Wearing a black suit.',
    'Hareketsiz (T-poz)':'Idle (T-pose)','Önizleme:':'Preview:','yok (T-poz)':'none (T-pose)',
    'GLB’ye eklenecek:':'To be included in GLB:','hiçbiri (hareketsiz kaydedilir)':'none (saved without animation)',
    'Tüm aksesuarlar gösteriliyor.':'Showing all accessories.','Soluk olanlar yakında eklenecek.':'Faded items will be added soon.',
    'Bu yaş ve cinsiyet için bu türde parça yok.':'No items of this type for this age and gender.',
    'Seçili karaktere göre:':'For selected character:',' yakında eklenecek.':' will be added soon.',
    'Bu hareket yalnızca 18 yaş ve üzeri karakterler için açıktır.':'This animation is only available for characters aged 18 and over.',
    '18 yaş altı karakterde yetişkin hareketleri dışa aktarılmaz.':'Adult animations are not exported for characters under 18.',
    'Karakter hazır':'Character ready','Karakter oluşturulamadı:':'Could not create character:','Karakter oluşturulamadı: ':'Could not create character: ',
    'Önce istediğin karakteri yaz':'Describe the character first',
    'Yazıdan bir özellik anlaşılamadı, rastgele oluşturuldu.':'No character details were recognized; a random character was generated.',
    'Sil?':'Delete?','Bu karakter zaten kayıtlı':'This character is already saved','Düz ten':'Plain skin',
    'Otomatik':'Automatic','Orijinal':'Original','Yok':'None','Standart':'Standard','Diğer':'Other',
    'Geçici kıyafet':'Temporary outfit','Kadın: geçici kıyafet':'Women: temporary outfit','Erkek: geçici kıyafet':'Men: temporary outfit',
    '2. Duruşlar':'2. Poses','4. Gövde ve nesne':'4. Body & Objects','5. İfade':'5. Expressions',
    '7. Aksiyon ve dövüş':'7. Action & Combat','9. Günlük ve sosyal etkileşim':'9. Daily & Social Interaction',
    '1. Temel hareketler':'1. Basic Animations','2. Duruşlar':'2. Poses','3. El ve kol':'3. Hands & Arms','4. Gövde ve nesne':'4. Body & Objects','5. İfade':'5. Expressions','6. Dans':'6. Dance','7. Aksiyon ve dövüş':'7. Action & Combat','8. Tepki ve hasar':'8. Reactions & Impact','9. Günlük ve sosyal etkileşim':'9. Daily & Social Interaction','10. Spor ve kondisyon':'10. Sports & Fitness','11. Geçiş ve dönüş':'11. Transitions & Turns','12. Çift hareketler':'12. Paired Animations',
    'Yürüme':'Walking','Koşma':'Running','Zıplama':'Jumping','Çömelme':'Squatting','Alkış':'Clapping',
    'Kalp işareti':'Heart Sign','İşaret etme':'Pointing','Eğilme':'Bending','Uzanıp alma':'Reaching & Picking Up',
    'İtme':'Pushing','Çekme':'Pulling','Sevinç':'Joy','Üzüntü':'Sadness','Düşünme':'Thinking','Konuşma':'Talking',
    'Gülme':'Laughing','Ağlama':'Crying','Şaşırma':'Surprise','Çarliston':'Charleston','Şevko halayı':'Şevko Folk Dance',
    'Kaçınma (Dodge)':'Dodge','Yere düşme / Kalkma':'Fall / Get Up','Silah tutma / Nişan alma':'Hold Weapon / Aim',
    'Tökezleme':'Stumble','İrkilme (Korku / Sıçrama)':'Startle (Fear / Flinch)','Bayılma / Yıkılma':'Faint / Collapse',
    'Kapı açma / Kapama':'Open / Close Door','Eşya taşıma':'Carry Object','Baş sallama (Evet / Hayır)':'Nod Head (Yes / No)',
    'El uzatma / El sıkışma':'Reach Out / Shake Hands','Kucak açma':'Open Arms','Öpücük gönderme':'Blow a Kiss',
    'Esneme / Isınma':'Stretching / Warm-up','Şınav':'Push-ups','Fırlatma / Yakalama':'Throw / Catch','Yüzme':'Swimming',
    'Gizli yürüme':'Sneaking','Yürümeye başlama / Durma':'Start Walking / Stop',
    'Oturmaya geçiş / Ayağa kalkma':'Sit Down / Stand Up','90° / 180° Dönme':'90° / 180° Turn',
    'Kadın şık takım 01':'Women’s Elegant Suit 01','Kadın spor takım 01':'Women’s Sportswear 01',
    'Fötr şapka (eğik)':'Tilted Fedora','Fötr şapka 01':'Fedora 01','Günlük takım 01':'Casual Outfit 01',
    'Günlük takım 02':'Casual Outfit 02','Günlük takım 03':'Casual Outfit 03','Günlük takım 04':'Casual Outfit 04',
    'Günlük takım 05':'Casual Outfit 05','Günlük takım 06':'Casual Outfit 06','İş takımı 01':'Work Outfit 01',
    'Şık takım 01':'Elegant Outfit 01','Ayakkabı 02':'Shoes 02','Ayakkabı 03':'Shoes 03','Ayakkabı 04':'Shoes 04',
    'Ayakkabı 05':'Shoes 05','Ayakkabı 06':'Shoes 06','Kadın takım 01':'Women’s Outfit 01','Kadın takım 02':'Women’s Outfit 02',
    'Erkek ayakkabı 01':'Men’s Shoes 01','Basit tişört (erkek)':'Basic T-shirt (Men)','Basit tişört (kadın)':'Basic T-shirt (Women)',
    'Straplez üst':'Strapless Top','Tişört (içeri atılmış)':'Tucked-in T-shirt','Korse üst':'Bodice Top',
    'Balıkçı kazağı':'Fisherman Sweater','Kot şort':'Denim Shorts','Yün pantolon':'Wool Trousers',
    'Kurtarma ceketi (kadın)':'Rescue Jacket (Women)','Kurtarma ceketi (erkek)':'Rescue Jacket (Men)',
    'Kurtarma pantolonu (kadın)':'Rescue Trousers (Women)','Kurtarma pantolonu (erkek)':'Rescue Trousers (Men)',
    'Tulum (erkek)':'Coveralls (Men)','Yarış tulumu (kadın)':'Racing Suit (Women)','Yarış tulumu (erkek)':'Racing Suit (Men)',
    'Doktor önlüğü':'Doctor’s Coat','Polis üniforması':'Police Uniform','Aşçı kıyafeti':'Chef Uniform',
    'Hemşire forması':'Nurse Uniform','Öğretmen takımı':'Teacher Outfit','İnşaat tulumu':'Construction Overalls',
    'Garson kıyafeti':'Waiter Uniform','Çiftçi salopeti':'Farmer Overalls','Eşofman takımı':'Tracksuit',
    'İnşaat kaskı':'Hard Hat','Aşçı şapkası':'Chef Hat','Erkek mayo':'Men’s Swim Trunks',
    'Şort + yüzme üstü':'Shorts + Swim Top','Haşema (tam kapalı)':'Modest Full-Coverage Swimwear',
    'Uzun deniz şortu':'Long Board Shorts','Yüzme tişörtü + şort':'Swim Shirt + Shorts',
    'Kas gövde (erkek)':'Muscular Body (Men)','Kas gövde (kadın)':'Muscular Body (Women)',
    'Yaşlı · Afrikalı kadın':'Older · African Woman','Yaşlı · Afrikalı erkek':'Older · African Man',
    'Yaşlı · Asyalı kadın':'Older · Asian Woman','Yaşlı · Asyalı erkek':'Older · Asian Man',
    'Yaşlı · Avrupalı kadın':'Older · European Woman','Yaşlı · Avrupalı erkek':'Older · European Man',
    'Orta yaş · Afrikalı kadın':'Middle-aged · African Woman','Orta yaş · Afrikalı erkek':'Middle-aged · African Man',
    'Orta yaş · Asyalı kadın':'Middle-aged · Asian Woman','Orta yaş · Asyalı erkek':'Middle-aged · Asian Man',
    'Orta yaş · Avrupalı kadın':'Middle-aged · European Woman','Orta yaş · Avrupalı erkek':'Middle-aged · European Man',
    'Genç · Afrikalı kadın':'Young · African Woman','Genç · Afrikalı erkek':'Young · African Man',
    'Genç · Asyalı kadın':'Young · Asian Woman','Genç · Asyalı erkek':'Young · Asian Man',
    'Genç · Avrupalı kadın':'Young · European Woman','Genç · Avrupalı erkek':'Young · European Man'
  };
  const words = {
    'Karakter':'Character','Karakterler':'Characters','karakter':'character','yaş':'years old','Kadın':'Woman','kadın':'woman',
    'Erkek':'Man','erkek':'man','yaşında':'years old','yaşlı':'Older','Genç':'Young','genç':'young',
    'Afrikalı':'African','afrikalı':'African','Asyalı':'Asian','asyalı':'Asian','Avrupalı':'European','avrupalı':'European',
    'çocuk':'child','bebek':'baby','yetişkin':'adult','Göz':'Eye','göz':'eye','Saç':'Hair','saç':'hair',
    'Yüz':'Face','yüz':'face','Kaş':'Eyebrow','kaş':'eyebrow','Burun':'Nose','burun':'nose','Ağız':'Mouth','ağız':'mouth',
    'Dudak':'Lip','dudak':'lip','Çene':'Chin','çene':'chin','Yanak':'Cheek','yanak':'cheek','Alın':'Forehead','alın':'forehead',
    'boyutu':'size','boyut':'size','açıklığı':'openness','aralığı':'spacing','eğimi':'tilt','yüksekliği':'height',
    'genişliği':'width','kalınlığı':'thickness','dolgunluğu':'fullness','öne':'forward','çıkıklığı':'projection',
    'biçimi':'style','rengi':'color','Görünüm':'Appearance','tipi':'type','Kıyafet':'Clothing','kıyafet':'clothing',
    'aksesuar':'accessory','Hareket':'Animation','hareket':'animation','seçili':'selected','Yok':'None','yok':'none',
    'Standart':'Standard','standart':'standard','Otomatik':'Automatic','otomatik':'automatic','Orijinal':'Original',
    'Düz':'Plain','düz':'plain','Ten':'Skin','ten':'skin','Vücut':'Body','vücut':'body','Kilo':'Weight','kilo':'weight',
    'Kas':'Muscle','kas':'muscle','Cinsiyet':'Gender','cinsiyet':'gender','Boy':'Height','boy':'height',
    'Kısa':'Short','kısa':'short','Uzun':'Long','uzun':'long','Büyük':'Large','büyük':'large','Küçük':'Small','küçük':'small',
    'Geniş':'Wide','geniş':'wide','Dar':'Narrow','dar':'narrow','Renk':'Color','renk':'color',
    'Siyah':'Black','siyah':'black','Beyaz':'White','beyaz':'white','Gri':'Gray','gri':'gray',
    'Kırmızı':'Red','kırmızı':'red','Pembe':'Pink','pembe':'pink','Mavi':'Blue','mavi':'blue',
    'Yeşil':'Green','yeşil':'green','Sarı':'Yellow','sarı':'yellow','Kahve':'Brown','kahve':'brown',
    'Kahverengi':'Brown','kahverengi':'brown','Kızıl':'Red','kızıl':'red','hazır':'ready','Hazır':'Ready',
    'Kaydet':'Save','kaydet':'save','kaydedildi':'saved','oluştur':'create','oluşturuldu':'created',
    'Rastgele':'Random','rastgele':'random','Önizleme':'Preview','önizleme':'preview','yakında':'soon',
    'eklenecek':'will be added','Soluk':'Faded','soluk':'faded','Tüm':'All','tüm':'all','Hepsi':'All','hepsi':'all',
    'göster':'show','Göster':'Show','Açık':'Open','açık':'open','Kapalı':'Closed','kapalı':'closed',
    'sıfırla':'reset','Doktor':'Doctor','Hemşire':'Nurse','Öğretmen':'Teacher','Aşçı':'Chef','İtfaiyeci':'Firefighter',
    'Çiftçi':'Farmer','Tamirci':'Mechanic','Sporcu':'Athlete','Garson':'Waiter','Polis':'Police Officer',
    'İş':'Work','insanı':'person','İnşaat':'Construction','işçisi':'worker','Bebek':'Baby','Çocuk':'Child',
    'Ergen':'Teenager','Yetişkin':'Adult','Yaşlı':'Older','Örgü':'Braid','At':'Pony','kuyruğu':'tail',
    'Kıvırcık':'Curly','Avrupa':'Europe','Asya':'Asia','Afrika':'Africa','Karışık':'Mixed'
  };

  const localeNames = {en:'English',tr:'Türkçe',es:'Español',pt:'Português',ru:'Русский',fr:'Français',id:'Bahasa Indonesia'};
  const localePhrases = {
    es:{
      'Karakter':'Personaje','Yüz & Saç':'Cara y cabello','Kıyafet':'Ropa','Hareket':'Animación','Aksesuar':'Accesorios','İstediğim karakter':'Mi personaje','Yazdığımdan karakteri oluştur':'Crear personaje a partir del texto','Rastgele karakter oluştur':'Crear personaje aleatorio','Görünüm tipi':'Apariencia','Yüz özellikleri':'Rasgos faciales','Göz rengi':'Color de ojos','Saç rengi':'Color de cabello','Kaş biçimi':'Forma de cejas','Kaş rengi':'Color de cejas','Takım':'Conjunto','Ayakkabı':'Zapatos','Şapka':'Sombrero','Alt (pantolon/şort)':'Parte inferior (pantalón/shorts)','Hareket ara…':'Buscar animaciones…','Hepsini seç':'Seleccionar todo','Hiçbirini seçme':'No seleccionar ninguno','Hepsini göster':'Mostrar todo','Süzmeyi aç':'Activar filtro','Kaydedilenler':'Guardados','Hazır karakterler':'Personajes predefinidos','Henüz kayıtlı karakter yok.':'Aún no hay personajes guardados.','Hakkında':'Acerca de','Menü':'Menú','Yaş':'Edad','Cinsiyet':'Género','Kilo':'Peso','Kas':'Músculo','Boy ayarı':'Altura','Ten':'Piel','Vücut':'Cuerpo','Yüzü sıfırla':'Restablecer rostro','Yüze odaklan':'Enfocar rostro','Kamerayı sıfırla':'Restablecer cámara','Karakteri kaydet':'Guardar personaje','Karakter hazır':'Personaje listo','Yok':'Ninguno','Standart':'Estándar','Otomatik':'Automático','Orijinal':'Original','Renk':'Color','Siyah':'Negro','Beyaz':'Blanco','Gri':'Gris','Kırmızı':'Rojo','Pembe':'Rosa','Mavi':'Azul','Yeşil':'Verde','Sarı':'Amarillo','Kahverengi':'Marrón','Kadın':'Mujer','Erkek':'Hombre','Genç':'Joven','Yaşlı':'Mayor','Çocuk':'Niño','Bebek':'Bebé','Kaydet':'Guardar','Önizleme:':'Vista previa:','Yükleniyor…':'Cargando…','Önce istediğin karakteri yaz':'Primero describe el personaje','Sil?':'¿Eliminar?'
    },
    pt:{
      'Karakter':'Personagem','Yüz & Saç':'Rosto e cabelo','Kıyafet':'Roupa','Hareket':'Animação','Aksesuar':'Acessórios','İstediğim karakter':'Meu personagem','Yazdığımdan karakteri oluştur':'Criar personagem a partir do texto','Rastgele karakter oluştur':'Criar personagem aleatório','Görünüm tipi':'Aparência','Yüz özellikleri':'Características faciais','Göz rengi':'Cor dos olhos','Saç rengi':'Cor do cabelo','Kaş biçimi':'Formato da sobrancelha','Kaş rengi':'Cor da sobrancelha','Takım':'Conjunto','Ayakkabı':'Sapatos','Şapka':'Chapéu','Alt (pantolon/şort)':'Parte inferior (calça/shorts)','Hareket ara…':'Pesquisar animações…','Hepsini seç':'Selecionar tudo','Hiçbirini seçme':'Não selecionar nenhum','Hepsini göster':'Mostrar tudo','Süzmeyi aç':'Ativar filtro','Kaydedilenler':'Salvos','Hazır karakterler':'Personagens predefinidos','Henüz kayıtlı karakter yok.':'Ainda não há personagens salvos.','Hakkında':'Sobre','Menü':'Menu','Yaş':'Idade','Cinsiyet':'Gênero','Kilo':'Peso','Kas':'Músculo','Boy ayarı':'Altura','Ten':'Pele','Vücut':'Corpo','Yüzü sıfırla':'Redefinir rosto','Yüze odaklan':'Focar no rosto','Kamerayı sıfırla':'Redefinir câmera','Karakteri kaydet':'Salvar personagem','Karakter hazır':'Personagem pronto','Yok':'Nenhum','Standart':'Padrão','Otomatik':'Automático','Orijinal':'Original','Renk':'Cor','Siyah':'Preto','Beyaz':'Branco','Gri':'Cinza','Kırmızı':'Vermelho','Pembe':'Rosa','Mavi':'Azul','Yeşil':'Verde','Sarı':'Amarelo','Kahverengi':'Marrom','Kadın':'Mulher','Erkek':'Homem','Genç':'Jovem','Yaşlı':'Idoso','Çocuk':'Criança','Bebek':'Bebê','Kaydet':'Salvar','Önizleme:':'Pré-visualização:','Yükleniyor…':'Carregando…','Önce istediğin karakteri yaz':'Descreva o personagem primeiro','Sil?':'Excluir?'
    },
    ru:{
      'Karakter':'Персонаж','Yüz & Saç':'Лицо и волосы','Kıyafet':'Одежда','Hareket':'Анимация','Aksesuar':'Аксессуары','İstediğim karakter':'Мой персонаж','Yazdığımdan karakteri oluştur':'Создать персонажа по описанию','Rastgele karakter oluştur':'Создать случайного персонажа','Görünüm tipi':'Внешность','Yüz özellikleri':'Черты лица','Göz rengi':'Цвет глаз','Saç rengi':'Цвет волос','Kaş biçimi':'Форма бровей','Kaş rengi':'Цвет бровей','Takım':'Комплект','Ayakkabı':'Обувь','Şapka':'Шляпа','Alt (pantolon/şort)':'Низ (брюки/шорты)','Hareket ara…':'Поиск анимаций…','Hepsini seç':'Выбрать всё','Hiçbirini seçme':'Снять выделение','Hepsini göster':'Показать всё','Süzmeyi aç':'Включить фильтр','Kaydedilenler':'Сохранённые','Hazır karakterler':'Готовые персонажи','Henüz kayıtlı karakter yok.':'Сохранённых персонажей пока нет.','Hakkında':'О приложении','Menü':'Меню','Yaş':'Возраст','Cinsiyet':'Пол','Kilo':'Вес','Kas':'Мышцы','Boy ayarı':'Рост','Ten':'Кожа','Vücut':'Тело','Yüzü sıfırla':'Сбросить лицо','Yüze odaklan':'Фокус на лице','Kamerayı sıfırla':'Сбросить камеру','Karakteri kaydet':'Сохранить персонажа','Karakter hazır':'Персонаж готов','Yok':'Нет','Standart':'Стандарт','Otomatik':'Автоматически','Orijinal':'Оригинал','Renk':'Цвет','Siyah':'Чёрный','Beyaz':'Белый','Gri':'Серый','Kırmızı':'Красный','Pembe':'Розовый','Mavi':'Синий','Yeşil':'Зелёный','Sarı':'Жёлтый','Kahverengi':'Коричневый','Kadın':'Женщина','Erkek':'Мужчина','Genç':'Молодой','Yaşlı':'Пожилой','Çocuk':'Ребёнок','Bebek':'Младенец','Kaydet':'Сохранить','Önizleme:':'Предпросмотр:','Yükleniyor…':'Загрузка…','Önce istediğin karakteri yaz':'Сначала опишите персонажа','Sil?':'Удалить?'
    },
    fr:{
      'Karakter':'Personnage','Yüz & Saç':'Visage et cheveux','Kıyafet':'Vêtements','Hareket':'Animation','Aksesuar':'Accessoires','İstediğim karakter':'Mon personnage','Yazdığımdan karakteri oluştur':'Créer un personnage à partir du texte','Rastgele karakter oluştur':'Créer un personnage aléatoire','Görünüm tipi':'Apparence','Yüz özellikleri':'Traits du visage','Göz rengi':'Couleur des yeux','Saç rengi':'Couleur des cheveux','Kaş biçimi':'Forme des sourcils','Kaş rengi':'Couleur des sourcils','Takım':'Tenue','Ayakkabı':'Chaussures','Şapka':'Chapeau','Alt (pantolon/şort)':'Bas (pantalon/short)','Hareket ara…':'Rechercher des animations…','Hepsini seç':'Tout sélectionner','Hiçbirini seçme':'Tout désélectionner','Hepsini göster':'Tout afficher','Süzmeyi aç':'Activer le filtre','Kaydedilenler':'Enregistrés','Hazır karakterler':'Personnages prédéfinis','Henüz kayıtlı karakter yok.':'Aucun personnage enregistré.','Hakkında':'À propos','Menü':'Menu','Yaş':'Âge','Cinsiyet':'Genre','Kilo':'Poids','Kas':'Muscles','Boy ayarı':'Taille','Ten':'Peau','Vücut':'Corps','Yüzü sıfırla':'Réinitialiser le visage','Yüze odaklan':'Centrer le visage','Kamerayı sıfırla':'Réinitialiser la caméra','Karakteri kaydet':'Enregistrer le personnage','Karakter hazır':'Personnage prêt','Yok':'Aucun','Standart':'Standard','Otomatik':'Automatique','Orijinal':'Original','Renk':'Couleur','Siyah':'Noir','Beyaz':'Blanc','Gri':'Gris','Kırmızı':'Rouge','Pembe':'Rose','Mavi':'Bleu','Yeşil':'Vert','Sarı':'Jaune','Kahverengi':'Marron','Kadın':'Femme','Erkek':'Homme','Genç':'Jeune','Yaşlı':'Âgé','Çocuk':'Enfant','Bebek':'Bébé','Kaydet':'Enregistrer','Önizleme:':'Aperçu :','Yükleniyor…':'Chargement…','Önce istediğin karakteri yaz':'Décrivez d’abord le personnage','Sil?':'Supprimer ?'
    },
    id:{
      'Karakter':'Karakter','Yüz & Saç':'Wajah & Rambut','Kıyafet':'Pakaian','Hareket':'Animasi','Aksesuar':'Aksesori','İstediğim karakter':'Karakter Saya','Yazdığımdan karakteri oluştur':'Buat Karakter dari Teks','Rastgele karakter oluştur':'Buat Karakter Acak','Görünüm tipi':'Penampilan','Yüz özellikleri':'Fitur Wajah','Göz rengi':'Warna Mata','Saç rengi':'Warna Rambut','Kaş biçimi':'Bentuk Alis','Kaş rengi':'Warna Alis','Takım':'Pakaian','Ayakkabı':'Sepatu','Şapka':'Topi','Alt (pantolon/şort)':'Bawahan (Celana/Shorts)','Hareket ara…':'Cari animasi…','Hepsini seç':'Pilih Semua','Hiçbirini seçme':'Jangan Pilih Apa Pun','Hepsini göster':'Tampilkan Semua','Süzmeyi aç':'Aktifkan Filter','Kaydedilenler':'Tersimpan','Hazır karakterler':'Karakter Siap Pakai','Henüz kayıtlı karakter yok.':'Belum ada karakter tersimpan.','Hakkında':'Tentang','Menü':'Menu','Yaş':'Usia','Cinsiyet':'Jenis Kelamin','Kilo':'Berat','Kas':'Otot','Boy ayarı':'Tinggi','Ten':'Kulit','Vücut':'Tubuh','Yüzü sıfırla':'Atur Ulang Wajah','Yüze odaklan':'Fokus ke Wajah','Kamerayı sıfırla':'Atur Ulang Kamera','Karakteri kaydet':'Simpan Karakter','Karakter hazır':'Karakter siap','Yok':'Tidak ada','Standart':'Standar','Otomatik':'Otomatis','Orijinal':'Asli','Renk':'Warna','Siyah':'Hitam','Beyaz':'Putih','Gri':'Abu-abu','Kırmızı':'Merah','Pembe':'Merah muda','Mavi':'Biru','Yeşil':'Hijau','Sarı':'Kuning','Kahverengi':'Cokelat','Kadın':'Perempuan','Erkek':'Laki-laki','Genç':'Muda','Yaşlı':'Lansia','Çocuk':'Anak','Bebek':'Bayi','Kaydet':'Simpan','Önizleme:':'Pratinjau:','Yükleniyor…':'Memuat…','Önce istediğin karakteri yaz':'Jelaskan karakter terlebih dahulu','Sil?':'Hapus?'
    }
  };

  const communityPhrases = {
  "en": {
    "Language / Dil": "Language",
    "Topluluk konsepti": "Community theme",
    "Topluluk türü": "Community type",
    "Plaj": "Beach",
    "Şehir yaşamı": "City life",
    "Spor": "Sports",
    "İş dünyası": "Business",
    "Düğün ve davet": "Wedding & events",
    "Köy yaşamı": "Village life",
    "Kış yaşamı": "Winter life",
    "Turizm": "Tourism",
    "Eğitim": "Education",
    "Fantastik": "Fantasy",
    "Karışık topluluk": "Mixed community",
    "Özel topluluk": "Custom community",
    "Özel topluluk adı (örn. Sahil kasabası)": "Custom community name (e.g. Coastal town)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Enter a custom name. Recognized themes use their matching outfit pool; other names create a mixed community.",
    "konsepti seçili.": "theme selected.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "Beach-appropriate clothes and accessories are selected from the existing 3D wardrobe. Every character is generated separately.",
    "Günlük şehir giyimi ve modern kombinler.": "Everyday city clothing and modern outfits.",
    "Antrenman, koşu ve takım sporlarına uygun spor giyimi.": "Sportswear for training, running, and team sports.",
    "Ofis, iş görüşmesi ve profesyonel çalışma ortamına uygun resmi giyim.": "Formal clothing for offices, interviews, and professional settings.",
    "Düğün, nişan, gala, mezuniyet ve özel davetler için şık/resmî giyim.": "Elegant and formal clothing for weddings, engagements, galas, graduations, and special events.",
    "Köy gündeliği, tarla ve çiftlik işleri için sade, rahat kırsal giyim.": "Simple, comfortable rural clothing for village life, fields, and farm work.",
    "Soğuk havaya uygun kalın dış giyim ve uzun pantolon tonlarında kış kombinleri.": "Winter outfits with warm outerwear and long trousers.",
    "Şehir gezisi, kültür turu, doğa yürüyüşü ve tatil seyahatleri için rahat günlük kombinler.": "Comfortable everyday outfits for city trips, cultural tours, hikes, and holidays.",
    "Öğretmen, öğrenci ve akademik personel için okul, kampüs ve sınıf ortamına uygun sade günlük giyim.": "Simple everyday clothing for teachers, students, and academic staff.",
    "Fantastik, masalsı ve Orta Çağ esintili karakter kostümleri.": "Fantasy, fairytale, and medieval-inspired costumes.",
    "Farklı giyim tarzları aynı toplulukta rastgele karıştırılır.": "Different clothing styles are mixed randomly in one community.",
    "Karakter sayısı ve dosya biçimi": "Character count and file format",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Each character is generated separately, added to Saved Characters, and saved as an individual file on the phone.",
    "Karakter sayısı": "Number of characters",
    "1–100 karakter": "1–100 characters",
    "Bu üretim için": "This generation requires",
    "ödüllü reklam gerekir.": "rewarded ads are required.",
    "Dışa aktarma biçimi": "Export format",
    "Karakterleri oluştur": "Create characters",
    "Ödüllü reklam": "Rewarded ad",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "must be completed. Characters will not be created until the ad is completed.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "No response was received from the ad. You can try again.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "The ad was not completed. Character generation was not started.",
    "Karakter motoru hazırlanıyor…": "Preparing character engine…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "The character engine could not start. Refresh the page and try again.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "The character engine is not ready. Refresh the page and try again.",
    "karakter oluşturuluyor…": "character is being generated…",
    "hazırlanıyor…": "is being prepared…",
    "karakter kaydedildi.": "characters saved.",
    "Tamamlandı:": "Completed:",
    "Her karakter ayrı": "Each character is saved as a separate",
    "dosyası olarak kaydedildi.": "file.",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "Items without a suitable beach model were not equipped:",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "The general wardrobe was used where no theme-specific model was available:",
    "Temaya uygun 3B model kullanılan parçalar:": "Items using a theme-matched 3D model:",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "No theme-specific 3D clothing match was found; the general random wardrobe was used.",
    "İşlem": "Process stopped at character",
    "karakterde durdu. Tamamlanan:": "stopped at character. Completed:",
    "Hata:": "Error:",
    "Toplu üretim durdu:": "Batch generation stopped:",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "The rewarded ad system is unavailable. The community was not created.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Enter a character count between 1 and 100.",
    "Özel topluluk için bir ad yazmalısın.": "Enter a name for the custom community.",
    "topluluğu için karakter oluşturuluyor…": "community character is being generated…",
    "karakter ": "character ",
    "topluluğu olarak kaydedildi.": "community was saved.",
    "İşlem ": "Process "
  },
  "es": {
    "Topluluk konsepti": "Tema de la comunidad",
    "Topluluk türü": "Tipo de comunidad",
    "Plaj": "Playa",
    "Şehir yaşamı": "Vida urbana",
    "Spor": "Deportes",
    "İş dünyası": "Mundo laboral",
    "Düğün ve davet": "Bodas y eventos",
    "Köy yaşamı": "Vida rural",
    "Kış yaşamı": "Vida invernal",
    "Turizm": "Turismo",
    "Eğitim": "Educación",
    "Fantastik": "Fantasía",
    "Karışık topluluk": "Comunidad mixta",
    "Özel topluluk": "Comunidad personalizada",
    "Özel topluluk adı (örn. Sahil kasabası)": "Nombre de la comunidad (p. ej., pueblo costero)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Escribe un nombre. Los temas reconocidos usan su ropa correspondiente; los demás crean una comunidad mixta.",
    "konsepti seçili.": "seleccionado.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "La ropa y los accesorios de playa se eligen del vestuario 3D disponible. Cada personaje se crea por separado.",
    "Karakter sayısı ve dosya biçimi": "Cantidad de personajes y formato",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Cada personaje se crea por separado, se añade a Guardados y se guarda como archivo individual.",
    "Karakter sayısı": "Cantidad de personajes",
    "1–100 karakter": "1–100 personajes",
    "Bu üretim için": "Esta generación requiere",
    "ödüllü reklam gerekir.": "anuncios con recompensa.",
    "Dışa aktarma biçimi": "Formato de exportación",
    "Karakterleri oluştur": "Crear personajes",
    "Ödüllü reklam": "Anuncio con recompensa",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "debe completarse. No se crearán personajes antes de completar el anuncio.",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "El sistema de anuncios con recompensa no está disponible. No se creó la comunidad.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Introduce una cantidad entre 1 y 100.",
    "Özel topluluk için bir ad yazmalısın.": "Introduce un nombre para la comunidad personalizada.",
    "Karakter motoru hazırlanıyor…": "Preparando el motor de personajes…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "No se pudo iniciar el motor. Actualiza la página e inténtalo de nuevo.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "El motor no está listo. Actualiza la página e inténtalo de nuevo.",
    "karakter oluşturuluyor…": "se está creando el personaje…",
    "hazırlanıyor…": "se está preparando…",
    "karakter kaydedildi.": "personajes guardados.",
    "Tamamlandı:": "Completado:",
    "dosyası olarak kaydedildi.": "independiente.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "No se recibió respuesta del anuncio. Puedes intentarlo de nuevo.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "El anuncio no se completó. No se inició la creación.",
    "Toplu üretim durdu:": "La generación por lotes se detuvo:",
    "topluluğu için karakter oluşturuluyor…": "se está creando un personaje para la comunidad…",
    "Her karakter ayrı": "Cada personaje se guarda como un archivo",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "No se equiparon las prendas sin un modelo de playa adecuado:",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "Se usó el vestuario general cuando no había un modelo específico para el tema:",
    "Temaya uygun 3B model kullanılan parçalar:": "Prendas que usan modelos 3D adecuados al tema:",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "No se encontró ropa 3D específica para este tema; se usó el vestuario aleatorio general.",
    "karakter ": "personaje ",
    "topluluğu olarak kaydedildi.": "comunidad guardada.",
    "İşlem ": "Proceso ",
    "karakterde durdu. Tamamlanan:": "detenido en el personaje. Completados:",
    "Hata:": "Error:"
  },
  "pt": {
    "Topluluk konsepti": "Tema da comunidade",
    "Topluluk türü": "Tipo de comunidade",
    "Plaj": "Praia",
    "Şehir yaşamı": "Vida urbana",
    "Spor": "Esportes",
    "İş dünyası": "Mundo profissional",
    "Düğün ve davet": "Casamentos e eventos",
    "Köy yaşamı": "Vida rural",
    "Kış yaşamı": "Vida no inverno",
    "Turizm": "Turismo",
    "Eğitim": "Educação",
    "Fantastik": "Fantasia",
    "Karışık topluluk": "Comunidade mista",
    "Özel topluluk": "Comunidade personalizada",
    "Özel topluluk adı (örn. Sahil kasabası)": "Nome da comunidade (ex.: cidade litorânea)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Digite um nome. Temas reconhecidos usam suas roupas correspondentes; os demais criam uma comunidade mista.",
    "konsepti seçili.": "selecionado.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "Roupas e acessórios de praia são escolhidos do guarda-roupa 3D disponível. Cada personagem é criado separadamente.",
    "Karakter sayısı ve dosya biçimi": "Quantidade de personagens e formato",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Cada personagem é criado separadamente, adicionado aos Salvos e gravado como arquivo individual.",
    "Karakter sayısı": "Quantidade de personagens",
    "1–100 karakter": "1–100 personagens",
    "Bu üretim için": "Esta geração exige",
    "ödüllü reklam gerekir.": "anúncios premiados.",
    "Dışa aktarma biçimi": "Formato de exportação",
    "Karakterleri oluştur": "Criar personagens",
    "Ödüllü reklam": "Anúncio premiado",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "deve ser concluído. Os personagens não serão criados antes da conclusão do anúncio.",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "O sistema de anúncios premiados está indisponível. A comunidade não foi criada.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Informe uma quantidade entre 1 e 100.",
    "Özel topluluk için bir ad yazmalısın.": "Informe um nome para a comunidade personalizada.",
    "Karakter motoru hazırlanıyor…": "Preparando o mecanismo de personagens…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "Não foi possível iniciar o mecanismo. Atualize a página e tente novamente.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "O mecanismo não está pronto. Atualize a página e tente novamente.",
    "karakter oluşturuluyor…": "personagem sendo criado…",
    "hazırlanıyor…": "sendo preparado…",
    "karakter kaydedildi.": "personagens salvos.",
    "Tamamlandı:": "Concluído:",
    "dosyası olarak kaydedildi.": "individual.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "Não houve resposta do anúncio. Tente novamente.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "O anúncio não foi concluído. A criação não foi iniciada.",
    "Toplu üretim durdu:": "A geração em lote foi interrompida:",
    "topluluğu için karakter oluşturuluyor…": "criando personagem para a comunidade…",
    "Her karakter ayrı": "Cada personagem é salvo como um arquivo",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "Peças sem modelo de praia adequado não foram vestidas:",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "O guarda-roupa geral foi usado quando não havia modelo específico para o tema:",
    "Temaya uygun 3B model kullanılan parçalar:": "Peças que usam modelos 3D adequados ao tema:",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "Não foi encontrada roupa 3D específica para este tema; foi usado o guarda-roupa aleatório geral.",
    "karakter ": "personagem ",
    "topluluğu olarak kaydedildi.": "comunidade salva.",
    "İşlem ": "Processo ",
    "karakterde durdu. Tamamlanan:": "parado no personagem. Concluídos:",
    "Hata:": "Erro:"
  },
  "ru": {
    "Topluluk konsepti": "Тема сообщества",
    "Topluluk türü": "Тип сообщества",
    "Plaj": "Пляж",
    "Şehir yaşamı": "Городская жизнь",
    "Spor": "Спорт",
    "İş dünyası": "Деловая среда",
    "Düğün ve davet": "Свадьбы и мероприятия",
    "Köy yaşamı": "Деревенская жизнь",
    "Kış yaşamı": "Зимняя жизнь",
    "Turizm": "Туризм",
    "Eğitim": "Образование",
    "Fantastik": "Фэнтези",
    "Karışık topluluk": "Смешанное сообщество",
    "Özel topluluk": "Своя тема",
    "Özel topluluk adı (örn. Sahil kasabası)": "Название сообщества (например, приморский городок)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Введите название. Для известных тем используются подходящие наряды, остальные создаются как смешанное сообщество.",
    "konsepti seçili.": "— тема выбрана.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "Пляжная одежда и аксессуары выбираются из имеющегося 3D-гардероба. Каждый персонаж создаётся отдельно.",
    "Karakter sayısı ve dosya biçimi": "Количество персонажей и формат файла",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Каждый персонаж создаётся отдельно, добавляется в сохранённые и записывается отдельным файлом.",
    "Karakter sayısı": "Количество персонажей",
    "1–100 karakter": "1–100 персонажей",
    "Bu üretim için": "Для создания требуется",
    "ödüllü reklam gerekir.": "реклам с вознаграждением.",
    "Dışa aktarma biçimi": "Формат экспорта",
    "Karakterleri oluştur": "Создать персонажей",
    "Ödüllü reklam": "Реклама с вознаграждением",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "необходимо завершить. До завершения рекламы персонажи не создаются.",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "Реклама с вознаграждением недоступна. Сообщество не создано.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Введите число от 1 до 100.",
    "Özel topluluk için bir ad yazmalısın.": "Введите название сообщества.",
    "Karakter motoru hazırlanıyor…": "Подготовка движка персонажей…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "Не удалось запустить движок. Обновите страницу и попробуйте снова.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "Движок не готов. Обновите страницу и попробуйте снова.",
    "karakter oluşturuluyor…": "создаётся персонаж…",
    "hazırlanıyor…": "подготавливается…",
    "karakter kaydedildi.": "персонажей сохранено.",
    "Tamamlandı:": "Готово:",
    "dosyası olarak kaydedildi.": "файлом.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "Нет ответа от рекламы. Попробуйте ещё раз.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "Реклама не завершена. Создание персонажей не началось.",
    "Toplu üretim durdu:": "Пакетное создание остановлено:",
    "topluluğu için karakter oluşturuluyor…": "создаётся персонаж для сообщества…",
    "Her karakter ayrı": "Каждый персонаж сохраняется отдельным",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "Не надеты элементы без подходящей пляжной модели:",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "Для элементов без тематической модели использован общий гардероб:",
    "Temaya uygun 3B model kullanılan parçalar:": "Элементы с подходящими 3D-моделями:",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "Для этой темы не найдены специальные 3D-модели одежды; использован общий случайный гардероб.",
    "karakter ": "персонаж ",
    "topluluğu olarak kaydedildi.": "сообщество сохранено.",
    "İşlem ": "Операция ",
    "karakterde durdu. Tamamlanan:": "остановлена на персонаже. Завершено:",
    "Hata:": "Ошибка:"
  },
  "fr": {
    "Topluluk konsepti": "Thème de la communauté",
    "Topluluk türü": "Type de communauté",
    "Plaj": "Plage",
    "Şehir yaşamı": "Vie urbaine",
    "Spor": "Sport",
    "İş dünyası": "Monde professionnel",
    "Düğün ve davet": "Mariages et événements",
    "Köy yaşamı": "Vie rurale",
    "Kış yaşamı": "Vie hivernale",
    "Turizm": "Tourisme",
    "Eğitim": "Éducation",
    "Fantastik": "Fantaisie",
    "Karışık topluluk": "Communauté mixte",
    "Özel topluluk": "Communauté personnalisée",
    "Özel topluluk adı (örn. Sahil kasabası)": "Nom de la communauté (ex. : ville côtière)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Saisissez un nom. Les thèmes reconnus utilisent leurs tenues adaptées ; les autres créent une communauté mixte.",
    "konsepti seçili.": "— thème sélectionné.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "Les vêtements et accessoires de plage proviennent de la garde-robe 3D disponible. Chaque personnage est créé séparément.",
    "Karakter sayısı ve dosya biçimi": "Nombre de personnages et format",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Chaque personnage est créé séparément, ajouté aux éléments enregistrés et sauvegardé dans un fichier individuel.",
    "Karakter sayısı": "Nombre de personnages",
    "1–100 karakter": "1–100 personnages",
    "Bu üretim için": "Cette génération nécessite",
    "ödüllü reklam gerekir.": "publicités récompensées sont nécessaires.",
    "Dışa aktarma biçimi": "Format d’exportation",
    "Karakterleri oluştur": "Créer les personnages",
    "Ödüllü reklam": "Publicité récompensée",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "doit être terminée. Les personnages ne seront pas créés avant la fin de la publicité.",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "Le système de publicités récompensées est indisponible. La communauté n’a pas été créée.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Saisissez un nombre entre 1 et 100.",
    "Özel topluluk için bir ad yazmalısın.": "Saisissez un nom pour la communauté personnalisée.",
    "Karakter motoru hazırlanıyor…": "Préparation du moteur de personnages…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "Impossible de démarrer le moteur. Actualisez la page et réessayez.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "Le moteur n’est pas prêt. Actualisez la page et réessayez.",
    "karakter oluşturuluyor…": "personnage en cours de création…",
    "hazırlanıyor…": "en préparation…",
    "karakter kaydedildi.": "personnages enregistrés.",
    "Tamamlandı:": "Terminé :",
    "dosyası olarak kaydedildi.": "distinct.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "Aucune réponse de la publicité. Réessayez.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "La publicité n’a pas été terminée. La création n’a pas commencé.",
    "Toplu üretim durdu:": "La création par lots est arrêtée :",
    "topluluğu için karakter oluşturuluyor…": "création d’un personnage pour la communauté…",
    "Her karakter ayrı": "Chaque personnage est enregistré dans un fichier",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "Les éléments sans modèle de plage adapté n’ont pas été équipés :",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "La garde-robe générale a été utilisée lorsqu’aucun modèle spécifique au thème n’était disponible :",
    "Temaya uygun 3B model kullanılan parçalar:": "Éléments utilisant des modèles 3D adaptés au thème :",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "Aucun vêtement 3D spécifique à ce thème n’a été trouvé ; la garde-robe aléatoire générale a été utilisée.",
    "karakter ": "personnage ",
    "topluluğu olarak kaydedildi.": "communauté enregistrée.",
    "İşlem ": "Opération ",
    "karakterde durdu. Tamamlanan:": "arrêtée au personnage. Terminés :",
    "Hata:": "Erreur :"
  },
  "id": {
    "Topluluk konsepti": "Tema komunitas",
    "Topluluk türü": "Jenis komunitas",
    "Plaj": "Pantai",
    "Şehir yaşamı": "Kehidupan kota",
    "Spor": "Olahraga",
    "İş dünyası": "Dunia kerja",
    "Düğün ve davet": "Pernikahan & acara",
    "Köy yaşamı": "Kehidupan desa",
    "Kış yaşamı": "Musim dingin",
    "Turizm": "Pariwisata",
    "Eğitim": "Pendidikan",
    "Fantastik": "Fantasi",
    "Karışık topluluk": "Komunitas campuran",
    "Özel topluluk": "Komunitas khusus",
    "Özel topluluk adı (örn. Sahil kasabası)": "Nama komunitas (mis. kota pesisir)",
    "Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.": "Masukkan nama. Tema yang dikenali memakai pilihan pakaian yang sesuai; nama lain menjadi komunitas campuran.",
    "konsepti seçili.": "tema dipilih.",
    "Plaj konseptine uygun kıyafet ve aksesuarlar mevcut 3B gardıroptan seçilir. Her karakter farklı oluşturulur.": "Pakaian dan aksesori pantai dipilih dari lemari 3D yang tersedia. Setiap karakter dibuat secara terpisah.",
    "Karakter sayısı ve dosya biçimi": "Jumlah karakter dan format file",
    "Her karakter ayrı oluşturulur, Kaydedilenler’e eklenir ve telefona ayrı dosya olarak kaydedilir.": "Setiap karakter dibuat terpisah, ditambahkan ke Tersimpan, dan disimpan sebagai file tersendiri.",
    "Karakter sayısı": "Jumlah karakter",
    "1–100 karakter": "1–100 karakter",
    "Bu üretim için": "Pembuatan ini membutuhkan",
    "ödüllü reklam gerekir.": "iklan berhadiah diperlukan.",
    "Dışa aktarma biçimi": "Format ekspor",
    "Karakterleri oluştur": "Buat karakter",
    "Ödüllü reklam": "Iklan berhadiah",
    "tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.": "harus diselesaikan. Karakter tidak akan dibuat sebelum iklan selesai.",
    "Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.": "Sistem iklan berhadiah tidak tersedia. Komunitas tidak dibuat.",
    "1 ile 100 arasında karakter sayısı girmelisin.": "Masukkan jumlah antara 1 dan 100.",
    "Özel topluluk için bir ad yazmalısın.": "Masukkan nama untuk komunitas khusus.",
    "Karakter motoru hazırlanıyor…": "Menyiapkan mesin karakter…",
    "Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.": "Mesin karakter tidak dapat dimulai. Muat ulang halaman dan coba lagi.",
    "Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.": "Mesin karakter belum siap. Muat ulang halaman dan coba lagi.",
    "karakter oluşturuluyor…": "karakter sedang dibuat…",
    "hazırlanıyor…": "sedang disiapkan…",
    "karakter kaydedildi.": "karakter disimpan.",
    "Tamamlandı:": "Selesai:",
    "dosyası olarak kaydedildi.": "terpisah.",
    "Reklam yanıtı alınamadı. Tekrar deneyebilirsin.": "Tidak ada respons iklan. Silakan coba lagi.",
    "Reklam tamamlanmadı. Karakter üretimi başlatılmadı.": "Iklan belum selesai. Pembuatan karakter tidak dimulai.",
    "Toplu üretim durdu:": "Pembuatan massal dihentikan:",
    "topluluğu için karakter oluşturuluyor…": "karakter komunitas sedang dibuat…",
    "Her karakter ayrı": "Setiap karakter disimpan sebagai file",
    "Uygun plaj modeli bulunmayan parçalar giydirilmedi:": "Item tanpa model pantai yang sesuai tidak dikenakan:",
    "Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı:": "Lemari pakaian umum digunakan jika model khusus tema tidak tersedia:",
    "Temaya uygun 3B model kullanılan parçalar:": "Item yang menggunakan model 3D sesuai tema:",
    "Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.": "Tidak ditemukan pakaian 3D khusus untuk tema ini; lemari pakaian acak umum digunakan.",
    "karakter ": "karakter ",
    "topluluğu olarak kaydedildi.": "komunitas berhasil disimpan.",
    "İşlem ": "Proses ",
    "karakterde durdu. Tamamlanan:": "berhenti pada karakter. Selesai:",
    "Hata:": "Kesalahan:"
  }
};
  Object.assign(phrases, communityPhrases.en);

  const escapeRx = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\  const escapeRx = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');');
  const phraseList = Object.entries(phrases).sort((a,b) => b[0].length-a[0].length);
  const wordList = Object.entries(words).sort((a,b) => b[0].length-a[0].length);
  function tr(s) {
    if (lang === 'tr') return s;
    let out = s;
    if (lang === 'en') {
      for (const [a,b] of phraseList) out = out.split(a).join(b);
      for (const [a,b] of wordList) {
        const re = new RegExp('(^|[^\\p{L}\\p{N}])'+escapeRx(a)+'(?=$|[^\\p{L}\\p{N}])','giu');
        out = out.replace(re, (_,p) => p+b);
      }
      return out;
    }
    const dict = { ...(localePhrases[lang] || {}), ...(communityPhrases[lang] || {}) };
    for (const [a,b] of Object.entries(dict).sort((a,b)=>b[0].length-a[0].length)) out = out.split(a).join(b);
    // If a phrase has no translation in the selected locale, use the existing
    // English catalogue rather than leaving Turkish text in the interface.
    // Do not override entries that intentionally remain the same in a locale (e.g. Indonesian).
    const localizedKeys = new Set(Object.keys(dict).map(key => key.toLocaleLowerCase('tr')));
    for (const [a,b] of phraseList) {
      if (!localizedKeys.has(a.toLocaleLowerCase('tr'))) out = out.split(a).join(b);
    }
    for (const [a,b] of wordList) {
      if (localizedKeys.has(a.toLocaleLowerCase('tr'))) continue;
      const re = new RegExp('(^|[^\\p{L}\\p{N}])'+escapeRx(a)+'(?=$|[^\\p{L}\\p{N}])','giu');
      out = out.replace(re, (_,p) => p+b);
    }
    return out;
  }
  const attrs = ['placeholder','title','aria-label','aria-description','alt'];
  function visit(node) {
    if (lang === 'tr' || !node) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || parent.closest('textarea,[contenteditable="true"],#languageSelect')) return;
      const v = tr(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.matches('#languageSelect')) return;
      for (const a of attrs) {
        const v = node.getAttribute(a);
        if (v) { const next = tr(v); if (next !== v) node.setAttribute(a,next); }
      }
      for (const child of node.childNodes) visit(child);
    }
  }
  function init() {
    let select = document.getElementById('languageSelect');
    if (!select) {
      const host = document.getElementById('languageBox') || document.getElementById('menuBody') || document.body;
      const wrap = document.createElement('div');
      wrap.id = 'languageBox';
      wrap.style.cssText = 'padding:8px 0 12px';
      const label = document.createElement('label');
      label.htmlFor = 'languageSelect';
      label.textContent = 'Language / Dil';
      label.style.cssText = 'display:block;margin:0 0 6px;color:var(--mut,#8b95a3);font-size:13px';
      select = document.createElement('select');
      select.id = 'languageSelect';
      for (const id of supported) {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = localeNames[id];
        select.append(option);
      }
      wrap.append(label, select);
      host.prepend(wrap);
    }
    if (select) {
      select.value = lang;
      select.addEventListener('change', () => {
        try { localStorage.setItem(KEY, select.value); } catch (_) {}
        location.reload();
      });
    }
    document.documentElement.lang = lang;
    if (lang !== 'tr') visit(document.body);
    const observer = new MutationObserver(records => {
      if (lang === 'tr') return;
      for (const r of records) {
        if (r.type === 'characterData') visit(r.target);
        else for (const n of r.addedNodes) visit(n);
      }
    });
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  window.MH_I18N = { language: lang, translate: tr };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();