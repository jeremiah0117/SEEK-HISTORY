# SEEK-HISTORY 品牌共享基地 · 仓库架构

状态：第一阶段基础架构；后续设计为提案。

## 层级
品牌 SEEK-HISTORY → 项目（剧本杀及未来项目）→ 作品（什亭迷局是第一部）→ 版本 → 资源。品牌级规范和项目级资料不可与单一作品混淆。

## 当前目录与扩展方向

```text
/
  README.md                       品牌说明与下载入口
  AGENTS.md                       跨 Agent 接入规范
  catalog.json                    机器可读项目/作品目录
  index.html                      本地品牌入口
  projects/
    script-mystery/
      index.html                  项目入口
      works/
        shittim/
          index.html              作品入口
          review-v8.html          评审离线副本
          plan-v9.html            研发计划离线副本
          assets/README.md        资源规则（图片等后续加入）
  docs/
    repository-architecture.md
    shittim/                      现有研发文档与清单
  槐树下的 毒饵：什亭迷局/        原始22份文件，保留路径
```

未来新增项目：projects/<project-id>/；新增作品：projects/<project-id>/works/<work-id>/。每个作品独立建立 versions/、assets/images/、assets/audio/、assets/video/、tests/、releases/ 等有实际内容的目录，不为未立项作品创建虚假资料。新增研发文档可在对应作品下设 docs/。现有 docs/shittim 与原件保持原路径，避免破坏旧链接。迁移必须单独评审并全量验证。

## 三种内容形态

| 形态 | 用途 |
|---|---|
| DOCX/原始 HTML 等 | 不变的原始基线 |
| Markdown/JSON | AI 读取、版本比较、维护和机器目录 |
| 静态 HTML | 团队本地浏览、打印、逐步增加交互 |

保持 UTF-8、相对路径、原生 HTML/CSS/JS，无运行时 CDN；图片采用本地 WebP/JPEG/PNG，避免大图内嵌 base64。需要可移植单文件时另生成独立快照，但共享库默认是完整目录包。不能保证各第三方 Agent 支持同样的 Git 或本地权限；通用指令是工作约定而非 API 兼容承诺。

HTML 不使用 fetch 读取本地 JSON、不依赖服务端或框架，目录由更新时生成。当前两份研发 Markdown 已有静态 HTML 阅读副本；十份角色 HTML 保留原件；两份主持/线索 DOCX 尚未转换，后续逐份转换并核对文本、表格与排版。

## 迭代方式
1. 补齐文档 HTML 转换、离线兼容性测试（Windows/macOS Chrome/Edge/Safari）。
2. 建立品牌设计规范、统一组件与图片版权/来源记录；后续导入图片。
3. 增加原生折叠、标签、目录过滤、角色导航等无网络交互；交互不应作为权限系统。
4. 建立自动生成目录和 HTML 的脚本、链接检查与版本发布流程；有需要再用 GitHub Actions。
5. 拆分内部研发与玩家发行包；必要时使用私有仓库或经授权的下载机制，避免公开剧透。

## 维护与同步
GitHub main 是资料权威源；每次同步记录提交号；无 Git 使用 ZIP 独立快照。现有文件不可擅自覆盖，新增源内容和生成的 HTML 同次提交，更新 catalog.json。GitHub 只存资料而非实时同步各 Agent 的记忆。避免将个人数据、凭据、私人信仰反馈或未授权素材纳入共享库。

## 品牌共享美术资产中心（V0.1）

shared-assets/index.html 为离线中心入口，asset-catalog.json 为唯一资产台账，production-standard.md 定义生产、版权和验收。各作品 design/ 维护艺术方向及执行计划、assets/manifest.json 只索引全局资产ID；后续 visual-v1/ 独立呈现视觉增强版，不改原始文本。当前什亭迷局17张首批素材均为计划，先制作4张视觉样板。静态看板更新时应与台账同步。
