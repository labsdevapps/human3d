import { CLIPS } from './anim.js';
import { buildGLB, saveGLB, saveGLTF } from './export.js';
import { frames, saveGeneratedCharacter, toast } from './saved.js';
import { resolveCommunityTheme } from './community-themes.js';

const $ = selector => document.querySelector(selector);
const t = value => window.MH_I18N?.translate(value) || value;
let running = false;
let pendingCommunityKey = '';
let pendingCommunityAds = 0;

const themeSelect = $('#communityTheme');
const customName = $('#communityCustomName');
const themeHint = $('#communityThemeHint');

function syncThemeFields() {
  const custom = themeSelect.value === 'custom';
  customName.hidden = !custom;
  if (themeHint) themeHint.textContent = custom
    ? t('Özel adını yaz. Tanınan bir konseptse uygun kıyafet havuzu kullanılır; diğer adlar karışık topluluk olarak oluşturulur.')
    : t(themeSelect.selectedOptions[0]?.textContent || '') + ' ' + t('konsepti seçili.');
}
themeSelect.addEventListener('change', syncThemeFields);
syncThemeFields();

$('#communityCreate').addEventListener('click', async () => {
  if (running) return;
  const input = $('#communityCount');
  const count = Number(input.value);
  if (!Number.isSafeInteger(count) || count < 1 || count > 100) {
    toast(t('1 ile 100 arasında karakter sayısı girmelisin.'));
    input.focus();
    return;
  }

  const theme = resolveCommunityTheme(themeSelect.value, customName.value);
  if (themeSelect.value === 'custom' && !theme.name) {
    toast(t('Özel topluluk için bir ad yazmalısın.'));
    customName.focus();
    return;
  }

  const requiredAds = count === 1 ? 1 : count === 2 ? 2 : count <= 10 ? 3 : count <= 20 ? 5 : count <= 30 ? 7 : count <= 50 ? 10 : count <= 75 ? 15 : 20;
  const creditKey = [count, theme.id, theme.name, $('#communityFormat').value].join('|');
  if (pendingCommunityKey !== creditKey) {
    pendingCommunityKey = creditKey;
    pendingCommunityAds = 0;
  }
  const button = $('#communityCreate');
  const progress = $('#communityProgress');
  if (!window.AndroidBridge?.requestCommunityRewardedAd) {
    toast(t('Ödüllü reklam sistemi kullanılamıyor. Topluluk oluşturulmadı.'));
    return;
  }
  running = true;
  button.disabled = true;
  input.disabled = true;
  themeSelect.disabled = true;
  customName.disabled = true;
  try {
    for (let ad = pendingCommunityAds + 1; ad <= requiredAds; ad++) {
      progress.textContent = t(`Ödüllü reklam ${ad} / ${requiredAds} tamamlanmalı. Reklam tamamlanmadan karakterler oluşturulmaz.`);
      const rewarded = await new Promise(resolve => {
        let settled = false;
        window.onCommunityRewardResult = (earned, message) => {
          if (settled) return;
          settled = true;
          window.onCommunityRewardResult = null;
          resolve({ earned: !!earned, message: message || '' });
        };
        window.AndroidBridge.requestCommunityRewardedAd();
        setTimeout(() => {
          if (settled) return;
          settled = true;
          window.onCommunityRewardResult = null;
          resolve({ earned: false, message: t('Reklam yanıtı alınamadı. Tekrar deneyebilirsin.') });
        }, 180000);
      });
      if (!rewarded.earned) {
        progress.textContent = rewarded.message || t('Reklam tamamlanmadı. Karakter üretimi başlatılmadı.');
        toast(progress.textContent);
        return;
      }
      pendingCommunityAds = ad;
    }
  } finally {
    if (running) {
      running = false;
      button.disabled = false;
      input.disabled = false;
      themeSelect.disabled = false;
      customName.disabled = false;
    }
  }

  running = true;
  const randomButton = $('#randomChar');
  button.disabled = true;
  input.disabled = true;
  themeSelect.disabled = true;
  customName.disabled = true;
  progress.textContent = t('Karakter motoru hazırlanıyor…');

  const readyUntil = Date.now() + 30000;
  while ((!window.mh?.view || typeof randomButton?.onclick !== 'function') && Date.now() < readyUntil) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const view = window.mh?.view;
  if (!view || typeof randomButton?.onclick !== 'function') {
    progress.textContent = t('Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.');
    toast(t('Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.'));
    button.disabled = false;
    input.disabled = false;
    themeSelect.disabled = false;
    customName.disabled = false;
    running = false;
    return;
  }

  const format = $('#communityFormat').value;
  const extension = format === 'gltf' ? 'gltf' : 'glb';
  let completed = 0;
  let current = 0;
  const fallbackCounts = Object.create(null);
  const matchedCounts = Object.create(null);
  window.__communityTheme = theme;
  window.__communityThemeResult = null;

  try {
    for (let i = 1; i <= count; i++) {
      current = i;
      progress.textContent = t(`${i} / ${count}: ${t(theme.name)} topluluğu için karakter oluşturuluyor…`);
      await randomButton.onclick();
      await frames();

      const themeResult = window.__communityThemeResult || { matchedSlots: [], fallbackSlots: [] };
      if (themeResult.error) throw new Error(themeResult.error);
      for (const slot of themeResult.matchedSlots || []) matchedCounts[slot] = (matchedCounts[slot] || 0) + 1;
      for (const slot of themeResult.fallbackSlots || []) fallbackCounts[slot] = (fallbackCounts[slot] || 0) + 1;

      const record = saveGeneratedCharacter({
        prefix: theme.slug,
        label: theme.name,
        themeId: theme.baseId || theme.id
      });
      const minor = record.age < 18;
      const animationIds = CLIPS
        .filter(clip => !(minor && clip.adult))
        .map(clip => clip.id);

      progress.textContent = t(`${i} / ${count}: ${record.fileBase}.${extension} hazırlanıyor…`);
      if (extension === 'glb') {
        const glb = await buildGLB(view, animationIds, true);
        await saveGLB(glb, record.fileBase + '.glb');
      } else {
        const gltf = await buildGLB(view, animationIds, false);
        await saveGLTF(gltf, record.fileBase + '.gltf');
      }

      completed++;
      progress.textContent = t(`${completed} / ${count} karakter kaydedildi.`);
      await new Promise(resolve => setTimeout(resolve, 30));
    }

    const fallbackSlots = Object.keys(fallbackCounts);
    const matchedSlots = Object.keys(matchedCounts);
    const fallbackNote = fallbackSlots.length
      ? (theme.id === 'beach'
        ? ' Uygun plaj modeli bulunmayan parçalar giydirilmedi: ' + fallbackSlots.join(', ') + '.'
        : ' Bazı kıyafet türlerinde bu temaya özel model bulunamadığı için genel gardıroptan seçim yapıldı: ' + fallbackSlots.join(', ') + '.')
      : '';
    const matchNote = matchedSlots.length
      ? ' Temaya uygun 3B model kullanılan parçalar: ' + matchedSlots.join(', ') + '.'
      : ' Bu tema için özel 3B kıyafet eşleşmesi bulunamadı; genel rastgele gardırop kullanıldı.';
    toast(t(`${completed} karakter ${t(theme.name)} topluluğu olarak kaydedildi.`));
    progress.textContent = t(`Tamamlandı: ${completed} / ${count}. Her karakter ayrı ${extension.toUpperCase()} dosyası olarak kaydedildi.${matchNote}${fallbackNote}`);
    pendingCommunityKey = '';
    pendingCommunityAds = 0;
  } catch (error) {
    const message = error?.message || String(error);
    progress.textContent = t(`İşlem ${current}. karakterde durdu. Tamamlanan: ${completed}. Hata: ${message}`);
    toast(t('Toplu üretim durdu: ') + message);
  } finally {
    window.__communityTheme = null;
    window.__communityThemeResult = null;
    running = false;
    button.disabled = false;
    input.disabled = false;
    themeSelect.disabled = false;
    customName.disabled = false;
  }
});
