import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':600})
 p.on('pageerror',lambda e:print('ERROR',e))
 js=Path('src/vault.js').read_text().replace('const root=','window.tests={snapshot,transaction,audit,inspect};const root=')
 def route(r):
  if r.request.url.endswith('vault.js'):r.fulfill(body=js,content_type='application/javascript')
  elif r.request.url.split("/")[-1] in ("drive.js","drive-auto.js","recovery.js","core.js"):r.fulfill(path=Path("src",r.request.url.split("/")[-1]),content_type="application/javascript")
  else:r.fulfill(body=Path('src/backup.html').read_text(),content_type='text/html')
 p.route('**/*',route);p.goto('https://test.invalid/backup.html')
 print(p.evaluate("""async()=>{
 const {snapshot,transaction,inspect,audit}=tests;
 localStorage.setItem('game','untouched');
 let t=100000000; Date.now=()=>t;
 const raw=i=>JSON.stringify({trainer:{name:'训练家'.repeat(10),id:42},adv:{n:i},mons:[{uid:1,id:25}]});
 const id=(await inspect(raw(0))).id;
 for(let i=0;i<4;i++){t+=901000;if(!(await snapshot(raw(i))).changed)throw Error('rotation')}
 t+=901000;if((await snapshot(raw(2))).changed)throw Error('duplicate');
 let data=await transaction(id);
 if(data.rows.map(x=>JSON.parse(x.raw).adv.n).join()!=='3,2,1')throw Error('order');
 await transaction(id,p=>{p.rows[1].raw='truncated';return p});
 const broken=await audit(await transaction(id),false);
 if(!broken.includes('未通过'))throw Error('corruption');
 if(!(await snapshot(raw(2))).changed)throw Error('repair');
 data=await transaction(id);
 if(new Set(data.rows.map(x=>x.slot)).size!==3)throw Error('slots');
 document.querySelector('#refresh').click();
 return [broken,await audit(data,false)]
 }"""))
 p.wait_for_selector('section button')
 files=[]
 for i in range(3):
  with p.expect_download() as d:p.get_by_text('校验并下载',exact=True).nth(i).click()
  f=d.value.path();files.append(str(f));obj=json.loads(f.read_text());assert obj['trainer']['id']==42
  assert p.evaluate("raw=>{let restore=JSON.parse(raw);return restore.mons[0].id===25 && localStorage.game==='untouched'}",f.read_text())
 p.locator('#check').set_input_files(files);p.wait_for_function("document.querySelector('#status').textContent.split('与本机备份一致').length===4")
 for w in [280,320,360,430,720]:
  p.set_viewport_size({'width':w,'height':640});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 print('PASS rotation, corruption, repair, 3 exports, reimport validation and 5 widths')
 b.close()
