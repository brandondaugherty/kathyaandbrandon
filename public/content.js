// Edit guest-facing wording here. Keep English and Spanish keys in sync.
const translations = {
 en: {
 countEyebrow:"EVERY DAY, A LITTLE CLOSER",countTitle:"Our next chapter begins in",countDays:"Days",countHours:"Hours",countMinutes:"Minutes",countSeconds:"Seconds",countNote:"Until October 24, 2027 begins in Mexico City. Ceremony time to come.",countLabel:"Countdown to our wedding day",countToday:"Today is the day.",countAfter:"A new chapter has begun.",countDate:"October 24, 2027 · Mexico City",
 landingTitle:"Save a little space<br>for something beautiful.",landingWelcome:"We’re gathering our favorite people in Mexico City. Save the date—we can’t wait to celebrate with you.",skip:"Skip to content",navVenue:"The place",navFaq:"The details",save:"SAVE THE DATE",married:"We’re getting married.",month:"OCTOBER",city:"MEXICO CITY",join:"A celebration to look forward to",historic:"CENTRO HISTÓRICO, CDMX",together:"OUR FAVORITE PEOPLE. ONE UNFORGETTABLE DAY.",letterTitle:"Some days are meant<br>to be shared.",letterBody:"We can’t wait to bring our favorite people together in Mexico City. Save the date for a celebration of love, family, and everything that comes next.",place:"THE SETTING",placeSubtitle:"A place with a story.",venueBody:"In the heart of Mexico City’s Centro Histórico, Seminario 12 brings centuries of history to the beginning of our next chapter.",address:"Centro Histórico, Mexico City",map:"Find the venue",keep:"KEEP A LITTLE SPACE FOR US",fullDate:"Sunday, October 24, 2027",invite:"Formal invitation to follow.",calendar:"Add to calendar",know:"A FEW THINGS TO KNOW",details:"The details",faqIntro:"A little now, more soon.<br>We’ll keep this space updated as our plans come together.",q1:"When and where is the wedding?",a1:"We’re celebrating on October 24, 2027 at Seminario 12 in the Centro Histórico of Mexico City. Ceremony and reception times are coming soon.",q2:"Do I need to RSVP yet?",a2:"Not just yet! For now, please save the date. A formal invitation with RSVP details will follow.",q3:"What should I wear?",a3:"We’ll share the dress code closer to the celebration.",q4:"Where should I stay, and how do I get there?",a4:"Hotel suggestions, travel information, and transportation details are coming soon. Check back here as the date gets closer.",q5:"Can I bring children or a guest?",a5:"Guest details will be included with your formal invitation.",q6:"What about dietary needs and accessibility?",a6:"We’ll share how to let us know about dietary needs and accessibility requests with the invitation.",footer:"We can’t wait to celebrate with you.",credit:"Venue photography · Casa Seminario 12",coupleAlt:"Kathya and Brandon together beside a lake with mountains behind them",venueAlt:"Warmly lit historic courtyard and candlelit dining table at Seminario 12",detailAlt:"Stone archways and balconies in the courtyard of Seminario 12",description:"Save the date for Kathya Vides & Brandon Daugherty. October 24, 2027 at Seminario 12, Mexico City."
 },
 es: {
 countEyebrow:"CADA DÍA, UN POCO MÁS CERCA",countTitle:"Nuestro próximo capítulo comienza en",countDays:"Días",countHours:"Horas",countMinutes:"Minutos",countSeconds:"Segundos",countNote:"Hasta el inicio del 24 de octubre de 2027 en la Ciudad de México. Horario de la ceremonia por confirmar.",countLabel:"Cuenta regresiva para nuestra boda",countToday:"Hoy es el gran día.",countAfter:"Un nuevo capítulo ha comenzado.",countDate:"24 de octubre de 2027 · Ciudad de México",
 landingTitle:"Reserva un lugar<br>para algo hermoso.",landingWelcome:"Reuniremos a nuestras personas favoritas en la Ciudad de México. Reserva la fecha: nos hace mucha ilusión celebrar contigo.",skip:"Saltar al contenido",navVenue:"El lugar",navFaq:"Los detalles",save:"RESERVA LA FECHA",married:"Nos vamos a casar.",month:"OCTUBRE",city:"CIUDAD DE MÉXICO",join:"Una celebración que nos espera",historic:"CENTRO HISTÓRICO, CDMX",together:"NUESTRA GENTE FAVORITA. UN DÍA INOLVIDABLE.",letterTitle:"Hay días que merecen<br>compartirse.",letterBody:"Nos hace mucha ilusión reunir a nuestra gente favorita en la Ciudad de México. Reserva la fecha para celebrar el amor, la familia y todo lo que está por venir.",place:"EL LUGAR",placeSubtitle:"El escenario de nuestro próximo capítulo.",venueBody:"En el corazón del Centro Histórico de la Ciudad de México, Seminario 12 reúne siglos de historia para dar comienzo a nuestro próximo capítulo.",address:"Centro Histórico, Ciudad de México",map:"Ver ubicación",keep:"GUÁRDANOS UN LUGAR EN TU CALENDARIO",fullDate:"Domingo, 24 de octubre de 2027",invite:"La invitación formal llegará más adelante.",calendar:"Agregar al calendario",know:"LO QUE NECESITAS SABER",details:"Los detalles",faqIntro:"Un adelanto por ahora. Pronto habrá más.<br>Actualizaremos este espacio a medida que avancemos con los preparativos.",q1:"¿Cuándo y dónde será la boda?",a1:"Celebraremos el 24 de octubre de 2027 en Seminario 12, en el Centro Histórico de la Ciudad de México. Pronto compartiremos los horarios de la ceremonia y la recepción.",q2:"¿Ya debo confirmar mi asistencia?",a2:"¡Todavía no! Por ahora, reserva la fecha. Más adelante recibirás una invitación formal con los detalles para confirmar tu asistencia.",q3:"¿Cuál será el código de vestimenta?",a3:"Compartiremos el código de vestimenta más cerca de la celebración.",q4:"¿Dónde puedo hospedarme y cómo llego?",a4:"Pronto compartiremos sugerencias de hospedaje, información para el viaje y detalles de transporte. Vuelve a visitar esta página conforme se acerque la fecha.",q5:"¿Puedo llevar niños o acompañante?",a5:"Tu invitación formal incluirá los detalles de los invitados.",q6:"¿Cómo informo sobre necesidades alimentarias o de accesibilidad?",a6:"Con la invitación compartiremos cómo hacernos saber tus necesidades alimentarias y solicitudes de accesibilidad.",footer:"Nos hace mucha ilusión celebrar contigo.",credit:"Fotografías del lugar · Casa Seminario 12",coupleAlt:"Kathya y Brandon juntos junto a un lago, con montañas al fondo",venueAlt:"Patio histórico iluminado y mesa con velas en Seminario 12",detailAlt:"Arcos de piedra y balcones en el patio de Seminario 12",description:"Reserva la fecha para la boda de Kathya Vides y Brandon Daugherty. 24 de octubre de 2027 en Seminario 12, Ciudad de México."
 }
};
function setLanguage(lang) {
 if (!translations[lang]) lang = 'en';
 document.documentElement.lang = lang;
 document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = translations[lang][el.dataset.i18n]; });
 document.querySelectorAll('[data-alt]').forEach(el => { el.alt = translations[lang][el.dataset.alt]; });
 document.querySelectorAll('[data-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
 document.querySelector('nav')?.setAttribute('aria-label',lang==='es'?'Navegación principal':'Main navigation');
 document.querySelector('meta[name="description"]').content = translations[lang].description;
 document.getElementById('calendar').href = `/save-the-date-${lang}.ics`;
 try { localStorage.setItem('wedding-language',lang); } catch {}
}
let preferred;
try { preferred = localStorage.getItem('wedding-language'); } catch {}
setLanguage(preferred || (navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en'));
document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click',() => setLanguage(button.dataset.lang)));

// Progressive enhancement: content stays visible if motion or observation is unavailable.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
if (!motionPreference.matches && 'IntersectionObserver' in window) {
 const entranceObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
   if (entry.isIntersecting) {
    entry.target.classList.add('revealed');
    entranceObserver.unobserve(entry.target);
   }
  });
 }, { threshold: 0.12 });
 document.querySelectorAll('.letter, .venue-copy, .faq-intro').forEach(el => entranceObserver.observe(el));
 motionPreference.addEventListener('change', event => {
  if (event.matches) entranceObserver.disconnect();
 });
}
