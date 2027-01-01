'use strict';
// Exercise the actual build entirely in memory, including in pre-release worktrees.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const vm=require('node:vm'),zlib=require('node:zlib'),crypto=require('node:crypto');
const play=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {userScript,packedScripts}=require('../scripts/classic-build.cjs');
const manifest=require('../chrome/manifest.json');
const root=path.resolve(__dirname,'..','chrome');
const files=new Map(fs.readdirSync(root,{recursive:true}).map(f=>f.replaceAll('\\','/'))
  .filter(f=>/\.(js|css|html|json|woff2)$/.test(f)).map(f=>[f,fs.readFileSync(path.join(root,f),'utf8')]));
const source=userScript(files),scripts=packedScripts(files);
new vm.Script(source,{filename:'pcplanner.user.js'});
const compressed=source.match(/const compressed='([^']+)'/)[1];
const pack=JSON.parse(zlib.gunzipSync(Buffer.from(compressed,'base64')));
const shared=Object.keys(pack).filter(name=>Array.isArray(pack[name]));
const local=f=>scripts.get(f).replaceAll('globalThis.browser','browser').replaceAll('globalThis.chrome','chrome')
  .replaceAll('window.browser','browser').replaceAll('window.chrome','chrome');
const scope='(function(browser,chrome,fetch,Worker){\n'+manifest.content_scripts[0].js.map(local).join('\n;\n')+
  '\n;(function(){\n'+local('compute.js')+'\n;'+local('bg.js')+'\n})();\n})(api,api,get,localWorker403);';
assert.ok(source.includes(scope),'static local code, scope and manifest order must be unchanged');
const head=source.split('// ==/UserScript==')[0];
assert.match(head,/@grant\s+none/);
assert.equal(head.match(/@version\s+(\S+)/)[1],manifest.version);
for(const key of ['updateURL','downloadURL'])assert.equal(head.match(new RegExp('@'+key+'\\s+(\\S+)'))?.[1],
  'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js');
assert.doesNotMatch(source,/localStorage\s*\.\s*setItem\s*\(\s*['"]gachamon-save-v1/);
const expected={};
for(const name of shared){
  expected[name]=crypto.createHash('sha256').update(scripts.get(name)).digest('hex');
  pack[name]=scripts.get(name);
}
for(const name of ['core.js','calc.js','compute.js','save-worker.js'])assert.ok(shared.includes(name),name);
const oldBundle=zlib.gzipSync(JSON.stringify(pack),{level:9}).toString('base64');
const grid='data/ug.json';
expected[grid]=crypto.createHash('sha256').update(files.get(grid)).digest('hex');
const beforeGrid=zlib.gzipSync(JSON.stringify({...pack,[grid]:files.get(grid)}),{level:9}).length;
const afterGrid=zlib.gzipSync(JSON.stringify(pack),{level:9}).length;
assert.ok(beforeGrid-afterGrid>200000,'grid compression savings');
const bytes=Buffer.byteLength(source),localBytes=Buffer.byteLength(scope);
// Keep the measured baseline available to shallow checkouts. In a full tree,
// verify the breakdown and asset inventory against the actual release blob.
const before=7895235;
const ref=require('node:child_process').spawnSync('git',['show','702fcea:pcplanner.user.js'],
  {cwd:root,maxBuffer:16<<20,windowsHide:true});
if(ref.status===0){
  const original=ref.stdout.toString('utf8');
  const bundle=original.match(/const compressed='([^']+)'/)[1];
  const originalScope=original.slice(original.indexOf('(function(browser,chrome,fetch,Worker){'),
    original.lastIndexOf('})(api,api,get,localWorker403);')+'})(api,api,get,localWorker403);'.length);
  assert.deepEqual([ref.stdout.length,Buffer.byteLength(originalScope),bundle.length],[before,3393207,4488604]);
  const originalPack=JSON.parse(zlib.gunzipSync(Buffer.from(bundle,'base64')));
  // CF682 moved the factory block handler into the shared event worker.
  // HUD782 retired legacy away mode. SIZE855 also excludes the unused test guard.
  assert.deepEqual(Object.keys(originalPack).filter(name=>!Object.hasOwn(pack,name)).sort(),
    ['action-guard569.js','away306.js','blocworker.js']);
  assert.ok(Object.hasOwn(pack,'evtworker.js'));
  assert.match(files.get('app.js'),/spawnWorker588\('evtworker\.js\?[^\n]*'bloc'\)/);
}
console.log('702fcea bytes',before,'local',3393207,'bundle',4488604,'other',13424);
console.log('candidate bytes',bytes,'local',localBytes,'bundle',compressed.length,'other',bytes-localBytes-compressed.length);
console.log('saved',before-bytes,'bytes',((1-bytes/before)*100).toFixed(2)+'%',shared.length,'shared files');
assert.ok(oldBundle.length-compressed.length>750000,'same-input gzip savings');
assert.ok(bytes<before,'must beat 702fcea');

async function smoke(engine){
  const browser=await play[engine].launch({headless:true});
  try{
    const page=await browser.newPage(),errors=[];
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    const host='https://pokecatch-online.app/';
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(url===host)return route.fulfill({contentType:'text/html',headers:{
        'Content-Security-Policy':"script-src 'self' blob:; worker-src blob:"
      },body:'<!doctype html><meta charset="utf-8"><body><div id="app"></div><script src="/local.js"></script>'});
      if(url===host+'local.js')return route.fulfill({contentType:'text/javascript; charset=utf-8',
        body:engine==='firefox'?source.replaceAll('\n','\r\n'):source});
      if(url.startsWith('https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/version.json'))
        return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{version:'99.0.0',revision:'a'.repeat(40)}});
      return route.abort();
    });
    await page.addInitScript(fallback=>{
      if(fallback)Uint8Array.fromBase64=undefined;
      window.saveWrites=0;
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key==='gachamon-save-v1'){top.saveWrites++;throw Error('game save write')}
        return set.call(this,key,value);
      };
    },engine==='firefox');
    await page.goto(host);
    await page.locator('[data-pcp=btn]').evaluate(b=>b.click());
    const panel=page.locator('iframe[data-pcp=panel][data-health=ok]');
    await panel.waitFor();
    const result=await panel.evaluate(async(frame,names)=>{
      const {api,get,localWorker403}=frame._pcpLocal;
      const hashes={};
      for(const name of names){
        const bytes=await (await get(api.runtime.getURL(name))).arrayBuffer();
        const hash=await crypto.subtle.digest('SHA-256',bytes);
        hashes[name]=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      }
      window.Game={S:{trainer:{id:1,since:2}}};
      window.Cloud={user:{},friends:{loaded:true,list:[{uid:'qa',status:'accepted',lend:[{u:4,id:25,level:92}]}]}};
      const cards=window.__pcpLoanBridge588.readBattleLoans588();
      const worker=localWorker403(api.runtime.getURL('save-worker.js'));
      const reply=await new Promise((resolve,reject)=>{
        setTimeout(()=>reject(Error('worker timeout')),8000);
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=e=>reject(Error(e.message));
        worker.postMessage({type:'timeTick',id:600});
      });
      worker.terminate();
      const update=await api.runtime.sendMessage({pcp:'checkPublicVersion',force:true});
      const {pcpPubUpdate}=await api.storage.local.get('pcpPubUpdate');
      return {hashes,cards,reply,update,version:pcpPubUpdate?.version,writes:window.saveWrites,save:localStorage.getItem('gachamon-save-v1')};
    },[...shared,grid]);
    assert.deepEqual(result.hashes,expected);
    assert.match(result.cards[0].key,/^live:[a-z0-9]+$/);
    assert.match(result.cards[0].group,/^[a-z0-9]+$/);
    assert.deepEqual(result.cards.map(({key,group,...c})=>c),[{i:25,l:92,r:0,s:0,sb:10,tier:0,bonus:0}]);
    assert.deepEqual(result.reply,{type:'timeTickResult',id:600,unchanged:true});
    assert.equal(result.update,'update');
    assert.equal(result.version,'99.0.0');
    assert.equal(result.writes,0);
    assert.equal(result.save,null);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine,'CSP without eval, shared SHA-256, VX588A, localWorker403, openPlanner403, update431, zero save writes');
  }finally{await browser.close()}
}
(async()=>{for(const engine of ['chromium','firefox'])await smoke(engine)})()
  .catch(error=>{console.error(error);process.exitCode=1});
