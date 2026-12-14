# 版本记录

## Unreleased · 无限楼层

- 在原有上下楼、存档与返程机制上加入日光拱窗、通高旋梯、林木与八件循环出现的动态奇物。保留旧版对照入口。

## Unreleased · 河岸街角

- 透明之夜桥头开放花房咖啡馆和书店，补齐沿岸住宅、步道、桥灯、河面波纹及便利店陈列。新座位沿用原有起身和存档机制。

## Unreleased · 透明之夜观星台

- 西侧天台增加木平台、暖灯、立体望远镜和转动的银河。支持触屏与桌面调节倍率，退出后恢复原视角。

## Unreleased · 透明之夜星空

- 保留开场街景；升空后银河、星点与淡星轨绕同一轴缓转，不转动镜头或城市。
- 尊重系统减少动态效果设置；保留返地与读档逻辑。

## Unreleased · 透明之夜街灯与街景

- 黄昏到星夜保留连续路灯照明；新增公交候车亭、便利店门前生活细节与河对岸住宅剪影。
- 同步桥头地灯与河面碎光，保持原剧情、步行路线和存档。

## Unreleased · Starry River

- 在透明之夜过桥后的街尾开放星空清吧，加入五个可入座的位置、星河顶棚和局部彩光。座位借用列车的起身操作，保存时记录入座前的过道位置。

## Unreleased · Dream Atlas 半写实动画场景

- 调整列车内饰体积、窗外植被、天空及梦境各场景的光线，不改变移动车门、路线、阅读和存档。
- 托管版保留 `art=depth`、`art=first`、`materials=classic`，低画质与触屏不启用景深着色通道。
- CI 保存七处场景的新旧定点渲染与移动端触屏验收记录。

## Unreleased · 中央车站

- 改造西门、候车厅与 01 站台动线：拱顶钢架、玻璃扇面、双面钟、铜线导向和对岸站台。
- 保留原有步行通道、永光列车和世界大厅入口；暮蓝与晴日继续适用于车站。

## 0.5.1 · The Living Threshold

- 增加站西街与中央车站之间的双向步行通道、地图入口和街景导视。
- 引入程序化铺装、分区实例化、街屋、树木、灯具、钟楼和两个公共光景预设。光景按浏览器保存，独立世界沿用原有环境。
- 保持旧世界、站点与故事存档格式。回退时撤销本次合并并重新构建。

## Unreleased · Narrative Archive catalogue and local shelves

- Open and return from the existing public Story adaptation through a stable work entry.
- Keep multiple private copies with search, per-copy progress and deletion, and local backup/restore.
- Migrate the old single copy without modifying the original file.

## Narrative Archive first slice

- Retain `#index` as the Navigation Terminal and add the independent `#archive` workspace.
- Move exploration records and favorites management to the archive; add private local TXT/Markdown reading and resume.


## 0.5.0 · Spatial Continuity

- 复用应用注册表与 Dream Atlas 目录生成公共站点索引，补齐世界大厅、梦境和小说的定向返回。WBS 场景刷新继续打开当前世界。
- 四个公共空间增加实体导视、线路图、展示模型、阅读照明和档案入口。无 WebGL 时空间深链自动打开索引。
- 可在本机记录、收藏和重新进入世界，支持独立 JSON 备份、校验、恢复与清除。

## 0.4.1

- 首页默认全屏探索。空间索引独立显示，保留原有应用和分区深链。
- 增加楼层平面图、跨层检索、规划状态与快捷抵达。索引模式暂停三维渲染。
- 改用建筑导视配色，调整大厅采光、玻璃与楼梯支撑。车站、研究所和档案馆分别补充站台、研究家具和档案设备。
- 延续场景位置恢复、移动摇杆、低画质及无 WebGL / 无 JavaScript 访问方案。

## 0.4.0 门户视觉更新

- 中界采用全屏三维首屏、暗夜配色及可折叠空间控制 HUD。操作提示自动淡出，可从 HUD 再次查看。
- 世界、科研和叙事入口分别采用电影网格、点阵仪器卡片和通栏档案。英文展示及等宽字体均随静态站点提供。
- 保留原有场景运行、应用路径、存档及无 WebGL / 无 JavaScript 访问方式。

## 0.4.0

- 默认进入可步行探索的 The Between。开放中界大厅、中央车站、研究所和叙事档案馆。
- 用空间注册与双向门洞数据协调三维碰撞、地图、入口和浏览器历史。支持键盘、移动摇杆和低画质。
- 中央车站接入原有世界大厅及永光列车，研究所和档案馆沿用化学工具与互动小说原有路径。
- 支持关闭三维或在无 WebGL 条件下继续导航。新增 GitHub Pages 子路径上的空间浏览器验收。
- 登记文学原稿与离线资产的版本、测试范围与公开状态。

## 0.3.0

- 接入 Dream Atlas v0.5，开放永光列车、始发站台和五处可探索梦境。站点双向可达，四季原野和最后一天保留沿湖车道。
- 世界大厅新增梦境目录和场景实况封面。新增路线与浏览器验收。
- 线上互动小说用同源运行脚本和资源，继续读取原有存档。

## 0.2.0

- 将现有 Story Framework 互动小说 v2.1 的存档与设置接入 FE 的 JSON 文档层。
- 提供单文件离线构建命令，保留原有分支、手动存档、自动存档和真结局揭示条件。
- 为 JSON 文档增加单键删除接口，增加 Story Framework 的自动测试及离线 Chromium 验收。

## 0.1.0

- 通用模块依赖校验、加载、卸载和失败回滚。
- 发布订阅事件、JSON 状态更新以及本地存档和导入导出。
- Daniell 电池与「灯塔值守」示例，沿用原型的存档兼容约定。
- CF 已保存查询的私有接入补丁与可复现的集成检查。
- Node 自动测试和 Chromium 浏览器验收工作流。
- 修复在 FE 工作树内生成 CF 预览时跳过补丁的问题，增加旧查询原 ID 更新的浏览器回归。
