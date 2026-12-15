(()=>{
const container=document.getElementById('households'),status=document.getElementById('status'),search=document.getElementById('search'),refresh=document.getElementById('refresh');let rows=[];
function add(parent,tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;parent.append(el);return el;}
const editor=document.getElementById('editor'),form=editor.querySelector('form')
const error=editor.querySelector('[role=alert]'),members=form.elements.members
const filter=document.getElementById('filter'),archive=document.getElementById('archive')
const cancelArchive=document.getElementById('archive-cancel'),confirmArchive=document.getElementById('archive-confirm')
const archived=row=>Boolean(row.archived_at||row.response_archived_at)
cancelArchive.onclick=()=>archive.close()
archive.oncancel=e=>{if(confirmArchive.disabled)e.preventDefault()}
function openArchive(row){
 const restore=Boolean(row.response_archived_at)
 const label=restore?'Restore':'Archive'
 const alert=archive.querySelector('[role=alert]')
 alert.textContent=''
 document.getElementById('archive-title').textContent=label+' the response from '+row.fullName+'?'
 document.getElementById('archive-description').textContent=(restore
   ?'This response will return to Current and the CSV download.'
   :'This hides the response from Current and the CSV download. You can restore it from Archived.')+
   (row.id.startsWith('invite:')?' The invitation link and Submitted status stay the same.':'')
 confirmArchive.textContent=label+' response'
 confirmArchive.onclick=async()=>{
  confirmArchive.disabled=cancelArchive.disabled=true
  alert.textContent=''
  try{
   const result=await saveResponse({id:row.id,revision:row.revision,action:restore?'restore':'archive'})
   if(!result.saved){alert.textContent=result.error||'Could not save. Refresh and try again.';return}
   archive.close()
   await load(restore?'Response restored. ':'Response archived. ')
  }catch{alert.textContent='Could not confirm the change. Refresh responses to check.'}
  finally{confirmArchive.disabled=cancelArchive.disabled=false}
 }
 archive.showModal()
}
async function saveResponse(data){
 const response=await fetch('/admin/api/guests',{
  method:'PATCH',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(20000)
 })
 const result=await response.json()
 return response.ok?result:{error:result.error}
}
let editing
function openEditor(row){
 editing=row
 for(const el of form.elements)if(el.name)el.value=row[el.name]
 document.getElementById('identity').textContent=row.household_name||row.fullName
 document.getElementById('members-label').hidden=row.max_guests===1&&!row.members
 const limit=document.getElementById('limit')
 if(!row.max_guests)limit.textContent='This response predates personalized invitations.'
 else if(row.max_guests===1)limit.textContent='This invitation is now for one person. Clear this field or adjust the invitation limit before saving.'
 else if(row.max_guests===2)limit.textContent='One additional guest is allowed.'
 else limit.textContent='One name per line. Up to '+(row.max_guests-1)+' additional guests.'
 error.textContent=''
 editor.showModal()
 editor.scrollTop=0
}
document.getElementById('cancel').onclick=()=>editor.close()
editor.oncancel=e=>{if(form.hasAttribute('aria-busy'))e.preventDefault()}
editor.onclose=()=>{form.reset();editing=null}
form.onsubmit=async e=>{
 e.preventDefault()
 if(form.hasAttribute('aria-busy'))return
 const data=Object.fromEntries(new FormData(form))
 const names=data.members.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(editing.max_guests && (names.length>=editing.max_guests||names.some(n=>n.length>120))){
  error.textContent='Check the guest limit and use one name per line, up to 120 characters each.'
  members.focus()
  return
 }
 error.textContent=''
 form.setAttribute('aria-busy','true')
 for(const el of form.elements)el.disabled=true
 try{
  const result=await saveResponse({...data,id:editing.id,revision:editing.revision})
  if(!result.saved){
   error.textContent=result.error||'Could not save. Check your sign-in and try again.'
   return
  }
  editor.close()
  await load('Changes saved. ')
 }catch{error.textContent='Could not confirm the save. Copy your edits before refreshing.'}
 finally{
  for(const el of form.elements)el.disabled=false
  form.removeAttribute('aria-busy')
 }
}
const sides=document.getElementById('sides')
const views=document.querySelectorAll('#stats button')
const sideLabels={Bride:'Kathya · Bride',Groom:'Brandon · Groom',Both:'Both',Unassigned:'Unassigned'}
let side=''
for(const [value,label] of [['','All sides'],...Object.entries(sideLabels)]){
 const button=add(sides,'button',label)
 button.value=value
 button.setAttribute('aria-pressed',String(value===side))
 button.onclick=()=>{
  side=value
  filterResponses()
 }
}
for(const button of views)button.onclick=()=>{
 filter.value=button.dataset.view
 filterResponses()
}
function render(){
 container.replaceChildren()
 const query=search.value.trim().toLocaleLowerCase()
 const selected=location.hash.slice(1)
 const direct=selected.startsWith('invite:')
 if(direct){side='';search.value=''}
 const group=side?rows.filter(r=>(r.side||'Unassigned')===side):rows
 const archivedCount=group.filter(archived).length
 let filtered
 if(direct){
  filtered=rows.filter(r=>r.id===selected)
  if(filtered.length)filter.value=archived(filtered[0])?'archived':'current'
  status.textContent=filtered.length?'Showing the selected invitation. ':'No response found. '
  add(status,'a','View all '+filter.value+' responses').href='#'
 }else{
  const matches=group.filter(r=>archived(r)===(filter.value==='archived'))
  filtered=matches.filter(r=>Object.values(r).some(v=>String(v).toLocaleLowerCase().includes(query)))
  const count=matches.length
  const total=count+' '+filter.value+' response'+(count===1?'':'s')
  status.textContent=count?(query?'Showing '+filtered.length+' of '+total:total):'No '+filter.value+' responses.'
 }
 for(const button of sides.children)button.setAttribute('aria-pressed',String(button.value===side))
 for(const button of views){
  button.setAttribute('aria-pressed',String(button.dataset.view===filter.value))
  button.querySelector('strong').textContent=button.dataset.view==='archived'?archivedCount:group.length-archivedCount
 }
 if(!filtered.length){
  const empty=container.insertRow().insertCell()
  empty.colSpan=7
  empty.textContent=direct?'No response found.':query||side?'No matching responses.':filter.value==='archived'?'No archived responses.':'No current responses.'
 }
 for(const row of filtered)renderRow(row)
}
const timestamp=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
function renderRow(row){
 const tr=container.insertRow()
 function cell(label,value){
  const td=tr.insertCell()
  if(label)td.dataset.label=label
  if(value!==undefined){
   td.className=value?'value':'empty'
   td.textContent=value||'—'
  }
  return td
 }
 const household=cell()
 const name=row.household_name||row.fullName
 if(archived(row))add(household,'b',name)
 else add(household,'button',name).onclick=()=>openEditor(row)
 add(household,'small',sideLabels[row.side]||'Unassigned')
 const contact=cell('Contact')
 if(row.household_name)contact.append(row.fullName)
 add(contact,'small',row.email)
 cell('Other members',row.members||'')
 const city=[row.city,row.region,row.postal].filter(Boolean).join(', ')
 cell('Mailing address',[row.street,row.apartment,city,row.country].filter(Boolean).join('\n'))
 const notes=cell('Dietary needs & notes')
 for(const [label,value] of [['Dietary needs',row.diet],['Notes',row.other]]){
  if(!value)continue
  const note=add(notes,'div','','value note')
  add(note,'b',label+' · ')
  note.append(value)
 }
 if(!notes.childElementCount){notes.className='empty';notes.textContent='—'}
 const state=cell()
 const badge=archived(row)?'Archived':'Submitted'
 add(state,'span',badge,badge)
 add(state,'small','Received '+timestamp(row.created_at))
 if(row.edited_at)add(state,'small','Edited '+timestamp(row.edited_at))
 if(row.response_archived_at)add(state,'small','Archived '+timestamp(row.response_archived_at))
 const actions=cell()
 if(row.archived_at){
  actions.append('Archived invitation. Restore the household in ')
  add(actions,'a','Manage invitations').href='/admin/invitations/'
 }else{
  if(!archived(row))add(actions,'button','Edit response').onclick=()=>openEditor(row)
  add(actions,'button',row.response_archived_at?'Restore response':'Archive response').onclick=()=>openArchive(row)
 }
}
async function load(message=''){
 refresh.disabled=true
 status.textContent='Loading responses…'
 try{
  const response=await fetch('/admin/api/guests',{cache:'no-store'})
  if(!response.ok)throw new Error()
  const data=await response.json()
  if(!Array.isArray(data.households))throw new Error()
  rows=data.households
  render()
  if(message)status.prepend(message)
 }catch{
  container.replaceChildren()
  rows=[]
  for(const button of views)button.querySelector('strong').textContent='–'
  status.textContent='Responses could not be loaded. Refresh the page to sign in again, or try again in a moment.'
 }
 finally{refresh.disabled=false}
}
window.addEventListener('hashchange',render);
function filterResponses(){
 if(location.hash)history.replaceState(null,'',location.pathname)
 render()
}
search.addEventListener('input',filterResponses)
filter.addEventListener('change',filterResponses)
refresh.addEventListener('click',()=>load())
load()
})();
