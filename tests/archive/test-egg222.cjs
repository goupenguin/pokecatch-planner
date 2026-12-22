const {chromium,firefox}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
for(const engine of [firefox,...(process.env.CHROMIUM_PATH?[chromium]:[])]){
 const b=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH}:{});try{
 const p=await b.newPage();
 for(const width of [320,360,390,430,768]){
 await p.setViewportSize({width,height:750});
 for(const dir of [process.argv[2]||'chrome']){
 const css=fs.readFileSync(dir+'/pichu.js','utf8').split('\n').filter(l=>l.trim().startsWith('#screen-pension #pen-eggs')).join('\n');
 await p.setContent('<style>body{margin:14px}#pen-eggs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.pen-egg{height:80px}i{position:absolute;right:0;top:0;width:25px;height:25px}'+css+'</style><div id="screen-pension"><div id="pen-eggs">'+['普','✨ 预计闪','✨ 闪','待同步'].map((x,i)=>'<div class="pen-egg" data-egg="'+i+'" data-pcp-egg-mark="'+x+'" '+(x.includes('闪')?'data-pcp-egg-shiny':'')+'><i></i></div>').join('')+'</div></div>');
 const results=await p.evaluate(()=>Array.from(document.querySelectorAll('.pen-egg'),el=>{
 const s=getComputedStyle(el,'::after'),a=el.querySelector('i').getBoundingClientRect(),r=el.getBoundingClientRect();
 const probe=document.createElement('span');
 for(const key of s)probe.style.setProperty(key,s.getPropertyValue(key));
 probe.textContent=s.content.startsWith('"')?s.content.slice(1,-1):el.dataset.pcpEggMark;
 el.append(probe);const m=probe.getBoundingClientRect();
 return [m.width>0&&m.right<a.left&&m.left>=r.left&&m.bottom<r.top+40&&s.pointerEvents==='none',probe.textContent];
 }));
 assert.deepEqual(results,[[true,'普'],[true,'预闪'],[true,'闪'],[true,'待']]);
 }
 }console.log(engine.name(),'5 widths PASS');
 }finally{await b.close()}
}
})().catch(e=>{console.error(e);process.exitCode=1});
