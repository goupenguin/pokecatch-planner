// A deterministic minute of repeated polling before a valid save returns.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
function exercise(dir){
 const game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
 const src=game.slice(game.indexOf('let saveWorker=null'),game.indexOf('const parsedSave='));
 let ms=0,calls=0,changed=0;
 const ctx={paused:false,pureAFK:false,economy110:false,panelActive:false,nightStats:null,program8:()=>null,
 Date:{now:()=>ms},document:{querySelector:()=>null},navigator:{userAgent:''},setTimeout:()=>1,clearTimeout(){},CustomEvent:class{},
 window:{dispatchEvent(){changed++}},console:{warn(){}},worker:{postMessage(j){
  calls++;ctx.saveResult(j.raw==='valid'?{type:'result',id:j.id,snapshot:{mons:[]},save:{}}:{type:'error',id:j.id,message:'invalid'});
 }}};
 vm.runInNewContext(src+';saveWorker=worker;this.ready=snapshot20',ctx);
 const read=x=>ctx.offerSave('auto',false,x);
 for(ms=0;ms<60000;ms+=1000){read('broken');assert.equal(ctx.ready(),null)}
 const attempts=calls;read('valid');assert(ctx.ready());assert.equal(changed,1);
 return {attempts,changed};
}
const before=exercise(process.argv[2]),after=exercise(process.argv[3]||'chrome');
console.log({before,after});assert(after.attempts<=before.attempts*.8);assert.equal(before.changed,after.changed);
