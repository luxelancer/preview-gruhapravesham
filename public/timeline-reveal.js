// Keep each illustration ready for a downward pass and rearm it above the fold.
export function watchTimelineReveal(figure, canvas, {threshold, duration, prepare, draw, release}) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let armed = true, prepared = false, previousY = window.scrollY;
  let pending = 0, animation = 0, deadline;

  function reset() {
    clearTimeout(deadline);
    deadline = undefined;
    cancelAnimationFrame(animation);
    animation = 0;
    if (!prepared) return;
    canvas.hidden = true;
    canvas.width = 0;
    release();
    prepared = false;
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
      if (!armed) reset();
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
    if (readyToPlay && upward) {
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
    if (prepared) play();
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
