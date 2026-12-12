# v0.1.0 验收

| 命令 | 本地结果 |
| --- | --- |
| `npm ci` | 通过，运行时依赖为零 |
| `npm run check` | 通过，检查 JS 语法 |
| `npm test` | 18/18 通过，覆盖引擎、存储、适配器、示例和静态服务器入口 |
| `npm run test:cf -- ../cf-review` | 通过，真实控制器的 3 项集成场景通过，CF 76/76 项既有测试通过 |
| `npm start` | 通过，Node 确认已启动本地服务器 |
| Chromium | CF 集成和既有浏览器回归通过。旧查询按原 ID 更新，刷新后恢复。GitHub Actions 的 Browser 作业同时覆盖 FE 演示和 390/768/1280 px 视口 |

CF 已审查提交为 `61575a45e2eac096f5b7ddcbf6c40ae2494b8ef1`。本地私有工作分支 `feat/framework-engine-inquiries` 的补丁随 FE 交付。CF 现有公开部署继续由其仓库维护。移动端验收使用浏览器视口，不含真机测试。

在 FE 工作树中运行 `TMPDIR="$PWD" CF_BROWSER=1 npm run test:cf -- ../Chemistry-Framework` 也通过。该路径同时覆盖 Git 补丁应用及 CF 原有 CommonJS 测试与 FE ES 模块的隔离。

## Spatial Continuity · 0.5.0

基线 bb2890a，Node 语法检查、33 项 FE 测试、门户一致性与静态构建通过。Chromium 在本机构建及 /dist/ 子路径运行。覆盖四室导航、前进后退与刷新、收藏与 JSON 导出清除恢复、无效备份、无 WebGL 和无脚本目录。移动端采用 Pixel 7 和触屏视口仿真，未核验实体 Android 设备性能。

- WBS 两个原世界均验证实际运行器就绪与画布、退出、返回车站，另复测夏日小镇刷新。
- Dream Atlas 原测试用本地开发接口定位车门和停靠，再用界面完成六站下车与登车。另测公路双向通行、继续探索、触屏及横屏。未对每条路线做全程实时等待。
- 小说离线和托管套件均通过，含自动存档、恢复、主菜单返回和项目子路径。外部 CF 入口对照 938ea6a 检查，现有适配测试按仓库规则在 61575a4 运行 76 项测试和 Chromium 回归。
- 变更仅在 PR 中供审核。回退可关闭未合并分支。合并后可按合并方式撤销该 PR 并重建静态站，旧版本会忽略新增记录键。
