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
const recipient=document.querySelector('#recipient');
if(!recipient||recipient.hidden)return;
const details=document.querySelector('.household');
const guestName=recipient.querySelector('em').textContent;
recipient.classList.toggle('long-name',guestName.length>18);
const max=Number(recipient.dataset.max)-1;
const extras=document.querySelector('#guests div'),add=document.querySelector('#guests button');
spanish.correct='¿Necesitas hacer algún cambio? Escríbele a Kathya o a Brandon.';
english.invalid='Please reopen your invitation link or contact Kathya or Brandon for help.';
spanish.invalid='Vuelve a abrir tu enlace o escríbele a Kathya o a Brandon.';
if(!max){
  Object.assign(english,{share:'Share your details',household:'Your details',intro:'Please share your details so we can mail your invitation.',one:'We’ll ask for your RSVP closer to the wedding.',submit:'Send my details',dietHint:'Please tell us about your dietary needs.',success:'Your details have been saved. We can’t wait to celebrate with you in Mexico City!'});
  Object.assign(spanish,{share:'Comparte tus datos',household:'Tus datos',heading:'¿A dónde enviamos tu invitación?',intro:'Comparte tus datos para que podamos enviarte la invitación.',one:'Te pediremos que confirmes tu asistencia más adelante.',submit:'Enviar mis datos',dietHint:'Cuéntanos si tienes alguna necesidad alimentaria.',success:'Guardamos tus datos. ¡Nos encantará celebrar contigo en la Ciudad de México!'});
}
function confirmSaved(){
  document.querySelector('.form-intro').hidden=true;
  form.hidden=true;
  success.hidden=false;
  english.share='View confirmation';
  spanish.share='Ver confirmación';
  language(document.documentElement.lang);
}
function addGuest(){
  if(extras.childElementCount>=max)return;
  const group=document.createElement('div');
  group.innerHTML='<label></label><input maxlength="120" autocomplete="off"><button type="button"></button>';
  group.querySelector('button').onclick=()=>{group.remove();language(document.documentElement.lang);add.focus()};
  extras.append(group);
  language(document.documentElement.lang);
  if(max>1)group.querySelector('input').focus();
}
add.onclick=addGuest;
document.querySelector('#guests').hidden=!max;
if(max===1)addGuest();
details.hidden=false;
function language(lang){
  document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=(lang==='es'?spanish:english)[el.dataset.copy]);
  const es=lang==='es';
  recipient.querySelector('small').textContent=es?'Con cariño para':'Especially for';
  add.hidden=extras.childElementCount>=max;
  add.textContent=es?'+ Agregar a una persona invitada':'+ Add an invited guest';
  Array.from(extras.children).forEach((group,i)=>{
    const input=group.querySelector('input'),label=group.querySelector('label'),remove=group.querySelector('button');
    label.htmlFor=input.id='person-'+i;
    input.required=max>1;
    label.textContent=max===1?(es?'Nombre del acompañante (opcional)':'Additional guest’s full name (optional)'):
      (es?'Persona invitada '+(i+2)+' · Nombre completo *':'Invited guest '+(i+2)+' · Full name *');
    remove.hidden=max===1;
    remove.textContent=es?'Quitar':'Remove';
  });
  const name = guestName ? ', ' + guestName : '';
  document.getElementById('thanks').textContent = (lang==='es' ? '¡Gracias' : 'Thank you') + name + '!';
}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>language(b.dataset.lang)));
if(recipient.dataset.langDefault==='es')document.querySelector('[data-lang=es]').click();
if(recipient.dataset.submitted==='1')confirmSaved();
const error=document.getElementById('form-error'),submit=form.querySelector('[type="submit"]');
const preview=new URLSearchParams(location.search).get('preview');
if(preview){
  const banner=document.createElement('div');
  banner.id='preview-bar';
  banner.dataset.copy='previewBar';
  english.previewBar='Preview only · Nothing will be saved';
  spanish.previewBar='Vista previa · No se guardará nada';
  english.submit='Preview confirmation';
  spanish.submit='Ver confirmación de prueba';
  document.body.prepend(banner);
  if(preview==='form'){
    document.getElementById('skip').click();
    details.open=true;
  }
}
// A link fetch or the timed envelope animation alone is not an open.
if(!preview){
  const events=['click','keydown','wheel','touchmove'];
  let pending=false;
  function opened(event){
    if(pending || !event.isTrusted || document.hidden)return;
    const seal=event.type==='click' && event.target.closest('#open,#seal-hint,#skip');
    const skip=event.type==='keydown' && event.key==='Escape';
    if(!seal&&!skip&&!document.body.classList.contains('opened'))return;
    pending=true;
    fetch('/i/'+location.pathname.split('/')[2]+'/opened',{
      method:'POST',headers:{'X-Invitation-Event':'open'},keepalive:true
    }).then(response=>{
      if(response.ok)events.forEach(type=>document.removeEventListener(type,opened,true));
      else pending=false;
    }).catch(()=>{pending=false});
  }
  events.forEach(type=>document.addEventListener(type,opened,{capture:true,passive:true}));
}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(submit.disabled)return;
 if(preview){
   confirmSaved();
   success.focus();
   success.scrollIntoView({block:'center'});
   return;
 }
 error.hidden=true;submit.disabled=true;form.setAttribute('aria-busy','true');
 const data=Object.fromEntries(new FormData(form));
 data.invitation=location.pathname.split('/')[2];
 data.guests=Array.from(extras.querySelectorAll('input'),el=>el.value.trim());
 if(max===1&&!data.guests[0])data.guests=[];
 let reason='error';
 try{
  const response=await fetch('/api/households',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
  if(response.status===403)reason="invalid";
  const result=await response.json();if(!response.ok||result.saved!==true)throw new Error('Not saved');
  confirmSaved();
  form.reset();
  success.focus({preventScroll:true});success.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }catch{
  error.dataset.copy=reason;language(document.documentElement.lang);error.hidden=false;
 }finally{submit.disabled=false;form.removeAttribute('aria-busy');}
});
language(document.documentElement.lang==='es'?'es':'en');
})();
