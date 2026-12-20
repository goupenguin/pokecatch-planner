'use strict';
// Unit test for the diagnostic's result classifier. These artificial log
// strings are never used as measurements, or passed into a release run.
const {execFileSync}=require('node:child_process');
const file=require('node:path').resolve(__dirname,'../scripts/bench-work216.py');
execFileSync(process.env.PCP_TEST_PYTHON||(process.platform==='win32'?'python':'python3'),['-E','-c',String.raw`
import json,runpy,sys
module=runpy.run_path(sys.argv[1])
measure=module['measure']
wide='\n'.join(json.dumps(dict(k=k,digest=k,ms=1)) for k in module['expected'])
output=[]
measure.__globals__['emit']=lambda **row: output.append(row)
def parse(tier,n=125,exitcode=0,wall=27000,ref=None):
    phone=('Phone inputs '+'a'*64+' readAt 1\n} %s %s\nPhone batch only, wall ms %s CPU us 1\n%s'%(n,wall,wall,tier))
    it=iter([(0,wide,1),(exitcode,phone,1)])
    measure.__globals__['sample']=lambda *unused: next(it)
    from pathlib import Path
    return measure(Path('.'),'fixture','classifier',ref)
ok='Bloc tiers 16 of 16'
ref,_,valid=parse(ok)
assert valid and parse(ok,ref=ref)[2]
assert not parse('Bloc tiers 0 of 16')[2]
assert output[-1]['bloc_receipts']==16 and output[-1]['bloc_scored']==0
for result in ['',ok+'\n'+ok,'Bloc tiers 15 of 16','Bloc tiers 16 of 17']:
    assert not parse(result)[2]
assert not parse(ok,n=124)[2]
assert not parse(ok,exitcode=1)[2]
assert not parse(ok,wall=30000)[2]
assert not parse(ok,ref=(ref[0],'b'*64))[2]
`,file],{stdio:'inherit'});
console.log('PASS diagnostic classifier only, rejects missing/duplicate tiers, failures, limits and input drift');
