'use strict';
// Real wall time. Run only when explicitly requested. Read completed rows on
// resume. Do not duplicate a browser for a row whose exit status is unknown.
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.PCP_DIST633||'dist/boss677');
const modes={First:['first'],Five:['tablet'],Ten:['ten','desktop']};
const n=Number(process.argv[2]||1);
const tag=process.argv[3]||'plain';
assert(/^[A-Za-z0-9_-]{1,30}$/.test(tag));
assert(Number.isInteger(n)&&n>0&&n<=100);
const batches=Array.from({length:n},(_,index)=>Object.keys(modes).map(mode=>({mode,key:tag+mode+(index+1)}))).flat();
const rows=[];
function read(file){
  const b=fs.readFileSync(file);
  return b.toString(b[0]===255&&b[1]===254?'utf16le':'utf8');
}
async function run({mode,key}){
  const file=path.join(root,key+'.log'),stamp=path.join(root,key+'.exit');
  if(!fs.existsSync(stamp)){
    const log=fs.openSync(file,'wx');
    const child=spawn(process.execPath,[path.join(__dirname,'boss677.chrome.cjs'),'live','runtime','plain',...modes[mode],'due',key],{
      windowsHide:true,stdio:['ignore',log,log]});
    const code=await new Promise((ok,no)=>{child.once('error',no);child.once('close',ok)});
    fs.closeSync(log);fs.writeFileSync(stamp,String(code),{flag:'wx'});
  }
  const text=read(file),out=text.match(/outcome (\w+) turns (\d+) search ms (\d+)/);
  const exit=Number(read(stamp)),elapsed=Number(text.match(/wall ms (\d+)/)?.[1]||out?.[3]||0);
  const confirmed=exit===0&&text.includes('PASS ')&&text.includes('已核对离线捕获');
  const status=confirmed?'caught':exit===0&&text.includes('NO HIT')?'no match':out?.[1]==='hit'?'unverified':'interrupted';
  const prediction=text.match(/预计第 (\d+) 球/),result=text.match(/已核对离线捕获，第 (\d+) 球/);
  const row={key,mode,status,selected:out?.[1]==='hit',turns:Number(out?.[2]||0),elapsed,
    searchMs:Number(out?.[3]||0),predicted:Number(prediction?.[1]||0),caughtOn:Number(result?.[1]||0)};
  rows.push(row);console.log(JSON.stringify(row));
}
async function batch(){
  const queue=batches.slice();
  const jobs=Number(process.env.PCP_BOSS_JOBS||3);
  assert(Number.isInteger(jobs)&&jobs>0&&jobs<=6);
  await Promise.all(Array.from({length:jobs},async()=>{while(queue.length)await run(queue.shift())}));
  for(const mode of Object.keys(modes)){
    const set=rows.filter(r=>r.mode===mode),hit=set.filter(r=>r.status==='caught');
    console.log(mode,JSON.stringify({n:set.length,selected:set.filter(r=>r.selected).length,
      caught:hit.length,expired:set.filter(r=>r.status==='no match').length,interrupted:set.filter(r=>r.status==='interrupted').length,
      unverified:set.filter(r=>r.status==='unverified').length,within5:hit.filter(r=>r.elapsed<=300000).length,
      within10:hit.filter(r=>r.elapsed<=600000).length,
      meanSeconds:hit.length?Math.round(hit.reduce((s,r)=>s+r.elapsed,0)/hit.length/1000):null}));
  }
  if(rows.some(r=>!['no match','caught'].includes(r.status)))process.exitCode=1;
}
batch().catch(e=>{console.error(e);process.exitCode=1});
