'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {inspect}=require('../scripts/audit-host216.cjs');
const panel='<div class="pen-panel"><div class="pen-top"></div><div id="pen-eggs"><button class="pen-egg"></button></div></div>';
const page='<div id="screen-pension" class="active">'+panel+'</div>';
const fake=fs.readFileSync(__dirname+'/planner.html','utf8').replace('加载中…',page);
assert.deepEqual(inspect(fake),[]);
assert.deepEqual(inspect(page),['pension']);
assert.deepEqual(inspect(page+page),[]);
assert.deepEqual(inspect('<body hidden>'+page+'</body>'),[]);
assert.deepEqual(inspect(page+'<div id="screen-team" class="active"></div>'),[]);
assert.deepEqual(inspect(page.replace('class="active"','')),[]);
for(const attr of ['hidden','aria-hidden="true"','inert','style="display:none"','data-pcp="eggs171"','id="pcp-night216"']){
 assert.deepEqual(inspect('<main '+attr+'>'+page+'</main>'),[]);
}
assert.deepEqual(inspect(page.replace('class="pen-top"','class="pen-top" data-pcp="fake"')),[]);
assert.deepEqual(inspect('<template>'+page+'</template><script>throw new Error("untrusted")</script>'),[]);
const slots='<span class="slot"></span>';
const team=n=>'<div id="screen-team" class="active"><div id="team-slots">'+slots.repeat(n)+'</div><div id="pc-grid"></div><input id="pc-search"></div>';
assert.deepEqual(inspect(team(5)),[]);
assert.deepEqual(inspect(team(6)),['team']);
assert.deepEqual(inspect(team(7)),[]);
assert.deepEqual(inspect(team(5).replace('</div>','<div data-pcp="fake">'+slots+'</div></div>')),[]);
console.log('PASS structural classifier only, rejects planner, injected, detached, hidden, duplicate and partial hosts');
const wrap=(screen,html)=>'<div class="active" id="screen-'+screen+'">'+html+'</div>';
const raid=html=>wrap('raid','<div id="raid-root">'+html+'</div>');
const hosts={
 map:wrap('map','<div class="mp-act"><button data-go></button></div>'),
 dex:'<div id="modal-root" class="open"><article class="dexcard"><div class="dc-top"><div class="dc-hero"><img></div></div><button class="evo cur" data-evo></button></article></div>',
 underground:wrap('underground','<div id="ug-root"><div class="ug-bay" data-bay><button data-ug-slot></button><select data-ug-from></select><button data-ug-go></button></div></div>'),
 world:'<div id="evt-pick" class="open"><div id="evt-pick-head"><span class="wb-leg"></span></div><div id="evt-team">'+slots.repeat(6)+'</div><div id="evt-pc"></div></div>',
 raid:raid('<button data-raid-draw></button>'),
 tower:raid('<div id="tower-root"><div class="tw-body"><div class="tw-card"></div></div></div>'),
 bloc:raid('<div id="bloc-root"><div class="bb-body"><div class="bb-boss"></div><button data-bb-team></button></div></div>'),
 candy:raid('<section class="cr"><div class="cr-hero"></div><button data-cr-team></button></section>'),
 casino:wrap('casino','<div id="cs-root"><div class="cs-tabs"></div><div class="cs-slots"><button class="cs-mult"></button><button class="cs-start"></button></div></div>'),
 trade:wrap('trade','<div id="trade-root"><button data-ot-tab></button></div>')
};
for(const [name,html] of Object.entries(hosts)){
 assert.deepEqual(inspect(html),[name]);
 assert.deepEqual(inspect('<aside data-pcp="copy">'+html+'</aside>'),[]);
}
assert.deepEqual(inspect(hosts.world.replace('wb-leg','evt-leg')),[]);
assert.deepEqual(inspect(hosts.world.replace('wb-leg"></span>','evt-leg"><img data-id="493"></span>')),['world']);
console.log('PASS synthetic matches for all 12 page patterns, generic event picker excluded');
