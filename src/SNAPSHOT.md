# src/ 源码快照说明

快照时间：2026-12-12 11:44:59 北京时间。
来源：Windows 开发机 DESKTOP-U9KM4C4 的 C:\Users\WINDOWS\pokecatch-gemini-handoff\v042\work-042\，逐文件复制，哈希一致。

这是开发中的 0.4.14 源码，尚未发布。快照时已经包含：
- calc.js：地下通道第 1～99 层对手等级缩放修正（lvK）。
- game.js：超级石条件不符的红色警告条加 × 关闭和 8 秒自动消失。
- manifest.json：版本号 0.4.14（火狐 MV2 清单）。

快照时还没有包含：浮窗红黄绿三圆点按钮、巨人洞窟一拖五重写、练级·升阶地下终极阵容重写。这些由其他并行任务在 work-042-carry、work-042-ug-ult 等副本里开发，之后会合并进 work-042 并发布。

已发布版本的源码以仓库 chrome/ 目录为准（快照时是 0.4.13）。0.4.14 发布后，chrome/ 会更新成发布版。

src/tests-and-tools/ 是开发机上的打包、回归和 0.4.14 对比脚本，里面的路径按 Windows 开发目录书写。

这里的 manifest.json 是火狐 MV2 清单；Chrome 包的 MV3 清单由 tests-and-tools/package-042.py 生成。

本目录不含真实存档和游戏源码。
