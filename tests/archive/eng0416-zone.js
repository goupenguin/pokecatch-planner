(arg)=>{
 const a=globalThis.__PCA,G=a.Game,A=a.Adventure;const S=G.S;const out=[];
 for(const cfg of arg.runs){let win=0,loss=0,other=0;const types={};let auraV=null,first=null;
  for(let t=0;t<cfg.n;t++){const st=structuredClone(S);st.team=cfg.uids.slice();st.eventTeams=st.eventTeams||{};st.eventTeams['zone:'+cfg.z]=cfg.uids.slice();
   for(const m of st.mons){if(cfg.uids.includes(m.uid)){delete m.hp;delete m.status}}
   st.adv.event=null;st.adv.league=null;st.adv.tower=null;st.adv.battle=null;st.adv.pending=null;
   st.adv.zone=cfg.elite?{id:cfg.z,foe:cfg.foe||cfg.z,level:100,back:st.adv.chapter,elite:cfg.elite}:{id:cfg.z,foe:cfg.foe||cfg.z,level:100,back:st.adv.chapter};
   let res=null;
   try{G.sandbox(st,()=>{if(auraV==null)auraV=A.rankAura(G.teamMons());let inZ=false;
     for(let i=0;i<4000&&!res;i++){const ev=A.step()||[];for(const e of ev){if(t===0)types[e.type]=(types[e.type]||0)+1;
       if(e.type==='battleStart'){if(inZ&&!res){res='loss'};if(e.kind==='static'&&!inZ){inZ=true;if(!first)first={hp:e.enemy&&e.enemy.hpMult,aura:e.enemy&&e.enemy.aura}}else if(inZ){res=res||'loss'}}
       if(inZ&&!res&&e.type==='victory')res='win';
       if(inZ&&!res&&/defeat|lose|whiteout|faint|blackout/i.test(e.type))res='loss';}
       if(inZ&&!res&&!st.adv.battle&&!st.adv.zone)res='loss'}})}catch(e){res='err:'+String(e).slice(0,120)}
   if(res==='win')win++;else if(res==='loss')loss++;else other++;}
  out.push({name:cfg.name,n:cfg.n,win,loss,other,aura:auraV,types,first})}
 return out}
