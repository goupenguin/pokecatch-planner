'use strict';
// Pinned local clients. All pages and saves belong to a fresh test profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {official,worker}=require('./boss677.official.cjs');
const {selected,expose}=require('./client673.cjs');
const root=path.resolve(process.env.PCP_DIST633||'dist/boss677');
assert(['06354','0640'].includes(selected?.id));
const read=f=>fs.readFileSync(path.join(root,'public-'+selected.id+f),'utf8');
const boot=read('-boot.js').replaceAll('\r\n','\n'),start=boot.indexOf('d='+String.fromCharCode(96)+'\n  <div id="app"')+3;
assert(start>3);
const shell=boot.slice(start,boot.indexOf(String.fromCharCode(96),start)),css=read('.css');
const entry=selected.tail.split('(')[0];
const app=expose(read('-app.js'),'client677').replace('window.client677='+selected.name+'}', 'window.client677='+selected.name+';window.start677='+entry+'}');
const host='https://pokecatch-online.app/',gameFile=host+'bundle/app.'+selected.hash.slice(0,10)+'.js';
assert(boot.includes(gameFile)&&boot.includes(selected.build)&&app.includes('window.start677='+entry+'}'));
function settings(build,auto685){
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris'}).format(Date.now());
  localStorage.setItem('pokecatch.dayfile',JSON.stringify({day}));
  if(auto685)localStorage.setItem('pokecatch.whatsnew',String(Date.now()));
  window.ONLINE=1;window.BUILD=build;window.LANG_PICK={pref:'fr',lang:'fr',LANGS:['fr']};
  window.Theme={on(){},get:()=> 'dark',pref:'dark',resolved:()=> 'dark',set(){},apply(){}};
}
async function battle({ticks,seed,change,live,packed,runtime,account,auto685}){
  const a=window.client677,G=a.Game,B=a.Adventure;
  const existing=localStorage.getItem('gachamon-save-v1');
  if(runtime){
    // Drive the official startup, tab events, save and offline settlement.
    // Bypass the title animation on the isolated synthetic profile only.
    if(!existing){G.load();Object.assign(G.S,seed);G.save()}
    if(existing&&auto685){await window.start677();return}
    a.Title.show=async()=>({faded:null});
    document.querySelectorAll('.title-fx,#title-screen').forEach(x=>x.remove());
    document.body.classList.remove('titled');
    window.wasArmed677=!!localStorage.getItem('pcpAwayReceipt677');
    const before=existing?JSON.parse(existing):null;
    if(!existing)window.addEventListener('pagehide',()=>{
      const save=JSON.parse(localStorage.getItem(a.CONFIG.SAVE_KEY));
      if(window.pre677)localStorage.setItem('test-delta677',JSON.stringify({
        top:Object.keys(save).filter(k=>JSON.stringify(save[k])!==JSON.stringify(pre677[k])),
        hidden:document.hidden,away:Date.now()-save.lastTick
      }));
    });
    await window.start677();
    if(existing){
      // The official clock can retain an earlier time when HEAD fails.
      // Measure what the game credited independently of wall time.
      const span=G.S.stats.awayMs-(before.stats?.awayMs||0);
      window.timing677={span,wall:Date.now()-before.lastTick,sure:a.Clock.sure,kept:a.Clock.kept};
      window.result677=[!!G.saveFailed,!!G.S.mons.find(m=>m.id===150),G.S.mons.some(m=>m.id===150&&m.tries>0),G.S.stats.awayMs];
    }
    return;
  }
  G.load();
  await a.Clock.ready();
  if(!a.Clock.sure)await a.Clock.retry();
  function save(){
    G.save({idle:true});
    if(packed){
      // Exercise the official wire serializer on a synthetic, isolated profile.
      const key=a.CONFIG.SAVE_KEY;
      const wire=a.SaveWire.pack(JSON.parse(localStorage.getItem(key)));
      if(wire.fmt!==2)throw Error('wire fixture');
      localStorage.setItem(key,JSON.stringify(wire));
    }
  }
  if(!existing){
    Object.assign(G.S,seed);
    save();
    let seq=0;
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden)return;
      G.S.lastTick=live?G.time():ticks[seq++];
      if(account)G.S.trainer.id++;
      save();
      window.saved677=JSON.parse(localStorage.getItem('gachamon-save-v1')).lastTick;
      if(change)setTimeout(()=>{G.S.money+=1;G.save({idle:true})},2500);
    });
  }else{
    B.ensure();
    const span=live?G.time()-G.S.lastTick:600000;
    window.timing677={span,wall:Date.now()-G.S.lastTick,sure:a.Clock.sure,kept:a.Clock.kept};
    if(!live)G.time=()=>G.S.lastTick+span;
    const o=B.offline(span);o.run();window.result677=[o.failed,o.sum.legend?.caught,o.sum.captures.some(m=>m.id===150),o.sum.steps];
    G.S.lastTick=Date.now();save();
  }
  document.querySelectorAll('.title-fx,#title-screen').forEach(x=>x.remove());
  document.body.classList.remove('titled');
  document.querySelectorAll('.screen.active').forEach(x=>x.classList.remove('active'));
  document.querySelector('#screen-adventure').classList.add('active');
  Object.defineProperty(a.App,'current',{get:()=> 'adventure',configurable:true});
}
function document677({mode='5',live=false,retry=false,script=false,abort=false,packed=false,runtime=false,account=false,plain=false,auto685=false,chroma=false,berry=false,midPity=false}={},prepare){
  if(runtime)assert(live,'the startup test requires real elapsed time');
  const {make,A}=official(),sim=worker();
  const seed=make({at:Date.now()-5000,tries:midPity?389:live&&!plain?820:0,chroma}),ticks=[];
  if(berry)seed.buffs.capture={key:'golden-razz-berry',until:Date.now()+23000};
  const modern=selected.id==='0640';
  if(modern&&!plain&&!retry){
    // Set up a winning synthetic profile. Advancing the page clock alone
    // never selects a new boss roll on 0.6.40.
    const hit=global.PCP.bossForecast736({...seed,client640:true},{mode:chroma?'fixed':'legend',tries:seed.legTries?.[150]||0});
    assert(hit.first>0);
    seed.bossN=hit.serial+hit.first-2;
  }
  if(modern&&retry)throw Error('0.6.40 cannot reshuffle a miss by refreshing');
  for(let k=0;!live&&k<(modern?1:2000);k++){
    const tick=Date.now()+500+k,d=sim(JSON.stringify({...seed,lastTick:tick}),mode==='5'?5:10,mode==='first');
    if(!d.elapsed&&retry&&!ticks.length)ticks.push(tick);
    if(d.elapsed&&(!retry||ticks.length===1)){ticks.push(tick);break}
  }
  if(!live)assert.equal(ticks.length,retry?2:1);
  if(prepare){assert(runtime&&live);prepare(seed,A)}
  return '<!doctype html><html lang="fr" class="px"><meta charset=utf-8><style>'+css+'</style><body>'+shell+
    '<script>('+settings+')('+JSON.stringify(selected.build)+','+!!auto685+')</script><script src="'+gameFile+'"></script><script>('+battle+')('+JSON.stringify({seed,ticks,change:abort,live,packed,runtime,account,auto685})+')</script>'+
    (script?'<script src="/fixture.js"></script>':'')+'</body></html>';
}
// Opt-in test-only observer. The game still chooses both clock readings and
// performs its normal settlement. Export only the difference from the prior
// lower bound, never a player's clock or an absolute replay anchor.
function observedClock699(src){
  if(selected.id==='0640'){
    const latest=selected.version==='0.6.401',name=latest?'U':'K';
    const read='const '+name+'=S.awayDice(Math.round(Ki??S.S.lastTick??S.time()));';
    const tick=latest?'const ot=O()?.tower':'const nt=I()?.tower';
    const after='Ki=S.time());'+tick;
    assert.equal(src.split(read).length,2);assert.equal(src.split(after).length,2);
    return src.replace(read,'const used699=Math.round(Ki??S.S.lastTick??S.time()),'+name+'=S.awayDice(used699);')
      .replace(after,`Ki=S.time());(window.deltas699??=[]).push(used699-window.next699);
        window.next699=S.S.lastTick+R;`+tick);
  }
  const read='const S=n.awayDice(Math.round(jr??n.S.lastTick??n.time()));';
  const after='jr=n.time());const Je=G()?.tower';
  assert.equal(src.split(read).length,2);assert.equal(src.split(after).length,2);
  return src.replace(read,'const used699=Math.round(jr??n.S.lastTick??n.time()),S=n.awayDice(used699);')
    .replace(after,`jr=n.time());(window.deltas699??=[]).push(used699-window.next699);
      window.next699=n.S.lastTick+u;const Je=G()?.tower`);
}
module.exports={app:process.argv.includes('audit')?observedClock699(app):app,host,gameFile,document677};
