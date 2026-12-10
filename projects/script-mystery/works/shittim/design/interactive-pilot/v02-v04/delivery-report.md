# 《什亭迷局》V0.2—V0.4 研发交付报告

2026-12-09 · Asia/Shanghai · 状态：**调查纵切片已实现并完成本地浏览器测试；正式美术接入待审核**。

本轮交付一个完整可走通的短流程：选择角色 → 公开开场 → 营地调查 → 排列 13 张事件条 → 主持核对并发放 → 收集三份线索 → 对照陈述、记笔记与关联材料 → 保存。范围为一个营地、巴兰/巴勒两位角色和第一批 C1/C3/C4，不能视为完整 V0.4 游戏、完整 V8 剧情或正式发行版。

## 1. 实际功能

| 领域 | 已实现 | 当前边界 |
|---|---|---|
| V0.2 界面 | 大幅海报审看入口、开始/继续、角色选择、公开原文开场、设置、移动端适配 | 默认玩家入口使用明确标记的研发示意；待审图仅在内部 review.html |
| V0.3 探索 | 营地全景、相对坐标热点、两位角色既定陈述、档案入口、地点导航 | 一处场景；导航是界面索引，不声称真实历史地理；没有自由 AI 对话 |
| V0.4 调查 | 证据回看、来源/阶段、公开人物关系、13 条排序、笔记、疑问、材料关联 | 关联恒为玩家假设；不提供正确排序、真凶、阵营或自动胜负判定 |
| 主持发放 | 原文正文与玩家初始包分离，导入主持文件时校验完整性；重复收集幂等 | 主持依原规则人工确认；离线文件不是服务器身份认证或防作弊 |
| 存档 | 本地保存、继续、导出/导入、重置、损坏数据拒绝、存储失败反馈 | 仅当前 schema 2；不自动继承含旧阶段数据的 V0.1 存档 |
| 氛围与操作 | 克制的环境动效、减少动态、字号调整、键盘入口、显式开启的合成风声 | 音效未做设备听感测评；不依赖网络音乐或第三方素材 |

## 2. 文件与目录

新增程序位于 [interactive-pilot/v02-v04](../../../interactive-pilot/v02-v04/README.md)：`index.html`、`review.html`、`styles.css` 和 `js/{data,access,engine,app,review-assets}.js`。构建、静态服务器和测试放在仓库根目录 `scripts/`、`tests/`，新增 `package.json` 与 `vercel.json`。

本目录保存基线快照、主持发放文件、完整生成提示词、资产找回记录、架构决策、测试结果、真实截图和部署记录。品牌研究继续使用 `docs/plans/interactive-narrative/`，更新现有 cases、任务队列及 HTML 导航；没有另造案例库。

同时更新 `catalog.json`、`shared-assets/asset-catalog.json`、现有视觉任务队列、handoff、视觉生产计划、品牌/作品首页及规划索引。逐文件新增/修改清单见 [changed-files.json](changed-files.json)，版本记录见 [CHANGELOG.md](CHANGELOG.md)。没有删除或覆盖其他 Agent 的作品，原 V0.1、visual-v1 和 22 份母本保留。

## 3. 真实图像交付

| Pilot 项目 | 本轮实际动作 | 当前文件与尺寸 | 审核 |
|---|---|---|---|
| 主海报 | 找回此前保留的认可方向原图，不重新生成 | PNG/WebP，1086×1448 | review；正式历史/版权/美术关卡未通过 |
| 巴兰 | 找回原 PNG、标准 WebP 与头像 | 原图 1086×1448；肖像 900×1200；头像 512×512 | review |
| 巴勒 | 找回原 PNG、标准 WebP 与头像 | 原图 1086×1448；肖像 900×1200；头像 480×480 | review |
| 什亭营地宽景 | 本轮实际生成一张独立原图，并作 WebP 编码 | PNG/WebP，1672×941；WebP 471,086 bytes | review；F/U 艺术演绎，不是考古复原 |

共八个已有文件原字节复用，加两份本轮营地文件，十个真实文件均已进入研发分支并核对哈希。原图片来自已有 `shittim-interactive-prototype` 分支的 `871b88e2aff56b01566f645ff7eb0ac191c47912`，不是下载网络素材冒充原创。详细路径、原稿/派生关系、来源、尺寸、大小、SHA-256 见 [资产找回记录](asset-recovery.json)、[Pilot 回执](../../collaboration/receipts/pilot-v02-v04.json) 和权威资产台账。

营地使用内置 image_gen.imagegen；工具没有提供精确模型修订号，台账记录 null。完整实际提示词见 [camp-wide-v02-prompt.txt](camp-wide-v02-prompt.txt)。旧三张原图的原始提示词及精确模型无法从当前记录恢复，未伪造补填。海报仍有王冠、旗帜和器物时代感疑点；两张肖像身份区分不足；营地的具体布局、植被及衣饰需专家复核。营地 WebP 比原 PNG 减少约 86.2%，仍超过原 250 KB 预算，作为待审偏差保留细节。未启动后续八位角色和其余场景生产。

## 4. 成熟组件与案例

实际复用本仓库 V0.1 的原文映射、公开 ID、确定性状态机和幂等收集思路，参考已有原型分支的白名单构建模式。使用浏览器原生 dialog、Web Crypto、localStorage、文件读写、Blob 下载及 Web Audio；新增第三方运行依赖为零。

实际云端试玩 Greyhaven 的开始调查与首条线索收集；核对《圣殿春秋》《极乐迪斯科》《隐迹渐现》《山河旅探》《金偶像谜案》《未上锁的房间》、Folio Detective、Case Vault 的官方或开发者公开页面。七个 GitHub 项目 Sleuth、MKULTRA、Flimo World、Ink、inkjs、Phaser、PixiJS 已固定提交、读取许可证/manifest 并抽样源码；没有冒称安装运行全部项目。当前没有必要引入新渲染引擎，也没有复制这些游戏的代码、图片或音乐。详见 [案例与技术研究](../../../../../../../docs/plans/interactive-narrative/research-2026-12-09.md)。

## 5. 实测结果

- 10 项 Node 规则测试通过；7 组 Chromium 场景通过，包括桌面、平板、手机视口、两位角色、离线流程、异常存档/存储及 HTTP 构建边界。
- 22 份原件 Git blob SHA 不变；含旧样板、阅读器与原件的 50 文件快照不变。两段开场、13 条事件和 6 段已发放线索与母本逐字匹配。
- 图片文件真实存在；10 文件校验、4 个运行候选图解码通过；无缺失资源、外部请求、页面脚本错误或横向溢出。
- 提前收集、伪造授权、篡改发放包、重复收集、存档恢复、重置、键盘和减少动态均实际检查。
- 原阅读器的 13 页面在桌面/手机视口及打印媒体模拟回归通过。未修改原阅读器。

测试详情、环境排障和未执行项见 [test-report.md](test-report.md)。没有物理手机、Safari、Firefox、辅助读屏器或完整 V8 多人实机验收。自动测试不等于历史、神学、版权或美术批准。

## 6. GitHub 与提交证据

- 工作分支：[shittim-interactive-v02-v04](https://github.com/jeremiah0117/SEEK-HISTORY/tree/shittim-interactive-v02-v04)。
- 目标基线：`shittim-v8-visual-pilot`，开始及提交前核对为 `b102ff60e3c102821287ff054d3d1f303d869926`。
- 已上传的实现提交：[`bdd437de6dc754acd0c4beb545b7e98f4f534ae7`](https://github.com/jeremiah0117/SEEK-HISTORY/commit/bdd437de6dc754acd0c4beb545b7e98f4f534ae7)。
- 浏览器实测本地实现提交：`ffb08fb79240fd5c6538854f67f185c9901a3854`；与上述远端提交的 Git tree 均为 `7cde0b35d882f1e568e3a7685759694922561992`，字节完全相同。后续交付提交增加报告、台账及截图，未改动已测运行代码；最新交付 SHA 以 PR head 为准，避免报告自引用提交号。
- [Draft PR #4](https://github.com/jeremiah0117/SEEK-HISTORY/pull/4) 面向 `shittim-v8-visual-pilot`；保持待审，没有强推或合并 main。

命令行 Git 缺少写入凭据，已通过授权 GitHub 连接器上传真实 blob/tree/commit，并核对与本地 Git tree 相等；不是只交付未提交的补丁。

## 7. 本地运行

克隆或下载上述研发分支完整目录。在仓库根目录执行：

```sh
npm run build:review
npm run preview:review
```

打开 `http://127.0.0.1:4173` 可看到待审美术版。无需 npm install。也可直接双击 `projects/script-mystery/works/shittim/interactive-pilot/v02-v04/review.html` 离线审看；双击 `index.html` 打开研发示意版。

原规则要求主持核对时间线并发放线索；操作步骤见 [试玩说明](../../../interactive-pilot/v02-v04/README.md)。默认 `npm run build` 只输出玩家白名单文件，不包含主持资料、未发放正文、候选图片或内部截图。

## 8. 在线预览

已有 GitHub—Vercel 集成在提交后自动产生预览，PR 机器人记录两个项目均 Ready。主预览：[seek-history 分支预览](https://seek-history-git-shittim-interactive-v02-v04-jeremiahstudio.vercel.app)。这是研发示意构建，未批准图片不会出现在该预览。

云端浏览器实际打开该地址后进入 Vercel 登录保护；当前没有获授权的可用登录会话，**线上游戏加载与交互未验收**。未关闭登录保护、未绕过权限、未发布正式站。详情和两个真实链接见 [deployment.json](deployment.json)。Ready 只代表提供方构建状态，不代表本次已在线试玩。

## 9. 实际截图

九张截图全部来自本地 Chromium 158.0.8127.0 实际页面：桌面 1440×1000（启动/角色/场景/证据/推理）、平板 768×1024（启动/场景）、手机视口 390×844（启动/场景）。文件、页面、视口、代码哈希和截图哈希列于 [browser-test-results.json](browser-test-results.json)。

- [桌面营地](screenshots/review-1440-scene.png) · [启动页](screenshots/review-1440-title.png) · [角色选择](screenshots/review-1440-roles.png)
- [证据档案](screenshots/review-1440-evidence.png) · [调查工作台](screenshots/review-1440-deduction.png) · [手机营地](screenshots/review-390-scene.png)
- [交付审看页](index.html) 汇总全部运行截图；只供内部研发审看。

## 10. 阻塞与下一阶段

1. **先完成 GATE-PILOT**：由适格审核人处理海报时代细节、肖像辨识、营地 F/U、来源/权利和压缩预算，记录真实审核人与结果。当前 review 不等于 approved，不擅自代批。
2. **验收受保护的预览**：获授权账户登录后，复核线上首页、阶段导入与移动端。没有登录时维持未执行状态。
3. **关卡通过后扩展**：依既有队列推进剩余角色与场景，逐幕映射真实母本条件、角色权限和证据依赖，再补全多人流程与结局规则；不启动 V9 改写。
4. **多作品验证后再抽取**：目前能力按 access/engine/app/data 分离，仍属本作模块；第二部作品复用通过后再迁出品牌共享引擎。
5. **AI 保持可选**：本轮没有在线 AI 运行层。未来须服务端隔离秘密、限制成本、限定事实白名单并保留离线回退。

本轮可继续独立推进的代码、测试、图像保存及交付工作已经形成真实成果；正式美术、完整剧情扩展和线上验收的待办没有标为完成。

## 11. 后续私密试玩发布（2026-12-10 记录）

含图测试版已经通过 Sites 正式发布：[打开试玩](https://seek-history-shittim-pilot.dyedrosemary5.chatgpt.site)。发布结果为 succeeded；当前权限为仅所有者访问。部署源为本报告交付提交 `242a2915bd0ec2b3ddf9ce3c09eca6ae2a9ac518` 的 review 构建，13 个文件原字节复制，包含四张待审运行图片。

发布前已在云端浏览器实际打开托管预览，完成启动、选择巴兰、开场、营地、线索锁定和返回场景检查；该次预览可达，区别于上一轮 Vercel 登录阻塞。发布后由原生平台确认 live URL 与所有者权限，未重新执行正式域名上的完整游戏流程。完整记录见 [private-site-deployment.json](private-site-deployment.json)。

主持发放文件仍不在网页包中。保留原发放规则；图像审核状态仍为 review，本次私密发布没有替代正式历史、版权及美术审批。公开发行和完整 V8 扩展继续保持待办。
