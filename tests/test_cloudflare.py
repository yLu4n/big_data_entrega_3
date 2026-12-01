"""Confere a versão publicada contra as fórmulas originais do Python."""
import io
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

import pandas as pd
from analytics import filtered, metrics, intersection
from dataset import ARCHIVE, COLUMNS, normalize

ROOT = Path(__file__).resolve().parents[1]

class CloudflareParity(unittest.TestCase):
    @unittest.skipUnless(shutil.which('node'), 'Node.js necessário para validar a versão Cloudflare')
    def test_original_python_and_javascript_agree(self):
        with ZipFile(ARCHIVE) as archive:
            raw=archive.read('entrega_fase2_bahia/dados/pnadc_ocupados_2026.csv')
        frame=normalize(pd.read_csv(io.BytesIO(raw),usecols=COLUMNS))
        cases=[]
        for period in sorted(frame.periodo.unique()):
            for geography in ['bahia','salvador','interior']:
                for race in [[],[1],[2],[4],[2,4],[5],[99]]:
                    for other in [{},{'education':[7],'sector':[4],'ages':[30,60]}]:
                        f={'geography':geography,'races':race,**other}
                        group=filtered(frame,**f)
                        group=group.loc[group.periodo.eq(period)]
                        cases.append({'period':period,'filters':f,'metrics':metrics(group),
                                      'table':json.loads(intersection(group).to_json(orient='records',double_precision=15)),
                                      'count':len(group)})
        fixture={'data':json.loads(frame[COLUMNS].to_json(orient='records',double_precision=15)),'cases':cases}
        with tempfile.TemporaryDirectory(dir=ROOT/'tmp') as directory:
            path=Path(directory)/'parity.json'
            path.write_text(json.dumps(fixture,ensure_ascii=False,allow_nan=False),encoding='utf-8')
            result=subprocess.run(['node',str(ROOT/'cloudflare/check_parity.mjs'),str(path)],capture_output=True,text=True,encoding='utf-8')
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)
            print(result.stdout.strip())
