'use strict';
// Benchmarks of older parsers must receive the exact tables they used.
// The rolling forecast has no generated dates in its production assets.
const {execFileSync}=require('node:child_process');
module.exports=name=>{
  if(!['mega','wx'].includes(name))throw new TypeError('unknown weather fixture');
  const ref='20fce28f:chrome/data/'+name+'.json';
  return JSON.parse(execFileSync('git',['show',ref],{cwd:__dirname,encoding:'utf8',windowsHide:true}));
};
