/**
 * Hooks de playwright-bdd.
 *
 * After: se ejecuta al final de CADA escenario. Guarda una captura de pantalla
 * en screenshots/ (nombrada con el escenario y su resultado) y la adjunta al
 * informe Allure para que quede una evidencia visual por escenario.
 */
import { createBdd } from 'playwright-bdd';
import fs from 'node:fs';
import path from 'node:path';

const { After } = createBdd();

const DIR = 'screenshots';

function nombreArchivo($testInfo) {
  // titlePath = [archivo, feature, escenario, (ejemplo)] → nos quedamos con lo legible
  const partes = $testInfo.titlePath.slice(1).join(' - ');
  const limpio = (partes || $testInfo.title)
    .replace(/[\\/:*?"<>|#]+/g, ' ')
    .replace(/\s+/g, '_')
    .slice(0, 100);
  const estado = ($testInfo.status || 'run').toUpperCase();
  return `${limpio}__${estado}.png`;
}

After(async ({ page, $testInfo }) => {
  // Repinta el canvas para que la captura refleje el estado final del tablero.
  await page.evaluate(() => {
    try {
      if (typeof G !== 'undefined' && G && typeof draw === 'function') draw();
    } catch (e) {
      /* si no hay partida activa, se ignora */
    }
  });

  fs.mkdirSync(DIR, { recursive: true });
  const destino = path.join(DIR, nombreArchivo($testInfo));
  const captura = await page.screenshot({ fullPage: true });
  fs.writeFileSync(destino, captura);

  // Adjunta la captura al reporte (Allure la mostrará dentro de cada escenario).
  await $testInfo.attach('captura-final', { body: captura, contentType: 'image/png' });
});
