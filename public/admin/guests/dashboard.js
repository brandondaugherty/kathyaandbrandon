(()=>{
const container=document.getElementById('households'),status=document.getElementById('status'),search=document.getElementById('search'),refresh=document.getElementById('refresh');let rows=[];
function add(parent,tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;parent.append(el);return el;}
const editor=document.getElementById('editor'),form=editor.querySelector('form')
const error=editor.querySelector('[role=alert]'),members=form.elements.members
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
  const response=await fetch('/admin/api/guests',{
   method:'PATCH',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...data,id:editing.id,revision:editing.revision}),
   signal:AbortSignal.timeout(20000)
  })
  const result=await response.json()
  if(!response.ok||!result.saved){
   error.textContent=result.error||'Could not save. Check your sign-in and try again.'
   return
  }
  editor.close()
  await load()
  if(!refresh.disabled&&rows.length)status.prepend('Changes saved. ')
 }catch{error.textContent='Could not confirm the save. Copy your edits before refreshing.'}
 finally{
  for(const el of form.elements)el.disabled=false
  form.removeAttribute('aria-busy')
 }
}
function render(){
 container.replaceChildren();const query=search.value.trim().toLocaleLowerCase();
 const selected=location.hash.slice(1)
 const current=rows.filter(r=>!r.archived_at)
 const filtered=selected.startsWith('invite:')?rows.filter(r=>r.id===selected):current.filter(r=>Object.values(r).some(v=>String(v).toLocaleLowerCase().includes(query)));
 status.textContent=current.length?`${filtered.length} of ${current.length} households shown`:'No household responses yet.';
 if(selected.startsWith('invite:')){
  status.textContent=filtered.length?'Showing the selected invitation. ':'No response found. '
  const all=add(status,'a','View all responses')
  all.href='#'
 }
 for(const row of filtered){
  const card=add(container,'article','');if(row.archived_at)add(card,'p','Archived invitation','received');if(row.household_name)add(card,'p',row.household_name,'value');add(card,'h2',row.fullName);add(card,'p',row.email);
  if(row.side)add(card,'p','Side · '+row.side,'received')
  add(card,'p','Received '+new Date(row.created_at).toLocaleString(), 'received');
  if(row.edited_at)add(card,'p','Edited by an organizer '+new Date(row.edited_at).toLocaleString(),'received')
  if(!row.archived_at)add(card,'button','Edit response').onclick=()=>openEditor(row)
  const fields=[['Household members',row.members],['Mailing address',[row.street,row.apartment,[row.city,row.region,row.postal].filter(Boolean).join(', '),row.country].filter(Boolean).join('\n')],['Dietary needs / allergies',row.diet],['Other notes',row.other]];
  for(const [label,value] of fields){add(card,'h3',label);add(card,'p',value||'None provided','value');}
 }
}
async function load(){refresh.disabled=true;status.textContent='Loading responses…';try{const response=await fetch('/admin/api/guests',{cache:'no-store'});if(!response.ok)throw new Error();const data=await response.json();if(!Array.isArray(data.households))throw new Error();rows=data.households;render();}catch{container.replaceChildren();rows=[];status.textContent='Responses could not be loaded. Refresh the page to sign in again, or try again in a moment.';}finally{refresh.disabled=false;}}
window.addEventListener('hashchange',render);
search.addEventListener('input',()=>{
 if(location.hash)history.replaceState(null,'',location.pathname)
 render()
});refresh.addEventListener('click',load);load();
})();
