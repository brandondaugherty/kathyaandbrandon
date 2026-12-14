const columns=['household_name','display_name','max_guests','language','notes']
const legacy=[...columns,'status','invitation_link']
const exported=[...legacy,'sent_at','opened_at','submitted_at']
const templateColumns=[...columns,'side']
const exportColumns=[...exported,'side']
const sides=['Bride','Groom','Both','Unassigned']
export function encode(rows, template=false) {
  const header=template ? templateColumns : exportColumns
  const cell=value=>'"'+String(value??"").replace(/^\s*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
  return '\uFEFF'+[header,...rows].map(row=>header.map((_,i)=>cell(row[i])).join(',')).join('\r\n')
}

// Preserve quoted commas, doubled quotes, and line breaks in notes.
function parse(text) {
  const records=[]
  let row=[], value='', quoted=false, closed=false
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){
      if(c!=='"')value+=c
      else if(text[i+1]==='"'){value+='"';i++}
      else{quoted=false;closed=true}
    }else if(c===','||c==='\n'){
      row.push(value.trim());value='';closed=false
      if(c==='\n'){
        if(row.some(Boolean))records.push(row)
        row=[]
      }
    }else if(closed||c==='"'&&value)throw Error('Unexpected text near a quote. Check the CSV formatting.')
    else if(c==='"')quoted=true
    else value+=c
  }
  if(quoted)throw Error('Missing closing quote.')
  return records
}

export function preview(text,existing) {
  const [header,...records]=parse(text)
  if(!header||![columns,legacy,exported,templateColumns,exportColumns].some(schema=>
    schema.length===header.length && schema.every((c,i)=>c===header[i])
  ))throw Error('Use the columns in the template.')
  if(!records.length||records.length>500)throw Error('Choose a CSV with 1–500 households.')
  const key=name=>name.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase()
  const names=new Set(existing.map(r=>key(r.household)))
  const batch=[],report=[]
  const sideIndex=header.indexOf('side'),statusIndex=header.indexOf('status')
  for(const [i,record] of records.entries()){
    const [household,display,count,language,notes='']=record
    const status=record[statusIndex]
    const side=sides.find(s=>s.toLowerCase()===(record[sideIndex]||'Unassigned').toLowerCase())
    const max=Number(count),lang=language?.toUpperCase()
    const invalid=record.length!==header.length||!household||!display||household.length>60||
      display.length>36||!/^\d+$/.test(count)||max<1||max>99||!['EN','ES'].includes(lang)||
      notes.length>1000||!side||(statusIndex>=0&&!['Disabled','Active','Unsent','Sent','Opened','Submitted'].includes(status))
    if(invalid||names.has(key(household))){
      report.push('Skipped row '+(i+2)+' · '+(invalid?'Invalid details':'Duplicate household')+' · '+household)
      continue
    }
    names.add(key(household))
    batch.push({household,display,max,lang,notes,side,disabled:status==='Disabled'})
    report.push(household+' · '+display+' · '+max+' · '+lang+' · '+side+(status==='Disabled'?' · Disabled':''))
  }
  return {batch,report}
}
