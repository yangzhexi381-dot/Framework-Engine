// Screen coordinates in, camera-relative movement out. A soft edge around each
// cardinal direction absorbs thumb drift without a jump when moving diagonally.
export function stickVector(dx, dy, radius) {
  const distance = Math.hypot(dx, dy);
  const deadZone = radius * .2;
  if (distance <= deadZone) return { right: 0, forward: 0, label: '' };

  const speed = Math.min(1, (distance - deadZone) / (radius - deadZone));
  const angle = Math.atan2(dy, dx);
  const axis = Math.round(angle / (Math.PI / 2)) * Math.PI / 2;
  const offset = angle - axis;
  const blend = Math.min(1, Math.max(0, (Math.abs(offset) * 180 / Math.PI - 12) / 14));
  const direction = axis + offset * blend;
  const labels = ['右移', '右后', '后退', '左后', '左移', '左前', '前进', '右前'];
  const sector = (Math.round(direction / (Math.PI / 4)) + 8) % 8;
  return {
    right: speed * Math.cos(direction),
    forward: -speed * Math.sin(direction),
    label: labels[sector]
  };
}
