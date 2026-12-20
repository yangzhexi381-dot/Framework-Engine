(()=>{
const pairs=`
未发生记录 · 非正史|Unwritten records · Non-canon
收藏这份记录|Save record
取消收藏|Remove favourite
重访三维陈列处|Revisit the exhibit
备份异常记录 JSON|Export anomaly records (JSON)
未发生的世界|The Unwritten Worlds
关闭阅读器|Close reader
打开手稿|Open manuscript
导入《无尽》的 DOCX 或 UTF-8 文本，正文和阅读进度只保存在此浏览器。|Import Endless as DOCX or UTF-8 text. The text and reading progress stay in this browser.
导入正文|Import text
更换正文|Replace text
清除正文|Clear text
前往场景|Visit scene
目录|Contents
行距|Line spacing
紧凑|Compact
适中|Regular
宽松|Relaxed
关闭异常|Disable Anomalies
开启异常|Enable Anomalies
重访永光列车侧线广播|Revisit the Lightbound Siding Broadcast
重访湖畔星图|Revisit the Lakeside Star Map
导出记录（JSON）|Export Records (JSON)
无法读取文件，现有记录未更改。|Could not read the file. Existing records were not changed.
删除书架上的这一份本地副本及进度？不会修改原文件、收藏或游戏存档。|Delete this local copy and its reading progress? The original, favourites and game saves will be preserved.
用此备份替换本机书架？不影响探索记录和游戏存档。|Replace the local shelf with this backup? History and game saves will be preserved.
用备份替换本机的 FE 探索记录与收藏？|Replace your FE history and favourites with this backup?
清除 FE 探索记录与收藏？各作品存档独立保存。|Clear FE history and favourites? Each work keeps its own saves.
探索记录已清除。|History cleared.
备份格式或世界编号无效，已保留原记录。|Invalid backup or world ID. Existing records preserved.
没有匹配的原稿。|No manuscripts found.
书架空着。导入一份本地原稿开始阅读。|Your shelf is empty. Import a local manuscript to start reading.
中界|The Between
中界大厅|The Threshold
中央车站|Central Station
换乘大厅|Transit Concourse
山谷候车台|Valley Platform
站西街|Station West
研究所|The Institute
第零站台|Platform Zero
叙事档案馆|The Archive
大厅|Hall
档案馆|Archive
车站|Station
世界大厅|World Hall
世界工作室|Worlds Between Studio
登上永光列车|Board Lightbound
永光列车|Lightbound
始发站台|Departure Platform
最后一天|One Last Day
四季原野|Beyond the Seasons
无限楼层|Recursive Worlds
透明之夜|The Night Beyond
夏日小镇|Last Summer
凌晨两点十七分|2:17 AM
梦境群落|Dream Worlds
梦境图集路线图|Dream Atlas Route Map
化学框架|Chemistry Framework
化学文献库|CF Literature
导航终端|Navigation Terminal
中界导航终端|The Between Navigation Terminal
中界 / 导航终端|The Between / Navigation Terminal
中界 / 叙事档案馆|The Between / Narrative Archive
探索中界|Explore the Between
探索控制|Exploration Controls
位置与设置|Location and Settings
空间导航|Space Navigation
移动摇杆|Movement stick
第一人称探索|First-person exploration
光照|Lighting
蓝调时刻|Blue Hour
雨后|After the Rain
反转垂直视角|Reverse vertical touch look
上滑抬头|Swipe up to look up
上滑低头|Swipe up to look down
低画质|Low Quality
关闭三维|Turn Off 3D
开启三维|Turn On 3D
操作说明|Controls
正在进入中界…|Opening the Between…
三维已关闭，请在地图中选择目的地。|3D is off. Use the map to choose a destination.
三维视图中断，请使用地图或重新开启三维。|3D view was interrupted. Use the map or restart 3D.
三维视图不可用，请在地图选择或直接进入目的地。|3D is unavailable. Use the map or open a destination directly.
WASD 或方向键移动 · 拖动环顾 · Q / E 转向|Move with WASD or arrow keys · Drag to look · Turn with Q / E
摇杆上推前进，左右平移 · 拖动环顾|Push up to move forward · Move sideways with the stick · Drag to look
穿过中庭的三道门，或沿旋转楼梯走上休息平台。|Walk through the three atrium doors or climb the spiral stairs to the mezzanine.
前往山谷候车台，搭乘永光列车。|Continue to Valley Platform to board Lightbound.
搭乘永光列车，或步行前往梦境之门。|Board Lightbound or walk to the dream gates.
一条没有时刻表的侧线。沿灯光原路返回中央车站。|An unscheduled siding. Follow the lights back to Central Station.
沿石街走到钟楼下。沿原路向东，穿过拱门回到中央车站。|Walk to the clock tower. Head east through the arch to return to Central Station.
进入化学知识网络、结构与物理化学，以及 CF Literature。|Explore the chemistry network, structural and physical chemistry, and CF Literature.
从档案馆进入已开放的互动作品。|Enter the interactive works available in the archive.
查看探索档案|View exploration records
查阅陈列台上的未发生记录|Inspect the unwritten records
L0 · 夹层|L0 · Mezzanine
返回探索|Back to exploration
当前位置|Current location
返回中界大厅|Return to the Threshold
打开叙事档案馆|Open the Narrative Archive
搜索世界、空间或应用|Search worlds, spaces and apps
例如：列车、档案馆、Chemistry|Try train, archive or chemistry
楼层|Levels
L0 地上层|L0 Ground
L−1 地下层|L−1 Underground
L∞ 边界层|L∞ Boundary
地上层平面图|Ground floor map
导视线标记连通门洞。选择房间可快速抵达。|Lines mark doorways. Choose a room to go there.
开放空间|Open spaces
中央车站 · 梦境图集|Central Station · Dream Atlas
从沿轨站台登上永光列车。|Board Lightbound from the trackside platform.
沿湖散步，或从原野滑翔与飞行。|Walk along the lake or take flight over the fields.
在下午的街道上步行或骑车。|Walk or ride through the afternoon streets.
沿旋转楼梯进入似曾相识的楼层。|Climb the spiral stairs to strangely familiar floors.
从毕业大道走向星空，或过桥到 Starry River 坐一会儿。|Walk from Graduation Avenue to the stars, or cross the bridge to sit by Starry River.
地上层规划|Planned above ground
规划中 · 未开放|Planned · Closed
共享校园|Shared campus
美术馆与剧场|Gallery and theatre
旧城区|Old town
地下层规划|Planned underground
地下实验设施|Underground laboratory
边界层规划|Planned at the boundary
时间观测站|Time observatory
位错光轴|Dislocated optical axis
平行楼层|Parallel floors
镜中体验|Through the mirror
异常校园区域|Anomalous campus
虚拟世界|Virtual worlds
化学与科研|Chemistry and research
互动叙事|Interactive fiction
打开世界大厅|Open World Hall
夏日小镇 · 沿海街巷与暮色|Last Summer · Coastal streets at dusk
凌晨两点十七分 · 雨夜街道与霓虹|2:17 AM · Rain and neon
梦境群落 · 登上永光列车，往返八座站台|Dream Worlds · Ride Lightbound between eight stations
学习与阅读|Study and reading
查找化学概念、查看知识关联和验证问题。|Explore chemical concepts, connections and questions.
阅读和翻译论文 PDF，保存批注。|Read and translate PDF papers and save annotations.
《无条件内鬼》|The Unconditional Traitor
Story Framework 的多周目互动小说。|An interactive novel with multiple playthroughs.
未找到匹配的空间或应用。|No matching spaces or apps.
返回|Back
已开放作品|Available works
← 藏书厅|← Collection
《无尽》|Endless
进入空间文学|Enter spatial literature
HCHO.x · 2024.06.28 · 空间文学。原文仅从本机导入。|HCHO.x · 2024.06.28 · Spatial literature. Import the original locally.
现有公开版本：互动视觉小说。私人原稿不会在这里公开。|Public edition: interactive visual novel. Private manuscripts stay private.
打开互动小说|Open visual novel
本地阅览台|Local reading desk
导入 UTF-8 TXT 或 Markdown（每份最多 512 KiB，书架最多约 2 MiB）。只存当前浏览器，不上传、不修改原文件。|Import UTF-8 TXT or Markdown (512 KiB each, about 2 MiB total). Files stay in this browser. Originals are never changed or uploaded.
选择本地原稿|Select local manuscript
搜索书架正文或标题|Search texts or titles
本地原稿|Local manuscripts
本地备份|Local backup
备份含原稿正文，请妥善保管。|Keep this backup safe. It contains your manuscripts.
下载私人书架备份|Download shelf backup
恢复私人书架|Restore shelf
删除此本地副本|Delete local copy
探索记录与收藏 ·|History and favourites ·
最近所在空间|Last location
收藏|Favourites
从中界打开过的世界与应用 · 最近优先|Worlds and apps · Most recent first
导出 JSON|Export JSON
恢复备份|Restore backup
清除记录|Clear history
暂无记录|No records yet
在新标签页打开，关闭该页可回到中界|Opens in a new tab. Close it to return.
侧线记录与设置|Siding Records and Settings
导入侧线记录（JSON）|Import Siding Records (JSON)
无尽|ENDLESS
←　叙事档案馆|← Narrative Archive
一场即将谢幕的话剧，一次意外的登场。|A play nearing its final curtain. An unexpected entrance.
进入世界|Enter world
导读模式|Guided mode
原作阅读|Read original
继续上次漫游|Resume exploration
从剧场一路走到双路，途中可自由返回。空间漫游不显示正文或连播字幕。|Walk from the theatre to the fork and back at will. Exploration hides the text and subtitles.
自由探索　 /　 视觉档案|Free exploration / Visual archive
←　无尽|← Endless
暂停与设置|Pause and settings
上一段|Previous
下一段|Next
下一段 ›|Next ›
暂停连播|Pause autoplay
继续连播|Resume autoplay
收起字幕|Hide subtitles
显示字幕|Show subtitles
摄影|Photo
原文|Original
视角|Field of view
定格|Freeze
隐藏界面|Hide interface
保存照片|Save photo
退出摄影|Exit photo mode
ENDLESS　 /　 暂停|ENDLESS / Paused
画质 · 高|Quality · High
画质 · 低|Quality · Low
视角复位|Reset view
环境声 · 关|Ambient sound · Off
环境声 · 开|Ambient sound · On
继续|Resume
返回档案馆|Return to archive
ENDLESS　 ·　 正在进入|ENDLESS · Entering
荒诞剧场|The Theatre
剧院后台|Backstage
雨后巷道|Rainwashed Alley
校园辩论厅|The Debate Hall
星空酒馆|The Starlit Bar
无尽之路|Endless Roads
连播时沿路线缓步前进。手动行走接管移动，文字仍可连播。轻点字幕或按空格暂停，收起字幕可停留在当前段落。上一段与下一段可随时回看或快进。|Autoplay follows the path. Move manually to take control. Tap captions or press Space to pause. Use Previous and Next to navigate.
WASD 或方向键行走，拖动画面观察。手机左手摇杆移动，右手滑动转向。摄影隐藏后轻点画面恢复。|Move with WASD or arrows and drag to look. On touchscreens use the left stick and swipe on the right. Tap to restore photo controls.
`.trim().split('\n').map(row=>row.split('|'));
const lookup=new Map(pairs);
window.feLanguage.add(pairs,(text,lang)=>{
  if(lang==='en'&&text.startsWith('前往'))return 'Go to '+(lookup.get(text.slice(2))||text.slice(2));
  if(lang==='en'&&text.startsWith('收藏 '))return 'Favourite '+(lookup.get(text.slice(3))||text.slice(3));
  if(lang==='zh'&&text.startsWith('Go to '))return '前往'+window.feLanguage.translate(text.slice(6),'zh');
  if(lang==='zh'&&text.endsWith('before the transfer.'))return '前往山谷候车台搭乘永光列车。第零站台已开放，沿钟下地灯前行，在换乘处前右转。';
});
})();
