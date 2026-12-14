# Framework Engine v0.5.1 · The Living Threshold

Framework Engine（FE）是跨领域应用的轻量运行时。注册模块、管理依赖和状态、交换事件、保存 JSON 数据由 FE 提供。知识、科学模型和叙事规则由各领域应用维护。

[站西街](https://yangzhexi381-dot.github.io/Framework-Engine/#space=west) 从中央车站西侧出站，沿石街步行至钟楼。右上角可选择暮蓝时分或雨后晴日。沿原路返回站厅即可登车。商铺与上层连桥仅供观察。

[透明之夜 · Starry River](https://yangzhexi381-dot.github.io/Framework-Engine/studio/worlds/dream-atlas/index.html?world=night) 沿毕业大道直走，绕过庭院，再过桥。正对桥的招牌下，左侧是入口。靠近木凳按 E 或点「坐下」，再操作一次起身。

[透明之夜 · 河岸街角](https://yangzhexi381-dot.github.io/Framework-Engine/studio/worlds/dream-atlas/index.html?world=night) 绕过庭院，面向桥，左侧绿檐是勿忘草咖啡馆（Glasshouse），右侧红檐是河畔书房（River Books）。两家店各有三张临河座椅，靠近椅背点「坐下」或按 E。

[天台望远镜](https://yangzhexi381-dot.github.io/Framework-Engine/studio/worlds/dream-atlas/index.html?world=night) 在过桥前左转，走西侧外梯到楼顶。靠近望远镜点「观星」，拖动寻找星群，双指或滚轮调节倍率。

## 永光列车与触屏视角

中央车站 → 永光列车 → 选站。列车停稳后走到车门下车。夏日小镇和凌晨两点十七分使用完整的 WBS 世界，在顶部点「登车」返回列车，再点开始沿环线前往下一站。「大厅」仍返回世界大厅。中界右上角可切换「上滑抬头 / 上滑低头」，下次进入列车及两座新站时沿用。

站点配置见 `site/studio/worlds/dream-atlas/catalog.js` 的 `studioStops`。托管版以 `?world=train&from=<站点 ID>` 返回，仅接受登记站点。开发服务器和静态构建都使用 `scripts/hosted-atlas.mjs`，不改离线包与世界存档。升级运行器后若挂接位置变化，构建会报错。回退时还原对应合并提交并重新构建。

梦境图集的托管版采用[半写实动画场景](docs/WBS_CINEMATIC.md)，可在原场景地址加 `&art=depth` 比较上一轮美术版。两种画面共享路径和存档。

## 未被书写的世界

[规则引擎与四个原型](docs/UNWRITTEN_WORLDS.md)：第零站台、原野星空回声、永光列车侧线广播、未发生记录。异常共享本地账本，不改原梦境及作品存档。叙事档案馆是 Story Framework 在中界的实体入口。

## Framework Engine 网站

[打开 Framework Engine](https://yangzhexi381-dot.github.io/Framework-Engine/)。本仓库的 `main` 分支自动发布网站，从 The Between｜中界大厅出发，可步行到中央车站、研究所与叙事档案馆。三维地图之外也可直接启动 Worlds Between Studio、Chemistry Framework、CF Literature 和 Story Framework 互动小说。

状态保存在当前浏览器的 `localStorage`。使用同一浏览器、同一站点地址刷新会恢复示例状态。首次打开 HTTPS 在线版会使用独立于本地开发地址的存档空间。换设备或浏览器时，先导出 JSON，再在另一端打开同一示例并导入。应用没有跨设备自动同步。

首页的「化学与科研」区只列 Chemistry Framework 与 CF Literature。结构化学正文与阅读路径由 CF 维护；旧的 FE 结构化学地址仍可用于已保存的专题链接，但不再作为独立首页入口。

世界大厅新增 **梦境群落**，来自 Dream Atlas v0.5。可从目录直达场景，或在永光列车里选站和下车。详见 [梦境资产与验收](docs/DREAM_WORLDS.md)。

## 在中界往返

从中央车站选「梦境站点与世界导览」，或从世界索引的边界层进入。WBS 大厅、梦境目录与列车的开始和暂停面板均可返回中央车站。互动小说从主菜单返回叙事档案馆。研究所的外部工具在新标签页打开，关闭该页可回到原位置。

世界索引里的星号用于收藏。从档案馆选择「查看探索档案」，可以重新打开最近访问的入口、导出或恢复 JSON、清除 FE 记录。这里记录从中界启动的入口，作品内的进度由各自的运行器维护。详细字段见[架构约定](docs/ARCHITECTURE.md)。

## 运行

需要 Node.js 22 或更新版本，无运行时第三方依赖。

```sh
npm ci
npm start
```

打开 <http://127.0.0.1:8000/>。首页提供可探索的中界大厅、空间地图和原有应用入口。早期 `/examples/?framework=chemistry` 地址转到 CF 的 Daniell 模型，`?framework=story` 转到 Story Framework 互动小说。

## 门户应用目录

空间、门洞和通行方式由 `site/between/network.js` 注册，应用入口继续由 `portal/apps.json` 维护。更新应用入口后，运行 `npm run portal:generate` 和 `npm run portal:check`。首页及公开的 `apps.json` 由同一份清单产生；退休入口的旧网址由兼容重定向保留。分类与所属关系见[架构说明](docs/ARCHITECTURE.md)。

## 开发与测试

```sh
npm run check
npm test
git clone --no-checkout https://github.com/yangzhexi381-dot/Chemistry-Framework.git ../Chemistry-Framework
npm run test:cf -- ../Chemistry-Framework
```

前两项检查引擎、适配器和演示入口。最后一项从已审查的 CF 提交重建独立树，测试真实查询控制器和 CF 现有回归。CI 另用 Chromium 运行演示与 CF 浏览器交互。

`npm run build:static` 将现有应用及其浏览器模块打包至 `dist/`。GitHub Actions 在 `main` 上通过测试和浏览器验收后自动将该版本发布到 GitHub Pages。网站随主分支发布更新，详见[部署说明](docs/DEPLOYMENT.md)。

| 路径 | 职责 |
| --- | --- |
| `src/core/` | 应用适配入口和事件总线 |
| `src/modules/` | 模块注册、依赖加载和卸载 |
| `src/data/` | JSON 文档、状态更新和持久化 |
| `src/adapters/` | 领域应用与 CF 查询记录适配器 |
| `src/models/` 和 `src/ui/` | 演示计算和通用界面辅助 |
| `site/between/` | 中界空间注册、实时三维渲染与无 WebGL 导航 |
| `examples/` | 旧版示例网址的兼容重定向 |
| `integrations/chemistry/` | CF 补丁、私有测试树构建和集成测试 |
| `integrations/story/` | 将现有 Story Framework 试点接入 FE，并生成单文件离线版本 |

详见 [中界总平面与资产调查](docs/THE_BETWEEN.md)、[架构与约定](docs/ARCHITECTURE.md)、[CF 代码审查](docs/CF_REVIEW.md)、[验收记录](docs/VALIDATION.md)、[CF 接入复现](integrations/chemistry/README.md)和 [版本记录](CHANGELOG.md)。

本仓库公开展示 FE 源码与开发记录。许可证由维护者后续确认。

## Story Framework 离线接入

从 Story Framework 原包取出 v2.1 互动小说 HTML，在 FE 根目录运行：

```sh
npm run integrate:story -- ./source.html ./story-fe.html
```

使用浏览器直接打开生成的 `story-fe.html`。输出须是新文件。故事原有的存档键、分支和设计理念揭示条件沿用。真实作品由作者另行保管，GitHub 仓库中的测试使用合成数据。[接入与测试说明](integrations/story/README.md)

- [Narrative Archive first release slice](docs/narrative-archive-first-slice.md)
- [Narrative Archive catalogue, local shelves and privacy](docs/narrative-archive-v06.md)

### 无限楼层 · 日光回廊

[从列车进入 004](https://yangzhexi381-dot.github.io/Framework-Engine/studio/worlds/dream-atlas/index.html?world=stairs)。沿展台右侧直走到旋梯，按 E 或点交互按钮踏上楼梯。前进上楼，后退下楼，到平台后再次交互走进该层。回到底层可重新登车。每八层，草坪和那只积分号会再出现一次。
