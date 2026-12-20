"""Exercise the actual picker and drag code against an isolated six-slot UI."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
src=Path('src/game.js').read_text()
def part(a,b):
 i=src.index(a)
 return src[i:src.index(b,i)]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':740})
 p.set_content('''<style>.slot,.pc-cell{display:inline-block;width:45px;height:60px;background:#edc}#evt-pc{padding:30px;height:170px}</style>
 <section id="evt-pick" class="open"><div id="evt-pick-head"><i class="evt-legends"></i></div><div id="evt-team"></div><input id="evt-search"><div id="evt-pc"></div></section>''')
 for name in ['core','calc']:p.add_script_tag(path='src/'+name+'.js')
 p.evaluate('s=>PCC.setData({species:s})',__import__('json').loads(Path('src/data/species.json').read_text()))
 p.add_script_tag(content="""
 const conflict103=()=>false;let setTeamDragSeq=0,drag=null,actions=0,stop=false,interrupt=false,rerender=false;
 const sleep=ms=>new Promise(r=>setTimeout(r,ms)),waitSel=async ss=>document.querySelector(ss[0]);
 const picker=document.querySelector('#evt-pick'),grid=document.querySelector('#evt-pc'),slots=document.querySelector('#evt-team');
 const mons=[6,144,3,4,5,7,70061,145,8,9,10,11].map((id,i)=>({uid:String(i+1),id}));
 const readFullSaveForTeam=()=>({mons}),offerSave=()=>{};
 let team=[];
 function draw(){
   slots.innerHTML=team.map(u=>'<div class="slot" data-uid="'+u+'">'+u+'</div>').join('');
   grid.innerHTML=mons.filter(m=>!team.includes(m.uid)).map(m=>'<span class="pc-cell" data-uid="'+m.uid+'">'+m.id+'</span>').join('');
 }
 document.addEventListener('pointerdown',e=>{drag=e.target;if(interrupt)stop=true;if(rerender){rerender=false;draw()}});
 document.addEventListener('pointercancel',()=>drag=null);
 document.addEventListener('pointerup',e=>{
   if(!drag)return;
   const el=document.elementFromPoint(e.clientX,e.clientY),idx=[...slots.children].indexOf(el);
   const uid=drag.dataset.uid,from=team.indexOf(uid);
   if(idx>=0){if(from>=0)team[from]=team[idx];team[idx]=uid}
   else if(grid.contains(el)&&from>=0)team[from]='';
   actions++;drag=null;draw();
 });
 """+part('  async function setTeamDrag','  async function runSetTeam')+part('  function nextEventMove','  async function doSetTeam(')+"""
 window.run=async(mode)=>{
   stop=false;actions=0;interrupt=mode==='stop';rerender=mode==='refresh';
   team=['1','2','3','4','5','6'];draw();
   if(mode==='late'){slots.innerHTML='';setTimeout(draw,170)}
   const ids=mode==='illegal'?['1','7','3','4','5','6']:['7','8','3','4','5','6'];
   try{
    await doSetEventTeam(mode==='candy'?'candy':'zone:144',6,ids,ids.map(x=>mons[x-1].id),[],()=>{},{picker,check:()=>{if(stop)throw Error('manual')}});
    return [team,actions,'ok'];
   }catch(e){return [team,actions,e.message]}
 };
 """)
 for mode in ['normal','candy','late','refresh','illegal','stop']:
  team,n,msg=p.evaluate('v=>run(v)',mode)
  print(mode,team,n,msg)
  if mode in ['illegal','stop']:assert n==0 and msg!='ok'
  else:assert team==['7','8','3','4','5','6'] and msg=='ok'
 # Exercise the real trusted entry handler with separate shell and slot paints.
 q=b.new_page()
 q.set_content('<button data-lz-team="144">pick</button><section id="evt-pick"></section>')
 errors=[]
 q.on('pageerror',lambda e:errors.append(str(e)))
 q.add_script_tag(path='src/core.js')
 q.add_script_tag(content="""
 const saveSnapshot={seed:{id:1,since:2}};
 let economy110=false,opening=null,paused=false,pureAFK=false,ready=0;
 const visible=el=>el.classList.contains('open'),fightOf=()=>({k:'boss'}),bindPk=()=>{},kick=()=>ready++;
 const pk=document.querySelector('section');
 function stage(){
   setTimeout(()=>pk.className='open',100);
   setTimeout(()=>pk.innerHTML='<div id="evt-team">'+('<div class="slot"></div>'.repeat(6))+'</div><input id="evt-search"><div id="evt-pc"></div>',400);
 }
 """+part("  document.addEventListener('click',event=>{\n    if(!event.isTrusted||paused||pureAFK)return;\n    const entry=event.target.closest('[data-raid-edit]",'  const monOf=u=>SNAP'))
 q.click('button')
 q.evaluate('stage()')
 q.wait_for_function('ready===1',timeout=1800)
 assert q.evaluate("opening.target==='zone:144' && pk.querySelectorAll('.slot').length===6")
 q.evaluate(" opening=null;pk.className='';pk.innerHTML='';ready=0")
 q.click('button')
 q.keyboard.press('Escape')
 q.evaluate('stage()')
 q.wait_for_timeout(600)
 assert q.evaluate('ready===0 && !opening')
 q.evaluate("""()=>{const el=document.querySelector('button');el.removeAttribute('data-lz-team');el.setAttribute('data-cr-team','');opening=null;pk.className='';pk.innerHTML='';ready=0}""")
 q.click('button')
 q.evaluate('stage()')
 q.wait_for_function('ready===1',timeout=1800)
 assert q.evaluate("opening.target==='candy'")
 assert q.evaluate("opening.event216.owner===PCP.ugOwner(saveSnapshot) && opening.event216.size===6 && opening.event216.day===PCP.ugDate()")
 assert not errors,errors
 print('PASS delayed dialog shell, delayed slots and early manual cancellation')
 b.close()
