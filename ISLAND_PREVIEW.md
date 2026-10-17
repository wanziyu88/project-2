# 独立海岛预览

这个仓库包含两个清楚区分的入口：

| 版本 | 页面入口 | 场景代码 | 本地地址 |
| --- | --- | --- | --- |
| 原 GridTogether 网页 | `index.html` | `src/app/`、`src/scene/` 中的原有场景 | `http://127.0.0.1:5173/` |
| 独立海岛组件与验收页 | `island-preview.html` | `src/scene/island/` | `http://127.0.0.1:5174/island-preview.html` |

![独立海岛预览](docs/island-preview.png)

海岛目前用于单独验收，还没有插入原网页，也不会写入原网页的浏览器存档。水域、沙滩、房屋、棕榈树和细节均有 0、0.3、0.6、1 四个建设节点。完整水域包含三种鱼、海龟、章鱼、海马、螃蟹和水母；从水面开始拖动可划水，其他起点可旋转。

## 在本地运行

安装 Node.js 后，在仓库根目录运行 `npm install`。Windows 可以双击 `启动海岛预览.bat`，或运行：

```bash
npx vite --config vite.island.config.ts
```

浏览器打开 `http://127.0.0.1:5174/island-preview.html`。本地服务需要保持运行；电脑重启、休眠后若访问失败，请重新启动上述命令。原网页仍使用根目录的 `启动网页.bat` 和 5173 端口。

## 检查与构建

```bash
npm test -- src
npm run build
npx vite build --config vite.island.config.ts
```

海岛独立构建输出到 `dist/island-preview/`。运行原网页的构建命令时可能清理 `dist/`，部署海岛前请重新执行海岛构建。GitHub 仓库页面用于查看源码和截图；仓库文件链接本身不是可交互的网页托管地址。

组件的接入接口和详细操作见 [`src/scene/island/README.md`](src/scene/island/README.md)。
