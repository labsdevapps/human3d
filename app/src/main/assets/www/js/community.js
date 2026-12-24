import { CLIPS } from './anim.js';
import { buildGLB, saveGLB, saveGLTF } from './export.js';
import { frames, saveGeneratedCharacter, toast } from './saved.js';

const $ = selector => document.querySelector(selector);
let running = false;

$('#communityCreate').addEventListener('click', async () => {
  if (running) return;
  const input = $('#communityCount');
  const count = Number(input.value);
  if (!Number.isSafeInteger(count) || count < 2 || count > 100) {
    toast('2 ile 100 arasında karakter sayısı girmelisin.');
    input.focus();
    return;
  }

  running = true;
  const button = $('#communityCreate');
  const progress = $('#communityProgress');
  const randomButton = $('#randomChar');
  button.disabled = true;
  input.disabled = true;
  progress.textContent = 'Karakter motoru hazırlanıyor…';

  // Ana 3B sahne verileri asenkron yüklenir. Kullanıcı menüyü erken açarsa
  // üretim düğmesi boşa basılmış gibi kalmasın; motor hazır olana kadar bekle.
  const readyUntil = Date.now() + 30000;
  while ((!window.mh?.view || typeof randomButton?.onclick !== 'function') && Date.now() < readyUntil) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const view = window.mh?.view;
  if (!view || typeof randomButton?.onclick !== 'function') {
    progress.textContent = 'Karakter motoru başlatılamadı. Sayfayı yenileyip tekrar dene.';
    toast('Karakter motoru hazır değil. Sayfayı yenileyip tekrar dene.');
    button.disabled = false;
    input.disabled = false;
    running = false;
    return;
  }
  const format = $('#communityFormat').value;
  const extension = format === 'gltf' ? 'gltf' : 'glb';
  let completed = 0;
  let current = 0;

  try {
    for (let i = 1; i <= count; i++) {
      current = i;
      progress.textContent = `${i} / ${count}: Rastgele karakter oluşturuluyor…`;
      // Var olan rastgele üreticiyi kullanır; her turda yeni bir karakter üretir.
      await randomButton.onclick();
      await frames();

      const record = saveGeneratedCharacter();
      const minor = record.age < 18;
      const animationIds = CLIPS
        .filter(clip => !(minor && clip.adult))
        .map(clip => clip.id);

      progress.textContent = `${i} / ${count}: ${record.fileBase}.${extension} hazırlanıyor…`;
      if (extension === 'glb') {
        const glb = await buildGLB(view, animationIds, true);
        await saveGLB(glb, record.fileBase + '.glb');
      } else {
        const gltf = await buildGLB(view, animationIds, false);
        await saveGLTF(gltf, record.fileBase + '.gltf');
      }

      completed++;
      progress.textContent = `${completed} / ${count} karakter kaydedildi.`;
      // Büyük sayılarda arayüzün çizim yapmasına fırsat ver.
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    toast(`${completed} karakter Kaydedilenler'e ve telefona ${extension.toUpperCase()} olarak kaydedildi.`);
    progress.textContent = `Tamamlandı: ${completed} / ${count}. Her karakter için yalnızca ${extension.toUpperCase()} dosyası oluşturuldu.`;
  } catch (error) {
    const message = error?.message || String(error);
    progress.textContent = `İşlem ${current}. karakterde durdu. Tamamlanan: ${completed}. Hata: ${message}`;
    toast('Toplu üretim durdu: ' + message);
  } finally {
    running = false;
    button.disabled = false;
    input.disabled = false;
  }
});
