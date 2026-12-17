'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.self=global;
require('./core.js');
const p=PCP,live=require('./data/live.json'),routes=require('./data/route.json'),W=require('./data/wild.json'),wx=require('./data/wx.json');
const rates=[[.01,100,68.81,120],[.015,75,49.74,93],[.03,50,28.73,62]];
for(const [rate,start,mean,q] of rates){
  for(let dry=0;dry<400;dry++)assert.equal(p.wildGemChance(rate,dry),Math.min(1,rate+Math.max(0,dry+2-start)*.005));
  const stat=p.wildGemStats(rate,0);assert(Math.abs(stat.mean-mean)<.02);assert.equal(stat.q90,q);
}
const a=p.wildGemStats(.01,120);assert.equal(+(a.chance*100).toFixed(2),12);assert(Math.abs(a.mean-6.88)<.02);assert.equal(a.q90,14);
assert.equal(p.wildGemChance(.01,296),1);
const tag='charizardite',keys=['charizardite-x','charizardite-y'],state={n:{[tag]:531},nd:{[tag]:120},g:{},s:{}};
assert.equal(p.wildGemDry(state,tag,keys,531),120);
assert.equal(p.wildGemDry({n:{[tag]:531}},tag,keys,531),531);
assert.equal(p.wildGemDry({s:{[keys[1]]:[0,1]}},tag,keys,531),0);
assert.equal(p.wildGemDry({nd:{[tag]:0},n:{[tag]:531}},tag,keys,531),0);
const roll=p.mkRoll(live.key,11,22);
function reference(R,tag,gems,rate,n,M,count){
  const g=new Set(gems.filter(g=>p.ownCnt(M,g,false))),s=new Set(gems.filter(g=>p.ownCnt(M,g,true)));
  let dry=p.wildGemDry(M,tag,gems,n),out=[];
  const start=rate===.01?100:rate===.015?75:50;
  for(let k=n;out.length<count;k++){
    const pool=gems.filter(x=>!g.has(x)||!s.has(x));if(!pool.length)break;
    const chance=Math.min(1,rate+Math.max(0,dry+2-start)*.005);
    if(R('gem:'+tag,k,0)>=chance){dry++;continue}
    dry=0;
    const gem=pool[Math.floor(R('gem:'+tag,k,1)*pool.length)],sh=g.has(gem)||!s.has(gem)&&R('gem:'+tag,k,2)<.1;
    out.push({left:k-n+1,at:k,g:gem,sh});
    (sh?s:g).add(gem);
  }
  return out;
}
let checks=0;
for(const d of live.drops)for(let dry of [0,1,33,49,74,99,120,199,296])for(const has of [0,1,2,3]){
  const gems=[d.gem].flat(),tag=d.tag||d.gem,n=500,save={n:{[tag]:n},nd:{[tag]:dry},g:has&1?{[gems[0]]:[0,1]}:{},s:has&2?{[gems[0]]:[1,0]}:{}};
  const expected=reference(roll,tag,gems,d.rate,n,save,4);
  const before=JSON.stringify(save);
  assert.deepEqual(p.predictGem(roll,'gem:',tag,gems,d.rate,n,save,.1,2,4)?.hits||[],expected);
  assert.equal(JSON.stringify(save),before);
  assert.deepEqual(p.slim({mega:save},{}).mega.nd,save.nd);
  checks++;
}
const exact=p.predictGem(roll,'gem:',tag,keys,.01,531,state,.1,2,4);
assert.equal(exact.hits.length,4);
assert.deepEqual(new Set(exact.hits.map(h=>h.g+':'+h.sh)).size,4);
// worker and fallback must agree on a qualifying actual map, including cache invalidation.
live.rtNodes={};live.rtMeta={};
for(const [k,arr] of Object.entries(routes.r))for(const o of arr)if(o.kind==='wild'){const m=live.rtNodes[o.ci]||={};m[k]||=new Set();for(const n of o.nodes)m[k].add(n.nm);}
live.routes105=routes;
const ctx={console};ctx.self=ctx;ctx.globalThis=ctx;const msg=[];ctx.postMessage=x=>msg.push(x);
vm.createContext(ctx);ctx.importScripts=f=>vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'farm-worker.js'),'utf8'),ctx);
ctx.onmessage({data:{type:'init',live}});
const r=routes.r.venusaurite.find(x=>x.kind==='wild'),save={trainer:{id:22,since:11},mega:{g:{venusaurite:1},s:{},n:{venusaurite:500},nd:{venusaurite:120}},adv:{chapter:r.ci,node:0,nodes:r.nodes.map(n=>({name:n.nm,type:'wild'}))}};
const go=()=>{ctx.onmessage({data:{type:'farm',id:1,save}});assert.equal(msg.at(-1).type,'farm',msg.at(-1).message);return msg.at(-1).result.list.find(x=>x.tag==='venusaurite')};
let x=go();assert(x);assert.equal(x.dry,120);assert.equal(x.pred.left,p.predictGem(roll,'gem:','venusaurite',['venusaurite'],.01,500,save.mega,.1,2).next.left);
const first=x.pred.left;let n=0;
for(let j=1;j<first;j++){save.mega.n.venusaurite++;save.mega.nd.venusaurite++;assert.equal(go().pred.left,first-j);n++;}
save.mega.nd.venusaurite=0;x=go();assert.equal(x.dry,0);
save.mega.s.venusaurite=1;assert(!go());
ctx.onmessage({data:{type:'stats',id:2}});console.log('worker cache stats',msg.at(-1).stats);
assert(msg.at(-1).stats.reuses>=n);
// Changing pity must change route score, never the actual encounter-to-battle conversion.
const snap=p.slim({trainer:{id:22,since:11},adv:{chapter:r.ci,unlocked:101},mega:{n:{venusaurite:500},nd:{venusaurite:0}}},{});
const now=Date.parse('2026-12-17T10:00:00+08:00');
const low=p.stoneRanks105(snap,W,live,wx,routes,now).get('venusaurite');
const high=p.stoneRanks105({...snap,mega:{...snap.mega,nd:{venusaurite:120}}},W,live,wx,routes,now).get('venusaurite');
assert(low.length>0);assert.equal(low[0].ci,high[0].ci);assert(Math.abs(high[0].expected/low[0].expected-12)<1e-8);
const battle=p.stoneBattles175(snap,W,live,wx,high[0].ci,{gems:['venusaurite']},7,now);
assert(Math.abs(battle-7*high[0].chance*high[0].cost/high[0].expected)<1e-7);
assert.equal(p.spotChance(.01,33),.01);assert.equal(p.spotChance(.01,34),.015);
assert.equal(p.raidChance(.03,28,false,false),.03);assert.equal(+p.raidChance(.03,29,false,false).toFixed(3),.035);
assert.equal(p.raidChance(.03,9,true,false),.04);assert.equal(p.raidChance(.03,400,true,true),.03);
console.log('PASS',checks,'official-formula and ownership cases, worker cache and route scaling');
// Run the real independent HUD renderer with a tiny DOM fixture. No game actions.
const code=fs.readFileSync(path.join(__dirname,'game.js'),'utf8');
const renderer=code.slice(code.indexOf('  let meter30=null,goal30=null;'),code.indexOf('  function paintLive30()'));
class El{
  constructor(){this.style={};this.dataset={};this.attributes={};this.children=[];this.textContent='';}
  setAttribute(k,v){this.attributes[k]=String(v)}
  getAttribute(k){return this.attributes[k]}
  appendChild(c){this.children.push(c);c.parentElement=this}
  prepend(c){this.children.unshift(c);c.parentElement=this}
  remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null}
  querySelector(sel){if(sel==='.pcp-mini-copy')return this.children.find(x=>x.clock)||null;if(sel==='[data-pcp=mini-stone]')return this.children.find(x=>x.dataset.pcp==='mini-stone')||this.children.find(x=>x.clock)?.querySelector(sel)||null;return null}
  set innerHTML(v){this.children=[new El(),new El()];this.lastChild.appendChild(new El());}
  get firstChild(){return this.children[0]}
  get lastChild(){return this.children.at(-1)}
}
const line=new El(),clock=new El();clock.clock=true;line.appendChild(clock);
let raw={...save,mega:{g:{},s:{},n:{venusaurite:500},nd:{venusaurite:120}}},etaLeft=[];
const hud={PCP:p,AR:{on:true,home105:r.ci,owner105:22,x:{kind:'drop',tag:'venusaurite',gems:['venusaurite']}},paused:false,pureAFK:false,
 document:{querySelector:()=>line,createElement:()=>new El()},window:{__pcpFarmNow:()=>({LIVE:live})},
 parsedSave:()=>raw,owner179:s=>s.trainer.id,cnt:(s,g,sh)=>p.ownCnt(s.mega,g,sh),liveEta33:(x,l)=>{etaLeft.push(l);return l+' 场'}};
vm.createContext(hud);vm.runInContext(renderer+';this.paint=liveStone30;this.meter=()=>meter30;',hud);
function meter(dry,chance){
  hud.paint();const el=hud.meter(),bar=el.lastChild;
  assert.equal(+bar.getAttribute('aria-valuenow'),dry);
  assert.match(el.firstChild.textContent,new RegExp('下次 '+chance+'%'));
  const expected=p.predictGem(p.mkRoll(live.key,raw.trainer.since,raw.trainer.id),'gem:',hud.AR.x.tag,[hud.AR.x.tag],.01,raw.mega.n[hud.AR.x.tag],raw.mega,.1,2,1).next.left;
  assert.equal(+bar.getAttribute('aria-valuemax'),dry+expected);assert.equal(etaLeft.at(-1),expected);
}
meter(120,12);
const hit=p.predictGem(roll,'gem:','venusaurite',['venusaurite'],.01,500,raw.mega,.1,2,1).next;
raw.mega.n.venusaurite=hit.at+1;raw.mega.nd.venusaurite=0;raw.mega[hit.sh?'s':'g'].venusaurite=[0,1];
meter(0,1);
raw.mega.n.venusaurite++;raw.mega.nd.venusaurite=1;meter(1,1);
hud.AR.x={kind:'drop',tag:'blazikenite',gems:['blazikenite']};raw.mega.n.blazikenite=800;raw.mega.nd.blazikenite=296;meter(296,100);
assert.match(hud.meter().firstChild.textContent,/火焰鸡石/);
raw={...raw,trainer:{id:99,since:11}};hud.paint();assert.equal(hud.meter(),null);
console.log('PASS independent HUD and clock: long lifetime counter, reset on stone, guaranteed drop, retarget, account isolation');
