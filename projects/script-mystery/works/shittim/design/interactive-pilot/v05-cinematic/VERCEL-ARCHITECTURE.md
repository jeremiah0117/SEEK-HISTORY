# SEEK-HISTORY 寻见｜GitHub + Vercel 原生持续交付架构 V2.0
2026-12-10 | 执行增补规范（未实施）
适用分支：shittim-v05-cinematic
本文件与同目录 CODEX-EXECUTION.md 同时执行。图像生产、视觉标准、历史审核、原文冻结继续遵守原任务书；本文件优先规定构建、部署、环境隔离与交付架构，不降低任何审核门槛。

## 1. 真实现状及关键约束
- 权威源：https://github.com/jeremiah0117/SEEK-HISTORY；现为 public，main 为默认分支。研发源含剧透，构建白名单无法使公开 Git 源保密。建议所有者评估改私有及既有公开历史风险；本次未经授权不改可见性、不改写历史。
- V0.5 研发分支基于 V0.4 2cc9112c978c5e62ee3919923c73a1bbd1cbbf26，任务书提交 0d7d94dd3091c6888ad4ae98da98e9853368b0b5。
- 已通过 GitHub combined status 核实上述 V0.5 任务提交的 Vercel – seek-history、Vercel – seek-history-st 两检查为 success。实际部署详情链接：https://vercel.com/jeremiahstudio/seek-history/sJhDXCNX2khu3qej7CnVR6Wd4hey 与 https://vercel.com/jeremiahstudio/seek-history-st/J9HQGzS2AA4dXdZNdJu9hzGpkZ9e 。这是构建状态，尚未实测其游戏页面，且任务提交本身无新版运行代码。
- 现有根 package.json 依赖零第三方运行包，Node >=20；vercel.json framework=null、npm run build -> dist；scripts/build-slice.cjs 显式文件白名单，VERCEL_ENV=production 拒绝发布，review + VERCEL 拒绝把未审图部署到 Vercel。保留此旧版脚本及行为。
- 先核对两个已绑定项目的用途、Project ID、根目录、Build/Output、Production Branch、访问保护范围、套餐限制、域名、环境变量名称（禁止读取/输出秘密值）及最近部署。没有 dashboard/CLI 权限时，只使用 GitHub 状态、PR 机器人记录和现有回执；未知字段标未知。不得把项目名推测为已配置的正式/测试角色。
- 私密 Sites 已有含图 V0.4：https://seek-history-shittim-pilot.dyedrosemary5.chatgpt.site，保留为现有审看与回滚备用，不迁移或关闭。
- 参考官方文档：https://vercel.com/docs/git ; https://vercel.com/docs/deployment-protection ; https://vercel.com/docs/monorepos ; https://vercel.com/docs/project-configuration/project-settings ; https://vercel.com/docs/deployments/environments ; https://vercel.com/docs/deployment-checks 。开工前核实实际支持的能力；不根据计划名称猜测收费权限。

## 2. 架构决策
ADR-01：V0.5 不全量重写，不强制 Next.js/React/数据库/3D 引擎。保留已测试 deterministic engine/data/access、原生 HTML/CSS/JS、离线运行与零运行依赖；视觉层与规则/数据分离，按需引入轻量组件，新增依赖需说明收益、锁版本、许可证和测试影响。V0.5 先做画面与交互。第二部作品验证复用后，再提取共享叙事引擎与 UI kit；跨设备/多人/AI NPC 另立 ADR。
ADR-02：GitHub 是代码、内容、图片原稿与派生、资产台账、版本、任务和测试唯一权威源；Vercel 是构建、预览、托管、域名、回滚平台，不承担图片生成。生成发生于 Codex 工作区，使用已授权工具/API，完成真实图像、压缩、hash 与登记后提交。禁止在 Vercel 构建时调用收费图像模型、运行时直接暴露 API key、将生成任务绑在网页请求内。
ADR-03：同一仓库承载多作品，V0.5 维持现有目录，不搬迁旧资产或把 GitHub 根直接作为 Web 根。仅构建允许公开/审看的显式资源；后续确有第二作品时才评估 Vercel 多项目 Root Directory 或 workspaces。不要重复创建已存在的 Vercel 项目，不盲目改根目录、项目名或生产分支。
ADR-04：先建立低风险自动部署闭环。普通 preview 始终 player-safe；含候选美术的线上 review 必须是经过授权与核验的隔离环境；生产需明确发行授权并通过 gate。不能使用 robots/noindex、隐藏链接、前端密码、VERCEL_ENV=preview 或自定义变量作为真实访问控制。

## 3. 目标目录（增量实现）
```
SEEK-HISTORY/
  AGENTS.md / catalog.json
  docs/standards/                    # 品牌历史/权限标准
  shared-assets/asset-catalog.json    # 权威资产登记
  shared-assets/biblical-characters/ # 可复用角色，按时代区分
  projects/script-mystery/works/shittim/
    assets/images/                   # 作品图片原稿及 WebP 派生
    interactive-pilot/v02-v04/        # 旧版不覆盖
    interactive-pilot/v05-cinematic/ # 新版入口、UI、规则模块、公开数据
    design/interactive-pilot/v05-cinematic/
      CODEX-EXECUTION.md
      VERCEL-ARCHITECTURE.md
      baseline-report.md
      receipts/ screenshots/ delivery-report.md deployment.json
  scripts/build-slice.cjs            # 旧构建原样
  scripts/build-v05.cjs              # 新白名单构建
  scripts/serve-v05.cjs              # 本地隔离预览
  tests/                             # 旧测试 + V0.5 测试
  .github/workflows/                  # 新 CI，按实际现状复用
  package.json / vercel.json          # 明确默认安全 V0.5 构建
  dist-v05/                          # player-safe 构建产物，忽略提交
  dist-v05-review/                   # 私密本地审看产物，忽略提交
```
目录为建议，若当前有更适合的同职责文件，优先复用。根 package.json 保留旧版命令语义（尤其 npm run build、build:review、test）；新增 build:v05、build:v05:review、preview:v05、preview:v05:review、test:v05、test:v05:browser、test:v05:boundary。vercel.json 在 V0.5 分支显式改 buildCommand 为 npm run build:v05、outputDirectory 为 dist-v05（或既有 dashboard override 的等价配置，先核查），不改 main。切换前先完成新构建、CI、本地测试，确认部署仍是 player-safe。保留 V0.4 脚本和回归测试。构建产物不提交 Git，提交真实源码、需要的资产、回执和测试证据。

## 4. 环境矩阵及部署边界（强制）
|环境|构建|图像|权限|触发|
|---|---|---|---|---|
|Local player|build:v05|approved/integrated 白名单或明确示意|本机|开发与测试|
|Local art review|build:v05:review|review + approved/integrated 白名单|本机 loopback|视觉验收|
|Vercel normal Preview|build:v05|仅正式通过的素材或示意|保持现有保护|Git branch push / PR|
|Vercel isolated art review（条件性）|单独审看构建或安全预构建|候选图仅限显式白名单|已授权项目且所有可访问 URL 受保护|核验配置之后由授权操作触发|
|Production（未来）|正式发行白名单|仅获全部批准素材|用户明确许可、发行 gate 通过|指定生产分支或显式发布|
当前只保证实施前三项。普通 Preview 禁止候选图和任何秘密。V0.4 的 review + VERCEL 禁止和 production 禁止原样保留；V0.5 默认仍拒绝生产与云端 review。只有在用户明确授权线上候选图、核实专用审看项目用途、所有可能访问 URL 的真实保护（含 production/custom/alias，Standard Protection 不覆盖生产域名）、授权受众和测试通过后，才可为新版本另立受控 ADR 与构建路径。若保护范围或套餐无法核实，不开此路径；继续使用本地/已有私密 Sites。不得改为 public、关闭保护或用普通环境变量绕过拒绝。所有环境均不得包含主持答案、未发放正文/角色秘密、正确排序、原件、原始图、审看截图、catalog、源文件集合及秘钥；主持文件继续线下单独发放。现有公开源风险需单独告知。

## 5. 构建与资源策略
- 新构建脚本按 mode + asset ID 映射明确文件清单；只复制所需 HTML/CSS/JS、少量 WebP 派生、必要公开 JSON；先校验路径 containment、拒绝符号链接逃逸、实际 SHA-256、状态、类型和尺寸；默认 fail closed。输出空目录重建，manifest 按文件记录来源提交/版本、模式、资产 ID/hash/size；不要只写未经验证的 contains_secrets=false。
- player 模式仅允许 approved/integrated 且所有独立审核通过的图片；如缺则使用标注的布局示意，不把待审图自动升级。review 模式允许 review 白名单但仍禁止剧透，不将整套资产库放进静态根。前端 JS 永不预载未发放正文。
- 原始生成图保存 GitHub 对应归档，页面不加载原 PNG；使用 WebP、srcset/sizes（适合时）、宽高声明、首屏图适量优先加载、非首屏延迟加载。缓存：版本化/hash 文件名长缓存；入口/manifest 不长期固定缓存；保护环境不要用共享缓存泄露。离线工作方式继续验证，不引入不必要 CDN/外链。暂不用 Blob/CDN/实时生成，实际资产规模与流量证明需要后再评估成本和权限。
- vercel.json 继续设置 noindex（仅研发）、nosniff、Referrer-Policy；新增 CSP 等安全头前检查现有内联脚本/样式/音频/Blob 下载，避免破坏既有功能。noindex 不是保密。不要更改现有 production branch、域名或项目绑定。
- 若两个项目都自动构建，先确定分别服务哪部作品、是否真正重复；仅在用户授权和已确认根目录/用途后考虑合并或设置 ignored build；否则保留现状，不删除项目或更改设置。不要为每次文档编辑额外调用手工 deploy，默认利用 Git 自动触发；聚合同批提交减少无意义构建。

## 6. 自动化 CI/CD
1. Codex 拉取分支、检查基线，完成实际图像/代码，执行本地单测、原文核查、build、review build、浏览器 QA，修正后分批提交。
2. GitHub Actions：检查既有 workflow，增补独立 CI 工作流（PR 与 V0.5 push，避免递归和不必要任务；最小 permissions contents:read；不使用 pull_request_target 执行不受信任 PR 代码）。Node 版本对齐 package/Vercel 实际配置；测试依赖固定版本、可复现安装。旧版单测/原文/阅读器回归 + V0.5 规则/构建/边界 + Playwright Chromium 桌面平板手机。CI 不需要生产 API key、不得生成收费图片、不在公开 Actions artifacts 上传候选图截图或主持资料；公开流水线仅上传安全报告/无图示意截图。私密视觉截图按授权独立交付。
3. Vercel 通过 Git 集成自动 Preview；不要同时再配一条 CLI deploy workflow 造成重复部署。若 Git 部署未触发，检查绑定、commit author 权限、分支过滤、构建日志，记录实际问题。必要手工部署需已有授权、正确 project/team、非 production，避免暴露密钥。
4. 建立 Draft PR -> base shittim-interactive-v02-v04。检查 CI 与两个 Vercel 状态、实际部署链接及关联 commit；Ready 不等于游戏测试通过。使用已有授权会话/CLI 官方访问方式验证受保护 URL；未授权则报告登录阻塞，不要求用户提供 token 或绕过保护。测试已部署实际 HTML/资源/版本 manifest/游戏首屏及关键路径，记录真实结果。对候选图使用本地或已授权私密审看链接。
5. 人工验收：美术/历史/神学/版权 + 产品体验 + 权限/泄漏检查；通过后经用户授权才合并或发行。可建议设置 required checks/branch rules，不能擅自更改保护、批准或 merge。未批准素材不公开。
6. 交付部署回执：project/branch/commit/actual URL/deployment ID（如可读）/environment/build command/manifest hash/status/实际访问/保护范围及检查时间/未验证事项/rollback target。保留旧版私密 Sites 和旧可回滚 Vercel deployment；正式回滚需授权，不用 force-push。

## 7. 未来扩展路线（本轮不强制实施）
V0.5：静态精美交互切片，CI、自动 Preview、独立资产生产、真实测试。
V0.6：按已审规则扩充场景/十位角色/证据，先完成单人或主持辅助游戏，不改写母本。
V0.7：抽取共享 scene/dialogue/evidence/timeline/state 接口和 UI tokens，用第二作品证明复用。再决定 Vite+TypeScript 或 React；若需要服务端路由、登录、数据接口再考虑 Next.js/Vercel Functions。
V1.0：如确有线上多人、跨设备和在线主持需求，另建私有内容仓、可信服务端身份/角色/幕次授权、数据库、会话同步、审计和备份。任何秘密不进客户端 bundle；服务端验证阶段权限，不能仅依赖 localStorage、哈希或隐藏 UI。AI NPC 如采用必须服务端、限定可知事实、预算控制、离线回退。数据库/对象存储/付费服务先估算，用户批准后接入。

## 8. Codex 现在执行的顺序及验收
A. 读 CODEX-EXECUTION.md + 本文；核实真实项目和构建设置，写 baseline-report。
B. 保留 V0.4 冻结，实施 V0.5 UI 和图像真实生成/复用；不因线上审看未授权而停工。
C. 新增 player/review 白名单构建、资源 manifest、负向边界测试、CI；用实际本地 Chromium 验证后提交。
D. 切换 V0.5 分支 vercel.json 至新 player 构建，自动 Git preview；核对关联 commit 及真实访问。
E. 若已授权并证实完整保护，可另提专用 Vercel 含图审看方案；否则继续现有私密 Sites 或本地审看，不发布待审图。
F. 输出实际代码/资产/测试/截图/PR/部署链接、未做事项与人工权限需求；更新同目录 delivery-report.md、deployment.json 及 catalog/入口，保留可回滚版本。
完成定义：真实 V0.5 可运行、P0 图像任务按实际能力产出、V0.4 回归通过、player/review 安全边界可测、GitHub 已提交、Vercel 安全 Preview 真实构建状态与访问状态分别记录。仅构建成功不得称为完成视觉重构。当前文档是任务规划，不代表已实施或已上线 V0.5。
