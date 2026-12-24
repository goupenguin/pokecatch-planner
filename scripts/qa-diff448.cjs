'use strict';
// Split expensive replays first. Run each ordered lineup once on each engine.
const {spawnSync}=require('node:child_process');
const tasks=[...[-1,0,1,2,3,4,5].map(i=>'tests/candy448.test.cjs '+i),
  ...['settle448','index448','rotom448','grad440','receipt447','idle416','material448','roster448','daily405'].map(x=>'tests/'+x+'.test.cjs')];
const p=spawnSync(process.execPath,['scripts/qa-parallel.cjs','--jobs',process.argv[2]||'6','--timeout-ms','240000',...tasks],
  {cwd:require('node:path').resolve(__dirname,'..'),stdio:'inherit'});
if(p.error)throw p.error;
process.exitCode=p.status??1;
