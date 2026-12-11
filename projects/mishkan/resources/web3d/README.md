# 网页 3D 可复用资源

2026-12-01 核验。本资源库服务于会幕的实时画面、器物展柜和轻量交付。

先阅读[本轮采纳方案](../../docs/WEB_VISUAL_REUSE_2026-12-01.md)。资源选择、许可范围、当前接入状态和限制在 [catalog.json](catalog.json)，后续美术与编程任务可直接使用[制作流程与任务文本](production-workflow.md)。

| 交付物 | 可以直接使用的内容 |
|---|---|
| [离线约柜 HTML](../../output/research-2026-12-01/ark-offline.html) | 保存后双击打开，用鼠标或触屏观察模型，点击图像与依据查看本地图像和说明 |
| [离线展柜模板与工具说明](standalone/README.md) | 固定 model-viewer 4.4.0，内置中性环境光，构建与断网验证流程 |
| [无损约柜候选](../../output/research-2026-12-01/ark-lossless-webp.glb) | 法线 PNG 换成无损 WebP，保留几何和纹理像素，主模型可比对候选 |
| [分发审计](../../output/research-2026-12-01/current-delivery-audit.json) | 构建文件、入口预载、独立 gzip 估算、模型尺寸及哈希 |
| [PlayCanvas 官方第一人称案例](reference-code/playcanvas-first-person/) | 固定源码与 MIT 许可证，用于学习控制器、碰撞代理和 SOG 场景组合 |
| [生成资产与许可核验](standalone/research-notes.md) | model-viewer、SuperSplat、Spark、Atlas/Marble、TRELLIS.2 等的适用条件 |

在工程根目录执行以下命令可重建本次候选。依赖沿用项目中已经安装的工具，查看器固定版本保存在 `standalone/vendor`。

```sh
node tools/audit-web-delivery.mjs output/research-2026-12-01/current-delivery-audit.json
node tools/compare-ark-texture.mjs output/research-2026-12-01
node tools/build-standalone-ark.mjs
node resources/web3d/standalone/verify.mjs
```

审计读取已有 `dist`。需要测量新构建时，先执行 `npm run build`。压缩实验使用现有 glTF Transform 与 sharp，输出候选、像素/几何对照和 Khronos 验证报告。离线展柜的验证脚本使用本机 Chrome，结果包含桌面与手机模拟的交互记录。

本轮离线 HTML 为 5,293,320 字节，独立 gzip 估算为 3,058,973 字节，结果见[文件大小记录](../../output/research-2026-12-01/ark-offline-size.json)。桌面及 Pixel 7 模拟通过 `file://`、断网、旋转、缩放、复位与图片显示检查，实机手机和 Safari 待核验。[验证记录](../../output/research-2026-12-01/ark-offline-validation.json)

每次加入资源时记录官方地址、核验日期、代码许可、资产许可、固定版本或提交、目标用途和实际测试状态。商业生成服务在使用当日复核账户条款。新的视觉候选继续沿用项目的经文、史料类比和艺术复原标注。
