// node src/test-bq35.cjs
const assert=require('node:assert/strict'),s=require('fs').readFileSync(__dirname+'/game.js','utf8');
const code=s.slice(s.indexOf('function snapshot20('),s.indexOf('const parsedSave='))+s.slice(s.indexOf('  let bossWait35='),s.indexOf('  function forget97'));
const a=s.indexOf("if(cur.f.k==='boss'&&cur.f.waiting){",s.indexOf('if(b.dataset.retry97'));
const retry=s.slice(a,s.indexOf("if(cur.f.k==='ug')stop161()",a));
eval('('+run.toString().replace('function run(){','function run(){'+code+'\nfunction retry(){'+retry+'}\n')+')()');
function run(){
 let saveObject={},bid=717,saveBusy=true,saveApplied=1,saveSequence=2,saveSnapshot={mons:[]},SNAP=saveSnapshot,opening=null,
 paused=false,pureAFK=false,economy110=false,document={},dead=()=>false,visible=()=>true,
 reads=0,offerSave=()=>{reads++;saveBusy=true},kick=()=>{},timer,setTimeout=fn=>timer=fn,clearTimeout=()=>timer=null;
 const head={querySelector:q=>q.includes('img')?{dataset:{id:bid}}:null},
 PKEL={querySelector:()=>head,querySelectorAll:()=>Array(6)},PCC={roster91:()=>'test-roster',bossZone:()=>717,bossStage:()=>1},PCP={ugOwner:()=>1};
 const frame=()=>syncBoss35(PKEL,fightOf(PKEL));
 let cur={f:fightOf(PKEL)};assert(cur.f.waiting);
 for(let i=0;i<20;i++)retry();assert.equal(reads,0);
 frame();timer();assert.equal(reads,0);
 saveBusy=false;frame();timer();assert.equal(reads,1);
 saveApplied=2;saveBusy=false;frame();assert.equal(fightOf(PKEL).bid,717);assert(!fightOf(PKEL).waiting);
 opening={running:true,picker:PKEL};const prior=SNAP;saveSnapshot={mons:[],seed:{id:2,since:1}};fightOf(PKEL);assert.notEqual(SNAP,prior);assert.equal(SNAP,saveSnapshot);opening=null;
 saveSnapshot={lockOnly:true};frame();bid=716;timer();assert.equal(reads,1);
 frame();const late=timer;resetWait35();late();assert.equal(reads,1);
 saveSnapshot=null;for(let i=0;i<4;i++){saveBusy=false;frame();timer()}
 frame();assert.equal(reads,5);assert.equal(bossWait35.tries,4);
 console.log('BQ35 OK')
}
