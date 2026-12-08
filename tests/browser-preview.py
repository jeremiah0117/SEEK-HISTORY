"""Real Chromium interactions against the built offline preview. No external requests."""
from pathlib import Path
import json, os, subprocess, socket, atexit
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
out=root/'docs/qa/screenshots'; out.mkdir(parents=True,exist_ok=True)
story=json.loads((root/'projects/script-mystery/works/shittim/game-preview/story.json').read_text())
with socket.socket() as sock:
 sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]
server=subprocess.Popen(['node','scripts/serve-preview.cjs'],cwd=root,env={**os.environ,'PORT':str(port)},stdout=subprocess.PIPE,text=True)
atexit.register(server.terminate)
assert 'Preview http://localhost:' in server.stdout.readline()
url='http://127.0.0.1:'+str(port)
results=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--disable-dev-shm-usage'])
 for width,height,name in [(1440,1000,'desktop'),(768,1024,'tablet'),(390,844,'mobile')]:
  ctx=browser.new_context(viewport={'width':width,'height':height},offline=True,accept_downloads=True)
  page=ctx.new_page(); errors=[]; requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('requestfailed',lambda r:errors.append('requestfailed: '+r.url))
  page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
  page.goto((root/'dist/index.html').as_uri()); page.wait_for_selector('.hero')
  page.screenshot(path=str(out/f'{name}-entrance.png'),full_page=True,animations="disabled")
  def check_layout():
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),name+' overflow'
   assert page.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)'),name+' broken image'
  check_layout()
  page.locator('[data-action=roles]').first.click()
  if name=='tablet': page.locator('[data-action=select-role][data-id=balak]').click()
  page.screenshot(path=str(out/f'{name}-roles.png'),full_page=True,animations="disabled")
  page.locator('[data-action=begin]').click();page.locator('[data-action=enter]').click()
  check_layout()
  # A clue cannot be collected before the frozen timeline task.
  page.locator('.hotspot[data-id=records]').click();page.locator('[data-action=clue]').click()
  assert page.locator('#dialog-title').inner_text()=='排出这四十年'
  page.locator('[data-action=event][data-id=event-7]').click()
  assert '再想想' in page.locator('.inline-message').inner_text()
  for event in story['timeline']: page.locator('[data-action=event][data-id="'+event['id']+'"]').click()
  page.locator('[data-action=timeline-done]').click()
  page.locator('[data-action=scene][data-id=camp]').click()
  page.screenshot(path=str(out/f'{name}-exploration.png'),full_page=True,animations="disabled")
  for clue in story['clues']:
   page.locator('.scene-nav [data-id='+clue['scene']+']').click()
   page.locator('[data-action=clue]').click()
   assert page.locator('.clue-copy p').all_text_contents()==clue['paragraphs']
   if clue['id']=='3': page.screenshot(path=str(out/f'{name}-clue.png'),full_page=True,animations="disabled")
   page.locator('[data-action=collect]').click()
  page.locator('[data-action=journal]').first.click()
  page.locator('#notes').fill('<script>不是代码</script> 我的观察：仍需验证。')
  page.locator('#close-dialog').click();page.reload()
  page.locator('[data-action=resume]').click();page.locator('[data-action=journal]').first.click()
  assert page.locator('#notes').input_value()=='<script>不是代码</script> 我的观察：仍需验证。'
  page.locator('#dialog [data-action=reason]').click()
  for clue in story['clues']:page.locator('[data-action=link][data-id="'+clue['id']+'"]').click()
  page.locator('[data-action=conclude][data-id=accuse]').click();assert page.locator('.feedback').is_visible()
  page.screenshot(path=str(out/f'{name}-reasoning.png'),full_page=True,animations="disabled")
  page.locator('[data-action=conclude][data-id=coordinated]').click()
  assert page.locator('.end-copy h1').inner_text()=='疑点，开始相连'
  check_layout();page.screenshot(path=str(out/f'{name}-complete.png'),full_page=True,animations="disabled")
  with page.expect_download() as info:page.locator('[data-action=export]').click()
  save=json.loads(Path(info.value.path()).read_text());assert save['completed'] and len(save['clues'])==3
  page.locator('#settings').click();page.locator('#font-size').select_option('1.24');page.locator('#reduce-motion').check()
  assert page.locator('html').get_attribute('class')=='reduced'
  page.locator('#close-dialog').click();check_layout()
  # Reset and import exercise the actual backup UI, including validation feedback.
  page.locator('#settings').click();page.locator('[data-action=reset]').click()
  page.locator('[data-action=confirm-reset]').click();assert page.locator('.hero').is_visible()
  page.locator('#settings').click()
  page.locator('#import-save').set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{broken'})
  expect(page.locator('#toast')).to_contain_text('未导入')
  page.locator('#import-save').set_input_files({'name':'save.json','mimeType':'application/json','buffer':json.dumps(save).encode()})
  expect(page.locator('.end-copy')).to_be_visible()
  # Repeated reload restores a completed state.
  page.reload();page.locator('[data-action=resume]').click();assert page.locator('.end-copy').is_visible()
  assert not errors,errors
  assert not requests,requests
  results.append({'viewport':[width,height],'result':'pass','browser_errors':errors,'external_requests':requests,'tested':['real image decode','timeline gate','wrong answer','all 13 timeline events','clue source equality','3 clues','notes escaped','reload/save','evidence links','unsupported conclusion','completion','download save','invalid import rejected','reset and import recovery','large text','reduced motion','completed-save recovery']})
  ctx.close()
 # HTTP resource checks supplement offline browser tests.
 ctx=browser.new_context();page=ctx.new_page();http_errors=[]
 page.on('response',lambda response:http_errors.append([response.url,response.status]) if response.status>=400 else None)
 page.goto(url);page.locator('[data-action=poster]').click()
 assert page.locator('.poster').evaluate('(i)=>i.complete && i.naturalWidth>0')
 assert not http_errors,http_errors
 for secret in ['/AGENTS.md','/catalog.json','/shared-assets/asset-catalog.json','/archive/','/projects/script-mystery/works/shittim/visual-v1/host/index.html']:
  assert ctx.request.get(url+secret).status==404,secret
 results.append({'transport':'HTTP','result':'pass','resource_errors':http_errors,'private_paths_status':404})
 ctx.close();browser.close()
(root/'docs/qa/browser-results.json').write_text(json.dumps({'browser':'Chromium','transport':'file://, offline=True','results':results},ensure_ascii=False,indent=2)+'\n')
print('BROWSER PASS: desktop/tablet/mobile; complete playable loop, offline, no missing resources or JS errors')
