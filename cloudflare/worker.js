// Cloudflare Pages advanced mode. Não usa localhost nem credenciais.
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url),path=url.pathname;
  if(path.startsWith('/api/')||path==='/health'||path==='/openapi.json'){
   if(request.method!=='GET')return json({error:{code:'METHOD_NOT_ALLOWED',message:'Use GET para consultar os dados.'}},405);
   if(path==='/health')return json({status:'ok',service:'empreendedorismo-feminino-bahia-api',version:'1.1.0',hosting:'cloudflare-pages'});
   if(path==='/openapi.json')return env.ASSETS.fetch(new Request(new URL('/contrato.json',url)));
   if(path!=='/api/v1/observacoes')return json({error:{code:'NOT_FOUND',message:'Endpoint não encontrado.'}},404);
   try{
    // O asset é parte da implantação atual; nova publicação substitui a versão.
    const source=await env.ASSETS.fetch(new Request(new URL('/dados.json',url)));
    if(!source.ok)throw new Error('dataset unavailable');
    const headers=new Headers(source.headers);
    headers.set('Content-Type','application/json; charset=utf-8');
    headers.set('Cache-Control','no-store');
    headers.set('X-Content-Type-Options','nosniff');
    headers.set('X-Consulta-Em',new Date().toISOString());
    return new Response(source.body,{status:200,headers});
   }catch{return json({error:{code:'SOURCE_UNAVAILABLE',message:'Não foi possível consultar a base publicada.'}},503);}
  }
  const response=await env.ASSETS.fetch(request);
  const headers=new Headers(response.headers);
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  return new Response(response.body,{status:response.status,headers});
 }
};
