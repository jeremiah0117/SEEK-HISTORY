"""Compare every playable source paragraph against the frozen original DOCX."""
from pathlib import Path
import json, zipfile, hashlib, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
d=json.loads((root/'projects/script-mystery/works/shittim/game-preview/story.json').read_text())
p=root/d['source']['path']; assert hashlib.sha256(p.read_bytes()).hexdigest()==d['source']['sha256']
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
with zipfile.ZipFile(p) as z: body=ET.fromstring(z.read('word/document.xml')).find('w:body',ns)
paras=[''.join(t.text or '' for t in x.findall('.//w:t',ns)) for x in body.findall('.//w:p',ns)]
for c in d['clues']: assert c['paragraphs']==[paras[i] for i in c['source_paragraphs']]
for e in d['timeline']: assert e['text']==paras[e['source_paragraph']]
assert len(d['timeline'])==13 and [c['id'] for c in d['clues']]==['1','3','4']
print('SOURCE PASS: all 13 event strips and all 6 clue paragraphs match frozen V5 DOCX exactly')
