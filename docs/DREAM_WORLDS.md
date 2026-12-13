# Framework Engine v0.3 · 梦境群落

## 来源与公开范围

| 原始文件 | 使用方式 |
| --- | --- |
| `Dream-Atlas-Offline-v0.5.zip` | 当前源包。包含七个场景、Three.js 源依赖和真实运行截图。压缩包 SHA-256 为 `4df599f2b824abfec8cbc1fd284f51aad531cf26fadb6879e7dfb67abd73c1d2`。 |
| `Dream-Atlas-v0.5.html` | 原始独立离线运行版，和源包内 `Dream-Atlas.html` 逐字节一致。SHA-256 为 `633dc032708c9706de79782283b3f2e434d7171eeda945314f9f6c619b8b9fc0`。 |
| `Dream-Atlas-Offline-v0.4.zip` | 上一版本，作为存档保留。 |

正式构建使用 v0.5 场景实现和源包截图。线上文件是这些源资产的适配构建。公开目录含运行产物、站点元数据和截图，不含梦境原文、研究数据及历史压缩包。Three.js 0.180.0 MIT 许可嵌于运行文件。

## 入口与运行

`studio/` 是 WBS 世界大厅，原有两个世界继续走 Studio 的 iframe 运行器。`studio/worlds/dream-atlas/gallery.html` 是梦境目录。每个深链接使用 `index.html?world=<id>`，支持 `departure`、`train`、`fields`、`city`、`stairs`、`night`、`school`。

梦境图集保留原有第一人称场景、列车动态窗景和摄影。托管站点配置在 FE 的 `site/studio/worlds/dream-atlas/catalog.js`，车站由同一表成对生成去返连接，沿湖车道连接原野和城市。原有六站有物理登车口，暂停菜单可以回到本站入口。夏日小镇和凌晨两点十七分为跨运行器站点，可从列车车门下车，使用世界顶部「登车」返回环线。单独的「世界大厅」入口随时可退出，WebGL 上下文中断时也可使用。进入画面后自动保存最近检查点，刷新后可点「继续探索」。

公开站用 GitHub Pages 静态部署，需要 WebGL 2。下载构建后经本机 HTTP 服务可无网运行。Dream Atlas 使用自己的画质、摄影和检查点，旧世界仍用 Studio 的 Moment Library。Dream Atlas 的摄影与检查点没有归并到共享 Moment 列表。

## 复现构建

在 WBS 执行 `npm ci` 和 `npm run build`。要生成 FE 入口，在 WBS 应用 FE 的 `integrations/worlds/studio-portal.patch`，重新构建并把 `dist/` 的产物同步至 FE 的 `site/studio/`。FE 再运行 `npm run portal:generate`、`npm run build:static` 和 `npm test`。线上 Story 由 FE 静态构建拆分同源脚本和原始资源。

## 浏览器验收

FE 的 `tests/dream-worlds.browser.cjs` 验证真实 WebGL 画面、站务交互、双向道路、刷新续玩、世界大厅以及窄屏和横屏。局域回归允许测试定位接口，正式站关闭它。旧世界通过 `tests/playground-browser.cjs` 的独立握手测试。触控为 Chromium 移动浏览器模拟，仍需 Android 和 iOS 真机评估 WebGL 性能。

### Lightbound → 02:17 AM: East Quay arrival

Only departure from Lightbound adds the `arrival=lightbound` entry context.
That arrival starts beside the existing shelter, facing into the rainy street.
A warm strip and an amber return plate identify the train connection; the
two-sided blade sign distinguishes the lit city walk from the return platform.
The original street start, setting controls, town layout and station sequence
remain unchanged. Boarding again uses the existing train button and service.

The art is generated from the hosted world’s existing meshes, materials and
procedural sign textures. The offline world is unchanged, and there are no new
downloaded art assets or lights that cast shadows. Compare the station at the
same camera in desktop and mobile; verify the train arrival and reboarding,
as well as the normal direct street entrance.
