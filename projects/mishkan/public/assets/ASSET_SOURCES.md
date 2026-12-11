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

`evidence/` 内图片由 `npm run assets:fetch-evidence` 拉取并转换为 WebP。完整机器可读记录位于 `evidence/manifest.json`。

- `sinai-geography.webp` — NASA Earth Observatory / USGS，西南西奈 Landsat 8 地貌影像；NASA image-use guidelines
- `new-kingdom-basin.webp` — The Met 16.10.436，新王国铜或铜合金盆；Public Domain / Open Access
- `painted-linen.webp` — The Met 07.230.23，新王国彩绘亚麻布；Public Domain / Open Access
- `iron-age-horned-altars.webp` — Susan Ackerman / ASOR PID000023，以革伦四角石坛；CC BY-ND 4.0
- `arch-titus-menorah.webp` — Sommer and Behles / Princeton x1984-38，约 1860 年代提多拱门蛋白照片；Public Domain
- `egyptian-pectoral.webp` — The Met 16.1.3a, b，中王国金与宝石胸饰；Public Domain / Open Access
- `south-arabian-incense.webp` — The Met 49.71.2，西南阿拉伯铜香炉；Public Domain / Open Access
- `painted-wood-box.webp` — The Met 86.1 / 67.80，新王国彩绘木制沙布提箱；Public Domain / Open Access

这些图片是地貌、工艺实物或后世图像参照，不是已经发现的摩西时代会幕原物照片。页面必须同时显示年代、关系与限制，不能脱离说明单独把类比图片称作“会幕原图”。
