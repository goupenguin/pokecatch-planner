'use strict';
// Usage: node tests/life724-speed.ui.cjs <previous unpacked Chrome> [candidate]
// Measure trusted taps in a slow Chromium renderer. The frame metric is the
// second animation callback after the requested DOM state, not a GPU timestamp.
// Separately verify that every visible native cell has its score and (when
// enabled) taste. Count this waiting time too, even if the button changed early.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite'),pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const setup=require('./heat515.ui.cjs'),[base,candidate='chrome']=process.argv.slice(2);
const box=Number(process.env.BOX515=process.env.BOX515||1544),cpu=Number(process.env.CPU515||4);
const repeat=Number(process.env.REPEAT724||12),pairs=Number(process.env.PAIRS724||2),width=Number(process.env.WIDTH724||390);
const run=Date.now(),tag=process.env.TAG724||'local',track=process.env.COUNT724==='1';
assert(base&&Number.isInteger(repeat)&&repeat>0&&Number.isInteger(pairs)&&pairs>0&&cpu>=1);
// The same verified bundle and geometry must be used for both arms.
// client673.expose also checks the exact file digest before loading each page.
const client=require('./client673.cjs').selected;
if(process.env.PCP_CLIENT==='0640'){
  assert.equal(client?.id,'0640');
  const builds={'0.6.40':'4e68b45bee','0.6.401':'facbf5cb7b'};
  assert.equal(client.build,builds[client.version],'unexpected 0640 client build');
}else assert.equal(client?.id,'06354');
console.log('CLIENT',client.version,client.hash);
let fixture;
async function trial(browser,db,arm,folder,pair){
  const dir=process.env.CHROME515=path.resolve(folder);
  const version=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).version;
  const add=db.prepare('insert into responses values(?,?,?,?,?,?,?,?,?,?,?)');
  let cdp;
  async function prepare(p){
    const mons=await p.evaluate(shared=>{
      const a=real440,s=a.Game.S;
      if(shared)s.mons=shared;
      s.stats.battles=1000;a.Game.save();a.Screens.team.render();
      if(s.mons.length<36)throw Error('too few members');
      window.sample724=null;
      const now=()=>performance.now();
      document.addEventListener('pointerdown',e=>{
        const el=e.target.closest('[data-qtab679]');
        if(!el||!e.isTrusted||!sample724||el.dataset.qtab679!==sample724.name)return;
        sample724.start=now();
      },true);
      document.addEventListener('click',e=>{
        if(sample724?.start&&e.isTrusted&&e.target.closest('[data-qtab679]'))sample724.click=now();
      },true);
      window.arm724=(name,on,track)=>{
        const bar=document.querySelector('[data-pcp=pc-quick679]');
        const s=window.sample724={name,on};
        // Count DOM changes on a separate pass, leaving the timing pass uninstrumented.
        let gridWatch;
        if(track){
          s.scoreWrites=s.tasteAdds=s.tasteRemoves=0;
          gridWatch=new MutationObserver(records=>{
            for(const r of records){
              if(r.type==='attributes'){s.scoreWrites++;continue}
              for(const n of r.addedNodes)if(n.hasAttribute?.('data-pcp-taste679'))s.tasteAdds++;
              for(const n of r.removedNodes)if(n.hasAttribute?.('data-pcp-taste679'))s.tasteRemoves++;
            }
          });
          gridWatch.observe(document.getElementById('pc-grid'),{subtree:true,childList:true,attributes:true,attributeFilter:['data-pcp-native-score']});
        }
        const done=()=>{
          if(!s.start||!s.click)return;
          const button=bar.querySelector('[data-qtab679="'+name+'"]');
          if(button?.getAttribute('aria-pressed')!==String(on))return;
          s.changed=now();watch.disconnect();
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
            s.frame=now();
            const rowCount=bar.querySelectorAll('[data-quid679]').length;
            const badges=document.querySelectorAll('#screen-team [data-pcp-taste679]').length;
            s.valid=rowCount===(name==='train'&&on?36:0)&&((badges>0)===(name==='tb'&&on));
            const visible=()=>{
              const cells=Array.from(document.querySelectorAll('#pc-grid .pc-cell[data-uid]')).filter(el=>{
                const r=el.getBoundingClientRect();
                return r.width>0&&r.bottom>0&&r.top<innerHeight;
              });
              if(cells.length&&cells.every(el=>el.dataset.pcpNativeScore&&
               !!el.querySelector('[data-pcp-taste679]')===(name==='tb'&&on))){
                s.checked=now();s.count=cells.length;gridWatch?.disconnect();
              }else requestAnimationFrame(visible);
            };
            visible();
          }));
        };
        const watch=new MutationObserver(done);
        watch.observe(bar,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
      };
      return s.mons;
    },fixture);
    if(!fixture)fixture=mons;
    else assert.equal(JSON.stringify(fixture)===JSON.stringify(mons),true,'different roster');
    assert.equal(mons.length,box);
    cdp=await p.context().newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  }
  const out=[];
  await setup(browser,width,async p=>{
    p.setDefaultTimeout(18000);
    await p.locator('[data-qtab679=train]').waitFor();
    await p.locator('#pc-grid').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-360));
    await p.locator('[data-pcp-native-score]').first().waitFor();
    await p.waitForTimeout(650);
    const cost=async(name,on)=>{
      const tab=p.locator('[data-qtab679="'+name+'"]');
      await p.evaluate(([name,on,track])=>arm724(name,on,track),[name,on,track]);
      await tab.tap();
      await p.waitForFunction(()=>!!sample724.checked);
      const s=await p.evaluate(()=>{const v=sample724;window.sample724=null;return v});
      assert(s.valid&&s.frame>=s.changed&&s.changed>=s.click&&s.click>=s.start,JSON.stringify(s));
      return {kind:name+(on?'+':'-'),first:s.changed-s.start,complete:s.frame-s.start,
        visible:s.checked-s.start,count:s.count,handler:s.changed-s.click,
        scoreWrites:s.scoreWrites,tasteAdds:s.tasteAdds,tasteRemoves:s.tasteRemoves};
    };
    // One warmup pair per action. Save raw timings independently of the summary.
    for(let i=-1;i<repeat;i++)for(const name of (i%2?['train','tb']:['tb','train']))for(const on of [true,false]){
      const sample=await cost(name,on);
      add.run(run,tag,version,arm,pair,width,box,cpu,i,sample.kind,JSON.stringify(sample));
      if(i>=0)out.push(sample);
    }
    await cdp.detach();
  },prepare);
  console.log('DONE',run,tag,arm,version,pair,out.length,box,'CPU x'+cpu);
  return out;
}
function report(values){
  values.sort((a,b)=>a-b);
  const r=v=>Math.round(v*10)/10;
  return values.length<20?values.map(r):{p50:r(values[Math.ceil(values.length*.5)-1]),p95:r(values[Math.ceil(values.length*.95)-1])};
}
(async()=>{
  fs.mkdirSync('dist',{recursive:true});
  const db=new DatabaseSync('dist/life724.sqlite');
  db.exec('PRAGMA busy_timeout=5000;create table if not exists responses(run integer,tag text,version text,arm text,pair integer,width integer,box integer,cpu real,n integer,kind text,metrics text,primary key(run,tag,arm,pair,n,kind))');
  const b=await pw.chromium.launch({headless:true}),arms={base:[],candidate:[]};
  try{
    for(let i=0;i<pairs;i++)for(const arm of (i%2?['candidate','base']:['base','candidate'])){
      arms[arm].push(...await trial(b,db,arm,arm==='base'?base:candidate,i));
    }
    for(const k of ['train+','train-','tb+','tb-'])for(const [arm,values] of Object.entries(arms)){
      const v=values.filter(x=>x.kind===k);
      assert.equal(v.length,repeat*pairs);
      const keys=track?['scoreWrites','tasteAdds','tasteRemoves']:['first','complete','visible','handler'];
      console.log(arm,k,v.length,JSON.stringify(Object.fromEntries(keys.map(x=>[x,report(v.map(q=>q[x]))]))));
    }
  }finally{await b.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
