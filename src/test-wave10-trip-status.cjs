const assert=require('assert'),fs=require('fs'),vm=require('vm');
const app=fs.readFileSync(__dirname+'/app.js','utf8');
const segment=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const nodes=[{dataset:{ugEnd:'1061000'},textContent:''},{dataset:{ugEnd:'999000'},textContent:''}];
class Clock extends Date {static now(){return 1000000}}
const ctx={TAB:'home',Date:Clock,Math,Number,document:{querySelectorAll:()=>nodes},
  CFST:{loaded:true,day:{},plan:{'last|candy|fire':{key:'f'},f:{res:{team:[],avg:80,cal:1}}},pick:'fire'},
  CF_TZH:{fire:'火'},SNAP:{mons:[],candy:{}},team6:()=>'<team>',cfAsk:()=>{throw Error('unexpected calculation')}};
global.self=global;require('./core.js');ctx.PCP=PCP;require('./cf.js');ctx.PCF=PCF;ctx.CFST.pickDay=PCP.eventDaily(ctx.SNAP,'candy').day;
Object.assign(ctx,{esc:String,calendar166:()=>'',factoryFeed108:()=>'',factoryPay108:()=>'',nextPay108:()=>'',replayCard:()=>''});ctx.CFST.plan.f.res.eventSignature=PCP.eventSignature(ctx.SNAP,'candy');
vm.createContext(ctx);
vm.runInContext(segment('function candyCard()', 'let tower184=null,'),ctx);
vm.runInContext(segment('function ugTripStatus(', 'pcpEvery(updateUgCountdown,1000);'),ctx);
assert.match(ctx.ugTripStatus({recalled:true,end:1061000}),/已召回/);
assert.doesNotMatch(ctx.ugTripStatus({recalled:true,end:1061000}),/data-ug-end/);
assert.match(ctx.ugTripStatus({recalled:false,end:1061000}),/data-ug-end="1061000"/);
assert.equal(ctx.ugTripStatus({recalled:false,end:null}),'');
ctx.updateUgCountdown();assert.equal(nodes[0].textContent,'剩余 1分1秒');assert.equal(nodes[1].textContent,'已完成，待领取');
assert.match(ctx.candyCard(),/耗时待核算/);assert.doesNotMatch(ctx.candyCard(),/当前进行到/);
ctx.SNAP.candy.run={floor:18};const active=ctx.candyCard();assert.match(active,/剩余时间待核算/);assert.match(active,/当前进行到第 18 层/);assert.match(active,/不代表正在进行的队伍/);
// Verify the actual save-to-snapshot path preserves recall status.
global.self=global;require('./core.js');
const raw={};
raw.under=raw.under||{};raw.under.slots=[{theme:'dark',mons:[],start:100,end:1061000,recalled:200}];
const slot=PCP.slim(raw).under.slots[0];assert.notEqual(slot.rc,null);assert.match(ctx.ugTripStatus({end:slot.end,recalled:slot.rc!=null}),/已召回/);
console.log('trip status: recalled, running, finished, missing timing and candy-card states pass');
