(() => {
  'use strict';

  const pairs = [
    // Studio lobby, world chrome and saved moments.
    ['世界之间工作室', 'Worlds Between Studio'],
    ['世界之间', 'Worlds Between'],
    ['工作室', 'Studio'],
    ['世界大厅', 'World Library'],
    ['探索', 'Explore'],
    ['导演工作室', 'Director Studio'],
    ['我的时刻', 'My Moments'],
    ['世界编辑器', 'World Editor'],
    ['设置', 'Settings'],
    ['每个世界都留住了一个时刻。', 'Every world holds a moment.'],
    ['世界 01 · 已开放', 'World 01 · Available'],
    ['世界 02 · 已开放', 'World 02 · Available'],
    ['进入', 'Enter world'],
    ['进入世界', 'Enter World'],
    ['俯瞰海湾的夏日小镇', 'Last Summer coastal town overlooking a bay'],
    ['沿海岸公路走到港口，看光线在水面上变换。', 'Follow the coastal road down to the harbor and watch the light change over the water.'],
    ['霓虹映照的雨夜街区', 'Rain-soaked neon city district'],
    ['从末班公交到第一缕晨光，漫步在被雨水浸湿的街区。', 'A rain-soaked city district from the last bus to the first light.'],
    ['梦境群落', 'Dream Worlds'],
    ['从始发站台登上永光列车，在原野、城市、楼层与夜色之间旅行。', 'Board the Lightbound at the departure platform and travel through fields, cities, floors and the night.'],
    ['进入梦境群落', 'Enter Dream Worlds'],
    ['当前世界', 'Active world'],
    ['← 大厅', '← Library'],
    ['← 世界大厅', '← World Library'],
    ['← 中央车站', '← Central Station'],
    ['返回世界大厅 · World Library', 'Return to the World Library'],
    ['返回中央车站 · Framework Engine', 'Return to Central Station · Framework Engine'],
    ['登车', 'Board train'],
    ['↶ 登车', '↶ Board train'],
    ['相机模式', 'Camera mode'],
    ['导演', 'Director'],
    ['隐藏界面', 'Hide UI'],
    ['显示界面', 'Show UI'],
    ['世界控制', 'World controls'],
    ['环境实验室', 'Environment Lab'],
    ['时间', 'Time'],
    ['天气', 'Weather'],
    ['让时间流动', 'Advance time'],
    ['地点', 'Locations'],
    ['跳转到观景点', 'Jump to a viewpoint'],
    ['相机', 'Camera'],
    ['视野', 'Field of view'],
    ['移动速度', 'Move speed'],
    ['重置相机', 'Reset camera'],
    ['拖动转动视角 · WASD 移动', 'Drag to look · WASD to move'],
    ['拖动视角 · WASD 移动 · Q/E 升降 · H 隐藏', 'Drag · WASD · Q/E altitude · H hide'],
    ['拍摄 PNG', 'Capture PNG'],
    ['正在拍摄…', 'Capturing…'],
    ['PNG 已拍摄。', 'PNG captured.'],
    ['保存时刻', 'Save moment'],
    ['关闭对话框', 'Close dialog'],
    ['时刻名称', 'Moment name'],
    ['取消', 'Cancel'],
    ['保存', 'Save'],
    ['恢复', 'Restore'],
    ['重命名', 'Rename'],
    ['删除', 'Delete'],
    ['重命名时刻', 'Rename moment'],
    ['删除这个时刻？', 'Delete moment?'],
    ['删除时刻', 'Delete moment'],
    ['导入 JSON', 'Import JSON'],
    ['导出 JSON', 'Export JSON'],
    ['你保存的相机和环境设置将显示在这里。', 'Your saved camera and environment settings will appear here.'],
    ['请为这个时刻命名。', 'Enter a name for this moment.'],
    ['此时刻所在的世界暂不可用。', 'This moment’s world is unavailable.'],
    ['此世界不支持保存时的天气。', 'This world does not support the saved weather.'],
    ['请选择小于 5 MB 的时刻文件。', 'Select a Moment file smaller than 5 MB.'],
    ['正在加载', 'Loading'],
    ['世界尚在开发中。', 'This world is in development.'],
    ['世界已关闭。', 'The world was closed.'],
    ['请先打开一个世界。', 'Open a world first.'],
    ['世界未响应。', 'The world did not respond.'],
    ['世界启动失败。请检查 WebGL 支持和离线构建。', 'The world did not start. Check WebGL support and the offline build.'],
    ['场景返回了空白截图。', 'The scene returned an empty screenshot.'],
    ['时刻记录保存在当前浏览器。导出 JSON 可在其他设备导入。', 'Moments live in this browser. Export a JSON copy to move them between devices.'],
    ['键盘与鼠标 · WASD 或方向键移动，拖动转动视角，滚轮缩放。导演模式中用 Q / E 降低或抬高相机。', 'Keyboard and mouse · WASD or arrow keys to move, drag to look, wheel to zoom. In Director mode, Q / E lower and raise the camera.'],
    ['触屏 · 用屏幕摇杆移动，拖动转动视角，双指捏合缩放。导演模式中可用升降按钮。', 'Touch · move with the on-screen joystick, drag to look, pinch to zoom. In Director mode, use the altitude controls.'],
    ['独立打开《夏日终章》 ↗', 'Open standalone Last Summer ↗'],
    ['独立打开《凌晨两点十七分》 ↗', 'Open standalone 2:17 AM ↗'],
    ['编辑器计划在 v0.4 提供 GLB 导入和物体放置。', 'Planned for v0.4. The first editor will support GLB import and object placement.'],

    // Last Summer and shared world controls.
    ['夏日终章 — 世界之间', 'Last Summer — Worlds Between'],
    ['夏日终章', 'Last Summer'],
    ['夏日', 'Last'],
    ['终章', 'Summer'],
    ['一个始终不会结束的夏天。', 'A summer that never truly ends.'],
    ['《夏日终章》交互式海岸世界', 'Last Summer interactive coastal world'],
    ['海岸小镇的三维场景', 'Three-dimensional view of the coastal town'],
    ['返回标题画面', 'Return to title'],
    ['瞭望台', 'The Lookout'],
    ['日落大道', 'Sunset Boulevard'],
    ['海岸小镇', 'Coastal Town'],
    ['夏日海滩', 'Summer Beach'],
    ['小码头', 'Little Marina'],
    ['山坡小路', 'Hillside Road'],
    ['海岸上空', 'Above the Coast'],
    ['沿海滩漫步', 'Along the Beach'],
    ['瞭望台日落', 'Sunset at the Lookout'],
    ['入夜后的小镇', 'Town After Dark'],
    ['移动摇杆', 'Movement joystick'],
    ['相机高度', 'Camera altitude'],
    ['抬高相机', 'Raise camera'],
    ['降低相机', 'Lower camera'],
    ['时间与天气', 'Time & Weather'],
    ['一天中的时间', 'Time of day'],
    ['早晨', 'Morning'],
    ['午后', 'Afternoon'],
    ['黄金时刻', 'Golden Hour'],
    ['蓝调时刻', 'Blue Hour'],
    ['午夜', 'Midnight'],
    ['晴朗', 'Clear'],
    ['多云', 'Cloudy'],
    ['下雨', 'Rain'],
    ['电影模式', 'Cinematic'],
    ['暂停', 'Pause'],
    ['继续', 'Resume'],
    ['拍照模式', 'Photo Mode'],
    ['暂停动态', 'Pause motion'],
    ['恢复动态', 'Resume motion'],
    ['隐藏操作界面', 'Hide interface'],
    ['显示操作界面', 'Show interface'],
    ['拍照', 'Take photo'],
    ['照片已保存', 'Photo saved'],
    ['照片保存失败。', 'Photo could not be saved.'],
    ['画质', 'Graphics quality'],
    ['低', 'Low'],
    ['均衡', 'Balanced'],
    ['高', 'High'],
    ['全屏', 'Full screen'],
    ['退出全屏', 'Exit full screen'],
    ['当前视图无法全屏。', 'Full screen is unavailable in this view.'],
    ['模式', 'Modes'],
    ['需要 WebGL 2', 'WebGL 2 is required'],
    ['请在启用了硬件加速与 WebGL 的浏览器中打开。', 'Open this file in a browser with hardware acceleration and WebGL enabled.'],
    ['WASD 或方向键移动。拖动转动视角，滚轮缩放。按 H 隐藏界面。', 'Move with WASD or arrow keys. Drag to look. Scroll to zoom. Press H to hide the interface.'],
    ['拖动转动视角，双指捏合缩放，双指拖动平移。用左侧摇杆移动。', 'Drag to look, pinch to zoom, or use two fingers to pan. Use the left joystick to walk.'],
    ['图形上下文中断', 'The graphics context was interrupted'],
    ['重新载入文件以返回世界。', 'Reload the file to return to the world.'],

    // 2:17 AM story, menus, HUD and places.
    ['凌晨两点十七分 · 世界之间', '2:17 AM · Worlds Between'],
    ['凌晨两点十七分', '2:17 AM'],
    ['凌晨 02:17', '02:17 AM'],
    ['凌晨', 'AM'],
    ['雨夜城市的三维场景', 'Three-dimensional rainy city'],
    ['正在打开城市', 'Opening the city'],
    ['正在准备街道、雨水和倒影。', 'Preparing the streets, rain and reflections.'],
    ['在午夜与清晨之间。', 'Somewhere between midnight and morning.'],
    ['世界菜单', 'World menu'],
    ['环境', 'Environment'],
    ['摄影', 'Photography'],
    ['拍摄', 'Photo'],
    ['关闭控制面板', 'Close controls'],
    ['雨量', 'Rain Intensity'],
    ['雾', 'Fog'],
    ['霓虹亮度', 'Neon Brightness'],
    ['环境光', 'Ambient Light'],
    ['车流密度', 'Traffic Density'],
    ['开始流逝', 'Play time'],
    ['暂停时间', 'Pause time'],
    ['重置', 'Reset'],
    ['霓虹午夜', 'Neon Midnight'],
    ['寂静街道', 'Silent Streets'],
    ['破晓前', 'Before Dawn'],
    ['初光', 'First Light'],
    ['城市苏醒', 'City Awakens'],
    ['画面风格', 'Look'],
    ['冷雨', 'Cool Rain'],
    ['暖色霓虹', 'Warm Neon'],
    ['自然', 'Natural'],
    ['渲染画质', 'Render quality'],
    ['自动', 'Auto'],
    ['中', 'Medium'],
    ['前往', 'Go to'],
    ['选择一个地点', 'Choose a location'],
    ['霓虹街', 'Neon Street'],
    ['午夜便利店', 'Midnight Convenience'],
    ['夜市小巷', 'Night Market Alley'],
    ['末班公交站', 'Last Bus Stop'],
    ['雨中后巷', 'Rainy Backstreets'],
    ['屋顶观景台', 'Rooftop Overlook'],
    ['大雨', 'Heavy rain'],
    ['雨停了', 'Rain stopped'],
    ['小雨', 'Light rain'],
    ['持续降雨', 'Steady rain'],
    ['倾盆大雨', 'Downpour'],
    ['声音关闭', 'Sound off'],
    ['声音开启', 'Sound on'],
    ['此浏览器无法播放声音', 'Audio unavailable in this browser'],
    ['标题画面', 'Title screen'],
    ['选择电影镜头', 'Choose cinematic shot'],
    ['抵达', 'The Arrival'],
    ['伞下', 'Under the Umbrella'],
    ['便利店', 'Convenience Store'],
    ['倒影', 'Reflections'],
    ['夜市', 'Night Market'],
    ['屋顶听雨', 'Rooftop Rain'],
    ['日出前', 'Before Sunrise'],
    ['重播', 'Replay'],
    ['屋顶电梯 · E', 'Rooftop lift · E'],
    ['返回街道 · E', 'Return to street · E'],
    ['触屏移动控制', 'Touch movement control'],
    ['WASD 行走 · 拖动转动视角 · Shift 加速', 'WASD to walk · Drag to look · Shift to move faster'],
    ['拖动构图，移动更换机位。按 H 切换界面。', 'Drag to compose. Walk to reposition. Press H to toggle the interface.'],
    ['WASD 或方向键行走，拖动转动视角。触屏上使用左侧摇杆移动，并拖动画面转动视角。到屋顶电梯处按 E。', 'WASD or arrow keys to walk. Drag to look. On touchscreens, hold the left stick and drag the scene to look around. Press E at the rooftop lift.'],
    ['拍摄失败', 'Capture could not be created'],
    ['照片已拍摄', 'Photograph captured'],
    ['无法打开城市', 'Unable to open the city'],
    ['请在启用了 WebGL 2 的浏览器中打开。', 'Open this file in a browser with WebGL 2 enabled.'],
    ['重新载入文件以打开城市。', 'Reload this file to reopen the city.'],
    ['重新载入', 'Reload'],
    ['视野须在 27 至 86 度之间。', 'FOV must be 27–86 degrees.'],
    ['速度须大于 0 且不超过 30。', 'Speed must be in (0, 30].'],
    ['《凌晨两点十七分》的时间范围为 02:17–06:00。', '2:17 AM supports 02:17–06:00.'],
    ['无效的地点索引。', 'Invalid location index.'],
  ];

  const chinese = new Map(pairs.map(([zh, en]) => [en, zh]));
  function dynamic(text, lang) {
    let match;
    if (lang === 'en') {
      if ((match = text.match(/^(夏日小镇|凌晨两点十七分)站 · 登上永光列车$/))) {
        return (match[1] === '夏日小镇' ? 'Last Summer' : '2:17 AM') + ' Station · Board the Lightbound';
      }
      if ((match = text.match(/^([\d:]+) · 黄金时刻$/))) return match[1] + ' · Golden Hour';
      if ((match = text.match(/^正在载入 (.+)…$/))) {
        const world = pairs.find(([zh]) => zh === match[1]);
        return 'Loading ' + (world?.[1] ?? match[1]) + '…';
      }
      if ((match = text.match(/^已(保存|恢复)「(.+)」。$/))) {
        return (match[1] === '保存' ? 'Saved' : 'Restored') + ' “' + match[2] + '”.';
      }
      if ((match = text.match(/^已导入 (\d+) 个时刻。$/))) {
        return 'Imported ' + match[1] + (match[1] === '1' ? ' moment.' : ' moments.');
      }
      return undefined;
    }
    if ((match = text.match(/^Loading (.+)…$/))) return '正在载入 ' + (chinese.get(match[1]) ?? match[1]) + '…';
    if ((match = text.match(/^Saved “(.+)”\.$/))) return '已保存「' + match[1] + '」。';
    if ((match = text.match(/^Restored “(.+)”\.$/))) return '已恢复「' + match[1] + '」。';
    if ((match = text.match(/^Imported (\d+) moments?\.$/))) return '已导入 ' + match[1] + ' 个时刻。';
    if ((match = text.match(/^This moment was saved for a different version of (.+)\.$/))) {
      return '此时刻记录于《' + (chinese.get(match[1]) ?? match[1]) + '》的其他版本。';
    }
    if ((match = text.match(/^(Low|Medium|High|Auto) quality · (\d+) fps$/))) {
      return (chinese.get(match[1]) ?? match[1]) + '画质 · ' + match[2] + ' fps';
    }
    if ((match = text.match(/^([\d:]+) · Golden Hour$/))) return match[1] + ' · 黄金时刻';
    if ((match = text.match(/^(Last Summer|2:17 AM) · (\d{2}:\d{2}) · ([a-z]+)$/i))) {
      const weather = {clear: '晴朗', cloudy: '多云', rain: '下雨', dry: '雨停了', light: '小雨', steady: '持续降雨', storm: '倾盆大雨'};
      return [chinese.get(match[1]) ?? match[1], match[2], weather[match[3]] ?? match[3]].join(' · ');
    }
    if ((match = text.match(/^(Last Summer|2:17 AM) Station · Board the Lightbound$/))) {
      return (match[1] === 'Last Summer' ? '夏日小镇' : '凌晨两点十七分') + '站 · 登上永光列车';
    }
    return undefined;
  }

  window.feLanguage.add(pairs, dynamic);
})();
