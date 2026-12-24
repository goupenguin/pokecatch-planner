'use strict';
const ui=require('../scripts/qa-ui443.cjs');
if(process.argv[2]==='worker')ui.worker(process.argv[3]);
else{
  const assert=require('node:assert/strict');
  const all=ui.matrix();
  for(const engine of ['chromium','firefox']){
    const tasks=all.filter(t=>t.engine===engine);
    assert.equal(tasks.length,10);
    assert.deepEqual(tasks.filter(t=>t.name==='candy429').map(t=>t.width).sort((a,b)=>a-b),[390,820,1280]);
  }
  const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
  const {spawnSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'qa-ui443-check-'));
  const write=(file,src='')=>{
    const p=path.join(dir,file);
    fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,src);
  };
  function run(...args){
    const out=spawnSync(process.execPath,[require.resolve('../scripts/qa-ui443.cjs'),'--root',dir,'--shots',dir,...args],
      {encoding:'utf8',timeout:25000,windowsHide:true,env:{...process.env,TMP:dir,TEMP:dir,TMPDIR:dir}});
    assert.ifError(out.error);
    assert(!fs.readdirSync(dir).some(n=>n.startsWith('qa-ui443-tmp-')));
    return out;
  }
  try{
    assert.equal(run('--jobs','7').status,2);
    assert.equal(run().status,2);
    for(const file of ['pcplanner.user.js','scripts/classic-user.template.js','tests/archive/test-frost-rotom312.cjs','tests/page407.cjs'])write(file);
    write('chrome/manifest.json','{}');
    for(const task of all)write('tests/'+task.name+'.ui.cjs',`
      const fs=require('fs'),engine=process.env.ENGINE407,name='${task.name}';
      fs.writeFileSync(require('path').join(require('os').tmpdir(),'profile'),'ok',{flag:'wx'});
      fs.writeFileSync(require('path').join(process.env.PCP_SHOTS,'shot.png'),engine,{flag:'wx'});
      if(name==='owner441')console.log('PASS',engine,'owner');
      else if(name==='hunt441-return'){
        for(const [from,manual=false,caught=false] of [[55],[83],[72,false,true],[83,true]])console.log('PASS',engine,{from,manual,caught});
      }else for(const width of process.argv[2]?[+process.argv[2]]:[390,820,1280]){
        if(name==='candy429')console.log('PASS live team',width);else console.log('PASS',engine,width);
      }
    `);
    const ok=run('--jobs','3');
    assert.equal(ok.status,0,ok.stderr);
    assert.match(ok.stdout,/TOTAL 20\/20 passed .*jobs=3/);
    const shots=fs.readdirSync(dir).find(n=>n.startsWith('qa-ui443-'));
    for(const t of all)assert.equal(fs.readFileSync(path.join(dir,shots,t.engine,t.key,'shot.png'),'utf8'),t.engine);
    write('tests/line-switch441.ui.cjs',"console.log('PASS',process.env.ENGINE407,390)");
    write('tests/owner441.ui.cjs',"console.log('PASS',process.env.ENGINE407);process.exitCode=4;");
    write('tests/forecast441.ui.cjs',"console.log('PASS',process.env.ENGINE407,390);setTimeout(()=>{},60000)");
    const bad=run('--jobs','3','--timeout-ms','1700');
    assert.equal(bad.status,1,bad.stderr);
    assert.match(bad.stderr,/Missing or invalid UI results/);
    assert.match(bad.stderr,/exit 4/);
    assert.match(bad.stderr,/timeout 1700ms/);
    assert.match(bad.stdout,/TOTAL 14\/20 passed/);
    console.log('PASS 20 unique tasks, isolation, incomplete output, failure, timeout and cleanup');
  }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
