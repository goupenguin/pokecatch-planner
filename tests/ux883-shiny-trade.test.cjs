const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const chrome = name => path.resolve(__dirname, '../chrome', name);
global.self = global;
require(chrome('core.js'));
require(chrome('view140.js'));
require(chrome('vx570-ui.js'));

const now = Date.parse('2027-01-01T23:30:00+08:00');
const forecast = {timed:true,timeOf:left=>now+left*60*1000};
const items = [
  {uid:'a',id:25,formId:25,at:10,normal506:false},
  {uid:'b',id:4,formId:4,at:4000,normal506:false},
  {uid:'c',id:7,formId:7,at:5000,normal506:true},
  {uid:'d',id:1,formId:1,at:20,normal506:false}
];
const strip = PCP.wildBookingStrip883(items,{n0:0,now,forecast,periodOf:i=>i.uid==='a'?0:i.uid==='b'?5:2});
assert.deepEqual(strip.map(x=>x.uid),['a','d']);
assert.equal(strip[0].period,0);
assert.equal(strip[0].within48,true);
assert.equal(strip[1].within48,true);
assert.equal(PCP.wildBookingStrip883(items,{n0:0,now,forecast:{timed:false,timeOf:()=>now},periodOf:()=>0}).every(x=>x.unknown),true);

const species={sp:{25:{n:'皮卡丘'},4:{n:'小火龙'}}};
const snap={adv:{badges:[]},trade107:{day:'2027-01-01',used:[0,0,0],offers:[
  {id:25,want:4,dem:3,at:now-10*60000,expires:now+600000},
  {id:25,want:7,dem:3,at:now-180*60000,tt:120,expires:now+600000,status:'active'},
  {id:4,want:25,dem:1,at:now-60000,expires:now+600000,status:'settled',settled:true}
]}};
const html=PCP_UI570.tradeStatus590(snap,species,now,PCP.tradeState107(snap,species,now),PCP.tradeNotes221(snap.trade107.offers,now));
assert.match(html,/data-trade-group/);
assert.match(html,/皮卡丘 · 2 笔/);
assert.match(html,/预计接单/);
assert.match(html,/到点待核对/);
assert.match(html,/已结算/);
assert.equal((html.match(/data-trade-group/g)||[]).length,2);
for(const [status,label] of [['settled','已结算'],['cancelled','已撤单'],['sending','发送中']]){
  for(const expires of [now-1000,now+1000]){
    const offers=[{id:25,want:4,at:now-60000,dem:3,status,sending:status==='sending',expires,paidFee:35}];
    const one={...snap,trade107:{...snap.trade107,offers}};
    const rendered=PCP_UI570.tradeStatus590(one,species,now,null,PCP.tradeNotes221(offers,now));
    assert.match(rendered,new RegExp('data-trade-status="'+label+'"'));
    assert.doesNotMatch(rendered,/待成交|等游戏结算|已到期|核对退回|主动撤单|实付 35|高需求/);
  }
}
// UX885 keeps the seven period entry points reachable when the queue or the
// detailed encounter panel is collapsed. Browser screenshots remain separate.
const app = fs.readFileSync(path.resolve(__dirname, '../chrome/app.js'), 'utf8');
assert.match(app, /alwaysPeriodHtml883/);
assert.match(app, /ws-period-always883/);
assert.match(app, /return queueHtml\+alwaysPeriodHtml883\(\)/);
assert.match(app, /closedPeriodHtml883=!huntOpen/);
console.log('PASS UX885 source guard: fixed 1-7 period row remains reachable with queue closed/open');
console.log('PASS UX883 pure helpers: 48h booking strip and grouped trade statuses');
