# V8 阅读器扩展 · 阶段核验记录

基础提交：6e1836a0958197f228e07012c7f6dfbe499c417e。本轮仅改视觉副本和导航，V8/V5 母本冻结，V9 未执行。

## 已验证

- 10 个角色原始 HTML 的 Git blob SHA 与 catalog.json 一致。
- 每份增强 HTML 的 ORIGINAL_BODY_START/END 之间与原始 HTML body 字符串逐字符相同（含换行、标签、经文、章节及规则）。
- 角色入口只展示编号和姓名，未把秘密身份放到首页。
- 正式台账 17 项，approved/integrated 且有 file_path 的数量 0；本轮不引用计划路径、不将用户对草图的认可冒充历史/授权审核。
- 采用本地 CSS/JS，无 fetch/CDN；新增 UI 与原文分离。放大组件在存在合规图片时启用。

- 巴兰：26f11db2e4d1d42bda9793935fde497e8d5cfcb6，正文 3811 个 UTF-16 code units，完全相同。
- 巴勒：6d232dab5e14afdd8304eee37073fb33a3663bec，正文 3459 个 UTF-16 code units，完全相同。
- 约哈：45cf85a24619a287992a5ce32d9836e804945e39，正文 3846 个 UTF-16 code units，完全相同。
- 俄珥巴：fc2926fe82dbc9d7e55de3b689cb6c02bffa44eb，正文 3696 个 UTF-16 code units，完全相同。
- 亚比但：a65765cfd3ddf25b10891a2e2cd2468e327c3250，正文 2942 个 UTF-16 code units，完全相同。
- 摩西：f5fd2bc8b9fc610b150ed80807ef93a09dcecd7c，正文 2893 个 UTF-16 code units，完全相同。
- 心利：1ddc3e066a2bd2d9bc31ec99074c45bc152e1450，正文 3210 个 UTF-16 code units，完全相同。
- 哥斯比：c76cf08f0c5d2736be295790bd0405c6aef83b34，正文 3394 个 UTF-16 code units，完全相同。
- 非尼哈：d0da66588fdee792aaa892f169f6db0492ffb728，正文 3192 个 UTF-16 code units，完全相同。
- 押拿：d21dec0a141dcd3290efe63829955ac2d30f1b66，正文 2986 个 UTF-16 code units，完全相同。

## 尚待核验

完整 V8、V5 转换以及桌面/移动设备实际断网浏览、打印预览；本环境 GitHub 连接器不提供浏览器操作，不将代码检查当作浏览器实测。素材仍需审核及实际文件入库。内部研发库不是玩家发行包。
