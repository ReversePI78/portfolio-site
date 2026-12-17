// Puppeteer가 브라우저에서 실행하는 PDF 전용 문서 구성 및 페이지 분할입니다.
export function composePortfolio(pdfSource, siteUrl) {
  const source = new DOMParser().parseFromString(pdfSource, 'text/html');
  const get = (selector, root = source) => root.querySelector(selector);
  const all = (selector, root = source) => [...root.querySelectorAll(selector)];
  const text = (selector, root = source) => get(selector, root).textContent.trim();
  const el = (tag, value, className) => {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const copy = (node) => {
    const clone = node.cloneNode(true);
    for (const item of [clone, ...all('*', clone)]) {
      if (item.id) item.removeAttribute('id');
      if (item.matches('a')) {
        const href = item.getAttribute('href');
        if (href) item.href = new URL(href, siteUrl).href;
        item.removeAttribute('aria-labelledby');
        item.removeAttribute('aria-describedby');
      }
      if (item.matches('img')) {
        item.dataset.pdfSrc = item.getAttribute('src');
        item.removeAttribute('src');
        item.removeAttribute('loading');
      }
    }
    return clone;
  };
  const link = (value, href) => {
    const node = el('a', value);
    node.href = new URL(href, siteUrl).href;
    return node;
  };
  const title = id => text(`#${id}-title`);
  const cover = el('div', '', 'cover-content');
  const greeting = copy(get('.hero-greeting-lines'));
  greeting.removeAttribute('aria-hidden');
  const headline = el('h1');
  headline.append(greeting);
  const intro = el('div', '', 'cover-greeting');
  intro.append(headline, el('p', text('.profile-title'), 'cover-role'));
  const actions = el('div', '', 'cover-actions');
  const homeLink = link('홈페이지에서 보기', siteUrl);
  homeLink.prepend(el('i', '', 'bi bi-play-fill'));
  actions.append(homeLink);
  cover.append(intro, actions);

  const sidebar = el('aside', '', 'pdf-sidebar');
  const profile = copy(get('#sidebar-content .profile'));
  const nav = copy(get('#navmenu'));
  for (const [index, item] of all('a', nav).entries()) {
    item.dataset.section = ['Home', title('about'), title('portfolio'), title('skills'), title('story'), title('contact')][index];
    item.removeAttribute('aria-current');
    item.classList.remove('active');
  }
  sidebar.append(profile, nav);
  const storyTabs = all('#story .story-panel h3').map(heading => heading.textContent.trim());

  const projects = all('#portfolio-grid .project-card').map(card => {
    const item = link('', card.getAttribute('href'));
    item.className = 'project';
    const media = get('.project-media', card);
    const sourceImage = get('img', media);
    if (sourceImage || media.dataset.printCover) {
      const image = sourceImage ? copy(sourceImage) : el('img');
      if (!sourceImage) {
        image.dataset.pdfSrc = media.dataset.printCover;
        image.alt = media.dataset.coverLabel;
      }
      item.append(image);
    }
    item.append(copy(get('.project-body', card)));
    return item;
  });

  const flow = [
    { label: 'Home', blocks: [cover] },
    { label: title('about'), blocks: all('#about .about-card').map(copy) },
    { label: title('portfolio'), blocks: projects, headingLink: copy(get('.portfolio-open')) },
    { label: title('skills'), blocks: all('#skills .skill-group').map(copy) },
    ...all('#story .story-panel').map(panel => ({
      label: title('story'), subtitle: text('h3', panel),
      blocks: all('.story-entry', panel).map(copy),
    })),
    { label: title('contact'), blocks: all('#contact .contact-panel').map(copy) },
  ];

  // 먼저 모든 묶음을 렌더링해 사용하는 이미지와 글꼴을 로드할 수 있게 합니다.
  const staging = el('div', '', 'staging');
  staging.append(sidebar, ...flow.flatMap(section => section.blocks));
  document.body.append(staging);
  window.portfolioPrint = { flow, sidebar, storyTabs };
  return [...new Set(all('[data-pdf-src]', staging).map(image => image.dataset.pdfSrc))];
}

export async function paginatePortfolio(assets) {
  const { flow, sidebar, storyTabs } = window.portfolioPrint;
  await Promise.all([...document.images].map(async image => {
    image.src = assets[image.dataset.pdfSrc];
    await image.decode();
  }));
  await Promise.all([400, 700].map(weight => document.fonts.load(`${weight} 14px Pretendard`, '게임 개발자')));
  await document.fonts.load('16px bootstrap-icons');
  await document.fonts.ready;
  if ([...document.fonts].some(font => font.status !== 'loaded')) throw new Error('PDF 글꼴을 불러오지 못했습니다.');

  const pages = [];
  function newPage(section, continued) {
    const page = document.createElement('section');
    page.className = 'sheet';
    page.dataset.section = section.label;
    const header = document.createElement('header');
    const title = document.createElement('h2');
    title.textContent = section.label;
    const headingRow = document.createElement('div');
    headingRow.className = 'heading-row';
    headingRow.append(title);
    if (continued) {
      const continuation = document.createElement('span');
      continuation.className = 'continuation';
      continuation.textContent = '(계속)';
      headingRow.append(continuation);
    }
    if (section.headingLink) headingRow.append(section.headingLink.cloneNode(true));
    header.append(headingRow);
    if (section.subtitle) {
      const tabs = document.createElement('ul');
      tabs.className = 'pdf-story-tabs';
      for (const label of storyTabs) {
        const tab = document.createElement('li');
        tab.textContent = label;
        if (label === section.subtitle) tab.setAttribute('aria-current', 'true');
        tabs.append(tab);
      }
      header.append(tabs);
    }
    const content = document.createElement('div');
    content.className = 'sheet-content';
    const footer = document.createElement('footer');
    footer.textContent = String(pages.length + 1).padStart(2, '0');
    const pageSidebar = sidebar.cloneNode(true);
    pageSidebar.querySelector(`[data-section="${section.label}"]`).setAttribute('aria-current', 'page');
    pageSidebar.append(footer);
    const main = document.createElement('div');
    main.className = 'sheet-main';
    main.append(header, content);
    page.append(pageSidebar, main);
    document.body.append(page);
    pages.push(page);
    return content;
  }

  const fits = content => content.scrollHeight <= content.clientHeight && content.scrollWidth <= content.clientWidth;

  function tryPlace(content, block) {
    content.append(block);
    if (fits(content)) return true;
    block.remove();
    return false;
  }

  for (const section of flow) {
    let content = newPage(section, false);
    for (const block of section.blocks) {
      if (tryPlace(content, block)) continue;
      if (content.childElementCount) {
        content = newPage(section, true);
        if (tryPlace(content, block)) continue;
      }
      if (section.label !== 'Story') throw new Error(`PDF 한 페이지에 배치할 수 없는 블록: ${section.label}`);

      // 한 Story 항목이 빈 페이지에도 안 들어갈 때만 문단 사이에서 분리합니다.
      const heading = block.firstElementChild;
      const paragraphs = [...block.children].slice(1).map(node => [node]);
      if (paragraphs.at(-1)?.[0].matches('ul')) paragraphs.at(-2).push(...paragraphs.pop());
      let group;
      for (const nodes of paragraphs) {
        if (!group) {
          group = block.cloneNode(false);
          group.append(heading.cloneNode(true));
          content.append(group);
        }
        group.append(...nodes);
        if (fits(content)) continue;
        nodes.forEach(node => node.remove());
        if (group.childElementCount === 1) throw new Error(`PDF 한 페이지에 배치할 수 없는 문단: ${heading.textContent}`);
        content = newPage(section, true);
        group = block.cloneNode(false);
        const repeatedHeading = heading.cloneNode(true);
        repeatedHeading.append(' (계속)');
        group.append(repeatedHeading, ...nodes);
        if (!tryPlace(content, group)) throw new Error(`PDF 한 페이지에 배치할 수 없는 문단: ${heading.textContent}`);
      }
    }
  }
  document.querySelector('.staging').remove();
  for (const page of pages) {
    const side = page.querySelector('.pdf-sidebar');
    if (!fits(side)) throw new Error(`PDF 사이드바 영역을 벗어난 콘텐츠: ${page.dataset.section}`);
    const content = page.querySelector('.sheet-content');
    const bounds = content.getBoundingClientRect();
    if (!content.childElementCount || !fits(content) || [...content.querySelectorAll('*')].some(node => {
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.bottom > bounds.bottom + 1);
    })) throw new Error(`PDF 영역을 벗어난 콘텐츠: ${page.dataset.section}`);
  }
  for (const chip of document.querySelectorAll('.skill-list li')) {
    const bounds = chip.closest('.skill-group').getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right || rect.bottom > bounds.bottom) {
      throw new Error(`Skills 카드 밖으로 벗어난 칩: ${chip.textContent}`);
    }
  }
  return pages.map(page => page.dataset.section);
}
