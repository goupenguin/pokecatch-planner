const assert=require('node:assert/strict');
const code=require('node:fs').readFileSync(__dirname+'/game.js','utf8');
const fn=code.slice(code.indexOf('function runReady200()'),code.indexOf('function watchTick()',code.indexOf('function runReady200()')));
for(const [op,want] of [['','pim'],['conflict=true','p'],['saveSequence++','p'],['AUTO.serial++','p'],['navigator.onLine=false','p'],['paused=true','p'],['document.hidden=true','p'],['pureAFK=true','p']]){
  for(const during of ['pulse','pilot']){
    const run=new Function(`let conflict=false;const conflict103=()=>conflict;let saveSequence=1,paused=false,pureAFK=false,deferredWatch200=true,trace='';
    const AUTO={serial:0},navigator={onLine:true},document={hidden:false},dead=()=>false,snapshot20=()=>true;
    const window={__pcpFlow108:{pulse(){trace+='p';${during==='pulse'?op:''}}}};
    const tickPilot=()=>{trace+='i';${during==='pilot'?op:''}},mapActions={idleTick(){trace+='m'}};
    ${fn}
    runReady200();return trace`);
    assert.equal(run(),during==='pilot'&&op?'pi':want);
  }
}
