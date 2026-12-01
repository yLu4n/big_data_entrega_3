import fs from 'node:fs';
import assert from 'node:assert/strict';
import {filtered,metrics,intersection,period} from './analytics.js';
const fixture=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
function compare(actual,expected,label){
 if(typeof expected==='number'){assert.ok(Math.abs(actual-expected)<=Math.max(1e-8,Math.abs(expected)*1e-10),`${label}: ${actual} != ${expected}`);return;}
 if(expected===null||typeof expected!=='object'){assert.equal(actual,expected,label);return;}
 if(Array.isArray(expected)){assert.equal(actual.length,expected.length,label);expected.forEach((v,i)=>compare(actual[i],v,`${label}[${i}]`));return;}
 for(const [key,value] of Object.entries(expected))compare(actual[key],value,`${label}.${key}`);
}
for(const c of fixture.cases){const rows=filtered(fixture.data,c.filters).filter(r=>period(r)===c.period);compare(metrics(rows),c.metrics,'metrics');compare(intersection(rows),c.table,'table');assert.equal(rows.length,c.count);}
console.log(`${fixture.cases.length} recortes: métricas, tabela, pesos e filtros equivalentes ao Python.`);
