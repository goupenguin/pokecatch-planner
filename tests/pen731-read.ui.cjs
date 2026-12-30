'use strict';
// Replay a native full save and SaveWire at identical receipt boundaries.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const pw=require(process.env.PCP_PLAYWRIGHT||'playwright');
const {fixture,source}=require('./pen712-confirm.ui.cjs');
const old=process.env.PEN731_OLD?fs.readFileSync(path.join(process.env.PEN731_OLD,'game.js'),'utf8'):
  execFileSync('git',['show','4e5a65e8:chrome/game.js'],{encoding:'utf8',windowsHide:true,maxBuffer:12e6});
function cut(js,a,b){
  const s=js.replaceAll('\r\n','\n'),i=s.indexOf('function '+a+'('),j=s.indexOf(b,i);
  assert(i>0&&j>i,a);
  return s.slice(i,j);
}
const before=cut(old,'readLiveSnap678','  async function waitFor678(');
const after=cut(source('game'),'withdrawalReader728','  function withdrawalConfirm728(');
async function run(browser,engine){
  const page=await fixture(browser);
  try{
    await page.addScriptTag({content:`window.make731=(localStorage,PCP)=>{
      const saveSnapshot=null;
      ${before}
      ${after}
      return [()=>readLiveSnap678,withdrawalReader728]
    }`});
    const results=await page.evaluate(()=>{
      const {Game:G,SaveWire}=client633,S=G.S;
      start712(50);
      const base=S.mons,member=S.pension.mons.pop();
      S.mons=Array.from({length:1542},(_,i)=>({...base[i%base.length],uid:'box'+i}));
      S.mons.push(member.mon);
      G.save();
      const input=saved633();
      S.mons.pop();S.pension.mons.push(member);G.save();
      const ack=saved633(),id=member.mon.uid;
      const rows=[];
      for(const packed of [false,true]){
        const encode=o=>JSON.stringify(packed?SaveWire.pack(structuredClone(o)):o);
        const a=encode(input),b=encode(ack);
        if(packed&&JSON.parse(a).mz?.m?.length!==1543)throw Error('invalid wire fixture');
        for(const variant of [0,1]){
          let raw,projected=0,reads=0;
          const injected={...PCP,slim(s){
            projected+=(s.mz?.m||s.mons).length;
            return PCP.slim(s);
          }};
          const make=make731({getItem(){reads++;return raw}},injected)[variant];
          const samples=[];
          for(let repeat=0;repeat<11;repeat++){
            const read=make([{u:id}]);projected=reads=0;
            const start=performance.now();
            for(let j=0;j<16;j++){
              raw=j===15?b:a;
              const value=read(),m=variant?value?.rows?.get(id):value?.mons?.find(m=>m.u===id);
              if(!m||m.w!==(j===15?'pension':'box')||m.i!==member.mon.id||!m.s)throw Error('mismatch '+[packed,variant,j]);
            }
            samples.push(performance.now()-start);
          }
          rows.push({packed,variant,reads,projected,medianMs:+samples.sort((a,b)=>a-b)[5].toFixed(2)});
          if(variant){
            const read=make([{u:id}]);
            raw=a;if(!read())throw Error('initial read');
            for(const missing of [null,'{','{}']){raw=missing;if(read())throw Error('stale receipt')}
            raw=b;if(read()?.rows.get(id)?.w!=='pension')throw Error('recovery');
          }
        }
      }
      return rows;
    });
    for(const r of results){
      assert.equal(r.reads,16);
      assert.equal(r.projected,r.variant?1:1543*15+1542);
    }
    assert.deepEqual(page.errors,[]);
    console.log('PEN731',engine,JSON.stringify(results));
  }finally{await page.close()}
}
(async()=>{
  for(const engine of process.env.ENGINE407?[process.env.ENGINE407]:['chromium','firefox']){
    const b=await pw[engine].launch({headless:true});
    try{await run(b,engine)}finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
