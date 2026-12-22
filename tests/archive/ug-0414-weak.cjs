
const fs=require('fs'),vm=require('vm'),path=require('path');
const base=process.cwd();const data=Object.fromEntries(['species','ug','boss','xp','taste','evo','live'].map(n=>[n,JSON.parse(fs.readFileSync(path.join(base,'data',n+'.json'),'utf8'))]));
function context(calc){const c={console,atob,TextEncoder,TextDecoder,performance};c.self=c;vm.createContext(c);for(const f of ['core.js',calc,'compute.js'])vm.runInContext(fs.readFileSync(path.resolve(base,f),'utf8'),c,{filename:f});c.PCJ.setData(data);return c}
const old=context('../work-042-before-0414/calc.js'),cur=context('calc.js');
const save=JSON.parse(fs.readFileSync('../save/save-real.json','utf8'));
const os=old.PCP.slim(save),ns=cur.PCP.slim(save),osh=old.PCC.shinyCtx(os),nsh=cur.PCC.shinyCtx(ns);
const ZH={flooded:'水湾',volcanic:'火山',crystal:'水晶',dark:'黑暗',ancient:'远古',galleries:'坑道'};
const tiers=[['普通 Lv60-80 0-1阶',m=>m.l>=60&&m.l<=80&&m.r<=1&&!m.s],['Lv100 0-2阶非传说',m=>m.l>=100&&m.r<=2&&!(data.species.sp[m.i]||{}).L],['Lv100 3-4阶',m=>m.l>=100&&m.r>=3&&m.r<=4]];
for(const [label,f] of tiers){const om=os.mons.filter(f),nm=ns.mons.filter(f);console.log('== '+label+' ('+om.length+' 只)');
 for(const b of cur.PCC.ugBiomes()){const ob=old.PCC.ugBest(b,om,osh,1),nb=cur.PCC.ugBest(b,nm,nsh,1),o100=old.PCC.ugBest(b,om,osh,100);
  console.log(ZH[b],'改前从1层:',ob&&ob.floor.toFixed(1),' 改后从1层:',nb&&nb.floor.toFixed(1),' 0.4.2式从100层:',o100&&o100.floor.toFixed(1))}}
