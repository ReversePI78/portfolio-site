import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import { compile } from 'sass';
import { composePortfolio, paginatePortfolio } from './portfolio-pdf-layout.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const siteUrl = 'https://reversepi78.github.io/portfolio-site/';
export const pdfPath = 'downloads/portfolio.pdf';
const imageTypes = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.svg': 'svg+xml', '.webp': 'webp' };

export async function generatePortfolioPdf(directory) {
  const css = compile(join(root, 'tools/portfolio-pdf.scss'), { loadPaths: [join(root, 'assets/scss')] }).css;
  const icons = join(root, 'assets/vendor/bootstrap-icons');
  const [source, iconsCss, iconsFont, regular, bold] = await Promise.all([
    readFile(join(root, 'index.html'), 'utf8'),
    readFile(join(icons, 'bootstrap-icons.css'), 'utf8'),
    readFile(join(icons, 'fonts/bootstrap-icons.woff2'), 'base64'),
    ...['Regular', 'Bold'].map(weight => readFile(join(root, `node_modules/pretendard/dist/web/static/woff2/Pretendard-${weight}.woff2`), 'base64')),
  ]);
  const bundled = process.platform === 'linux';
  const browser = await puppeteer.launch({
    executablePath: bundled ? await chromium.executablePath() : puppeteer.executablePath('chrome'),
    headless: bundled ? 'shell' : true,
    args: bundled ? chromium.args : [],
  });
  try {
    const print = await browser.newPage();
    await print.setOfflineMode(true);
    await print.emulateMediaType('print');
    await print.setContent(`<!doctype html><html lang="ko"><head><meta charset="utf-8">
      <title>심지태 · Unity 게임 클라이언트 개발자 포트폴리오</title><style>
      @font-face { font-family: Pretendard; font-weight: 400; src: url(data:font/woff2;base64,${regular}) format('woff2'); }
      @font-face { font-family: Pretendard; font-weight: 700; src: url(data:font/woff2;base64,${bold}) format('woff2'); }
      ${iconsCss.replace(/@font-face\s*\{[^}]*\}/, `@font-face { font-family: bootstrap-icons; src: url(data:font/woff2;base64,${iconsFont}) format('woff2'); }`)}
      ${css}</style></head><body></body></html>`);
    const paths = await print.evaluate(composePortfolio, source, siteUrl);
    const images = await Promise.all(paths.map(async path => {
      const type = imageTypes[extname(path).toLowerCase()];
      if (!type || !/^assets\/img\/(?:[\w-]+\/)*[\w.-]+$/.test(path)) throw new Error(`잘못된 PDF 이미지 경로: ${path}`);
      return [path, `data:image/${type};base64,${await readFile(join(root, path), 'base64')}`];
    }));
    const pages = await print.evaluate(paginatePortfolio, Object.fromEntries(images));
    const pdf = Buffer.from(await print.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true }));
    const printData = pdf.toString('latin1');
    if ((printData.match(/\/Type\s*\/Page\b/g) ?? []).length !== pages.length) {
      throw new Error('PDF에 예상하지 못한 페이지가 추가되었거나 누락되었습니다.');
    }
    const sizes = [...printData.matchAll(/\/MediaBox\s*\[0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)];
    if (sizes.length !== pages.length || sizes.some(([, width, height]) => Math.abs(width - 841.89) > 2 || Math.abs(height - 595.28) > 2)) {
      throw new Error('PDF 용지 크기가 A4 가로형과 일치하지 않습니다.');
    }
    if (!printData.includes('/FontFile') || !printData.includes('/ToUnicode')) {
      throw new Error('PDF에 검색 가능한 내장 글꼴이 없습니다.');
    }
    const destination = join(directory, pdfPath);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(`${destination}.tmp`, pdf);
    await rename(`${destination}.tmp`, destination);
    console.log(`포트폴리오 PDF 생성 완료 (${pages.length}쪽): ${pages.join(' · ')}`);
  } finally {
    await browser.close();
  }
}
