# 秋日木屋 · 独立组件预览

当前版本：2026-10-24，分支 `codex/cabin-forest-20261024`。本分支在原网页基础上增加独立木屋组件，没有替换主网页的树屋模板。

## 启动

安装 Node.js，在仓库根目录执行：

```sh
npm install
npx vite --config vite.cabin.config.ts
```

打开 <http://127.0.0.1:5178/cabin-preview.html>。Windows 已安装依赖后也可双击根目录 `启动木屋预览.bat`，自动检测和启动后台预览服务。

GitHub 分支页面用于查看源码；本地预览需先启动服务，不能直接双击 HTML 文件。

## 当前场景

- 高架树屋、固定屋顶、16 级弯曲木梯、主承托树与 10 株外围树。
- 土地具有低丘、低洼和连续缓坡，树根、木梯与地面共享高度依据。
- 左键或单指拖动旋转时，树木反向弹性弯曲并回稳；承重区与平台固定。滚轮或双指缩放，快捷按钮切换视角与复位。
- 一只松鼠停留、跑动与小跳，一只鸟停栖、环飞与降落，造型沿用网页配色。
- 四模块滑轨可验收 0 / 0.3 / 0.6 / 1 节点。动物在森林与细节都至少为 0.6 时出现，细节为 1 时循环；不足时保留输入并提示等待。
- “森林动态”统一控制树木、落叶和动物。系统减少动态偏好优先，切出页面冻结相位。

## 验证与构建

```sh
npx tsc -b
npx vitest run src/scene/cabin/cabin.test.ts
npx vite build --config vite.cabin.config.ts
```

独立构建输出在 `dist/cabin-preview/`，入口为 `cabin-preview.html`。通过 HTTP 静态服务预览，资源使用相对路径。原网页继续使用 `npm run dev` / `npm run build`。

8 项精简规则、类型检查和独立构建已通过；浏览器检查覆盖各节点、等待恢复、动态开关、多视角与 390px 窄屏。详细结果见 [验收记录](output/cabin-preview/revision-1023/验收记录.md)，源码接口见 [组件说明](src/scene/cabin/README.md)。

截图随本分支保存。约 29 秒的 `forest-motion.gif` 是本地验收录制文件，不属于运行所需资源，未纳入源码提交；场景动画均由代码实时生成。
