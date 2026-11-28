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
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 28);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  $('#pageProgress').style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
}, {passive:true});
$('#year').textContent = new Date().getFullYear();

// Scroll reveal animations.
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if(entry.isIntersecting){ entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  });
}, {threshold:.12, rootMargin:'0px 0px -35px 0px'});
$$('.reveal').forEach(el => revealObserver.observe(el));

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



// Real geographic basemap: country borders come from OpenStreetMap/CARTO tiles.
const routeMapElement = $('#routeMap');
if (routeMapElement && window.L) {
  const routeMap = L.map(routeMapElement, {
    center: [51.55, 21.8],
    zoom: 5,
    minZoom: 4,
    maxZoom: 11,
    zoomControl: false,
    scrollWheelZoom: false,
    preferCanvas: true
  });
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    subdomains: 'abcd',
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>'
  }).addTo(routeMap);
  L.control.zoom({position:'topright'}).addTo(routeMap);

  const destinations = [
    {name:'Щецин', coords:[53.4285,14.5528]},
    {name:'Слубіце', coords:[52.3508,14.5607]},
    {name:'Познань', coords:[52.4064,16.9252]},
    {name:'Лодзь', coords:[51.7592,19.4550]},
    {name:'Варшава', coords:[52.2297,21.0122]},
    {name:'Бидгощ', coords:[53.1235,18.0084]},
    {name:'Гожув-Велькопольський', coords:[52.7368,15.2288]},
    {name:'Каліш', coords:[51.7611,18.0910]},
    {name:'Конін', coords:[52.2230,18.2510]}
  ];
  const originCities = [
    {name:'Луцьк', coords:[50.7472,25.3254]},
    {name:'Рівне', coords:[50.6199,26.2516]}
  ];
  const cityStyle = {
    radius:5, color:'#fff0bd', weight:1.5,
    fillColor:'#f2bd42', fillOpacity:1
  };
  destinations.forEach(city => {
    L.circleMarker(city.coords, cityStyle).addTo(routeMap)
      .bindTooltip(city.name, {permanent:true,direction:'top',offset:[0,-5],className:'watbus-map-label'});
  });
  originCities.forEach(city => {
    L.circleMarker(city.coords, {
      radius:6,color:'#f6e2aa',weight:2,fillColor:'#f2bd42',fillOpacity:1
    }).addTo(routeMap)
      .bindTooltip(city.name, {permanent:true,direction:'top',offset:[0,-6],className:'watbus-map-label watbus-map-origin'});
  });

  // This is an indicative corridor, not a road-navigation route.
  const corridor = [
    [50.7472,25.3254],[51.2465,22.5684],[52.2297,21.0122]
  ];
  L.polyline(corridor, {
    color:'#f2bd42',weight:2.5,opacity:.9,dashArray:'3 9',lineCap:'round'
  }).addTo(routeMap);
  const fit = () => routeMap.invalidateSize({pan:false});
  requestAnimationFrame(() => requestAnimationFrame(fit));
  window.addEventListener('resize', fit, {passive:true});
}

// Give nav the active section as the user scrolls.
const sections = $$('main section[id], main section[aria-labelledby]');
const navLinks = $$('#mainNav a');
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if(entry.isIntersecting){
      const id = entry.target.id;
      navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
    }
  });
}, {rootMargin:'-35% 0px -55% 0px'});
sections.forEach(section => { if(section.id) sectionObserver.observe(section); });
