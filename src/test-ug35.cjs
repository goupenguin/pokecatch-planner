global.window=global.self=global;
const dir=process.argv[2]||'src',fs=require('fs'),assert=require('assert');
require('../'+dir+'/core.js');
const code=fs.readFileSync(dir+'/game.js','utf8'),part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
let reads=0,paints=0,saveSnapshot={under:{slots:[{end:100},{end:200}]}},offerSave=()=>reads++,paint=async()=>paints++;
const {status35,roster35,check35}=new Function('saveSnapshot','offerSave','paint',part('let lastUgSource','async function paint')+'let deadline35=100;'+part('function check35','const bayObserver')+'return {status35,roster35,check35}')(saveSnapshot,offerSave,paint);
const day=PCP.ugDate(),u={day,used:{},regionBlocked:[],extra:3,sent:8,slots:[]};
let prev;
for(const sent of [null,undefined,'',false,' ',11,-1,0.5]){
 const under={...u,sent},roster=PCP.ugRoster({under},day);
 assert.equal(status35(roster,true,under),'正在同步地下派遣次数');
}
for(const [fields,sync,expected] of [[{},true,''],[{sent:10},true,'今日 10 场已全部派完'],[{sent:10},false,'正在同步地下派遣次数'],[{day:'old'},true,'正在同步地下派遣次数'],[{used:null},true,'正在同步地下派遣次数'],[{regionBlocked:null},true,'正在同步地下派遣次数']]){
 const s={under:{...u,...fields}},r=roster35(s,s);assert.notStrictEqual(prev,r);prev=r;
 assert.equal(status35(r,sync,s.under),expected);if(!expected)assert.equal(r.runs,2);
 assert.strictEqual(r,roster35(s,s));
}
for(let t of [99,100,101,199,200,201])check35(t);
assert.equal(reads,2);assert.equal(paints,2);
let s={under:u,mons:Array.from({length:1000},(_,u)=>({u}))};
for(let fn of [()=>PCP.ugRoster(s),()=>roster35(s,s)]){
 let start=process.cpuUsage(),rows=new Set;for(let i=0;i<100;i++){const r=fn();assert.equal(r.runs,2);rows.add(r)}
 console.log(rows.size,process.cpuUsage(start))
}
