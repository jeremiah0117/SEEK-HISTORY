# 东门远景的地貌来源

西南西奈费兰谷一带的现代数字高程提供了四方的山脊、谷地与山麓形态。取样范围为东经 33.5742–33.7500 度、北纬 28.6135–28.7677 度。场景使用压缩距离、艺术配色和示意性疏林，属于 T3 展览环境。营址位置及树木分布属于复原设定。

数据署名为 **Mapzen Terrain Tiles，全球高程数据由 U.S. Geological Survey 提供**。项目于 2026-11-18 从 AWS Open Data 下载 Terrarium 瓦片并在本地转换。参考 [数据发行说明](https://registry.opendata.aws/terrain-tiles/) 与 [来源、许可和归属](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

| 原始 PNG | SHA-256 |
|---|---|
| [12/2430/1706](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2430/1706.png) | `b9d43f4c07b0cf0fa8d0e2c55b6c27e3ffd52ebaaa1efe58030575b058e83787` |
| [12/2431/1706](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2431/1706.png) | `b71159829981d4da6fe36356a1a238d47e4e9a75eb98fefe893078447804099d` |
| [12/2430/1707](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2430/1707.png) | `7e03693f20cdb837e8f11d1c1ad3fe04c22eff4d8cbe6f1c784641f2b5035c13` |
| [12/2431/1707](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2431/1707.png) | `32dbeb18786097dcd107a92760a3498bb0d357ac12f816b55e7fceb8380dda4e` |

把原始瓦片保存在同一目录，命名为 `2430-1706.png` 等。从工程目录运行 `node assets-source/landscape/bake-relief.mjs <瓦片目录>` 可重新生成 `public/assets/landscape` 下的远景资产。脚本解码 Terrarium 高程，以东为 X、南为 Z 排列，按布景幅宽 560 米压缩地理距离，中心留出院落和营地。坡度与局部地形凹凸控制岩色。树木和叶簇采用可复现的程序绘制。

现有 [Goegap HDRI](https://polyhaven.com/a/goegap) 继续为场景提供一个现代干旱地区的日光参照。会幕建筑和约柜的米制几何独立于远景的压缩比例。

## 近景地面

近景使用 Dario Barresi 摄制的现代干燥砂砾表面。场景按约 2.5 米的原扫描幅宽铺设，保留颜色、凹凸和粗糙度三种细节。场景的日照、土色和铺设位置属于 T3 环境设计。[Poly Haven 砂砾扫描资料](https://polyhaven.com/a/sandy_gravel_02) · [CC0 授权](https://polyhaven.com/license)

| 运行时文件 | 1K 原始扫描 | 原始 MD5 |
|---|---|---|
| `ground/albedo.jpg` | [颜色](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/sandy_gravel_02/sandy_gravel_02_diff_1k.jpg) | `e8f0496f1e0e923514470171de033bf9` |
| `ground/normal.jpg` | [OpenGL 法线](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/sandy_gravel_02/sandy_gravel_02_nor_gl_1k.jpg) | `a0174cc069d02b825b546d8547b4a49a` |
| `ground/roughness.jpg` | [粗糙度](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/sandy_gravel_02/sandy_gravel_02_rough_1k.jpg) | `bbd5bd1358d0a3f7dbdee52707c126c1` |

保留原始 1024×1024 像素，在 sharp 0.35.4 中以 JPEG 4:4:4 重新压缩。依次使用质量 82、87 和 75。
