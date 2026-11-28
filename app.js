const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Sticky header, mobile navigation and page progress.
const header = $('.site-header');
const menuToggle = $('#menuToggle');
const mainNav = $('#mainNav');
const navBackdrop = $('#navBackdrop');
function closeMenu(){
  menuToggle.classList.remove('open');
  menuToggle.setAttribute('aria-expanded','false');
  mainNav.classList.remove('open');
  navBackdrop.classList.remove('show');
  document.body.classList.remove('menu-open');
}
menuToggle.addEventListener('click', () => {
  const open = !mainNav.classList.contains('open');
  menuToggle.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  mainNav.classList.toggle('open', open);
  navBackdrop.classList.toggle('show', open);
  document.body.classList.toggle('menu-open', open);
});
navBackdrop.addEventListener('click', closeMenu);
$$('#mainNav a').forEach(link => link.addEventListener('click', closeMenu));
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

// Start the cinematic hero only when it is visible and the device allows motion/data use.
const hero = $('.hero');
const heroVideo = $('.hero-video');
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
let heroInView = true;
if (hero && heroVideo) {
  const useStaticHero = () => {
    hero.classList.add('video-static');
    heroVideo.pause();
    heroVideo.classList.remove('is-playing');
  };
  const startHeroVideo = () => {
    if (reduceMotion || saveData || document.hidden || !heroInView) return;
    heroVideo.play().then(() => {
      hero.classList.remove('video-static');
      heroVideo.classList.add('is-playing');
    }).catch(useStaticHero);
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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) heroVideo.pause();
    else if (heroInView) startHeroVideo();
  });
}



// Cinematic pointer lighting and subtle 3D cards (desktop only; no work on touch devices).
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion;
if (canHover && hero) {
  let heroPointerFrame = 0;
  let heroPointerX = 68;
  let heroPointerY = 42;
  hero.addEventListener('pointermove', event => {
    const rect = hero.getBoundingClientRect();
    heroPointerX = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
    heroPointerY = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
    if (heroPointerFrame) return;
    heroPointerFrame = requestAnimationFrame(() => {
      hero.style.setProperty('--spot-x', `${heroPointerX}%`);
      hero.style.setProperty('--spot-y', `${heroPointerY}%`);
      heroPointerFrame = 0;
    });
  }, {passive:true});
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--spot-x', '68%');
    hero.style.setProperty('--spot-y', '42%');
  }, {passive:true});

  $('.service-card').forEach(card => {
    let cardFrame = 0;
    let nextX = 50;
    let nextY = 50;
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      nextX = Math.max(0, Math.min(100, ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100));
      nextY = Math.max(0, Math.min(100, ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100));
      if (cardFrame) return;
      cardFrame = requestAnimationFrame(() => {
        const tiltX = (nextX - 50) / 50 * 3.2;
        const tiltY = (50 - nextY) / 50 * 3.2;
        card.style.setProperty('--shine-x', `${nextX}%`);
        card.style.setProperty('--shine-y', `${nextY}%`);
        card.style.setProperty('--tilt-x', `${tiltX}deg`);
        card.style.setProperty('--tilt-y', `${tiltY}deg`);
        card.classList.add('is-tilting');
        cardFrame = 0;
      });
    }, {passive:true});
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
      card.style.setProperty('--shine-x', '50%');
      card.style.setProperty('--shine-y', '50%');
    }, {passive:true});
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
const today = new Date();
const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
dateInput.min = localToday;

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
    const whatsappWindow = window.open(whatsappUrl, '_blank');
    if(!whatsappWindow) window.location.assign(whatsappUrl);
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





 
// WAT.BUS cinematic video intro: reuse responsive hero footage and skip repeat intros per tab.
(() => {
  const screen = document.getElementById('sitePreloader');
  if (!screen) return;
  let forceIntro = false;
  try {
    forceIntro = new URLSearchParams(window.location.search).has('intro');
    if (sessionStorage.getItem('watbus-intro-seen') === '1' && !forceIntro) {
      screen.remove();
      document.documentElement.classList.remove('js');
      return;
    }
    sessionStorage.setItem('watbus-intro-seen', '1');
  } catch (_) {}
  const video = document.getElementById('preloaderVideo');
  const message = document.getElementById('preloaderMessage');
  const started = performance.now();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minimum = reduced ? 320 : 1750;
  const maximumWait = reduced ? 350 : 2600;
  let mediaReady = !video;
  let maxWaitReached = false;
  let exitStarted = false;
  const finish = () => {
    if (exitStarted || (!mediaReady && !maxWaitReached)) return;
    const remaining = Math.max(0, minimum - (performance.now() - started));
    exitStarted = true;
    window.setTimeout(() => {
      screen.classList.add('is-leaving');
      screen.setAttribute('aria-hidden','true');
      window.setTimeout(() => {
        if (video) video.pause();
        screen.remove();
        document.documentElement.classList.remove('js');
      }, reduced ? 240 : 900);
    }, remaining);
  };
  const setReady = () => {
    mediaReady = true;
    if (video && !reduced) video.classList.add('is-ready');
    finish();
  };
  if (message) {
    const phases = [
      {at:0,text:'ВАША ДОРОГА — НАША ТУРБОТА'},
      {at:560,text:'УКРАЇНА  /  ПОЛЬЩА  /  НІМЕЧЧИНА'},
      {at:1120,text:'WAT.BUS — ПОДОРОЖ ПОЧИНАЄТЬСЯ'}
    ];
    let phase = 0;
    const phaseTimer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      while (phase + 1 < phases.length && elapsed >= phases[phase + 1].at) phase++;
      message.textContent = phases[phase].text;
      if (phase === phases.length - 1) window.clearInterval(phaseTimer);
    }, 100);
  }
  if (reduced) {
    screen.classList.add('poster-only');
    mediaReady = true;
    finish();
  } else if (video) {
    video.addEventListener('loadeddata', setReady, {once:true});
    video.addEventListener('error', () => {screen.classList.add('poster-only');setReady();}, {once:true});
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {screen.classList.add('poster-only');setReady();});
    }
    window.setTimeout(() => {
      if (!mediaReady) {
        screen.classList.add('poster-only');
        mediaReady = true;
        maxWaitReached = true;
        finish();
      }
    }, maximumWait);
    if (video.readyState >= 2) setReady();
  } else {
    mediaReady = true;
    finish();
  }
})();
