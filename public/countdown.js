// Target is the beginning of the wedding day, not the unconfirmed ceremony.
// Mexico City local midnight on 2027-10-24 (UTC−06:00).
const weddingDayStart = Date.parse('2027-10-24T00:00:00-06:00');
const weddingDayEnd = Date.parse('2027-10-25T00:00:00-06:00');
function getCountdown(now) {
 const remaining = Math.max(0, Math.ceil((weddingDayStart - now) / 1000));
 return {days:Math.floor(remaining/86400),hours:Math.floor(remaining%86400/3600),minutes:Math.floor(remaining%3600/60),seconds:remaining%60,state:now<weddingDayStart?'before':now<weddingDayEnd?'today':'after'};
}
function updateCountdown() {
 const clock=document.querySelector('.countdown-digits'); if(!clock)return;
 const lang=document.documentElement.lang==='es'?'es':'en';
 const t=translations[lang], value=getCountdown(Date.now());
 clock.setAttribute('aria-label',t.countLabel);
 clock.hidden=value.state!=='before';
 const title=document.getElementById('countdown-title');
 title.textContent=value.state==='before'?t.countTitle:value.state==='today'?t.countToday:t.countAfter;
 document.querySelector('.countdown-note').textContent=value.state==='before'?t.countNote:t.countDate;
 for(const part of ['days','hours','minutes','seconds'])document.getElementById('count-'+part).textContent=String(value[part]).padStart(2,'0');
}
updateCountdown();
setInterval(()=>{if(!document.hidden)updateCountdown();},1000);
document.addEventListener('visibilitychange',updateCountdown);
new MutationObserver(updateCountdown).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
