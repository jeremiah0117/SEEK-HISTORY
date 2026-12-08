# 下一位 Agent 接管

先读 PROJECT-STATE.md 和作品协作队列/回执，执行 `git status`、检查远端分支与开放 PR，继承本分支，不覆盖未提交工作。当前交付提交与部署信息以 `receipts/development.json` 后续记录及 Git 历史为准。

已经完成的不可重复工作：R03 选定主海报及候选文件恢复、16 图真实元数据、原文检查、交互试玩、离线浏览器验证、Vercel 预览项目与 Git 连接。无需再找图或建立另一份任务库。

下一步依序：

1. 读取实际部署回执，若尚无成功 Preview，检查 GitHub 提交状态与 Vercel Preview 构建，保持登录保护和仅 pre-production；不 Promote。
2. 用户体验审核后修正交互；正式 Pilot 历史/权利/美术审查仍需独立记录。肖像 V02 保留候选，营地裁切不冒充正式宽景。
3. 使用原文定位扩展下一章及角色专属任务，先补来源与规则，再写界面。新增剧情边界变化必须审核。
4. 只有确定多人房间和主持流程后才评估后端；不能把整份秘密 JSON 发送给前端再用按钮隐藏。

构建 `npm run build`；状态 `npm test`；源文 `python tests/verify-preview-source.py`；原阅读器 `npm run check:readers`；完整浏览器 `python tests/browser-preview.py`。Chrome 可用 CHROMIUM_PATH 指定；图与代码没有运行时网络依赖。

`scripts/prepare-assets.py` 只重放 R03 恢复元数据；正常迭代无需重复运行。`archive-r03` 是历史证据，不是第二台账。更新实际回执后运行 `python scripts/sync-collaboration.py` 同步离线协作页面。

任务状态与美术审核是不同维度。candidate-delivered/implemented/verified 不表示 approved。未完成的资源、收费服务、授权或生产发布明确阻塞，继续其他独立工作。

本批最终应用已交付：`9d67501bbdaecfa3f757bed608ffec07b60a7cf6`，PR #2（draft，未合并）。线上完整通关已验证：https://seek-history-86crxztmj-artworldgift.vercel.app。接管先查看 deployment.json；正常情况下下一步是用户体验/美术审核，不重复部署或重新生成已有素材。
