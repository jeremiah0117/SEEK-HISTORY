# V0.5 实测记录

2026-12-10，Windows，Node 22.16.0，Playwright 1.58.2 / Chromium 145。

- V0.4 10 项规则测试、V0.5 10 项、5 项边界测试通过。
- 两版本 player/review 构建通过；V0.5 安全版 0 图，内部版 8 张 WebP；没有主持包、未发放正文或私人角色卡。
- 22 份原件、50 文件快照、2 段开场、13 事件条、6 段线索逐字校验通过。
- V0.5 在 1440×1000、1280×720、768×1024、390×844、320×740 走完离线流程，含伪造阶段拒绝、主持发放、三线索、幂等、假设、笔记、恢复与完成。40 张 after 截图及 2 张 before 截图真实生成。详见 browser-results.json。
- 原阅读器静态及 Chromium 桌面/移动/打印媒体回归通过。
- 首轮截图发现淡入尚未结束，改为禁用截图期间动画并重拍；Windows Python 默认 GBK 导致读文件失败，设置 PYTHONUTF8=1 后原文检查通过。
- 旧版全流程脚本在 ZIP 工作区完成交互后，写报告时因缺少 .git 失败；需在实际 Git 副本复跑并记录。

未执行：物理手机、Safari/Firefox、读屏器语音、纸张打印、声音听感、正式历史/神学/版权/美术审批。

补验：实际 Git checkout 内旧版浏览器 7 场景通过，记录 v04-regression-results.json。Git 默认 CRLF 转换导致逐字节校验失败；本副本设置 core.autocrlf=false 并从 HEAD 恢复原始 blob 后复验，不修改母本。

CI 首轮 ubuntu-latest 已变为 Ubuntu 26.04，固定 Playwright 1.58.2 无法安装该系统依赖；已将 runner 固定为 ubuntu-24.04，并确保发行包先构建再进行源码/白名单检查。
