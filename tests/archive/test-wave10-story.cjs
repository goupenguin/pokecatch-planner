const assert=require('assert'),fs=require('fs'),vm=require('vm');global.self=global;vm.runInThisContext(fs.readFileSync('core.js','utf8'));const d=require('./data/story.json'),live=require('./data/live.json');
const mk=(extra={})=>({story:{unlocked:99,chapter:97,nodeType:'gym',gymLeader:'Narcisse',badges:[],paid:[],...extra}});
let x=PCP.storyState(mk(),d,live);assert(x.restartingLeague);assert(x.atGym);assert.equal(x.activeLeader,'志米');assert.equal(x.leader,'朵拉塞娜');assert(!x.here);
x=PCP.storyState(mk({activity:'tower'}),d,live);assert(!x.restartingLeague);assert.equal(x.node,null);
x=PCP.storyState(mk({chapter:4}),d,live);assert(!x.restartingLeague);
assert.deepStrictEqual(PCP.storyState(mk({unlocked:100,paid:['100:Dianthéa']}),d,live),{cleared:true});
assert.deepStrictEqual(PCP.storyState(mk({unlocked:101}),d,live),{cleared:true});
console.log('主线联盟重打、活动排除及通关边界通过');
