const root = document.documentElement;
const buttons = document.querySelectorAll('.theme-switch button[data-theme-choice]');
const storageKey = 'portfolio-theme';

function applyTheme(choice) {
  const theme = choice === 'light' ? 'light' : 'dark';
  root.dataset.theme = theme;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  }
}

applyTheme(root.dataset.theme);

for (const button of buttons) {
  button.addEventListener('click', () => {
    const theme = button.dataset.themeChoice;
    applyTheme(theme);
    try {
      localStorage.setItem(storageKey, theme);
    } catch {
      // 저장이 차단된 브라우저에서도 현재 페이지의 전환은 유지합니다.
    }
  });
}

window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    applyTheme(localStorage.getItem(storageKey));
  } catch {
    // 브라우저가 돌려준 현재 페이지 상태를 그대로 유지합니다.
  }
});
