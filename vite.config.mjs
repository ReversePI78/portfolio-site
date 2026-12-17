import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { generatePortfolioPdf } from './tools/portfolio-pdf.mjs';

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const homepage = fileURLToPath(new URL('./index.html', import.meta.url));

export default defineConfig(async ({ command, isPreview }) => {
  if (command !== 'serve' || isPreview) return {};
  await generatePortfolioPdf(publicDirectory);
  return {
    plugins: [{
      name: 'portfolio-pdf-preview',
      configureServer(server) {
        let pending = Promise.resolve();
        server.watcher.on('change', path => {
          if (path !== homepage) return;
          pending = pending.then(() => generatePortfolioPdf(publicDirectory)).catch(error => {
            server.config.logger.error(`미리보기 PDF 갱신 실패: ${error.message}`);
          });
        });
      },
    }],
  };
});
