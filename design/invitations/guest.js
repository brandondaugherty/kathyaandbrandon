const invite = rows.find(row=>location.pathname==='/i/'+row.id && !row.disabled)
const details = $('.household')
const form = $('#household-form')
const banner = $('#demo')
banner.innerHTML = '<a href="/">← Dashboard</a><select aria-label="Preview household"></select><button type="button">Preview form</button>'
const menu = $('#demo select')
for(const row of rows.filter(r=>!r.disabled)) menu.add(new Option(row.display+' · '+row.max,row.id))
menu.add(new Option('Public · No form','public'))
menu.value = invite?.id || 'public'
menu.onchange = ()=>location.assign('/i/'+menu.value)
const preview = $('#demo button')
preview.hidden = !invite
preview.onclick = ()=>{
  if(!document.body.classList.contains('opened')) $('#skip').click()
  details.open = true
  details.scrollIntoView({block:'start'})
}
$('#recipient em').textContent = invite?.display || ''
$('#recipient').hidden = !invite
details.hidden = !invite
$('#members').parentElement.insertAdjacentHTML('beforeend','<div id="guests"><div></div><button type="button"></button></div>')
for(const el of document.querySelectorAll('[for=members],#members-hint,#members')) el.remove()
const extras = $('#guests div'), add = $('#guests button')
const max = (invite?.max || 1)-1
$('#guests').hidden = max===0
function addGuest(){
  if(extras.childElementCount>=max)return
  const group=document.createElement('div')
  group.innerHTML='<label></label><input maxlength="120" autocomplete="off"><button type="button"></button>'
  group.querySelector('button').onclick=()=>{group.remove();localize();add.focus()}
  extras.append(group)
  localize()
  group.querySelector('input').focus({preventScroll:true})
}
add.onclick=addGuest
const note=document.createElement('p')
note.id='demo-note'
$('.submit-household').before(note)
const correction=document.createElement('p')
$('#form-success .signature').before(correction)
function localize(){
  const es=document.documentElement.lang==='es'
  const text=(en,spanish)=>es?spanish:en
  const set=(key,en,spanish)=>{document.querySelector('[data-copy="'+key+'"]').textContent=text(en,spanish)}
  $('#recipient small').textContent=text('Especially for','Con cariño para')
  preview.textContent=invite?.sent?text('View confirmation','Ver confirmación'):text('Preview form','Ver formulario')
  if(!max){
    set('share','Share your details','Comparte tus datos')
    set('household','Your details','Tus datos')
    set('intro','Please share your details so we can mail your invitation.','Comparte tus datos para que podamos enviarte la invitación.')
    set('one','We’ll ask for your RSVP closer to the wedding.','Te pediremos que confirmes tu asistencia más adelante.')
    set('submit','Send my details','Enviar mis datos')
    set('dietHint','Please tell us about your dietary needs.','Cuéntanos si tienes alguna necesidad alimentaria.')
  }
  add.hidden=extras.childElementCount>=max
  add.textContent=text('+ Add an invited guest','+ Agregar a una persona invitada')
  Array.from(extras.children).forEach((group,i)=>{
    const input=group.querySelector('input')
    input.id='person-'+i
    const label=group.querySelector('label')
    label.htmlFor=input.id
    input.required=max>1
    label.textContent=max===1?text('Additional guest’s full name (optional)','Nombre del acompañante (opcional)'):text('Invited guest '+(i+2)+' · Full name *','Persona invitada '+(i+2)+' · Nombre completo *')
    const remove=group.querySelector('button')
    remove.hidden=max===1
    remove.textContent=text('Remove','Quitar')
  })
  note.textContent=text('Preview only · Use sample details. Nothing will be sent.','Vista previa · Usa datos de ejemplo. No se enviará nada.')
  $('#thanks').textContent=text('Thank you, ','¡Gracias, ')+(invite?.display||'')+'!'
  set('success','We can’t wait to celebrate with you in Mexico City!','¡Nos encantará celebrar contigo en la Ciudad de México!')
  correction.textContent=text('Need to make a change? Just message Kathya or Brandon.','¿Necesitas hacer algún cambio? Escríbele a Kathya o a Brandon.')
}
function confirmDemo(){
  $('.form-intro').hidden=true
  form.hidden=true
  $('#form-success').hidden=false
  localize()
}
// Capture before the production form listener. The preview server also denies all writes.
form.addEventListener('submit',event=>{
  event.preventDefault()
  event.stopImmediatePropagation()
  if(!invite || invite.sent)return
  invite.sent=true
  save()
  confirmDemo()
  $('#form-success').focus()
  $('#form-success').scrollIntoView({block:'center'})
},true)
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',localize))
if(max===1)addGuest()
if(invite?.sent)confirmDemo()
if(invite?.lang==='ES')$('[data-lang=es]').click()
localize()
if(location.hash==='#form')preview.click()
