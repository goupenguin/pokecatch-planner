const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync(__dirname+'/game.js','utf8');
const code=game.slice(game.indexOf('function recheck220()'),game.indexOf("window.addEventListener('online',recheck220)"));
const ctx={dead:()=>false,document:{},paused:false,pureAFK:false,conflict103:()=>false,navigator:{onLine:true},
 tabOwner:{tick:()=>true},offerSave:()=>{},pilot7:{on:true},pilotBusy7:false,pilotReady7:()=>true,
 saveSnapshot:{team:[1]},window:{},AUTO:{},tickPilot:()=>calls++};
let calls=0;
for(const change of [{paused:true},{pilot7:{on:false}},{navigator:{onLine:false}},{conflict103:()=>true},
 {pilotReady7:()=>false},{pilotBusy7:true},{saveSnapshot:{team:[]}},{window:{__pcpWildHandoff:()=>({yield:true})}},
 {document:{hidden:true}},{AUTO:{who:'reset'}},{tabOwner:{tick:()=>false}}]){
 vm.runInNewContext(code+';recheck220()',{...ctx,...change});assert.equal(calls,0);
}
vm.runInNewContext(code+';recheck220()',ctx);assert.equal(calls,1);
console.log('PASS reconnect and 11 exclusions');
