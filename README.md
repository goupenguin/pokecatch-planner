# Poke'Catch 规划器（只读）

给 Poke'Catch（https://pokecatch-online.app/）用的浏览器扩展。只读取你自己浏览器里的游戏存档，给出练级、地下探险、首领、超级石、图鉴、树果提醒等规划。

- 只读：不点游戏里的任何按钮，不写、不覆盖存档，不读登录信息，不往外发数据。
- 每个人只读自己浏览器里的存档，数据只存在自己的浏览器里。

## 文件
- chrome/：解压好的 Chrome / Edge 扩展文件夹
- pcplanner-chrome.zip：同一份的压缩包
- pcplanner-firefox.xpi：火狐版（需要 Firefox Nightly）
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
3. 文件更新后，在 chrome://extensions 点一下扩展的刷新箭头，或点规划器顶上的「更新」按钮。规划器每 30 分钟也会检查一次，有新版本会在顶上提示。
