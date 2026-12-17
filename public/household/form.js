(()=>{
const form=document.querySelector('#household-form'),success=document.querySelector('#form-success');
const english=Object.fromEntries([...document.querySelectorAll('[data-copy]')].map(el=>[el.dataset.copy,el.textContent]));
english.error='We couldn’t confirm your details were saved. Your entries are still here; please try sending again.';
const spanish={
share:'Compartir datos para la invitación',
error:'No pudimos confirmar que se guardaron los datos. Tus respuestas siguen aquí; intenta enviarlas de nuevo.',
draft:'Borrador de diseño · Prueba el formulario con datos de ejemplo. No se guarda ni envía nada.',
kicker:'UNA PEQUEÑA NOTA ANTES DEL GRAN DÍA',heading:'¿A nombre de quién enviamos la invitación?',
intro:'Nos encantaría personalizar tu invitación formal. Por favor, comparte tu nombre completo y el de las demás personas incluidas en tu invitación.',
one:'Te pedimos que completes un solo formulario por familia o pareja. Más cerca de la fecha de la boda, les pediremos que confirmen su asistencia.',
required:'Los campos marcados con un asterisco (*) son obligatorios.',household:'Datos de los invitados',name:'Nombre completo *',email:'Correo electrónico *',
address:'Dirección postal',country:'País *',street:'Calle y número *',apartment:'Departamento, piso, etc. (opcional)',
cityLabel:'Ciudad / localidad *',region:'Estado / provincia / región',postal:'Código postal',
notes:'Preferencias alimentarias y comentarios',diet:'Restricciones alimentarias o alergias (opcional)',
dietHint:'Por favor, indica el nombre de cada persona y sus necesidades alimentarias. Podrán actualizar esta información al confirmar su asistencia.',
other:'¿Hay algo más que debamos saber? (opcional)',
previewNote:'La información que nos compartas será de uso exclusivo de los organizadores de la boda. Completar este formulario no implica confirmar tu asistencia.',
submit:'Enviar datos del hogar',
success:'Guardamos los datos de su hogar. ¡Nos encantará celebrar con ustedes en la Ciudad de México!',
edit:'Volver al formulario'
};
const recipient=document.querySelector('#recipient');
if(!recipient||recipient.hidden)return;
const details=document.querySelector('.household');
const guestName=recipient.querySelector('em').textContent;
recipient.classList.toggle('long-name',guestName.length>18);
const size=Number(recipient.dataset.max);
const extras=document.getElementById('guests');
spanish.correct='¿Necesitas hacer algún cambio? Escríbele a Kathya o a Brandon.';
english.invalid='Please reopen your invitation link or contact Kathya or Brandon for help.';
spanish.invalid='Vuelve a abrir tu enlace o escríbele a Kathya o a Brandon.';
if(size===1){
  Object.assign(english,{share:'Share your details',household:'Your details',intro:'Please share your details so we can mail your invitation.',one:'We’ll ask for your RSVP closer to the wedding.',submit:'Send my details',dietHint:'Please tell us about your dietary needs.',success:'Your details have been saved. We can’t wait to celebrate with you in Mexico City!'});
  Object.assign(spanish,{
    household:'Datos personales',
    intro:'Nos encantaría personalizar tu invitación formal. Por favor, comparte tu nombre completo.',
    one:'Más cerca de la fecha de la boda, te pediremos que confirmes tu asistencia.',
    submit:'Enviar mis datos',
    dietHint:'Por favor, indícanos si tienes alguna necesidad alimentaria. Podrás actualizar esta información al confirmar tu asistencia.',
    success:'Guardamos tus datos. ¡Nos encantará celebrar contigo en la Ciudad de México!'
  });
}else{
  english.heading='Who should we address your invitation to?';
  english.intro='We’d love to include everyone’s name on your formal invitation. Please share your full name and that of anyone joining you.';
  const en=['Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth'];
  const es=['tu acompañante','la tercera persona','la cuarta persona','la quinta persona','la sexta persona','la séptima persona','la octava persona','la novena persona','la décima persona'];
  for(let i=0;i<size-1;i++){
    const label=document.createElement('label');
    const input=document.createElement('input');
    label.htmlFor=input.id='person-'+i;
    input.maxLength=120;
    input.autocomplete='off';
    const key='person'+i;
    label.dataset.copy=key;
    english[key]=en[i]?en[i]+' person’s full name':`Person ${i+2} · Full name`;
    spanish[key]=es[i]?'Nombre completo de '+es[i]:`Persona ${i+2} · Nombre completo`;
    extras.append(label,input);
  }
  extras.hidden=false;
}
function confirmSaved(){
  document.querySelector('.form-intro').hidden=true;
  form.hidden=true;
  success.hidden=false;
  english.share='View confirmation';
  spanish.share='Ver confirmación';
  language(document.documentElement.lang);
}
details.hidden=false;
function language(lang){
  document.querySelectorAll('[data-copy]').forEach(el=>el.textContent=(lang==='es'?spanish:english)[el.dataset.copy]);
  const es=lang==='es';
  recipient.querySelector('small').textContent=es?'Con cariño para':'Especially for';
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
 data.guests=Array.from(extras.querySelectorAll('input'),el=>el.value.trim()).filter(Boolean);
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
