const pageBar = document.querySelector('.portfolio-page-bar');
const pageTitle = pageBar.querySelector('.portfolio-page-title');
const entries = [...document.querySelectorAll('.portfolio-page-options button, .portfolio-directory button')].map(button => ({
  button,
  panel: document.getElementById(button.getAttribute('aria-controls')),
}));
const tocEntries = [...document.querySelectorAll('.portfolio-case-toc button')].map(button => ({
  button,
  heading: document.getElementById(button.getAttribute('aria-controls')),
}));

let activeCategory;
let categoryOpenedByHover = false;

function setOpenCategory(category, byHover = false) {
  if (activeCategory) {
    activeCategory.toggle.setAttribute('aria-expanded', 'false');
    activeCategory.dropdown.inert = true;
  }
  activeCategory = category;
  categoryOpenedByHover = byHover;
  if (category) {
    category.toggle.setAttribute('aria-expanded', 'true');
    category.dropdown.inert = false;
  }
}

for (const group of document.querySelectorAll('.portfolio-page-category')) {
  const toggle = group.querySelector('.portfolio-page-category-toggle');
  const dropdown = document.getElementById(toggle.getAttribute('aria-controls'));
  const category = { group, toggle, dropdown };

  group.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && activeCategory !== category &&
      !activeCategory?.dropdown.contains(document.activeElement)) {
      setOpenCategory(category, true);
    }
  });
  group.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && activeCategory === category && categoryOpenedByHover &&
      !dropdown.contains(document.activeElement)) {
      setOpenCategory(null);
    }
  });
  group.addEventListener('focusout', event => {
    if (activeCategory === category && !group.contains(event.relatedTarget)) {
      setOpenCategory(null);
    }
  });
  toggle.addEventListener('click', () => {
    if (activeCategory === category && categoryOpenedByHover) {
      categoryOpenedByHover = false;
    } else {
      setOpenCategory(activeCategory === category ? null : category);
    }
  });
}

document.addEventListener('pointerdown', event => {
  if (activeCategory && !activeCategory.group.contains(event.target)) setOpenCategory(null);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !activeCategory) return;
  const { group, toggle } = activeCategory;
  if (group.contains(document.activeElement)) {
    event.preventDefault();
    toggle.focus({ preventScroll: true });
  }
  setOpenCategory(null);
});

function selectEntry(selected) {
  for (const entry of entries) {
    const active = entry.panel === selected.panel;
    entry.button.setAttribute('aria-pressed', String(active));
    entry.panel.hidden = !active;
  }
}

const defaultEntry = entries.find(entry => entry.button.getAttribute('aria-pressed') === 'true');
let activeTocEntry;
let tocScrollTimer;

function setActiveTocEntry(entry) {
  if (activeTocEntry === entry) return;
  activeTocEntry?.button.removeAttribute('aria-current');
  entry?.button.setAttribute('aria-current', 'location');
  activeTocEntry = entry;
}

function finishTocScroll() {
  clearTimeout(tocScrollTimer);
  tocScrollTimer = undefined;
}

function updateTocLocation() {
  if (tocScrollTimer !== undefined) return;
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  const activeLine = pageBar.offsetHeight + 44;
  const visibleEntry = tocEntries.findLast(({ heading }) => {
    const { top, height } = heading.getBoundingClientRect();
    return height > 0 && (top <= activeLine || (atBottom && top < window.innerHeight));
  });

  setActiveTocEntry(visibleEntry);
}

function selectEntryFromLocation() {
  finishTocScroll();
  const url = new URL(location.href);
  const selected = entries.find(entry => entry.panel.id === url.searchParams.get('item')) ?? defaultEntry;
  const anchor = url.hash ? document.getElementById(url.hash.slice(1)) : null;
  const shouldScroll = selected.panel.hidden && anchor && selected.panel.contains(anchor);
  selectEntry(selected);
  if (shouldScroll) anchor.scrollIntoView({ behavior: 'instant' });
  updateTocLocation();
}

selectEntryFromLocation();
window.addEventListener('popstate', selectEntryFromLocation);
window.addEventListener('scroll', () => {
  if (tocScrollTimer === undefined) {
    updateTocLocation();
    return;
  }
  clearTimeout(tocScrollTimer);
  tocScrollTimer = setTimeout(finishTocScroll, 150);
}, { passive: true });
document.addEventListener('scrollend', finishTocScroll);
window.addEventListener('resize', updateTocLocation);

for (const entry of entries) {
  entry.button.addEventListener('click', () => {
    selectEntry(entry);
    const url = new URL(location.href);
    url.searchParams.set('item', entry.panel.id);
    url.hash = '';
    history.replaceState(history.state, '', url);
    pageTitle.focus({ preventScroll: true });
    setOpenCategory(null);
    finishTocScroll();
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateTocLocation();
  });
}

for (const entry of tocEntries) {
  const { button, heading } = entry;
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    if (url.hash !== `#${heading.id}`) {
      url.hash = heading.id;
      history.pushState(history.state, '', url);
    }
    clearTimeout(tocScrollTimer);
    tocScrollTimer = setTimeout(finishTocScroll, 150);
    setActiveTocEntry(entry);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView();
  });
}
