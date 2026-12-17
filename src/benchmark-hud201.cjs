// Shared game day and world boss window. Validate the actual counters before timing.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function read(dir){
 const box=vm.createContext({});box.self=box;
 vm.runInContext(fs.readFileSync(path.join(dir,'core.js'),'utf8'),box);
 return box.PCP;
}
const old=read(process.argv[2]||'../prior200/chrome'),next=read(process.argv[3]||'chrome'),at=Date.parse('2026-12-17T00:00:00Z');
const states=Array.from({length:20},(_,i)=>({worldLive:true,story:{unlocked:101,badges:['Maître','Maître Hoenn','Maître Sinnoh','Maître Kalos']},eggs:[{hatchAt:at+i*1000}],under:{day:old.ugDate(at),sent:i%10,extra:3,slots:[{end:at+i*7000}]},candy:{played:old.ugDate(at),runs:i%3},bloc:{played:old.ugDate(at),runs:i%2}}));
const results=[[],[]];
for(let i=0;i<100;i++){
 const s=states[i%20],t=at+i*1234;
 assert.equal(JSON.stringify(old.dailyTiles(s,t)),JSON.stringify(next.dailyTiles(s,t)));
}
for(let i=0;i<10;i++)for(const id of i%2?[1,0]:[0,1]){
 const api=[old,next][id],start=process.cpuUsage();
 for(let j=0;j<500;j++)api.dailyTiles(states[j%20],at+j*1234);
 const cpu=process.cpuUsage(start);
 if(i>=2)results[id].push((cpu.user+cpu.system)/1000);
}
const median=arr=>{const a=[...arr].sort((a,b)=>a-b);return (a[3]+a[4])/2};
const [a,b]=results.map(median);
console.log({ms:results,old:a,now:b,reduction:1-b/a});
