const root = document.documentElement;
const get = id => document.getElementById(id);
const nav = document.querySelector('nav');
const languages = document.querySelector('.languages');
const theme = get('theme');
const color = document.querySelector('meta[name="theme-color"]');
const filters = document.querySelector('.filters');
const figures = Array.from(document.querySelectorAll('#home figure'));
const viewer = get('viewer');
const enlarged = get('large');
const label = (zh, en) => root.lang === 'en' ? en : zh;
let filter = 'all';
let slides = [];
let current = 0;

if (document.fonts) {
  document.fonts.load('italic 1em Instrument').then(faces => {
    if (faces.length) root.classList.add('type-ready');
  }).catch(() => {});
}

function remember(key, value) {
  try { localStorage.setItem('marcille.' + key, value); } catch {}
}

function applyFilter() {
  let visible = 0;
  for (const figure of figures) {
    figure.hidden = location.hash === '#gallery' && filter !== 'all' && figure.dataset.film !== filter;
    if (!figure.hidden) visible++;
  }
  get('total').textContent = visible;
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
}

function render() {
  const dark = root.dataset.theme === 'dark';
  const hash = location.hash;
  const section = ['#about','#gallery'].includes(hash) ? hash : '#home';
  const heading = get(hash.slice(1))?.closest('article')?.querySelector('h2');
  const link = nav.querySelector('[href="' + section + '"]');
  const title = heading || link;
  const name = !heading && section === '#home' ? label('个人主页','Home') : title.querySelector(label('.zh','.en')).textContent;
  document.title = 'Marcille · ' + name;
  color.content = dark ? '#11231f' : '#faf9f5';
  nav.setAttribute('aria-label', label('主导航','Main navigation'));
  for (const element of nav.querySelectorAll('a')) {
    if (link === element) element.setAttribute('aria-current','page');
    else element.removeAttribute('aria-current');
  }
  get('return').hash = section;
  languages.setAttribute('aria-label', label('语言','Language'));
  for (const button of languages.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.lang === root.lang));
  }
  theme.title = dark ? label('切换到浅色模式','Switch to light mode') : label('切换到深色模式','Switch to dark mode');
  theme.setAttribute('aria-label', theme.title);
  filters.setAttribute('aria-label', label('按作品筛选','Filter by title'));
  viewer.setAttribute('aria-label', label('查看大图','Image viewer'));
  get('close').setAttribute('aria-label', label('关闭','Close'));
  get('prev').setAttribute('aria-label', label('上一张','Previous image'));
  get('next').setAttribute('aria-label', label('下一张','Next image'));
  for (const image of document.querySelectorAll('img[data-en]')) {
    image.dataset.zh ??= image.alt;
    image.alt = label(image.dataset.zh, image.dataset.en);
  }
  applyFilter();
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
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  filter = button.dataset.filter;
  applyFilter();
});

// Reuse the original figure, caption and note link regardless of entry point.
function showSlide(index) {
  current = (index + slides.length) % slides.length;
  const figure = slides[current];
  enlarged.alt = figure.querySelector('img').alt;
  enlarged.src = figure.querySelector('.still').href;
  get('position').textContent = String(current + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
  const caption = figure.querySelector('figcaption').cloneNode(true);
  get('credit').replaceChildren(...caption.children);
  get('read').hash = figure.closest('article').id;
}

if (typeof viewer.showModal === 'function') {
  root.classList.add('has-viewer');
  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('.still');
    if (!link || event.button !== 0 || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    slides = figures.filter(figure => !figure.hidden);
    viewer.classList.toggle('solo', slides.length === 1);
    const index = slides.findIndex(figure => figure.querySelector('.still').href === link.href);
    showSlide(index);
    viewer.showModal();
  });
  get('prev').addEventListener('click', () => showSlide(current - 1));
  get('next').addEventListener('click', () => showSlide(current + 1));
  get('close').addEventListener('click', () => viewer.close());
  get('read').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showSlide(current - 1);
    if (event.key === 'ArrowRight') showSlide(current + 1);
  });

  let start;
  const stage = document.querySelector('.stage');
  stage.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { start = null; });
  stage.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    const button = start.target.closest('button');
    start = null;
    if (button && Math.hypot(dx, dy) < 12 && event.cancelable) {
      // A swipe can suppress the following synthetic click on touch screens.
      event.preventDefault();
      button.click();
    } else if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
      if (event.cancelable) event.preventDefault();
      showSlide(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: false });
}

window.addEventListener('hashchange', () => {
  if (viewer.open) viewer.close();
  render();
  const target = get(location.hash.slice(1)) || get('home');
  target.focus({ preventScroll: true });
  if (target.matches('article')) target.scrollIntoView({block:'start'});
  else window.scrollTo(0, 0);
});

render();
document.querySelector('.settings').hidden = false;
filters.hidden = false;
