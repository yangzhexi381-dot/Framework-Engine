# Framework Engine 在线部署

[公开试玩入口](https://yangzhexi381-dot.github.io/framework-engine-demo/) 转到 [Framework Engine GitHub Pages](https://yangzhexi381-dot.github.io/Framework-Engine/)，两处地址访问同一个发布版本。主仓库维护试玩首页、内容和发布流程。演示仓库维护已有网址的跳转。

## 发布与本地检查

1. 用 Node.js 22 或更新版本运行 `npm ci`、`npm run check`、`npm test` 和 `npm run build:static`。
2. 在项目目录运行 `python3 -m http.server 8000 --directory dist` 并访问 <http://127.0.0.1:8000/>。试玩首页按需打开各应用，FE 示例仍位于 `examples/`。
3. 合并至 `main` 后，GitHub Actions 运行 Node、CF 集成和浏览器验收。全部通过后将 `dist/` 上传并发布到 GitHub Pages。检查失败时继续提供最近一次成功部署的版本。

## 验收与存档

浏览器测试使用 Android 手机仿真、触控平板视口和桌面视口。新增试玩覆盖《无条件内鬼》的新游戏和刷新恢复，以及结构化学实验室的量子数、能量与节点联动。原有 Daniell 电池和「灯塔值守」仍验证状态、刷新、选择和 JSON 导入导出。

两个 GitHub Pages 地址共享浏览器存储来源。以前用同一浏览器打开试玩链接保存的进度仍可访问。开发地址和其他设备有各自的存储空间，支持 JSON 的示例可手动导入存档以转移进度。

## 首页与虚拟世界

首页源码位于 `playground/index.html`，`/examples/` 保留原有引擎演示入口。Chemistry Framework 和 CF Literature 使用原有线上地址，文献库和存档沿用原站浏览器数据。

`site/studio/` 收录 Worlds Between Studio v0.2 的可部署浏览器产物和这两个作品的原始离线版本。工作室在原有的世界库基础上增加返回 FE 首页的链接，并读取 `?world=last-summer` 或 `?world=two-seventeen`，调用原有的场景加载方法直达对应世界。更新工作室时，在 Worlds Between Studio 的源码目录应用 `integrations/worlds/studio-portal.patch`，再运行工作室的 `npm run build`，用它的 `dist/` 替换此目录。两张封面取自实际场景。

## 跨项目入口回归

浏览器验收从 FE 首页分别进入两个真实世界，检查 iframe 路径、运行时 ready 握手、可见 canvas 以及返回大厅和 FE 的操作；桌面 Chromium 使用软件 WebGL，真实手机 GPU 体验仍需实机检查。`scripts/check-cf-portal.mjs` 从 CF checkout 的当前 HEAD 检查教材入口、课节 ID 和文献阅读器文件。现有固定提交的适配器回归保持独立，不将旧版本测试误作最新教材验收。

## 结构化学学习入口

FE 首页仅提供一个「结构化学」入口，仍使用原 `playground/structure.html`，保持 `#chapter-N` 专题深链接不变。页面按教材第 1–3 章基础、第 4–6 章进阶组织；七个旧交互模型均保留，其中对称性和 Hückel 也是第 4–5 章的桥接模型。CF 仍管理教材正文；第 1–3 章仅为前置文字选读。
