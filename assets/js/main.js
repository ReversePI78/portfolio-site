/**
 * Template Name: iPortfolio
 * Template URL: https://bootstrapmade.com/iportfolio-bootstrap-portfolio-websites-template/
 * Author: BootstrapMade.com
 * License: https://bootstrapmade.com/license/
 */

const header = document.querySelector('#header');
const menuButton = document.querySelector('.header-toggle');
const menuIcon = menuButton.querySelector('i');
const sidebarLinks = header.querySelectorAll('a[href^="#"]');
const navItems = Array.from(document.querySelectorAll('#navmenu a'), link => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
const scrollTop = document.querySelector('#scroll-top');
const wideLayout = window.matchMedia('(min-width: 1200px)');

function setMenuOpen(open) {
  header.classList.toggle('header-show', open);
  header.inert = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '목차 닫기' : '목차 열기');
  menuIcon.classList.toggle('bi-list', !open);
  menuIcon.classList.toggle('bi-x', open);
  updateNavigation();
}

menuButton.addEventListener('click', () => {
  setMenuOpen(header.inert);
});

sidebarLinks.forEach(link => {
  link.addEventListener('click', () => {
    if (!wideLayout.matches) {
      setMenuOpen(false);
      document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
    }
  });
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !header.inert && !document.querySelector('dialog[open]')) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

function updateNavigation() {
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight - 1;
  const hashItem = navItems.find(({ link, section }) =>
    link.hash === window.location.hash && section.getBoundingClientRect().top >= -1
  );
  const active = atBottom
    ? hashItem ?? navItems.at(-1)
    : navItems.findLast(({ section }) => section.getBoundingClientRect().top <= 100) ?? navItems[0];

  for (const item of navItems) {
    item.link.classList.toggle('active', item === active);
    if (item === active) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }

  scrollTop.classList.toggle('active', window.scrollY > 100);
}

window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('hashchange', updateNavigation);
updateNavigation();

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const intro = document.querySelector('.steam-intro');
const libraryReveal = intro.closest('.library-panel').querySelector('.library-reveal');
const heroTyping = libraryReveal.querySelector('[data-hero-typing]');
const heroPhrases = [heroTyping.textContent, ...heroTyping.dataset.heroTyping.split('|')];
let heroTypingTimer;

function startHeroTyping() {
  window.clearTimeout(heroTypingTimer);
  heroTyping.classList.toggle('is-typing', !reducedMotion.matches);
  heroTyping.textContent = heroPhrases[0];
  if (reducedMotion.matches) return;

  let phraseIndex = 0;
  let length = 0;
  let deleting = false;
  heroTyping.textContent = '';

  function tick() {
    const phrase = heroPhrases[phraseIndex];
    length += deleting ? -1 : 1;
    heroTyping.textContent = phrase.slice(0, length);
    let delay = deleting ? 65 : 115;

    if (!deleting && length === phrase.length) {
      deleting = true;
      delay = 5250;
    } else if (deleting && length === 0) {
      deleting = false;
      phraseIndex = (phraseIndex + 1) % heroPhrases.length;
      delay = 340;
    }

    heroTypingTimer = window.setTimeout(tick, delay);
  }

  heroTypingTimer = window.setTimeout(tick, 320);
}

if (!reducedMotion.matches) {
  intro.hidden = false;
  libraryReveal.inert = true;
  window.setTimeout(() => {
    intro.classList.add('is-finished');
    libraryReveal.inert = false;
    startHeroTyping();
    reducedMotion.addEventListener('change', startHeroTyping);
  }, 2250);
} else {
  reducedMotion.addEventListener('change', startHeroTyping);
}

const revealObserver = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    if (!reducedMotion.matches) target.classList.add('motion-enter');
    revealObserver.unobserve(target);
  }
}, { rootMargin: '0px 0px -24px 0px' });
document.querySelectorAll('#main > section:not(#hero) [data-reveal]').forEach(element => revealObserver.observe(element));

document.querySelectorAll('.story-copy[data-tabs]').forEach(group => {
  const panels = [...group.querySelectorAll(':scope > .story-panel')];
  const tablist = document.createElement('div');
  tablist.className = 'story-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', group.dataset.tabs);
  tablist.setAttribute('aria-orientation', 'vertical');

  const tabs = panels.map(panel => {
    const heading = panel.querySelector(':scope > h3');
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = `${panel.id}-tab`;
    tab.className = 'story-tab';
    tab.textContent = panel.dataset.tabLabel ?? heading.textContent;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    if (heading && !panel.dataset.tabLabel) heading.hidden = true;
    tablist.append(tab);
    return tab;
  });

  function selectTab(index) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowDown': next = (index + 1) % tabs.length; break;
        case 'ArrowUp': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectTab(next);
      tabs[next].focus();
    });
  });
  group.prepend(tablist);
  selectTab(0);
});

const storyPopupLayout = window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
for (const link of document.querySelectorAll('#story a.story-reference[href^="https://"]')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || !storyPopupLayout.matches) return;

    const width = Math.min(960, screen.availWidth - 48);
    const height = Math.min(760, screen.availHeight - 48);
    const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
    const top = Math.round(window.screenY + (window.outerHeight - height) / 2);
    const popup = window.open('about:blank', '_blank', `popup,width=${width},height=${height},left=${left},top=${top}`);
    if (!popup || popup.closed) return;

    // 원본 사이트로 이동하기 전에 부모 창 접근을 끊습니다.
    popup.opener = null;
    popup.location.replace(link.href);
    event.preventDefault();
  });
}

const portfolioFilters = document.querySelector('.portfolio-filters');
const portfolioButtons = portfolioFilters.querySelectorAll('[data-portfolio-filter]');
const portfolioCards = [...document.querySelectorAll('#portfolio-grid > [data-portfolio-category]')];
let portfolioAnimations = [];
let portfolioTransition = 0;

async function selectPortfolioFilter(button) {
  if (button.getAttribute('aria-pressed') === 'true') return;
  const transition = ++portfolioTransition;
  portfolioAnimations.forEach(animation => animation.cancel());
  portfolioAnimations = [];
  portfolioCards.forEach(card => { card.inert = false; });

  const filter = button.dataset.portfolioFilter;
  const matches = card => filter === 'all' || card.dataset.portfolioCategory === filter;
  portfolioButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  if (reducedMotion.matches) {
    portfolioCards.forEach(card => { card.hidden = !matches(card); });
    return;
  }

  const exiting = portfolioCards.filter(card => !card.hidden && !matches(card));
  if (exiting.length) {
    portfolioAnimations = exiting.map(card => {
      card.inert = true;
      return card.animate([
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(-10px) scale(.96)' },
      ], { duration: 160, easing: 'ease-in', fill: 'forwards' });
    });
    await Promise.allSettled(portfolioAnimations.map(animation => animation.finished));
    if (transition !== portfolioTransition) return;
  }

  const visible = portfolioCards.filter(matches);
  const entering = visible.filter(card => card.hidden);
  const previous = new Map(visible.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()]));
  portfolioCards.forEach(card => {
    card.hidden = !matches(card);
    card.inert = false;
  });
  portfolioAnimations.forEach(animation => animation.cancel());

  portfolioAnimations = visible.map((card, index) => {
    const before = previous.get(card);
    const after = card.getBoundingClientRect();
    const x = before ? before.left - after.left : 0;
    const y = before ? before.top - after.top : 16;
    const changed = entering.length > 0 || exiting.length > 0;
    if (before && !x && !y && changed) return null;
    return card.animate([
      { opacity: before ? 1 : 0, transform: `translate(${x}px, ${changed ? y : 10}px)${before ? '' : ' scale(.97)'}` },
      { opacity: 1, transform: 'translate(0, 0) scale(1)' },
    ], { duration: 300, delay: before && changed ? 0 : Math.min(index * 48, 144), easing: 'cubic-bezier(.2, .75, .25, 1)', fill: 'backwards' });
  }).filter(Boolean);
}

portfolioButtons.forEach(button => button.addEventListener('click', () => selectPortfolioFilter(button)));
portfolioFilters.hidden = false;
