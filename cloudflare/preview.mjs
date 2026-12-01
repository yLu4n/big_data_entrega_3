// Prévia local do mesmo Worker, sem acesso a serviços da conta.
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import worker from './worker.js';
const root=fileURLToPath(new URL('../output/cloudflare/site/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
const env={ASSETS:{async fetch(req){const url=new URL(req.url);let pathname=decodeURIComponent(url.pathname);if(pathname==='/')pathname='/index.html';const file=path.resolve(root,'.'+pathname);if(!file.startsWith(path.resolve(root)+path.sep))return new Response('Not found',{status:404});try{return new Response(await fs.readFile(file),{headers:{'Content-Type':types[path.extname(file)]||'application/octet-stream'}});}catch{return new Response('Not found',{status:404});}}}};
createServer(async(req,res)=>{try{const r=await worker.fetch(new Request('http://127.0.0.1:8787'+req.url,{method:req.method}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch{res.writeHead(500);res.end('Preview error');}}).listen(8787,'127.0.0.1',()=>console.log('Preview http://127.0.0.1:8787'));
