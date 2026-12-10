const entries = [...document.querySelectorAll('.portfolio-page-options button')].map(button => ({
  button,
  panel: document.getElementById(button.getAttribute('aria-controls')),
}));
const tocEntries = [...document.querySelectorAll('.portfolio-case-toc button')].map(button => ({
  button,
  heading: document.getElementById(button.getAttribute('aria-controls')),
}));

function selectEntry(selected) {
  for (const entry of entries) {
    const active = entry === selected;
    entry.button.setAttribute('aria-pressed', String(active));
    entry.panel.hidden = !active;
  }
}

const defaultEntry = entries.find(entry => entry.button.getAttribute('aria-pressed') === 'true');
let activeTocEntry;

function updateTocLocation() {
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  const visibleEntry = tocEntries.findLast(({ heading }) => {
    const { top, height } = heading.getBoundingClientRect();
    return height > 0 && (top <= 100 || (atBottom && top < window.innerHeight));
  });

  if (activeTocEntry === visibleEntry) return;
  activeTocEntry?.button.removeAttribute('aria-current');
  visibleEntry?.button.setAttribute('aria-current', 'location');
  activeTocEntry = visibleEntry;
}

function selectEntryFromLocation() {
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
window.addEventListener('scroll', updateTocLocation, { passive: true });
window.addEventListener('resize', updateTocLocation);

for (const entry of entries) {
  entry.button.addEventListener('click', () => {
    if (entry.button.getAttribute('aria-pressed') === 'true') return;
    selectEntry(entry);
    const url = new URL(location.href);
    url.searchParams.set('item', entry.panel.id);
    url.hash = '';
    history.replaceState(history.state, '', url);
    updateTocLocation();
  });
}

for (const { button, heading } of tocEntries) {
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    if (url.hash !== `#${heading.id}`) {
      url.hash = heading.id;
      history.pushState(history.state, '', url);
    }
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: 'instant' });
    updateTocLocation();
  });
}
