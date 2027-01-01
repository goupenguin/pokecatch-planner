'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const cp=require('node:child_process'),vm=require('node:vm'),crypto=require('node:crypto');
const validate=require('../scripts/data445.cjs');
const root=path.join(__dirname,'..','chrome');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const tables=new Map(['boss','meta','species','xp','live','rewards','bloc','mega'].map(k=>{
  const file='data/'+k+'.json';
  return [file,JSON.parse(read(file))];
}));
const files=new Map(['style.css','fonts.css','hud-style.js','planner.html','calc.js',
  'giant-engine.js','candy-engine.js'].map(f=>[f,read(f)]));
const verify=()=>validate(tables,files);
const first=performance.now();
verify();
const cold=performance.now()-first;
let rejected=0;
function invalid(target,key,value,why){
  const old=target[key];
  try{
    target[key]=value;
    assert.throws(verify,why);
    rejected++;
  }finally{target[key]=old}
}
function changed(file,pattern,replacement,why){
  const old=files.get(file),next=old.replace(pattern,replacement);
  assert.notEqual(old===next,true,'test fixture changed '+file);
  try{
    files.set(file,next);
    assert.throws(verify,why);
    rejected++;
  }finally{files.set(file,old)}
}
const get=k=>tables.get('data/'+k+'.json');
const boss=get('boss'),species=get('species'),live=get('live'),reward=get('rewards');
invalid(species.sp[25],'n','<script>bad</script>',/species.json 25/);
invalid(species.sp[25],'t',['unknown'],/species.json 25/);
invalid(get('xp').slot_mult,2,-1,/xp.json multipliers/);
invalid(get('xp').rem_r0,20,0,/xp.json level 20/);
invalid(live,'shinyFirst',1.1,/live.json rates/);
invalid(live.k,'RAID_PITY',0,/live.json rates/);
invalid(live,'k',{...live.k,script:'window.__data445=1'},/live.json unexpected field script/);
invalid(live,'k',{...live.k,['__proto__']:{polluted:true}},/live.json unexpected field __proto__/);
invalid(live.drops[0],'gem','wrong',/live.json drops/);
invalid(live.drops[0],'gem',[],/live.json drops/);
invalid(get('meta')._stones,0,'unknown',/meta.json stones/);
invalid(boss.bosses,0,boss.bosses[1],/boss.json bosses/);
invalid(boss.kind,boss.bosses[0],'unknown',/boss.json bosses/);
const {1:unused,...partial}=boss.cand;
invalid(boss,'cand',partial,/boss.json missing cand 1/);
invalid(boss.cand,1,boss.cand[1].slice(1),/boss.json cand 1 width/);
invalid(boss.cand[1],0,[0,null],/boss.json cand 1 vs/);
invalid(boss.cand[1],0,[-1,1],/boss.json cand 1 vs/);
invalid(boss.cand[1],0,[0,Infinity],/boss.json cand 1 vs/);
invalid(reward,'version','0.6.999',/fixed sequence/);
invalid(reward,'solo',false,/fixed sequence/);
invalid(reward.floors,2,reward.floors[1],/rewards.json floors/);
invalid(reward.stones,0,'unknown',/rewards.json floors/);
invalid(reward.by.kanto.gems[0],1,'fire:4',/rewards.json by kanto/);
invalid(reward.by.kanto.ids,1,1,/rewards.json by kanto/);
invalid(reward.kids[1],0,999999,/rewards.json kids/);
invalid(live.raids.find(r=>r.mega===70181),'power',1.138,/calc.js raid 70181/);
invalid(live,'raids',live.raids.slice(1),/live.json raids count/);
for(const engine of ['giant-engine.js','candy-engine.js']){
  changed(engine,'power:.82,hp:7.4','power:1.138,hp:7.56',/MegaChapters/);
  changed(engine,'power:.82,hp:7.4','power:(globalThis.__data445=1),hp:7.4',SyntaxError);
  assert.equal(globalThis.__data445,undefined);
}
changed('style.css','--bg:#12141c','--bg:invalid',/style.css --bg/);
changed('style.css',/^/,'@import "https://example.invalid/style.css";',/unexpected resource/);
changed('fonts.css','url(data:font','url(https://example.invalid/font',/unexpected resource/);
changed('hud-style.js',/}/,'',/hud-style.js braces/);
changed('planner.html','href="style.css"','href="other.css"',/style.css entry/);
verify();

// Dispatch the real build paths. Intercept the packager and every write so no
// archive, metadata, generated file or save is modified, even on a regression.
const build=require('../scripts/classic-build.cjs');
const bad=JSON.stringify({...reward,floors:[80,150,150]});
const original={read:fs.readFileSync,write:fs.writeFileSync,exec:cp.execFileSync,Script:vm.Script};
const stop=Error('test boundary reached');
let calls=0,copies=0,writes=0,reads=0,digest;
try{
  cp.execFileSync=(cmd,args,opts)=>{
    // Permit only the read-only syntax pass. Never invoke the actual packager.
    if(cmd===process.execPath){
      assert.deepEqual(args,['--expose-internals',require.resolve('../scripts/classic-build.cjs'),'--script-copies']);
      assert.ok(opts.windowsHide&&typeof opts.input==='string');
      copies++;
      return original.exec(cmd,args,opts);
    }
    assert.equal(args[0],'scripts/classic-pack.py');calls++;throw stop;
  };
  fs.writeFileSync=()=>{writes++;throw Error('unexpected write')};
  fs.readFileSync=(file,...args)=>file===path.join(root,'data','rewards.json')?bad:original.read(file,...args);
  assert.throws(()=>require('../scripts/build.cjs'),/data445: rewards.json floors/);
  assert.throws(()=>require('../scripts/verify-release.cjs'),/data445: rewards.json floors/);
  assert.throws(()=>build(true,true),/data445: rewards.json floors/);
  assert.equal(calls,0);assert.equal(copies,0);
  fs.readFileSync=(file,...args)=>{
    if(file===path.join(root,'data','boss.json'))reads++;
    return original.read(file,...args);
  };
  vm.Script=class extends original.Script{
    constructor(source,options){
      super(source,options);
      if(options?.filename==='pcplanner.user.js')digest=crypto.createHash('sha256').update(source).digest('hex');
    }
  };
  assert.throws(()=>build(true),e=>e===stop);
  assert.equal(reads,1);
  assert.equal(calls,1);assert.equal(copies,process.execArgv.includes('--expose-internals')?0:1);
  assert.equal(writes,0);
  assert.match(digest,/^[0-9a-f]{64}$/);
}finally{
  fs.readFileSync=original.read;
  fs.writeFileSync=original.write;
  cp.execFileSync=original.exec;
  vm.Script=original.Script;
}
const times=Array.from({length:15},()=>{const start=performance.now();verify();return performance.now()-start});
console.log('data445 rejected',rejected,'invalid samples + 3 real gate paths, no writes');
console.log('data445 validation ms cold',cold.toFixed(2),'warm median',times.sort((a,b)=>a-b)[7].toFixed(2));
console.log('In-memory userscript SHA-256',digest);
