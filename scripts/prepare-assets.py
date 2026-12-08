"""Restore metadata from an immutable prior receipt; verify every imported byte."""
from pathlib import Path
import json, hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
archive=ROOT/'projects/script-mystery/works/shittim/design/collaboration/receipts/archive-r03'
old=json.loads((archive/'visual-asset-inventory-v3.json').read_text())
registry_path=ROOT/'shared-assets/asset-catalog.json'
registry=json.loads(registry_path.read_text())
by_id={a['id']:a for a in registry['assets']}
imported=[]
for f in old['files']:
 p=ROOT/f['path']
 if f['status']=='rejected' or not p.is_file(): continue
 b=p.read_bytes(); assert hashlib.sha256(b).hexdigest()==f['sha256']
 im=Image.open(p); assert list(im.size)==f['pixels']
 a=by_id.get(f['asset_id'], {'id':f['asset_id'],'name':f['name'],'work_id':'shittim','category':'derived' if f['kind']=='derived' else 'source','batch':'recovered-r03','design_type':'F','spoiler_level':'neutral'})
 if a.get('status') in ['approved','integrated']:
  assert a.get('sha256')==f['sha256'], 'Approved asset differs; do not overwrite'
  imported.append(a)
  continue
 a.update(status='review',file_path=f['path'],bytes=len(b),width=im.width,height=im.height,format=im.format.lower(),sha256=f['sha256'],creator_tool=f['creator_tool'],source_type=f['kind'],generation_id=f.get('generation_id'),parent_asset_id=f.get('parent_asset_id'),license_status='pending',compiled_prompt=f.get('exact_backend_prompt'),visible_instruction=f.get('visible_instruction'),review={'art':f.get('team_review','pending'),'history':'pending','rights':'pending'},source_archive='SEEK-HISTORY-shittim-v8-visual-archive-r03.zip',source_library_id='libfile_9c88f38c675081919c7be089f61fff7d',recovered_at='2026-12-08',usage_scope='development-preview-only',related_pages=['projects/script-mystery/works/shittim/game-preview/index.html'],notes=f['note'])
 a['historical_review']={'standard_version':'SH-HIST-V1.0','result':'pending','source_ids':['R04'] if 'CAMP' in f['asset_id'] else [],'source_locators':[],'supported_elements':[],'analogy_limits':['区域性艺术演绎，非考古复原；未进行独立历史复核'],'fiction_uncertainties':['容貌、衣饰、营地布局、光线为F/U'],'compiled_prompt':f.get('exact_backend_prompt'),'anachronism_check':'pending','spoiler_check':'pending','reviewer':None,'review_date':None}
 if a['id'] not in by_id: registry['assets'].append(a); by_id[a['id']]=a
 imported.append(a)
registry['status']='pilot-recovered-review-pending'
registry['note']='唯一实时资产台账。R03真实图片已恢复并校验，未批准或正式接入V8阅读器；game-preview仅作团队审阅。旧V01人物计划与V02候选分开保留。'
for role in ['BALAAM','BALAK']: by_id['SH-CHAR-'+role+'-V01']['candidate_asset_id']='SH-CHAR-'+role+'-V02-WEBP'
registry_path.write_text(json.dumps(registry,ensure_ascii=False,indent=2)+'\n')
print('Verified imported images:',len(imported))
