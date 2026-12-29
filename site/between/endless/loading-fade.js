// Scene readiness must not depend on a compositor animation completing.
// A cancelled or stalled transition (e.g. backgrounding a mobile browser)
// ends the decorative fade but never blocks loading or leaves controls locked.
export async function boundedFade(element, from, to, duration, grace = 250) {
  if (typeof element.animate !== 'function') return;
  let animation, timer;
  try {
    animation = element.animate([{ opacity: from }, { opacity: to }], { duration });
    await Promise.race([
      animation.finished.catch(() => {}),
      new Promise(resolve => { timer = setTimeout(resolve, duration + grace); })
    ]);
  } catch {
    // The underlying world still loads even if the visual transition fails.
  } finally {
    clearTimeout(timer);
    if (animation?.playState !== 'finished') animation?.cancel();
  }
}
