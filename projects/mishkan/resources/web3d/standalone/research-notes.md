# 轻量展柜与生成资产核验

核验日期为 2026-12-01。model-viewer 已用本项目约柜完成离线验证，其他项目在本轮只核验官方文档、源码与条款。

| 资源 | 已核实能力 | 本项目采纳方式 |
|---|---|---|
| model-viewer | Apache-2.0，glTF / GLB 查看器，支持主流桌面及移动浏览器近两个版本。Draco 等特定压缩模型会触发额外解码器请求。此次固定 4.4.0，使用内嵌的量化网格和 WebP 纹理成功离线加载。 | 已做成可重建的单器物 HTML，复用旋转、缩放、光照和交互能力。[官方](https://modelviewer.dev/) · [压缩加载](https://modelviewer.dev/examples/loading/index.html) |
| SuperSplat | 编辑器代码 MIT，支持 PLY、SPZ、SOG 等导入及 Viewer App 导出。SOG 使用打包的元数据和 WebP 纹理，官方推荐用于运行时。 | 候选用于采集或生成的地貌背景，记录每份场景的数据来源与资产许可。Viewer 导出须另做断网验证。[导入导出](https://developer.playcanvas.com/user-manual/supersplat/editor/import-export/) · [源码](https://github.com/playcanvas/supersplat) |
| Spark | MIT，基于 Three.js 的 Gaussian Splat 渲染器，可合成网格与点渲染，支持 PLY、SPZ、SPLAT、KSPLAT、SOG。官方入门示例在一个 HTML 中引用在线 Three.js、Spark 和 SPZ。 | 候选做独立场景试验。需要测量 Babylon 与另一渲染器并用的成本。[源码与示例](https://github.com/sparkjsdev/spark) |
| World Labs 导出 | 已核验的 Marble 导出文档列出付费 SPZ / PLY、全景、碰撞网格和更高档的带纹理 GLB。平台正处产品迁移阶段，主项目调研记录了停服公告。 | 保留为生成背景的观察对象，选择时重新核对现役产品、导出和授权。[导出文档](https://docs.worldlabs.ai/marble/export/gaussian-splat) |
| TRELLIS.2 | 官方仓库 MIT，图片生成带 PBR 属性的网格，并提供 GLB 导出。README 明确目前验证环境为 Linux、NVIDIA 显存至少 24GB，并在 A100/H100 上测试。 | 可评估云端资产初模，交回 Blender 校正尺寸、结构和材质。[官方源码](https://github.com/microsoft/TRELLIS.2) |
| Meshy | 文档列出 GLB、FBX、OBJ、USDZ、STL、BLEND、3MF、DXF 导出。官方帮助资料对免费商用有不一致表述，当前条款页面还显示晚于本任务的 2026-12-04 日期。 | 可作为器物和布料的初模候选。实际输出先核对生成当时账户条款及输入授权。[导出格式](https://docs.meshy.ai/en/webapp/guides/platform/export-formats) · [所有权帮助](https://help.meshy.ai/en/articles/10137554-what-is-the-ownership-of-the-generated-models) · [当前条款](https://www.meshy.ai/terms-of-use) |
| Tripo | 2026-11-13 正式条款与商用帮助按免费及付费账户说明权利。商用帮助明确免费输出未获商用授权，付费可修改、分发及商用，输入图片仍需合法授权。部分博客的免费 CC BY 说法与此存在冲突。 | 采用前以实际生成时条款核对，并保存生成记录。生成形象仍需按经文和模型尺寸复核。[商用帮助](https://www.tripo3d.ai/help/privacy-policy/how-to-use-tripo-models-commercially) · [条款](https://www.tripo3d.ai/terms) |

生成模型和世界可加快形状、材质与气氛的探索。约柜、帷幕、柱数、方位和比例仍由项目证据表与可测量几何决定。点渲染背景若用于步行，需要额外验证碰撞、遮挡、近距离清晰度和昼夜光照，相关成本还未在本工程实测。
