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
submit:'Enviar datos del hogar',
success:'Guardamos los datos de su hogar. ¡Nos encantará celebrar con ustedes en la Ciudad de México!',
edit:'Volver al formulario'
};
let guestName = '';
function language(lang){
  document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=(lang==='es'?spanish:english)[el.dataset.copy]);
  const name = guestName ? ', ' + guestName : '';
  document.getElementById('thanks').textContent = (lang==='es' ? '¡Gracias' : 'Thank you') + name + '!';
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
  guestName = data.fullName.trim();
  language(document.documentElement.lang);
  document.querySelector('.form-intro').hidden = true;
  form.hidden=true;success.hidden=false;success.focus({preventScroll:true});success.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }catch{
  error.dataset.copy='error';error.textContent=document.documentElement.lang==='es'?spanish.error:english.error;error.hidden=false;
 }finally{submit.disabled=false;form.removeAttribute('aria-busy');}
});
language(document.documentElement.lang==='es'?'es':'en');
})();
