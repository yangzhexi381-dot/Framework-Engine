# Framework Engine 在线部署

[Framework Engine](https://yangzhexi381-dot.github.io/Framework-Engine/) 是项目网站。Framework-Engine 仓库的 `main` 管理首页、内容和 GitHub Pages 发布。既有的 `framework-engine-demo` 和 `chatgpt.site` 地址用于转到项目网站。

## 发布与本地检查

1. 用 Node.js 22 或更新版本运行 `npm ci`、`npm run check`、`npm test` 和 `npm run build:static`。
2. 在项目目录运行 `python3 -m http.server 8000 --directory dist` 并访问 <http://127.0.0.1:8000/>。首页提供当前维护的应用入口；`/examples/` 只保留旧书签的兼容跳转。
3. 合并至 `main` 后，GitHub Actions 运行 Node、CF 集成和浏览器验收。全部通过后将 `dist/` 上传并发布到 GitHub Pages。检查失败时继续提供最近一次成功部署的版本。

## 验收与存档

浏览器验收使用 Android 手机仿真、触控平板视口和桌面视口，检查门户分类、Story Framework 保存、旧入口重定向以及两个虚拟世界的启动与返回。Chemistry 区当前只展示 Chemistry Framework 和 CF Literature。

相同浏览器中的两个 GitHub Pages 路径共享存储来源。旧 `chatgpt.site` 域名、开发地址和其他设备各有独立的浏览器数据。支持 JSON 的示例可用先前导出的存档在项目网站中恢复。

## 首页与虚拟世界

首页源码位于 `playground/index.html`，`/examples/` 将旧模型网址转到当前 CF Daniell 模型或 Story Framework 互动小说。Chemistry Framework 和 CF Literature 使用原有线上地址，文献库和存档沿用原站浏览器数据。

`site/studio/` 收录 Worlds Between Studio v0.2 的可部署浏览器产物和这两个作品的原始离线版本。工作室在原有的世界库基础上增加返回 FE 首页的链接，并读取 `?world=last-summer` 或 `?world=two-seventeen`，调用原有的场景加载方法直达对应世界。更新工作室时，在 Worlds Between Studio 的源码目录应用 `integrations/worlds/studio-portal.patch`，再运行工作室的 `npm run build`，用它的 `dist/` 替换此目录。两张封面取自实际场景。

## 跨项目入口回归

浏览器验收从 FE 首页分别进入两个真实世界，检查 iframe 路径、运行时 ready 握手、可见 canvas 以及返回大厅和 FE 的操作；桌面 Chromium 使用软件 WebGL，真实手机 GPU 体验仍需实机检查。`scripts/check-cf-portal.mjs` 从 CF checkout 的当前 HEAD 检查教材入口、课节 ID 和文献阅读器文件。现有固定提交的适配器回归保持独立，不将旧版本测试误作最新教材验收。

## 旧结构化学链接

`playground/structure.html#chapter-N` 继续提供给既有书签使用；它不再列在 FE 首页，结构化学阅读入口由 Chemistry Framework 维护。旧的 `/examples/?framework=chemistry` 转到 CF Daniell 模型，`/examples/?framework=story` 转到 Story Framework 互动小说。旧 Lighthouse Watch 演示不再出现在公开目录或示例切换器；本地历史存档不会被该页面清除。

## Story 网页加载兼容性

`playground/story.html` 原始离线文件保持原样。静态构建把其内嵌 WebP/SVG 插画按字节解码为内容哈希文件，游戏 JavaScript 独立输出并通过同源模块使用存档适配器。线上 URL、剧情、插画字节、存档键和存储来源均保持不变。新增验收模拟 GitHub Pages 项目子路径、手机竖屏/横屏、禁止 data: 脚本的 CSP，以及开始游戏、自动存档和重新加载。首次加载期间显示状态，脚本未成功初始化时不会误导用户点击未准备好的菜单。
