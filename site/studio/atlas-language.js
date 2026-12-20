// Dream Atlas phrases shared by the train, platform gallery and walkways.
(() => {
  'use strict';
  const pairs = `
Three.js（内嵌）|Three.js (embedded)
始发站台|Departure Platform
从沿轨站台登上永光列车。|Board Lightbound from the trackside platform.
侧站台|Side Platform
永光列车|Lightbound
穿过车厢，沿窗坐下，选站等候停靠。|Walk through the carriage, take a window seat, or choose a stop.
车厢通道|Carriage Aisle
四季原野|Beyond the Seasons
沿湖散步，或从原野滑翔与飞行。|Walk along the lake or take flight over the fields.
原野小径|Field Path
最后一天|One Last Day
在下午的街道上步行或骑车。|Walk or ride through the afternoon streets.
城市道路|City Street
无限楼层|Recursive Worlds
沿旋转楼梯进入似曾相识的楼层。|Climb the spiral stairs to strangely familiar floors.
一层大厅|Ground Floor Hall
透明之夜|The Night Beyond
从毕业后的街道走向暮色与星空。|Walk from the graduation streets into dusk and starlight.
暮色街道|Twilight Street
铃声之后|After the Bell
下午的光落在无人教室的试卷上。|Afternoon light falls on exam papers in an empty classroom.
教室|Classroom
沿湖车道|Lakeside Road
霜雪与针叶林|Frost and Conifers
枫叶山谷|Maple Valley
桃花与杏花坡|Peach and Apricot Hillside
梨花与樱花林|Pear and Cherry Grove
成熟果园|Ripe Orchard
花海|Sea of Flowers
常绿阔叶林|Evergreen Woodland
硬叶林与棕榈|Palms and Hardy Woodland
永光列车 · 上车口|Lightbound · Boarding Point
在站台下车|Exit to the Platform
从这里登车|Board Here
晨曦 · 沿站台走向敞开的车门|Dawn · Follow the platform to the open carriage door
关中田野|Guanzhong Fields
田间小径及北路|Field Path and North Road
向东支路|Eastern Spur
苇岸湖|Reedbank Lake
霜草|Frosted Grass
芦苇|Reeds
草茎|Grass Stems
花田|Flower Field
草间细节|Meadow Detail
白杨与柳树|Poplars and Willows
枝条|Branches
暖色树冠|Autumn Canopy
冬林|Winter Woodland
田　野|FIELDS
城　里|TOWN
铁轨枕木|Rail Sleepers
院墙围栏|Courtyard Fence
登上列车|Board the Train
沿路进城|Follow the Road into Town
返回列车|Return to the Train
沿路前往麦田|Follow the Road to the Wheat Fields
一层|First Floor
二层|Second Floor
三层|Third Floor
四层|Fourth Floor
楼梯间|Stairwell
楼梯上 · 前进上行，后退下行|On the stairs · Forward to climb, back to descend
踏上旋转楼梯|Step onto the Spiral Stairs
毕业那天 · 黄昏|Graduation Day · Dusk
影子跟在身后|A Shadow Follows
街灯渐暗|The Streetlights Dim
星空 · 缓缓上升|Starlight · Slowly Rising
星空|Starry Sky
对影子说「你好」|Say Hello to the Shadow
影子站了起来，默默跟上。|The shadow stood and quietly followed.
抬头看星星|Look Up at the Stars
回到街上|Return to the Street
期末考试|Final Exam
勤学笃行　　志存高远|STUDY WELL · AIM HIGH
期末试卷|Final Exam Paper
试卷已发回|The Exam Paper Has Been Returned
午后 · 等待发卷|Afternoon · Waiting for the Papers
再看一眼试卷|Look at the Paper Again
领取桌上的试卷|Pick Up the Paper
试卷发回来了。没有念名字，也没有报排名。|The papers came back. No names or rankings were called.
已登上永光列车|You are aboard Lightbound.
摇杆移动 · 拖动视角 · 靠近后轻触交互|Use the stick to move · Drag to look · Tap nearby actions
前往站台|Go to the Platform
夜色|Night
晨曦|Dawn
白昼|Daylight
斜阳|Late Afternoon
暮色|Dusk
上车 · 永光列车|Board Lightbound
上车口|Boarding Point
可以选站，也可以继续环线。|Choose a stop or stay on the Loop.
起身|Stand Up
坐下看窗外|Take a Window Seat
下车步行|Get Off and Walk
骑自行车|Ride the Bicycle
滑翔 · 再按 F 转入主动飞行|Gliding · Press F to switch to powered flight
主动飞行 · 空格上升，Ctrl 下降|Powered Flight · Space to ascend, Ctrl to descend
滑翔降落 · 长按下降更快着地|Gliding Down · Hold Descend to land faster
下一站|Next Stop
停靠|At
本次停靠|Current Stop
继续沿环线旅行|Stay on the Loop
已返回安全起点|Returned to the safe starting point.
已回到站台入口。靠近车门后可重新登车。|Back at the platform entrance. Approach the door to board again.
图形上下文已中断。可以返回世界大厅，或刷新后继续探索。|3D was interrupted. Return to the World Hall or refresh to continue.
此设备未能启动 WebGL 2。|This device could not start WebGL 2.
梦境图集 · Worlds Between|Lightbound · Dream Atlas
梦境图集|Dream Atlas
梦境三维视图|3D Dream View
世界大厅|World Hall
返回中央车站|Return to Central Station
山谷候车台|Valley Platform
选站|Choose a Stop
摄影|Photo Mode
暂停|Pause
触屏操作|Touch Controls
移动摇杆|Movement Stick
上升|Ascend
下降|Descend
滑翔|Glide
从站台走上永光列车。窗外换季，到站时可以下车，也可以继续旅行。|Step aboard Lightbound. Watch the seasons change, then get off at a stop or stay on the Loop.
正在准备站台…|Preparing Lightbound…
直接登上永光列车|Board Lightbound
继续探索|Continue Exploring
移动 WASD · 拖动视角 · 交互 E · 选站 T · 飞行 F|WASD to move · Drag to look · E to interact · T to choose a stop · F to fly
画质|Quality
流畅|Performance
均衡|Balanced
清晰|High
环境音|Ambient Audio
视角|Camera
第一人称|First Person
跟随|Follow
桌面 · WASD 移动，拖动或双击锁定鼠标视角。E 交互，F 切换滑翔与飞行，空格上升，Ctrl 下降。P 摄影，Esc 暂停。|Desktop · WASD to move. Drag to look or double-click to lock the pointer. E to interact, F to fly, Space to ascend, Ctrl to descend, P for photos, and Esc to pause.
触屏 · 左侧摇杆移动，拖动场景看向别处。靠近可交互地点后轻触下方的按钮。|Touch · Use the stick to move and drag to look around. Tap the action when near something interactive.
继续|Resume
返回安全起点|Return to Safe Starting Point
返回本站上车口|Return to the Boarding Point
列车站点|Lightbound Stops
选好下一站后，留在车上，到站再从车门下车。|Choose the next stop and stay aboard until the doors open.
继续环线|Stay on the Loop
关上站点表|Close Stop List
摄影模式|Photo Mode
视野|Field of View
曝光|Exposure
对焦距离|Focus Distance
景深|Depth of Field
保存照片|Save Photo
退出摄影|Exit Photo Mode
夏日小镇 · Last Summer|Last Summer
凌晨两点十七分 · 2:17 AM|2:17 AM
从毕业大道走向星空，或过桥到 Starry River 坐一会儿。|Head from Graduation Avenue into the starlight, or cross the bridge to sit at Starry River.
夏日小镇|Last Summer
凌晨两点十七分|2:17 AM
梦境图集 · 山谷站台|Dream Atlas · Valley Platform
梦境图集|DREAM ATLAS
可漫步的山谷站台|Walkable Valley Platform
站台导航|Platform Navigation
中央车站|Central Station
发车站点|Departures
走向一道梦境入口，或从站点表选择目的地。|Walk to a gate or choose a destination from the board.
沿线站点|Stops along the line
正在开启山谷站台…|Opening Valley Platform…
走上站台|Step onto the Platform
进入梦境|Enter Dream
移动方向|Movement Directions
向前移动|Move Forward
向左移动|Move Left
向后移动|Move Back
向右移动|Move Right
重置位置|Reset Position
三维场景需要 JavaScript。仍可选择|3D requires JavaScript. You can still
此设备无法开启三维场景。请从站点表选择目的地。|3D is unavailable on this device. Choose a destination from Departures.
梦境入口就在前方。永光列车在右侧。|Dream gates are ahead. Lightbound is on your right.
拖动环顾。展览在你身后，走近一道梦境入口即可进入。|Drag to look around. The exhibition is behind you. Approach a gate to enter.
梦境间的步道 · Framework Engine|Dream Walkways · Framework Engine
梦境间的三维步道|3D Walkway Between Dreams
梦境步道|Dream Walkway
潮汐栈道|Tidal Boardwalk
雨夜跨河步桥|Rainy Night Footbridge
海边步道|Seaside Walkway
跨河步桥|River Footbridge
W / ↑ 向前 · 拖动环顾|W / ↑ to move forward · Drag to look around
按住沿步道退回|Hold to Walk Back Along the Path
按住沿步道向前走|Hold to Walk Forward Along the Path
按住后退|Hold to Go Back
按住前进|Hold to Go Forward
返回入口|Return to the Entrance
此设备暂时无法绘制三维步道。|This device cannot render the 3D walkway.
车厢行驶中|The Train Is Moving
步行|Walking
自行车|Cycling
自由飞行|Free Flight
飞行|Fly
暖意长午|A Long, Warm Afternoon
童年边界|Edge of Childhood
前方|Ahead
身后|Behind
右侧|Right
左侧|Left
上车口在一层|The boarding point is on the ground floor
回到街面后可登车|Return to street level to board
就在附近|Nearby
下车|Disembark
已选择下一站|Next stop selected
现在可下车|Now disembarking
坐下|Sit Down
等一班车|Wait for a Bus
听海|Listen to the Sea
看水|Watch the Water
桥边花院|Bridge Garden
天台晚风|Rooftop Breeze
勿忘草咖啡馆|Forget-me-not Café
河畔书房|Riverside Reading Room
望远镜|Telescope
观星|Stargazing
天台望远镜|Rooftop Telescope
缩小|Zoom Out
放大|Zoom In
退出观星|Exit Stargazing
吃草的积分号|Grazing Integral Sign
悬浮菠萝|Floating Pineapple
水分子|Water Molecule
原子钟摆|Atomic Pendulum
向上落雨的云|Cloud That Rains Upward
倒走的钟|Backward Clock
甲烷分子|Methane Molecule
发芽的月亮|Sprouting Moon
永光列车 · 侧线广播|Lightbound · Siding Broadcast
`.trim().split('\n').map(line => line.split('|'));
  const dictionaries = { en: new Map(), zh: new Map() };
  const bilingualStops = [['夏日小镇', 'Last Summer'], ['凌晨两点十七分', '2:17 AM']];
  for (const [zh, en] of pairs) {
    if (!dictionaries.en.has(zh)) dictionaries.en.set(zh, en);
    if (!dictionaries.zh.has(en)) dictionaries.zh.set(en, zh);
  }

  function atlasStatus(text, lang) {
    const dictionary = dictionaries[lang];
    if (dictionary.has(text)) return dictionary.get(text);
    let match;
    if ((match = text.match(/^(\d{1,2}:\d{2}) (.+)$/u)) && dictionary.has(match[2])) {
      return match[1] + ' ' + dictionary.get(match[2]);
    }
    if (lang === 'en') {
      if ((match = text.match(/^(走进)?第\s*(\d+)\s*层$/u))) {
        return (match[1] ? 'Enter Floor ' : 'Floor ') + match[2];
      }
      if ((match = text.match(/^(\d+)\s*秒$/u))) return match[1] + ' s';
      if ((match = text.match(/^(前方|身后|右侧|左侧)\s*(\d+)\s*米$/u))) {
        return dictionary.get(match[1]) + ', ' + match[2] + ' m';
      }
    } else {
      if ((match = text.match(/^(Enter )?Floor (\d+)$/u))) {
        return (match[1] ? '走进' : '') + '第 ' + match[2] + ' 层';
      }
      if ((match = text.match(/^(\d+)\s*s$/u))) return match[1] + ' 秒';
      if ((match = text.match(/^(Ahead|Behind|Right|Left),? (\d+) m$/u))) {
        return dictionary.get(match[1]) + ' ' + match[2] + ' 米';
      }
    }
    const prefixes = lang === 'en'
      ? [['下一站 ', 'Next Stop '], ['停靠 ', 'At '], ['前往 ', 'Go to '], ['进入 ', 'Enter ']]
      : [['Next Stop ', '下一站 '], ['At ', '停靠 '], ['Go to ', '前往 '], ['Enter ', '进入 ']];
    for (const [from, to] of prefixes) {
      if (!text.startsWith(from)) continue;
      const destination = text.slice(from.length);
      if (dictionary.has(destination)) return to + dictionary.get(destination);
      if (dictionaries[lang === 'en' ? 'zh' : 'en'].has(destination)) return to + destination;
    }
    const fault = lang === 'en' ? '此设备未能启动 WebGL 2。' : 'This device could not start WebGL 2.';
    if (text.startsWith(fault)) return dictionary.get(fault) + text.slice(fault.length);
  }

  function translateAtlas(text, lang) {
    let source = text;
    for (const [zh, en] of bilingualStops) {
      source = source.replaceAll(zh + ' · ' + en, lang === 'en' ? en : zh);
    }
    const direct = atlasStatus(source.trim(), lang);
    if (direct !== undefined) return source.replace(source.trim(), () => direct);
    // Keep numbers, the E key, and separator spacing in changing HUD messages.
    const parts = source.split(/(\s*[·↔]\s*|\s+\/\s+)/u);
    const translated = parts.map((part, index) => {
      if (index % 2) return part;
      const translatedPart = atlasStatus(part.trim(), lang);
      return translatedPart === undefined ? part : part.replace(part.trim(), () => translatedPart);
    }).join('');
    if (translated !== text) return translated;
  }

  window.feLanguage.add(pairs, translateAtlas);
})();
