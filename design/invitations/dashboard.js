const state=r=>r.disabled?'Disabled':r.sent?'Submitted':'Pending'
const edit=$('#edit'), form=$('form'), csv=$('#csv')
let active, timer, batch=[]
function notify(text){
  $('#notice').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('#notice').textContent='',3000)
}
function button(label,action){
  const el=document.createElement('button')
  el.textContent=label
  el.onclick=action
  return el
}
function anchor(label,url){
  const el=document.createElement('a')
  el.textContent=label
  el.href=url
  return el
}
async function copy(text){
  try{await navigator.clipboard.writeText(text);notify('Copied · Preview only')}
  catch{prompt('Copy this preview',text)}
}
function draw(){
  const enabled=rows.filter(r=>!r.disabled)
  const sent=enabled.filter(r=>r.sent).length
  $('#stats').replaceChildren()
  for(const [label,value] of Object.entries({Households:enabled.length,'Invited guests':enabled.reduce((s,r)=>s+r.max,0),Submitted:sent,Pending:enabled.length-sent})){
    const div=document.createElement('div'),n=document.createElement('strong')
    n.textContent=value
    div.append(n,label)
    $('#stats').append(div)
  }
  const body=$('tbody')
  body.replaceChildren()
  for(const r of rows){
    if($('#status').selectedIndex && state(r)!==$('#status').value)continue
    if(!(r.display+' '+r.household).toLowerCase().includes($('[type=search]').value.trim().toLowerCase()))continue
    const tr=body.insertRow()
    const badge=document.createElement('span')
    badge.textContent=badge.className=state(r)
    for(const v of [button(r.household,()=>openEdit(r)),r.display,r.max,r.lang,badge])tr.insertCell().append(v)
    const view=tr.insertCell(),share=tr.insertCell()
    if(!r.disabled){
      view.append(anchor('Envelope',link(r)),' · ',anchor(r.sent?'Thanks':'Form',link(r)+'#form'))
      const greeting=r.lang==='ES'?'¡Tenemos algo especial que compartir contigo!':'We have something special to share with you!'
      share.append(button('Copy link',()=>copy(link(r))),' · ',button('Message',()=>copy(r.display+',\n\n'+greeting+'\n\n'+link(r)+'\n\nCon amor, Kathya & Brandon')))
    }
  }
  if(!body.children.length){const cell=body.insertRow().insertCell();cell.colSpan=7;cell.textContent='No matching households.'}
}
function openEdit(row){
  active=row
  form.reset()
  for(const field of ['household','display','max','lang','notes'])form.elements[field].value=row?.[field]??({max:1,lang:'EN'}[field]||'')
  form.elements.disabled.checked=!!row?.disabled
  edit.showModal()
}
form.onsubmit=e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  values.max=Number(values.max)
  values.disabled=!!values.disabled
  if(!values.household.trim()||!values.display.trim())return alert('Enter a household and a display name.')
  if(active)Object.assign(active,values)
  else rows.unshift({...values,id:crypto.randomUUID()})
  save();edit.close();draw()
}
$('#add').onclick=()=>openEdit()
$('#reset').onclick=()=>{localStorage.removeItem(key);location.reload()}
document.querySelectorAll('.cancel').forEach(el=>el.onclick=()=>el.closest('dialog').close())
$('[type=search]').oninput=draw
$('#status').onchange=draw
function download(template){
  const cells=['household_name','display_name','max_guests','language','notes']
  const data=template?[['Chen','Jamie',1,'EN',''],['Vega','Familia Vega',4,'ES','']]:
    rows.map(r=>[r.household,r.display,r.max,r.lang,r.notes,state(r),r.disabled?'':link(r)])
  if(!template)cells.push('status','preview_link')
  const quote=value=>'"'+String(value).replace(/^\s*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
  const file=[cells,...data].map(row=>row.map(quote).join(',')).join('\r\n')
  const a=anchor('',URL.createObjectURL(new Blob(['\uFEFF'+file],{type:'text/csv'})))
  a.download=template?'households-template.csv':'preview-invitations.csv'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('#export').onclick=()=>download(false)
$('#template').onclick=()=>download(true)
const file=$('[type=file]'), confirmImport=$('#confirm')
$('#import').onclick=()=>{file.value='';$('pre').textContent='';confirmImport.disabled=true;csv.showModal()}
file.onchange=async()=>{
  batch=[];confirmImport.disabled=true
  if(!file.files.length)return
  const lines=(await file.files[0].text()).trim().split(/\r?\n/)
  const parse=line=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.trim().replace(/^"(.*)"$/,'$1').replaceAll('""','"'))
  if(parse(lines.shift()).slice(0,4).join(',')!=='household_name,display_name,max_guests,language'){
    $('pre').textContent='Use the column order in the template.';return
  }
  const names=new Set(rows.map(r=>r.household.trim().toLowerCase()))
  const report=[]
  for(const line of lines.filter(Boolean)){
    const [household,display,count,lang,notes='']=parse(line)
    const max=Number(count)
    if(!household||!display||display.length>36||!Number.isInteger(max)||max<1||max>99||!['EN','ES'].includes(lang)||names.has(household.toLowerCase())){
      report.push('Skipped · Invalid or duplicate · '+line);continue
    }
    names.add(household.toLowerCase())
    batch.push({household,display,max,lang,notes,id:crypto.randomUUID()})
    report.push(display+' · '+max+' · '+lang)
  }
  $('pre').textContent=report.join('\n')
  confirmImport.disabled=!batch.length
  confirmImport.textContent='Import '+batch.length
}
confirmImport.onclick=()=>{rows.unshift(...batch);save();csv.close();draw()}
draw()
