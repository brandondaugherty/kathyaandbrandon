import {test} from 'node:test';import assert from 'node:assert/strict';import worker,{validate,csv,authorize} from '../src/worker.js';
const record={id:crypto.randomUUID(),fullName:'Test Guest',email:'test@example.com',country:'US',street:'123 Test St',city:'Test City'};
const reply={...record,invitation:record.id,guests:[]};
const req=(data=reply,origin='https://wedding.example')=>new Request('https://wedding.example/api/households',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
test('validates required fields and length limits',()=>{assert.equal(validate(record).fullName,'Test Guest');for(const change of [{fullName:''},{email:'bad'},{diet:'x'.repeat(1501)},{country:42},{id:'invalid'}])assert.throws(()=>validate({...record,...change}));});
test('fails closed for admin pages and API without authentication',async()=>{for(const path of ['/admin/guests/','/admin/api/guests','/admin/api/export','/%61dmin/api/guests']){const response=await worker.fetch(new Request('https://wedding.example'+path),{ASSETS:{fetch(){throw Error('Must not reach assets');}}});assert.equal(response.status,403);}});
test('rejects cross-origin submissions and missing database',async()=>{assert.equal((await worker.fetch(req(record,'https://other.example'),{})).status,403);assert.equal((await worker.fetch(req(),{})).status,503);});
test('checks the invitation during the insert and handles database errors',async()=>{const saved=new Map();const env={DB:{prepare(sql){assert.match(sql,/disabled=0 AND max_guests>=/);assert.match(sql,/ON CONFLICT\(id\) DO NOTHING/);return{bind(...values){return{async run(){saved.set(values.at(-2),values);return {meta:{changes:1}};}}}}}}};for(let i=0;i<2;i++){const result=await worker.fetch(req(),env);assert.equal(result.status,201);assert.equal((await result.json()).saved,true);}assert.equal(saved.size,1);assert.equal((await worker.fetch(req(),{DB:{prepare(){throw Error('offline');}}})).status,503);});
test('blocks oversized and malformed requests',async()=>{const env={DB:{}};assert.equal((await worker.fetch(req({...record,other:'x'.repeat(65000)}),env)).status,413);assert.equal((await worker.fetch(req({...reply,email:'bad'}),env)).status,400);});
test('CSV neutralizes formula injection and quotes fields',()=>{const output=csv([{fullName:' =SUM(A1)',other:'A "quote"\nand newline'}]);assert.ok(output.includes("' =SUM(A1)"));assert.ok(output.includes('A ""quote""\nand newline'));});
test('verifies real JWT signature, audience, email and expiration',async()=>{
 const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);const jwk=await crypto.subtle.exportKey('jwk',keys.publicKey);jwk.kid='test-key';
 const env={ACCESS_ISSUER:'https://test-team.cloudflareaccess.com',ACCESS_AUD:'audience'};
 const fetcher=async()=>Response.json({keys:[jwk]});
 async function token(change={}){const head=Buffer.from(JSON.stringify({alg:'RS256',kid:'test-key'})).toString('base64url');const payload=Buffer.from(JSON.stringify({iss:env.ACCESS_ISSUER,aud:[env.ACCESS_AUD],iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+300,email:'signaturre@gmail.com',...change})).toString('base64url');const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(head+'.'+payload));return head+'.'+payload+'.'+Buffer.from(sig).toString('base64url');}
 const request=t=>new Request('https://wedding.example/admin/api/guests',{headers:{'Cf-Access-Jwt-Assertion':t}});
 assert.equal(await authorize(request(await token()),env,fetcher),true);
 assert.equal(await authorize(request(await token({email:'SIGNATURRE@GMAIL.COM'})),env,fetcher),true);
 for(const email of [undefined,null,'','signaturre+guest@gmail.com','signaturre@gmail.com.example'])assert.equal(await authorize(request(await token({email})),env,fetcher),false);
 for(const c of [{exp:1},{aud:['other']},{email:'stranger@example.com'},{iss:'https://evil.example'},{nbf:Date.now()}])assert.equal(await authorize(request(await token(c)),env,fetcher),false);
 const t=await token();const parts=t.split('.');parts[2]=(parts[2][0]==='A'?'B':'A')+parts[2].slice(1);assert.equal(await authorize(request(parts.join('.')),env,fetcher),false);
});
