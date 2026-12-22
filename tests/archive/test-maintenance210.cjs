const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync(__dirname+'/game.js','utf8');
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const code=cut('const timers=new Map()','function setPaused(')+cut('const schedule=(hud,','const setTimeout=(f,t,');
for(const operation of ['clear','pause','hide','close']){
 const check=new Function('operation','assert',`
 let paused=false,pureAFK=false,panelActive=true,now=0,calls=0;
 const Date={now:()=>now},dead=()=>false,document={hidden:false},window={setInterval:()=>1,clearInterval(){}},PERF={until:0},performance={now:()=>0};
 ${code}
 setInterval(()=>{if(operation==='clear')clearInterval(second);if(operation==='pause')paused=true;if(operation==='hide')document.hidden=true;if(operation==='close')panelActive=false},5);
 const second=setInterval(()=>calls++,5);
 now=5;runScheduler();assert.equal(calls,0);
 `);
 check(operation,assert);
}
new Function('assert',`
let paused=false,saveApplied=1,saveSequence=1,saveSnapshot={mons:[]},saveObject={adv:{chapter:5}};
${cut('function snapshot20(','// Check live zone members')}
${cut('function fastSave(keys=', 'window.__pcpFastSave=')}
assert.equal(fastSave().adv.chapter,5);
saveSequence++;assert.equal(fastSave(),null);assert.equal(parsedSave(),null);
saveApplied++;assert.equal(parsedSave(),saveObject);paused=true;assert.equal(fastSave(),null);
`)(assert);
console.log('PASS scheduler cancellation, pause, hide, close and stale saves');
