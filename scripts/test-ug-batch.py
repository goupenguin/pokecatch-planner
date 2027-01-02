"""Native three-slot picker, floors, confirmation and partial dispatch in an isolated fixture."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from legacy_browser216 import launch216
src=Path('chrome/game.js').read_text()
def part(a,b):
 i=src.index(a)
 return src[i:src.index(b,i)]
with sync_playwright() as pw:
 b=launch216(pw,executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':800})
 errors=[]
 p.on('pageerror',lambda e:print(e,flush=True) or errors.append(str(e)))
 p.set_content('''<style>.slot,.pc-cell{display:inline-block;width:40px;height:48px;background:#eed}#evt-pick{display:none;position:fixed;inset:0;background:white}#evt-pick.open{display:block}#evt-pc{padding:20px}</style>
 <div id="screen-underground" class="active"><div id="ug-root"><div data-ug-bays></div></div></div>
 <section id="evt-pick"><div id="evt-pick-head"></div><div id="evt-team"></div><input id="evt-search"><div id="evt-pc"></div><button data-evt-close>Close</button></section>''')
 for name in ['combat-core569','core','calc','joint-loans','ug-batch','team-switch630']:p.add_script_tag(path='chrome/'+name+'.js')
 p.add_script_tag(content=part("let stopped588=","function teardownGame588(")+part("function receiptReader712(","// Optional public signal")+part("let bossClient677,verifiedClient736;","function undergroundSnap106(")+part("const nodes588=","const pcpDomCache588=")+"""
 const B={runtime:{getURL:path=>new URL(path,"https://offline.invalid/").href,getManifest:()=>({version:"6.6.4"})}};
 let batchTurbo566,verifyLoansMem566,warmLoanWorker566;
 const cloudLiveList566=()=>null,refreshFriendBridge570=async()=>null,bridgeLoading709=()=>false;
 const ugBatch=PCP.ugBatch.createBatch(),ugReadCache566={raw:'',key:'',s:null,roster:null};
 let saveApplied=1,saveSequence=1,ugBlock205='',ugRead205=null,localDayPlan=null,ugRouteSig='',release106='';
 const program8=()=>null,conflict103=()=>!!document.querySelector('#modal-root.open .cl-warn');
 const waiting=new Set();
 """+part('function nativeOptimizing(', 'let fillOpenPicker=')+part('  function switchController(){','  const events=[];')+"""
 const control20={switchController,valid:lease=>lease===true&&!paused,wait:async ms=>{await sleep(ms);return !paused}};
 const mapActions={confirmLease20:control20.valid};
 """+part("const ugThemeWords565=","let syncNativeStarts602;")+part("  const ugCore565=","  const ugActive=")+part("let ugUnified568=null;", "let ugSearch=")+part("function undergroundSnap106(","let quietTeam34=")+"""
 const sleep=ms=>new Promise(r=>setTimeout(r,ms)),waitSel=async ss=>document.querySelector(ss[0]);
 const picker=document.querySelector('#evt-pick'),pc=document.querySelector('#evt-pc'),slots=document.querySelector('#evt-team');
 const grid=document.querySelector('[data-ug-bays]'),names=PCP_NAMES.biome,species={},onWin=(...args)=>window.addEventListener(...args);
 const rawSave=()=>JSON.stringify(state),readFullSaveForTeam=()=>state,tabOwner={tick:()=>true},dead=()=>false,ugActive=()=>true,autoTake=()=>true,autoFree=()=>{},offerSave=()=>{},refreshBays=()=>{},escUg=x=>String(x);
 let saveObject; const saveRaw=null,parsedSave=()=>state;
 """+part('function snapshot20(', 'const parsedSave=')+"""
 """+part("  function owner179(","  function eligible179(")+part("  function savedSlots440(","  function readFullSaveForTeam(")+part("  let arRawStr=","  function advNow()")+"""
 let state,saveSnapshot,team,drag,setTeamDragSeq=0,ugPinned8,ugPreference='legend',ugGem745=null,ugStartPref602=0,paused=false,pureAFK=false,fillOpenPicker,setTeamBusy=false,busy=false;
 function draw(){
   slots.innerHTML=team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');
   pc.innerHTML=state.mons.filter(m=>!team.includes(m.uid)).map(m=>'<span class="pc-cell" data-uid="'+m.uid+'">'+m.id+'</span>').join('');
 }
 document.addEventListener('pointerdown',e=>drag=e.target);
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag||!drag.classList.contains('pc-cell'))return;
   const idx=[...slots.children].indexOf(document.elementFromPoint(e.clientX,e.clientY));
   if(idx>=0)team[idx]=drag.dataset.uid;
   drag=null;draw();
 });
 picker.querySelector('[data-evt-close]').onclick=()=>picker.classList.remove('open');
 """+part('function friendSlots472(', 'function cloudFriendTier555(')+part('const rosterWait709=', 'function freshBridge570(')+part('async function readRoster709(', 'function cloudRead566(')+part('  let scope507=', '  function dropLoanWorker566(')+part('  function readDomCards(', '  function offerSig689(')+part('const busyCell620=','function friendCard472(')+part('  const yieldFast566=','  async function runSetTeam')+part('  function pickerProblem669(','  async function doSetTeam(')+part('  // A batch is owned','  async function paint(){if(dead()||paused||!ugActive()')+"""
 window.setup=(n,fail=false)=>{
   const themes=Object.keys(names).slice(0,4);
   window.sent=[];window.times=[];note8='';ticket8=null;
   state={trainer:{id:'test',since:10},adv:{chapter:1,unlocked:10},eventTeams:{},
     under:{extra:3,best:100,day:PCP.ugDate(),used:{},next:themes,sent:10-n,slots:[]},
     mons:Array.from({length:12},(_,i)=>({uid:String(i+1),level:30,id:i+1}))};
   const plan=themes.slice(0,n).map((b,bay)=>({b,bay,wave:0,start:[25,50,75,100][bay],team:state.mons.slice(bay*3,bay*3+3).map(m=>m.uid)}));
   grid.innerHTML=themes.map((t,i)=>'<div class="ug-bay idle" data-bay="'+i+'"><span class="ug-theme">'+names[t]+'</span><select data-ug-from="'+i+'">'+[1,25,50,75,100].map(v=>'<option>'+v+'</option>').join('')+'</select><button data-ug-slot="'+i+'.0">pick</button><button data-ug-go="'+i+'">go</button></div>').join('');
   grid.onclick=e=>{
     if(e.target.hasAttribute('data-ug-slot')){
       const i=+e.target.dataset.ugSlot.split('.')[0];
       team=state.eventTeams['under:'+i]||=['','',''];
       picker.querySelector('#evt-pick-head').innerHTML='<h2>队伍 '+(i+1)+'</h2><span class="ug-theme">'+names[themes[i]]+'</span>';
       draw();picker.classList.add('open');
     }else if(e.target.hasAttribute('data-ug-go')){
       const i=+e.target.dataset.ugGo,from=+e.target.parentNode.querySelector('select').value;
       times.push(Date.now());sent.push([i,from,state.eventTeams['under:'+i].slice()]);
       if(fail==='failure'&&i===1)return;
       if(fail==='slow'){
         const el=e.target.parentNode,scheduled=state;
         grid.querySelectorAll('[data-ug-go]').forEach(x=>x.disabled=true);
         setTimeout(()=>{if(state!==scheduled)return;el.classList.remove('idle');grid.innerHTML=grid.innerHTML;
           grid.querySelectorAll('[data-ug-go]').forEach(x=>x.disabled=false)},i===1?2300:550);
       }
       state.under.slots.push({bay:i,from,theme:themes[i],mons:state.eventTeams['under:'+i].map(uid=>state.mons[+uid-1])});
       if(i===0&&fail==='wrong-cave')state.under.slots.at(-1).theme=themes[1];
       if(i===0&&fail==='wrong-form')state.under.slots.at(-1).mons[0]={...state.under.slots.at(-1).mons[0],id:25};
       if(i===0&&fail==='sync'){
         const pending=state.under.slots.at(-1);delete pending.theme;
         setTimeout(()=>{pending.theme=themes[0]},900);
       }
       state.under.sent++;if(fail!=='slow')e.target.parentNode.classList.remove('idle');
     }
   };
   saveObject=state;saveSnapshot=PCP.slim(state);mount8(grid,saveSnapshot,PCP.ugRoster(saveSnapshot),{res:{plan}});
 };
 """)
 # Additional shift projection on the native dispatch panel. Do not touch
 # the original confirmations, deadlines or any of the nine cases below.
 p.evaluate("""()=>{
   setup(2);
   const now=Date.now(),plan=offer8.planEntry.res.plan;
   saveSnapshot.team=[61,62,63,64,65,66];
   saveSnapshot.under.slots=[{bay:3,end:now+900000,mons:[71,72,73]}];
   const shift={on:true,saved216:['home'],owner:PCP.ugOwner(saveSnapshot),end:now+1800000};
   activeShift216=()=>shift;
   plan[0].seconds=1200;plan[0].value=5;
   plan[1].seconds=2100;plan[1].value=3;
   const result={res:{goal:'legend',plan,route:plan}};
   for(let i=0;i<3;i++)mount8(grid,saveSnapshot,PCP.ugRoster(saveSnapshot),result);
 }""")
 horizon=p.locator('#ug-root [data-pcp-batch8] [data-horizon216]')
 assert horizon.count()==1
 for w,h in [(280,680),(760,360),(360,800)]:
  p.set_viewport_size({'width':w,'height':h})
  assert horizon.evaluate('(n)=>n.scrollWidth<=n.clientWidth+1')
  text=horizon.inner_text()
  assert '截止前可回 1 队' in text and '跨截止 1 队' in text and '少 5.00' in text,text
 assert p.evaluate('sent.length')==0 and not errors
 p.evaluate('()=>{activeShift216=()=>null;show8()}')
 assert horizon.count()==0
 print('PASS underground projected return, hold and delay cost with no dispatch')
 for n,mode in [(1,'ok'),(2,'ok'),(3,'ok'),(4,'ok'),(1,'cancel'),(1,'changed'),(4,'slow'),(4,'stop'),(3,'failure'),(2,'wrong-cave'),(2,'wrong-form'),(2,'sync')]:
  p.evaluate('a=>setup(...a)',[n,mode])
  p.locator('[data-batch8=prepare]').click()
  try:p.locator('[data-batch8=send]').wait_for(timeout=25000)
  except Exception:
   print(errors,p.locator('[data-pcp-batch8]').inner_text());raise
  assert p.evaluate('sent.length')==0
  if mode=='changed':p.select_option('[data-ug-from="0"]','1')
  p.locator('[data-batch8='+('cancel' if mode=='cancel' else 'send')+']').click()
  if mode=='stop':
   try:p.wait_for_function('sent.length===1')
   except Exception:
    print(p.evaluate('[note8,sent]'),errors);raise
   p.locator('[data-batch8=cancel]').click()
  p.wait_for_function('!ugBatch.busy',timeout=30000)
  if mode=='slow':
   ts=p.evaluate('times')
   assert len(ts)==4 and ts[2]-ts[1]>=2600 and min(b-a for a,b in zip(ts,ts[1:]))>=1200,(ts,p.evaluate("note8"))
  actual=p.evaluate('sent')
  print(n,mode,actual,errors)
  if mode in ('wrong-cave','wrong-form'):
   message=p.evaluate('note8')
   assert ('洞穴回执不符' if mode=='wrong-cave' else '成员顺序或形态回执不符') in message and '未自动重试' in message,message
  if mode=='sync':
   first,second=p.evaluate('times')
   assert second-first>=2100,(first,second)
  count=n if mode in ('ok','slow','sync') else 1 if mode in ('stop','wrong-cave','wrong-form') else 2 if mode=='failure' else 0
  assert actual==[[i,(i+1)*25,list(map(str,range(i*3+1,i*3+4)))] for i in range(count)] and not errors
 b.close()
