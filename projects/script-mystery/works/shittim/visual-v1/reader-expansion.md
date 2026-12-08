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

桌面/移动设备实际断网浏览、打印预览；本环境 GitHub 连接器不提供浏览器操作，不将代码检查当作浏览器实测。素材仍需审核及实际文件入库。内部研发库不是玩家发行包。

## 第二阶段：Word 原文转换

基线提交：8bf089105b1b62b14ba7d3d373d4892eadbd3d01。

- 槐树下的 毒饵：什亭迷局/槐树下的毒饵：什亭迷局（修订版8）.docx：745 段、26 表、75 行、123 单元格，HTML 解码正文逐段与 Word w:t 完全相同；自动编号 67 段。
- 槐树下的 毒饵：什亭迷局/槐树下的毒饵：什亭迷局·线索卡打印稿（修订版5）.docx：70 段、14 表、45 行、45 单元格，HTML 解码正文逐段与 Word w:t 完全相同；自动编号 0 段。
- 12 张线索卡与两份附录按原顺序保留；翻阅控件不改发放规则，打印全部原文。Word 的目录缓存文字保留，网页不复刻 Word 页码；具体页眉页脚和打印分页仍待目检。
- 详细结构核验见 reader-verification.json。未实际运行浏览器，不标记发行通过。

## 远程复读与复验方式

- 已复读十个角色增强页面，嵌入原文长度及来源 SHA 与首次核验一致；角色引用均为预期本地路径。已复读作品首页、完整剧本及线索页：主持手册锚点存在，745/70 个段落与12张线索均保留；三个页面无外部资源 URL。main 对比未改变原始文件。
- 修复电子线索卡在单张模式下通过目录跳转时的显示状态。新增 `verify_reader.py`：在完整克隆中运行 `python verify_reader.py` 可检查原件 SHA、HTML 逐段文本、表格及资源路径；安装 Playwright/Chromium 后运行 `python verify_reader.py --browser` 可执行桌面及移动断网、交互、打印显示检查。测试脚本是开发工具，不是阅读器运行依赖。
- 当前连接器可读写远程 GitHub，但本地容器无法解析 GitHub 域名，且当前浏览器工具只支持读已有标签。没有实际运行上述浏览器测试或观察页面截图，因此不声称通过真实浏览器验收。图像台账仍是 17 planned，0 approved；待美术、历史与授权审核后再接入。
