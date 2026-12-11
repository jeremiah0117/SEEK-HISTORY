# 可复用的离线约柜展柜

此目录保存单器物展柜模板和固定版本的查看器。运行模型、图片和光照均可离线加载。生成物位于 `output/research-2026-12-01/ark-offline.html`，可以直接双击打开。模型采用本项目既有狮面约柜，视觉说明保留经文依据、T3 造型选择与馆藏工艺对照。

## 重建与验证

从项目根目录运行以下命令。

```bash
node tools/compare-ark-texture.mjs output/research-2026-12-01
node tools/build-standalone-ark.mjs
node resources/web3d/standalone/verify.mjs
```

也可把其他 GLB 的工程相对路径作为 `build-standalone-ark.mjs` 的第一个参数。构建器会拒绝引用外部缓冲区或纹理的模型。本次验证的扩展为 `KHR_mesh_quantization` 和 `EXT_texture_webp`，Draco、KTX2 等模型可能另需解码器，替换后应重新进行离线验证。新展品还需同步修改模板中的标题、说明、图像与复原依据。

查看器固定为 Google model-viewer 4.4.0，官方 npm 包的 SHA-512 完整性已验证，来源记录在 `vendor/provenance.json`。保留 Apache-2.0 许可证，发布 HTML 中也内嵌了该文本。模板选用查看器内置 neutral 环境光，省去单独 HDR 文件和请求。内嵌软件包含 WASM 初始化，CSP 仅为此启用 `wasm-unsafe-eval`。

构建报告 `ark-offline-size.json` 包含模型及 HTML 的 SHA-256、原始文件大小和 gzip 大小。gzip 值用于估算启用压缩的 HTTP 传输，双击时磁盘文件仍为完整 HTML。

验证脚本以新 Chrome 上下文、`file://` 和 `offline: true` 运行。检查桌面鼠标旋转/滚轮、手机模拟触摸旋转/双指缩放、复位、资料框图片、浏览器错误与 HTTP 请求。截图和报告写入同一输出目录。手机结果为模拟验证。

## 官方参考

- [model-viewer 主页与浏览器支持](https://modelviewer.dev/)
- [model-viewer 加载与压缩说明](https://modelviewer.dev/examples/loading/index.html)
- [固定 npm 版本元数据](https://registry.npmjs.org/@google/model-viewer/4.4.0)
- [源仓库与许可证](https://github.com/google/model-viewer)

此模板适合单器物分享、参考图核对和离线展柜。主会幕步行场景继续由现有 Babylon 工程提供。
