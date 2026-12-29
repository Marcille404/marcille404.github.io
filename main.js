const root = document.documentElement;
const languages = document.querySelector('.languages');
const theme = document.getElementById('theme');
const nav = document.querySelector('nav');
const photo = document.getElementById('coast');
const color = document.querySelector('meta[name="theme-color"]');

// Keep a conservative title size on narrow screens if the web font fails.
if (document.fonts) {
  document.fonts.load('italic 1em Instrument').then(faces => {
    if (faces.length) root.classList.add('type-ready');
  }).catch(() => {});
}

function remember(key, value) {
  try {
    localStorage.setItem('marcille.' + key, value);
  } catch {
    // These two display preferences are optional.
  }
}

function render() {
  const english = root.lang === 'en';
  const dark = root.dataset.theme === 'dark';
  const about = location.hash === '#about';
  const label = (zh, en) => english ? en : zh;
  document.title = 'Marcille · ' + (about ? label('关于我', 'About') : label('个人主页', 'Home'));
  color.content = dark ? '#11231f' : '#faf9f5';
  nav.setAttribute('aria-label', label('主导航', 'Main navigation'));
  const current = about ? '#about' : '#home';
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  languages.setAttribute('aria-label', label('语言', 'Language'));
  for (const button of languages.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.lang === root.lang));
  }
  theme.title = dark ? label('切换到浅色模式', 'Switch to light mode')
                     : label('切换到深色模式', 'Switch to dark mode');
  theme.setAttribute('aria-label', theme.title);
  photo.alt = label('一列绿白相间的江之电列车经过七里滨的道口，远处是海。',
                    'A green and cream Enoden train passes the crossing at Shichirigahama, with the sea behind it.');
}

languages.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || root.lang === button.lang) return;
  root.lang = button.lang;
  remember('lang', root.lang);
  render();
});
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  remember('theme', root.dataset.theme);
  render();
});
window.addEventListener('hashchange', () => {
  render();
  const page = document.getElementById(location.hash === '#about' ? 'about' : 'home');
  page.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

render();
document.querySelector('.settings').hidden = false;
