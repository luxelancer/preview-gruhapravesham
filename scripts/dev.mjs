import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {Readable} from 'node:stream';
import worker from '../worker/index.js';
import { loadInvitationData, renderEventPage } from './render-event.mjs';
const root=resolve('public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const ASSETS={async fetch(request){
  const pathname = new URL(request.url).pathname;
  if (['/', '/index.html', '/invite.html'].includes(pathname)) {
    const data = await loadInvitationData();
    const template = await readFile(resolve(root,'index.html'), 'utf8');
    const page = renderEventPage(template, data, { share:pathname === '/invite.html' });
    return new Response(page, { headers:{ 'Content-Type':types['.html'], 'Cache-Control':'no-store' } });
  }
  const path=resolve(root,'.'+pathname);
  if(!path.startsWith(root+sep)) return new Response(null,{status:404});
  try{return new Response(await readFile(path),{headers:{'Content-Type':types[extname(path)]||'application/octet-stream'}})}catch{return new Response(null,{status:404})}
}};
const port=Number(process.argv[process.argv.indexOf("--port")+1])||Number(process.env.PORT)||4173;
createServer(async (req,res)=>{
  try{
    const method=req.method;
    const protocol=String(req.headers['x-forwarded-proto']||'http').split(',')[0];
    const origin=req.headers.origin;
    const host=req.headers.host||'localhost';
    const base=origin && new URL(origin).host===host ? origin : protocol+'://'+host;
    const request=new Request(new URL(req.url,base),{method,headers:req.headers,...(['GET','HEAD'].includes(method)?{}:{body:Readable.toWeb(req),duplex:'half'})});
    const reply=await worker.fetch(request,{ASSETS});
    res.writeHead(reply.status,Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  }catch(error){console.error(error);res.writeHead(500).end();}
}).listen(port,'127.0.0.1',()=>console.log('Invitation preview on http://127.0.0.1:'+port));
