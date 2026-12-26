'use strict';
// Local native UI fixtures only. Never fall through to the network bootstrap.
module.exports=file=>{
  const source=require('node:fs').readFileSync(file,'utf8');
  const hash=require('node:crypto').createHash('sha256').update(source).digest('hex');
  const version={
    '84d26a2ecc717f1928f64b7470f8b66652a7e8346cae6fb7f8c07fb768cbfe40':['qt()','a'],
    'c66a5bfb2905558a9461b7262ca97c0689b6693031aa5c8d346c11de140b5734':['Ea().catch(Lt)','t']
  }[hash];
  if(!version)throw Error('Unrecognised public app fixture');
  const end=','+version[0]+'}()})();';
  if(!source.trimEnd().endsWith(end))throw Error('Unknown offline bootstrap');
  return source.replace(end,',window.real440='+version[1]+'}()})();');
};
