// Mesmas fórmulas de analytics.py. As estimativas usam os pesos V1028.
export const RACES={1:'Branca',2:'Preta',3:'Amarela',4:'Parda',5:'Indígena',9:'Ignorado'};
export const EDUCATION={1:'Sem instrução / < 1 ano',2:'Fundamental incompleto',3:'Fundamental completo',4:'Médio incompleto',5:'Médio completo',6:'Superior incompleto',7:'Superior completo'};
export const SECTORS={1:'Agropecuária e pesca',2:'Indústria',3:'Construção',4:'Comércio e reparação',5:'Transporte e correio',6:'Alojamento e alimentação',7:'Informação, finanças e serviços profissionais',8:'Administração pública',9:'Educação, saúde e serviços sociais',10:'Outros serviços',11:'Serviços domésticos',12:'Atividades mal definidas'};
export const period=r=>`${r.ano} · T${r.trimestre}`;
export const weight=rows=>rows.reduce((sum,r)=>sum+r.v1028,0);
export const ratio=(n,d)=>d>0?100*n/d:null;
export function income(rows){const valid=rows.filter(r=>r.vd4016!==null);const w=weight(valid);return w?valid.reduce((sum,r)=>sum+r.vd4016*r.v1028,0)/w:null;}
export function filtered(rows,f={}){return rows.filter(r=>
  (f.geography!=='salvador'||r.capital===29)&&
  (f.geography!=='interior'||r.capital!==29)&&
  (!f.races?.length||f.races.includes(r.v2010))&&
  (!f.education?.length||f.education.includes(r.vd3004))&&
  (!f.sector?.length||f.sector.includes(r.vd4010))&&
  (!f.ages||(r.v2009>=f.ages[0]&&r.v2009<=f.ages[1])));}
export function metrics(rows){
 const ent=rows.filter(r=>r.vd4009===8||r.vd4009===9);
 const women=ent.filter(r=>r.v2007===2),men=ent.filter(r=>r.v2007===1);
 const known=women.filter(r=>r.v4019===1||r.v4019===2),wi=income(women),mi=income(men);
 return {women_total:rows.length?weight(women):null,women_share:ratio(weight(women),weight(ent)),
  black_share:ratio(weight(women.filter(r=>r.v2010===2||r.v2010===4)),weight(women)),
  formal_rate:ratio(weight(known.filter(r=>r.v4019===1)),weight(known)),women_income:wi,
  income_gap:wi!==null&&mi!==null&&mi>0?100*(1-wi/mi):null,n:women.length,
  income_n:women.filter(r=>r.vd4016!==null).length,formal_n:known.length};
}
export function intersection(rows){
 const groups=new Map();
 for(const r of rows){if(![8,9].includes(r.vd4009))continue;const key=`${r.v2007}:${r.v2010}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 return [...groups.values()].sort((a,b)=>a[0].v2007-b[0].v2007||a[0].v2010-b[0].v2010).map(g=>{
  const known=g.filter(r=>[1,2].includes(r.v4019));
  return {'Sexo':({1:'Homens',2:'Mulheres'})[g[0].v2007]||'Ignorado','Raça/cor':RACES[g[0].v2010]||'Ignorado',
   'Amostra':g.length,'População estimada':weight(g),'Renda média (R$)':income(g),
   'Com CNPJ (%)':ratio(weight(known.filter(r=>r.v4019===1)),weight(known))};
 });
}
