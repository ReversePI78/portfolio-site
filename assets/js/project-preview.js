import { enhancePortfolioCode } from './portfolio-code.js';

const dialog = document.querySelector('#project-preview');
const title = dialog.querySelector('#project-preview-title');
const content = dialog.querySelector('.project-preview-content');
const sectionHost = dialog.querySelector('.project-preview-section');
const status = dialog.querySelector('.project-preview-status');
const sourceLink = dialog.querySelector('.project-preview-source');
const links = document.querySelectorAll('#portfolio-grid .project-highlights a, #story .story-reference');
let portfolioDocument;
let revision = 0;

function loadPortfolio(url) {
  portfolioDocument ??= fetch(url, { mode: 'same-origin' }).then(async response => {
    if (!response.ok) throw new Error('포트폴리오를 불러오지 못했습니다.');
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    return template.content;
  }).catch(error => {
    portfolioDocument = undefined;
    throw error;
  });
  return portfolioDocument;
}

async function showPreview(link) {
  const current = ++revision;
  const url = new URL(link.href);
  const storyEntry = link.closest('.story-entry');
  title.textContent = link.textContent.trim();
  sourceLink.href = url.href;
  sourceLink.target = storyEntry ? '_blank' : '_self';
  sourceLink.textContent = storyEntry ? '원문 열기 (새 탭)' : '포트폴리오에서 해당 파트 열기';
  sourceLink.hidden = !storyEntry;
  sectionHost.replaceChildren();
  status.hidden = Boolean(storyEntry);
  status.textContent = storyEntry ? '' : '기술 상세 내용을 불러오는 중입니다.';

  if (storyEntry) {
    for (const node of storyEntry.querySelectorAll(':scope > h4, :scope > p')) {
      sectionHost.append(node.cloneNode(true));
    }
  }
  dialog.showModal();
  content.scrollTop = 0;
  if (storyEntry) return;

  const project = url.searchParams.get('item');
  const anchor = url.hash.slice(1);
  try {
    url.search = url.hash = '';
    const portfolio = await loadPortfolio(url);
    if (!dialog.open || current !== revision) return;
    const section = portfolio.getElementById(anchor)?.closest('.portfolio-case-section');
    if (!section || !portfolio.getElementById(project)?.contains(section)) {
      throw new Error('연결된 기술 섹션을 찾지 못했습니다.');
    }
    sectionHost.append(document.importNode(section, true));
    enhancePortfolioCode(sectionHost);
    status.hidden = true;
  } catch {
    if (!dialog.open || current !== revision) return;
    status.textContent = '미리보기를 열지 못했습니다.';
    sourceLink.hidden = false;
  }
}

if (typeof dialog.showModal === 'function') {
  for (const link of links) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      void showPreview(link);
    });
  }
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) sectionHost.replaceChildren();
  });
}
