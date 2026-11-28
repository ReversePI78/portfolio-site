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

function setMenuOpen(open) {
  header.classList.toggle('header-show', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? '목차 닫기' : '목차 열기');
  menuIcon.classList.toggle('bi-list', !open);
  menuIcon.classList.toggle('bi-x', open);
}

menuButton.addEventListener('click', () => {
  setMenuOpen(!header.classList.contains('header-show'));
});

sidebarLinks.forEach(link => {
  link.addEventListener('click', () => {
    if (header.classList.contains('header-show')) {
      setMenuOpen(false);
      document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
    }
  });
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('header-show')) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

window.matchMedia('(min-width: 1200px)').addEventListener('change', () => setMenuOpen(false));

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
if (!reducedMotion.matches) document.querySelector('.hero-container').classList.add('motion-enter');
const revealObserver = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    if (!reducedMotion.matches) target.classList.add('motion-enter');
    revealObserver.unobserve(target);
  }
}, { rootMargin: '0px 0px -24px 0px' });
document.querySelectorAll('#main > section:not(#hero) [data-reveal]').forEach(element => revealObserver.observe(element));

const typingLine = document.querySelector('#hero-typing');
const typingToggle = document.querySelector('.typing-toggle');
const typingIcon = typingToggle.querySelector('i');
const initialLine = typingLine.textContent.trim().replace(/^"|"$/g, '');
const phrases = [initialLine, ...typingLine.dataset.rotate.split('|')]
  .map(phrase => Array.from(`"${phrase.trim()}"`));
document.querySelector('.typing-description').textContent = initialLine;
let phraseIndex = 0;
let length = 0;
let deleting = false;
let paused = false;
let typingTimer;

function typeNext() {
  const letters = phrases[phraseIndex];
  length += deleting ? -1 : 1;
  typingLine.textContent = letters.slice(0, length).join('');
  let delay = deleting ? 50 : 100;
  if (length === letters.length) {
    deleting = true;
    delay = 2000;
  } else if (length === 0) {
    deleting = false;
    phraseIndex = (phraseIndex + 1) % phrases.length;
    delay = 100;
  }
  typingTimer = window.setTimeout(typeNext, delay);
}

function syncTyping() {
  window.clearTimeout(typingTimer);
  const active = !reducedMotion.matches && !paused;
  typingToggle.hidden = reducedMotion.matches;
  typingToggle.setAttribute('aria-label', paused ? '타이핑 재생' : '타이핑 일시 정지');
  typingIcon.className = paused ? 'bi bi-play-fill' : 'bi bi-pause-fill';
  typingLine.classList.toggle('is-typing', active);
  if (!active) {
    typingLine.textContent = reducedMotion.matches ? `"${initialLine}"` : phrases[phraseIndex].join('');
    return;
  }
  length = 0;
  deleting = false;
  typeNext();
}

typingToggle.addEventListener('click', () => {
  paused = !paused;
  syncTyping();
});
reducedMotion.addEventListener('change', syncTyping);
syncTyping();
