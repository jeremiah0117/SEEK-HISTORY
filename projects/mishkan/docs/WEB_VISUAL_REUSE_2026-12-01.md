# 会幕网页视觉与轻量化采纳方案

核验日期为 2026-12-01。本文结合当前官方源码、官方文档、本地分发包测量和离线约柜实验制定。所有大小采用十进制 MB，特别标注 MiB 时按 1,048,576 字节计算。

**建议继续采用网页端，并把下一阶段集中在精细资产、烘焙光照、依赖裁剪和分阶段加载。** 模型可以参与多视图探索、建模候选、代码实现和运行检查。能否达到预期观感，最终由场景资产、材质、构图和真实浏览器呈现共同决定。本项目已有步行、碰撞、器物查看、证据图卡与可编辑 Blender 资产，这些可以直接承接新的制作流程。

**网上“一句话生成可玩世界”的可核实做法**

第一种流程由编程模型调用既有引擎，装配输入、相机、物理和资源加载，再生成或调整项目特有的内容。Bruno Simon 的 folio-2025 仓库公开了 Vite 工程、静态资源与压缩脚本。它提供了可学习的资产生产方法和游戏交互结构。是否由某个模型一次提示完成，要依照对应案例的制作记录判断。[Folio 工程](https://github.com/brunosimon/folio-2025) · [资源压缩脚本](https://github.com/brunosimon/folio-2025/blob/main/scripts/compress.js)

第二种流程把照片或生成图像转换成可探索的高斯泼溅场景。PlayCanvas 官方博物馆第一人称案例同时加载 SOG 视觉数据和 GLB 碰撞代理，接入已有控制器、物理与解码器。画面细节可以来自扫描，步行仍由专门的交互系统支撑。这类资源适合有来源的场所展览或背景候选。约柜、柱数、帘幕与布局需要保留可量测、可编辑的模型。[官方第一人称源码](https://github.com/playcanvas/engine/blob/main/examples/src/examples/gaussian-splatting/first-person/example.mjs)

第三种流程围绕一个高质量 GLB 制作独立展柜。model-viewer 已包含模型展示、轨道观察和热点接口，可把工程精力集中在器物与讲解。本轮已用现有约柜做出断网可运行的 HTML，详细结果在下方。[model-viewer](https://modelviewer.dev/) · [热点范例](https://modelviewer.dev/examples/annotations/)

**HTML 文件的交付方式**

| 方式 | 文件内包含什么 | 本项目的用途 |
|---|---|---|
| 单页入口加外部资源 | 页面加载同目录或网络上的脚本、模型和贴图 | 完整会幕的正式静态站点，可以缓存和按需加载 |
| 全部内嵌的 HTML | 脚本、模型、贴图、需要的解码器均封装在文件中 | 单器物离线展柜、课堂或现场演示 |
| 扫描场景的 HTML | 查看器与压缩的高斯数据封装在文件中 | 将来真实场所或扫描展项的候选交付 |

SuperSplat 官方已有全内嵌 HTML 和带外部 SOG 的 ZIP 导出。Base64 内嵌会增加未压缩文件大小，单文件数量与总下载量、GPU 内存、帧率要分别评估。[导入导出](https://developer.playcanvas.com/user-manual/supersplat/editor/import-export/) · [自托管说明](https://developer.playcanvas.com/user-manual/supersplat/viewer/self-hosting/)

**最适合本项目采纳的资源**

| 资源 | 采用方法 | 当前状态与条件 |
|---|---|---|
| Babylon 选择性模块与 pure imports | 为现有场景减少未使用依赖，显式注册 glTF、碰撞和渲染特性 | 当前已有 9.23.0。优先同版本候选构建，对照已有检查与视觉镜头。[官方文档](https://doc.babylonjs.com/setup/frameworkPackages/es6Support/treeShaking/) |
| Blender 烘焙与 Babylon lightmap | 精修主器物，再把微细节与静态间接光烘焙；运行时保留金属反射 | 建议从圣所的一组固定日光镜头开始，昼夜和剖面逐项检查。[Blender](https://docs.blender.org/manual/en/latest/render/cycles/baking.html) · [Babylon](https://doc.babylonjs.com/features/featuresDeepDive/lights/lights_introduction/) |
| glTF Transform | 沿用已安装工具进行纹理、实例与几何压缩 | 本轮无损纹理实验已完成。KTX2 需要额外验证解码器、法线细节与 GPU 内存。[工具文档](https://gltf-transform.dev/cli) |
| model-viewer | 独立器物查看器、热点、可复用资料弹层 | 4.4.0 已固定并本地保存，离线约柜验证通过。[官方](https://modelviewer.dev/) |
| PlayCanvas 博物馆第一人称 | 参考扫描外观与独立碰撞代理的对齐方法、控制器与渲染预算 | 已保存源码快照和 MIT 许可证；场景素材的 CC BY 4.0 署名独立记录。[源码](https://github.com/playcanvas/engine/blob/main/examples/src/examples/gaussian-splatting/first-person/example.mjs) |
| Folio 2025 | 借鉴完整世界的资源流水线与交互打磨 | 源码的风格化压缩精度需要重新验收。根许可证 MIT 与包字段 ISC 存在差异，现阶段保留链接和方法。[项目](https://github.com/brunosimon/folio-2025) |
| SuperSplat / Spark | 为地貌扫描或生成环境做独立展示试验 | 都有开源代码；输入场景许可、碰撞、遮挡和近景品质按实际资产测量。[SuperSplat](https://github.com/playcanvas/supersplat) · [Spark](https://github.com/sparkjsdev/spark) |
| Poly Haven | 继续采用已登记的扫描材质与环境光 | CC0 资产。现代材质用于表面表现，古代形制由史料约束。[许可](https://polyhaven.com/license) |

WebGPU 值得保留为下一轮性能实验。Three.js 当前的 WebGPURenderer 提供 WebGPU 与 WebGL 2 后备路径。迁移还涉及材质、后处理和设备兼容性，收益需要在相同场景下验证。本轮优先完成已有渲染器的资产与分发优化。[官方渲染器文档](https://threejs.org/docs/pages/WebGPURenderer.html)

**当下模型与平台的变化**

World Labs 官方于 2026-11-12 发布 Atlas，现行文档包含图像构建场景、多视图、泼溅和 Blender/Web 接入。它可列为环境候选的评估服务。官方同时公告 Marble 将于 2027-01-08 停止产品与 API，12 月 8 日停止套餐变更及积分购买，采用旧教程时应先确认产品状态。本轮只核验了公开资料。[Atlas](https://docs.atlas.worldlabs.ai/quickstart) · [Marble 公告](https://docs.worldlabs.ai/discontinuation)

TRELLIS.2 官方代码可用于图片生成带 PBR 的网格和 GLB，其当前运行要求为 Linux 与至少 24GB 显存的 NVIDIA GPU。对现有 Mac 工程，适合在需要时评估远程生成候选，随后回到 Blender 校正尺寸与细节。Meshy、Tripo 同样属于初模候选来源，使用前应核对生成当时的账户和资产条款。[TRELLIS.2](https://github.com/microsoft/TRELLIS.2) · [生成资产核验记录](../resources/web3d/standalone/research-notes.md)

**当前项目的实测依据**

本轮读取的是已有 `dist` 构建和 `public` 资产，没有把整个目录大小当成首屏请求量。主入口 JS 为 5,097,466 字节，HTML 声明了 197 个预载模块。入口与预载脚本合计 6,948,946 字节，逐文件 gzip 合计 1,583,941 字节。这是磁盘与压缩估算，实际网络传输取决于服务器配置。52.41 MB 的分发目录中约 25.18 MB 为 source map，普通访问通常不会下载这些调试映射。[完整审计](../output/research-2026-12-01/current-delivery-audit.json)

加载逻辑还在开始交互前依次等待罩棚、岩石和约柜。下一步可先让入口、地面和碰撞就绪，展柜模型与馆藏大图按参观阶段载入。模块裁剪应保留 Babylon 的特性注册，分阶段加载应保留模型替换、碰撞对象和失败回退的一致性。

本轮已产出一个无损纹理候选。约柜从 3,580,596 字节降至 3,124,720 字节，减少 **12.73%**。66 个几何 accessor 的数值与类型一致，1024×1024 法线的解码像素一致，场景和材质绑定一致，Khronos 校验为零错误、零警告。该候选已用于下面的单文件展柜验证。GPU 内存收益仍须单独测量。[对照记录](../output/research-2026-12-01/ark-lossless-webp.comparison.json)

**已经可以使用的离线验证件**

[约柜单 HTML](../output/research-2026-12-01/ark-offline.html) 为 **5,293,320 字节，约 5.05 MiB**。计算 gzip 为 3,058,973 字节，约 2.92 MiB，实际文件本体仍是 5.05 MiB。组件、模型、纹理和馆藏对照图均内嵌，光照采用 model-viewer 内置的中性摄影棚环境。这是本轮选择的轻量展陈方案。

Chrome 新上下文从 `file://` 打开，并启用离线模式。桌面旋转、滚轮缩放、复位、资料图片，以及 Pixel 7 模拟的触摸旋转、双指缩放均通过，记录到零 HTTP 请求、零浏览器错误。实体手机与 Safari 尚待验证。此件覆盖约柜展柜，完整会幕保留为独立的步行场景。[检查结果](../output/research-2026-12-01/ark-offline-validation.json) · [桌面图](../output/research-2026-12-01/ark-offline-desktop.png) · [手机模拟图](../output/research-2026-12-01/ark-offline-mobile.png)

**下一轮的制作顺序**

1. 在同版本 Babylon 上制作依赖裁剪候选，并实施入口优先的加载。用请求清单与现有路线检查实际收益。
2. 精修约柜的口鼻、鬃毛和羽翼，以及内幔近景材质，保持尺寸与来源记录可追溯。固定相机比较运行画面。
3. 为圣所制作静态间接光与局部反射样板，降低大范围后处理的依赖。验证幔前、帐内外和剖面状态。
4. 完成一次实体手机测试，再决定 KTX2、LOD 和 WebGPU 实验。目标设备、分辨率和网络条件由该次测试共同记录。

这四步的验收依据是可玩的完整路线、可阅读的史料和同机位的画面提升。资源库入口见[可复用资源](../resources/web3d/README.md)，包含固定来源、实验文件、源码快照、重建命令和后续模型任务文本。
