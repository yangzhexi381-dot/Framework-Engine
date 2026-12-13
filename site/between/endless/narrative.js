// New editorial summaries. The author's words are available only through local import.
export const guide = [
  [
    '话剧只剩最后一场。美食街上，男女主角还在争执，台下的观众已经昏昏欲睡。',
    '偏偏这时，升降台把一个穿校服的学生送到了舞台中央。',
    'X 看了看满街的小吃，又看了看还在拉扯的两个人，索性挤到了他们中间。',
  ],
  [
    '台上多了一个人。原定要来唱主题曲的那个人，却还在雨里。',
    'Y 曾想当科学家。一次校园演出让她出了名，此后，一场接一场的演出占去了她的时间。',
    '这场雨给了她一个迟到的理由。她换了妆，慢慢走过积水，从后门溜进观众席。',
  ],
  [
    '台上，X 已经给自己安了个嘉宾的身份，端着一杯彩色饮料，开始盘问男女主角。',
    '一场寻常的争吵，竟让 X 讲到了叠加态、平行世界和虚拟现实。台下的人醒了。',
    '女主角反问 X，倘若世界是虚拟的，两个人的感情还算真实吗？',
  ],
  [
    '观众席角落里，Y 看着这个抢了自己位置的学生。她又看见了大厅门口的自己。',
    '海报上，她握着浅绿色的话筒。那是第一次开演唱会。那时唱歌还是休息的方式。',
    '再看台上，X 正拿剧中人的十年之约开玩笑。Y 有点想认识这个人了。',
  ],
  [
    '谢幕了。掌声里，有人开始找那位一直没有登台的歌手。Y 蹲了下去。',
    '有人扯住她的袖子，把她一路拖出了人群。等她终于能抬起头，才看清那身校服。',
    '刚才还在台上的 X，原来和她在同一所学校。',
  ],
  [
    '其实 X 早就想认识 Y。真到了能开口的时候，话题却又绕回了那场糟糕的话剧。',
    '两个人一路说到刚才那场狼狈的脱身。Y 道了谢，X 便想讨回今晚没听到的歌。',
    'X 要一场专属演唱会。观众只许有一个。Y 没回答，X 就把沉默算作答应了。',
  ],
  [
    'Y 向来和同学保持着距离。可那个把她拖出人群的家伙，偏偏成了例外。',
    '几天前的雨还留在巷子里。云压得很低，两侧的野草绿得发黑。Y 喜欢独自走在这里。',
    '前方有个黑影越靠越近，最后停在她面前。是 X。',
  ],
  [
    '先从 X 的耳机里漏出来的，是一段歌声。巷子太静了，连耳机里的旋律都听得清。',
    'Y 原以为不会再见到 X。心里高兴，嘴上却一点也不肯承认。',
    '这次 X 又提到了那场演唱会。明天，就在这里。Y 答应了。X 跑向巷口，身影渐渐消失在亮处。',
  ],
  [
    '再坐到观众席上，Y 已经是辩论赛的学生代表。这回，台上的 X 是反方二辩。',
    '正方谈起虚拟世界能实现的梦想。X 却从虚拟世界对现实的依赖讲起。',
    'X 的目光掠过 Y 所在的那排座位，又扫过她所在的那一列。两个人已经渐渐熟了。',
  ],
  [
    '高中毕业，成绩也公布了。第一次进酒吧的 X，点了一大杯五颜六色的饮料。',
    '坐在旁边的 G 先拿 X 的酒量开玩笑，又问起了 H。X 曾把 H 的成绩当成追赶的目标。',
    '后来，X 在意的也有 H 本人。G 把它叫作喜欢，X 却说起了每个人的独立。',
    '走出酒吧，X 忽然想到了 Y。',
  ],
  [
    'X 给 Y 发去消息，又想听演唱会了。这一次，X 也要参加。Y 很快回了消息。',
    '他们聊起星星的陨落和人的轨迹。故事里出现了一面反光的镜子，还有一片深海。',
    '到了该走的时候，两个人却又多说了几句。一句关于暗恋的玩笑，连 X 自己也有些接不住。',
  ],
  [
    '两个人并肩走进了那条熟悉的巷子。X 说起和朋友相处的快乐，Y 又拿刚才的玩笑打趣。',
    '话题绕回了十年以后。他们说起那时的笑容。',
    '走出巷口，路分成了两条。刚落过雨，星光和路灯一起映在地上。',
    '他们各自选了一条路，约好到家报个平安。两条路一直延伸，沿途仍能望见彼此。',
  ],
];

export const transitions = {
  1: '剧场 · 临近谢幕',
  7: '雨后 · 巷中',
  9: '校园 · 辩论社决赛',
  10: '高中毕业以后',
  11: '一条消息',
  12: '又回到那条巷子',
};

// Preserve the exact character sequence including paragraph breaks.
export function passages(text, limit = 74) {
  const result = [];
  let line = '';
  for (const token of text.split(/(?<=[。！？…”\n])/u)) {
    if (line.trim() && line.length + token.length > limit && !/^[”’\s]+$/.test(token)) {
      result.push(line);
      line = '';
    }
    for (const ch of token) {
      if (line.length >= limit && !/[”’。！？\s]/.test(ch)) {
        result.push(line);
        line = '';
      }
      line += ch;
    }
  }
  if (line.trim()) result.push(line);
  else if (result.length) result[result.length - 1] += line;
  return result;
}

export function sequence(n, original) {
  return original?.trim() ? passages(original) : guide[n - 1];
}

export function step(n, i, length, direction) {
  const index = i + direction;
  if (index < 0) return n === 1 ? [1, 0] : [n - 1, -1];
  if (index >= length) return n === 12 ? [12, i] : [n + 1, 0];
  return [n, index];
}

// Camera path through the shared theatre and through the same alley twice.
const tracks = [
  [-1, -3],
  [-3, -4],
  [-4, -7],
  [-7, -8.4],
  [-8.4, -12.8],
  [-12.8, -15.5],
  [1, -9],
  [-9, -23],
  [1, -8],
  [1, -11],
  null,
  [1, -32],
];
export function track(n, fraction) {
  const [start, end] = tracks[n - 1];
  return start + (end - start) * Math.min(1, Math.max(0, fraction));
}
