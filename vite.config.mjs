import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { generatePortfolioPdf } from './tools/portfolio-pdf.mjs';

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const pdfSources = new Set(['./index.html', './tools/portfolio-pdf.scss', './assets/scss/_tokens.scss']
  .map(path => fileURLToPath(new URL(path, import.meta.url))));

export default defineConfig(async ({ command, isPreview }) => {
  if (command !== 'serve' || isPreview) return {};
  await generatePortfolioPdf(publicDirectory);
  return {
    plugins: [{
      name: 'portfolio-pdf-preview',
      configureServer(server) {
        let pending = Promise.resolve();
        server.watcher.on('change', path => {
          if (!pdfSources.has(path)) return;
          pending = pending.then(() => generatePortfolioPdf(publicDirectory)).catch(error => {
            server.config.logger.error(`미리보기 PDF 갱신 실패: ${error.message}`);
          });
        });
      },
    }],
  };
});
