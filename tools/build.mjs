import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, writeFile, rm, lstat } from 'node:fs/promises';
import { dirname, extname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';
import { generatePortfolioPdf } from './portfolio-pdf.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'dist');
const outputRelative = relative(root, output);
if (!outputRelative || outputRelative.startsWith('..') || isAbsolute(outputRelative)) {
  throw new Error('빌드 출력 경로가 프로젝트 내부가 아닙니다.');
}
const outputInfo = await lstat(output).catch(error => {
  if (error.code === 'ENOENT') return null;
  throw error;
});
if (outputInfo?.isSymbolicLink()) throw new Error('출력 폴더의 심볼릭 링크를 먼저 확인해 주세요.');

const scssEntry = 'assets/scss/main.scss';
const cssEntry = 'assets/css/main.css';
const css = `${compile(join(root, scssEntry)).css}\n`;
const scriptDirectory = 'assets/js';
const scripts = (await readdir(join(root, scriptDirectory))).filter(name => name.endsWith('.js'));
const versionedAssets = new Map();

function versionAsset(path, content) {
  const extension = extname(path);
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 12);
  versionedAssets.set(path, { path: `${path.slice(0, -extension.length)}.${hash}${extension}`, content });
}

versionAsset(cssEntry, css);
for (const script of scripts) {
  const path = `${scriptDirectory}/${script}`;
  versionAsset(path, await readFile(join(root, path)));
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const pages = (await readdir(root)).filter(name => name.endsWith('.html'));
for (const page of pages) {
  const html = await readFile(join(root, page), 'utf8');
  const builtHtml = html
    .replaceAll(`href="${scssEntry}"`, `href="${versionedAssets.get(cssEntry).path}"`)
    .replaceAll(/src="(\.\/)?(assets\/js\/[^"]+)"/g, (reference, prefix = '', path) => {
      const asset = versionedAssets.get(path);
      return asset ? `src="${prefix}${asset.path}"` : reference;
    });
  await writeFile(join(output, page), builtHtml);
}
await cp(join(root, 'assets'), join(output, 'assets'), {
  recursive: true,
  filter: source => !source.endsWith('.scss'),
});
await mkdir(join(output, 'assets/css'), { recursive: true });
// 이전 배포의 HTML이 참조하는 기존 CSS 경로를 유지한다.
await writeFile(join(output, cssEntry), css);
for (const asset of versionedAssets.values()) {
  await writeFile(join(output, asset.path), asset.content);
}
await cp(join(root, 'Readme.txt'), join(output, 'Readme.txt'));
await generatePortfolioPdf(output);
console.log(`정적 사이트 빌드 완료: HTML ${pages.length}개, Sass 컴파일 및 에셋 복사 완료.`);
