// Keep each illustration ready for a downward pass and rearm it above the fold.
export function watchTimelineReveal(figure, canvas, {threshold, duration, scrollLinked = false, prepare, draw, release}) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let armed = true, prepared = false, previousY = window.scrollY;
  let pending = 0, animation = 0, deadline;
  let playhead = 0, target = 0, previousFrame = 0;

  function reset() {
    clearTimeout(deadline);
    deadline = undefined;
    cancelAnimationFrame(animation);
    animation = 0;
    playhead = target = previousFrame = 0;
    if (!prepared) return;
    canvas.hidden = true;
    canvas.width = 0;
    release?.();
    prepared = false;
  }

  function followScroll(now) {
    animation = 0;
    const dt = previousFrame ? Math.min(50, now - previousFrame) : 16;
    previousFrame = now;
    const remaining = target - playhead;
    // Keep a fast scroll from pulling the doors through their whole swing at once.
    const travel = Math.min(dt / 1300, remaining * (1 - Math.exp(-dt / 175)));
    playhead = remaining < .003 ? target : playhead + travel;
    draw(playhead * duration);
    if (playhead >= 1) {
      armed = false;
      reset();
    } else if (playhead < target) animation = requestAnimationFrame(followScroll);
    else previousFrame = 0;
  }

  function play() {
    armed = false;
    clearTimeout(deadline);
    deadline = undefined;
    let start;
    function tick(now) {
      start ??= now;
      const ms = now-start;
      if (ms >= duration) { reset(); return; }
      draw(ms);
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
  }

  function update() {
    pending = 0;
    const {top,bottom,height} = figure.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    const upward = window.scrollY < previousY;
    previousY = window.scrollY;

    if (top >= viewport) {
      if (!armed || target) reset();
      armed = true;
      clearTimeout(deadline);
      deadline = undefined;
    } else if (bottom <= 0 || !motion.matches) {
      armed = false;
      reset();
      return;
    }
    if (!motion.matches || top > viewport+420) {
      reset();
      return;
    }
    if (!armed || !height) return;

    const readyToPlay = Math.min(bottom,viewport) - Math.max(top,0) >= height * threshold;
    if (readyToPlay && upward && !target) {
      armed = false;
      reset();
      return;
    }
    if (!prepared && prepare()) {
      prepared = true;
      canvas.style.opacity = '1';
      draw(0);
      canvas.hidden = false;
    }
    if (!readyToPlay) return;
    if (prepared && scrollLinked) {
      clearTimeout(deadline);
      deadline = undefined;
      // Spread the opening across the figure's entry and its travel into view.
      const distance = Math.max(height * 1.5, viewport * .35);
      const progress = (viewport - top - height * threshold) / distance;
      target = Math.max(target, Math.min(1, progress));
      if (!animation && playhead < target) animation = requestAnimationFrame(followScroll);
    } else if (prepared) play();
    else deadline ??= setTimeout(() => {
      // Keep the finished illustration if an animation asset is slow on this pass.
      armed = false;
      reset();
    }, 320);
  }

  function schedule() {
    if (!pending) pending = requestAnimationFrame(update);
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  motion.addEventListener('change',schedule);
  schedule();
  return schedule;
}
