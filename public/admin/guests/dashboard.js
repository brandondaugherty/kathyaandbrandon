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
function render(){
 container.replaceChildren();const query=search.value.trim().toLocaleLowerCase();
 const selected=location.hash.slice(1)
 let filtered
 if(selected.startsWith('invite:')){
  filtered=rows.filter(r=>r.id===selected)
  if(filtered.length)filter.value=archived(filtered[0])?'archived':'current'
  status.textContent=filtered.length?'Showing the selected invitation. ':'No response found. '
  const all=add(status,'a','View all '+filter.value+' responses')
  all.href='#'
 }else{
  const group=rows.filter(r=>archived(r)===(filter.value==='archived'))
  filtered=group.filter(r=>Object.values(r).some(v=>String(v).toLocaleLowerCase().includes(query)))
  const count=group.length
  const total=`${count} ${filter.value} response${count===1?'':'s'}`
  status.textContent=count?(query?`Showing ${filtered.length} of ${total}`:total):`No ${filter.value} responses.`
 }
 for(const row of filtered){
  const card=add(container,'article','')
  if(row.response_archived_at)add(card,'p','Response archived '+new Date(row.response_archived_at).toLocaleString(),'received')
  if(row.archived_at){
   const hint=add(card,'p','Archived invitation. Restore the household first in ','received')
   add(hint,'a','Manage invitations').href='/admin/invitations/'
  }
  if(row.household_name)add(card,'p',row.household_name,'value')
  add(card,'h2',row.fullName);add(card,'p',row.email)
  if(row.side)add(card,'p','Side · '+row.side,'received')
  add(card,'p','Received '+new Date(row.created_at).toLocaleString(), 'received');
  if(row.edited_at)add(card,'p','Edited by an organizer '+new Date(row.edited_at).toLocaleString(),'received')
  if(!archived(row))add(card,'button','Edit response').onclick=()=>openEditor(row)
  if(!row.archived_at)add(card,'button',row.response_archived_at?'Restore response':'Archive response').onclick=()=>openArchive(row)
  const fields=[['Household members',row.members],['Mailing address',[row.street,row.apartment,[row.city,row.region,row.postal].filter(Boolean).join(', '),row.country].filter(Boolean).join('\n')],['Dietary needs / allergies',row.diet],['Other notes',row.other]];
  for(const [label,value] of fields){add(card,'h3',label);add(card,'p',value||'None provided','value');}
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
 }catch{container.replaceChildren();rows=[];status.textContent='Responses could not be loaded. Refresh the page to sign in again, or try again in a moment.'}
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
