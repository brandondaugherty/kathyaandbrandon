// Local design review only. No API handlers, database bindings, or production changes.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml','.ics':'text/calendar'}
const page = await readFile(new URL('../../public/index.html',import.meta.url),'utf8')
const guest = page.replace('action="/api/households"','action="#"')
  .replace('</head>', '<link rel="stylesheet" href="/guest.css"><script defer src="/demo.js"></script><script defer src="/guest.js"></script></head>')
  .replace('<header>', '<nav id="demo"></nav><header>')
  .replace('<div class="stage">','<div class="stage"><div id="recipient"><small></small><em></em></div>')
createServer(async (req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"connect-src 'none'; form-action 'none'; frame-ancestors 'none'")
  if(req.method!=='GET') return res.writeHead(405).end()
  try {
    if(/^\/i\/[\w-]+$/.test(path)) return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(guest)
    let file
    if(path==='/') file='index.html'
    else if(['/demo.js','/dashboard.js','/dashboard.css','/guest.js','/guest.css'].includes(path)) file=path.slice(1)
    else if(/^\/(assets\/|envelope\/|household\/|admin\/guests\/style.css$|fonts.css$|save-the-date-\w+.ics$)/.test(path)) file='../../public'+path
    if(!file || !types[extname(file)]) return res.writeHead(404).end()
    let data=await readFile(new URL(file,import.meta.url))
    // Hold the envelope for review and leave the preview silent.
    if(path==='/envelope/envelope.js') data=data.toString().replace('let quiet = false','let quiet = true').replace('autoTimer=setTimeout(start,6000)','autoTimer=null')
    res.writeHead(200,{'Content-Type':types[extname(file)]}).end(data)
  } catch {res.writeHead(404).end()}
}).listen(4201,'127.0.0.1',()=>console.log('http://127.0.0.1:4201/'))
