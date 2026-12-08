# 预览部署

当前项目：AWG / seek-history（Hobby）。项目 ID：`prj_5rRW66ppZpaMPVpny9UH3uFTWnW5`。

控制台：https://vercel.com/artworldgift/seek-history

| 设置 | 值 |
|---|---|
| 仓库 | jeremiah0117/SEEK-HISTORY |
| 预览研发分支 | shittim-interactive-prototype |
| Production 分支 | main，未经审核不得发布 |
| 根目录 | 仓库根目录 |
| 框架 | Other / null |
| 构建 | npm run build |
| 输出 | dist |
| 私密环境变量 | 无；不能创建前端“密码”冒充访问保护 |
| 资源 | 4 张本地 WebP，约 1 MB；完整历史归档不发布 |
| Preview 保护 | Vercel Authentication / Standard Protection（控制台已核实开启） |

`vercel.json` 声明构建目录、noindex 和 CSP。`scripts/build-preview.cjs` 拒绝 VERCEL_ENV=production。安全边界是 Vercel 访问控制和发布白名单，不是 robots.txt、前端隐藏按钮或本地存档。

本地：运行 `npm run build` 后，双击 dist/index.html；或运行 `npm run preview` 后打开 http://localhost:4173。开发源码目录不直接作为静态站点根目录。dist 是构建产物，不提交。

云端顺序：确认控制台输出为 dist → 验证登录保护 → 连接既有 GitHub 授权 → 从研发分支创建 Preview → 检查构建、实际 URL、图片及存档 → 在回执记录真实提交与部署。不能把 main 设为试玩代码的替代分支，不能执行生产 Promote。

若 GitHub App 无访问权或 Hobby 作者验证阻止构建，应记录错误并由已授权账户完成连接；不得伪造提交作者、获取隐藏令牌或绕过保护。无需购买 Password Protection，也不创建自动化绕过密钥。

服务端多人暂未立项；未来评估 Railway 时，先明确秘密权限、房间主持、断线恢复及成本，再申请必要新增资源。

## 已核验部署

试玩：https://seek-history-86crxztmj-artworldgift.vercel.app

控制台：https://vercel.com/artworldgift/seek-history/JE3vpQBAgZgLUvGL2tQ159foZxXe

应用 Commit：`9d67501bbdaecfa3f757bed608ffec07b60a7cf6`；草稿 PR：https://github.com/jeremiah0117/SEEK-HISTORY/pull/2。已在授权浏览器完整通关，并验证刷新后恢复、四张图片加载。仅 Preview，生产域名未服务流量。首次默认部署被 pre-production 规则取消；没有临时关闭保护或发布生产。
