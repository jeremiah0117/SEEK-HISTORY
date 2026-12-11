# 会幕 Vercel 部署核查

日期：2026-12-11。本记录为代码、锁文件、npm 注册表和官方部署文档的独立只读审计；没有执行依赖安装、构建或远程部署。实际干净构建、浏览器与公开访问结果需由本轮交付记录补充。

## 已核实

- `package.json` 的两项运行依赖和六项开发依赖，与锁文件中的版本一致。逐项请求 npm 官方注册表均为 HTTP 200，版本和 `dist.integrity` 与锁文件相符：Babylon core/loaders 9.23.0、glTF Transform CLI 4.5.0、Playwright 1.62.1、gltf-validator 2.0.0-dev.3.10、Sharp 0.35.4、TypeScript 7.0.2、Vite 8.2.2。此检查验证可解析元数据，不替代完整 tarball 下载与 `npm ci`。
- 锁文件使用 npm 官方注册表地址，没有 `file:`、工作区软链接或 Git URL 依赖；包含 Linux x64 的 TypeScript、Rolldown、Sharp 和 libvips 可选平台包。不要使用 `--omit=optional`。
- 当前宿主为 Node 24.14.0 / npm 11.9.0。Vite 的 Node 条件为 `^20.19.0 || >=22.12.0`，Playwright 要求 `>=20`，Sharp 要求 `>=20.9.0`。当前 `package.json` 已设 `engines.node: 24.x`，可与 Vercel 的 24.x 选择对齐。[Vercel Node 版本](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- `npm run build` 执行 `tsc --noEmit -p tsconfig.json && vite build`，TypeScript 范围是 `src/`，构建不调用 Blender、截图工具或 Playwright。构建期需要开发依赖，不能使用 `npm ci --omit=dev`。
- 三份运行 GLB（约柜、罩棚、岩石）均无外部图片或 buffer URI。使用的扩展为 `KHR_mesh_quantization`、`EXT_texture_webp`、`EXT_mesh_gpu_instancing`，当前模型不要求 Draco 或 KTX2 解码器。
- 在 `scene.ts`、`ark-display.ts`、`content.ts`、`landscape.ts`、`materials.ts` 中识别的 23 个字面量本地资产路径均存在；动态拼接的贴图路径和生产产物仍应由浏览器网络检查覆盖。
- `src/` 和入口没有发现指向开发者本机的运行路径。经文/馆藏链接属于用户主动打开的外部资料，不是模型必需 CDN。`base: './'` 与当前根页面和 query 参数入口相容。
- 当前 `vercel.json` 已明确 Vite、`npm ci`、`npm run build`、`dist`；不需要额外 SSR、服务器或 Vercel 函数。[Vercel 构建设置](https://vercel.com/docs/builds/configure-a-build) · [Vite 静态部署](https://vite.dev/guide/static-deploy.html)

## 发布配置与必要验证

| 项目 | 设置或验收 |
|---|---|
| GitHub 项目目录 | `projects/mishkan`；Vercel Root Directory 使用该目录，不能使用仓库根或 `public` |
| 发布分支 | 以本轮经验证的分支/提交为准；确认部署详情显示的 SHA 与交付一致 |
| 安装、构建、产物 | `npm ci` → `npm run build` → `dist` |
| Node | 24.x；构建日志记录实际 `node -v` 与 `npm -v` |
| 环境变量 | 当前静态应用没有必需密钥；不为此添加不需要的数据库或 AI API 服务 |
| 浏览器路由 | 验证 `/`、`/?view=walk`、`/?view=exhibit`、`/?station=ark`；当前没有 `/ark` 等路径路由，不需要通配 SPA 重写 |
| 资源 | GLB、`.env` 环境光、纹理和资料图均为 200，内容类型正确；缺失资源不应被重写成 HTML |
| 可分享性 | 在未登录上下文打开实际分享 URL；Vercel Deployment Protection 若要求登录，应明确链接权限或采用已授权的公开部署 |
| 画面与交互 | 桌面和手机模拟显示非空场景；完整路线、资料图、展柜细节、返回原地、昼夜与画质切换可用 |
| 来源边界 | 保留狮面 T3、尺度换算与朝向等假设说明；素材授权审查独立于技术构建 |

## 非部署阻塞项与复现边界

1. `playwright.config.ts` 原先写死 macOS Chrome 路径；当前已改为 `MISHKAN_CHROME_PATH` 可覆盖，Linux 默认使用 Playwright 浏览器。Linux CI 仍须先安装 Chromium 及系统依赖，例如 `npx playwright install --with-deps chromium`。`MISHKAN_TEST_URL` 可以指定线上站点；不要在 Vercel 构建命令里启动完整浏览器套件。
2. `tools/capture-visuals.mjs` 仍固定 macOS Chrome，`tools/build-assets.sh` 与 `tools/build-ark.sh` 仍依赖本地 `.tools/Blender.app`。这些只属于制作工具，不影响静态站构建；复制工具文件并不等于 Linux 上资产再生产已经验证。
3. `tools/build-standalone-ark.mjs` 需要 `resources/web3d/standalone/` 中的模板、组件与许可，以及默认的 `output/research-2026-12-01/ark-lossless-webp.glb`。若未上传这些输入，独立离线展柜重建不是仓库已具备的能力；完整会幕网站不依赖这些文件。
4. 约柜生成脚本引用 `assets-source/references/ark-lion-user-reference.png`；继续保留源图与编辑源文件的路径和状态说明，不能把已提交运行 GLB 描述为完整可编辑资产归档。
5. 部分测试与工具从 CLI 的传递依赖引入 `@gltf-transform/core/extensions/functions`，当前 npm 锁文件包含这些包。未来更换包管理器或拆分制作工具时，应把直接使用的包列为直接开发依赖并重做干净安装。
6. 当前 `sourcemap: true` 会随静态产物发布源码映射，增加磁盘产物但通常不增加普通访客的首屏请求。可根据调试需求关闭或改为独立归档；不要把全部 `dist` 大小当作实际首屏传输量。

`npm ci` 成功、构建成功、测试成功、云端 Ready、匿名可访问是五个不同状态。只报告实际完成的状态，不以任一单项代替其余验证。
