// Use the exact signed-off predecessor, independent of the branch being tested.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pc-baseline-'));
process.on('exit',()=>fs.rmSync(tmp,{force:true,recursive:true}));
const binary=execFileSync('git',['show','7a7d48223f8560ea9da02d20f730592a2087a6c3:pcplanner-chrome.zip'],{cwd:__dirname,maxBuffer:32<<20});
execFileSync('python',['-c','import sys,io,zipfile;zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())).extractall(sys.argv[1])',tmp],{input:binary});
require('node:assert/strict').equal(require(path.join(tmp,'manifest.json')).version,'2.1.13');
module.exports=tmp;
