const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const s=fs.readFileSync(process.argv[2]||'src/game.js','utf8');
 const loop=s.slice(s.indexOf('// Loop state is stored'),s.indexOf('\n})();',s.indexOf('// Loop state is stored'))+6);
 const hud=s.slice(s.indexOf('  let loopTouchUntil=')<0?s.lastIndexOf("  body.addEventListener('click'",s.indexOf('button[data-loop-off]')):s.indexOf('  let loopTouchUntil='),s.indexOf('  count.onclick=e=>'));
 const paint=s.match(/if\(body\._last!==html.*body\._last=html\}/)[0];
 for(const mode of ['compact','class','repaint','conflict','reset','normal']){
 const p=await b.newPage({hasTouch:true,viewport:{width:360,height:780}});
 p.on('pageerror',e=>console.error(e.message));
 await p.setContent('<div id="hud"></div><button id="chapter-btn">map</button><div id="screen-map"><button class="pg-loop on" data-loop="1">B</button></div>');
 await p.addScriptTag({content:`
 const body=document.querySelector('#hud'),m=document.querySelector('#screen-map'),t=m.firstChild,mode='${mode}';
 let adv={loops:[0,1]},reset=mode==='reset',hits=0;
 if(reset)adv.loops=[0];
 window.__pcpStopReset=()=>reset=false;window.__pcpAutoResetState=()=>({on:reset});
 if(mode!=='compact')m.className='active';
 document.querySelector('#chapter-btn').onclick=()=>m.className='active';
 if(mode!=='class')t.setAttribute('aria-checked',String(mode!=='conflict'));
 t.onclick=()=>{hits++;adv.loops=[0];t.remove()};
 const fastSave=()=>({adv}),dead=()=>false,paused=false,loadDataOnce=async()=>({ch:[['A','kanto'],['B','kanto']]}),autoTake=()=>true,autoFree=()=>{},offerSave=()=>{},mapActions={busy:()=>false,wait:async f=>f()};
 ${loop}
 ${hud}
 window.render=n=>{const html='<button data-loop-off="'+(reset?'reset':'1')+'">B</button>'+n;${paint}};
 render(1);
 if(mode==='repaint')body.addEventListener('pointerdown',()=>render(2));
 `});
 await p.locator('#hud button').tap({timeout:1800});
 await p.waitForTimeout(90);
 const got=await p.evaluate(()=>[hits,adv.loops,reset]);
 console.log(mode,got);assert.deepEqual(got,[['reset','conflict'].includes(mode)?0:1,mode==='conflict'?[0,1]:[0],false]);await p.close()
 }
 }finally{await b.close()}
})()
