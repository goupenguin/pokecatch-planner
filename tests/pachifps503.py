from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,json
def show(n):return subprocess.check_output(['git','show','eebf500:chrome/'+n+'.js']).decode()
core=show('core')
versions={'off':'','old':show('game'),'new':Path('chrome/game.js').read_text('utf8')}
def run(b,mode):
 g=versions[mode]
 def cut(a,z):return g[g.index(a):g.index(z,g.index(a))]
 src=(cut('function watchScreen(','// Keep navigation')+cut('  function sugar225','  function batch166')+cut('  function feed218','  function spin166')+cut('  let preview105=0;', "  onWin('pcp-save-ready',render);")+"  onWin('pcp-save-ready',render);") if g else ''
 p=b.new_page(viewport={'width':390,'height':844},offline=True)
 p.set_content("""<main id="screen-casino" class="active" data-tab="pachi"><div id="cs-sum"></div><div id="cs-root"><div class="cs-tabs"></div><div class="cs-pachi"><canvas width="330" height="250"></canvas><button class="cs-pqty">100</button><button class="cs-launch"><i class="cs-betv">500</i></button><button class="cs-auto"></button><b class="cs-ballsv">0</b></div></div><div class="cs-side"><div class="cs-gains"></div></div></main>""")
 p.add_script_tag(content=core)
 r=p.evaluate("""async src=>{
 const dead=()=>false,paused=false,pureAFK=false,shop438=null,push425=null,pending169=null,casinoBatch164=()=>null,candyOwns166=()=>false,saveApplied=1,saveSequence=1,raidHud416=null,onWin=(...a)=>window.addEventListener(...a);
 let manual166=null,saveSnapshot=PCP.slim({trainer:{id:1,since:2},adv:{unlocked:84},items:{coin:750},casino:{stage:0,gauge:5,got:[],shotN:600,n:{paid:0,balls:0,mys:6},sess:{pachi:{balls:20,mid:1,items:{'rare-candy':2}}}}}),saveObject={bag166:{coin:750}},stopped='',clicks=0;
 const manualSafe166=()=>true,end166=x=>stopped=x,draw166=()=>{},run166=()=>{};
 const screen=document.querySelector('main'),q=x=>screen.querySelector(x),canvas=q('canvas'),ctx=canvas.getContext('2d'),count=q('.cs-ballsv'),launch=q('.cs-launch'),gains=q('.cs-gains'),sum=q('#cs-sum');
 launch.onclick=()=>clicks++;
 let stats,reset=()=>stats={queries:0,layout:0,observerMs:0,workMs:0,casinoAnalyze:0,prizePreview221:0,pachiRecovery446:0,pachiReceipt486:0};
 reset();
 for(const k of ['casinoAnalyze','prizePreview221','pachiRecovery446','pachiReceipt486']){
 const fn=PCP[k];PCP[k]=(...a)=>{stats[k]++;return fn(...a)}}
 for(const k of ['closest','matches','querySelector','getClientRects']){
 const f=Element.prototype[k];Element.prototype[k]=function(...a){stats[k==='getClientRects'?'layout':'queries']++;return f.apply(this,a)}}
 class NativeObserver extends MutationObserver{constructor(cb){super(r=>{const t=performance.now();cb(r);stats.observerMs+=performance.now()-t})}}
 const api=src&&eval('(()=>{'+src+';return {balls222,render}})()');
 const frame=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
 const box=()=>q('[data-game425=pachi]'),res={},s=saveSnapshot.casino;
 for(const phase of ['animation','inventory','expanded','auto']){
 if(src&&phase==='expanded'){q('[data-pcp-cs-toggle]').click();box().querySelectorAll('button')[1].click()}
 if(src&&phase==='auto'){
 if(!box().textContent.includes('补结算'))throw Error('preview');
 q('[data-pcp-cs-toggle]').click();
 if(box().textContent.includes('补结算'))throw Error('collapse');
 count.textContent='0';manual166={pachi:true,balance:750,owner:PCP.ugOwner(saveSnapshot),played:0,batches229:0,bag:{},log:{},sugar:0};
 api.balls222(manual166,screen,750,1000);
 if(clicks!==1)throw Error('launch '+stopped);
 }
 let last=await frame(),dt=[];
 for(let i=-6;i<60;i++){
 if(i===0)reset();
 ctx.clearRect(0,0,330,250);
 for(let j=0;j<100;j++)ctx.fillRect(j*47%320,(i+6+j*17)%240,5,5);
 count.textContent=String(80-i);count.style.paddingLeft=(i+6)%2+'px';
 if(phase!=='animation'){
 sum.innerHTML='<span><b>'+i+'</b> coins</span>';
 if(i%6===0)gains.innerHTML='<div><b>stock '+i+'</b></div>'.repeat(24);
 s.shotN++;s.mid++;s.coins=750;
 const t=performance.now();
 window.dispatchEvent(new Event('pcp-save-ready'));
 if(manual166)api.balls222(manual166,screen,750,1100+i);
 stats.workMs+=performance.now()-t;
 }
 const now=await frame();if(i>=0)dt.push(now-last);last=now;
 }
 dt.sort((a,b)=>a-b);res[phase]={...stats,p95:dt[56],max:dt[59],over25:dt.filter(x=>x>25).length,text:src?box().textContent:''};
 }
 if(src){
 count.textContent='0';api.balls222(manual166,screen,750,2000);
 if(stopped||clicks!==1||manual166.played)throw Error('pending');
 s.coins=saveObject.bag166.coin=250;s.paid+=500;s.paidBalls+=100;
 q('.cs-pqty').textContent='50';q('.cs-betv').textContent='250';
 api.balls222(manual166,screen,250,2100);
 if(clicks!==2||manual166.played!==100)throw Error('receipt '+stopped);
 s.coins=saveObject.bag166.coin=0;api.balls222(manual166,screen,0,3000);
 if(!stopped.includes('记录不符')||clicks!==2)throw Error('invalid');
 manual166=null;const prior=box();q('.cs-side').innerHTML='<div class="cs-gains"></div>';await frame();
 if(!box()||box()===prior)throw Error('remount');
 }
 return res
 }""",src)
 p.close()
 return r
with sync_playwright() as pw:
 b=pw.chromium.launch()
 out=[]
 for order in [('off','old','new'),('new','old','off')]:
  row={}
  for mode in order:
   row[mode]=run(b,mode)
  for k in row['old']:
   a,c=row['old'][k],row['new'][k]
   for key in ('text','casinoAnalyze','prizePreview221','pachiRecovery446','pachiReceipt486'):assert a[key]==c[key],(k,key)
   assert c['queries']<a['queries']
  assert row['new']['auto']['layout']==0 and row['old']['auto']['layout']==60
  out.append(row)
 b.close()
Path('dist/pachifps503-verify.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
for row in out:
 for k in row['old']:
  print(k,[[round(row[m][k][v],2) for v in ('p95','max','over25','queries','layout','observerMs','workMs','pachiRecovery446')] for m in ('off','old','new')])

