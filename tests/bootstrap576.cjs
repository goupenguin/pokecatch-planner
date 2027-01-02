'use strict';
// Local native UI fixtures only. Never fall through to the network bootstrap.
module.exports=file=>{
  const source=require('node:fs').readFileSync(file,'utf8');
  const hash=require('node:crypto').createHash('sha256').update(source).digest('hex');
  const version={
    '6dc1e3bcd9477f01dd188061a403e3ed79e237fbc571fe642c99ec2cfa0d425e':['At().catch(Ct)','vs'],
    'b24eef46296f786b553799317c35bab96ca95d9cb3f69efde312d363ecf2bde9':['_().catch(yt)','cs'],
    'a1d85fb417e219a91033558c1585adf8fa86c87c79a43aa329e50549142d033f':['ht().catch(Ba)','Rs'],
    'a01ad7ce1a7f443b350689f72798802ebdee72b76c618d8e12c45731b1923ee4':['ft().catch(Ga)','Os'],
    'cd5ebdd3b78b6384e06f3e8f38a896509d54ea5cdfa9539d42524a17f7c6ebba':['Ua().catch(Aa)','Rs'],
    '84d26a2ecc717f1928f64b7470f8b66652a7e8346cae6fb7f8c07fb768cbfe40':['qt()','a'],
    'c66a5bfb2905558a9461b7262ca97c0689b6693031aa5c8d346c11de140b5734':['Ea().catch(Lt)','t']
  }[hash];
  if(!version)throw Error('Unrecognised public app fixture');
  const end=','+version[0]+'}()})();';
  if(!source.trimEnd().endsWith(end))throw Error('Unknown offline bootstrap');
  // Native callbacks can run before the next Playwright RPC. Load the
  // synthetic snapshot in the same turn, before the first inventory lookup.
  return source.replace(end,',window.real440='+version[1]+',window.real440.Game.load()}()})();');
};
