(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const scenes = [...document.querySelectorAll('.card > .welcome, .card > .timeline, .card > .countdown, .card > footer')]
    .map(element => ({ element, value: null, target: 0 }));
  if (!scenes.length) return;
  let frame = 0, last = 0, queued = false;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function paint(now) {
    frame = 0;
    if (reduce.matches) return;
    const vh = window.innerHeight;
    const ease = 1 - Math.exp(-Math.min(now - (last || now - 16), 50) / 76);
    last = now;
    let moving = false;
    if (queued) {
      queued = false;
      // Batch reads before writes to avoid layout thrashing during touch scroll.
      scenes.forEach((s, i) => {
        const rect = s.element.getBoundingClientRect();
        if (!rect.height) return;
        s.target = i === 0
          ? clamp(-rect.top / Math.min(rect.height, vh), 0, 1)
          : clamp((vh * .53 - rect.top - rect.height * .48) / (vh * .6 + rect.height * .32), -1, 1);
      });
    }
    for (const s of scenes) {
      const initial = s.value === null;
      const delta = initial ? 0 : s.target - s.value;
      if (initial || Math.abs(delta) > .001) {
        s.value = initial ? s.target : s.value + delta * ease;
        s.element.style.setProperty('--scene-depth', s.value.toFixed(4));
        moving ||= !initial && Math.abs(delta) > .0025;
      }
    }
    if (moving) frame = requestAnimationFrame(paint);
  }
  function request() {
    if (reduce.matches) return;
    queued = true;
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(paint);
    }
  }
  function sync() {
    root.classList.toggle('depth-enabled', !reduce.matches);
    if (reduce.matches && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else request();
  }
  reduce.addEventListener?.('change', sync);
  window.addEventListener('scroll', request, {passive:true});
  window.addEventListener('resize', request, {passive:true});
  window.addEventListener('load', request, {once:true});
  document.addEventListener('visibilitychange', request);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(request);
    scenes.forEach(({element}) => observer.observe(element));
  }
  sync();
})();
