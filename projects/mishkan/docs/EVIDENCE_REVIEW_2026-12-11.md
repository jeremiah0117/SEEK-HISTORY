# 会幕公开教育原型：史料与图像复核

复核日期：2026-12-11。范围：十二站解说、图像出处、许可和下一轮制作依据；未进行希伯来语原典终审、工艺验证或完整模型尺寸验收。状态为 **经文与馆藏记录交叉核对，仍待专家审核**。

本轮直接修改 `src/content.ts`、`public/assets/evidence/manifest.json`，同步 `public/assets/ASSET_SOURCES.md` 和图像刷新脚本。旧版 `HISTORICAL_EVIDENCE.md` 顶部已加现行修订入口。代码构建通过不能替代历史审查；“T1”表示该条主张来自经文明文，不表示整件模型已经准确。

## 1. 经文明示与复原选择

| 项目 | 可作为制作约束 | 不应提升为事实的内容 | 本轮核对来源 |
|---|---|---|---|
| 约柜 | 柜体 2.5 × 1.5 × 1.5 肘；皂荚木内外包金；盖为精金；两基路伯相对并朝向盖，双翼向上遮掩 | 0.445 米/肘、盖厚、环高、长轴方位、狮面形貌、羽片数量 | [出25，KJV](https://www.biblegateway.com/passage/?search=Exodus+25&version=KJV)、[USCCB 译本及注释](https://bible.usccb.org/bible/exodus/25) |
| 板架、门帘、内幔 | 南北各20板，西侧6板及2角板；帐幕门5柱，内幔4柱；蓝紫朱红线与细麻 | 板厚、角部接合、入口怎样束开、具体图样及现代色值 | [出26](https://www.biblegateway.com/passage/?search=Exodus+26&version=KJV) |
| 外院、铜坛 | 东面院门20肘、4柱；外院100 × 50肘、高5肘；铜坛5肘见方、高3肘 | 帘布开口、坡道、炭火排列、器物间精确米距 | [出27](https://www.biblegateway.com/passage/?search=Exodus+27&version=KJV) |
| 香坛、洗濯盆 | 香坛1肘见方、高2肘，位于幔前；洗濯盆位于坛和帐幕之间 | 香烟持续时间、火光强度、洗濯盆尺寸与曲面 | [出30](https://www.biblegateway.com/passage/?search=Exodus+30&version=KJV)、[USCCB 出30](https://bible.usccb.org/bible/exodus/30) |
| 陈设方位 | 桌在北，灯台在南，香坛在幔前，约柜被幔遮蔽 | 约柜南北长轴不是本章的明文结论 | [出40](https://www.biblegateway.com/passage/?search=Exodus+40&version=KJV)、[USCCB 出40](https://bible.usccb.org/bible/exodus/40) |
| 参观方式 | 经文限制进入幔内；现代展览应说明这一点 | 游戏自由走动和约柜数字展柜不等于古代日常准入制度 | [利16:2–4](https://bible.usccb.org/bible/leviticus/16) |

使用基督教公开译本交叉核对，不把单一译本、宗派注释或现代设计图称为所有传统一致认可的复原。USCCB《出25》注释对他哈示提供材料解释的可能性，而非确定物种；现版保留争议。KJV 与其他译本对环的安装部位存在不同表述，不能由此证明环高恰为柜高23%。

## 2. 已纠正的具体问题

| 旧表述 | 本轮修正 | 可核验依据 |
|---|---|---|
| ASOR 图是有明确年代的出土四角石坛原貌 | 改为以革伦石坛的现代重构记录，摄影时间2015年7月；不虚填其精确定年/尺寸 | [ASOR PID000023](https://www.asor.org/resources/photo-collection/pid000023/) 标记对象类型为重构石坛 |
| ASOR 图片许可为 BY-ND 4.0 | 依当前原页与照片库页脚改为 BY-NC-SA 4.0，标注作者、技术处理和非商业限制 | [ASOR 照片库](https://www.asor.org/resources/photo-collection/)、[许可原文](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.en) |
| Princeton 照片清单写2005年 | 改为约1860年代，与作者 Sommer and Behles 和馆藏 x1984-38 一致 | [Princeton 原页](https://artmuseum.princeton.edu/art/collections/objects/15989) |
| 保存织物的低饱和色可校准新制会幕的原色 | 改为织物组织和染织工艺类比；考古残片保存色不决定新制品的具体色值 | [Sukenik 等2017，Fig.2](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0179014) |
| 埃及铜盆是会幕的“同时期、同区域”直接类比 | 改为有明确器物日期的古代金属器比较，补充38厘米直径、11厘米高只属于馆藏盆 | [The Met 16.10.436](https://www.metmuseum.org/art/collection/search/544807) |
| 彩绘布说明会幕的刺绣及古旧磨损 | 明确彩绘、织造和刺绣不能混同，残损不能作为新制会幕磨耗事实 | [The Met 07.230.23](https://www.metmuseum.org/art/collection/search/549474) |
| 木箱合照是“一组木箱” | 改为左侧木箱86.1.14和相关沙布提俑；箱、俑用途不混淆 | [The Met 合照与释文](https://www.metmuseum.org/art/collection/search/590952) |
| 阿拉伯香炉日期简写约前500年 | 采用馆藏措辞“约公元前一千纪中叶” | [The Met 49.71.2](https://www.metmuseum.org/art/collection/search/324075) |
| 指定狮面参考图仅限本地核对 | 按本会话用户确认记录为可供本项目公开展示；不授予第三方开放再使用许可 | 用户提供及明确授权；现代设计输入仍为T3 |

其余已核的馆藏记录包括 [胸饰16.1.3a,b](https://www.metmuseum.org/art/collection/search/544232) 和 [翼狮身人面家具板61.197.3](https://www.metmuseum.org/art/collection/search/325346)。后者仍只作研究类比，不能证明狮面或人面哪一种是约柜的历史原貌。

## 3. 公开展示的图像条件

这次部署按非商业教育原型准备。ASOR 图片可在保留署名、来源、许可链接及处理说明的条件下用于这一范围；后续商业化时须替换或另获许可。当前所核许可应以图像自己的记录为准，不与整站代码许可混同。

关于旧的 BY-ND 疑问：[CC BY-ND 4.0 第2(a)(4)节](https://creativecommons.org/licenses/by-nd/4.0/legalcode.en)允许必要的技术格式转换，这一类转换本身不构成改编。因此不能仅因转成WebP就断言违反ND。不过这里真正要纠正的是旧许可记录与现原页不一致。本轮没有据未保存的旧授权快照主张永久BY-ND使用权。

The Met 所用图像原页标记 Public Domain，其 [Open Access 政策](https://www.metmuseum.org/hubs/open-access)采用CC0公开相应图像与数据。Princeton 原页提供公版下载。Timna 图应保留 **© 2017 Sukenik et al.；照片 Clara Amit，Israel Antiquities Authority；CC BY 4.0；等比缩放及WebP转换**。NASA 地貌图保留 Lauren Dauphin 与USGS署名，见 [图像页](https://science.nasa.gov/earth/earth-observatory/dry-country-of-turquoise-148048/) 与 [NASA使用规则](https://www.nasa.gov/nasa-brand-center/images-and-media/)。

史料浏览界面应完整显示原图，不额外加饱和度/对比度滤镜，不裁掉标尺、标注或器物边缘；缩略图可与渲染场景分开处理。外链用于用户复核，非运行场景对外部服务器的依赖。

`tools/fetch-evidence-images.mjs` 改为读取已审核清单，避免再次运行时把旧许可和错误年代覆盖回来。`node tools/fetch-evidence-images.mjs --check` 可检查11项本地记录、路径和基本权利字段，不访问网络、不改图片；本轮已通过。此检查只验证记录完整性，不自动判定授权真伪。

## 4. 后续优先丰富的内容

1. **先修已知结构问题**：`src/domain/reconstruction.json` 仍列西墙板数、银座与闩为未完成缺陷。没有核验模型前不得以“完全符合经文”发布。
2. **按经文增加功能器具**：先做铜坛的收灰盆、铲、盘、肉锸与火鼎（出27:3），再做桌上器皿（出25:29）。数量、形状和尺寸未给出的部分逐项归T3；只加入能服务近距观察的少量物件。
3. **补灯台与桌的近距解释**：指向七盏灯、杏花形装饰、北桌南灯位置等可核验部分；镜头和补光不作为历史光照模拟。
4. **环境保持节制**：现代西奈地貌可提供区域环境参照，但不能确证具体营址、植被密度、岩石位置或营地人口；不靠添加大量帐篷、族徽和叙事角色制造“史实丰富度”。
5. **独立审核**：下一轮应由熟悉希伯来圣经与古代近东考古的审阅者逐条检查构造争议。经文约束、馆藏类比、神学解读、视觉选择分开签核，不用AI模型精细度代替证据强度。

尚未在本轮完成：原始希伯来术语与主要注释传统逐条对照、所有几何与经文契约的全场验收、神学专家终审、真实设备与公开站点验证。主任务已将 `reconstruction.json` 的参考图权利记录同步为用户确认的本项目公开展示范围；其他未完成标记保留。
