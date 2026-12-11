# 会幕 · Mishkan Real-Time 3D

会幕项目的写实实时 3D 重制版。新架构不再受“单文件 HTML”和旧版 Three.js r128 的限制，使用 Babylon.js + TypeScript + Vite，面向桌面浏览器优先，同时保留移动端节能档。

## 本轮展览体验与分享 · 2026-12-11

公开体验：[会幕互动世界](https://seek-history-mishkan.vercel.app/)；[直接查看院外营地](https://seek-history-mishkan.vercel.app/?view=camp)。

新增参观目录、专注观看、约柜细节镜头与院外活动人物、牛羊和飞鸟，并复核史料年代、关系和许可。动物复用 Quaternius CC0 骨骼动画，人物使用无具名身份的朴素长袍造型；人口、品种、服饰与行为均标为 T3 演绎。活动可暂停，支持低帧率自动降低画质；手动画质选择优先。功能代码存在不等于全模型学术审定。

- [成熟案例与采纳方向](docs/EXPERIENCE_ADOPTION_2026-12-11.md)
- [史料与图像复核](docs/EVIDENCE_REVIEW_2026-12-11.md)
- [Vercel 构建、分享与回退](docs/DEPLOYMENT.md)
- [营地 NPC：素材、尺度、运动与验收](docs/NPC_CAMP_LIFE_2026-12-11.md)

GitHub 的网页源码放在 `projects/mishkan`，独立于剧本项目。下文旧日期的本地输出链接、Blender 文件和离线产物是本地工作记录，未全部随网页源码发布。完整世界需 HTTP(S)；不能直接双击源码 index.html。

## 网页视觉与轻量化资源 · 2026-12-01

[采纳方案](docs/WEB_VISUAL_REUSE_2026-12-01.md)记录了新的网页 3D 案例、现有项目体积测量和制作顺序。[可复用资源库](resources/web3d/README.md)包含官方源码快照、许可、素材压缩实验、重建脚本和后续模型任务文本。

[离线约柜展柜](output/research-2026-12-01/ark-offline.html)可直接双击打开，包含查看器、模型、纹理及资料图像。桌面和手机模拟已验证断网旋转、缩放、复位与资料查看。

## 当前可玩版本 · 2026-11-18

当前样板在浏览器中运行。首页可以从朝东的院门开始步行，也可以直接进入约柜展柜。步行时面向附近器物，即可查看经文、馆藏图像和复原依据。绕过铜祭坛和洗濯盆，从帐幕中央柱旁的开口进入，在闭合的西侧内幔前打开数字展柜，退出后会回到原地。

- `?view=walk` 从东门起步。桌面以 WASD 或方向键移动、按住鼠标拖动转向，触屏以左下摇杆移动、拖动画面转向。
- `?view=exhibit` 直接细看狮面约柜。可拖动旋转、滚轮或双指缩放，查看设计图与馆藏木箱工艺对照。
- `?view=camp` 观察院外人群、牛羊与鸟群。可暂停/继续活动；系统要求减少动态时默认暂停。
- `?station=ark` 进入原有十二站导览中的约柜站，可查阅尺寸、材料与朝向的分项依据。

## 早期制作规划 · 2026-09-07

九月规划记录了原生客户端与轻量网页并行的候选路线。十一月的可玩样板优先完善 Babylon.js 网页端。

- [项目总规划：内容标准、架构、美术、互动、硬件、验收与里程碑](docs/PROJECT_MASTER_PLAN.md)
- [30项后续任务：依赖、交付物与完成条件](docs/PRODUCTION_BACKLOG.md)
- [本轮调研来源、已核验结论与研究缺口](docs/RESEARCH_SOURCES_2026-09.md)
- [首批校准记录：约柜修正、证据边界、测试与下一步](docs/FOUNDATION_BATCH_01.md)

以上是制作建议与任务基线，不代表原生客户端已经完成。首批已修正施恩座名义尺寸、环杠装配与金属法线使用，西墙板数等仍待修订；现有功能通过冒烟测试不等于完成历史准确性验收。

## 已实现

- 按 1 肘约 0.445 米搭建 100 × 50 肘外院与 30 × 10 × 10 肘帐幕
- 外院、东门、铜祭坛、洗濯盆、门帘、灯台、陈设饼桌、香坛、幔子、约柜、罩棚、祭司十二站导览
- PBR 金属/木材/织物/皮革/沙地材质，Poly Haven CC0 HDRI 与 1K PBR 贴图
- Blender 4.5 LTS 可编辑罩棚源资产：布面褶皱、四层罩棚、缝线、牵绳与木桩
- 量化 GLB 异步加载，模型失败时自动回退到程序化罩棚
- Poly Haven `Rock 09` CC0 扫描模型，经 MikkTSpace/WebP/量化压到约 513 KB，并以共享几何实例化
- ACES 色调映射、HDR 环境光、级联阴影、SSAO、Bloom、动态火光、烟与沙尘粒子
- 日景/夜景、帐幕剖面、相机镜头转场、点击导览标记、URL 站点直达
- 靠近器物自动出现史料图像卡；支持馆藏原页、年代差、用途关系与证据边界说明
- NASA 西奈地貌、The Met 开放馆藏、Princeton 公版影像、ASOR 考古照片与 Timna 染织物图像均已本地化并登记许可
- 动态指南针按相机朝向实时更新；东为外院入口、西为至圣所，可用按钮或键盘隐藏/显示
- 至圣所采用西端 10 × 10 肘的组合复原；约柜居中与南北长轴仍是待论证选择，南北长轴已单列为工程暂定
- 东门、帐幕门与幔子分别采用 4 / 5 / 4 根柱结构，并以细麻、蓝、紫、朱红的史料色域制作织物
- 高/均衡/节能三档画质，移动端触控布局与 `prefers-reduced-motion` 降级
- 经文明文 / 合理推断 / 艺术演绎的证据等级延续旧版内容体系

## 运行

```bash
cd /Users/jeremiah/WorkBuddy/AGI/mishkan-realistic-3d
npm install
npm run dev
```

生产构建与测试：

```bash
npm run build
npm run test:smoke
```

重建美术资产：

```bash
# 本地已安装 .tools/Blender.app 时，重建罩棚并执行优化、检查和 Khronos 校验
npm run assets:build

# 首次拉取 Poly Haven CC0 岩石，校验 MD5，离线优化并固化到 public/
npm run assets:fetch-cc0

# 重新拉取博物馆、考古机构与 NASA 的开放史料图片，并生成来源 manifest
npm run assets:fetch-evidence
```

完整资产制作 SOP 见 [`docs/ASSET_PIPELINE.md`](docs/ASSET_PIPELINE.md)，史料分层与逐件依据见 [`docs/HISTORICAL_EVIDENCE.md`](docs/HISTORICAL_EVIDENCE.md)。

构建产物位于 `dist/`，需要通过 HTTP 服务访问，不能直接双击 `file://`。可用：

```bash
npm run preview
```

## 操作

- 鼠标拖动 / 单指拖动：旋转
- 滚轮 / 双指：缩放
- N / P：下一站 / 上一站
- C：切换帐幕剖面
- T：切换昼夜
- G：隐藏 / 显示动态指南针
- Esc：退出导览
- `?station=menorah`：直达指定站点

## 项目结构

```text
src/
  config.ts      性能档位与场景配置
  content.ts     十二站、经文、复原说明与逐站史料卡
  domain/        首批属性依据、工程暂定决策与尺度/方位适配
  materials.ts   PBR 材质系统
  scene.ts       世界、器物、光照、后处理和交互
  main.ts        页面状态与导览 UI
public/assets/   本地 HDRI、PBR 贴图、史料图像与来源清单
assets-source/  可编辑 Blender 美术源文件
tools/          Blender 生成、CC0 拉取、glTF 优化/校验与截图工具
tests/           桌面/移动 Playwright 冒烟测试
docs/            调研、架构与硬件建议
```

## 当前定位

2026-09-12：新增[狮面约柜设计版 V1](docs/ARK_LION_REFERENCE_V1.md)。按用户提供的图制作两狮面胸像、层叠羽翼、四环双杠与分层柜体；该狮面造型属于用户设计 T3，不声称是经文明定或出土原像。直达 `?station=ark` 可试用。可编辑文件为 `assets-source/ark_lion_reference_v1.blend`，重建命令 `npm run assets:ark -- --render`；沿用已有 Blender → GLB → glTF-Transform → Validator 管线。

这是“写实重制版”的可运行垂直切片，也是已跑通的正式资产管线样板。罩棚已从程序化低模升级为 Blender → GLB → glTF-Transform → Validator 的可编辑资产；史料图片与逐站考据也已成为正式内容层。下一阶段可沿同一 SOP 逐件把铜器、金器、帘幕与人物替换为烘焙高低模，交互、证据等级、相机和降级机制无需重写。
