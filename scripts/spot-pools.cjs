// Rebuild daily encounter variants from the compact pools. Totals are the
// unmodified HABITATS.base sums in app.b2c3cb2405, before time/weather.
const fs=require('node:fs'),file=__dirname+'/../src/data/wild.json';
const W=JSON.parse(fs.readFileSync(file));
const totals=[[58,64.5,76,73,84],[97],[91,83,89,81.5,82.5,87,92,89,93,98,91,100,88.5,95]];
for(const ch of W.ch)for(const r of ch.routes){
  if(!r.spz)continue;
  const i=r.dims.spots[0],idx=W.spots[i].zones.indexOf(r.spz[i]),total=totals[i][idx];
  if(!total||r.dims.spots.length!==1)throw Error(r.nm);
  const burmy=[1,5].includes(idx)?41201:idx===13?41202:412;
  const weights=i===2?{[burmy]:30,415:25,420:20,265:10,190:8,214:5,446:2}:{349:1};
  const share=i===2?.15:.01,scale=total*share/(1-share);
  const low=Math.min(...r.pools[r.cb['day|clear']].map(x=>x[2]));
  const pools=[];
  for(const on of [0,1]){
    const cb={};
    for(const [key,k] of Object.entries(r.cb)){
      const rows=r.pools[k].filter(([id])=>!(id in weights)).map(x=>x.slice());
      for(const [sid,w] of Object.entries(weights)){
        const id=+sid;
        const native=id===265?(idx===10?18:idx===12?28:0):0;
        if(native&&key.startsWith('night|'))continue;
        const weight=Math.round((native+(on?scale*w/(i===2?100:1):0))*100)/100;
        if(weight)rows.push([id,weight,low,low+1]);
      }
      rows.sort((a,b)=>a[0]-b[0]);
      const index=pools.findIndex(p=>JSON.stringify(p)===JSON.stringify(rows));
      cb[key]=index<0?pools.push(rows)-1:index;
    }
    r.cbs['d'+i+':'+on]=cb;
  }
  r.pools=pools;r.cb=r.cbs['d'+i+':0'];
}
fs.writeFileSync(file,JSON.stringify(W));
