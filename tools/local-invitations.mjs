// Offline organizer simulation for development. Never loaded by the deployed Worker.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const issuer='https://invitation-test.cloudflareaccess.com'
const audience='local-invitations'
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.ics':'text/calendar'}
export async function localWorker(persist=false){
  const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify'])
  const jwk=await crypto.subtle.exportKey('jwk',key.publicKey)
  jwk.kid='local'
  const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url')
  async function token(email='signaturre@gmail.com'){
    const iat=Math.floor(Date.now()/1000)
    const input=encode({alg:'RS256',kid:jwk.kid})+'.'+encode({iss:issuer,aud:[audience],email,iat,exp:iat+300})
    const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,Buffer.from(input))
    return input+'.'+Buffer.from(sig).toString('base64url')
  }
  const mf=new Miniflare({...convertV4MiniflareOptions({
    modules:['worker.js','invitations.js','guest-details.js'].map(file=>({type:'ESModule',path:root+'src/'+file})),modulesRoot:root,
    compatibilityDate:'2026-11-30',d1Databases:{DB:'invitation-local-only'},
    bindings:{ACCESS_ISSUER:issuer,ACCESS_AUD:audience},
    outboundService:req=>req.url===issuer+'/cdn-cgi/access/certs'?Response.json({keys:[jwk]}):new Response(null,{status:403}),
    serviceBindings:{ASSETS:async req=>{
      let path=new URL(req.url).pathname
      if(path.endsWith('/'))path+='index.html'
      if(!/^\/(admin\/(guests|invitations|details)\/|assets\/|envelope\/|household\/|index\.html$|save-the-date-\w+\.ics$|fonts\.css$)/.test(path))return new Response(null,{status:404})
      try{return new Response(await readFile(root+'public'+path),{headers:{'Content-Type':mime[extname(path)]}})}
      catch{return new Response(null,{status:404})}
    }}
  }), resourcePersistencePath:persist?root+'.wrangler/invitation-dashboard-review':undefined})
  const db=await mf.getD1Database('DB')
  await db.prepare('CREATE TABLE IF NOT EXISTS local_migrations (file TEXT PRIMARY KEY)').run()
  const migrate=async file=>{
    if(await db.prepare('SELECT 1 FROM local_migrations WHERE file=?').bind(file).first())return
    const sql=await readFile(root+'migrations/'+file,'utf8')
    const statements=sql.split(';').filter(s=>s.trim()).map(s=>db.prepare(s))
    await db.batch([...statements,db.prepare('INSERT INTO local_migrations VALUES (?)').bind(file)])
  }
  await migrate('0001_households.sql')
  return {mf,db,migrate,token}
}

if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {mf,db,migrate,token}=await localWorker(true)
  await migrate('0002_invitations.sql')
  await migrate('0003_invitation_activity.sql')
  await migrate('0004_invitation_links.sql')
  await migrate('0005_invitation_archive.sql')
  await migrate('0006_response_edits.sql')
  await migrate('0007_invitation_side.sql')
  await migrate('0008_response_archive.sql')
  if(!(await db.prepare('SELECT COUNT(*) AS n FROM invitations').first()).n){
    for(const row of [['Rivera','Sofia',1,'EN'],['Torres','Alex & Sam',2,'EN'],['Morales','Familia Morales',4,'ES']]){
      await db.prepare('INSERT INTO invitations(id,household,household_key,display,max_guests,language) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(),row[0],row[0].toLowerCase(),...row.slice(1)).run()
    }
  }
  // Fictional local examples for both follow-up windows. Never modify existing rows.
  for(const [label,days,opened] of [['Sample · Taylor',9,false],['Sample · Luz',16,true]]){
    const id=crypto.randomUUID()
    const sentAt=new Date(Date.now()-days*86400000).toISOString()
    await db.batch([
      db.prepare('INSERT OR IGNORE INTO invitations(id,household,household_key,display,max_guests,language) VALUES (?,?,?,?,?,?)')
        .bind(id,label,label.toLowerCase(),label.split(' · ')[1],1,opened?'ES':'EN'),
      db.prepare('INSERT INTO invitation_activity(invitation_id,sent_at,opened_at) SELECT id,?,? FROM invitations WHERE id=?')
        .bind(sentAt,opened?new Date(Date.now()-86400000).toISOString():null,id)
    ])
  }
  const origin='http://127.0.0.1:4205'
  createServer(async(req,res)=>{
    try{
      if('http://'+req.headers.host!==origin||!req.url.startsWith('/'))return res.writeHead(404).end()
      const headers=new Headers()
      if(req.url.startsWith('/admin/'))headers.set('Cf-Access-Jwt-Assertion',await token())
      for(const name of ['origin','content-type','x-invitation-event'])if(req.headers[name])headers.set(name,req.headers[name])
      const chunks=[]
      for await(const part of req)chunks.push(part)
      const response=await mf.dispatchFetch(origin+req.url,{method:req.method,headers,redirect:'manual',body:chunks.length?Buffer.concat(chunks):undefined})
      if(response.headers.has('location'))res.setHeader('Location',response.headers.get('location'))
      res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'text/plain','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
      res.end(Buffer.from(await response.arrayBuffer()))
    }catch(error){console.error(error);res.writeHead(500).end()}
  }).listen(4205,'127.0.0.1',()=>console.log(origin+'/admin/invitations/'))
}
