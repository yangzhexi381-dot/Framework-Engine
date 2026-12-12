// Screen drag follows the direction the viewer wants to look.
export function lookAngles(heading, pitch, dx, dy) {
  return {
    heading: heading + dx * 0.005,
    pitch: Math.max(-0.78, Math.min(0.78, pitch - dy * 0.004))
  };
}
