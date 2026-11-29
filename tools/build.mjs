import { cp, mkdir, readdir, readFile, writeFile, rm, lstat } from 'node:fs/promises';
import { dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';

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
const { css } = compile(join(root, scssEntry));
const cssOutput = join(output, cssEntry);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const pages = (await readdir(root)).filter(name => name.endsWith('.html'));
for (const page of pages) {
  const html = await readFile(join(root, page), 'utf8');
  await writeFile(join(output, page), html.replaceAll(`href="${scssEntry}"`, `href="${cssEntry}"`));
}
await cp(join(root, 'assets'), join(output, 'assets'), {
  recursive: true,
  filter: source => !source.endsWith('.scss'),
});
await mkdir(dirname(cssOutput), { recursive: true });
await writeFile(cssOutput, `${css}\n`);
await cp(join(root, 'Readme.txt'), join(output, 'Readme.txt'));
console.log(`정적 사이트 빌드 완료: HTML ${pages.length}개, Sass 컴파일 및 에셋 복사 완료.`);
