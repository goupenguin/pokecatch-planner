'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright'),engine=process.env.ENGINE407||'firefox';
const read=p=>fs.readFileSync(p,'utf8'),html=read('chrome/planner.html').split('<script')[0].replace(/<link[^>]+>|<img[^>]+>/g,'');
const app=read('chrome/app.js'),ver=JSON.parse(read('version.json'));
const render=app.slice(app.indexOf('async function showPubBanner'),app.indexOf('function showVer()'));
(async()=>{
  const browser=await play[engine].launch({headless:true});
  fs.mkdirSync('dist/ff682',{recursive:true});
  try{
    for(const [width,height] of [[390,844],[820,1180],[1280,800]]){
      const page=await browser.newPage({viewport:{width,height}});
      await page.setContent(html);
      await page.addStyleTag({content:read('chrome/style.css')});
      await page.evaluate(v=>{
        document.querySelector('#tabs').innerHTML='<button class="on">今日</button><button>培养</button><button>设置</button>';
        const u={version:v.version,revision:'b'.repeat(40),summary:v.releaseNotes||v.summary};
        window.esc=s=>s.replaceAll('<','&lt;');
        window.browser={runtime:{id:'test',getManifest:()=>({version:'6.5.38',browser_specific_settings:{gecko:{}}})},
          storage:{onChanged:{addListener(){}},local:{get:async()=>({pcpPubUpdate:u})}}};
      },ver);
      await page.addScriptTag({content:render});
      const check=await page.evaluate(async()=>{
        await showPubBanner();
        const b=document.getElementById('pubbanner'),a=b.querySelector('a');
        const r=b.getBoundingClientRect(),t=document.getElementById('tabs').getBoundingClientRect(),x=a.getBoundingClientRect();
        await showPubBanner();
        return [r.right<=innerWidth,r.bottom<=t.top,r.height>20,b.scrollWidth<=b.clientWidth,
          document.elementFromPoint(x.left+4,x.top+10)===a,a===b.querySelector('a'),b.textContent.includes('从文件安装'),a.href.includes('b'.repeat(40))];
      });
      await page.screenshot({path:'dist/ff682/'+engine+'-'+width+'.png'});
      assert.ok(check.every(Boolean),JSON.stringify(check));
      const compact=await page.evaluate(async()=>{
        const box=document.getElementById('pubbanner'),d=box.querySelector('details');
        d.querySelector('summary').click();
        await showPubBanner();
        const stable=d.open&&box.contains(d)&&d.innerText.includes('从文件安装');
        browser.storage.local.get=async()=>({pcpPubError:true,pcpPubErrorReason:'network'});
        await showPubBanner();
        const retry=box.querySelector('#retry-pub431'),bounds=retry.getBoundingClientRect();
        const canRetry=retry===document.elementFromPoint(bounds.left+8,bounds.top+12);
        retry.disabled=true;retry.textContent='重试中…';
        await showPubBanner();
        return [stable,canRetry,!retry.disabled,retry.textContent==='立即重试',
          box.clientHeight<=52,box.scrollWidth<=box.clientWidth,box.textContent.includes('5分钟后重试')];
      });
      assert.ok(compact.every(Boolean),JSON.stringify(compact));
      await page.close();console.log('PASS FF682',engine,width,height);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
