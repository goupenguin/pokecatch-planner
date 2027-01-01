'use strict';
// Frozen distribution format for compatibility tests. Never shipped or used by the build.
const assert=require('node:assert/strict');
function packedTables748(files){
  const ug='data/ug.json',boss='data/boss.json',source=files.get(ug);
  const table=JSON.parse(source),levels=table.Q.length;
  assert.ok(levels>0&&!Object.hasOwn(table,'grid748'),'unexpected underground format');
  const grids=new Map();
  for(const biome of Object.values(table.biomes))for(const raw of Object.values(biome.cand)){
    const grid=Buffer.from(raw,'base64'),width=biome.wild.length+biome.guards.length;
    assert.ok(width*levels===grid.length&&grid.toString('base64')===raw,'invalid underground grid');
    // A first value and then adjacent Q differences, grouped by opponent.
    const delta=Buffer.allocUnsafe(grid.length);
    for(let x=0;x<width;x++)for(let i=x,j=x*levels;i<grid.length;i+=width,j++)
      delta[j]=grid[i]-(i<width?0:grid[i-width]);
    grids.set(raw,delta.toString('base64'));
  }
  const encoded=source.replace(/"([A-Za-z0-9+/]{80,}={0,2})"/g,(_,raw)=>{
    assert.ok(grids.has(raw),'unexpected value outside underground grids');
    return '"'+grids.get(raw)+'"';
  });
  const packed=JSON.parse(encoded);
  for(const [area,biome] of Object.entries(table.biomes))for(const [id,raw] of Object.entries(biome.cand))
    assert.equal(packed.biomes[area].cand[id],grids.get(raw),'underground row not encoded');
  const extensions={[ug]:encoded.replace('{','{"grid748":1,'),[boss]:packBoss748(files.get(boss))};
  return {extensions,encoded,levels};
}
function packBoss748(raw){
  const table=JSON.parse(raw),ids=Object.keys(table.cand),width=table.bosses.length,n=ids.length*width;
  // Split the two values per match into six byte planes. Never round a new
  // data format into this one: fall back to the original JSON if necessary.
  if(!n||n>1<<20)return raw;
  const buf=Buffer.allocUnsafe(n*6);
  for(let i=0;i<ids.length;i++){
    const row=table.cand[ids[i]];
    if(row.length!==width||!Number.isSafeInteger(+ids[i])||+ids[i]<=0||String(+ids[i])!==ids[i])return raw;
    for(let j=0;j<width;j++)for(let f=0;f<2;f++){
      if(row[j].length!==2)return raw;
      const v=row[j][f],scale=f?100:1e6,u=Math.round(v*scale),k=i*width+j+f*n*3;
      if(!Number.isSafeInteger(u)||u<0||u>0xffffff||!Object.is(u/scale,v))return raw;
      buf[k]=u;buf[k+n]=u>>>8;buf[k+n*2]=u>>>16;
    }
  }
  return JSON.stringify({...table,cand:{planes748:1,ids,bytes:buf.toString('base64')}});
}
module.exports=packedTables748;
