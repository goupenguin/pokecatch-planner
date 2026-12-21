// From chrome/: node ../src/replay-capture305.cjs control /path/to/archived/app.js
// Pass natural as a fourth argument to use the game's own weather instead of the training fixture.
const fs=require('fs'),vm=require('vm');
const orig=fs.readFileSync('giant-engine.js','utf8').split('\n'),live=fs.readFileSync(process.argv[3],'utf8');
const current309=require('node:crypto').createHash('sha256').update(live).digest('hex')==='34dfb8a4eba87dd27d7867a9cc76f1f2ac8f91eb69828ced0bff134444d98919';
if(!current309&&require('node:crypto').createHash('sha256').update(live).digest('hex')!=='5718a4349b4ceb6f57aa773ea5ad700f62535f0b44668933f931273a72c2a52b')throw Error('Archive mismatch');
orig[2]=orig[2].replace('{document,','{Date,document,');
orig[4]='return '+live.slice(0,live.indexOf(',a.SPRITE_BOUNDS=')).trim()+',null;return a})()})();';
if(current309)orig[4]=orig[4].replace("o.awayDice(Math.round($r??o.S.lastTick??o.time()))","o.awayDice(window.start308=Math.round($r??o.S.lastTick??o.time()))");
else orig[4]=orig[4].replace("i.awayDice(Math.round(Ws??i.S.lastTick??i.time()))","i.awayDice(window.start308=Math.round(Ws??i.S.lastTick??i.time()))");
orig[4]=orig[4].replace('const Ra=(ye[0]+ye[1]|0)+ye[3]|0;', 'window.draws++;const Ra=(ye[0]+ye[1]|0)+ye[3]|0;').replace('const Ut=d.wk!=null&&!Re?', 'if(d.id===716)window.balls.push([window.draws,Ka]);const Ut=d.wk!=null&&!Re?');
Object.assign(global,{window:global,self:global,importScripts:f=>vm.runInThisContext(f==='giant-engine.js'?orig.slice(0,5).join('\n'):fs.readFileSync(f,'utf8').replace("WEATHER.force('clear');",process.argv[4]==='natural'?'':"$&"),{filename:f,displayErrors:false}),onmessage:null});
try{importScripts('giant-worker.js');giantEngine.UI={fmt:String};
const ids=[250,589,376,72081,49316,31],team=ids.map((i,j)=>({u:'p'+j,i,l:100,r:5,s:1,b:[]}));
const base=prepare({mons:team,team:team.map(m=>m.u),seed:{since:1,id:'test'},wildN:0,autoSwitch:true,buffs:{},items:{},roam:{at:{},caught:[]},chapter:83,unlocked:101,badges:[],dexCaught:ids,dexShiny:ids});
const b=base.adv;
b.zone={id:716,foe:716,level:100,back:83};
b.nodes=[{type:'static',name:'boss',id:716,level:100,zone:716,hp:6.05,power:.63,legend:true}];
base.lastTick=Date.now()-3600000;
const change=process.argv[2]||'control';
if(change==='level')base.mons[0].level=90;
if(change==='switch')base.autoSwitch=false;
if(change==='order') {base.team=base.team.slice().reverse();base.road=base.team}
if(change==='time')base.lastTick-=1;
giantEngine.draws=0;giantEngine.balls=[];
Game.sandbox(base,()=>{Game.healTeam();
 if(change.startsWith('session-')){
   const assert=require('node:assert/strict'),mode=change.slice(8);
   const saved=base.lastTick;
   if(mode!=='cold'){
     clock=saved-1234;Adventure.step();clock=saved-920;
     if(mode==='berry'){
       const key='razz-berry',gold='golden-razz-berry';
       Game.addItem(key,2);Game.addItem(gold,1);
       const a=Game.useBuffBerry(key);
       assert.equal(Game.buffMult('capture'),1.25);
       const b=Game.useBuffBerry(key);
       assert.equal(b.until-a.until,3600000);
       assert.equal(Game.buffMult('capture'),1.25);
       const g=Game.useBuffBerry(gold);
       assert.equal(g.replaced,key);assert.equal(Game.buffMult('capture'),1.5);
       assert.equal(g.until-a.until,0);
     }
     if(mode==='team'){const before=base.team.slice();const last=base.team.pop();clock=saved-480;base.team.push(last);assert.deepEqual(base.team,before)}
     if(mode==='pause')b.paused=true;
     if(mode==='reenter'){Adventure.leaveZone();base.mons.push({id:383,uid:'kk'},{id:382,uid:'gg'});assert(Adventure.startZone(384));clock=saved-480;Adventure.leaveZone();clock=saved-215;assert(Adventure.startZone(384))}
     if(mode==='advance'){clock=saved-321;Adventure.step()}
   }
   clock=saved+60000;
   const r=Adventure.simulate(60000);
   const expect=mode==='cold'?saved:mode==='advance'?saved-321:saved-1234;
   assert.equal(giantEngine.start308,expect);
   console.log({mode,delta:giantEngine.start308-saved,steps:r.steps});return;
 }
 const r=Adventure.simulate(3600000),m=base.mons.find(m=>m.id===716);
 console.log(JSON.stringify({change,start:base.lastTick,attempt:m?.tries,rolls:giantEngine.balls.length,first:giantEngine.balls.slice(0,4),last:giantEngine.balls.at(-1),caught:r.captures[0]?.id}));
});
}catch(e){process.exitCode=1;console.log(e.message,e.stack.slice(-470))}
