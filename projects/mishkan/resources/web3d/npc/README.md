# 营地动物资源 · 2026-12-11

本目录在本机保存作者来源、下载包、原始 Blender 文件、可重复转换脚本和导出校验。运行模型位于 `public/assets/npc/`，已由 `src/camp-life.ts` 接入。**这些是可复用的低多边形游戏动物，作为 T3 营地气氛演绎；不是对出埃及时期牲畜品种、鸟类物种或实际营地活动的考古认定。** 人物由 `src/camp-models.ts` 制作朴素长袍背景人形，不混用现代/中世纪服装包，也不声称服饰获得考古认定。

## 采用来源

- 牛、羊：Quaternius，Farm Animal Pack。作者 [官方资源页](https://quaternius.com/packs/farmanimal.html) 明示 CC0；从 [作者 OpenGameArt 上传页](https://opengameart.org/content/lowpoly-animated-farm-animal-pack) 的公开 ZIP 下载。包内 `License.txt` 保存在 `sources/LICENSE-Quaternius-farm.txt`。
- 飞鸟：Quaternius，Animal Pack Vol.2 的 Eagle。来自 [作者 OpenGameArt 上传页](https://opengameart.org/content/animated-animales-low-poly)，该页面明示作者 `quaternius`、许可 CC0。原 ZIP 未带单独许可文件，因此来源页面是这一项的许可依据。
- [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 允许复制、修改与分发。本项目仍保留作者署名；这不代表作者参与或认可本项目的历史复原。

原始下载 URL、原包 SHA-256、源文件 SHA-256、导出物 SHA-256 与大小见 [manifest.json](manifest.json)。作者原 ZIP 分别为 6,965,696 和 2,069,972 字节，本机保存在 `source-archives/`；网站只需要三份 GLB 和公开 manifest，不请求原包。本次 GitHub 发布范围为运行 GLB、manifest、脚本、文档和许可文本；原 ZIP 与 `.blend` 留在本机，不把它们描述为已上传。重建前须按 manifest 下载原包、核验 SHA-256 并提取所列源文件，详见[集成与交付记录](../../../docs/NPC_CAMP_LIFE_2026-12-11.md)。

## 模型与接入参数

| 模型 | 运行文件字节数 | 三角形 | 材质图元数 | glTF 原始前向 | 动画名称 |
|---|---:|---:|---:|---|---|
| 牛 | 257,004 | 796 | 3 | +Z | `Idle`、`Walk`、`WalkSlow` |
| 羊 | 208,140 | 612 | 2 | +Z | `Idle`、`Walk`、`WalkSlow` |
| 飞鸟 | 199,032 | 1,532 | 4 | −Z | `Flying`、`Idle` |

三个模型合计 664,176 字节，无外部纹理或 Draco/KTX2 解码器。**鸟的前向与牛羊相反。** Babylon 默认左手坐标导入时还会建立转换根节点；保留该节点，按实际导入后方向测试，不应删除或擅自清空其旋转/缩放。

所有源单位均为作者建模单位，不是米。glTF 静态包围盒的 X/Y/Z 尺寸为：牛 `2.2496 / 5.1477 / 9.1724`，羊 `2.2215 / 4.3597 / 5.9192`，鸟 `12.5406 / 1.5231 / 5.1952`。鸟按 X 翼展缩放，牛羊按 Y 高度缩放；落地需处理包围盒最低 Y。皮肤动画及导入坐标转换可能影响引擎测量，最终以 Babylon 运行观察为准。

当前实际配置为：人物身高 `1.72 / 1.67 / 1.78 / 1.70 m`；两头牛的静止姿态总高 `1.35 / 1.27 m`（含头部，并非肩高）；羊的总高按 `0.760 / 0.725 / 0.690 m` 循环；飞鸟静止姿态翼展 `1.15 m`。人物巡游速度 `1.00–1.35 m/s`、牛 `0.45–0.75 m/s`、羊 `0.40–0.70 m/s`，会停留和转向；鸟的水平环飞速度 `7 m/s`，约在 `8–10 m` 高空（当前公式理论范围为 `7.5–10.4 m` 场景 Y）。这些全部是 T3 工程展示参数，不称为古代品种统计或已观测的古代行为。不要把 `WalkSlow` 名称或剪辑长度直接当作动物的真实速度。

高 / 均衡 / 节能档的人、牛、羊、鸟可见数量分别为 `4/2/5/6`、`3/2/4/4`、`2/1/3/3`。地面角色只在东侧院外指定区域活动，避开完整外院、营帐、其他角色和参观者。详见 `src/npc-motion.ts`、`src/camp-life.ts`；当前采用可复现的停留—转向—行走与简单分离，不引入大型寻路依赖。

## 转换与验证

```bash
.tools/Blender.app/Contents/MacOS/Blender --background --factory-startup --python resources/web3d/npc/convert-animals.py
node resources/web3d/npc/inspect-assets.mjs
.tools/Blender.app/Contents/MacOS/Blender --background --factory-startup --python resources/web3d/npc/render-check.py
```

转换保留原网格和骨架，仅导出与闲逛有关的动画；使用低饱和棕、米色的粗糙非金属 PBR 材质。鸟的白头改为棕色，但这不会把原 Eagle 几何自动变成经鉴定的西奈鸟种。原始 `.blend` 和 ZIP 没有被修改。

导出校验为每个模型 **0 error、1 warning**。唯一 glTF Validator warning 是 `NODE_SKINNED_MESH_NON_ROOT`：带皮肤网格不是场景根节点。此为作者骨架层级导出的提示，不能宣称零警告。旧 `.blend` 还存在导出器提示：牛羊网格旧数据检查、羊动作中不存在的尾部通道、部分顶点超过四个权重时裁取最高四个权重。导出物已重新导入 Blender 渲染并逐一查看，没有发现整体翻倒或破碎；本轮 Babylon 集成画面也已检查人物、牛羊的落地与比例。运动逻辑 6 项测试通过，完整动画形变、桌面/移动浏览器回归与公开部署验收仍在进行，不能以当前静态观察代替最终验收。本次文档更新不修改公开 manifest 的原始校验状态。

本地导出检查图为 `cow-glb-check.png`、`sheep-glb-check.png`、`bird-glb-check.png`。它们是 GLB 回导渲染，不冒充网站实时截图。模型是远中景生活氛围资产，精细近景品质低于后续主器物资产标准。
