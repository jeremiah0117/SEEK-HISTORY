# SEEK-HISTORY · 寻见

**品牌级数字资产中心与跨 AI Agent 共享研发基地。**

SEEK-HISTORY 是品牌；剧本杀是旗下一个项目；《槐树下的毒饵：什亭迷局》是该项目第一部研发作品。后续可继续建立其他剧本和独立项目。

## 本轮交互研发 · 2026-12-09

[交付报告](projects/script-mystery/works/shittim/design/interactive-pilot/v02-v04/delivery-report.md) · [运行截图与入口](projects/script-mystery/works/shittim/design/interactive-pilot/v02-v04/index.html) · [试玩说明](projects/script-mystery/works/shittim/interactive-pilot/v02-v04/README.md) · [Draft PR #4](https://github.com/jeremiah0117/SEEK-HISTORY/pull/4)。

研发分支 `shittim-interactive-v02-v04` 已实现并测试一个营地、两位角色、13 张排序条和主持发放的三线索。正式美术仍待审核，完整 V8 游戏尚未完成。需要本轮成果请下载该研发分支，main 不包含本次升级。

## 本地浏览与同步

- [打开品牌 HTML 入口（下载后本地双击 index.html）](index.html)
- [下载 main 分支完整 ZIP](https://github.com/jeremiah0117/SEEK-HISTORY/archive/refs/heads/main.zip)
- [AI Agent 接入规范](AGENTS.md) · [机器可读目录](catalog.json) · [仓库架构](docs/repository-architecture.md)

```sh
git clone https://github.com/jeremiah0117/SEEK-HISTORY.git
```

下载并解压整个目录，再双击 index.html。已有本地 Git 副本先确认工作区干净再快进更新。GitHub 网页通常显示 HTML 源文件，离线页面应在本地浏览器打开。

## 方案、建议与规划

- [全部方案总索引](docs/plans/README.md) · [AI 协作工作流](docs/plans/ai-collaboration.md)

## 历史真实性规范（素材制作必读）

- [品牌历史考据总则](docs/standards/historical-integrity.md) · [什亭历史世界观](projects/script-mystery/works/shittim/design/history/world-bible.md) · [历史美术约束](projects/script-mystery/works/shittim/design/history/visual-constraints.md) · [历史来源](projects/script-mystery/works/shittim/design/history/source-register.md) · [审核关卡](projects/script-mystery/works/shittim/design/history/review-gate.md)

## 品牌共享美术资产

- [数字美术资产中心](shared-assets/index.html) · [资产生产标准](shared-assets/production-standard.md) · [统一资产台账](shared-assets/asset-catalog.json)
- [什亭迷局 V8 视觉增强执行方案](projects/script-mystery/works/shittim/design/visual-production-plan.md)：首批17张计划，先制作4张样板；已有十个候选原图/派生文件入库，正式批准数为零；原文保持不变。

## 品牌项目

| 项目 | 作品 | 状态 |
|---|---|---|
| [剧本杀](projects/script-mystery/index.html) | [槐树下的毒饵：什亭迷局](projects/script-mystery/works/shittim/index.html) | 第一部研发作品；V8 基线，V9 方案 |

剧本杀项目创作理念：以圣经为根基，以故事为载体，以游戏为方法，以思考为目的。

## 什亭迷局研发资料（含剧透）

- [V8 产品评审](docs/shittim/V8-product-review.md)
- [V9 研发执行方案](docs/shittim/V9-development-plan.md)
- [原始22份文件清单](docs/shittim/source-inventory.md)
- [原始资料目录](%E6%A7%90%E6%A0%91%E4%B8%8B%E7%9A%84%20%E6%AF%92%E9%A5%B5%EF%BC%9A%E4%BB%80%E4%BA%AD%E8%BF%B7%E5%B1%80/)

原始文件保留现有路径，V9 尚未完成改稿和实测。机器目录记录每份原始文件路径、大小与 Git blob SHA。原 RAR 容器未入库。

## 权限与保密

当前仓库为公开仓库，含完整剧透和未发行研发内容。建议仓库所有者改为私有并按团队授权；公开分享与玩家发行包应另行管理。本文未授予额外版权许可。

## 私密试玩已上线

[打开《什亭迷局》含图测试版](https://seek-history-shittim-pilot.dyedrosemary5.chatgpt.site)。仅当前所有者账号可访问，包含主海报、巴兰/巴勒肖像及营地宽景候选。正式美术仍待审核；主持按原规则另行发放阶段文件。网站未包含原件、角色秘密、未发放线索正文或答案。

部署于 2026-12-09，2026-12-10 复核仍为 owner-only。详见 [部署回执](projects/script-mystery/works/shittim/design/interactive-pilot/v02-v04/private-site-deployment.json)。本次没有修改游戏代码或合并 main。
