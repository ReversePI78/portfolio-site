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
  const cover = el('div', '', 'cover-content');
  const mark = el('div', '', 'cover-mark');
  const logo = copy(get('.steam-intro-mark img'));
  logo.alt = 'Steam 로고';
  mark.append(logo);
  const greeting = copy(get('.hero-greeting-lines'));
  greeting.removeAttribute('aria-hidden');
  greeting.firstElementChild.replaceChildren(
    el('span', '게임의 재미를', 'hero-typed'),
    ' 코드로 구현하는',
  );
  const headline = el('h1');
  headline.append(greeting);
  const intro = el('div', '', 'cover-greeting');
  intro.append(headline, el('p', text('.about-profile-role'), 'cover-role'));
  const actions = el('div', '', 'cover-actions');
  const homeLink = link('홈페이지에서 보기', siteUrl);
  const homeIcon = el('i', '', 'bi bi-box-arrow-up-right');
  homeIcon.setAttribute('aria-hidden', 'true');
  homeLink.append(homeIcon);
  actions.append(homeLink);
  intro.append(actions);
  cover.append(mark, intro);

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
    const body = copy(get('.project-body', card));
    const icon = el('i', '', 'bi bi-box-arrow-up-right');
    icon.setAttribute('aria-hidden', 'true');
    get('h3', body).append(icon);
    item.append(body);
    return item;
  });

  const contacts = all('#contact .contact-panel').map(copy);
  const social = contacts.map(panel => get('.contact-social', panel)).find(Boolean);
  const notion = get('#sidebar-content .social-links .notion');
  if (social && notion && !all('a', social).some(item => item.href === new URL(notion.getAttribute('href'), siteUrl).href)) {
    const item = el('li');
    const notionLink = copy(notion);
    notionLink.append(el('span', 'Notion'));
    item.append(notionLink);
    social.append(item);
  }

  const flow = [
    { label: 'Home', blocks: [cover] },
    { label: title('about'), blocks: all('#about .about-card').map(copy) },
    { label: title('portfolio'), blocks: projects, headingLink: copy(get('.portfolio-open')) },
    { label: title('skills'), blocks: all('#skills .skill-group').map(copy) },
    ...all('#story .story-panel').map(panel => ({
      label: title('story'), subtitle: text('h3', panel),
      blocks: all('.story-entry', panel).map(copy),
    })),
    { label: title('contact'), blocks: contacts, credits: copy(get('#footer .credits')) },
  ];

  // 먼저 모든 묶음을 렌더링해 사용하는 이미지와 글꼴을 로드할 수 있게 합니다.
  const staging = el('div', '', 'staging');
  staging.append(...flow.flatMap(section => section.blocks));
  document.body.append(staging);
  window.portfolioPrint = flow;
  return [...new Set(all('[data-pdf-src]', staging).map(image => image.dataset.pdfSrc))];
}

export async function paginatePortfolio(assets) {
  const flow = window.portfolioPrint;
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
    if (section.subtitle) {
      const label = document.createElement('span');
      label.className = 'story-label';
      label.textContent = section.label;
      title.append(label, ` ${section.subtitle}`);
    } else {
      title.textContent = section.label;
    }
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
    const footer = document.createElement('footer');
    if (section.credits) footer.append(section.credits.cloneNode(true));
    const number = document.createElement('span');
    number.className = 'page-number';
    number.textContent = String(pages.length + 1).padStart(2, '0');
    footer.append(number);
    page.append(header, content, footer);
    document.body.append(page);
    pages.push(page);
    return content;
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
      if (paragraphs.length > 1 && paragraphs.at(-1)[0].matches('ul')) paragraphs.at(-2).push(...paragraphs.pop());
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
  return pages.map(page => page.querySelector('h2').textContent.trim());
}
