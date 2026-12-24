# VX446 · 18、87 · 干净目录恢复

按 [换机说明](docs/RESTART.md) 和 [并行流程](docs/memory/parallel.md) 在同一台 Windows 电脑新目录复验。Git 2.56.0、Node 24.22.1、Python 3.12.10、Playwright 1.66.1。仅用仓库文件、合成数据和独立浏览器目录。未复制账号、真实存档、浏览器登录态、旧索引或本机私有样本。

## 复验步骤

1. 从已核实的发布提交执行 `git archive --format=tar --output=repo.tar <提交>`，解到空目录。归档没有 Git 索引，直接运行检索会失败或误读外层仓库。在空目录独立初始化 Git 并执行 `git -c core.autocrlf=false add -f -- .`，比对 `git write-tree` 与原提交的树。本次用外置空裸库和 GIT_DIR、GIT_WORK_TREE 隔离索引，无需在源仓库登记工作树。正常克隆已有索引，跳过这一步。
2. 运行 `python scripts/knowledge.py --check`，再用 `python scripts/knowledge.py 18 换机 --limit 2` 和 `python scripts/knowledge.py 87 换机 --limit 2` 查原件。单搜 87 可能混入等级数字。
3. 执行 `node scripts/verify-release.cjs --require-pin`。空库无历史，另在原库将三份归档包的 `git hash-object` 与 version.json 固定提交对应路径的 Git 对象逐一比对。运行换机说明的 graduate403、replay404、daily405 三项。
4. 在归档旁安装 playwright@1.66.1，设置独立 PLAYWRIGHT_BROWSERS_PATH，运行 `npx playwright install chromium --only-shell`，将 ENGINE407 设为 chromium，PCP_PLAYWRIGHT 指向该依赖。运行两次 `node scripts/qa-core441.cjs 4`。首次沿用中断安装的浏览器目录，缺 winldd-1007，31/36。改用新目录完成 Firefox、ffmpeg 和 Winldd 安装后再验。

## 4.0.44

20a2792，树 b682107，固定包 3e82638。冷建 57 模块、934 文件，热查 0 更新。两个编号分别命中 QA-UX440-status.md 第 47、171 行。三端包及固定对象一致，换机三项通过。

补齐依赖后，隔离 Firefox 1589 启动仍超时，5 项浏览器用例均达到 120 秒超时上限。独立空浏览器启动也未在 5 秒内完成，原因未定。改用 Chromium Headless Shell 1260 后，原 36 项四路测试两轮均 36/36，分别 14.818、18.012 秒，归档受控文件无差异。不同浏览器结果不能互相代替。该时间用于复验记录，未测提速或整机能耗。

核查时远端 main a052dd5 只增补 news-zh.json，仍为 4.0.44。18、87 补足本机新目录演练证据，未验另一台电脑、每批历史回退、安卓、正式签名或任何真实账号迁移。实际接手仍按最新 main 与交接核对。
