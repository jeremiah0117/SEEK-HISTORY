# 院外营地生活：实现与交付记录

日期：2026-12-11。状态：**运行接入已完成，完整本地套件 43 项通过、7 项按平台跳过；其中营地桌面/手机模拟、暂停恢复和单资产失败 4 项通过。** 本次网站使用既有公开入口；这一批的云端提交与匿名访问结果另记发布验证文件。

营地增加未具名的长袍人物、牛羊与环飞鸟群。它们用于表现生活气氛，人口、牲畜数量、服装、品种、体型、速度、活动位置与路线均为 **T3 艺术/工程设定**，不是经文记载的统计，也不代表特定历史事件。页面“看看营地”与 `?view=camp` 提供独立观察入口，并显示这一解释边界。

## 已有能力的复用

动物复用 Quaternius 作者以 CC0 发布的网格、骨架和动作：牛羊来自 Farm Animal Pack，飞鸟来自 Animal Pack Vol.2 的 Eagle。仅转换为自包含 GLB、筛选动作、改为低饱和棕/米色 PBR 材质，未从商业游戏提取资产。[作者农场包](https://quaternius.com/packs/farmanimal.html) · [农场原包](https://opengameart.org/content/lowpoly-animated-farm-animal-pack) · [动物 Vol.2](https://opengameart.org/content/animated-animales-low-poly)

`src/camp-life.ts` 使用 Babylon `LoadAssetContainerAsync` 每种动物加载一次，`instantiateModelsToScene` 复制各个角色的骨架与动画组。当前选项 `doNotInstantiate: true` 为独立骨骼克隆；材质共享，不能把它表述为所有动物只需一次 GPU 绘制。`AnimationGroup` 管理站立、行走和飞行的播放/暂停，避免重写骨骼动画系统。[AssetContainer 官方文档](https://doc.babylonjs.com/features/featuresDeepDive/importers/assetContainers/) · [AnimationGroup 官方文档](https://doc.babylonjs.com/features/featuresDeepDive/animation/groupAnimations/)

人物采用 `src/camp-models.ts` 的简化长袍人形，依实际移动距离驱动步态。此次新建的理由是可直接复用的人形包常带现代或中世纪衣着，与本场景不相称；当前也没有获得足以支持某套精确服饰复原的证据。朴素长袍仍明确属于艺术选择，不赋予具名身份、祭司职分或经考证的服饰主张。

## 当前实际尺度与运动

| 类别 | 已配置尺寸 | 巡游/飞行速度 | 运动与依据边界 |
|---|---|---|---|
| 人物 | 身高 1.72、1.67、1.78、1.70 m | 1.00–1.35 m/s | 停留、转向、缓步；无古代身高统计主张 |
| 牛 | 静止姿态总高 1.35、1.27 m | 0.45–0.75 m/s | 总高含头部，不是肩高；不宣称确切古代品种 |
| 羊 | 总高按 0.760、0.725、0.690 m 循环 | 0.40–0.70 m/s | 小幅体型变化；不是羊群真实年龄或性别资料 |
| 飞鸟 | 静止姿态翼展 1.15 m | 水平环飞 7 m/s | 泛化飞鸟；去掉白头配色不能把 Eagle 几何变成已鉴定的西奈鸟种 |

地面以米制场景坐标移动，导入包围盒决定模型缩放，并用最低点校正落地。牛羊原 glTF 前向为 +Z，鸟为 −Z，运行代码保留 Babylon 左手坐标转换根节点，对显示子节点作不同转向修正。

鸟的环飞中心为 `(31, 0)`（X/Z），半径 17–19.75 m；水平角速度为 `7 / radius`。高度公式为 `8.2 + ordinal × 0.3 + sin(theta × 1.5) × 0.7`，因此高档全部鸟的场景 Y 理论范围为 7.5–10.4 m，可概述为约 8–10 m 高空。这里的 7 m/s 为水平速度，不把微小升降计入同一个精确值。

`src/npc-motion.ts` 采用带固定种子的停留—转向—行走状态机、障碍检查与角色间分离；角色在有限区域随机选点。完整外院作为封闭排除区，营地角色不穿过参观者院门；另避开帐篷包围盒、其他地面角色及参观者。当前小规模、平坦、有限区域的背景活动不需要引入 Recast；它并不是复杂建筑内的通用寻路系统。若将来增加跨区任务、出入口通行或大群体行为，再评估导航网格。

## 资源与性能预算

| 画质 | 人物 | 牛 | 羊 | 鸟 | 可见总数 |
|---|---:|---:|---:|---:|---:|
| 高 | 4 | 2 | 5 | 6 | 17 |
| 均衡 | 3 | 2 | 4 | 4 | 13 |
| 节能 | 2 | 1 | 3 | 3 | 9 |

动物运行 GLB 共 **664,176 字节**，牛 796、羊 612、鸟 1,532 三角形；无外部纹理或解码器请求。高档动物几何按数量约 13,844 三角形，另加人物与碰撞对象。此数不包含阴影、材质分批等额外绘制成本，不等于实际 draw call 或帧率保证。

三种动物并发加载，减少顺序等待。当前先创建高档数量，再按画质停用超出角色，因此降档减少可见渲染与活动动画，不能声称按相同比例降低已分配的资产内存。展柜模式、后台标签页和暂停营地时停止推进动作；减少动态效果偏好默认暂停。模型加载失败会保留其他可用内容并报告 `partial` 状态。

## 校验记录与剩余范围

运动模块 6 项测试覆盖：长时步进速度与区域边界、薄障碍/参观者碰撞、角色间隔、固定种子可复现与无效时间步、30/60 FPS 接近及后台恢复不跳跃、非法生成位置与外院排除。测试源为 `tests/npc-motion.spec.ts`；该项通过由本轮执行记录提供，本文未另行重复运行。

三份 GLB 的 Khronos Validator 均为 0 错误、1 个 `NODE_SKINNED_MESH_NON_ROOT` 警告。静态 GLB 回导渲染已逐个检查；本轮 Babylon 集成截图已检查人物、牛羊的落地与比例。Babylon 中已检查骨骼动作实际推进、角色位移、牛羊朝向、落地、暂停恢复及单资源故障保留其余角色；桌面 Chrome 和手机模拟回归通过。固定设备稳定帧率、真实手机及 Safari 仍未验收，不作 3A 画质或统一帧率承诺。

## GitHub 发布与可重建边界

本次发布范围为 `public/assets/npc/*.glb`、运行 manifest、`resources/web3d/npc/` 的 manifest/转换与检查脚本/说明及许可文本，以及运行代码和测试。**原 ZIP 与 `.blend` 源文件保留本机，不列为已上传 GitHub。** 是否已经推送及对应提交号、是否已上线及 URL，由最终发布记录确定。

只运行网站不需要 Blender 或原包。重建动物时，先按 [资源 manifest](../resources/web3d/npc/manifest.json) 的 `downloadUrl` 获取原包并核对：

| 原包 | SHA-256 |
|---|---|
| `farm-animals.zip` | `9ff42b7e2445eaf259e4734c08172637db92e4b59a6145909ac56d946152c39b` |
| `animals-vol2.zip` | `6d8f6789d65dbdb352ebad98a4209f26b41b384e87d81bc05e9ca76139db1248` |

从农场 ZIP 的 `Farm Animals by @Quaternius/Blends/` 提取 `Cow.blend`、`Sheep.blend`，分别保存为 `resources/web3d/npc/sources/cow.blend`、`sheep.blend`。从 Vol.2 ZIP 的 `Animal Pack Vol.2 by @Quaternius/Blends/Eagle.blend` 提取并保存为同目录 `bird.blend`。先核对 manifest 的源文件 SHA-256，再运行 [资源说明](../resources/web3d/npc/README.md) 中的 Blender 4.5.13 LTS 转换与检查命令。版本或导出器变化可能产生不同 GLB 哈希；应保留新的检查记录，不覆盖原始来源身份。
