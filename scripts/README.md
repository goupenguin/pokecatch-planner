# 规划器发布（Windows PowerShell、Python 3.9+、Node.js）

在仓库根目录运行。默认存档位置适用于 `work-merge-release/repo`；其他目录请在每条命令后加 `-SavePath '存档绝对路径'`。只读校验指定 SHA256，不复制存档。

1. `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\release.ps1`：只读检查现有发布。核对两套运行文件、JS 语法、版本、更新地址、历史最新条目、包内每个文件和哈希。校验 Nightly 更新条目的 SHA256。
2. 先人工合并并回归功能，确保 `src` 和 `chrome` 运行文件完全相同，Firefox 清单与 `src` 一致。不要预改版本。新增运行文件需检查 `release.py` 白名单。脚本不会用一棵源码树覆盖另一棵。
3. 加 `-Version 0.4.42`（示例，须高于当前版本）仅本地重打 Chrome ZIP、Firefox Nightly XPI，更新三份清单、两份版本文件及更新历史。不会改旧签名包。再执行第 1 步，审查差异、确认安装和推荐结果后自行提交。
4. 只有单独加 `-Push` 才会推送已提交的 `main` 到指定项目的 `origin`，不能与 `-Version` 同用。要求工作区干净、提交中的发布文件与本地一致（文本允许 Git 将 CRLF 规范化为 LF，安装包严格逐字节比对）。请先审查所有待推提交，脚本不暂存、不提交、不强推。
