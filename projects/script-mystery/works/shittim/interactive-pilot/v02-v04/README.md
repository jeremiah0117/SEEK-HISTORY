# 什亭迷局 · V0.4 调查纵切片

这是 V0.2 视觉界面、V0.3 场景交互和 V0.4 推理工具的**最小可玩切片**，不是完整剧本或正式发行版。两位公开角色、一个营地、13 张事件条、主持发放的线索 1/3/4 已实现。V0.1 和视觉阅读器保留原样。

## 本地打开

下载/克隆本分支完整仓库，保持目录结构。

- 直接双击本目录 `index.html`：研发示意版，无未审图片。
- 内部团队双击 `review.html`：真实海报、肖像及营地的待审画面；不要公开发布。
- 本地审看构建：在仓库根目录执行 `npm run build:review`、`npm run preview:review`，打开 `http://127.0.0.1:4173`。
- 玩家构建：`npm run build`、`npm run preview`；同端口，运行前关闭另一预览进程。
- 无需 npm install，无运行时网络请求。使用支持 Web Crypto 和原生 dialog 的近期浏览器；完整流程已在 Chromium 实测。

## 主持辅助试玩

1. 开始调查，选择巴兰或巴勒，阅读公开开场并进入营地。
2. 打开时间线，用箭头或位置选择排列 13 个事件。玩家网页不包含正确顺序。
3. 主持按照原 V8/V5 核对结果，确认符合发放条件后，把 [第一批发放文件](../../design/interactive-pilot/v02-v04/host-release-act2-batch1.json) 单独交给玩家。
4. 玩家在“主持发放”中确认已获主持同意，再导入文件；线索正文至此才进入浏览器。
5. 点击档案热点，逐份阅读并收集 1/3/4；对照公开陈述，写笔记、记录疑问、关联已获材料。
6. “本轮小结”可记录完成、导出存档。下次使用“继续调查”或在设置中导入备份。

离线文件不提供主持身份认证。请由主持保管、按阶段交付；完整规则仍以原剧本为准。不要把本仓库原件、主持发放文件或审看图片整体复制到公开网站。

## 验证

```sh
npm test
npm run build
npm run build:review
npm run test:source
CHROMIUM_PATH=/path/to/chromium npm run test:browser
npm run check:reader
```

浏览器测试需 Python Playwright 和可用 Chromium，属于测试依赖，不进入游戏。默认使用 Playwright 的已安装 Chromium；可通过 `CHROMIUM_PATH` 指定现有可执行文件。

详情见 [执行报告](../../design/interactive-pilot/v02-v04/delivery-report.md)、[架构与权限](../../design/interactive-pilot/v02-v04/architecture.md)、[测试报告](../../design/interactive-pilot/v02-v04/test-report.md)。
