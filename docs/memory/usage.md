# 本地检索

Python 3.10+，SQLite 需支持 FTS5。首次运行会建库。每次查询按 Git 跟踪清单、文件时间及大小更新，删除同步生效。切换分支后再查即可。时间大小均未变的特殊覆盖请用 --rebuild。数据库和演示页位于当前工作树的 Git 私有目录，不随安装包或仓库上传。

    python scripts/knowledge.py TEAM313
    python scripts/knowledge.py 地下 --kind 测试
    python scripts/knowledge.py 存档 --kind 故障 --limit 3
    python scripts/knowledge.py --check --show

只索引根目录需求、交接、指南与 QA，docs 顶层说明，src 顶层 JS 及 src/scripts 顶层 test、bench 脚本。未跟踪文件、存档、构建目录和外部聊天不参与。模块名查询附带别名及指定入口，多词用于进一步缩小范围。结果片段可能截断，改代码前按行核对，跨模块保护和发布检查仍须执行。统计只累计返回正文 UTF-8 字节及次数，不记录查询词或用户信息，无法计量模型实际 Token、计费或跨窗口强制执行。

添加模块时在入口表中补一行，列内空格分隔。演示页是静态快照，刷新数据需重新执行 --show。直播只采集演示页内容区域，按 F11 隐藏地址栏，避免分享整个桌面。页面仅显示预设模块、入口文件名与汇总，不提供正文、自由输入或外链。
