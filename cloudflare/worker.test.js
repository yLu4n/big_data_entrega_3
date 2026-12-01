import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
const request=(path,method='GET')=>new Request('https://demo.pages.dev'+path,{method});
test('API usa asset interno da implantação e retorna no-store',async()=>{
 let requested;const env={ASSETS:{fetch:async r=>{requested=r.url;return new Response('{"data":[],"meta":{"total":0}}');}}};
 const response=await worker.fetch(request('/api/v1/observacoes'),env);
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(requested,'https://demo.pages.dev/dados.json');assert.ok(response.headers.get('x-consulta-em'));
 assert.deepEqual(await response.json(),{data:[],meta:{total:0}});
});
test('fonte ausente não entrega indicadores nem detalhes internos',async()=>{
 const r=await worker.fetch(request('/api/v1/observacoes'),{ASSETS:{fetch:async()=>new Response('',{status:404})}});
 assert.equal(r.status,503);assert.equal((await r.json()).error.code,'SOURCE_UNAVAILABLE');
});
test('contrato, saúde e erros são roteados sem localhost',async()=>{
 assert.equal((await worker.fetch(request('/health'),{})).status,200);
 assert.equal((await worker.fetch(request('/api/v1/observacoes','POST'),{})).status,405);
 assert.equal((await worker.fetch(request('/api/inexistente'),{})).status,404);
 let target;await worker.fetch(request('/openapi.json'),{ASSETS:{fetch:async r=>{target=r.url;return new Response('{}');}}});
 assert.equal(target,'https://demo.pages.dev/contrato.json');
});
