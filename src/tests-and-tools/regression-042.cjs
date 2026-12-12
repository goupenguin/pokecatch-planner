// 离线发布门禁；未实现或尚未充分验证的需求明确记为失败。
const {spawnSync}=require('child_process');
const path=require('path');
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const root=__dirname;
const checks=[
  ['练级与交换布局标记','stage1-regression.cjs',root],
  ['真实存档野生预览','stage2-regression.cjs',root],
  ['野生小地图切入区间','test-stage2b.cjs',path.join(root,'work-042')],
  ['团体战预测与部分互斥','test-stage3.cjs',path.join(root,'work-042')],
  ['地下模拟与倒计时接入','test-stage4.cjs',path.join(root,'work-042')],
  ['地下联合配队','test-stage4-joint.cjs',path.join(root,'work-042')],
  ['传说捕获次数','test-stage5.cjs',path.join(root,'work-042')],
  ['传说捕获概率与真实存档','test-round2-capture.cjs',path.join(root,'work-042')],
  ['主力外出实时替补','test-stage7.cjs',path.join(root,'work-042')],
  ['10 场超级团体战配队','test-wave2-raid.cjs',path.join(root,'work-042')],
  ['地下多通道真实存档','test-wave2-underground.cjs',path.join(root,'work-042')],
  ['糖果工厂 18 属性真实存档','test-wave2-candy.cjs',path.join(root,'work-042')],
];
let failures=0;
try {
  const app=fs.readFileSync(path.join(root,'work-042/app.js'),'utf8');
  const game=fs.readFileSync(path.join(root,'work-042/game.js'),'utf8');
  assert(!app.includes('????') && !game.includes('????'));
  assert(app.includes("isBloc?b.cat==='宝可方块首领'"));
  const code=app.match(/function updateUgCountdown\(\)\{[^\n]+/)[0];
  const el={dataset:{ugEnd:'130000'},textContent:''};
  vm.runInNewContext(code+';updateUgCountdown()', {document:{querySelectorAll:()=>[el]},Date:{now:()=>100000},Math,Number});
  assert.equal(el.textContent,'剩余 0分30秒');
  console.log('通过：中文标签、分类及地下倒计时显示');
} catch(e) { failures++; console.error('失败：界面文字与倒计时',e.message); }
console.log('\n可离线验证的功能逻辑门禁：');
for(const [name,file,cwd] of checks){
  // 阶段 2B 的既有脚本按根目录读取存档，入口在 work-042。
  const actualCwd=file==='test-stage2b.cjs'?root:cwd;
  const actualFile=file==='test-stage2b.cjs'?path.join(root,'work-042',file):path.join(cwd,file);
  const r=spawnSync(process.execPath,[actualFile],{cwd:actualCwd,encoding:'utf8'});
  console.log(`${r.status===0?'通过':'失败'}：${name}`);
  if(r.stdout)process.stdout.write(r.stdout);
  if(r.status!==0){failures++;process.stderr.write(r.stderr||'子进程异常退出\n');}
}
for(const name of [
  '自动锁定接闪的切章、重打、取消及步数端到端验证',
  '团体战样本不足时完整循环耗时及全部配队与互斥验证',
  '地下未出发整趟耗时及糖果工厂倒计时',
  '对战塔计算与主线识别',
  '传说捕获逐次事件与云端上传验证',
  '培育屋满级倒计时',
]){console.error('未通过：'+name+'（尚未实现或尚无充分回归）');failures++;}
console.log('\n需真机浏览器视觉检查（不计入离线门禁）：安卓 Firefox Nightly 窄屏布局、交换页布局、悬浮框及倒计时；电脑 Chrome 布局与交互。');
console.log(`离线功能逻辑发布门禁：${failures} 项未通过`);
if(failures)process.exitCode=1;
