import {venue,controls} from './guest-details.js'

// Called only inside the existing Cloudflare Access gate.
const columns = `i.id, COALESCE(i.link_token,i.id) AS token, i.household, i.display,
  i.max_guests AS max, i.language AS lang, i.notes, i.disabled, i.side, i.archived_at, i.revision,
  h.created_at AS submitted_at, a.sent_at, a.opened_at`
const insert = `INSERT INTO invitations
  (id, household, household_key, display, max_guests, language, notes, disabled, side)
  VALUES (?,?,?,?,?,?,?,?,COALESCE(?,'Unassigned'))`

export function fields(row) {
  const text = (value, limit, optional=false) => {
    if (typeof value !== 'string' || value.length > limit || (!optional && !value.trim()) || value.includes('\0')) {
      throw new Error('Invalid invitation field')
    }
    return value.trim()
  }
  const household = text(row.household, 60)
  const key = household.normalize('NFKC').replace(/\s+/g, ' ').toLowerCase()
  if (!Number.isInteger(row.max) || row.max < 1 || row.max > 99 ||
      !['EN','ES'].includes(row.lang) || typeof (row.disabled ?? false) !== 'boolean' ||
      (row.side !== undefined && !['Bride','Groom','Both','Unassigned'].includes(row.side))) {
    throw new Error('Invalid invitation settings')
  }
  return [household, key, text(row.display,36), row.max, row.lang, text(row.notes ?? '',1000,true), Number(row.disabled ?? false), row.side ?? null]
}

export async function invitations(request, db, json) {
  const {method} = request
  if (!db) return json({error:'Database not configured'},503)
  if (method === 'GET') {
    const {results} = await db.prepare(`SELECT ${columns} FROM invitations i
      LEFT JOIN invitation_activity a ON a.invitation_id=i.id
      LEFT JOIN households h ON h.id='invite:'||i.id
      ORDER BY i.created_at DESC, i.rowid DESC`).all()
    return json({invitations:results.map(r=>({...r,disabled:Boolean(r.disabled),submitted:!!r.submitted_at}))})
  }
  if (!['POST','PATCH'].includes(method)) return json({error:'Method not allowed'},405)
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({error:'Invalid origin'},403)
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return json({error:'JSON required'},415)

  const reader = request.body?.getReader()
  if (!reader) return json({error:'Missing body'},400)
  let bytes=0
  const chunks=[]
  for (;;) {
    const {value,done}=await reader.read()
    if (done) break
    bytes+=value.length
    if(bytes>1000000){await reader.cancel();return json({error:'Import a smaller file.'},413)}
    chunks.push(value)
  }
  let rows, values
  try {
    const data=JSON.parse(await new Blob(chunks).text())
    rows=method==='POST' ? data.invitations : [data]
    if(!Array.isArray(rows)||!rows.length||rows.length>500) return json({error:'Add 1–500 households at a time.'},400)
    if(method==='PATCH' && ['regenerate','archive','restore'].includes(data.action)){
      if(typeof data.id!=='string'||!Number.isSafeInteger(data.revision))return json({error:'Missing invitation or revision.'},400)
      if(data.action==='regenerate')return replaceLink(db,data,json)
      return setArchived(db,data,json)
    }
    if(method==='PATCH' && data.action==='sent'){
      if(typeof data.id!=='string'||typeof data.sent!=='boolean')return json({error:'Invalid status'},400)
      return markSent(db,data,json)
    }
    values=rows.map(fields)
  } catch {
    return json({error:'Check the household, display name, language, side and guest limit.'},400)
  }

  try {
    if (method==='PATCH') {
      const {id,revision}=rows[0]
      if(typeof id!=='string'||!Number.isSafeInteger(revision)) return json({error:'Missing invitation or revision.'},400)
      const result=await db.prepare(`UPDATE invitations SET household=?, household_key=?, display=?,
        max_guests=?, language=?, notes=?, disabled=?, side=COALESCE(?,side),
        revision=revision+1 WHERE id=? AND revision=? AND archived_at IS NULL`)
        .bind(...values[0],id,revision).run()
      if(!result.meta.changes) return json({error:'This invitation changed. Close the editor and refresh.'},409)
      return json({saved:true})
    }
    // One transactional batch. A duplicate, even from a concurrent import, rolls back all rows.
    const statement=db.prepare(insert)
    await db.batch(values.map(v=>statement.bind(crypto.randomUUID(),...v)))
    return json({created:values.length},201)
  } catch(error) {
    if(String(error).includes('UNIQUE constraint failed: invitations.household_key')) {
      return json({error:'A household name is already in use. Check archived households or choose a distinct label.'},409)
    }
    throw error
  }
}

async function setArchived(db,{id,revision,action},json){
  const archive=Number(action==='archive')
  const result=await db.prepare(`UPDATE invitations SET
    archived_at=CASE WHEN ? THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') END,
    revision=revision+1 WHERE id=? AND revision=? AND (archived_at IS NULL)=?`)
    .bind(archive,id,revision,archive).run()
  return result.meta.changes ? json({saved:true}) : json({error:'Invitation changed. Refresh and try again.'},409)
}

// Rotate only the guest credential. Activity and responses belong to the stable ID.
async function replaceLink(db,{id,revision},json){
  const result=await db.prepare(`UPDATE invitations SET link_token=?,revision=revision+1
    WHERE id=? AND revision=? AND archived_at IS NULL`).bind(crypto.randomUUID(),id,revision).run()
  return result.meta.changes ? json({saved:true}) : json({error:'Invitation changed. Refresh and try again.'},409)
}

async function markSent(db,{id,sent},json){
  const result=await db.prepare(`INSERT INTO invitation_activity(invitation_id,sent_at)
    SELECT id,CASE WHEN ? THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') END
    FROM invitations WHERE id=? AND archived_at IS NULL AND disabled=0
    ON CONFLICT(invitation_id) DO UPDATE SET sent_at=excluded.sent_at
    WHERE (sent_at IS NULL) != (excluded.sent_at IS NULL)`).bind(Number(sent),id).run()
  return result.meta.changes ? json({saved:true}) : json({error:'Invitation changed. Refresh and try again.'},409)
}

const content=value=>({element(el){el.setAttribute('content',value)}})

export function previewRewriter(origin,imagePath){
  // Keep the private invitation path and query out of shared metadata.
  return new HTMLRewriter()
    .on('meta[property="og:url"]',content(origin+'/'))
    .on('meta[property="og:image"]',{element(el){
      el.setAttribute('content',new URL(imagePath??el.getAttribute('content'),origin).href)
    }})
}

// Existing responses use bare UUIDs. A separate key space makes one response
// per invitation atomic without changing any historical response rows.
export async function invitationPage(request,env){
  const url=new URL(request.url)
  const id=url.pathname.split('/')[2]
  if(request.method==='POST' && /^\/i\/[a-f0-9-]{36}\/opened$/.test(url.pathname)){
    if(request.headers.get('Origin')!==url.origin || url.search || request.headers.get('X-Invitation-Event')!=='open'){
      return new Response(null,{status:403})
    }
    await env.DB.prepare(`INSERT INTO invitation_activity(invitation_id,opened_at)
      SELECT id,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM invitations WHERE COALESCE(link_token,id)=? AND archived_at IS NULL AND disabled=0
      ON CONFLICT(invitation_id) DO UPDATE SET opened_at=excluded.opened_at WHERE opened_at IS NULL`)
      .bind(id).run()
    return new Response(null,{status:204})
  }
  const row=/^\/i\/[a-f0-9-]{36}\/?$/.test(url.pathname) && await env.DB.prepare(
    "SELECT display,language,max_guests, EXISTS(SELECT 1 FROM households WHERE id='invite:'||invitations.id) AS submitted FROM invitations WHERE COALESCE(link_token,id)=? AND archived_at IS NULL AND disabled=0"
  ).bind(id).first()
  const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}
  if(!row)return new Response('This link is unavailable. Please contact Kathya or Brandon.\nEste enlace no está disponible. Escríbele a Kathya o a Brandon.',{status:404,headers})
  const page=await env.ASSETS.fetch(new Request(url.origin+'/'))
  if(!page.ok)throw Error('Invitation template unavailable')
  const text=value=>({element(el){el.setInnerContent(value)}})
  const response=previewRewriter(url.origin,'/assets/save-the-date.jpg')
    .on('head title',text('Kathya & Brandon — A letter for you'))
    .on('meta[name="description"]',content('Save the date for Kathya and Brandon. October 24, 2027 at Seminario 12, Mexico City.'))
    .on('meta[property="og:title"]',content('Kathya & Brandon · Save the date'))
    .on('meta[property="og:image:alt"]',content('Kathya and Brandon’s sealed save-the-date for October 24, 2027 in Mexico City'))
    .on('head',{element(el){el.append('<script src="/household/form.js" defer></script>',{html:true})}})
    .on('.letter-card',{element(el){el.setAttribute('aria-label','Save the date')}})
    .on('#open',{element(el){el.setAttribute('aria-label','Open our save-the-date')}})
    .on('#save',text('Save the date'))
    .on('#welcome',text('We’re gathering our favorite people for a day of love, family, and everything that comes next.'))
    .on('#invitation',text('Formal invitation to follow.'))
    .on('#city',{element(el){el.before(venue,{html:true})}})
    .on('#countdown',{element(el){el.before(controls,{html:true})}})
    .on('#personal-note',{element(el){el.remove()}})
    .on('#recipient em',{element(el){el.setInnerContent(row.display)}})
    .on('#recipient',{element(el){
      el.removeAttribute('hidden')
      el.setAttribute('data-lang-default',row.language.toLowerCase())
      el.setAttribute('data-max',String(row.max_guests))
      el.setAttribute('data-submitted',String(row.submitted))
    }}).transform(page)
  for(const [key,value] of Object.entries(headers))response.headers.set(key,value)
  response.headers.delete('etag')
  return response
}
