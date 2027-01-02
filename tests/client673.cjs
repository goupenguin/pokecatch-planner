'use strict';
// Local, unchanged public bundles only. An unknown hash must not be counted
// as a verified client by an offline simulation or a browser fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const builds=[
 {id:'06351',version:'0.6.351',build:'ab134b0fa7',tail:'ft().catch(Ga)}()})();',name:'Os',
  hash:'a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4'},
 {id:'06353',version:'0.6.353',build:'fcec65bbe0',tail:'ft().catch(ja)}()})();',name:'As',
  hash:'a8d6877e98abb0276c9a0520c0fdcd29f847709432fad74938eeda8596b06623'},
 {id:'06354',version:'0.6.354',liveRage:true,build:'94ea9c5723',tail:'ht().catch(Ba)}()})();',name:'Rs',
  hash:'a1d85fb417e219a91033558c1585adf8fa86c87c79a43aa329e50549142d033f'},
 {id:'0640',version:'0.6.40',liveRage:true,build:'4e68b45bee',tail:'Dn().catch(ja)}()})();',name:'hs',
  hash:'89f6c77a6ff3642bef1512f3d337ff2ad76332e9aac483d473001febdae752c1'},
 {id:'0640',version:'0.6.40',liveRage:true,build:'4e68b45bee',tail:'Gn().catch(ja)}()})();',name:'hs',
  hash:'279cf4daccc126b521cc522d9eab0b46a28fc6f61db3fe986e8ccc383f02138b'},
 // The fixture id selects the 0.6.40 battle family. Always use the pinned
 // hash, actual version and matching boot for a particular client.
 {id:'0640',version:'0.6.401',liveRage:true,build:'facbf5cb7b',tail:'An().catch(Ka)}()})();',name:'ds',
  hash:'95b6422fe049dd5f13948a18e9efe90ca6c09f76d7edf0008c0235b67ff78336'},
 {id:'0640',version:'0.6.41',rules641:true,liveRage:true,build:'8d943327fc',tail:'_().catch(yt)}()})();',name:'cs',
  hash:'b24eef46296f786b553799317c35bab96ca95d9cb3f69efde312d363ecf2bde9'},
 {id:'0640',version:'0.6.42',rules641:true,transfer:true,liveRage:true,build:'',tail:'Ft().catch(It)}()})();',name:'bs',
  hash:'5af94fde344872f0a30bde49125fdb702b36acd4be675f5190cf3ba27773d36e'},
 {id:'0640',version:'0.6.421',rules641:true,transfer:true,liveRage:true,build:'7f173c6f82',tail:'Tt().catch(Rt)}()})();',name:'Es',
  hash:'f69a4c4cb9f1f9c219c236d05f53e88977d3eb1d6f316399520e4f836f592e47'}
];
const digest=source=>createHash('sha256').update(source).digest('hex');
const byHash=hash=>builds.find(b=>b.hash===hash);
function client(file){
 const found=byHash(digest(fs.readFileSync(file)));
 assert(found,'unrecognized offline client');
 return found;
}
const candidates=builds.filter(b=>b.id===process.env.PCP_CLIENT);
const file=path.join(process.env.PCP_DIST633||'dist','public-'+process.env.PCP_CLIENT+'-app.js');
const selected=candidates.length>1&&fs.existsSync(file)?client(file):candidates[0];
if(selected)assert.equal(selected.id,process.env.PCP_CLIENT,'pinned version mismatch');
if(process.env.PCP_CLIENT&&!selected)throw new Error('unsupported PCP_CLIENT '+process.env.PCP_CLIENT);
function expose(source,prop){
 assert(selected&&digest(source)===selected.hash,'offline client/version mismatch');
 assert(source.trimEnd().endsWith(selected.tail),'unexpected offline client entry point');
 return source.slice(0,source.lastIndexOf(selected.tail))+'window.'+prop+'='+selected.name+'}()})();';
}
// Paired switching depends on this week's enemies. Keep browser scenarios
// reproducible and translate deadlines for workers on the real clock.
function towerClock749(){
 const now=Date.now,delta=Date.parse('2026-12-30T12:00:00Z')-now();
 Date.now=()=>now()+delta;
 const post=Worker.prototype.postMessage;
 Worker.prototype.postMessage=function(m,...args){
   if(m?.deadline)m={...m,deadline:m.deadline-delta};
   return post.call(this,m,...args);
 };
}
module.exports={client,byHash,selected,expose,towerClock749};
