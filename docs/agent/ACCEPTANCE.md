# 批次验收

| 范围 | 执行方式 | 完成标准 |
|---|---|---|
| 构建 | `npm run build` | dist 可重复生成，仅白名单文件 |
| 状态规则与存档 | `npm test` | 顺序门槛、场景限制、双角色通关、非法存档、白名单测试通过 |
| 原文继承 | `python tests/verify-preview-source.py` | 13 张事件条、6 个线索段落逐字匹配 V5 |
| 冻结原件 | `npm run check:readers` | 22 个原始 blob、10 人物全文及现有阅读器静态检查通过 |
| 互动浏览器 | `python tests/browser-preview.py` | 1440×1000、768×1024、390×844 三种布局完整通关；图片解码、错误反馈、重载恢复、存档导出、字号及减弱动画实测 |
| 旧阅读器浏览器 | `python projects/script-mystery/works/shittim/visual-v1/verify_reader.py --browser` | 桌面/移动/断网/打印与现有交互通过 |
| 预览 | 按 DEPLOYMENT.md 实测 | Preview 构建成功，Vercel 登录保护，真实 URL 可进入，不是 Production |
| 历史与美术 | Pilot 独立审查 | 未通过保持 review/planned，不伪造批准 |

浏览器测试需 Python Playwright 与 Chromium；默认使用 Playwright 浏览器。环境自带的兼容 Chromium 可用 `CHROMIUM_PATH=/absolute/path` 指定。不能运行时记录实际阻碍，不能以状态单测代替真实浏览器。

截图存入 docs/qa/screenshots，结构结果存 docs/qa/browser-results.json。线上和本地测试范围分开记录。当前单人试玩没有网络玩家权限服务；验收只能证明发行包未包含完整秘密，不能证明多人权限已实现。
