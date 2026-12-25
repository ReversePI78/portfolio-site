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
  const setLink = (node, href) => {
    node.href = new URL(href, siteUrl).href;
    node.target = '_blank';
    node.rel = 'noopener';
  };
  const copy = (node) => {
    const clone = node.cloneNode(true);
    for (const item of [clone, ...all('*', clone)]) {
      if (item.id) item.removeAttribute('id');
      if (item.matches('a')) {
        const href = item.getAttribute('href');
        if (href) setLink(item, href);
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
    setLink(node, href);
    return node;
  };
  const title = id => text(`#${id}-title`);
  const greeting = copy(get('.hero-greeting-lines'));
  greeting.removeAttribute('aria-hidden');
  const headline = el('p', '', 'about-greeting');
  headline.append(greeting);
  const intro = el('div', '', 'about-intro');
  const homeLink = link('홈페이지에서 보기', siteUrl);
  homeLink.className = 'home-link';
  const homeIcon = el('i', '', 'bi bi-box-arrow-up-right');
  homeIcon.setAttribute('aria-hidden', 'true');
  homeLink.append(homeIcon);
  intro.append(headline, el('p', 'Unity 게임 클라이언트 개발자', 'about-role'), homeLink);

  const projects = all('#portfolio-grid .project-card').map(card => {
    const item = el('article', '', 'project');
    const body = copy(get('.project-body', card));
    const detailLink = get('.project-detail-link', body);
    const media = get('.project-media', card);
    const sourceImage = get('img', media);
    if (sourceImage || media.dataset.printCover) {
      const image = sourceImage ? copy(sourceImage) : el('img');
      if (!sourceImage) {
        image.dataset.pdfSrc = media.dataset.printCover;
        image.alt = media.dataset.coverLabel;
      }
      const coverLink = link('', detailLink.href);
      coverLink.className = 'project-cover';
      coverLink.append(image);
      item.append(coverLink);
    }
    item.append(body, copy(get('.project-highlights', card)));
    return item;
  });

  const storyPages = [];
  for (const panel of all('#story .story-panel')) {
    const group = { topic: panel.id, title: text('h3', panel), blocks: all('.story-entry:not([data-pdf-exclude])', panel).map(copy) };
    if (!group.blocks.length) continue;
    const previousGroups = storyPages.at(-1);
    const previousTopic = previousGroups?.at(-1).topic;
    if (group.topic === 'story-motivation' && previousTopic === 'story-weaknesses') {
      previousGroups.push(group);
    } else {
      storyPages.push([group]);
    }
  }

  const flow = [
    { label: title('about'), blocks: [intro, ...all('#about .about-card').map(copy)] },
    { label: title('portfolio'), blocks: projects, headingLink: copy(get('.portfolio-open')) },
    { label: title('skills'), blocks: all('#skills .skill-group').map(copy), panelClass: 'skill-groups' },
    ...storyPages.map(groups => ({ label: title('story'), groups, panelClass: 'story-panel' })),
  ];

  // 먼저 모든 묶음을 렌더링해 사용하는 이미지와 글꼴을 로드할 수 있게 합니다.
  const staging = el('div', '', 'staging');
  staging.append(...flow.flatMap(section => section.blocks ?? section.groups.flatMap(group => group.blocks)));
  document.body.append(staging);
  window.portfolioPrint = { flow, credits: copy(get('#footer .credits')) };
  return [...new Set(all('[data-pdf-src]', staging).map(image => image.dataset.pdfSrc))];
}

export async function paginatePortfolio(assets) {
  const { flow, credits } = window.portfolioPrint;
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
    const content = document.createElement('div');
    content.className = 'sheet-content';
    let target = content;
    if (section.panelClass) {
      target = document.createElement('div');
      target.className = section.panelClass;
      content.append(target);
    }
    const footer = document.createElement('footer');
    const number = document.createElement('span');
    number.className = 'page-number';
    number.textContent = String(pages.length + 1).padStart(2, '0');
    footer.append(number);
    page.append(header, content, footer);
    document.body.append(page);
    pages.push(page);
    return { content, target };
  }

  function fits(content) {
    const bounds = content.getBoundingClientRect();
    return content.scrollHeight <= content.clientHeight && content.scrollWidth <= content.clientWidth &&
      [...content.children].every(child => {
        const rect = child.getBoundingClientRect();
        return rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1 &&
          rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
      });
  }

  function tryPlace(content, target, block) {
    target.append(block);
    if (fits(content)) return true;
    block.remove();
    return false;
  }

  function placeStory(section) {
    let { content, target } = newPage(section, false);
    for (const group of section.groups) {
      function addGroup() {
        const container = document.createElement('section');
        container.className = 'story-section';
        const heading = document.createElement('h3');
        heading.textContent = group.title;
        container.append(heading);
        target.append(container);
        return container;
      }

      let container = addGroup();
      for (const block of group.blocks) {
        if (tryPlace(content, container, block)) continue;
        if (container.childElementCount > 1 || container.previousElementSibling) {
          if (container.childElementCount === 1) container.remove();
          ({ content, target } = newPage(section, true));
          container = addGroup();
          if (tryPlace(content, container, block)) continue;
        }

        // 빈 쪽에도 들어가지 않는 항목은 소제목을 반복하고 문단 사이에서 나눕니다.
        const heading = block.firstElementChild;
        const paragraphs = [...block.children].slice(1).map(node => [node]);
        if (paragraphs.length > 1 && paragraphs.at(-1)[0].matches('ul')) paragraphs.at(-2).push(...paragraphs.pop());
        let part = block.cloneNode(false);
        part.append(heading.cloneNode(true));
        container.append(part);
        for (const nodes of paragraphs) {
          part.append(...nodes);
          if (fits(content)) continue;
          nodes.forEach(node => node.remove());
          if (part.childElementCount === 1) throw new Error(`PDF 한 페이지에 배치할 수 없는 문단: ${heading.textContent}`);
          ({ content, target } = newPage(section, true));
          container = addGroup();
          part = block.cloneNode(false);
          const repeatedHeading = heading.cloneNode(true);
          repeatedHeading.append(' (계속)');
          part.append(repeatedHeading, ...nodes);
          if (!tryPlace(content, container, part)) throw new Error(`PDF 한 페이지에 배치할 수 없는 문단: ${heading.textContent}`);
        }
      }
    }
  }

  for (const section of flow) {
    if (section.groups) {
      placeStory(section);
      continue;
    }
    let { content, target } = newPage(section, false);
    for (const block of section.blocks) {
      if (tryPlace(content, target, block)) continue;
      if (target.childElementCount) {
        ({ content, target } = newPage(section, true));
        if (tryPlace(content, target, block)) continue;
      }
      throw new Error(`PDF 한 페이지에 배치할 수 없는 블록: ${section.label}`);
    }
  }
  document.querySelector('.staging').remove();
  pages.at(-1).querySelector('footer').prepend(credits);
  for (const page of pages) {
    const content = page.querySelector('.sheet-content');
    const bounds = content.getBoundingClientRect();
    if (!content.childElementCount || !fits(content) || [...content.querySelectorAll('*')].some(node => {
      if (node.matches('.visually-hidden')) return false;
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1 || rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1);
    })) throw new Error(`PDF 영역을 벗어난 콘텐츠: ${page.dataset.section}`);
  }
  for (const chip of document.querySelectorAll('.skill-list li')) {
    const bounds = chip.closest('.skill-group').getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right || rect.bottom > bounds.bottom) {
      throw new Error(`Skills 카드 밖으로 벗어난 칩: ${chip.textContent}`);
    }
  }
  return pages.map(page => [...page.querySelectorAll('h2, .story-section > h3')]
    .map(heading => heading.textContent.trim()).join(' / '));
}
