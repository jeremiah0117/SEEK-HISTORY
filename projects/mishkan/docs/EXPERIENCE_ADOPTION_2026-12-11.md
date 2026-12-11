# 会幕交互展览：成熟案例采纳记录

核验日期：2026-12-11。本文补充 [2026-12-01 技术方案](WEB_VISUAL_REUSE_2026-12-01.md) 与 [资源库](../resources/web3d/README.md)，不替代原有资产与史料台账。状态：**官方资料已核验；以下制作项为采纳建议，实际接入与验收以对应代码、测试和交付记录为准。** 本轮未购买或运行 Ubisoft 游戏，也未把官方宣传画面作为本项目已达到的效果。

建议以“可漫游的数字展览”为近期产品标准：完整会幕使用现有 Babylon.js，单器物使用现有独立展柜。把精力集中到一条可完成的参观路线、清楚的器物细节和可核查的解释上。画面成熟度同时取决于模型、材质、照明、构图与交互；单纯增加后处理或更换引擎不能证明已经达到 AAA 品质。

## 可直接借鉴的成熟做法

| 参照 | 本轮核验的能力 | 会幕项目采用方式 | 使用边界 |
|---|---|---|---|
| Ubisoft Discovery Tour | 自由探索与专家参与的导览并存，面向玩家与非玩家 | 保留“步行、十二站导览、器物展柜”三入口；每站解决一个具体问题，允许随时退出与返回 | 只借鉴体验方法，不提取游戏模型、纹理、音频或人物。古埃及/希腊等场景不是会幕的历史原型。[官方介绍](https://www.ubisoft.com/en-us/game/assassins-creed/discovery-tour) |
| Smithsonian Voyager | 3D 注释、文章/图片阅读、镜头导览、测量与切面 | 将“模型细部—一句解释—原始依据”关联；保留完整图像和资料机构链接 | Voyager 为 Apache-2.0；其第三方组件与具体藏品另有许可。先借鉴结构，暂不把第二个渲染器加入主站。[功能](https://smithsonian.github.io/dpo-voyager/explorer/overview/) · [注释](https://smithsonian.github.io/dpo-voyager/story/usage/annotations-task/) · [许可](https://smithsonian.github.io/dpo-voyager/introduction/license/) |
| Google model-viewer | 模型坐标热点、相机视角切换、尺寸标示、HTML 注释 | 沿用已有离线展柜；主站用 Babylon 的既有相机实现相同的细节观察流程 | 组件 Apache-2.0，不代表示例模型全部同许可；屏幕叠加尺寸线的遮挡限制须注意。[热点与相机范例](https://modelviewer.dev/examples/annotations/) |
| Babylon.js | 轨道相机、第一人称相机；现成 HDR、抗锯齿、曝光与 Bloom 管线 | 保留现有引擎与控制器，细节镜头限制缩放和俯仰，光效按现有三档预算 | 当前引擎许可 Apache-2.0。官方 API 页面可能领先于已锁定的 9.23.0，实现须以已安装类型及浏览器测试为准。[相机](https://doc.babylonjs.com/features/featuresDeepDive/cameras/camera_introduction/) · [后处理](https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/defaultRenderingPipeline) · [许可](https://github.com/BabylonJS/Babylon.js/blob/master/license.md) |
| Poly Haven | HDRI、纹理和模型可按 CC0 使用 | 继续使用已登记的环境反射与扫描材质，优先修正表面比例、重复感和亮度 | 现代扫描只用于表面表现；不能用来证明古代器物造型。[许可](https://polyhaven.com/license) |

## 这轮最值得完成的改动

| 优先级 | 实施内容 | 复用位置 | 验收依据 |
|---|---|---|---|
| P0 | 确保站点文案、图片、参考年代及证据边界一致；来源不明的主张保留待核状态 | `src/content.ts`、`src/domain/reconstruction.json`、`public/assets/evidence/manifest.json` | 狮面明确属于用户指定艺术复原；肘制米值、环位、长轴方向和地理选择不冒充经文明定 |
| P1 | 约柜展柜增加可点选的细节镜头：整体比例、柜身与环杠、施恩座与羽翼、狮面 | `src/ark-display.ts` 的 ArcRotateCamera 与 `src/main.ts` 展柜状态 | 每个镜头绑定对应说明；手机竖屏不裁掉主体；快速切换不产生镜头跳变或穿模；“复位”恢复整体构图 |
| P1 | 导览入口显示站点名称/进度，帮助首次访客理解路径；资料卡可展开而不长期遮挡主体 | 已有十二站、`station-rail`、`source-dialog` | 键盘与触摸均可到达；关闭资料后恢复观看；从步行进入展柜再退出仍回到原处 |
| P1 | 为分享部署保留稳定的 `?view=walk`、`?view=exhibit`、`?station=ark` 入口，并提供明确的技术预览与复原说明 | 已有 URL 参数逻辑及 Vite 静态产物 | HTTPS 链接在未登录浏览器可用；三种入口刷新后资源无 404；不能把仅本地构建通过写成远程部署成功 |
| P2 | 对完整路线作同机位画面比较，再精修约柜脸部/羽翼、织物近景、地面与器物接触关系 | 现有 Blender → GLB → glTF-Transform → 校验管线 | 固定相机、相同画质和光照比较；原编辑文件、来源及导出物一一对应；几何比例仍满足契约 |
| P2 | 首屏资源调度与材质预算优化 | `src/scene.ts` 的资产载入与 `src/config.ts` 三档画质 | 记录实际请求字节、可交互时间和帧时；模型失败回退、昼夜、剖面与展柜切换均可用 |

P1 的细节镜头名称是制作提案，不应把它们误写成已接入。现有代码已经具有三种参观模式、展柜独立环境反射、glTF 动态导入和三档画质，交付时只报告新增或实际改善的部分。

## 视觉与性能的具体决策

优先保持可读的金属高光、织物纹理、阴影与主体轮廓。先在相同机位调节材质粗糙度、环境光与曝光，再决定是否增加效果。步行状态避免持续景深模糊与强烈镜头晃动；用户启用减少动态效果时，细节镜头直接定位或使用简短过渡。这是本项目的展示策略，不是某个游戏引擎的必然要求。

现有资产载入仍依次等待罩棚、岩石和约柜。可对相互独立的载入做并发候选，再考虑入口优先、器物按需加载；任何调整均应保持碰撞、替代模型、进度显示与状态切换一致。独立展柜若新增 Draco/KTX2，须同包提供并验证解码器，不能因单 HTML 入口而宣称无外部依赖。[model-viewer 加载与解码说明](https://modelviewer.dev/examples/loading/)

Babylon 的性能工具可在运行时分步降低画质，但其默认优化包含合并网格、关阴影或后处理。主站需要按器物查证、昼夜切换与剖面，宜先使用已有画质档或定制优化步骤，避免破坏独立对象及拾取。用帧时、绘制调用和资源载入记录定位瓶颈，再决定压缩、实例化或静态冻结；未经验证不全场景冻结。[SceneOptimizer](https://doc.babylonjs.com/features/featuresDeepDive/scene/sceneOptimizer/) · [优化与测量](https://doc.babylonjs.com/features/featuresDeepDive/scene/optimize_your_scene/)

## 对历史与神学内容的约束

丰富内容应优先来自已核验的经文与对应器物属性，再加入有明确出处、时代与地域边界的解释。游戏、数字馆藏展示方式和现代生成图像可以指导制作方式，不能取代史料。对于有不同解释的尺寸、布局和神学象征，分别列出所依据的经文与解释者，不把某一种工程选择称为所有正统研究的共同结论。

本轮没有新增历史物件模型或外部游戏资产，也没有安装新引擎。下一轮资产生产应从“主器物一个细部、帷幔一个近景、一段完整动线”的可比较样板开始，再扩展到全场景。网站可以作为有清楚边界的技术预览分享；“历史准确性全面审定”与“真实手机性能通过”仍须分别以实际审查和实机记录确认。
