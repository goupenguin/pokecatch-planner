"""Run the main-team handlers in a six-slot fixture without a real save."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
s=Path('src/game.js').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=360,height=640))
 p.set_content("""<style>.slot,.pc-cell{display:inline-block;width:45px;height:60px;background:#eee}#pc-grid{padding:24px}</style>
 <div id="screen-team" class="active"><input id="pc-search"><div id="team-slots"></div><div id="pc-grid"></div></div>""")
 for name in ['core','calc']:p.add_script_tag(path='src/'+name+'.js')
 p.add_script_tag(content="""
 const conflict103=()=>false,control20={valid:()=>true};const sleep=ms=>new Promise(r=>setTimeout(r,ms)),dead=()=>false,waitSel=async s=>document.querySelector(s[0]);
 const offerSave=()=>{},autoTake=()=>true,autoFree=()=>{},busy=false,paused=false;
 const slots=document.querySelector('#team-slots'),grid=document.querySelector('#pc-grid');
 let state,team,drag,actions,mode,original;
 const rawSave=()=>JSON.stringify(state),parsedSave=()=>state;
 function draw(){
   slots.innerHTML=Array.from({length:6},(_,i)=>'<div class="slot" data-uid="'+(team[i]||'')+'">'+(team[i]||'-')+'</div>').join('');
   grid.innerHTML=state.mons.filter(m=>!team.includes(m.uid)).map(m=>'<span class="pc-cell" data-uid="'+m.uid+'">'+m.uid+'</span>').join('');
 }
 document.addEventListener('pointerdown',e=>{drag=e.target;if(mode==='refresh'){mode='';draw()}});
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag)return;
   const el=document.elementFromPoint(e.clientX,e.clientY),i=[...slots.children].indexOf(el);
   const uid=drag.dataset.uid,from=team.indexOf(uid),next=team.slice();drag=null;
   if(i>=0){if(from>=0)next[from]=team[i];next[i]=uid}
   else if(grid.contains(el)&&from>=0)next.splice(from,1);
   else return;
   if(!PCC.teamLegal(next.map(u=>({u,i:state.mons[+u-1].id})),PCC.BOSSRULE.plain))return;
   actions++;team=next;setTimeout(draw,mode==='late'?240:0);
   if(mode!=='unsaved')setTimeout(()=>state.team=next.slice(),280);
 });
 """+s[s.index('  let setTeamBusy=false'):s.index('  async function runSetTeam')]+s[s.index('  function storyMove'):s.index("  onWin('message',async e=>{\n    // 先筛")]+"""
 window.trySwitch=async m=>{
   mode=m;actions=0;team=['1','2','3','4','5','6'];
   state={adv:{chapter:0,unlocked:0,badges:[]},trainer:{id:1,since:1},team:team.slice(),
     mons:[1,4,3,6,5,7,70061,8,9,10].map((id,i)=>({uid:String(i+1),id,level:10,rank:0}))};
   let goal=['7','8','3','1','5','6'];
   if(mode==='short')goal=['1','2','3'];
   if(mode==='stale')state.mons[6].level++;
   if(mode==='occupied')state.candy={run:{mons:[{src:'7'}]}};
   if(mode==='region'){state.link={side:'from',to:'johto'};state.mons[6].reg='johto'}
   if(mode==='illegal')goal[3]='4';
   draw();
   const r=await doSetTeam(goal,goal.map(u=>state.mons[+u-1].id),[],()=>{},{levels:goal.map(()=>10)});
   return [r.ok,actions,team.join()===goal.join(),r.msg];
 };
 """)
 for mode in ['normal','late','refresh','short','illegal','stale','occupied','region','unsaved']:
  ok,n,match,msg=p.evaluate('m=>trySwitch(m)',mode)
  print(mode,ok,n,msg)
  if mode=='unsaved':assert not ok and match
  elif mode in ('illegal','stale','occupied','region'):assert not ok and not n
  else:assert ok and match
 b.close()
