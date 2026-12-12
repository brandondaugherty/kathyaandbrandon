const limits = {fullName:120,email:254,members:500,country:100,street:200,apartment:120,city:100,region:100,postal:24,diet:1500,other:1500};
const required = ['fullName','email','country','street','city'];
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json = (data,status=200)=>Response.json(data,{status,headers});
let keyCache;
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
    if(head.alg!=='RS256'||!head.kid||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(env.ACCESS_AUD)||typeof claims.exp!=='number'||claims.exp<=now||typeof claims.iat!=='number'||claims.iat>now+30||(claims.nbf!==undefined&&(typeof claims.nbf!=='number'||claims.nbf>now+30))||claims.email?.toLowerCase()!=='signaturre@gmail.com')return false;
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
  const clean={id:data.id};
  for(const [key,max] of Object.entries(limits)){
    if(data[key]!==undefined&&typeof data[key]!=='string')throw new Error('Invalid field');
    clean[key]=(data[key]||'').trim();
    if(clean[key].length>max || (required.includes(key)&&!clean[key]))throw new Error('Check required fields and lengths');
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email))throw new Error('Invalid email');
  clean.email=clean.email.toLowerCase();
  return clean;
}
export function csv(rows){
  const columns=['created_at',...Object.keys(limits)];
  const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
  return '\uFEFF'+[columns,...rows.map(r=>columns.map(k=>r[k]))].map(row=>row.map(cell).join(',')).join('\r\n');
}
async function route(request,env){
  const url=new URL(request.url);
  let path;try{path=decodeURIComponent(url.pathname).toLowerCase();}catch{return json({error:'Invalid URL'},400);}
  if(path==='/admin'||path==='/admin/')return Response.redirect(url.origin+'/admin/guests/',302);
  if(path.startsWith('/admin/')){
    if(!await authorize(request,env))return new Response('Sign in through the protected dashboard address. Access is restricted to the wedding organizers.',{status:403,headers});
    if(request.method!=='GET')return json({error:'Method not allowed'},405);
    if(path.startsWith('/admin/api/')){
      if(!env.DB)return json({error:'Database not configured'},503);
      if(path!=='/admin/api/guests'&&path!=='/admin/api/export')return json({error:'Not found'},404);
      const result=await env.DB.prepare('SELECT * FROM households ORDER BY created_at DESC').all();
      if(path.endsWith('/export'))return new Response(csv(result.results),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="wedding-households.csv"'}});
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
    // Bound the stream before parsing; Content-Length alone is not trustworthy.
    const reader=request.body?.getReader();if(!reader)return json({error:'Missing body'},400);
    let size=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>20000){await reader.cancel();return json({error:'Submission too large'},413);}chunks.push(value);}
    let record;try{const data=JSON.parse(await new Blob(chunks).text());if(data.website)return json({error:'Unable to accept submission'},400);record=validate(data);}catch{return json({error:'Please check your details and try again.'},400);}
    const keys=Object.keys(record);
    await env.DB.prepare(`INSERT INTO households (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')}) ON CONFLICT(id) DO NOTHING`).bind(...Object.values(record)).run();
    return json({saved:true},201);
  }
  if(path.startsWith('/api/'))return json({error:'Not found'},404);
  return env.ASSETS.fetch(request);
}
export default {async fetch(request,env){try{return await route(request,env);}catch{return json({error:'Unable to complete this request. Please try again.'},503);}}};
