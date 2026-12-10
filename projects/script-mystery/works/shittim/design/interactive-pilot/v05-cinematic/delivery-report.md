# 《什亭迷局》V0.5 电影级视觉切片

2026-12-10。P0 已实现；美术仍待审，不是完整 V8 游戏或正式发行。

## 体验与原件
旧 16:9 主视觉作为启动页与第一幕；原图未重绘。已完成角色选择、公开开场、场景热点、对话、证据档案、时间线、推理假设节点、笔记与响应式布局。剧情 data/access/engine 与 V0.4 字节相同，独立存档 namespace。主持线下发放及文件校验未改变。

## 图片
内置 image_gen.imagegen 实际生成 3 张：scenes/shittim-camp-path-v01、scenes/shittim-dialogue-tent-v01、textures/shittim-archive-surface-v01；各有 PNG 与 WebP。源图均为 1672×941，WebP 1600×900，未假称 2K。找回横版 PNG（Git blob 33e501734455cbdb44bc47a0e1089f261096cbfa）并编码 WebP；已有主海报、营地、两肖像复用。

路径在作品 assets/images 下；完整提示、哈希、尺寸、来源和偏差见 receipts/assets.json 与权威 shared-assets/asset-catalog.json。路径图 308050 bytes、横版 285434 bytes，超过 250KB 目标，保留细节并登记。主视觉冠冕/旗帜历史疑点保持待审。P2 八角色未启动，遵守 GATE-PILOT。

## 运行
```sh
npm run build:v05:review
npm run preview:v05:review
```
打开 http://127.0.0.1:4175 。安全版运行 build:v05 / preview:v05。无需安装运行依赖；浏览器测试需要 npm ci 与 npx playwright install chromium。旧 build/build:review/test 语义不变。

## 测试与截图
见 test-report.md、browser-results.json、screenshots/before 与 after。候选审看≠正式审核，禁止公开部署。

## 部署与回滚
沿用 owner-only Sites 入口；具体结果见 deployment.json。Vercel 仅自动部署安全示意，不包含未审图。旧版源码和 Sites 历史版本保留。未合并 main。
