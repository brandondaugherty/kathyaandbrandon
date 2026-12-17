(()=>{const body=document.body,card=document.querySelector('.letter-card'),open=document.getElementById('open'),replay=document.getElementById('replay');let timers=[],autoTimer=null,lang='en';const reduced=matchMedia('(prefers-reduced-motion: reduce)');const t={en:{title:'Something beautiful<br>is on its way.',subtitle:'A little letter. A day to remember.',date:'Sunday, October 24, 2027',city:'Mexico City, Mexico',download:'Download calendar file',calendar:'Add to calendar',skip:'Skip animation',replay:'Replay envelope'},es:{title:'Algo hermoso<br>está por llegar.',subtitle:'Una pequeña carta. Un día para recordar.',save:'Reserva la fecha',date:'Domingo, 24 de octubre de 2027',city:'Ciudad de México, México',download:'Descargar archivo de calendario',welcome:'Nos reuniremos con nuestras personas favoritas para celebrar el amor, la familia y todo lo que está por venir.',invitation:'La invitación formal llegará más adelante.',calendar:'Agregar al calendario',open:'Abrir el sobre «Reserva la fecha»',skip:'Saltar animación',replay:'Abrir el sobre de nuevo'}};
const song = document.getElementById('song');
const music = document.getElementById('music');
const preview = new URLSearchParams(location.search).get('preview');
let quiet = !!preview;
let needsTap = false;
song.volume = 0.45;

function musicLabel() {
  const es = document.documentElement.lang === 'es';
  const playing = !song.paused && !song.muted;
  const manual = needsTap || song.ended || (body.classList.contains('opened') && !playing && !quiet);
  music.querySelector('span').textContent = quiet ? (es ? 'Activar música' : 'Unmute music')
    : manual ? (es ? 'Reproducir música' : 'Play music')
    : (es ? 'Silenciar música' : 'Mute music');
  music.classList.toggle('is-quiet', quiet || manual);
}
async function playSong() {
  if (quiet || document.hidden || !body.classList.contains('opened')) return;
  try {
    await song.play();
    needsTap = false;
  } catch (error) {
    // Browsers may require a direct gesture after the automatic reveal.
    if (error.name !== 'AbortError') needsTap = true;
  }
  musicLabel();
}
music.addEventListener('click', () => {
  if (quiet || needsTap || (body.classList.contains('opened') && song.paused)) {
    quiet = song.muted = false;
    needsTap = false;
    if (song.error) song.load();
    playSong();
  } else {
    quiet = song.muted = true;
    song.pause();
  }
  musicLabel();
});
for (const event of ['playing', 'pause', 'ended', 'error']) song.addEventListener(event, musicLabel);
music.hidden = false;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && body.classList.contains('opened')) musicLabel();
});

const picker = document.querySelector('.calendar-picker');
// Keep the English copy from the letter the server sent, including on language changes.
for (const id of ['save','welcome','invitation','personal-note']) {
  const el = document.getElementById(id);
  if (el) t.en[id] = el.textContent;
}
t.en.open = open.getAttribute('aria-label');
if (!picker) {
  Object.assign(t.es, {
    save:'¡Nos casamos!',
    welcome:'Comienza un nuevo capítulo y nos emociona mucho todo lo que está por venir.',
    invitation:'Pronto compartiremos más detalles.',
    open:'Abrir el anuncio de nuestra boda',
    'personal-note':'¿Te enviamos un «Reserva la fecha» personalizado? Usa el enlace que te mandamos.'
  });
}
picker?.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    picker.open = false;
    picker.querySelector('summary').focus();
  }
});
picker?.addEventListener('click', event => {
  if (event.target.closest('a')) picker.open = false;
});
function updateCalendar(lang) {
  if (!picker) return;
  const es = lang === 'es';
  const subject = es ? 'Kathya y Brandon — Nuestra boda' : 'Kathya & Brandon — Wedding';
  const venue = document.getElementById('venue-map');
  const location = venue.dataset.location;
  const body = es ? 'Horarios por confirmar. La invitación formal llegará más adelante.' :
    'Ceremony and reception times to come. Formal invitation to follow.';
  for (const id of ['apple', 'download']) {
    document.getElementById(id).href = '/save-the-date-' + lang + '.ics';
  }
  const google = document.getElementById('google');
  google.href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action:'TEMPLATE', text:subject, dates:'20271024/20271025', location, details:body
  });
  const outlook = document.getElementById('outlook');
  outlook.href = 'https://outlook.live.com/calendar/0/deeplink/compose?' + new URLSearchParams({
    path:'/calendar/action/compose', rru:'addevent', subject, location, body,
    allday:'true', startdt:'2027-10-24', enddt:'2027-10-25'
  });
  google.hidden = outlook.hidden = false;
  venue.setAttribute('aria-label', es ?
    'Ver '+venue.textContent+' en Google Maps' : 'View '+venue.textContent+' on Google Maps');
}
const gallery = document.querySelector('.gallery');
const portraits = [...gallery.querySelectorAll('.portrait')];
const viewer = document.querySelector('#photo-viewer');
const fullPhoto = viewer.querySelector('.full-photo');
const dismiss = viewer.querySelector('.dismiss');
const previous = viewer.querySelector('.previous');
const next = viewer.querySelector('.next');
const photoLabels = {
  en: ['The lakeside proposal', 'Walking by the lake', 'A kiss at sunset', 'Dancing at sunset'],
  es: ['La propuesta junto al lago', 'Paseo junto al lago', 'Un beso al atardecer', 'Baile al atardecer']
};
let currentPhoto = 0;

function labelGallery() {
  const es = lang === 'es';
  portraits.forEach((button, i) => {
    button.setAttribute('aria-label', (es ? 'Ampliar foto — ' : 'Enlarge photo — ') + photoLabels[lang][i]);
  });
  viewer.setAttribute('aria-label', es ? 'Fotos de Kathya y Brandon' : 'Photos of Kathya and Brandon');
  dismiss.textContent = es ? 'Cerrar ×' : 'Close ×';
  previous.setAttribute('aria-label', es ? 'Foto anterior' : 'Previous photo');
  next.setAttribute('aria-label', es ? 'Foto siguiente' : 'Next photo');
}

function showPhoto(index) {
  currentPhoto = (index + portraits.length) % portraits.length;
  fullPhoto.src = portraits[currentPhoto].querySelector('img').src;
  fullPhoto.alt = photoLabels[lang][currentPhoto];
  viewer.querySelector('[aria-live]').textContent = (currentPhoto + 1) + ' / ' + portraits.length;
  if (!viewer.open) viewer.showModal();
}

portraits.forEach((button, i) => button.addEventListener('click', () => showPhoto(i)));
previous.addEventListener('click', () => showPhoto(currentPhoto - 1));
next.addEventListener('click', () => showPhoto(currentPhoto + 1));
dismiss.addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(currentPhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(currentPhoto + 1);
});

// On narrow screens the gallery is below the letter. Reveal it once per opening.
const revealObserver = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .1)) revealGallery();
}, {threshold: .1});
function revealGallery() {
  if (revealObserver) revealObserver.disconnect();
  gallery.classList.remove('waiting');
}
function prepareGallery() {
  if (revealObserver && !reduced.matches && getComputedStyle(gallery).position !== 'fixed') {
    gallery.classList.add('waiting');
    revealObserver.observe(gallery);
  }
}
gallery.addEventListener('focusin', revealGallery);
reduced.addEventListener('change', () => { if (reduced.matches) revealGallery(); });

function language(l){lang=l;labelGallery();document.documentElement.lang=l;for(const [id,value]of Object.entries(t[l])){const el=document.getElementById(id==='title'?'intro-title':id==='subtitle'?'intro-subtitle':id);if(el){if(id==='open')el.setAttribute('aria-label',value);else el.innerHTML=value;}}document.getElementById('seal-hint').textContent=l==='es'?'Toca para abrir':'Tap to open';card.setAttribute('aria-label',t[l].save);updateCalendar(l);musicLabel();document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===l)));const days=Math.max(0,Math.ceil((Date.parse('2027-10-24T00:00:00-06:00')-Date.now())/86400000));document.getElementById('countdown').textContent=days?(l==='es'?`${days} días para celebrar juntos`:`${days} days until we celebrate together`):(l==='es'?'24 de octubre de 2027':'October 24, 2027');}
function clear(){clearTimeout(autoTimer);autoTimer=null;timers.forEach(clearTimeout);timers=[];}function finish(){clear();body.className='opened';gallery.inert=false;playSong();card.inert=false;open.disabled=false;replay.hidden=false;document.getElementById('names').focus({preventScroll:true});}function start(){if(body.classList.contains('opening')||body.classList.contains('opened'))return;clear();if(reduced.matches){finish();return;}if(!quiet && !song.readyState) song.load();
open.disabled=true;body.classList.add('opening');
  body.dataset.gallery = 'animate';
  // Once the flap is open, start both slides in the same frame.
  timers.push(setTimeout(()=>{
    body.classList.add('dropping');
    prepareGallery();
    timers.push(setTimeout(finish,1450));
  },1800));
}function reset(){clear();gallery.inert=true;revealGallery();delete body.dataset.gallery;body.className='';song.pause();song.currentTime=0;musicLabel();card.inert=true;open.disabled=false;replay.hidden=true;open.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});armAutoOpen();}function armAutoOpen(){if(preview)return;clearTimeout(autoTimer);if(!document.hidden&&!body.classList.contains('opening')&&!body.classList.contains('opened'))autoTimer=setTimeout(start,6000);}document.addEventListener('visibilitychange',()=>{clearTimeout(autoTimer);if(!document.hidden)armAutoOpen();});open.addEventListener('click',start);document.getElementById('seal-hint').addEventListener('click',start);document.getElementById('skip').addEventListener('click',finish);replay.addEventListener('click',reset);
 document.getElementById('header-replay').addEventListener('click',reset);
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>language(b.dataset.lang)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!body.classList.contains('opened'))finish();});reduced.addEventListener('change',()=>{if(reduced.matches&&body.classList.contains('opening'))finish();});
const household = document.querySelector('details.household');
household?.addEventListener('toggle', () => {
  if (household.open && body.classList.contains('opened')) {
    picker.open = false;
    household.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
  }
});
language('en');card.inert=true;if(document.readyState==='complete')armAutoOpen();else window.addEventListener('load',armAutoOpen,{once:true});})();
