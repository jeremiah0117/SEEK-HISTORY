"""Frozen-source, asset and public-build checks. No network required."""
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import hashlib, json, subprocess

ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'projects/script-mystery/works/shittim'
DOC=WORK/'design/interactive-pilot/v02-v04'
NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def paragraphs(path):
    with ZipFile(path) as z: xml=ET.fromstring(z.read('word/document.xml'))
    return [''.join(t.text or '' for t in p.findall('.//w:t',NS)) for p in xml.findall('.//w:body//w:p',NS)]
baseline=json.loads((DOC/'baseline-hashes.json').read_text())
for entry in baseline['files']:
    assert hashlib.sha256((ROOT/entry['path']).read_bytes()).hexdigest()==entry['sha256'],entry['path']
catalog=json.loads((ROOT/'catalog.json').read_text())
originals=catalog['projects'][0]['works'][0]['originals']
assert len(originals)==22
for entry in originals:
    b=(ROOT/entry['path']).read_bytes()
    assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==entry['git_blob_sha'],entry['path']
public=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./projects/script-mystery/works/shittim/interactive-pilot/v02-v04/js/data.js')))"],cwd=ROOT,text=True))
v5=paragraphs(next((ROOT/'槐树下的 毒饵：什亭迷局').glob('*线索*.docx')))
contract=json.loads((WORK/'design/interactive-pilot/receipts/data-contract.json').read_text())
release=json.loads((DOC/'host-release-act2-batch1.json').read_text())
for c in release['clues']:
    refs=next(x['paragraphs'] for x in contract['clues'] if x['id']==c['id'])
    assert c['paragraphs']==[v5[p] for p in refs],c['id']
assert sorted(e['text'] for e in public['events'])==sorted(v5[47:60])
for role,num in zip(public['roles'],['01','02']):
    ps=paragraphs(next((ROOT/'槐树下的 毒饵：什亭迷局/角色剧本-修订版8').glob('角色剧本-'+num+'-*.docx')))
    assert role['opening']==ps[next(i for i,p in enumerate(ps) if p.startswith('我的开场陈述'))+1]
registry=json.loads((ROOT/'shared-assets/asset-catalog.json').read_text())
asset_ids={x['id'] for x in json.loads((DOC/'asset-recovery.json').read_text())['recovered']}|{'SH-SCENE-001-V02','SH-SCENE-001-V02-WEBP'}
for asset in registry['assets']:
    if asset['id'] in asset_ids:
        b=(ROOT/asset['file_path']).read_bytes()
        assert len(b)==asset['bytes'] and hashlib.sha256(b).hexdigest()==asset['sha256'],asset['id']
        assert asset['status']=='review'
for name in ['dist','dist-review']:
    build=ROOT/name
    paths=[p.relative_to(build).as_posix() for p in build.rglob('*') if p.is_file()]
    allowed={'index.html','styles.css','js/data.js','js/access.js','js/engine.js','js/app.js','manifest.json','robots.txt'}
    if name=='dist-review': allowed|={'js/review-assets.js','assets/poster.webp','assets/balaam.webp','assets/balak.webp','assets/camp.webp'}
    assert set(paths)==allowed,(name,paths)
    corpus='\n'.join(p.read_text() for p in build.rglob('*') if p.is_file() and p.suffix in ['.js','.html','.json','.css'])
    for c in release['clues']:
        for p in c['paragraphs']: assert p not in corpus,'Unissued clue bundled: '+c['id']
    for secret in ['只有我自己知道的事','胜利条件：','正确顺序印制','真凶是','主持人专用']:
        assert secret not in corpus,secret
result={'result':'pass','base_commit':baseline['base_commit'],'frozen_originals':22,'unchanged_snapshot_files':len(baseline['files']),'exact_public_openings':2,'exact_event_strips':13,'exact_clue_paragraphs':6,'checked_image_files':len(asset_ids),'distribution_allowlist':'pass','unissued_text_absent':'pass','original_reader_unchanged':True}
(DOC/'source-test-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False))
