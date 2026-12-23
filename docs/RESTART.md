# 换电脑后继续维护

先拉取 goupenguin/pokecatch-planner 的 main。当前正式版以 version.json 和最新 release 提交为准。要续做未发布的工作，另查远端 side/ 分支的 [draft] 和 [ready]。不要把本机旧版或草稿覆盖到主线。

1. 从 AGENTS.md、HANDOVER.md 顶部、REQUESTS.md 和 docs/memory/index.md 看当前交接，再看相应版本的 QA。用 python scripts/knowledge.py 关键字 查直接依赖。
2. 运行文件在 chrome/。两个清单分别在 chrome/manifest.json、manifests/firefox-classic.json。scripts/classic-user.template.js 生成用户脚本外壳。src/ 的历史重写版不是当前安装包。
3. 需要 Git、Node.js 22 或更高版本和 Python 3.11 或更高版本。用 node scripts/verify-release.cjs 对照下载包及哈希，用 node scripts/build.cjs 重新打包。跨系统压缩工具差异先核对包内文件。
4. 核心用例可直接从干净检出运行。逐个执行 node tests/graduate403.test.cjs、node tests/replay404.test.cjs、node tests/daily405.test.cjs、python scripts/knowledge.py --check。浏览器演练另需 Playwright、测试浏览器和隔离配置。不能向玩家真号发起消耗操作来代替测试。
5. GitHub 主线照常更新，不上商店。仓库保存需求、实现、回归用例、安装包和已验证结果。个人对话仍用自己的 Obsidian 原件，私人存档用本人授权的备份。安装或更换浏览器后分别核实配对、授权、备份时间和目标账号。不要随安装包迁移浏览器登录凭据。
6. 新环境先跑不依赖私人数据的用例。使用本人最新存档前核对档内时间、游戏日、已用次数和账号。阅读旧结果时注意版本和样本量。不同浏览器的模拟可能小幅波动。
