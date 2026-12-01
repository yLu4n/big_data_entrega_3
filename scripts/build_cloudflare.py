"""Gera a aplicação pública: python scripts/build_cloudflare.py.

O HTML reutiliza o layout e os textos do Dash. Somente a API e os callbacks
ganham uma implementação compatível com Cloudflare Pages/Workers.
"""
import html
import io
import json
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import pandas as pd
from dash.development.base_component import Component
from plotly.offline import get_plotlyjs
from app import app
from dataset import ARCHIVE, COLUMNS, normalize
from analytics import intersection

OUT = ROOT / 'output/cloudflare/site'
OUT.mkdir(parents=True, exist_ok=True)

def attributes(props):
    result=[]
    for key in ['id','className','role','href','target','rel','htmlFor','aria-label']:
        if props.get(key) is not None:
            name={'className':'class','htmlFor':'for'}.get(key,key)
            result.append(f'{name}="{html.escape(str(props[key]),quote=True)}"')
    return ' '.join(result)

def render(node):
    if node is None: return ''
    if isinstance(node,(str,int,float)): return html.escape(str(node))
    if isinstance(node,(list,tuple)): return ''.join(map(render,node))
    obj=node.to_plotly_json();kind=obj['type'];p=obj['props'];ident=p.get('id','')
    if obj['namespace']=='dash_html_components':
        tag=kind.lower();attr=attributes(p)
        return f'<{tag} {attr}>'+render(p.get('children'))+(f'</{tag}>' if tag not in ['br','hr','img','input'] else '')
    if kind=='Dropdown':
        if p.get('multi'):
            boxes=''.join(f'<label><input type="checkbox" value="{o["value"]}">{html.escape(o["label"])}</label>' for o in p['options'])
            return f'<details id="{ident}" class="category-filter"><summary>Todas as categorias</summary><div class="category-options">{boxes}</div></details>'
        options=''.join(f'<option value="{o["value"]}"'+(' selected' if o['value']==p.get('value') else '')+f'>{html.escape(o["label"])}</option>' for o in p['options'])
        return f'<select id="{ident}" aria-label="'+('Trimestre' if ident=='period' else 'Território')+f'">{options}</select>'
    if kind=='RangeSlider':
        return '<div id="ages"><span id="age-label">14 a 130 anos</span><input id="ages-min" type="range" min="14" max="130" value="14" aria-label="Idade mínima"><input id="ages-max" type="range" min="14" max="130" value="130" aria-label="Idade máxima"></div>'
    if kind=='Graph':return f'<div id="{ident}" class="plot" role="img" aria-label="Gráfico interativo"></div>'
    if kind=='DataTable':
        columns=[c['name'] for c in p['columns']]
        headers=''.join(f'<th scope="col" data-key="{html.escape(c,quote=True)}" aria-sort="none"><button type="button">{html.escape(c)}</button></th>' for c in columns)
        return f'<div class="table-scroll"><table><thead><tr>{headers}</tr></thead><tbody id="intersection-body"></tbody></table></div>'
    if kind in ['Interval','Download']:return ''
    return render(p.get('children'))

body=render(app.layout)
extra='''select,.category-filter{width:100%;border:1px solid #d6d7dd;border-radius:4px;background:white;color:#505667;font:13px 'Segoe UI',Arial;min-height:37px;padding:8px 10px}.category-filter{position:relative}.category-filter summary{cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.category-options{position:absolute;left:-1px;right:-1px;top:100%;background:white;border:1px solid #d6d7dd;box-shadow:0 8px 18px #2529361a;border-radius:4px;z-index:20;padding:8px;max-height:260px;overflow:auto}.category-options label{display:flex;align-items:center;gap:8px;font-weight:400;padding:7px;margin:0;font-size:13px}.category-options input{accent-color:#6238a5}#ages input{width:100%;height:13px;display:block;accent-color:#6238a5}#age-label{font-size:12px;color:#646c7c}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:13px;border-bottom:1px solid #edf0f4;text-align:left;white-space:nowrap}th{background:#f6f4fa}th button{border:0;background:transparent;padding:0;color:#252936;font-size:12px}tbody tr:nth-child(even){background:#fcfbfe}.table-scroll{overflow-x:auto}.plot{height:355px}button:disabled{opacity:.5;cursor:wait}select:focus-visible,summary:focus-visible,input:focus-visible{outline:3px solid #a17cda;outline-offset:2px}'''
(OUT/'index.html').write_text('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Dados da PNAD Contínua sobre empreendedorismo feminino, renda e desigualdades de gênero e raça/cor na Bahia."><title>Empreendedorismo Feminino na Bahia</title><link rel="stylesheet" href="/style.css"><script src="/plotly.min.js" defer></script><script type="module" src="/dashboard.js"></script></head><body>'+body+'</body></html>',encoding='utf-8')
(OUT/'style.css').write_text((ROOT/'assets/style.css').read_text(encoding='utf-8')+'\n'+extra,encoding='utf-8')
(OUT/'plotly.min.js').write_text(get_plotlyjs(),encoding='utf-8')
for src,dst in [('worker.js','_worker.js'),('dashboard.js','dashboard.js'),('analytics.js','analytics.js')]:shutil.copyfile(ROOT/'cloudflare'/src,OUT/dst)
with ZipFile(ARCHIVE) as archive:raw=archive.read('entrega_fase2_bahia/dados/pnadc_ocupados_2026.csv')
frame=normalize(pd.read_csv(io.BytesIO(raw),usecols=COLUMNS))
meta={'total':len(frame),'consultado_em':datetime.now(timezone.utc).isoformat(),'versao':hashlib.sha256(raw).hexdigest(),'fonte':'PNAD Contínua / IBGE · ocupados da Bahia','atualizacao':'Snapshot da implantação. Atualize o ZIP tratado e publique novamente para incorporar novos dados.'}
data=json.loads(frame[COLUMNS].to_json(orient='records',double_precision=15))
(OUT/'dados.json').write_text(json.dumps({'data':data,'meta':meta},ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
contract=json.loads((ROOT/'api/openapi.json').read_text(encoding='utf-8'))
contract['info']['version']='1.1.0'
contract['info']['description']='API pública da implantação Cloudflare. Consulta HTTP sem cache do snapshot da publicação. A base original é fornecida pelo ZIP tratado; novos dados entram por uma nova implantação. consultado_em identifica a geração do snapshot; X-Consulta-Em identifica a consulta HTTP atual.'
contract['servers']=[{'url':'/'}]
(OUT/'contrato.json').write_text(json.dumps(contract,ensure_ascii=False,indent=2),encoding='utf-8')
(OUT/'_routes.json').write_text(json.dumps({'version':1,'include':['/api/*','/health','/openapi.json'],'exclude':[]}),encoding='utf-8')
(OUT/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n',encoding='utf-8')
bundle=ROOT/'output/cloudflare/empreendedorismo-feminino-bahia.zip'
with ZipFile(bundle,'w',ZIP_DEFLATED) as z:
    for path in sorted(OUT.iterdir()):z.write(path,path.name)
print(json.dumps({'records':len(frame),'version':meta['versao'],'files':len(list(OUT.iterdir())),'zip':str(bundle),'bytes':bundle.stat().st_size},ensure_ascii=False))
