(arg)=>{
 const a=globalThis.__PCA,LZ=a.LegendZones;const out={};
 for(const z of LZ.ZONES){const foes=new Set([z.id]);try{foes.add(LZ.foe(z))}catch(e){}try{foes.add(LZ.eliteFoe(z))}catch(e){}
  for(const f of foes){if(f==null)continue;const n=LZ.knobs(z.id,f);const hp=n.hp??a.CONFIG.LEGEND_ZONE.HP,pw=n.power??a.CONFIG.LEGEND_ZONE.POWER;
   const e=[1,2,3,4,5].map(t=>{const k=LZ.eliteKnobs(z.id,f,t,false);return [+k.hp.toFixed(5),+k.power.toFixed(5)]});const c=LZ.eliteKnobs(z.id,f,5,true);
   out[f]={z:z.id,n:[hp,pw],e,c:[+c.hp.toFixed(5),+c.power.toFixed(5)],wb:z.wb?1:0,ne:z.noElite?1:0}}}
 return out}
