import {RACES,SECTORS,period,filtered,metrics,intersection,weight} from './analytics.js';
const $=id=>document.getElementById(id);
const COLORS=['#6238a5','#dc7749'];
let snapshot=null,currentTable=[],currentPeriod=null,sortKey=null,sortDirection=1;
const text=(id,value)=>{$(id).textContent=value;};
const number=(n,kind='number')=>n===null||!Number.isFinite(n)?'Sem base':
 (kind==='money'?'R$ ':'')+n.toLocaleString('pt-BR',{minimumFractionDigits:kind==='number'?0:1,maximumFractionDigits:kind==='number'?0:1})+(kind==='percent'?'%':'');
const selected=id=>[...$(id).querySelectorAll('input:checked')].map(input=>Number(input.value));
function filters(){return {geography:$('geography').value,races:selected('races'),education:selected('education'),sector:selected('sector'),ages:[Number($('ages-min').value),Number($('ages-max').value)]};}
function card(label,value,note,kind){const article=document.createElement('article');article.className='metric';
 for(const [tag,cls,content] of [['p','metric-label',label],['strong','',number(value,kind)],['p','metric-note',note]]){const el=document.createElement(tag);el.className=cls;el.textContent=content;article.append(el);}return article;}
function figure(id,traces,title,y=null,extra={}){
 const layout={title:{text:title,font:{size:17}},font:{family:'Segoe UI, Arial',color:'#293343'},height:355,
  margin:{l:45,r:20,t:65,b:80},paper_bgcolor:'white',plot_bgcolor:'white',separators:',.',
  legend:{orientation:'h',y:-.25},xaxis:{showgrid:false},yaxis:{title:{text:y},gridcolor:'#edf0f4'},...extra};
 if(!traces.length){layout.annotations=[{text:'Sem observações para este recorte.',xref:'paper',yref:'paper',x:.5,y:.5,showarrow:false}];layout.xaxis={visible:false};layout.yaxis={visible:false};}
 return Plotly.react(id,traces,layout,{displaylogo:false,responsive:true});
}
function table(){
 const keys=['Sexo','Raça/cor','Amostra','População estimada','Renda média (R$)','Com CNPJ (%)'];
 const rows=[...currentTable];
 if(sortKey)rows.sort((a,b)=>{const x=a[sortKey],y=b[sortKey];return sortDirection*(x===null?1:y===null?-1:typeof x==='number'?x-y:String(x).localeCompare(String(y),'pt-BR'));});
 const body=$('intersection-body');body.replaceChildren();
 for(const row of rows){const tr=document.createElement('tr');for(const key of keys){const td=document.createElement('td');td.textContent=typeof row[key]==='number'?number(row[key],key==='Amostra'||key==='População estimada'?'number':'decimal'):(row[key]??'Sem base');tr.append(td);}body.append(tr);}
}
async function render(){
 if(!snapshot)return;
 const f=filters(),history=filtered(snapshot.data,f),chosen=$('period').value;
 const current=history.filter(r=>period(r)===chosen),m=metrics(current);
 currentPeriod=chosen;currentTable=intersection(current);
 $('indicadores').replaceChildren(
  card('Empreendedoras estimadas',m.women_total,'Soma dos pesos · empregadoras e conta própria'),
  card('Participação feminina',m.women_share,'Entre todos os empreendedores do recorte','percent'),
  card('Mulheres negras',m.black_share,'Pretas e pardas entre as empreendedoras','percent'),
  card('Formalização feminina',m.formal_rate,`CNPJ · ${m.formal_n} respostas válidas na amostra`,'percent'),
  card('Renda média feminina',m.women_income,`Trabalho principal · ${m.income_n} rendas informadas`,'money'),
  card('Diferença de renda por sexo',m.income_gap,'Quanto a média feminina fica abaixo da masculina','percent'));
 text('sample-note',`${chosen} · ${number(current.length)} observações de ocupados · ${number(m.n)} empreendedoras na amostra.${m.n<30?' Atenção: recorte com menos de 30 empreendedoras; interprete com cautela.':''}`);
 const bars=key=>['Homens','Mulheres'].map((sex,i)=>{const rows=currentTable.filter(r=>r.Sexo===sex);return {type:'bar',name:sex,x:rows.map(r=>r['Raça/cor']),y:rows.map(r=>r[key]),customdata:rows.map(r=>r.Amostra),marker:{color:sex==='Mulheres'?COLORS[0]:COLORS[1]},hovertemplate:'%{x}<br>%{y:.1f}<br>Amostra: %{customdata}<extra>%{fullData.name}</extra>'};});
 const groups=new Map();for(const r of current){if(r.v2007===2&&[8,9].includes(r.vd4009)){if(!groups.has(r.vd4010))groups.set(r.vd4010,[]);groups.get(r.vd4010).push(r);}}
 const sectors=[...groups].map(([code,rows])=>({label:SECTORS[code]||String(code),value:weight(rows),n:rows.length})).sort((a,b)=>a.value-b.value).slice(-7);
 const quarters=[...new Set(history.map(period))].sort();const trend=quarters.map(p=>metrics(history.filter(r=>period(r)===p)).women_share);
 await Promise.all([
  figure('income-chart',currentTable.length?bars('Renda média (R$)'):[],'Renda de empreendedores<br><sup>Por sexo e raça/cor</sup>','R$ / mês',{barmode:'group'}),
  figure('formal-chart',currentTable.length?bars('Com CNPJ (%)'):[],'Acesso ao CNPJ por sexo e raça/cor','% das respostas válidas',{barmode:'group'}),
  figure('sector-chart',sectors.length?[{type:'bar',orientation:'h',x:sectors.map(r=>r.value),y:sectors.map(r=>r.label),customdata:sectors.map(r=>r.n),marker:{color:COLORS[0]},hovertemplate:'%{y}<br>%{x:,.0f}<br>Amostra: %{customdata}<extra></extra>'}]:[],'Onde as mulheres empreendem · top 7',null,{yaxis:{automargin:true},margin:{l:35,r:20,t:65,b:65}}),
  figure('trend-chart',quarters.length?[{type:'scatter',mode:'lines+markers',x:quarters,y:trend,line:{color:COLORS[0]},connectgaps:false}]:[],'Participação feminina por trimestre','% dos empreendedores')]);
 table();
}
function clearResults(message){snapshot=null;currentTable=[];$('indicadores').replaceChildren();text('sample-note','Indicadores indisponíveis.');text('connection',message);table();for(const id of ['income-chart','formal-chart','sector-chart','trend-chart'])figure(id,[],'Fonte indisponível');}
async function refresh(){
 const button=$('refresh');if(button.disabled)return;button.disabled=true;text('connection','Consultando a API própria…');
 try{
  const response=await fetch('/api/v1/observacoes',{cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('API unavailable');const payload=await response.json();
  if(!Array.isArray(payload.data)||payload.meta?.total!==payload.data.length)throw new Error('Invalid API payload');
  snapshot=payload;const previous=$('period').value,periods=[...new Set(payload.data.map(period))].sort();
  $('period').replaceChildren(...periods.map(p=>new Option(p,p)));$('period').value=periods.includes(previous)?previous:periods.at(-1);
  await render();const now=new Date().toLocaleString('pt-BR',{timeZone:'America/Bahia'});
  text('connection',`API própria na Cloudflare · Consulta: ${now} · Atualização: 60s`);
 }catch{clearResults('Falha ao consultar a API. Os indicadores ficam indisponíveis até a conexão ser restabelecida.');}
 finally{button.disabled=false;}
}
function exportCsv(){
 if(!snapshot){text('export-message','Exportação indisponível: verifique a conexão com a fonte.');return;}
 const headers=['Trimestre','Território','Sexo','Raça/cor','Amostra','População estimada','Renda média (R$)','Com CNPJ (%)'];
 const quote=value=>'"'+String(typeof value==='number'?String(value).replace('.',','):value??'').replaceAll('"','""')+'"';
 const rows=currentTable.map(row=>[currentPeriod,$('geography').value,...headers.slice(2).map(k=>row[k])]);
 const csv='\ufeff'+[headers,...rows].map(row=>row.map(quote).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='indicadores_interseccionais.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);text('export-message','Tabela exportada com os filtros atuais.');
}
for(const id of ['period','geography'])$(id).addEventListener('change',render);
for(const id of ['races','education','sector'])$(id).addEventListener('change',()=>{const count=selected(id).length;$(id).querySelector('summary').textContent=count?`${count} categoria${count>1?'s':''} selecionada${count>1?'s':''}`:'Todas as categorias';render();});
for(const id of ['ages-min','ages-max'])$(id).addEventListener('input',()=>{const low=$('ages-min'),high=$('ages-max');if(Number(low.value)>Number(high.value)){if(id==='ages-min')high.value=low.value;else low.value=high.value;}text('age-label',`${low.value} a ${high.value} anos`);render();});
$('refresh').addEventListener('click',refresh);$('export').addEventListener('click',exportCsv);
for(const th of document.querySelectorAll('th'))th.querySelector('button').addEventListener('click',()=>{const key=th.dataset.key;sortDirection=sortKey===key?-sortDirection:1;sortKey=key;for(const other of document.querySelectorAll('th'))other.setAttribute('aria-sort',other===th?(sortDirection===1?'ascending':'descending'):'none');table();});
document.addEventListener('click',event=>{for(const details of document.querySelectorAll('.category-filter[open]'))if(!details.contains(event.target))details.open=false;});
window.addEventListener('resize',()=>{for(const id of ['income-chart','formal-chart','sector-chart','trend-chart'])if($(id).data)Plotly.Plots.resize($(id));});
refresh();setInterval(refresh,60000);
