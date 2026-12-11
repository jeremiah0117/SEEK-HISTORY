import { SANCTUARY, toScene } from "./domain/geometry-contract";
export { CUBIT } from "./domain/geometry-contract";

export type EvidenceTier = "t1" | "t2" | "t3";

export interface Verse {
  ref: string;
  text: string;
  tier: EvidenceTier;
}

export type HistoricalReferenceKind = "landscape" | "period-parallel" | "later-comparison" | "design-reference";

export interface RelatedHistoricalReference {
  image: string;
  title: string;
  date: string;
  repository: string;
  relation: string;
  caution: string;
  sourceUrl: string;
  license: string;
}

export interface HistoricalReference {
  image: string;
  title: string;
  date: string;
  repository: string;
  kind: HistoricalReferenceKind;
  kindLabel: string;
  relation: string;
  caution: string;
  sourceUrl: string;
  license: string;
  related?: RelatedHistoricalReference;
}

export interface Station {
  key: string;
  name: string;
  shortName: string;
  description: string;
  position: [number, number, number];
  camera: [number, number, number];
  target: [number, number, number];
  verse: Verse;
  note: string;
  historical: HistoricalReference;
  interior?: boolean;
}

export const STATIONS: Station[] = [
  {
    key: "courtyard",
    name: "外院与帷子",
    shortName: "外院",
    description: "百肘长、五十肘宽的细麻帷子围成外院，界定营地中由日常空间进入圣域的第一重边界。",
    position: [0, 2.7, -11.1],
    camera: [14, 10, -25],
    target: [0, 1.1, -8],
    verse: { ref: "出埃及记 27:18", text: "院子要长一百肘，宽五十肘，高五肘。帷子要用捻的细麻。", tier: "t1" },
    note: "本版暂取 1 肘 = 0.445 米统一工程尺度；经文只给肘数，米值仍待度量衡专题复核。经文没有提供院墙附近岩石的分布；近区开阔、远处山脊与散石是展示布置，不是营址考古结论。",
    historical: {
      image: "./assets/evidence/sinai-geography.webp",
      title: "西南西奈：山地与沙漠交界",
      date: "Landsat 8 · 2021-03-11",
      repository: "NASA Earth Observatory / USGS",
      kind: "landscape",
      kindLabel: "地貌参照",
      relation: "卫星影像呈现了西南西奈的干旱山地、谷地和 El Ramla 沙漠。场景的远山另取现代费兰谷的高程数据，缩小后围合院外视野，供观众观察区域地貌。",
      caution: "出埃及路线和西奈山位置没有形成考古定论；这张现代地貌影像不是会幕营址照片。",
      sourceUrl: "https://earthobservatory.nasa.gov/images/148048/dry-country-of-turquoise",
      license: "NASA/USGS image-use guidelines",
    },
  },
  {
    key: "gate",
    name: "东面院门",
    shortName: "院门",
    description: "东侧二十肘的门洞悬挂蓝、紫、朱红三色织物。它既是入口，也是完整叙事动线的起点。",
    position: [22.25, 2.7, 0],
    camera: [31, 5.5, 10],
    target: [21, 1.4, 0],
    verse: { ref: "出埃及记 27:16", text: "院子的门当有帘子，长二十肘，要拿蓝色、紫色、朱红色线和捻的细麻织成。", tier: "t1" },
    note: "经文明确给出二十肘、四色纱线和四柱；中央把帘子束开以便导览、刺绣几何和确切色相属于 T2/T3，未声称是原图。",
    historical: {
      image: "./assets/evidence/timna-dyed-textile.webp",
      title: "亭纳出土红蓝条带染色织物",
      date: "南黎凡特 · 前 11–10 世纪",
      repository: "Israel Antiquities Authority / PLOS ONE",
      kind: "period-parallel",
      kindLabel: "区域染织类比",
      relation: "实物保存红、蓝色带和古代纤维的低饱和状态，约束模型避免现代塑料般的纯 RGB 条块；院门的四色与四柱仍直接服从《出埃及记》27:16。",
      caution: "这件织物年代较晚且为羊毛，不是细麻会幕残片，也不能确定 tekhelet、argaman 与朱红纱的唯一现代色值。",
      sourceUrl: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0179014",
      license: "CC BY 4.0 · Sukenik et al. / IAA",
    },
  },
  {
    key: "altar",
    name: "铜祭坛",
    shortName: "祭坛",
    description: "皂荚木包铜，四角与坛接连成角。它位于入口与帐幕之间，是进入会幕空间后首先面对的器物。",
    position: [5.2, 2.2, 0],
    camera: [12, 4.3, 7.5],
    target: [5.2, 1.2, 0],
    verse: { ref: "出埃及记 27:1–2", text: "坛要四方的，长五肘，宽五肘，高三肘；在坛的四拐角上做四个角，用铜把坛包裹。", tier: "t1" },
    note: "坡道、炭火分布和表面锻造痕迹是为了说明功能而作的 T2 复原，会幕经文没有给出完整结构图。",
    historical: {
      image: "./assets/evidence/iron-age-horned-altars.webp",
      title: "以革伦出土的四角石坛",
      date: "铁器时代 · 约前 1200–550 年",
      repository: "ASOR Photo Collection · PID000023",
      kind: "later-comparison",
      kindLabel: "后期四角坛类比",
      relation: "这些较晚的以色列地区石坛保存了四角向上突起的实体形式，可帮助判断“角与坛接连”的结构逻辑。",
      caution: "实物年代较晚、尺寸更小且材质为石，不能据此复制会幕的皂荚木包铜祭坛。",
      sourceUrl: "https://www.asor.org/resources/photo-collection/pid000023/",
      license: "CC BY-ND 4.0 · Susan Ackerman / ASOR",
    },
  },
  {
    key: "laver",
    name: "铜洗濯盆",
    shortName: "洗濯盆",
    description: "洗濯盆位于祭坛和帐幕之间，盛水供祭司进入帐幕或就近祭坛前洗手洗脚。",
    position: [0.2, 1.5, 0],
    camera: [5.6, 3.2, 5.6],
    target: [0.2, 0.8, 0],
    verse: { ref: "出埃及记 30:18", text: "你要用铜做洗濯盆和盆座，以便洗濯；要将盆放在会幕和坛的中间。", tier: "t1" },
    note: "圣经没有记载盆的尺寸与曲面造型；本模型保留材质、位置和用途，具体器形属于 T3 艺术演绎。",
    historical: {
      image: "./assets/evidence/new-kingdom-basin.webp",
      title: "新王国铜或铜合金盆",
      date: "埃及第十八王朝 · 约前 1550–1458 年",
      repository: "The Metropolitan Museum of Art · 16.10.436",
      kind: "period-parallel",
      kindLabel: "同时期金属器类比",
      relation: "这件浅腹铜盆为同区域、相近历史时段的金属容器，模型据其宽口、浅腹与锤打金属视觉重新校正盆体比例。",
      caution: "没有证据证明它与会幕有关；经文也未给洗濯盆尺寸、把手或确切轮廓。",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/544807",
      license: "Public Domain · The Met Open Access",
    },
  },
  {
    key: "tent-door",
    name: "帐幕门帘",
    shortName: "门帘",
    description: "五根包金皂荚木柱悬挂蓝、紫、朱红与细麻织成的门帘，区分外院与圣所。",
    position: [-6.7, 3.1, 0],
    camera: [-0.8, 4.2, 6.8],
    target: [-7.2, 2.1, 0],
    verse: { ref: "出埃及记 26:36–37", text: "要用绣花的手工织帐幕的门帘；用皂荚木为帘子做五根柱子，用金子包裹。", tier: "t1" },
    note: "《出埃及记》26:36–37 记载了门帘的用料、五根包金皂荚木柱与青铜座（T1）。模型将帘布束在中央柱旁，留出一人通行的开口。收束方式、开口宽度和几何刺绣均为展览设计（T3）。",
    historical: {
      image: "./assets/evidence/timna-dyed-textile.webp",
      title: "亭纳出土红蓝条带染色织物",
      date: "南黎凡特 · 前 11–10 世纪",
      repository: "Israel Antiquities Authority / PLOS ONE",
      kind: "period-parallel",
      kindLabel: "区域染织类比",
      relation: "红蓝条带、纤维与染料保存状态用来校准织物的粗糙度和低饱和色相；帐幕入口仍按经文使用五根包金皂荚木柱和青铜座。",
      caution: "它比叙事设定晚，材质也为羊毛；不代表帐幕门帘原图或唯一配色方案。",
      sourceUrl: "https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0179014",
      license: "CC BY 4.0 · Sukenik et al. / IAA",
    },
    interior: true,
  },
  {
    key: "menorah",
    name: "金灯台",
    shortName: "灯台",
    description: "精金锤出的七枝灯台置于圣所南侧。七盏灯形成室内最重要的暖色动态光源。",
    position: [-11.1, 1.8, 1.3],
    camera: [-8.0, 2.6, 3.8],
    target: [-11.1, 1.2, 1.3],
    verse: { ref: "出埃及记 25:31、37", text: "要用精金做一个灯台……要做灯台的七个灯盏，使灯光对照。", tier: "t1" },
    note: "经文未给灯台总高与枝干精确曲率；本模型参考功能和锤揲金工逻辑作 T2 几何近似。",
    historical: {
      image: "./assets/evidence/arch-titus-menorah.webp",
      title: "提多拱门的圣殿器物浮雕",
      date: "浮雕约公元 81 年 · 照片约 1860 年代",
      repository: "Princeton University Art Museum · x1984-38",
      kind: "later-comparison",
      kindLabel: "后世圣殿图像",
      relation: "浮雕保留第二圣殿七枝灯台最著名的古代图像。模型参考其枝干汇聚与整体重量感，但装饰杯、球、花仍以《出埃及记》为首要依据。",
      caution: "它比会幕叙事晚一千年以上，属于第二圣殿图像，不能当作摩西时代灯台的原图。",
      sourceUrl: "https://artmuseum.princeton.edu/art/collections/objects/15989",
      license: "Public Domain · Princeton University Art Museum",
    },
    interior: true,
  },
  {
    key: "table",
    name: "陈设饼桌",
    shortName: "陈设饼",
    description: "皂荚木包金的桌置于圣所北侧，桌上摆放十二个饼，构成与灯台相对的空间关系。",
    position: [-11.1, 1.3, -1.35],
    camera: [-8.0, 2.5, -3.8],
    target: [-11.1, 1.0, -1.35],
    verse: { ref: "利未记 24:6", text: "要把饼摆在桌子上，在耶和华面前摆成两行，每行六个。", tier: "t1" },
    note: "十二饼按“两行、每行六个”表现；“行”是否意味着横排或摞叠，历代复原并不一致。",
    historical: {
      image: "./assets/evidence/arch-titus-menorah.webp",
      title: "提多拱门的圣殿战利品浮雕",
      date: "浮雕约公元 81 年 · 照片约 1860 年代",
      repository: "Princeton University Art Museum · x1984-38",
      kind: "later-comparison",
      kindLabel: "后世圣殿图像",
      relation: "浮雕记录罗马凯旋队伍搬运第二圣殿器物，是古代人如何呈现圣殿陈设的后世视觉证据。",
      caution: "浮雕不是会幕陈设饼桌的同时期图像；本桌的长宽高与十二饼排列仍以经文为主。",
      sourceUrl: "https://artmuseum.princeton.edu/art/collections/objects/15989",
      license: "Public Domain · Princeton University Art Museum",
    },
    interior: true,
  },
  {
    key: "incense",
    name: "金香坛",
    shortName: "香坛",
    description: "金香坛置于幔子前，香烟在狭长圣所中上升，成为空间纵深与仪式节奏的视觉中心。",
    position: toScene([SANCTUARY.incenseX, 0, 1.45]),
    camera: [-11.8, 2.5, 3.4],
    target: toScene([SANCTUARY.incenseX, 0, 1.0]),
    verse: { ref: "出埃及记 30:1、6", text: "要用皂荚木做一座烧香的坛……把坛放在法柜前的幔子外。", tier: "t1" },
    note: "香烟形态、火光强度与坛面器具没有完整尺寸依据，属于帮助辨识功能的 T2 复原。",
    historical: {
      image: "./assets/evidence/south-arabian-incense.webp",
      title: "西南阿拉伯铜香炉",
      date: "约前 500 年",
      repository: "The Metropolitan Museum of Art · 49.71.2",
      kind: "later-comparison",
      kindLabel: "后期区域功能类比",
      relation: "后期阿拉伯香炉证明宗教空间中以金属容器承载焚香的区域传统；场景仅借鉴烟尘、余烬和受热金属的表现。",
      caution: "它年代晚、形制与材质都不同，不是金香坛的造型蓝本。",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/324075",
      license: "Public Domain · The Met Open Access",
    },
    interior: true,
  },
  {
    key: "veil",
    name: "至圣所幔子",
    shortName: "幔子",
    description: "绣有基路伯的幔子垂于钩下，将圣所和至圣所隔开，是会幕中最关键的空间分界。",
    position: toScene([SANCTUARY.veilX, 0, 2.8]),
    camera: [-12.3, 3.2, 4.1],
    target: toScene([SANCTUARY.veilX, 0, 2.1]),
    verse: { ref: "出埃及记 26:31、33", text: "要织幔子，并用巧匠的手工绣上基路伯；这幔子要将圣所和至圣所隔开。", tier: "t1" },
    note: "《出埃及记》26:31–33 记载了蓝色、紫色、朱红色线、细麻、基路伯纹样，以及四根包金皂荚木柱和银座（T1）。模型把基路伯织成成对的侧身翼兽。翼兽形貌、排列、折裥和具体色调均为艺术复原（T3）。",
    historical: {
      image: "./assets/evidence/painted-linen.webp",
      title: "献给哈索尔的彩绘亚麻布",
      date: "埃及新王国 · 约前 1473–1458 年",
      repository: "The Metropolitan Museum of Art · 07.230.23",
      kind: "period-parallel",
      kindLabel: "同时期织物类比",
      relation: "实物呈现新王国时期亚麻基底上复杂图像与色彩的保存状态，为幔子的材料质感提供边界条件。",
      caution: "经文没有说明基路伯容貌；埃及织物的宗教图像没有被移植为会幕图案。",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/549474",
      license: "Public Domain · The Met Open Access",
    },
    interior: true,
  },
  {
    key: "ark",
    name: "约柜与施恩座",
    shortName: "约柜",
    description: "约柜置于至圣所。皂荚木内外包金，施恩座与两基路伯共同构成动线的终点。",
    position: toScene([SANCTUARY.arkCenterX, 0, 1.4]),
    camera: toScene([SANCTUARY.arkCenterX + 4, 0, 2.45]),
    target: toScene([SANCTUARY.arkCenterX, 0, 1.05]),
    verse: { ref: "出埃及记 25:10–11、22", text: "要用皂荚木做一柜，里外包上精金……我要从施恩座上二基路伯中间和你说话。", tier: "t1" },
    note: "本版依用户指定图制作狮面胸像与层叠羽翼，不采用人面或鹰首；这是 T3 视觉方案，不是经文对基路伯面容的规定。下列条目将经文明文、设计选择与未完成部分分开列出；T1 说明来源性质，不表示模型整件已验收。",
    historical: {
      image: "./assets/evidence/user-ark-lion-reference.png",
      title: "用户指定的狮面约柜设计参考",
      date: "用户提供 · 2026-09-11",
      repository: "本项目视觉设计输入",
      kind: "design-reference",
      kindLabel: "T3 用户设计参考 · 非出土原像",
      relation: "本版按图制作短宽口鼻、圆耳和厚鬃毛的狮面胸像、向内上方拱起的层叠羽翼，以及低位四环与双杠。箱体肘数仍以《出埃及记》25:10 为依据，图中未规定的厚度和装配细节另作工程选值。",
      caution: "这是用户指定的设计图，不是约柜实物照片或古代史料。图中“Biblical Reconstruction”等标题不能代替考证；经文未指定这里的基路伯为狮面，不采用人面或鹰首是本次设计要求。",
      sourceUrl: "./assets/evidence/user-ark-lion-reference.png",
      license: "用户提供 · 原作者与授权范围未核实，仅用于本项目本地设计核对",
      related: {
        image: "./assets/evidence/painted-wood-box.webp",
        title: "森尼杰姆家族彩绘木制沙布提箱",
        date: "埃及新王国 · 约前 1290–1224 年",
        repository: "The Metropolitan Museum of Art · 86.1 / 67.80",
        relation: "这组木箱提供晚青铜时代埃及箱体和表面处理的工艺背景。新版资产分别建出木芯、内外金层与盖体，供结构查看；这种几何分层不等于木工接合或锻造工艺已经验证。",
        caution: "用途和图像均与约柜无关，不能据此推定施恩座、基路伯或柜体细部。",
        sourceUrl: "https://www.metmuseum.org/art/collection/search/590952",
        license: "Public Domain · The Met Open Access",
      },
    },
    interior: true,
  },
  {
    key: "coverings",
    name: "四重罩棚",
    shortName: "罩棚",
    description: "细麻内幔、山羊毛罩棚、染红公羊皮与外层他哈示皮叠合，形成会幕从内而外的材质层次。",
    position: [-13.3, 5.1, 0],
    camera: [-8, 9.5, 9.5],
    target: [-13.3, 3.7, 0],
    verse: { ref: "出埃及记 26:1、7、14", text: "用细麻幔子作帐幕；用山羊毛作罩棚；又用染红公羊皮和他哈示皮作顶盖。", tier: "t1" },
    note: "各层搭接方式与“他哈示皮”的物种、色泽存在争议。外层风化皮革只是辨识性的 T2/T3 复原。",
    historical: {
      image: "./assets/evidence/painted-linen.webp",
      title: "献给哈索尔的彩绘亚麻布",
      date: "埃及新王国 · 约前 1473–1458 年",
      repository: "The Metropolitan Museum of Art · 07.230.23",
      kind: "period-parallel",
      kindLabel: "同时期织物类比",
      relation: "保存实物让模型能够把内层亚麻表现为有纤维、颜料与磨耗的材料，而非现代塑料般平滑的白布。",
      caution: "这件织物不说明山羊毛、公羊皮或“他哈示皮”的确切外观，四层搭接仍含推断。",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/549474",
      license: "Public Domain · The Met Open Access",
    },
  },
  {
    key: "priest",
    name: "祭司与圣衣",
    shortName: "祭司",
    description: "圣衣以蓝、紫、朱红、金线与细麻形成会幕材质系统在人身上的呼应；人物用于提供真实尺度参照。",
    position: [-4.5, 1.8, 3.1],
    camera: [0.2, 2.8, 7.0],
    target: [-4.5, 1.25, 3.1],
    verse: { ref: "出埃及记 28:2", text: "你要给你哥哥亚伦做圣衣，为荣耀，为华美。", tier: "t1" },
    note: "人物面容、体型、姿态和胸牌宝石颜色均为艺术演绎，不主张为确定的历史肖像。",
    historical: {
      image: "./assets/evidence/egyptian-pectoral.webp",
      title: "西塔托里乌涅特胸饰与项链",
      date: "埃及中王国 · 约前 1887–1878 年",
      repository: "The Metropolitan Museum of Art · 16.1.3a, b",
      kind: "period-parallel",
      kindLabel: "埃及金工传统类比",
      relation: "金、红玉髓、青金石、绿松石等镶嵌展示了埃及金工体系对多色宝石的处理能力；模型据经文改成四行三列十二颗石。",
      caution: "它年代更早、属于埃及王室首饰，不是亚伦胸牌；只能说明工艺可能性，不能复制其图像。",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/544232",
      license: "Public Domain · The Met Open Access",
    },
  },
];

export const TIER_LABEL: Record<EvidenceTier, string> = {
  t1: "T1 经文明文",
  t2: "T2 合理推断",
  t3: "T3 艺术演绎",
};
