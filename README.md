# Poke'Catch 规划器

**[需求清单与验收进度](REQUIREMENTS.md)** · [1.2.2 省电与团战测试](QA-1.2.2.md) · [1.2.1 补位复测](QA-1.2.1.md) · [1.2.0 测试记录](QA-1.2.0.md) · [Chrome / Edge 安装包](pcplanner-chrome.zip) · [Firefox Android Nightly 未签名安装包](pcplanner-firefox-android-nightly.xpi)

当前版本以 [version.json](version.json) 为准。仓库中的旧签名版与 Nightly 包分开更新。

给 Poke'Catch（https://pokecatch-online.app/）用的浏览器扩展。只读取你自己浏览器里的游戏存档，给出练级、地下探险、首领、超级石、图鉴、树果提醒等规划。

- 规划器读取本机快照，不读取登录信息，不直接写入存档。手动放队和启用的挂机任务会操作游戏界面，由游戏保存结果。培养预算只做试算，交换建议只读。
- 每个人只读自己浏览器里的存档，数据只存在自己的浏览器里。

## 省电挂机

先启动自动重置或轮班，再点悬浮条的「省电值守」。按钮显示「省电挂机」时，当前任务继续运行。空闲时开启会进入只保留锁闪和更新恢复的值守模式。再点一次可退出。请保持游戏前台在线，后台冻结时无法及时操作。

地下页的「比较配队和起点」会在本期已选六人时对比团战机会。用时是假设值，可以切换每场 30、60 或 120 秒。试算不派遣、不用糖。

## 文件
- chrome/：解压好的 Chrome / Edge 扩展文件夹
- pcplanner-chrome.zip：同一份的压缩包
- pcplanner-firefox-android-nightly.xpi 供支持未签名扩展的 Firefox Android Nightly 使用。
- version.json：当前版本号

## Chrome / Edge 安装
1. 下载本仓库（绿色 Code 按钮 → Download ZIP），解压；或 git clone。
2. 打开 chrome://extensions（Edge 是 edge://extensions），右上角打开「开发者模式」。
3. 点「加载已解压的扩展程序」，选本仓库里的 chrome 文件夹。
4. 打开 https://pokecatch-online.app/ ，登录游戏，等存档读进来，点右下角「规划」。

## 更新到最新版
重新下载或 git pull，覆盖 chrome 文件夹里的文件，然后在 chrome://extensions 上点这个扩展卡片的刷新箭头，或点规划器顶上的「更新」按钮。

## 自动更新（可选，Windows）
chrome 文件夹里附带了自动更新脚本，不需要任何账号或密码：
1. 双击 chrome 文件夹里的「安装自动更新.bat」（显示乱码时用同目录的 install-auto-update.bat，两个一样）。
2. 它会登记一个计划任务「PC规划器公开自动更新」，开机登录时和之后每 10 分钟检查本仓库的 version.json，有新版本就下载 pcplanner-chrome.zip 覆盖这个 chrome 文件夹。
3. 文件更新后，扩展会在几分钟内自己重新载入，开着的游戏页不用刷新、浏览器也不用重启。请让 chrome://extensions 右上角的「开发者模式」一直开着：关掉的话，Chrome 会在扩展自己更新后把它停用，要重启浏览器才会回来。规划器每 30 分钟也会检查一次，有新版本会在顶上提示。
