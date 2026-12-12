(()=>{
const container=document.getElementById('households'),status=document.getElementById('status'),search=document.getElementById('search'),refresh=document.getElementById('refresh');let rows=[];
function add(parent,tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;parent.append(el);return el;}
function render(){
 container.replaceChildren();const query=search.value.trim().toLocaleLowerCase();
 const filtered=rows.filter(r=>Object.values(r).some(v=>String(v).toLocaleLowerCase().includes(query)));
 status.textContent=rows.length?`${filtered.length} of ${rows.length} households shown`:'No household responses yet.';
 for(const row of filtered){
  const card=add(container,'article','');add(card,'h2',row.fullName);add(card,'p',row.email);
  add(card,'p','Received '+new Date(row.created_at).toLocaleString(), 'received');
  const fields=[['Household members',row.members],['Mailing address',[row.street,row.apartment,[row.city,row.region,row.postal].filter(Boolean).join(', '),row.country].filter(Boolean).join('\n')],['Dietary needs / allergies',row.diet],['Other notes',row.other]];
  for(const [label,value] of fields){add(card,'h3',label);add(card,'p',value||'None provided','value');}
 }
}
async function load(){refresh.disabled=true;status.textContent='Loading responses…';try{const response=await fetch('/admin/api/guests',{cache:'no-store'});if(!response.ok)throw new Error();const data=await response.json();if(!Array.isArray(data.households))throw new Error();rows=data.households;render();}catch{container.replaceChildren();rows=[];status.textContent='Responses could not be loaded. Refresh the page to sign in again, or try again in a moment.';}finally{refresh.disabled=false;}}
search.addEventListener('input',render);refresh.addEventListener('click',load);load();
})();
