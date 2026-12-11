# 会幕写实 3D 资产制作 SOP

版本：1.0 · 2026-09-01

## 1. 目标与边界

本管线用于把可编辑的 DCC 源资产稳定交付为浏览器运行时 GLB。运行时、内容和美术三层分离：

- Blender 负责轮廓、褶皱、缝线、绳索、UV 与语义命名。
- glTF-Transform 负责去重、实例化、量化与纹理传输压缩。
- Khronos glTF Validator 负责格式门禁。
- Babylon.js 负责 PBR 材质、HDRI、动态阴影、剖切、LOD/实例和失败降级。

优先顺序是：可信的现有 CC0 资产 → 可编辑开源工具链 → 只为会幕特有结构制作新模型。当前没有使用生成式贴图，因为 Poly Haven 的 CC0 PBR 已覆盖沙地、织物、木材和皮革；需要独有纹样时才进入生图/烘焙流程。

## 2. 固定工具版本

| 工具 | 当前版本 | 用途 |
|---|---:|---|
| Blender LTS | 4.5.13 | DCC 源资产与 glTF 导出 |
| Babylon.js | 9.23.0 | 实时渲染与 glTF 加载 |
| glTF-Transform CLI | 4.5.0 | 去重、实例化、量化、WebP |
| glTF Validator | 2.0.0-dev.3.10 | glTF 2.0 结构校验 |
| Playwright + Chrome | 1.62.1 | 桌面/移动真实浏览器验收 |

本机 Blender 位于 `.tools/Blender.app`，不提交到项目。安装包来自 Blender 官方镜像，macOS arm64 版本 SHA-256：

```text
663ce944257c61ff1d6aa09e15c8f57bbd8d59023adb2fa7edde33a9ed960b53
```

## 3. 一键流程

```bash
cd /Users/jeremiah/WorkBuddy/AGI/mishkan-realistic-3d
npm install

# 会幕专有资产：Blender 生成 .blend 与 raw.glb → 量化/实例化 → Validator
npm run assets:build

# CC0 环境资产：固定 URL + MD5 → 离线 WebP/量化 → Validator
npm run assets:fetch-cc0

npm run build
npm run test:smoke
```

视觉基线截图：

```bash
npm run preview -- --port 4175
node tools/capture-visuals.mjs
```

## 4. 输入与输出

| 类型 | 路径 | 是否编辑 |
|---|---|---|
| 生成规则 | `tools/blender/create_tabernacle_shell.py` | 是，参数化改形时编辑 |
| 美术源文件 | `assets-source/tabernacle_shell.blend` | 是，可在 Blender 精修 |
| 中间产物 | `build-assets/*.raw.glb` | 否 |
| 校验报告 | `build-assets/*.validation.json` | 只读检查 |
| 运行时罩棚 | `public/assets/models/tabernacle_shell.glb` | 否，由脚本生成 |
| 运行时岩石 | `public/assets/models/rock_09.glb` | 否，由脚本生成 |

当前罩棚运行时资产约 267 KB，约 11,426 个上传顶点、24,528 个三角形、45 个 draw-call 级网格；验证结果为 0 error / 0 warning。`infos` 主要来自 Validator 尚未完全检查 `EXT_mesh_gpu_instancing` 及相关 accessor，并非运行时错误。

`Rock 09` 从约 1.96 MB 的 1K glTF 生成 MikkTSpace tangents 后压为约 513 KB，桌面使用 1 源网格 + 13 实例；移动档不加载其三张 1K 纹理，以控制解压显存。最终 Validator 为 0 error / 0 warning。

## 5. 命名与坐标约定

- Babylon 世界：X 为东西向，Y 为高，Z 正向为南。
- Blender：X 为东西向，Y 为南北向，Z 为高；导出 glTF 时 Blender `+Y` 会变为 glTF `-Z`。
- 模型对象必须用语义名，例如 `Cover_Top_South`、`Ram_Layer_North`、`GuyRope_South_03`。
- 会被“南侧剖切”隐藏的对象必须在运行时名称中包含 `_South`。
- 自定义属性 `mishkan_role` 与 `evidence_tier` 保留复原语义；T2/T3 结构不得写成确定考古事实。

## 6. 材质与压缩决策

- 罩棚几何保留 `TEXCOORD_0`，运行时复用项目内的 CC0 皮革/织物 PBR。
- 当前罩棚无内嵌贴图，所以采用 quantize 而不引入 Draco/Meshopt 解码依赖。
- 岩石使用 `EXT_texture_webp`，传输体积小且当前支持浏览器覆盖充足；移动档不加载。
- 当单场景纹理解压显存超过预算，或正式支持更多移动 GPU 时，再统一转 KTX2/Basis；不要仅为“技术先进”增加复杂度。
- 重点器物默认 1K，英雄镜头最高 2K；禁止默认 4K/8K。

## 7. 运行时降级

1. 高细节罩棚 GLB 成功：禁用程序化三块罩棚，使用 GLB PBR 网格和语义剖切。
2. GLB 下载或解析失败：保留程序化罩棚，十二站、相机和交互继续可用。
3. 桌面/均衡档：加载 CC0 扫描岩石并实例化。
4. 移动档或岩石失败：保留程序化 IcoSphere 岩石，关闭 SSAO/Bloom 并减少粒子。

## 8. 发布门禁

- `npm run assets:build`：必须 0 error / 0 warning。
- `npm run build`：TypeScript 与 Vite 必须成功。
- `npm run test:smoke`：桌面和移动端功能、GLB 请求、合成后 canvas 像素方差必须通过。
- 检查 `overview-v2.png`、`coverings-v2.png`、`menorah-v2.png`、`night-coverings-v2.png`、`mobile-ark-v2.png`。
- 近景不得出现外壳遮挡内殿、UV 拉伸、明显 Z-fighting、黑帧或 UI 越界。
- 新外部资产必须记录来源、许可、固定下载 URL 和校验值；运行时不得依赖第三方 API。
