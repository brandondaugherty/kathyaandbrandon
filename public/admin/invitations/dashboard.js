import {followUps,waitingDays} from './followup.js'
import {encode,preview} from './csv.js'
const $=selector=>document.querySelector(selector)
const edit=$('#edit'),form=$('form'),csv=$('#csv'),file=$('[type=file]'),confirmImport=$('#confirm')
const state=r=>r.archived_at?'Archived':r.disabled?'Disabled':r.submitted?'Submitted':r.opened_at?'Opened':r.sent_at?'Sent':'Unsent'
const link=r=>location.origin+'/i/'+r.token
let rows=[],visible=[],active,batch=[],timer
let side=''
const sideLabels=new Map([['','All sides'],...Array.from(form.elements.side.options,o=>[o.value,o.text])])
for(const [value,label] of sideLabels){
  const filter=button(label,()=>{
    side=value
    for(const b of $('#sides').children)b.setAttribute('aria-pressed',String(b===filter))
    draw()
  })
  filter.setAttribute('aria-pressed',String(value===side))
  $('#sides').append(filter)
}

if(location.hostname==='127.0.0.1'){
  $('aside').textContent='Local preview · Use sample details only. Links work on this computer and accept one response each.'
}

async function request(method='GET',data){
  const res=await fetch('/admin/api/invitations',{
    method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  })
  const result=await res.json().catch(()=>null)
  if(!res.ok||!result)throw Error(result?.error||'Sign in again or refresh the page.')
  return result
}
function notify(message){
  clearTimeout(timer)
  $('#notice').textContent=message
  timer=setTimeout(()=>$('#notice').textContent='',3500)
}
function button(text,action){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=action
  return b
}
function message(r){
  const share=r.max===1?'Reserva el 24 de octubre de 2027 para celebrar con nosotros en la Ciudad de México. Abre tu sobre y comparte tus datos para que podamos enviarte la invitación formal.':'Reserven el 24 de octubre de 2027 para celebrar con nosotros en la Ciudad de México. Abran su sobre y compartan sus datos para que podamos enviarles la invitación formal.'
  const intro=r.lang==='ES'
    ? '¡Hola, '+r.display+'!\n\n¡Nos casamos! '+share
    : 'Hi '+r.display+'!\n\nWe’re getting married! Save October 24, 2027 for our wedding in Mexico City. Open your envelope and share your details so we can mail you the formal invitation.'
  // Keep the link last so Messages can show a rich preview.
  return intro+'\n\nCon amor,\nKathya & Brandon\n\n'+link(r)
}
async function copy(r,withMessage=false){
  const text=withMessage?message(r):link(r)
  try{
    await navigator.clipboard.writeText(text)
    notify(withMessage?(r.sent_at?'Message copied.':'Message copied. Mark sent after sharing.'):'Link copied. Keep this link private.')
  }catch{
    $('#manual-copy textarea').value=text
    $('#manual-copy').showModal()
    $('#manual-copy textarea').select()
  }
}
function toggleArchive(r){
  const dialog=$('#archive')
  const action=r.archived_at?'restore':'archive'
  const label=r.archived_at?'Restore':'Archive'
  $('#archive h2').textContent=label+' '+r.household+'?'
  $('#archive p').textContent=r.archived_at
    ? 'This household will return to the current list. '+(r.disabled?'Its link will stay disabled.':'The same guest link will work again.')
    : 'The link will stop working. This household will leave the current lists and exports. You can restore it with its response and history from Archived.'
  $('#archive [role=alert]').textContent=''
  $('#archive .primary').textContent=label
  $('#archive .primary').onclick=()=>save(dialog,'PATCH',{action,id:r.id,revision:r.revision})
  dialog.showModal()
}
function replaceLink(r){
  const dialog=$('#replace')
  $('#replace strong').textContent=r.household
  $('#replace [role=alert]').textContent=''
  $('#replace .primary').onclick=()=>save(dialog,'PATCH',{action:'regenerate',id:r.id,revision:r.revision})
  dialog.showModal()
}
async function toggleSent(r,control){
  control.disabled=true
  try{
    await request('PATCH',{action:'sent',id:r.id,sent:!r.sent_at})
    await load()
    notify(r.sent_at?'Sent mark removed.':'Marked as sent.')
  }catch(error){notify(error.message);control.disabled=false}
}
function statusChanged(){
  if(!['Current invitations','Sent','Opened'].includes($('#status').value))$('#followup').value='0'
  draw()
}
function draw(){
  const group=side?rows.filter(r=>r.side===side):rows
  const counts={Unsent:0,Sent:0,Opened:0,Submitted:0,Disabled:0,Archived:0}
  for(const r of group)counts[state(r)]++
  $('#stats').replaceChildren()
  for(const [label,value] of Object.entries(counts)){
    const filter=button('',()=>{
      $('#status').value=$('#status').value===label?'Current invitations':label
      statusChanged()
      $('#stats .'+label).focus()
    })
    filter.className=label
    filter.setAttribute('aria-pressed',String($('#status').value===label))
    const n=document.createElement('strong')
    n.textContent=value
    filter.append(n,label)
    $('#stats').append(filter)
  }
  const enabled=group.filter(r=>!r.disabled&&!r.archived_at)
  const places=enabled.reduce((s,r)=>s+r.max,0)
  $('#capacity').textContent=places+(places===1?' guest place':' guest places')+' across '+enabled.length+(enabled.length===1?' enabled invitation':' enabled invitations')
  const archived=$('#status').value==='Archived'
  for(const id of ['#add','#import','#export'])$(id).hidden=archived
  const body=$('tbody'),query=$('[type=search]').value.trim().toLowerCase()
  body.replaceChildren()
  const days=Number($('#followup').value),now=Date.now()
  const candidates=days?followUps(group,days,now):group
  visible=candidates.filter(r=>{
    if($('#status').selectedIndex ? state(r)!==$('#status').value : r.archived_at)return false
    return (r.display+' '+r.household).toLowerCase().includes(query)
  })
  $('#matches').hidden=!days
  $('#matches').textContent=days?visible.length+(visible.length===1?' household':' households')+' awaiting details for '+days+'+ days · Oldest first · No automatic reminders':''
  $('#export').textContent=side||days||query||$('#status').selectedIndex?'Export matches':'Export CSV'
  $('#export').disabled=!visible.length
  for(const r of visible){
    const tr=body.insertRow()
    const badge=document.createElement('span')
    badge.textContent=badge.className=state(r)
    for(const v of [r.archived_at?r.household:button(r.household,()=>openEdit(r)),r.display,r.max,r.lang,badge])tr.insertCell().append(v)
    const affiliation=document.createElement('small')
    affiliation.textContent=sideLabels.get(r.side)
    tr.cells[0].append(affiliation)
    for(const [label,time] of [['Sent',r.sent_at],['Opened',r.opened_at],['Submitted',r.submitted_at],['Archived',r.archived_at]]){
      if(!time)continue
      const stamp=document.createElement('small')
      stamp.textContent=label+' '+new Date(time).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
      tr.cells[4].append(stamp)
    }
    if(days){
      const age=document.createElement('small')
      age.className='waiting'
      age.textContent=waitingDays(r,now)+' days since '+(r.sent_at?'sent':'first open')
      tr.cells[4].append(age)
    }
    if(r.submitted){
      const response=document.createElement('a')
      response.href='/admin/guests/#invite:'+r.id
      response.textContent='View response'
      tr.cells[4].append(response)
    }
    const view=tr.insertCell()
    if(r.disabled||r.archived_at)view.textContent='—'
    else{
      for(const mode of ['envelope','form']){
        const a=document.createElement('a')
        a.textContent=mode==='envelope'?'Envelope':r.submitted?'Confirmation':'Form'
        a.href=link(r)+'?preview='+mode
        a.target='_blank'
        a.rel='noopener noreferrer'
        a.setAttribute('aria-label','Preview '+a.textContent+' for '+r.household+' in a new tab')
        view.append(a)
      }
    }
    const actions=tr.insertCell()
    if(r.archived_at){
      actions.append(button('Restore',()=>toggleArchive(r)))
      continue
    }
    if(!r.disabled){
      actions.append(button('Copy link',()=>copy(r)))
      if(!r.submitted)actions.append(button('Copy message',()=>copy(r,true)))
      if(!r.submitted)actions.append(button(r.sent_at?'Undo sent':'Mark sent',e=>toggleSent(r,e.currentTarget)))
    }
    actions.append(button('Regenerate link',()=>replaceLink(r)),button('Archive',()=>toggleArchive(r)))
  }
  if(!body.children.length){
    const cell=body.insertRow().insertCell()
    cell.colSpan=7
    cell.textContent=archived&&!counts.Archived?'No archived households.':rows.length?'No matching households.':'Add your first household or import a CSV.'
  }
}
async function load(){
  $('#load').textContent='Loading invitations…'
  const controls=['#add','#refresh','#import','#export']
  controls.forEach(id=>$(id).disabled=true)
  rows=[]
  visible=[]
  $('#matches').hidden=true
  $('tbody').replaceChildren()
  $('#stats').replaceChildren()
  $('#capacity').textContent=''
  try{
    rows=(await request()).invitations
    controls.forEach(id=>$(id).disabled=false)
    draw()
    $('#load').textContent=''
  }catch{
    $('#load').textContent='Could not load invitations. Check your sign-in and refresh.'
    $('#refresh').disabled=false
  }
}
function openEdit(row){
  active=row
  form.reset()
  $('#edit [role=alert]').textContent=''
  $('#edit h2').textContent=row?'Edit household':'Add household'
  for(const field of ['household','display','max','lang','notes'])form.elements[field].value=row?.[field]??({max:1,lang:'EN'}[field]||'')
  form.elements.side.value=row?.side??(side||'Unassigned')
  form.elements.disabled.checked=!!row?.disabled
  edit.showModal()
}
async function save(dialog,method,data){
  const submit=dialog.querySelector('.primary')
  submit.disabled=true
  dialog.querySelector('.cancel').disabled=true
  dialog.oncancel=e=>e.preventDefault()
  try{
    await request(method,data)
    dialog.close()
    const messages={archive:'Household archived. Restore it from Archived.',restore:'Household restored.',regenerate:'Link replaced. The previous link no longer works.'}
    notify(messages[data.action]||(method==='PATCH'?'Invitation updated.':'Households added: '+data.invitations.length))
    await load()
  }catch(e){dialog.querySelector('[role=alert]').textContent=e.message}
  finally{
    dialog.oncancel=null
    submit.disabled=false
    dialog.querySelector('.cancel').disabled=false
  }
}
form.onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  values.max=Number(values.max)
  values.disabled=!!values.disabled
  if(active)save(edit,'PATCH',{...values,id:active.id,revision:active.revision})
  else save(edit,'POST',{invitations:[values]})
}
$('#add').onclick=()=>openEdit()
$('#refresh').onclick=load
document.querySelectorAll('.cancel').forEach(el=>el.onclick=()=>el.closest('dialog').close())
$('[type=search]').oninput=draw
$('#status').onchange=statusChanged
$('#followup').onchange=()=>{
  if(Number($('#followup').value)&&!['Sent','Opened'].includes($('#status').value))$('#status').selectedIndex=0
  draw()
}
function download(template){
  const data=template?[['Chen','Jamie',1,'EN','','Bride'],['Vega','Familia Vega',4,'ES','','Both']]:
    visible.map(r=>[r.household,r.display,r.max,r.lang,r.notes,state(r),r.disabled?'':link(r),r.sent_at,r.opened_at,r.submitted_at,r.side])
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([encode(data,template)],{type:'text/csv;charset=utf-8'}))
  a.download=template?'households-template.csv':'invitations.csv'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('#export').onclick=()=>download(false)
$('#template').onclick=()=>download(true)
$('#import').onclick=()=>{
  file.value=''
  $('pre').textContent=$('#csv [role=alert]').textContent=''
  confirmImport.disabled=true
  confirmImport.textContent='Import'
  csv.showModal()
}
file.onchange=async()=>{
  confirmImport.disabled=true
  batch=[]
  $('#csv [role=alert]').textContent=$('pre').textContent=''
  const selected=file.files[0]
  if(!selected)return
  try{
    if(selected.size>900000)throw Error('Choose a CSV under 900 KB.')
    const text=await selected.text()
    if(selected!==file.files[0])return
    const result=preview(text,rows)
    batch=result.batch
    $('pre').textContent=result.report.join('\n')
    confirmImport.disabled=!batch.length
    confirmImport.textContent='Import '+batch.length
  }catch(e){$('#csv [role=alert]').textContent=e.message}
}
confirmImport.onclick=()=>save(csv,'POST',{invitations:batch})
load()
