# 当前研发状态 · 2026-12-08

权威仓库：jeremiah0117/SEEK-HISTORY。当前研发分支：`shittim-interactive-prototype`，继承 `shittim-v8-visual-pilot` 的 `d832bb456b97bf8f54f3055da36cb6d0a51d161d`。main 未合并、未生产发布。

| 阶段 | 实际状态 |
|---|---|
| P0 接管与协议 | 已读既有规范/历史/回执；复用任务队列和资产台账，补齐 docs/agent 接管文档 |
| P1 图片恢复 | 16 个真实图像文件已恢复、解码和 SHA 核验；标准 Pilot 审核未完成 |
| P2–P3 互动原型 | 已实现：双公开视角、入口、序章、3 个调查点、13 事件任务、3 线索、推理、记录、存档导入导出、可选风声和阅读设置 |
| P4 Preview | Vercel 项目已创建；Git 已连接；构建 npm run build、输出 dist、仅构建 pre-production、Standard Protection 已核实；Preview Ready，线上完整通关和刷新恢复通过 |
| P5–P7 | 完整叙事、正式角色权限、地图、多人服务、通用作品兼容仍待研发 |

唯一任务源：[作品 task-queue.json](../../projects/script-mystery/works/shittim/design/collaboration/task-queue.json)。唯一资产审核源：[shared-assets/asset-catalog.json](../../shared-assets/asset-catalog.json)。协作 HTML 是快照，可运行 `python scripts/sync-collaboration.py` 更新。

原 V8、V5、V9 均保留。22 个原始文件与 10 人物全文一致性通过；试玩 13 事件条与 6 个线索段落逐字对上 V5。浏览器和截图见 docs/qa。

用户待审：整体交互与视觉方向、两位人物候选的辨识度、标准营地图的下一轮制作。主海报仅已有美术方向选择，历史/权利专项仍需复核；GATE-PILOT 不自动通过。营地图当前为 960×540 氛围裁切，非 1600×900 独立场景。

当前限制：本地存档不跨设备；两角色共用调查线；场景共享一幅氛围图；没有多人服务器、私密角色发放或主持控制台。现有公开仓库含原剧本，预览保护仅覆盖 Vercel 发行包。

交付应用提交：`9d67501bbdaecfa3f757bed608ffec07b60a7cf6`。草稿 PR：https://github.com/jeremiah0117/SEEK-HISTORY/pull/2。受保护试玩：https://seek-history-86crxztmj-artworldgift.vercel.app。部署回执：`projects/script-mystery/works/shittim/design/collaboration/receipts/deployment.json`。本记录更新后如自动产生更新预览，应用源码仍以该交付提交为验收基线。
