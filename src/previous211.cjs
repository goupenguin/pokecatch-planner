// Use the exact signed-off predecessor, independent of the branch being tested.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pc-baseline-'));
process.on('exit',()=>fs.rmSync(tmp,{force:true,recursive:true}));
const binary=execFileSync('git',['show','01f9efb72c280d8978078b7f95f56bc56c38a5f7:pcplanner-chrome.zip'],{cwd:__dirname,maxBuffer:32<<20});
execFileSync('python',['-c','import sys,io,zipfile;zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())).extractall(sys.argv[1])',tmp],{input:binary});
require('node:assert/strict').equal(require(path.join(tmp,'manifest.json')).version,'2.1.1');
module.exports=tmp;
