const entries = [...document.querySelectorAll('.portfolio-page-options button')].map(button => ({
  button,
  panel: document.getElementById(button.getAttribute('aria-controls')),
}));

function selectEntry(selected) {
  for (const entry of entries) {
    const active = entry === selected;
    entry.button.setAttribute('aria-pressed', String(active));
    entry.panel.hidden = !active;
  }
}

const url = new URL(location.href);
const initial = entries.find(entry => entry.panel.id === url.searchParams.get('item'))
  ?? entries.find(entry => entry.button.getAttribute('aria-pressed') === 'true');
selectEntry(initial);

for (const entry of entries) {
  entry.button.addEventListener('click', () => {
    if (entry.button.getAttribute('aria-pressed') === 'true') return;
    selectEntry(entry);
    url.searchParams.set('item', entry.panel.id);
    history.replaceState(history.state, '', url);
  });
}
