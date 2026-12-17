# 2.0.6 · MEGA252 / MHUD01

见 [专项记录](QA-MEGA252.md)。双安装包、同步源码、版本及哈希按本版核对。

Chrome SHA-256：`cdd1016abd3a86e7dd5146085c2054923e6acc5efd8a329ffcc8e4ab16cc56b2`

Firefox Nightly 未签名 XPI SHA-256：`fec13573c7de2e8c4ab79d2bb16f4486c630a15f9d182a64049e74521e29fce6`

`verify-release.py` 通过版本、双包各 70 文件、校验和、同步源码、语法、挂机指南和反馈记录。正式 `--tests --baseline` 已执行，远端 side 检查通过；在启动 Firefox 时因本环境缺少浏览器可执行文件中断，不能宣称全部历史回归或浏览器安装通过。此前专项模拟与同输入局部负载对照见专项记录。按既有核心回归通过可先发布的授权处理，安卓真机待复查。
