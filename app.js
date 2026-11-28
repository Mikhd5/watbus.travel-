const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Sticky header, mobile navigation and page progress.
const header = $('.site-header');
const menuToggle = $('#menuToggle');
const mainNav = $('#mainNav');
const navBackdrop = $('#navBackdrop');
function closeMenu({restoreFocus = false} = {}){
  const wasOpen = mainNav.classList.contains('open');
  menuToggle.classList.remove('open');
  menuToggle.setAttribute('aria-expanded','false');
  mainNav.classList.remove('open');
  navBackdrop.classList.remove('show');
  document.body.classList.remove('menu-open');
  if (restoreFocus && wasOpen) menuToggle.focus();
}
menuToggle.addEventListener('click', () => {
  const open = !mainNav.classList.contains('open');
  menuToggle.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  mainNav.classList.toggle('open', open);
  navBackdrop.classList.toggle('show', open);
  document.body.classList.toggle('menu-open', open);
});
navBackdrop.addEventListener('click', () => closeMenu());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mainNav.classList.contains('open')) {
    closeMenu({restoreFocus:true});
  }
});
$('#mainNav a').forEach(link => link.addEventListener('click', () => closeMenu()));
let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    header.classList.toggle('scrolled', window.scrollY > 28);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    $('#pageProgress').style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  });
}, {passive:true});
$('#year').textContent = new Date().getFullYear();

// Scroll reveals: avoid hidden content when motion is reduced or observers are unavailable.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion || !('IntersectionObserver' in window)) {
  $$('.reveal').forEach(el => el.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){ entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    });
  }, {threshold:.1, rootMargin:'0px 0px -48px 0px'});
  $$('.reveal').forEach(el => revealObserver.observe(el));
}

// Responsive hero footage: load exactly one encode for the current screen.
const hero = $('.hero');
const heroVideo = $('.hero-video');
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
const isSmallScreen = window.matchMedia('(max-width: 760px)');
const configureVideoSource = video => {
  if (!video) return false;
  const source = isSmallScreen.matches ? video.dataset.mobileSrc : video.dataset.desktopSrc;
  if (!source) return false;
  if (video.dataset.activeSource !== source) {
    video.dataset.activeSource = source;
    video.src = source;
    video.load();
  }
  return true;
};

// Start the cinematic hero only while visible, and always retain the static poster as a fallback.
let heroInView = true;
if (hero && heroVideo) {
  const useStaticHero = () => {
    hero.classList.add('video-static');
    heroVideo.pause();
    heroVideo.classList.remove('is-playing');
  };
  const startHeroVideo = () => {
    if (reduceMotion || saveData || document.hidden || !heroInView) return;
    try {
      configureVideoSource(heroVideo);
      const playback = heroVideo.play();
      if (playback && typeof playback.then === 'function') {
        playback.then(() => {
          hero.classList.remove('video-static');
          heroVideo.classList.add('is-playing');
        }).catch(useStaticHero);
      }
    } catch (_) {
      useStaticHero();
    }
  };
  if (reduceMotion || saveData) {
    useStaticHero();
  } else if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(entries => {
      heroInView = entries.some(entry => entry.isIntersecting);
      if (heroInView) startHeroVideo();
      else heroVideo.pause();
    }, {threshold:.12});
    heroObserver.observe(hero);
  } else {
    startHeroVideo();
  }
  if (typeof isSmallScreen.addEventListener === 'function') {
    isSmallScreen.addEventListener('change', () => {
      heroVideo.pause();
      heroVideo.dataset.activeSource = '';
      if (heroInView) startHeroVideo();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) heroVideo.pause();
    else if (heroInView) startHeroVideo();
  });
}


// Route detail tabs — text is grounded in the supplied Wat.Bus materials.
const routeData = {
  'ua-pl': {
    kicker:'НАПРЯМОК З УКРАЇНИ', title:'Україна → Польща', tag:'Регулярні рейси', schedule:'Понеділок та четвер', region:'Волинь та Рівненщина',
    cities:['Варшава','Лодзь','Познань','Бидгощ','Гожув-Велькопольський','Каліш','Конін','Слубіце','Щецин']
  },
  'pl-ua': {
    kicker:'ЗВОРОТНИЙ НАПРЯМОК', title:'Польща → Україна', tag:'Дату уточнюйте', schedule:'Графік уточнюється', region:'Україна — пункт прибуття уточнюється',
    cities:['Бидгощ','Тухоля','Сохачев','Варшава','Люблін']
  },
  'ua-de': {
    kicker:'НАПРЯМОК ДО НІМЕЧЧИНИ', title:'Україна ↔ Німеччина', tag:'За погодженням', schedule:'Дати та графік уточнюються', region:'Пункти посадки та прибуття уточнюються',
    cities:['Німеччина — міста уточнюються']
  }
};
function setRoute(key){
  const data = routeData[key];
  $$('.route-tab').forEach(btn => {
    const active = btn.dataset.route === key;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  $('#routeKicker').textContent = data.kicker;
  $('#routeTitle').textContent = data.title;
  $('#routeTag').textContent = data.tag;
  $('#routeSchedule').textContent = data.schedule;
  $('#routeRegion').textContent = data.region;
  $('#cityChips').innerHTML = data.cities.map(city => `<span>${city}</span>`).join('');
}
$$('.route-tab').forEach(btn => btn.addEventListener('click', () => setRoute(btn.dataset.route)));

// Booking direction controls also update city options.
const bookingRoutes = {
  'ua-pl': {label:'Україна → Польща', origin:['Луцьк','Рівне','Інше місто Волині / Рівненщини'], destination:['Варшава','Лодзь','Познань','Бидгощ','Гожув-Велькопольський','Каліш','Конін','Слубіце','Щецин']},
  'pl-ua': {label:'Польща → Україна', origin:['Бидгощ','Тухоля','Сохачев','Варшава','Люблін'], destination:['Волинська область','Рівненська область','Інше — уточнити']},
  'ua-de': {label:'Україна ↔ Німеччина', origin:['Україна — уточніть місто'], destination:['Німеччина — місто уточнюється']}
};
function populateSelect(select, values, placeholder){
  select.innerHTML = `<option value="">${placeholder}</option>` + values.map(v => `<option>${v}</option>`).join('');
}
function setBookingRoute(key){
  const data = bookingRoutes[key];
  $$('.form-route').forEach(btn => btn.classList.toggle('active', btn.dataset.bookRoute === key));
  $('#bookingDirection').value = data.label;
  populateSelect($('#originSelect'), data.origin, 'Оберіть місто');
  populateSelect($('#destinationSelect'), data.destination, 'Оберіть місто');
}
$$('.form-route').forEach(btn => btn.addEventListener('click', () => setBookingRoute(btn.dataset.bookRoute)));
const dateInput = $('#travelDate');
if (dateInput) {
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  dateInput.min = localToday;
}

// Form submission: open WhatsApp with the completed request addressed to Wat.Bus.
const WHATSAPP_NUMBER = '380661176362';
const toast = $('#toast');
let toastTimer;
function showToast(message){
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 5200);
}
function formSummary(form, type){
  const data = Object.fromEntries(new FormData(form).entries());
  const headings = {
    booking:'ЗАЯВКА НА ПОЇЗДКУ',
    parcel:'ЗАЯВКА НА ДОСТАВКУ ПОСИЛКИ',
    job:'АНКЕТА ДЛЯ ПРАЦЕВЛАШТУВАННЯ'
  };
  const fieldLabels = {
    direction:'Напрямок', origin:'Місто відправлення', destination:'Місто прибуття',
    date:'Дата поїздки', passengers:'Кількість пасажирів', name:"Ім’я",
    phone:'Телефон', comment:'Коментар', from:'Звідки', to:'Куди',
    parcel:'Що передають', role:'Бажана вакансія', details:'Додаткова інформація'
  };
  const details = Object.entries(data)
    .filter(([key, value]) => value && fieldLabels[key])
    .map(([key, value]) => {
      if (key === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        const [year, month, day] = value.split('-');
        value = `${day}.${month}.${year}`;
      }
      return `${fieldLabels[key]}: ${String(value).trim()}`;
    })
    .join('\n');
  return `${headings[type]}\n\n${details}\n\nЗаявка з сайту Wat.Bus`;
}
function wireForm(id, type){
  const form = document.getElementById(id);
  if(!form) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    if(!form.reportValidity()) return;
    const message = formSummary(form, type);
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    showToast('Відкриваємо WhatsApp із заповненою заявкою. Перевірте її та натисніть «Надіслати».');
    const whatsappWindow = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if(!whatsappWindow) window.location.href = whatsappUrl;
  });
}
wireForm('bookingForm','booking');
wireForm('parcelForm','parcel');
wireForm('jobForm','job');



// Give nav the active section as the user scrolls.
const sections = $$('main section[id], main section[aria-labelledby]');
const navLinks = $$('#mainNav a');
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        const id = entry.target.id;
        navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
      }
    });
  }, {rootMargin:'-35% 0px -55% 0px'});
  sections.forEach(section => { if(section.id) sectionObserver.observe(section); });
}





 
// WAT.BUS preloader: short presentation only; page access never depends on video playback.
(() => {
  const screen = document.getElementById('sitePreloader');
  if (!screen) return;
  const video = document.getElementById('preloaderVideo');
  const message = document.getElementById('preloaderMessage');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const started = performance.now();
  let videoReady = false;
  let finished = false;

  const finish = (usePoster = false) => {
    if (finished) return;
    finished = true;
    if (usePoster) screen.classList.add('poster-only');
    const minimum = reduced ? 240 : 1550;
    const delay = Math.max(0, minimum - (performance.now() - started));
    window.setTimeout(() => {
      screen.classList.add('is-leaving');
      screen.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => {
        try { if (video) video.pause(); } catch (_) {}
        screen.remove();
        document.documentElement.classList.remove('js');
      }, reduced ? 230 : 780);
    }, delay);
  };

  if (message) {
    const phases = [
      {at:0,text:'ВАША ДОРОГА — НАША ТУРБОТА'},
      {at:520,text:'УКРАЇНА  /  ПОЛЬЩА  /  НІМЕЧЧИНА'},
      {at:1080,text:'WAT.BUS — ПОДОРОЖ ПОЧИНАЄТЬСЯ'}
    ];
    let phase = 0;
    const phaseTimer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      while (phase + 1 < phases.length && elapsed >= phases[phase + 1].at) phase++;
      message.textContent = phases[phase].text;
      if (phase === phases.length - 1) window.clearInterval(phaseTimer);
    }, 100);
  }

  // Hard deadline: by 2.25 s we move on, even on a failed or very slow video request.
  const hardDeadline = window.setTimeout(() => finish(!videoReady), reduced ? 420 : 2250);

  if (reduced || saveData || !video) {
    screen.classList.add('poster-only');
    window.clearTimeout(hardDeadline);
    finish(true);
    return;
  }

  try {
    const source = isSmallScreen.matches ? video.dataset.mobileSrc : video.dataset.desktopSrc;
    if (!source) throw new Error('No responsive preloader video source');
    video.src = source;
    video.load();

    video.addEventListener('loadeddata', () => {
      videoReady = true;
      video.classList.add('is-ready');
    }, {once:true});
    video.addEventListener('error', () => {
      screen.classList.add('poster-only');
      window.clearTimeout(hardDeadline);
      finish(true);
    }, {once:true});

    const playback = video.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => {
        screen.classList.add('poster-only');
        window.clearTimeout(hardDeadline);
        finish(true);
      });
    }
  } catch (_) {
    screen.classList.add('poster-only');
    window.clearTimeout(hardDeadline);
    finish(true);
  }
})();
