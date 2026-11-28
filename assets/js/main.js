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
