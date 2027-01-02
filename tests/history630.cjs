'use strict';
// Offline only. A rewritten branch may have the same version but different
// bytes. Use a separately retained original when the old git object is gone.
const {execFileSync,spawnSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const cwd=path.resolve(__dirname,'..');
const files={
  '4a646f9:chrome/game.js':'b43ad89863664ce532b9a57d2c963368bf3dd0774ad1c72b3573d4baa34224e5',
  '4a646f9:chrome/boss-calc584.js':'ba3ec3d709255ae944d2731acfcdeb79c1771899c1c6fc2ca08bcf4de81a782c',
  '8789339:chrome/game.js':'34722921b4f1dd91c719e792a9610d877273f7ab49fc716899d35b3bbb9fd7d1'
};
module.exports=function source(key){
  if(!Object.hasOwn(files,key))throw Error('Unknown benchmark input');
  const inGit=spawnSync('git',['cat-file','-e',key],{cwd}).status===0;
  if(!inGit&&!process.env.PCP_HISTORY630)throw Error('Missing original '+key+' in Git and PCP_HISTORY630');
  const bytes=inGit?execFileSync('git',['show',key],{cwd,maxBuffer:32*1024*1024}):
    readFileSync(path.join(process.env.PCP_HISTORY630,...key.split(':')));
  if(createHash('sha256').update(bytes).digest('hex')!==files[key])throw Error('Changed benchmark input '+key);
  return bytes.toString('utf8');
};
