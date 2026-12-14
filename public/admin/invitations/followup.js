// Use elapsed days, independent of time zones and daylight saving changes.
export function waitingDays(row,now=Date.now()){
  if(row.archived_at||row.disabled||row.submitted||row.submitted_at)return null
  const start=Date.parse(row.sent_at||row.opened_at)
  if(!Number.isFinite(start)||start>now)return null
  return Math.floor((now-start)/86400000)
}

export function followUps(rows,days,now=Date.now()){
  return rows.filter(row=>waitingDays(row,now)>=days)
    .sort((a,b)=>Date.parse(a.sent_at||a.opened_at)-Date.parse(b.sent_at||b.opened_at))
}
