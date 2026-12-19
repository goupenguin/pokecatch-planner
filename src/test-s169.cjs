const fs=require('fs'),assert=require('assert');
async function check(file,mode){
 const source=fs.readFileSync(file,'utf8'),part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 let now=0,events=new Map(),i=0,runs=0,raw='A',listener,proc=0;
 const setTimeout=(fn,t)=>{events.set(++i,{fn,t:now+t});return i},clearTimeout=id=>events.delete(id),hudInterval=()=>0;
 let advisor217;const onWin=()=>{},paused=false,dead=()=>false,conflict103=()=>false,pureAFK=false,panelActive=false,economy110=false,nightStats=null,program8=()=>'',document={hasFocus:()=>true,querySelector:()=>null},localStorage={getItem:()=>raw},navigator={userAgent:''},CustomEvent=class{},window={addEventListener:(k,f)=>listener=f,removeEventListener:()=>listener=null,dispatchEvent:()=>listener?.()};
 const screen={isConnected:true,classList:{contains:()=>true},dataset:{tab:'slots'}},snap={seed:{id:1},money:100,casino:{sq:{a:0}}},fresh=JSON.parse(JSON.stringify(snap));
 if(mode==='owner')fresh.seed.id++;
 if(mode==='cash')fresh.money++;
 if(mode==='progress')fresh.casino.sq.a++;
 const forecast229=()=>null,PCP={ugOwner:s=>s.seed.id},preview105=false,budgetPct=100,batch166=()=>({cost:1,out:2,reserve:0,picks:[{steps:1,mult:1}]}),draw166=()=>{},run166=()=>runs++,render=()=>{};
 let lastSig,saveApplied=0;
 globalThis.chrome={runtime:{getURL:()=>''}};
 globalThis.__pcpCreateSaveProcessor=scope=>({data})=>{proc++;scope.postMessage({type:'result',id:data.id,save:{bag166:{}},snapshot:fresh})};
 const api=eval('(()=>{'+part('  function batches222(', '  function pending224(')+part('  function enabled222()', '  function credit224(')+part('let saveWorker=null','const parsedSave=')+part('  let manual166=null','  function batch166')+
 'const reason169=()=>saveApplied===saveSequence&&saveRaw===raw&&saveSnapshot?"":"同步中";saveWorker={postMessage(){},terminate(){}};return {prepare169,clear169,saveResult,offerSave,busy:()=>saveBusy}})()');
 api.prepare169(screen,{cost:1,out:2},snap);
 if(mode==='cancel')api.clear169();
 if(mode==='tick'){api.saveResult({type:'error',id:0});assert(api.busy())}
 if(mode==='missing')raw=null;
 if(mode==='normal')api.saveResult({type:'result',id:1,save:{bag166:{}},snapshot:fresh});
 if(mode==='pending'){raw='B';api.offerSave('auto',false)}
 while(events.size){const [id,e]=[...events].sort((a,b)=>a[1].t-b[1].t)[0];events.delete(id);now=e.t;if(now>3600)break;e.fn();await Promise.resolve()}
 assert.equal(runs,['tick','normal','stall','pending'].includes(mode)&&file!==process.argv[3]?1:0,mode);
 console.log(file,mode,runs,proc,now)
}
(async()=>{if(process.argv[3])await check(process.argv[3],'stall');for(const mode of ['normal','stall','pending','tick','owner','cash','progress','cancel','missing'])await check(process.argv[2]||__dirname+'/game.js',mode)})()
