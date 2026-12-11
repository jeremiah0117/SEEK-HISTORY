# 外部资产来源

下列扫描材质、HDRI 和环境岩石来自 [Poly Haven](https://polyhaven.com/)，按 CC0 发布。

- `hdr/goegap_1k.hdr` — Goegap HDRI
- `hdr/studio_small_09_1k.hdr` — [Studio Small 09](https://polyhaven.com/a/studio_small_09)，Sergej Majboroda，[CC0](https://polyhaven.com/license)。约柜数字展柜专用的摄影柔光箱反射。1K HDR，MD5 `d5d7eb9d26d341d6aa4d11c1a54fd97c`。
- `hdr/goegap_128.env`、`hdr/studio_small_09_128.env` 为上述 CC0 HDR 在 Babylon.js 9.23 中预滤波的实时版本。每面 128 像素，含 8 级反射粗糙度和漫反射球多项式。启动本地 Vite 开发服务后可运行 `node tools/bake-environments.mjs http://127.0.0.1:5173` 重新烘焙。
- `materials/ground/*` — Dry Ground 01
- `landscape/ground/*` — [Sandy Gravel 02](https://polyhaven.com/a/sandy_gravel_02)，Dario Barresi，CC0。步行地表使用扫描的颜色、法线与粗糙度。每次重复覆盖 2.5 米。
- `materials/linen/*` — Cotton Jersey
- `materials/hangings/rough-linen-normal.png`、`rough-linen-roughness.png` — [Rough Linen](https://polyhaven.com/a/rough_linen)，colormass 摄影、Rico Cilliers 处理，CC0。下载 [OpenGL 法线 1K](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_linen/rough_linen_nor_gl_1k.jpg)（原始 MD5 3350269a2e9c472aa406bd3cc1eaf2c8）与 [粗糙度 1K](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rough_linen/rough_linen_rough_1k.jpg)（原始 MD5 a380b24cc43cff88c39510305ebf0020），缩至 512 像素用于展览。独立纹理坐标按每次重复约 27 厘米采样，取自源站 1K 的 37.8 px/cm 数据。这是现代亚麻的表面参照。
- `materials/wood/*` — Dark Wood
- `materials/leather/*` — Brown Leather
- `models/rock_09.glb` — Rock 09，1K glTF 源资产经量化与 WebP 离线优化；运行时使用共享几何实例

`models/tabernacle_shell.glb` 是本项目自制资产，源文件为 `assets-source/tabernacle_shell.blend`。几何生成脚本位于 `tools/blender/create_tabernacle_shell.py`；外层搭接、绳桩位置等属于 T2/T3 复原，不应当作考古定论。

`materials/hangings/embroidered-screen.webp` 与 `woven-veil.webp` 为本项目织纹设计，可用 `node tools/build-drapery-materials.mjs` 重建。院门四柱依据《出埃及记》27:16，帐幕门五柱与内幔四柱分别依据 26:36–37、26:31–33。内幔采用成对的侧身翼兽纹表现所记基路伯。具体纹样、配色明度、折裥及供数字参观者通过的帘端收束均属 T3 设计。

`landscape/feiran-height.png` 与 `feiran-colour.webp` 以现代西奈费兰谷的数字高程为基础。数据由 [Mapzen Terrain Tiles / USGS](https://registry.opendata.aws/terrain-tiles/) 提供。工程的 `assets-source/landscape/SOURCES.md` 记录了坐标、四张源瓦片与校验值。背景距离与高差经过展览尺度调整。

下载规格：1K JPG/HDR。项目不在运行时调用 Poly Haven API，所有资源随项目本地分发。

## 史料与馆藏图像

2026-12-11 已逐项复核下列馆藏记录及公开使用说明。`evidence/manifest.json` 是图像下载与权利元数据的唯一清单；`npm run assets:fetch-evidence` 按清单刷新网络图片，保留已复核信息和用户设计图。技术处理为等比缩放与 WebP 转换，未以生成模型重绘。

| 本地文件 | 来源、作者与日期 | 使用依据 |
|---|---|---|
| `sinai-geography.webp` | [NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/dry-country-of-turquoise-148048/)，Lauren Dauphin；Landsat 数据 USGS；2021-03-11 | [NASA 图像使用规则](https://www.nasa.gov/nasa-brand-center/images-and-media/)，不暗示机构背书 |
| `new-kingdom-basin.webp` | [The Met 16.10.436](https://www.metmuseum.org/art/collection/search/544807)，青铜或铜合金盆，约前 1550–1458 年 | Public Domain / [The Met Open Access](https://www.metmuseum.org/hubs/open-access) |
| `painted-linen.webp` | [The Met 07.230.23](https://www.metmuseum.org/art/collection/search/549474)，新王国亚麻彩绘布，约前 1473–1458 年 | Public Domain / The Met Open Access |
| `timna-dyed-textile.webp` | [Sukenik et al. 2017, Fig. 2](https://doi.org/10.1371/journal.pone.0179014.g002)，IAA 2014–9255；照片 Clara Amit / Israel Antiquities Authority | © 2017 Sukenik et al.，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；等比缩放、WebP 转换 |
| `iron-age-horned-altars.webp` | [ASOR PID000023](https://www.asor.org/resources/photo-collection/pid000023/)，Susan Ackerman，2015 年 7 月；现代重构石坛记录 | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)；等比缩放、WebP 转换；仅限非商业使用，图像依此许可提供 |
| `arch-titus-menorah.webp` | [Princeton x1984-38](https://artmuseum.princeton.edu/art/collections/objects/15989)，Sommer and Behles，约 1860 年代蛋白照片 | 馆藏页标明 Public Domain 并提供下载 |
| `egyptian-pectoral.webp` | [The Met 16.1.3a, b](https://www.metmuseum.org/art/collection/search/544232)，约前 1887–1878 年 | Public Domain / The Met Open Access |
| `south-arabian-incense.webp` | [The Met 49.71.2](https://www.metmuseum.org/art/collection/search/324075)，西南阿拉伯铜香炉，约前一千纪中叶 | Public Domain / The Met Open Access |
| `painted-wood-box.webp` | [The Met 86.1.14 及相关俑](https://www.metmuseum.org/art/collection/search/590952)，约前 1290–1224 年；左侧为木箱，其余为沙布提俑 | Public Domain / The Met Open Access |
| `winged-sphinx.webp` | [The Met 61.197.3](https://www.metmuseum.org/art/collection/search/325346)，前 9–8 世纪翼狮身人面家具板 | Public Domain / The Met Open Access；保留为研究类比，非当前狮面造型蓝本 |
| `user-ark-lion-reference.png` | 用户指定的现代设计图 | 用户已确认可用于本项目公开展示；非开放素材许可，不据此授权第三方转载 |

**ASOR 修订：** 旧记录中的 CC BY-ND 4.0 本次未获原页支持。当前条目和照片库总页页脚均链接 CC BY-NC-SA 4.0。本轮按该许可用于非商业教育原型；不能把该照片随项目概括为 CC0、可商业复用或无限制使用。若后续商业化，应另获许可或替换该图。这里的许可仅作用于相应图像，不改变整个代码库的许可。

这些图片是地貌、工艺实物、后世图像或现代重构参照，不是已发现的摩西时代会幕原物照片。年代、关系与限制需随图展示；染织物残片的保存色与金属腐蚀外观不能直接当作新制会幕器物的原始外观。

## 院外营地 NPC · 2026-12-11

牛、羊复用 Quaternius Farm Animal Pack，鸟复用 Animal Pack Vol.2 Eagle，均为作者发布的 CC0。三份 GLB 共 664,176 字节，来源、转换哈希及验证记录见 [NPC manifest](npc/manifest.json)。人物为项目自制简化长袍角色；全部造型、数量、体型和路线均为 T3，不代表已确证的古代品种或历史人口。原 ZIP/.blend 保留本机，运行 GLB、转换脚本和许可说明纳入网页源仓库。
