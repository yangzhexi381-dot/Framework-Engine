# The Night Beyond — street art pass 1

This incremental pass introduces a deterministic local night-city module for the hosted film mode. Residential entrances, facade service details and side-wall windows, pedestrian paving and curb drains, and instanced branched trees are the first art sample. The original walking bounds, shadow state machine, star ascent, checkpoint schema and rail links remain unchanged. Existing classic, depth and legacy-film comparison modes remain available.

Street pass 2 adds a connected garden circuit, a walk-in convenience store with physical doorway and shelves, a river and a bridge to the far bank. The accessible footprint is approximately 60 × 175 scene units, not the proposed 400m city. The layout shares collision and visual coordinates. Street pass 3 adds a 34-step exterior staircase and roof deck, actual transparent shop windows, trail-following shadow, an expanded 48-unit ascent and return to the original launch position. The additional residential streets, full 400 m scale and true mirror-water reflections remain future work. Visual and browser acceptance must be checked against actual renders before merging.

## 街灯与街景

在默认托管美术模式中，随剧情转入夜色后，主街路灯逐段减弱而不熄灭；广场、桥头与便利店保留暖光。桥边光迹为局部装饰，不是镜面反射。新增主街候车亭、便利店雨棚和货箱、对岸住宅轮廓。候车亭与货箱的碰撞范围独立于中轴和原有入口，不改变故事触发、升空返回、登车与旧存档。旧美术模式与离线源文件保持原样。

## Starry River

桥北两栋住宅之间的清吧是扩建空间。沿 x = −0.7 过桥，从 z = −157.5 的开口进入，面向店内右手边为吧台。五张凳子共用坐下和起身逻辑。店内暂不提供升空动作，出门即恢复原判定。不会改变影子的身份或进度。存档沿用原格式，入座时保存过道位置。

主场景加载 starry-river.js 后读取同一组座位和碰撞数据。星云、木纹、招牌及光斑由本项目代码绘制，瓶身为旋转体，所有模型与纹理均程序生成，无外部素材或网络依赖。远处隐藏整组室内物件，流畅档减少瓶身分段与陈列密度。室内嵌入当前街道，门窗所见均为真实外景。星空顶为固定装饰，不驱动室外时间。未增加经营、消费或剧情任务。

运行 node --test tests/night-city.test.js 验证步道、门窗碰撞与座位。静态构建后以 8002 端口服务 dist，运行 node tests/dream-film.browser.cjs 可复测进门、坐下、起身与两个室内机位。

## 西侧观星台

从花园西侧向河边走，在桥前左转抵达外梯底部，沿楼梯上行，转入天台。望远镜位于 (−19.25, 6.61, −117.25)，靠近按 E 或点「望远镜 · 观星」。目镜内可拖动、双指缩放、滚轮或按加减键，按 E、Esc 或点「退出观星」返回。远离仪器可继续使用原有升空交互。望远镜可在剧情开始前使用，不解锁或跳过剧情。

night-observatory.js 在当前 Three.js 场景内创建仪器、木平台、暖灯、远景楼群与天台星场。入口同时检查高度和距离。目镜切换同一台相机的可见层，按视场半角正切调整 2 至 12 倍的等效放大率。星点与银河绕共同天轴转动，目镜中减速，系统减少动态效果时保持静止。天台的程序星群是艺术化天空，不是实测星表。升空保留原星空系统。几何、材质、木纹、光晕与星场均由项目代码生成，无新增外部资产。

入镜时沿用已有停留与存档协议。退出恢复原站位、朝向、透视、相机层和 HUD。固定视角、望远镜及酒吧测试见 tests/dream-film.browser.cjs。

## 河岸街角

默认托管版的 night-quay.js 与 night-city.js 共用场景和碰撞表。两店以 x = ±13、z = −126 为门心，纵深 10 米，面宽 9 米。西侧花房与东侧书店各有三个窗边座位，过桥前的横向步道可通往西侧天台楼梯。沿街住宅位于游览边界外，外梯只作建筑细节。世界 ID、原文事件、存档格式、离线版均沿用原设置。旧空地存档落在新障碍中时由已有的无效位置检查退回出生点。

临水玻璃朝向同一条河，水面用视角和时间计算近似灯影，未采样建筑镜像。柜体与桌面根据灯距着色，灯具未增加实时光源。离开北端后隐藏整组，几何按岸侧、形状、材质实例化，仍占用内存。所有新增纹理、字牌、几何及着色器由项目代码产生，参考图未打包。

本地 Chromium 143 SwiftShader，960 × 576，初始黄昏固定机位。花房入口内侧记录 44 次绘制和 208256 个三角形，书店内侧 41 次和 187094 个，桥头 65 次和 360630 个。取自 atlasDev.state()，含既有场景。软件渲染截图不代表真机帧率。执行 node --test tests/night-city.test.js 检查通行与交互，tests/dream-film.browser.cjs 生成三处固定视角并检查两侧入座和起身。

## 从晚风书局到河岸

托管电影模式的 night-avenue.js 以七个街边地块替换原住宅，在出生点与花园之间设置书局、咖啡窗、影院、双侧横街、夜市和花窗。沿街陈设只供观看，原有河岸室内仍可进入。候车亭、花园前和花园中央分流牌提示便利店、观星台与清吧。灯塔基座位于不可步入的花园内，车辆停在步行界外。未打包参考照片。

保留住宅随机数的消耗次序和旧版分支。小件按纵向距离分组隐藏，减少动态效果时火花定格。湿地灯影采用程序纹理，横街车辆静止。复查路径见 tests/night-city.test.js 和 tests/dream-film.browser.cjs。

## 东岸回路与天台

从河畔书房临水一侧沿南岸向东，经过拱桥可以继续走到听水座位。桥心在 (46, −143)，桥面最高 0.65。过桥往东是花院，往西沿灯笼小巷回到 Starry River 和原桥。天台沙发在望远镜南边。夜间食堂等为临街橱窗。新座位沿用 E 键或触屏提示，起身和存档使用落座前的站立位置。原剧情、升空与离线源文件保持原样。

听水座位西侧的木栈桥从 x = 55.6 接入两岸，中段折向 x = 53.2。桥面、护边和通行判定共用中心线。六跨彩灯桥在东南侧水域尽头，仅作远景。听水和花院桌面各放一束蓝边玫瑰。

西河道和东侧喷泉池共用 y = 0.025 的水面网格，交界处共用顶点。镜像相机使用斜裁剪面，一次渲染采集两岸建筑、灯光、桥梁和表演。倒影长边按画质限制为 544 或 1280 像素。相机静止时最多每秒更新 30 次，转动和移动时逐帧更新，水面离开视锥时跳过。河灯周围的波纹、桥灯的局部染色和落水扰动由着色器近似计算。

建筑表面按实例尺寸区分窗玻璃、砖墙和石材，七座东岸塔楼按层渲染幕墙。沿街檐口、店面、北岸住宅、远景楼群与塔冠沿用原有通行范围。远树按街段切换叶片密度，近景保留全部叶片。

以米、秒为单位，喷泉使用 g = 9.81。水滴按喷出时刻的目标高度 H 取得竖直初速 √(2gH)，飞行时只计重力。双弧在 x 方向错开 0.86 米，飞行时间为 √(8H/g)，水平速度为 4.7 米除以飞行时间。回溅粒子独立按重力运动。水雾、碎裂和涟漪为视觉近似。烟花余烬采用重力和相对恒定风速的线性阻力解析解。减少动态效果时停用烟花并定格喷泉。全程无声。

tests/night-city.test.js 验证栈桥通行、桥边水域和落座位置，tests/dream-film.browser.cjs 检查三个座位及桥面机位。

### 东岸水上演出

沿折线栈桥走到转角 (53.2, −143)，朝东略微抬头可以看到完整的左右编队。听水座位的俯仰角为 0.47 弧度。演出周期 18 秒，保留原有低弧和分组水束，另设七道竖直主柱及两翼各六道扇形水束。中心柱目标高度 32 米。阀门按水滴的离口时间控制，停喷后水滴仍继续飞行。

每轮 19 枚主烟花，包含环形、牡丹和金柳。第 12 至 13.97 秒的八枚组成对称齐放。按升空、绽放和余烟的时间范围剔除休眠批次，镜面和主视图共用同一组时间与位置。系统启用减少动态效果时，水景停在第 3.1 秒，烟花关闭。

前景的 16 道常开水束位于 (67.7, −143)，喷口环半径 1.12 米，落水环半径 2.27 米。两组峰高分别为 3.12 米和 5.75 米，喷口朝向按出水时刻确定。主柱间歇时，这圈水束和原有低弧继续运行。
