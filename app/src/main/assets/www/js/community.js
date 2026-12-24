import { CLIPS } from './anim.js';
import { buildGLB, saveGLB, saveGLTF } from './export.js';
import { frames, saveGeneratedCharacter, toast } from './saved.js';

const $ = selector => document.querySelector(selector);
let running = false;

$('#communityCreate').addEventListener('click', async () => {
  if (running) return;
  const input = $('#communityCount');
  const count = Number(input.value);
  if (!Number.isSafeInteger(count) || count < 2) {
    toast('En az 2 karakter girmelisin.');
    input.focus();
    return;
  }

  const view = window.mh?.view;
  const randomButton = $('#randomChar');
  if (!view || !randomButton) {
    toast('Karakter motoru henüz hazır değil.');
    return;
  }

  running = true;
  const button = $('#communityCreate');
  const progress = $('#communityProgress');
  button.disabled = true;
  input.disabled = true;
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

      progress.textContent = `${i} / ${count}: ${record.fileBase} GLB hazırlanıyor…`;
      const glb = await buildGLB(view, animationIds, true);
      await saveGLB(glb, record.fileBase + '.glb');

      progress.textContent = `${i} / ${count}: ${record.fileBase} glTF hazırlanıyor…`;
      const gltf = await buildGLB(view, animationIds, false);
      await saveGLTF(gltf, record.fileBase + '.gltf');

      completed++;
      progress.textContent = `${completed} / ${count} karakter kaydedildi.`;
      // Büyük sayılarda arayüzün çizim yapmasına fırsat ver.
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    toast(`${completed} karakter Kaydedilenler'e ve telefona kaydedildi.`);
    progress.textContent = `Tamamlandı: ${completed} / ${count}. Her karakter için GLB + glTF oluşturuldu.`;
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
