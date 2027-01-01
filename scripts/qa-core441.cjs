'use strict';
// Shared, independent offline tests. Long tasks go first to shorten the tail.
// Do not mix real accounts, single-port fixtures or performance timings into this set.
const {spawnSync}=require('node:child_process'),path=require('node:path'),os=require('node:os');
const suite=[
 'away441','raidboss440','raid-clock416','backup441','accuracy441','backup421','bossdata441',
 'feed413','road441','grad440','moves440','rewards441','candy429','idle418','idle416','idle441',
 'lines441','time435','roster441','reuse441','owner441','backup441-manual','hunt441','hunt441-return',
 'close441','forecast441','crew440','fold441','lend440','npc440','taste440','update431','manual421',
 'nursery422','slot423','aim427'
];
if(new Set(suite).size!==36||suite.length!==36)throw Error('Core test list changed');
const scope=require('./qa-scope848.cjs');
const affected=scope.select(scope.changes());
for(const name of affected.units)if(!suite.includes(name))suite.push(name);
console.log('Core 36 +',suite.length-36,'regressions for',affected.groups.join(',')||'test selection');
const limit=Math.max(1,Math.min(6,Math.floor((os.availableParallelism?.()||os.cpus().length)/2)));
const args=process.argv.slice(2);
if(args.length>1||args.length===1&&!/^(?:[1-9]|[12]\d|3[0-2])$/.test(args[0])){
 console.error('Usage: node scripts/qa-core441.cjs [1..32]');process.exit(2);
}
const result=spawnSync(process.execPath,[path.join(__dirname,'qa-parallel.cjs'),'--jobs',args[0]||String(limit),...suite.map(name=>'tests/'+name+'.test.cjs')],{
 cwd:path.resolve(__dirname,'..'),stdio:'inherit',windowsHide:true,shell:false
});
if(result.error)throw result.error;
process.exitCode=result.status??1;
