'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const game=fs.readFileSync('chrome/game.js','utf8'),core=fs.readFileSync('chrome/core.js','utf8');
function section(a,b,src=game){
  const start=src.indexOf(a),end=src.indexOf(b,start+1);
  assert(start>=0&&end>start,a);
  return src.slice(start,end);
}
const api=[
  section('let stopped588=false;', 'function offGlobal588('),
  section('const control20=(()=>{', 'let idleQueue416='),
  section('function owner179(','function eligible179('),
  section('function syncedEventSlots560(','function ugLendOffers440(',core),
  section('function friendTab472(','function clearPickerFilters560('),
  section('const busyCell620=', 'function friendCard472('),
  section('function friendSlots472(','function cloudFriendTier555('),
  section('function slotUid620(','let fullSaveRaw566='),
  section('async function setTeamDrag(','async function runSetTeam('),
  section('async function doSetEventTeam(','async function doSetTeam(')
].join('\n');

module.exports={game,api};
