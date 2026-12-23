import fs from 'fs'; import vm from 'vm';
const w=process.env.WORK_DIR;
const raw=JSON.parse(fs.readFileSync(process.env.SAVE_PATH || '','utf8'));
const ctx={console,setTimeout,clearTimeout,performance,Math,Date,JSON,Number,String,Array,Object,Set,Map,WeakMap,RegExp,Error,Promise,Intl};ctx.globalThis=ctx;ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const f of ['core.js','calc.js']) vm.runInContext(fs.readFileSync(w+'/'+f,'utf8'),ctx);
const D={};for(const n of ['species','evo','bloc','moves','live','boss','taste','guides','mega'])D[n]=JSON.parse(fs.readFileSync(w+'/data/'+n+'.json','utf8'));
ctx.D=D;ctx.PCC.setData(D);
const slim=ctx.PCP.slim(raw,{device:'t'});
const rules=ctx.PCC.candyRules?ctx.PCC.candyRules(slim,D):{cap:100,amount:{big:30000}};
const by=new Map(slim.mons.map(m=>[String(m.u),m]));
const sp=D.species.sp;
for(let s=0;s<=5;s++){const d=JSON.parse(fs.readFileSync('test/whole-mega-73831-s'+s+'.json','utf8'));
for(const st of d.stages){console.log('==',st.stage,'cur',st.curWin);
for(const t of st.top.slice(0,10)){const own=!String(t.u).startsWith('vg:');const m=own?by.get(String(t.u)):null;
const from=m?{...m}:{l:t.cur?+String(t.cur).split('/')[0]:100,r:0,x:0};
const c=ctx.PCC.expense304(from,5,100,rules);
console.log((t.s?'S':'N')+(sp[t.i]?.n||t.i),own?'owned':'unowned',m?(m.l+'/'+m.r):'', 'win',t.win,'gems',c&&c.gems,'big',c&&c.big,'xp',c&&Math.round(c.xp));}
console.log('joint',JSON.stringify(st.joint).slice(0,300));}}
