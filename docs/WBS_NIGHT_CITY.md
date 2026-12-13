# The Night Beyond — street art pass 1

This incremental pass introduces a deterministic local night-city module for the hosted film mode. Residential entrances, facade service details and side-wall windows, pedestrian paving and curb drains, and instanced branched trees are the first art sample. The original walking bounds, shadow state machine, star ascent, checkpoint schema and rail links remain unchanged. Existing classic, depth and legacy-film comparison modes remain available.

Street pass 2 adds a connected garden circuit, a walk-in convenience store with physical doorway and shelves, a river and a bridge to the far bank. The accessible footprint is approximately 60 × 175 scene units, not the proposed 400m city. The layout shares collision and visual coordinates. Street pass 3 adds a 34-step exterior staircase and roof deck, actual transparent shop windows, trail-following shadow, an expanded 48-unit ascent and return to the original launch position. The additional residential streets, full 400 m scale and true mirror-water reflections remain future work. The café remains out of scope. Visual and browser acceptance must be checked against actual renders before merging.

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
