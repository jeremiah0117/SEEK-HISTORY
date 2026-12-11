# 会幕网页部署与分享

本应用是非商业教育技术预览，沿用经文／历史类比／艺术复原分层；发布不代表全部模型已通过学术审定。完整世界须由 HTTP(S) 服务运行；单文件离线约柜是另一个独立产物。

公开入口：[seek-history-mishkan.vercel.app](https://seek-history-mishkan.vercel.app/)。JeremiahStudio 项目 `seek-history-mishkan` 的 Production 环境已明确跟踪 `mishkan-web-preview`；推送该分支会触发生产构建。

## Vercel 配置

- GitHub：`jeremiah0117/SEEK-HISTORY`
- 分支：`mishkan-web-preview`（独立预览分支；不需要合并或改动剧本项目）
- Root Directory：`projects/mishkan`
- Framework：Vite
- Node：24.x（package.json 已声明）
- Install：`npm ci`；Build：`npm run build`；Output：`dist`
- 无运行时密钥、数据库或付费集成要求。仅发布 dist，不把同仓库剧本研发资料作为站点目录发布。

`vercel.json` 固化构建设置与预览 noindex 标头。noindex 是搜索引擎提示，不是访问控制；分享链接后内容可公开访问。固定名称模型/纹理在更新后重新验证缓存，避免旧资源与新代码混用。当前仅使用首页查询参数，不需要通配路径重写。

公开验收须包含未登录访问、页面实际渲染、模型/材质/图片无404，以及以下入口的刷新与返回：

- `/`：首页与参观目录。
- `/?view=walk`：从东门步行。
- `/?view=exhibit`：约柜数字展柜。
- `/?view=camp`：院外营地与活动暂停/恢复。
- `/?station=ark`：约柜导览与分项依据。

## 构建与验证

```sh
npm ci
npm run build
npm run test:contracts
npm run test:smoke
```

macOS 默认用已安装 Google Chrome；Linux CI 先 `npx playwright install --with-deps chromium`。可用 `MISHKAN_CHROME_PATH` 显式选择浏览器。远程回归可设置 `MISHKAN_TEST_URL=https://已验证的部署域名`，它不会启动本地 preview。

本地可编辑 Blender 文件和旧 output 记录不属于线上运行包；构建网站无需 Blender。`tools` 的素材制作命令另需本地 Blender、源图和相关离线候选文件，详见资产管线文档，不能把云端 build 通过等同于全素材重建通过。

## 内容与授权

- 狮面约柜按用户设计图制作，造型属于 T3，不是出土原物或经文确定形象。
- 0.445米/肘、约柜长轴及部分形制仍为工程暂定；现代地貌不等于已确认营址。
- 来源、作者、许可与图像处理记录以 `public/assets/evidence/manifest.json` 及本轮证据复核为准。ASOR 图片当前核实为 CC BY-NC-SA 4.0，只用于本次非商业教育展示；改作商业产品前须处理该资产许可。
- 不从商业游戏复制模型、纹理或音乐；参考成熟作品的展览组织和交互方式。

## 更新与回退

每批修改保留 Git 提交与验证记录，再更新预览分支。Vercel 导入后核对生产跟踪分支；不要假设默认 main 已包含应用。线上失败时先保留失败日志，再在 Vercel 将最近一次已验证部署恢复为生产版本，不强推或改写 Git 历史。
