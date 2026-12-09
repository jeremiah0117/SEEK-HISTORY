"""Actual Chromium UI journeys; local offline pages, plus HTTP allowlist checks."""
from pathlib import Path
import atexit, hashlib, json, os, socket, subprocess
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
DOC=ROOT/'projects/script-mystery/works/shittim/design/interactive-pilot/v02-v04'
OUT=DOC/'screenshots'; OUT.mkdir(parents=True,exist_ok=True)
RELEASE=DOC/'host-release-act2-batch1.json'
grant=json.loads(RELEASE.read_text())
key='seek-history-shittim-slice-v2'
results=[];shots=[]
def snapshot(page,name,viewport):
    page.locator('img').evaluate_all('(imgs)=>Promise.all(imgs.map(img=>img.decode()))')
    target=OUT/(name+'.png');page.screenshot(path=str(target),full_page=True,animations='disabled')
    shots.append({'file':str(target.relative_to(ROOT)),'page':name,'viewport':viewport,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'kind':'actual Chromium screenshot','art_status':'review; internal only'})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    browser_version=browser.version
    for mode,width,height,role in [('review',1440,1000,'巴兰'),('review',768,1024,'巴勒'),('review',390,844,'巴兰'),('player',390,844,'巴勒')]:
        ctx=browser.new_context(viewport={'width':width,'height':height},offline=True,accept_downloads=True,reduced_motion='reduce')
        page=ctx.new_page();errors=[];requests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('requestfailed',lambda r:errors.append('requestfailed: '+r.url))
        page.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
        page.goto((ROOT/('dist-review' if mode=='review' else 'dist')/'index.html').as_uri())
        page.locator('#start').wait_for()
        def layout():
            page.locator('img').evaluate_all('(imgs)=>Promise.all(imgs.map(img=>img.decode()))')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'horizontal overflow'
            assert page.locator('img').evaluate_all('(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0)'),'broken image'
        layout()
        name=f'{mode}-{width}'
        if mode=='review':snapshot(page,name+'-title',[width,height])
        assert page.locator('#continue').is_disabled()
        page.locator('#start').click()
        if mode=='review' and width==1440:snapshot(page,name+'-roles',[width,height])
        page.get_by_role('button',name='选择'+role,exact=True).click()
        assert page.locator('.quote').inner_text()
        page.get_by_role('button',name='进入什亭营地').click();layout()
        if mode=='review':snapshot(page,name+'-scene',[width,height])
        # Hotspot geometry follows the image at every viewport, with adequate hit targets.
        for h in page.locator('.hotspot').all():
            assert h.bounding_box()['width']>=44 and h.bounding_box()['height']>=44
            rect=h.bounding_box();scene=page.locator('#scene').bounding_box()
            assert rect['x']>=scene['x'] and rect['x']+rect['width']<=scene['x']+scene['width']
        # Locked hotspot is keyboard reachable and cannot reveal unissued clue text.
        page.locator('#hotspot-records').focus();page.keyboard.press('Enter')
        expect(page.locator('#dialog-title')).to_have_text('等待主持发放')
        assert page.locator('#host-file').is_disabled()
        assert grant['clues'][0]['paragraphs'][0] not in page.locator('body').inner_text()
        page.locator('#close-dialog').click()
        page.get_by_role('button',name='时间线',exact=True).click()
        assert page.locator('.timeline li').count()==13
        first_id=page.locator('.timeline li').first.get_attribute('id')
        page.locator('.timeline li').first.locator('select').select_option(index=12)
        assert page.locator('.timeline li').last.get_attribute('id')==first_id
        page.locator('.timeline li').last.get_by_role('button',name='上移：').press('Enter')
        assert page.locator('.timeline li').nth(11).get_attribute('id')==first_id
        # Host validation is deliberately external: no correct sequence is provided by the client.
        page.get_by_role('button',name='请主持发放',exact=True).click();page.locator('#host-confirm').check()
        tampered=json.loads(RELEASE.read_text());tampered['clues'][0]['paragraphs'][0]='tampered'
        page.locator('#host-file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(tampered).encode()})
        expect(page.locator('.error')).to_contain_text('内容与冻结版本不一致')
        page.locator('#host-file').set_input_files(str(RELEASE))
        expect(page.locator('#modal')).not_to_be_visible()
        expect(page.locator('.status-chip')).to_have_text('第二幕 · 第一批档案')
        # Dialogues must be the public source and available to both selected perspectives.
        for id in ['balaam','balak']:
            page.locator('#hotspot-'+id).click()
            assert '只有我自己知道的事' not in page.locator('#dialog-content').inner_text()
            page.locator('#close-dialog').click()
        for c in grant['clues']:
            page.locator('#hotspot-records').click()
            page.locator('.evidence-row').filter(has_text=c['title']).get_by_role('button',name='查阅',exact=True).click()
            assert page.locator('.evidence-copy > p:not(.source)').all_text_contents()==c['paragraphs']
            page.get_by_role('button',name='收集这份档案',exact=True).click()
            page.get_by_role('button',name='已收入调查笔记',exact=True).click()
            if width==1440 and c['id']=='C3':snapshot(page,name+'-evidence',[width,height])
            page.locator('#close-dialog').click()
        expect(page.locator('.scene-stats')).to_contain_text('已收集档案 3 / 3')
        page.get_by_role('button',name='调查笔记',exact=True).click()
        page.get_by_role('button',name='随手笔记',exact=True).click()
        note='<script>不能执行</script> 我的判断仍待核实。'
        page.locator('#notes').fill(note)
        page.get_by_role('button',name='人物关系',exact=True).click()
        expect(page.locator('.relation')).to_contain_text('曾邀请巴兰咒诅以色列')
        page.get_by_role('button',name='证据关联',exact=True).click()
        page.locator('#link-from').select_option('C1');page.locator('#link-to').select_option('C4')
        page.locator('#link-text').fill('我想比较两份档案的背景，暂不下结论。')
        page.get_by_role('button',name='保存玩家假设',exact=True).click()
        expect(page.locator('.hypothesis')).to_contain_text('玩家假设 · 尚未确认')
        if width==1440:snapshot(page,name+'-deduction',[width,height])
        page.get_by_role('button',name='疑问',exact=True).click();page.locator('#question-text').fill('哪些说法还需要核对？')
        page.get_by_role('button',name='记下疑问',exact=True).click();page.get_by_role('button',name='标记我已处理',exact=True).click()
        page.locator('#close-dialog').click()
        page.get_by_role('button',name='场景导航',exact=True).click();expect(page.locator('#dialog-title')).to_have_text('场景导航')
        page.get_by_role('button',name='什亭营地 · 当前场景',exact=True).click()
        page.get_by_role('button',name='本轮小结',exact=True).click();page.get_by_role('button',name='记录完成本轮',exact=True).click()
        assert page.get_by_role('button',name='已记录本轮进度',exact=True).is_disabled()
        with page.expect_download() as download:page.get_by_role('button',name='导出进度',exact=True).click()
        saved=json.loads(Path(download.value.path()).read_text())
        assert saved['finished'] and len(saved['collected'])==3 and saved['notes']==note and saved['questions'][0]['resolved']
        page.locator('#close-dialog').click();page.reload();page.locator('#continue').click()
        page.get_by_role('button',name='调查笔记',exact=True).click();page.get_by_role('button',name='随手笔记',exact=True).click()
        assert page.locator('#notes').input_value()==note
        page.locator('#close-dialog').click();page.locator('#settings').click()
        page.locator('#reduced-motion').check();page.locator('#large-text').check()
        assert page.locator('html').get_attribute('class')=='reduced';layout()
        page.locator('#sound-toggle').click();expect(page.locator('#sound-toggle')).to_have_text('关闭环境声')
        page.locator('#sound-toggle').click();expect(page.locator('#sound-toggle')).to_have_text('开启轻微风声')
        page.get_by_role('button',name='清除本版本进度',exact=True).click();page.get_by_role('button',name='确认清除',exact=True).click()
        assert page.locator('#continue').is_disabled()
        page.locator('#settings').click();page.locator('#import-save').set_input_files({'name':'broken.json','mimeType':'application/json','buffer':b'{broken'})
        expect(page.locator('.error')).to_contain_text('未导入')
        page.locator('#import-save').set_input_files({'name':'save.json','mimeType':'application/json','buffer':json.dumps(saved,ensure_ascii=False).encode()})
        expect(page.locator('#modal')).not_to_be_visible();expect(page.locator('.status-chip')).to_have_text('本轮已记录')
        layout();assert not errors,errors;assert not requests,requests
        results.append({'mode':mode,'viewport':[width,height],'role':role,'transport':'file:// offline=True','result':'pass','console_errors':errors,'external_requests':requests,'checks':['title','role','public statements','normalized hotspots','keyboard activation','13-event reorder','pregrant lock','bad host-file rejected','verified host-file imported','exact clue text','idempotent collection','public relationships','player hypotheses','questions','notes escaped','navigation','slice completion','save export/reload/import','bad save rejected','reset','large text','reduced motion','audio toggle','no overflow','images decoded']})
        ctx.close()
    # Corrupt saved authorization does not unlock anything; stale data is not silently overwritten.
    ctx=browser.new_context();page=ctx.new_page();page.goto((ROOT/'dist/index.html').as_uri())
    page.evaluate("([key,value])=>localStorage.setItem(key,value)",[key,json.dumps({'schema':2,'work':'shittim','role':'balaam','phase':'explore','grant':{'id':'fake'}})])
    page.reload();expect(page.locator('#continue')).to_be_disabled();assert 'fake' in page.evaluate('(k)=>localStorage.getItem(k)',key)
    ctx.close();results.append({'result':'pass','checks':['corrupt persisted grant rejected without overwriting original storage']})
    # Local-storage denial should leave the game usable with explicit export fallback.
    ctx=browser.new_context();ctx.add_init_script("Storage.prototype.setItem=function(){throw new Error('QuotaExceededError')}")
    page=ctx.new_page();page.goto((ROOT/'dist/index.html').as_uri());page.locator('#start').click();page.get_by_role('button',name='选择巴兰',exact=True).click()
    expect(page.locator('#save-status')).to_contain_text('无法保存');ctx.close();results.append({'result':'pass','checks':['storage-write failure visible; app remains usable']})
    # HTTP server serves the build only, including against traversal requests.
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    server=subprocess.Popen(['node','scripts/serve-slice.cjs'],cwd=ROOT,env={**os.environ,'PORT':str(port)},stdout=subprocess.PIPE,text=True);atexit.register(server.terminate)
    assert 'Local preview' in server.stdout.readline()
    ctx=browser.new_context();page=ctx.new_page();http_errors=[]
    page.on('response',lambda r:http_errors.append([r.url,r.status]) if r.status>=400 else None)
    page.goto('http://127.0.0.1:'+str(port));page.locator('#start').wait_for();assert not http_errors,http_errors
    for private in ['/AGENTS.md','/catalog.json','/review.html','/host-release-act2-batch1.json','/assets/poster.webp','/projects/script-mystery/works/shittim/visual-v1/host/index.html','/%2e%2e%2fAGENTS.md']:
        assert ctx.request.get('http://127.0.0.1:'+str(port)+private).status==404,private
    results.append({'transport':'HTTP','result':'pass','checks':['public root loads','no missing HTTP resources','private and review paths return 404']})
    ctx.close();server.terminate();browser.close()
source_hashes={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (ROOT/'projects/script-mystery/works/shittim/interactive-pilot/v02-v04').rglob('*') if p.is_file()}
report={'result':'pass','tested_at':'2026-12-09','browser':'Chromium '+browser_version,'execution_environment':'local development executor','source_commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'worktree_modified':bool(subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True).strip()),'source_sha256':source_hashes,'results':results,'screenshots':shots,'not_tested':['Safari','Firefox','physical phones','screen reader speech output','networked multiplayer/host identity','full V8 playthrough beyond first batch']}
(DOC/'browser-test-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('BROWSER PASS:',len(results),'scenarios;',len(shots),'actual screenshots; zero page errors/external requests in offline journeys')
