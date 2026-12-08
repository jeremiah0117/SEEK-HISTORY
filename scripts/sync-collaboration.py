"""Refresh the offline dashboard from the canonical queue, registry and receipts."""
from pathlib import Path
import json, re, hashlib
root=Path(__file__).resolve().parents[1]
base=root/'projects/script-mystery/works/shittim/design/collaboration'
page=base/'index.html'; html=page.read_text()
pattern=r'(<script[^>]*id="initial"[^>]*>)(.*?)(</script>)'
match=re.search(pattern,html,re.S)
assert match, 'Dashboard snapshot is missing'
data=json.loads(match[2])
raw=(root/'shared-assets/asset-catalog.json').read_bytes()
queue=json.loads((base/'task-queue.json').read_text())
queue['registry_blob_sha']=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
(base/'task-queue.json').write_text(json.dumps(queue,ensure_ascii=False,indent=2)+'\n')
data['queue']=queue
data['registry']=json.loads(raw)
data['receipts']=[]
for p in sorted((base/'receipts').glob('*.json')):
 if p.name!='template.json':data['receipts'].extend(json.loads(p.read_text()).get('items',[]))
data['prompt']='先读取 docs/agent/MASTER-PROMPT.md、PROJECT-STATE.md 和 HANDOFF.md；再按本队列及最新回执执行未完成任务。已恢复 V02 主海报与人物候选，不重复生成或覆盖；未通过审核不标 approved/integrated。研发分支 shittim-interactive-prototype，目标研发分支 shittim-v8-visual-pilot；不得合并 main 或发布 Production。任务和资产以 JSON 权威源为准。'
serialized=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html[:match.start(2)]+serialized+html[match.end(2):]
html=html.replace('receipts=new Map(),','receipts=new Map((initial.receipts||[]).map(r=>[r.task_id,r])),')
html=html.replace('receipts.clear();imported=false;','receipts=new Map((initial.receipts||[]).map(r=>[r.task_id,r]));imported=false;')
html=html.replace('导入已交付/核验回执','已交付/核验回执')
if '<option value="development">' not in html:
 html=html.replace('<option value="qa">','<option value="development">游戏研发</option><option value="qa">')
page.write_text(html)
print('Dashboard refreshed from canonical sources; no approval changed.')
