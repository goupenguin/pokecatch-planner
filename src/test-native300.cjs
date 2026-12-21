const {firefox,chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
for(const engine of [firefox,chromium]){
 const b=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']}:{});try{
 const p=await b.newPage({viewport:{width:320,height:740}}),err=[];p.on('pageerror',e=>err.push(e.message));
 await p.setContent('<!doctype html><main></main>');
 for(const f of ['core','pichu'])await p.addScriptTag({path:'chrome/'+f+'.js'});
 const got=await p.evaluate(key=>{
   const s={seed:{id:123,since:456},eggLaid:0,mons:[{w:'pension',i:132},{w:'pension',i:26,s:true}],eggs:[],incubators:2};
   const roll=PCP.mkRoll(key,456,123),a=PCP.pichu.eggAdvice300;
   let k=3;while(!(roll('egg',k,0)<1/16&&roll('egg',k,0)>1/256&&roll('egg',k-1,0)>.125))k++;
   s.eggLaid=k;
   const msgs=[a(s,key),a({...s,eggLaid:k-1},key),a({...s,eggWait165:1},key),a({...s,eggEstimated165:true},key),a({...s,eggs:[{},{}]},key)];
   s.mons[1].s=false;msgs.push(a(s,key));
   return msgs;
 },require('./data/wild.json').key);
 ['下一颗预计会闪','第 2 颗','奖励蛋','还没确认','腾出','闪光亲本'].forEach((v,i)=>assert(got[i].includes(v),got[i]));
 const code=fs.readFileSync('chrome/game.js','utf8');
 await p.evaluate(()=>{window.mock={};window.paused=window.pureAFK=false;window.dead=()=>false;window.rewardNative174=()=>{};window.watchScreen=(id,f)=>mock[id]=f;window.opened=[];window.__pcpOpen=()=>opened.push(window.__pcpOpenJump)});
 await p.addScriptTag({content:code.slice(code.indexOf('(function nativeRoutes169()'),code.indexOf('function nativeHint('))});
 const cases=[
 ['pension','孵蛋预测','<details data-pcp=eggs171><summary>蛋</summary>预测</details>'],
 ['pension','寄养倒计时','<button data-pcp-pen-toggle aria-expanded=false onclick="this.setAttribute(\'aria-expanded\',true)">寄养</button>'],
 ['team','练级详情','<details data-pcp=team-eta-fold><summary>队伍</summary>练级</details>'],
 ['team','培养评分','<div data-pcp-native-score="90">培养</div>'],
 ['trade','交换统计','<div data-pcp=market72><details><summary>交换</summary>数量</details></div>'],
 ['underground','今日计划','<div data-pcp-ug-route>派遣<button data-pcp-ug-toggle aria-expanded=false onclick="this.setAttribute(\'aria-expanded\',true)">路线</button></div>'],
 ['underground','地下配队','<div data-pcp-ug-plan>推荐</div>'],
 ['raid','团战','<div data-pcp=raid8>团战</div>'],
 ['raid','对战塔','<div data-pcp=tower-advice><details><summary>塔</summary>阵容</details></div>'],
 ['casino','本次收益','<div data-pcp=casino-helper>收益</div>']];
 for(const [name,label,html] of cases){
  await p.evaluate(([name,html])=>{
   const id='screen-'+name;document.querySelector('main').innerHTML='<div class="active" id="'+id+'">'+html+'<div style="height:900px"></div></div>';mock[id]();
  },[name,html]);
  await p.locator('nav button').getByText(label,{exact:true}).click({timeout:3000});
  await p.waitForFunction(()=>document.querySelector('.active').firstElementChild.getBoundingClientRect().bottom>0,null,{timeout:2500});
  assert.equal(await p.locator('details:not([open]),[aria-expanded=false]').count(),0,label);
  assert.equal(await p.evaluate(()=>opened.length),0,label);
 }
 await p.evaluate(()=>document.querySelector('[data-pcp=casino-helper]').remove());
 await p.getByText('本次收益',{exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>opened),['casino']);assert.deepEqual(err,[]);
 console.log(engine.name(),got,cases.length,'native controls and missing-target fallback PASS');
 }finally{await b.close()}
}
})().catch(e=>{console.error(e);process.exitCode=1});
