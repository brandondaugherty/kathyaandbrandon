import {invitations,invitationPage,previewRewriter} from "./invitations.js"
const limits = {fullName:120,email:254,members:12000,country:100,street:200,apartment:120,city:100,region:100,postal:24,diet:1500,other:1500};
const required = ['fullName','email','country','street','city'];
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (data,status=200)=>Response.json(data,{status,headers});
let keyCache;
// SHA-256 of each organizer's lowercase email, base64 encoded. These are
// identifiers only. Access must still sign the identity for this application.
const organizerEmails = new Set([
  'Ei2fiS6DyNv9TTUVQmLjjjXGJ7Bk24BOlFDDJiSlix4=',
  'jiNzPu8U2FAjjAOCnqGPpucb4hLZtQW9CSyVTk5XtkI='
]);
const decode = value => Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export async function authorize(request,env,fetcher=fetch) {
  try {
    const issuer=env.ACCESS_ISSUER;
    if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer||'') || !env.ACCESS_AUD) return false;
    const token=request.headers.get('Cf-Access-Jwt-Assertion');
    if(!token || token.length>16384) return false;
    const parts=token.split('.'); if(parts.length!==3)return false;
    const head=JSON.parse(new TextDecoder().decode(decode(parts[0])));
    const claims=JSON.parse(new TextDecoder().decode(decode(parts[1])));
    const now=Math.floor(Date.now()/1000);
    if(head.alg!=='RS256'||!head.kid||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD)||typeof claims.exp!=='number'||claims.exp<=now||typeof claims.iat!=='number'||claims.iat>now+30||(claims.nbf!==undefined&&(typeof claims.nbf!=='number'||claims.nbf>now+30))||typeof claims.email!=='string')return false;
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(claims.email.toLowerCase()));
    if(!organizerEmails.has(btoa(String.fromCharCode(...new Uint8Array(digest)))))return false;
    if(!keyCache||keyCache.issuer!==issuer||keyCache.until<Date.now()) {
      const response=await fetcher(issuer+'/cdn-cgi/access/certs',{signal:AbortSignal.timeout(5000)});
      if(!response.ok)return false;
      keyCache={issuer,until:Date.now()+300000,keys:(await response.json()).keys};
    }
    const jwk=keyCache.keys.find(k=>k.kid===head.kid&&k.kty==='RSA'); if(!jwk)return false;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  }catch{return false;}
}
export function validate(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Invalid submission');
  if(!/^[a-f0-9-]{36}$/i.test(data.id||''))throw new Error('Invalid submission ID');
  return {id:data.id,...responseFields(data)};
}
function responseFields(data){
  const clean={};
  for(const [key,max] of Object.entries(limits)){
    if(data[key]!==undefined&&typeof data[key]!=='string')throw new Error('Invalid field');
    clean[key]=(data[key]||'').trim();
    if(clean[key].length>max || (required.includes(key)&&!clean[key]))throw new Error('Check required fields and lengths');
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email))throw new Error('Invalid email');
  clean.email=clean.email.toLowerCase();
  return clean;
}
// Bound JSON input even when the request has no Content-Length.
async function readResponseBody(request){
  const reader=request.body?.getReader();
  if(!reader)return json({error:'Missing body'},400);
  let size=0;
  const chunks=[];
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.length;
    if(size>64000){await reader.cancel();return json({error:'Submission too large'},413);}
    chunks.push(value);
  }
  return new Blob(chunks).text();
}

async function setResponseArchive(db,id,revision,action){
  const archive=Number(action==='archive');
  // A household archive takes precedence. Keep the response's own state on restore.
  const result=await db.prepare(`UPDATE households SET
    response_archived_at=CASE WHEN ? THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') END,
    revision=revision+1
    WHERE id=? AND revision=? AND (response_archived_at IS NULL)=?
    AND (id NOT LIKE 'invite:%' OR EXISTS (
      SELECT 1 FROM invitations i WHERE i.id=substr(households.id,8) AND i.archived_at IS NULL
    ))`).bind(archive,id,revision,archive).run();
  if(!result.meta.changes)return json({error:'The response or invitation changed. Close this window and refresh responses.'},409);
  return json({saved:true});
}

async function editResponse(request,db){
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return json({error:'JSON required'},415);
  if(!db)return json({error:'Database not configured'},503);
  const body=await readResponseBody(request);
  if(body instanceof Response)return body;
  const keys=Object.keys(limits);
  let id,revision,values,count;
  try{
    const data=JSON.parse(body);
    id=data.id;
    revision=data.revision;
    if(typeof id!=='string'||!id||!Number.isSafeInteger(revision))throw Error();
    if(data.action!==undefined){
      if(!['archive','restore'].includes(data.action))return json({error:'Invalid response action'},400);
      return setResponseArchive(db,id,revision,data.action);
    }
    if(keys.some(key=>typeof data[key]!=='string'||data[key].includes('\0')))throw Error();
    values=responseFields(data);
    if(id.startsWith('invite:')){
      const names=values.members.split(/\r\n?|\n/).map(s=>s.trim()).filter(Boolean);
      if(names.some(n=>n.length>120))return json({error:'Use at most 120 characters per additional guest.'},400);
      values.members=names.join('\n');
      count=1+names.length;
    }
  }catch{return json({error:'Check all required fields, lengths and email address.'},400);}
  // Check the current limit and archive status in the same write as the revision.
  // Older standalone responses have no associated invitation.
  const result=await db.prepare(`UPDATE households SET ${keys.map(k=>k+'=?').join(',')},
    revision=revision+1,edited_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
    WHERE id=? AND revision=? AND response_archived_at IS NULL AND (id NOT LIKE 'invite:%' OR EXISTS (
      SELECT 1 FROM invitations i WHERE i.id=substr(households.id,8)
      AND i.archived_at IS NULL AND i.max_guests>=?
    ))`).bind(...keys.map(k=>values[k]),id,revision,count??1).run();
  if(!result.meta.changes)return json({error:'The response or invitation changed. Copy your edits, then close and refresh to check the latest details and guest limit.'},409);
  return json({saved:true});
}

export function csv(rows){
  const columns=['created_at','household_name',...Object.keys(limits),'side'];
  const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
  return '\uFEFF'+[columns,...rows.map(r=>columns.map(k=>r[k]))].map(row=>row.map(cell).join(',')).join('\r\n');
}
async function route(request,env){
  const url=new URL(request.url);
  let path;try{path=decodeURIComponent(url.pathname).toLowerCase();}catch{return json({error:'Invalid URL'},400);}
  if(path.startsWith('/i/'))return invitationPage(request,env);
  if(path==='/details'||path.startsWith('/details/'))return new Response('Not found',{status:404,headers});
  if(path==='/admin'||path==='/admin/')return Response.redirect(url.origin+'/admin/guests/',302);
  if(path.startsWith('/admin/')){
    if(!await authorize(request,env))return new Response('Sign in through the protected dashboard address. Access is restricted to the wedding organizers.',{status:403,headers});
    if(path==='/admin/details')return Response.redirect(url.origin+'/admin/details/'+url.search,302);
    if(path==="/admin/api/invitations")return invitations(request,env.DB,json);
    if(path==='/admin/api/guests' && request.method==='PATCH')return editResponse(request,env.DB);
    if(request.method!=='GET')return json({error:'Method not allowed'},405);
    if(path.startsWith('/admin/api/')){
      if(!env.DB)return json({error:'Database not configured'},503);
      if(path!=='/admin/api/guests'&&path!=='/admin/api/export')return json({error:'Not found'},404);
      const result=await env.DB.prepare(`SELECT h.*,i.archived_at,i.max_guests,i.side FROM households h
        LEFT JOIN invitations i ON i.id=substr(h.id,8) AND h.id LIKE 'invite:%'
        ORDER BY h.created_at DESC`).all();
      if(path.endsWith('/export'))return new Response(csv(result.results.filter(row=>!row.archived_at&&!row.response_archived_at)),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="wedding-households.csv"'}});
      return json({households:result.results});
    }
    const response=await env.ASSETS.fetch(request);
    const out=new Response(response.body,response);Object.entries(headers).forEach(([k,v])=>out.headers.set(k,v));out.headers.set('X-Robots-Tag','noindex, nofollow');return out;
  }
  if(path==='/api/households'){
    if(request.method!=='POST')return json({error:'Method not allowed'},405);
    if(request.headers.get('Origin')!==url.origin)return json({error:'Invalid origin'},403);
    if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON required'},415);
    if(!env.DB)return json({error:'Submissions are not available yet. Please try again later.'},503);
    const body=await readResponseBody(request);
    if(body instanceof Response)return body;
    let record,id,count;
    try {
      const data=JSON.parse(body);
      id=data.invitation;
      if(data.website || data.members!==undefined || !Array.isArray(data.guests) ||
         data.guests.length>98 || data.guests.some(name=>typeof name!=='string'||!name.trim()||name.length>120||/[\r\n\0]/.test(name)))throw Error();
      count=1+data.guests.length;
      record=validate({...data,id,members:data.guests.map(name=>name.trim()).join('\n')});
    }catch{return json({error:'Please check your details and invitation.'},400);}
    const keys=Object.keys(record).filter(k=>k!=='id');
    // Evaluate permission and capacity at write time, even if the form was already open.
    const result=await env.DB.prepare(`INSERT INTO households (id,household_name,${keys.join(',')})
      SELECT 'invite:'||id,household,${keys.map(()=>'?').join(',')} FROM invitations
      WHERE COALESCE(link_token,id)=? AND archived_at IS NULL AND disabled=0 AND max_guests>=? ON CONFLICT(id) DO NOTHING`)
      .bind(...keys.map(k=>record[k]),id,count).run();
    if(result.meta.changes)return json({saved:true},201);
    const prior=await env.DB.prepare("SELECT 1 FROM invitations i JOIN households h ON h.id='invite:'||i.id WHERE COALESCE(i.link_token,i.id)=? AND i.archived_at IS NULL AND i.disabled=0 AND i.max_guests>=?").bind(id,count).first();
    return prior?json({saved:true}):json({error:'Check your invitation with Kathya or Brandon.'},403);
  }
  if(path.startsWith('/api/'))return json({error:'Not found'},404);
  if((path==='/'||path==='/index.html')&&request.method==='GET'){
    const page=await env.ASSETS.fetch(request);
    if(page.status!==200)return page;
    const response=previewRewriter(url.origin).transform(page);
    response.headers.delete('etag');
    return response;
  }
  return env.ASSETS.fetch(request);
}
export default {async fetch(request,env){try{return await route(request,env);}catch{return json({error:'Unable to complete this request. Please try again.'},503);}}};
