# SEEK-HISTORY · AI Agent 接入规范

## 1. 身份与范围

SEEK-HISTORY 是品牌名（寻见），不是某一部剧本杀的名称。剧本杀是品牌旗下项目；《槐树下的毒饵：什亭迷局》是该项目第一部研发作品，并非唯一作品。以 catalog.json 的项目、作品、版本为索引，不能把不同作品混写。

## 2. 通用获取指令

> 请同步 https://github.com/jeremiah0117/SEEK-HISTORY 的 main 分支到我的本地独立目录，先读取 AGENTS.md 与 catalog.json，按需获取相应项目和作品的文件，保留目录结构与原始文件，完成后打开本地 index.html，并告诉我本地路径、版本/提交号、缺失项。只读获取，不修改远程仓库或覆盖我未提交的文件。

如本地尚无仓库且具备 Git 和文件权限，可使用 git clone；已有干净工作副本可先 git status，再 git pull --ff-only。不可覆盖未提交修改；有冲突时暂停并报告。没有 Git 时下载完整 main ZIP，解压至新的目录；不要只下载入口 HTML，否则相对链接缺失。无本地写入能力的 Agent 应提供下载入口并说明未实际保存；不得宣称已完成本地操作。私有仓库必须使用用户授权的 GitHub 登录或连接器，不索取/记录密码或令牌，不绕过权限。

## 3. 读写约定

- 读取顺序：本文件 → catalog.json → 对应项目与作品的入口 → 原始资料及研发文档。
- 原始 V8、V5 文件是基线，不自动覆盖；新稿另建版本，明确来源和状态。
- Markdown/JSON 为 AI 可读的结构化源；HTML 为本地阅读副本。不得以 HTML 摘要替代完整原件；修改源后同步更新相应 HTML 和 catalog。
- 保持相对链接、UTF-8、现有路径及文件名。新增文件优先使用稳定 ASCII ID 与短路径，中文展示名记录在标题/目录中。
- 新图片放对应作品 assets/images/，音视频同理；避免 CDN、外部字体、运行时网络请求。HTML 用原生 HTML/CSS/JS，离线打开不需要服务端；不使用 file:// 下可能受限的 fetch 或模块加载。
- 用户未授权远程写入时仅本地工作。授权后先检查分支与最新提交，优先使用单独分支/PR，避免强推、删除、改写历史。
- 输出要区分已检验内容、草案与待核实资料。经文、历史、解释、虚构沿用 S/H/I/F 标记。
- 研发文件可能含剧透；仅向授权团队成员提供。公开仓库本身不能限制玩家访问。游戏发行包与研发库分离。

## 4. 交付检查

确认本地入口存在、目录结构完整、必要文件可打开；报告实际下载方式、路径、可识别的版本/提交号、失败项及离线测试范围。更新时记录来源及变化，不虚构任何操作成功。

## 5. 数字美术资产协作

读取 shared-assets/asset-catalog.json、shared-assets/production-standard.md 及作品 design/visual-production-plan.md。素材状态必须真实，planned_path 不代表实际文件；先做 pilot 再批量制作，未经审核不标 approved 或 integrated。网络参考图未核权不得用作正式资产。原始剧本不改写；视觉版与 V9 内容版独立管理。品牌共享资产以 ID 和历史时期复用，化名及特定剧情角色不得混入其他作品。用户未授权远程写入时仅本地工作。

## 6. 方案索引

读取 docs/plans/README.md 获取已归档的品牌、协作、产品、美术和HTML方案。当前优先 V8 视觉增强，不执行 V9 剧情改写；实际制作状态以资产台账为准。

## 7. 强制历史真实性关卡

所有历史题材素材生成前须读取 docs/standards/historical-integrity.md，以及 catalog.json 中对应作品的 historical_policy 和 historical_required_read。什亭迷局使用 SH-HIST-V1.0，先读 design/history/，再读取原角色、素材提示和台账。历史规范优先于纯美术偏好；明确记录实际来源和不确定性，使用统一前缀与禁用后缀，审核前不得 approved/integrated。与原文冲突只登记，不擅自修改母本。历史审核与版权及美术审核分别完成。
