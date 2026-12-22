const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.argv[2],'utf8');
assert.equal(require('node:crypto').createHash('sha256').update(source).digest('hex'),'34dfb8a4eba87dd27d7867a9cc76f1f2ac8f91eb69828ced0bff134444d98919');
const pos=source.indexOf('a.addEventListener("beforeunload",Ht)');
const code=source.slice(source.lastIndexOf('const Ht=',pos),pos);
const limit=Number(source.match(/const xe=8,y=([\de]+);let ne=null/)[1]);
assert.equal(limit,30000);
const simulate=new Function('a','X','Date','y','let $e=false,be=false,$a=false,mt=0;'+code+'return Ht;');
for(const [delay,expected] of [[29999,29999],[30000,30000],[30001,0],[34000,0]]){
 let now=0;const writes=[];
 const X={S:{lastTick:-1},time:()=>now,save(){writes.push(X.S.lastTick)}};
 const unload=simulate({},X,{now:()=>now},limit);
 unload();now=delay;unload();
 assert.deepEqual(writes,[0,expected]);
}
console.log('PASS official visibility/unload clock boundary');
