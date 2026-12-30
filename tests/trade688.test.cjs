'use strict';
const assert=require('node:assert/strict');
global.self=global;
require('../chrome/core.js');
require('../chrome/trade428.js');
const species=require('../chrome/data/species.json'),wild=require('../chrome/data/wild.json'),evo=require('../chrome/data/evo.json');
const D={species,wild,evo};
function snapshot(mons,extra={}){
  return {seed:{since:1,id:7},mons:mons.map((i,k)=>({i:Math.abs(i),s:+(i<0),u:k+1})),
    dexCaught:[20,25,26,132],dexNormal:[20,25,26,132],dexShiny:[25],dexLost:[52],
    capture505:{open:['kanto'],trades:[],keep:[],...extra}};
}
const room=(s,bright=false,give=0)=>PCP.tradeRoom688(s,D,bright,give);
const full=snapshot([19,20,25,26,132,-19,-20,-25,-26]);
assert.equal(room(full)(19),false,'normal family full');
assert.equal(room(full,true)(19),true,'extra shiny root copy');
assert.equal(room(full,true)(20),false,'no extra evolved slot');
assert.equal(room(full)(132),true,'Ditto can keep another');
assert.equal(room(full)(52),true,'lost, can keep again');
assert.equal(room(full,false,20)(19),true,'offering the evolution makes room');
assert.equal(room(full,false,20)(20),true,'trade preview excludes the outgoing copy');
assert.equal(room(snapshot([19,20],{keep:[19]}))(19),true,'normal keep setting');
assert.equal(room(snapshot([19],{trades:[[20,false,'kanto']]}))(19),false,'pending trade counted');
assert.equal(room(snapshot([19],{trades:[[20,true,'kanto']]}))(19),true,'other color ignored');
assert.equal(room(snapshot([-19,-19,-20]),true)(19),false,'extra shiny root filled');
assert.equal(room(snapshot([19,20,-19,-20]),true)(19),true,'shiny independent');
assert.equal(room(snapshot([64,65]))(64),false,'blocked cable evolution and no spare');
assert.equal(room(snapshot([64,64]))(64),true,'cable evolution can add missing final form');
assert.equal(room(snapshot([71001,71001,711]))(71001),true,'cable evolution uses the matching size');
assert.equal(room(snapshot([19,20],{open:['kanto','kalos']}))(19),false);
const borrowed=snapshot([19,20]);borrowed.mons[1].borrowed=true;
assert.equal(room(borrowed)(19),true);
assert.equal(room(snapshot([19,20],{to:'johto'})),null,'no guessing across linked sides');
assert.equal(room({...full,mons:null}),null);
assert.equal(room(full,true)(17201),true);
assert.equal(room(snapshot([-17201]),true)(17201),false);
const original=JSON.stringify(full);
for(const live of [true,false]){const check=room(full,live);for(const i of [19,20,25,26,132])check(i)}
assert.equal(JSON.stringify(full),original,'immutable snapshot');
console.log('PASS TRADE688 normal/shiny, keep, evolution, outgoing/in-flight, safety');
