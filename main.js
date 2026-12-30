const root = document.documentElement;
const get = id => document.getElementById(id);
const nav = document.querySelector('nav');
const languages = document.querySelector('.languages');
const layout = document.querySelector('.layout');
const albums = Array.from(document.querySelectorAll('.album'));
const images = Array.from(document.querySelectorAll('.still'));
const viewer = get('viewer');
const label = (zh, en) => root.lang === 'en' ? en : zh;
const canView = typeof viewer.showModal === 'function';
const legacy = new Map([
  ['home', ''], ['about', 'dusk'], ['beside', 'bench'], ['cup', 'teacup'],
  ['tape', 'sky'], ['hand', 'embrace'], ['sign', 'sign'], ['evening', 'birds']
]);
let group;
let slides = [];
let current = 0;
let closeFocus;

if (document.fonts) {
  document.fonts.load('italic 1em Instrument').then(faces => {
    if (faces.length) root.classList.add('type-ready');
  }).catch(() => {});
}

function remember(key, value) {
  try { localStorage.setItem('marcille.' + key, value); } catch {}
}

function controls() {
  const dark = root.dataset.theme === 'dark';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#11231f' : '#faf9f5';
  nav.setAttribute('aria-label', label('作品','Series'));
  languages.setAttribute('aria-label', label('语言','Language'));
  layout.setAttribute('aria-label', label('图片大小','Thumbnail size'));
  viewer.setAttribute('aria-label', label('查看大图','Image viewer'));
  const labels = {
    theme: dark ? label('浅色模式','Light mode') : label('深色模式','Dark mode'),
    wide: label('大图排列','Large thumbnails'), compact: label('紧凑排列','Compact thumbnails'),
    close: label('关闭','Close'), prev: label('上一张','Previous image'), next: label('下一张','Next image')
  };
  for (const [id, text] of Object.entries(labels)) {
    get(id).title = text;
    get(id).setAttribute('aria-label', text);
  }
  for (const button of languages.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.lang === root.lang));
  }
  for (const button of layout.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.id === (root.dataset.layout || 'wide')));
  }
  for (const album of albums) {
    const text = nav.querySelector('[data-filter="' + album.id + '"]');
    album.setAttribute('aria-label', text.querySelector(label('.zh','.en')).textContent);
  }
  for (const link of images) {
    const image = link.querySelector('img');
    image.dataset.zh ??= image.alt;
    image.alt = label(image.dataset.zh, image.dataset.en);
  }
}

function filter(id) {
  group = albums.some(album => album.id === id) ? id : 'gallery';
  root.dataset.series = group;
  for (const album of albums) album.hidden = group !== 'gallery' && album.id !== group;
  slides = images.filter(link => !link.closest('.album').hidden);
  get('top').hash = group;
  for (const link of nav.querySelectorAll('a')) {
    if (link.dataset.filter === group) {
      link.setAttribute('aria-current','page');
      const name = group === 'gallery' ? label('动画截图','Anime stills') : link.querySelector(label('.zh','.en')).textContent;
      document.title = 'Marcille · ' + name;
    } else link.removeAttribute('aria-current');
  }
  get('count').textContent = slides.length + label(' 张', slides.length === 1 ? ' image' : ' images');
}

function showSlide(index) {
  current = (index + slides.length) % slides.length;
  const slide = slides[current];
  const album = slide.closest('.album');
  const ep = slide.dataset.episode;
  const stamp = slide.dataset.time;
  get('large').alt = slide.querySelector('img').alt;
  get('large').src = slide.href;
  get('original').href = slide.href;
  get('source').textContent = label(album.dataset.zh, album.dataset.en);
  get('source').href = ep ? album.dataset.source + 'story/0' + Math.ceil(Number(ep) / 5) + '.html' : album.dataset.source;
  get('stamp').textContent = [ep && label('第 ' + ep + ' 话', 'Ep. ' + ep), stamp].filter(Boolean).join(' · ');
  get('position').textContent = [current+1,slides.length].map(n => String(n).padStart(2,'0')).join(' / ');
  viewer.classList.toggle('solo', slides.length === 1);
  if (!viewer.open) viewer.showModal();
}

function move(offset) {
  if (slides.length < 2) return;
  showSlide(current + offset);
  history.replaceState(history.state, '', '#' + group + '/' + slides[current].dataset.key);
}

function dismiss() {
  if (history.state?.viewing) history.back();
  else {
    history.replaceState(null, '', '#' + group);
    route();
  }
}

function route() {
  let [id, key] = location.hash.slice(1).split('/');
  if (legacy.has(id)) {
    key = legacy.get(id);
    id = 'gallery';
  }
  const previous = group;
  filter(id);
  const index = slides.findIndex(link => link.dataset.key === key);
  if (canView && index !== -1) {
    closeFocus = slides[index];
    showSlide(index);
  } else {
    if (viewer.open) viewer.close();
    if (previous !== group) window.scrollTo(0,0);
    if (closeFocus && slides.includes(closeFocus)) {
      closeFocus.focus({ preventScroll: true });
      const photo = closeFocus.getBoundingClientRect();
      const top = Math.max(0, document.querySelector('.toolbar').getBoundingClientRect().bottom);
      if (photo.top >= innerHeight || photo.bottom <= top) {
        closeFocus.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    closeFocus = null;
  }
}

// Keep the selected series addressable without scrolling its first row behind the toolbar.
for (const link of document.querySelectorAll('header h1 a, nav a, #top')) {
  link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    route();
    window.scrollTo(0, 0);
    if (link.id === 'top') nav.querySelector('[aria-current]').focus({ preventScroll: true });
  });
}

languages.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || root.lang === button.lang) return;
  root.lang = button.lang;
  remember('lang', root.lang);
  controls();
  filter(group);
});
get('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  remember('theme', root.dataset.theme);
  controls();
});
layout.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  root.dataset.layout = button.id;
  controls();
  window.scrollTo(0,0);
});

if (canView) {
  root.classList.add('has-viewer');
  document.querySelector('main').addEventListener('click', event => {
    const link = event.target.closest('.still');
    if (!link || event.button || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    history.pushState({ viewing: true }, '', '#' + group + '/' + link.dataset.key);
    route();
  });
  get('prev').addEventListener('click', () => move(-1));
  get('next').addEventListener('click', () => move(1));
  get('close').addEventListener('click', dismiss);
  viewer.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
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
      move(dx < 0 ? 1 : -1);
    }
  }, { passive: false });
}

window.addEventListener('hashchange', route);
controls();
route();
document.querySelector('.settings').hidden = false;
layout.hidden = false;
