// Gera o PDF dos slides a partir de slides.html (tema "clínica" do sistema).
// Uso: node docs/apresentacao/gerar_pdf.mjs   (precisa do pacote playwright instalado em algum lugar: PLAYWRIGHT=/caminho/index.mjs)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const aqui = path.dirname(fileURLToPath(import.meta.url));
const saida = path.join(aqui, '..', '..', 'entrega', '06 - Apresentacao final - Equipe 10.pdf');
const previa = process.argv[2];

const navegador = await chromium.launch();
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
await pagina.goto(pathToFileURL(path.join(aqui, 'slides.html')).href, { waitUntil: 'networkidle' });
await pagina.evaluate(() => document.fonts.ready);
await pagina.pdf({ path: saida, width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
if (previa) {
  const slides = await pagina.locator('.slide').all();
  for (let i = 0; i < slides.length; i++) await slides[i].screenshot({ path: path.join(previa, `slide-${String(i + 1).padStart(2, '0')}.png`) });
}
await navegador.close();
console.log('ok ->', saida);
