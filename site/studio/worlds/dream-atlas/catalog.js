const version = '0.5.0';
const source = 'Dream-Atlas-Offline-v0.5.zip';
const dependencies = Object.freeze(['WebGL 2', 'Three.js（内嵌）']);

// WBS owns these worlds and their saves. Only the hosted train crosses runtimes.
export const studioStops = Object.freeze([
  ['last-summer', '夏日小镇', 'Last Summer', 0xeab178],
  ['two-seventeen', '凌晨两点十七分', '2:17 AM', 0x96bfe1],
].map(([id, title, name, color]) => Object.freeze({
  id, title, name, color, launch: '../../?world=' + id,
})));

export const worlds = Object.freeze([
  ['departure', '始发站台', 'Departure Platform', '从沿轨站台登上永光列车。', 'platform', '侧站台', ['departure']],
  ['train', '永光列车', 'Lightbound', '穿过车厢，沿窗坐下，选站等候停靠。', 'transit', '车厢通道', ['departure', 'fields', 'city', 'stairs', 'night', 'school', ...studioStops.map(stop => stop.id)]],
  ['fields', '四季原野', 'Beyond the Seasons', '沿湖散步，或从原野滑翔与飞行。', 'dream', '原野小径', ['fields']],
  ['city', '最后一天', 'One Last Day', '在下午的街道上步行或骑车。', 'dream', '城市道路', ['city']],
  ['stairs', '无限楼层', 'Recursive Worlds', '沿旋转楼梯进入似曾相识的楼层。', 'dream', '一层大厅', ['stairs']],
  ['night', '透明之夜', 'The Night Beyond', '从毕业大道走向星空，或过桥到 Starry River 坐一会儿。', 'dream', '暮色街道', ['night']],
  ['school', '铃声之后', 'After the Bell', '下午的光落在无人教室的试卷上。', 'dream', '教室', ['school']],
].map(([id, title, name, description, category, entrance, stations]) => Object.freeze({
  id, title, name, description, category, entrance, stations: Object.freeze(stations),
  cover: 'covers/' + id + '.jpg', launch: 'index.html?world=' + id, dependencies, version,
  status: 'available', source,
})));

export const findDream = id => studioStops.find(stop => stop.id === id) ?? worlds.find(world => world.id === id);

export const railStops = Object.freeze(['fields', 'city', 'stairs', 'night', 'school', 'departure', ...studioStops.map(stop => stop.id)]);
export const roadBranches = Object.freeze([
  Object.freeze({ between: Object.freeze(['fields', 'city']), label: '沿湖车道' }),
]);
