import { worlds as atlas, studioStops } from '../studio/worlds/dream-atlas/catalog.js?v=51';

// The Studio owns the timetable and story reveals. Only public stops get FE shortcuts.
export const publicDreams = atlas.filter(world => world.status === 'available' && world.id !== 'school');
export const destinations = [...publicDreams.filter(world => world.id !== 'train'), ...studioStops];
const studioChildren = [...studioStops.map(stop => stop.id), 'dream-worlds'];
const atlasRoot = './studio/worlds/dream-atlas/';

/** Public spatial registry. Coordinates are metres on the L0 floor plan, with north at negative z. */
export const spaces = {
  threshold: {
    marker: 'L0 · 01',
    name: '中界大厅', english: 'The Threshold', layer: 'L0', kind: 'space',
    floor: [-11, 11, -9, 10], arrival: [0, 7, 0], color: '#455e58',
    description: '穿过中庭的三道门，或沿旋转楼梯走上休息平台。'
  },
  station: {
    marker: 'L0 · 02',
    name: 'Central Station', english: 'Transit Concourse', layer: 'L0', kind: 'space',
    floor: [-5, 5, -22, -9], arrival: [0, -12, 0], color: '#355b5c',
    description: 'Continue to Valley Platform to board Lightbound.'
  },
  valley: {
    name: 'Valley Platform', english: 'Valley Platform', layer: 'L∞', kind: 'platform',
    description: 'Board Lightbound or walk to the dream gates.', href: atlasRoot + 'gallery.html'
  },
  zero: {
    marker: 'L0 · 00', name: '第零站台', english: 'Platform Zero', layer: 'L0', kind: 'space', anomaly: true,
    floor: [5, 17, -22, -17.6], arrival: [6.1, -19.5, Math.PI / 2], color: '#43586b',
    description: '一条没有时刻表的侧线。沿灯光原路返回中央车站。'
  },
  west: {
    marker: 'L0 · 05', name: '站西街', english: 'Station West', layer: 'L0', kind: 'space',
    floor: [-39, -5, -19.5, -11.5], arrival: [-7, -15.5, -Math.PI / 2], color: '#945f44',
    description: '沿石街走到钟楼下。沿原路向东，穿过拱门回到中央车站。'
  },
  institute: {
    marker: 'L0 · 03',
    name: '研究所', english: 'The Institute', layer: 'L0', kind: 'space',
    floor: [11, 25, -7, 3], arrival: [14, -2, Math.PI / 2], color: '#616a50',
    description: '进入化学知识网络、结构与物理化学，以及 CF Literature。'
  },
  archive: {
    marker: 'L0 · 04',
    name: '叙事档案馆', english: 'The Archive', layer: 'L0', kind: 'space', framework: 'SF',
    floor: [-25, -11, -7, 3], arrival: [-14, -2, -Math.PI / 2], color: '#775e51',
    description: '从档案馆进入已开放的互动作品。'
  },
  ...Object.fromEntries(publicDreams.map(world => [world.id, {
    name: world.id === 'train' ? '登上' + world.title : world.title,
    english: world.name, layer: 'L∞', kind: world.category, description: world.description,
    href: atlasRoot + world.launch, cover: atlasRoot + world.cover, saveOwner: 'WBS'
  }])),
  ...Object.fromEntries(studioChildren.map(app => [app, {
    app, kind: app === 'dream-worlds' ? 'collection' : 'world', layer: 'L∞'
  }])),
  worlds: {
    name: '世界大厅', english: 'Worlds Between Studio', layer: 'L∞', kind: 'framework', app: 'world-studio'
  },
  cf: {
    name: 'Chemistry Framework', layer: 'L0', kind: 'framework', app: 'cf'
  },
  literature: {
    name: 'CF Literature', layer: 'L0', kind: 'artifact', app: 'literature'
  },
  traitor: {
    name: '《无条件内鬼》', layer: 'L0', kind: 'artifact', app: 'traitor'
  }
};

export const layers = [
  { id: 'L0', name: '地上层' },
  { id: 'L−1', name: '地下层' },
  { id: 'L∞', name: '边界层' }
];

export const planned = [
  { name: '共享校园', layer: 'L0' },
  { name: '美术馆与剧场', layer: 'L0' },
  { name: '旧城区', layer: 'L0' },
  { name: '地下实验设施', layer: 'L−1' },
  { name: '时间观测站', layer: 'L∞' },
  { name: '位错光轴', layer: 'L∞' },
  { name: '平行楼层', layer: 'L∞' },
  { name: '镜中体验', layer: 'L∞' },
  { name: '异常校园区域', layer: 'L∞' }
];

const gates = {
  station: { axis: 'z', position: -9, span: [-2.4, 2.4] },
  institute: { axis: 'x', position: 11, span: [-4.4, 0.4] },
  archive: { axis: 'x', position: -11, span: [-4.4, 0.4] }
};

function connection(from, to, mode, transition, returnTo, options = {}) {
  return { from, to, mode, transition, returnTo, condition: 'open', ...options };
}

const westDoor = { axis: 'x', position: -5, span: [-17.9, -13.1] };
const zeroDoor = { axis:'x',position:5,span:[-20.37,-18.53] };
export const edges = [
  connection('station', 'zero', 'walk', 'continuous', 'station', { gate: zeroDoor, condition:'emergence' }),
  connection('zero', 'station', 'walk', 'continuous', 'station', { gate: zeroDoor }),
  connection('station', 'west', 'walk', 'continuous', 'station', { gate: westDoor }),
  connection('west', 'station', 'walk', 'continuous', 'west', { gate: westDoor }),
  ...Object.entries(gates).flatMap(([id, gate]) => [
    connection('threshold', id, 'walk', 'continuous', 'threshold', { gate }),
    connection(id, 'threshold', 'walk', 'continuous', id, { gate })
  ]),
  connection('station', 'valley', 'transfer', 'existing-world', 'station'),
  connection('valley', 'train', 'train', 'existing-world', 'station'),
  connection('valley', 'station', 'transfer', 'existing-world', 'station'),
  ...destinations.flatMap(({ id }) => [
    connection('train', id, 'train', 'disembark', 'station'),
    connection(id, 'train', 'train', 'reboard', 'station')
  ]),
  ...studioChildren.map(id =>
    connection('worlds', id, 'quick', 'existing-world', 'station')),
  connection('station', 'worlds', 'teleport', 'existing-world', 'station'),
  connection('institute', 'cf', 'quick', 'application', 'institute'),
  connection('institute', 'literature', 'quick', 'application', 'institute'),
  connection('archive', 'traitor', 'quick', 'application', 'archive')
];

export const rooms = Object.entries(spaces).filter(([, space]) => space.floor);
export const outgoing = (id, anomaly = false) => edges.filter(edge => edge.from === id && (edge.condition === 'open' || anomaly && edge.condition === 'emergence'));

export function contains(floor, x, z) {
  const [left, right, north, south] = floor;
  return x >= left && x <= right && z >= north && z <= south;
}

export function roomAt(x, z) {
  return rooms.find(([, space]) => contains(space.floor, x, z))?.[0];
}

/** Split by wall planes so even a diagonal step must cross a registered doorway. */
export function passage(room, x, z, nextX, nextZ, margin = 0.24, anomaly = false) {
  const nextRoom = roomAt(nextX, nextZ);
  if (nextRoom === room) return room;
  const gate = outgoing(room, anomaly).find(edge => edge.to === nextRoom)?.gate;
  if (!gate) return null;
  const alongZ = gate.axis === 'z';
  const start = alongZ ? z : x;
  const end = alongZ ? nextZ : nextX;
  const portion = (gate.position - start) / (end - start);
  const lateral = alongZ ? x + (nextX - x) * portion : z + (nextZ - z) * portion;
  return lateral >= gate.span[0] + margin && lateral <= gate.span[1] - margin ? nextRoom : null;
}

export function locationFrom(hash) {
  const prefix = '#space=';
  const id = hash.startsWith(prefix) ? hash.slice(prefix.length) : '';
  return Object.hasOwn(spaces, id) && spaces[id].floor ? id : null;
}

export function validPose(id, pose) {
  return Array.isArray(pose) && pose.length === 3 && pose.every(Number.isFinite)
    && Object.hasOwn(spaces, id) && spaces[id].floor && contains(spaces[id].floor, pose[0], pose[1]);
}
