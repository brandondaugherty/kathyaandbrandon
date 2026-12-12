(()=>{
const form=document.querySelector('#household-form'),success=document.querySelector('#form-success');
const english=Object.fromEntries([...document.querySelectorAll('[data-copy]')].map(el=>[el.dataset.copy,el.textContent]));
english.error='We couldn’t confirm your details were saved. Your entries are still here; please try sending again.';
const spanish={
share:'Compartir datos del hogar',
error:'No pudimos confirmar que se guardaron los datos. Tus respuestas siguen aquí; intenta enviarlas de nuevo.',
draft:'Borrador de diseño · Prueba el formulario con datos de ejemplo. No se guarda ni envía nada.',
kicker:'UNA PEQUEÑA NOTA ANTES DEL GRAN DÍA',heading:'¿A dónde enviamos su invitación?',
intro:'Por favor, completen los datos de su hogar para que podamos enviarles la invitación por correo.',
one:'Un formulario por hogar. Pediremos la confirmación de asistencia más cerca de la boda.',
required:'Los campos con * son obligatorios.',household:'Su hogar',name:'Tu nombre completo *',email:'Correo electrónico *',
members:'Otras personas del hogar (opcional)',membersHint:'Escribe los nombres de las otras personas de tu hogar.',
address:'Dirección postal',country:'País *',street:'Calle y número *',apartment:'Departamento, piso, etc. (opcional)',
cityLabel:'Ciudad / localidad *',region:'Estado / provincia / región',postal:'Código postal',
notes:'Alimentación y otras notas',diet:'Restricciones alimentarias o alergias (opcional)',
dietHint:'Incluye el nombre de cada persona y sus necesidades alimentarias. Podrán actualizarlas al confirmar su asistencia.',
other:'¿Hay algo más que debamos saber? (opcional)',
previewNote:'Solo los organizadores de la boda podrán ver estos datos. Esto no es una confirmación de asistencia.',
submit:'Enviar datos del hogar',thanks:'¡Gracias!',
success:'Guardamos los datos de su hogar. ¡Nos encantará celebrar con ustedes!',
edit:'Volver al formulario'
};
const letter={
en:{save:'Save the date',date:'October 24, 2027',city:'Mexico City',welcome:'We’re gathering our favorite people for a day of love, family, and everything that comes next.',invitation:'Formal invitation to follow.',calendar:'Add to calendar'},
es:{save:'Reserva la fecha',date:'24 de octubre de 2027',city:'Ciudad de México',welcome:'Reuniremos a nuestras personas favoritas para celebrar el amor, la familia y todo lo que está por venir.',invitation:'La invitación formal llegará más adelante.',calendar:'Agregar al calendario'}
};
function language(lang){
document.documentElement.lang=lang;
document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=(lang==='es'?spanish:english)[el.dataset.copy]);
Object.entries(letter[lang]).forEach(([id,value])=>document.getElementById(id).textContent=value);
document.getElementById('calendar').href='/save-the-date-'+lang+'.ics';
document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
const days=Math.max(0,Math.ceil((Date.parse('2027-10-24T00:00:00-06:00')-Date.now())/86400000));
document.getElementById('countdown').textContent=lang==='es'?days+' días para celebrar juntos':days+' days until we celebrate together';
}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>language(b.dataset.lang)));
let submissionId=crypto.randomUUID(),previousPayload=null;
const error=document.getElementById('form-error'),submit=form.querySelector('[type="submit"]');
form.addEventListener('submit',async event=>{
 event.preventDefault();if(submit.disabled)return;
 error.hidden=true;submit.disabled=true;form.setAttribute('aria-busy','true');
 const data=Object.fromEntries(new FormData(form));
 const payload=JSON.stringify(data);if(previousPayload!==null&&payload!==previousPayload)submissionId=crypto.randomUUID();
 previousPayload=payload;data.id=submissionId;
 try{
  const response=await fetch('/api/households',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
  const result=await response.json();if(!response.ok||result.saved!==true)throw new Error('Not saved');
  form.hidden=true;success.hidden=false;success.focus({preventScroll:true});success.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }catch{
  error.dataset.copy='error';error.textContent=document.documentElement.lang==='es'?spanish.error:english.error;error.hidden=false;
 }finally{submit.disabled=false;form.removeAttribute('aria-busy');}
});
language(document.documentElement.lang==='es'?'es':'en');
})();
