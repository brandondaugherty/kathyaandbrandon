const key = 'kb-invitations-demo-1'
const samples = [
  ['Rivera','Sofia',1,'EN','solo'],
  ['Torres','Alex & Sam',2,'EN','pair'],
  ['Morales','Familia Morales',4,'ES','family'],
  ['Castillo','Isabel',2,'ES','guest'],
  ['Santos','Mateo & Lucia',2,'EN','couple',true],
  ['Bennett','The Bennett Family',4,'EN','group',true]
].map(([household,display,max,lang,id,sent=false])=>({household,display,max,lang,id,sent,notes:''}))
const rows = JSON.parse(localStorage.getItem(key) || 'null') || samples
const save = ()=>localStorage.setItem(key,JSON.stringify(rows))
const $ = s=>document.querySelector(s)
const link = row=>location.origin+'/i/'+row.id
