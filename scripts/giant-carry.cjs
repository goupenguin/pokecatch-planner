// Offline replay. Run from repository root in UTC. Optional arguments: start, stride, trials, limit.
const fs=require('fs'),vm=require('vm'),dir=process.cwd()+'/src/';
Object.assign(global,{self:global,window:global,onmessage:null,importScripts:file=>vm.runInThisContext(fs.readFileSync(dir+file,'utf8'),{filename:file,displayErrors:false})});
importScripts('giant-worker.js');require(dir+'giant.js');
const ids=Object.keys(Game.DEX).map(Number),[start=0,stride=1,n=160,limit=23]=process.argv.slice(2).map(Number);
for(const r of giantEngine.STORY.REGIONS)if(r.key)r.open=true;
const board=[64602, 72571, 643, 72141, 71271, 409, 484, 483, 74451, 64601, 70062, 384, 717, 146, 250, 71421, 72001, 500, 644, 73731, 720, 639, 373].map(id=>({id}));
const delay=Math.max(CONFIG.ACTION_MS,CONFIG.STEP_MS);
function run(id,fruit){
 let total=0,ms=0,pass=0,ko=0,enc=0,multi=0,ret=0,down=0,counts=[],levels=[];
 const mons=[id,1,4,7,25,133].map((i,j)=>({i,u:j+1,l:j?5:100,r:5,s:1,x:0,b:[]}));
 const base=prepare({mons,team:[1,2,3,4,5,6],seed:1,wildN:0,autoSwitch:false,buffs:fruit?{horde:{key:'pomeg-berry',until:noon+1e8}}:{},items:{},roam:{caught:ids,at:{}},buddy:null,unlocked:100,badges:[],dexCaught:ids,dexShiny:ids});
 const lead=base.mons[0];
 Game.sandbox(base,()=>{const key=Game.mainMove(lead).cat==='phys'?'atk':'spa';lead.taste={up:{[key]:CONFIG.TASTES.MAX,spe:CONFIG.TASTES.MAX}}});
 const dex=Object.entries(base.dex);base.dex={};
 for(let seed=1;seed<=n;seed++){
  clock=noon;
  const state=structuredClone(base);state._party=new Map(state.mons.map(m=>[m.uid,m]));state.dex=Object.fromEntries(dex.map(([id,e])=>[id,{...e}]));
  Game.sandbox(state,()=>{
   Math.random=Game.awayDice(10000+seed);Game.setDice(Game.awayDice(seed));
   if(!Adventure.setChapter(83)||Game.buffMult('horde')!==1+fruit)throw Error('setup');
   const dt=delay/Adventure.speed();let xp=0,t=0,dead=false;
   for(let step=0;step<3000;step++){
    const batch=Adventure.step();Adventure.addTime(delay);t+=dt;state.lastTick=clock+=dt;
    if(batch.filter(e=>e.type==="hordeKo").length>1)multi++;
    for(const e of batch){
     if(e.type==='xp'&&e.uid!==1)xp+=e.amount;
     if(e.type==='battleStart'&&e.horde)enc++;
     if(e.type==='hordeKo')ko++;
     if(e.counter)ret++;
     if(e.type==='allyKo'&&e.uid===1)dead=true;
     if(e.type==='chapterEnd'||e.type==='defeat'){
      pass+=+(e.type==='chapterEnd');down+=+dead;total+=xp;ms+=t;counts.push([xp,Math.round(t)]);levels=state.mons.map(m=>m.level);return
     }
    }
   }throw Error('timeout')
  });Game.setDice(null);
 }
 return {rate:Math.round(total*3600000/ms/5),sec:+(ms/n/1000).toFixed(2),pass,down,enc,ko,multi,ret,levels,counts}
}
for(let i=start;i<Math.min(board.length,limit);i+=stride){
 const id=board[i].id,a=run(id,0),b=run(id,1);
 console.log(JSON.stringify([id,a.rate,b.rate,a.pass,b.pass,a.enc,b.enc,a.ko,b.ko,a.multi,b.multi,a.ret,b.ret]));
}
