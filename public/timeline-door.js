(() => {
  const figure = document.querySelector('.timeline-home-art');
  if (!figure || !('IntersectionObserver' in window)) return;
  const image = figure.querySelector('img');
  const canvas = figure.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const context = canvas.getContext('2d');
  if (!context) return;

  // Measurements use the same 760 × 570 composition for both responsive image files.
  const width = 760, height = 570;
  const texture = document.createElement('canvas');
  texture.width = width;
  texture.height = height;
  const textureContext = texture.getContext('2d', {alpha:false});
  if (!textureContext) return;
  const doors = [
    {hinge:205, inner:285, top:105, bottom:454, innerTop:122, innerBottom:429, sampleTop:134},
    {hinge:553, inner:475, top:105, bottom:454, innerTop:122, innerBottom:429, sampleTop:134},
  ];
  // Trace the parts of the original illustration that stand in front of the door leaves.
  const foreground = new Path2D(
    'M180 61H579V114L568 130 554 123 545 113 538 102 534 124 527 133 518 132 516 109 ' +
    '476 114 470 135 460 141 451 134 451 113 418 106 412 133 401 128 390 138 381 130 369 138 ' +
    '361 125 348 132 344 101 315 108 307 116 306 132 298 140 288 137 284 114 248 103 243 127 ' +
    '233 134 224 127 224 106 212 124 198 138 191 116 180 125Z ' +
    'M329 457Q327 436 340 422L340 403Q331 388 305 377Q326 377 338 383Q330 360 312 350 ' +
    'Q332 350 352 366Q358 346 374 326Q382 319 390 332Q404 346 410 364Q425 349 450 349 ' +
    'Q430 359 419 379Q434 373 456 376Q430 384 419 401L419 421Q428 431 431 455Q438 486 412 501 ' +
    'Q379 514 347 497Q328 482 329 457Z'
  );

  let frame = 0, started = false, visible = false;
  const mix = (a,b,t) => a+(b-a)*t;
  function paintDoor(door, progress, direction) {
    const {hinge,inner,top,bottom,innerTop,innerBottom,sampleTop} = door;
    // Project the free edge inwards while the hinge stays fixed to the jamb.
    const openAngle = 1.01;
    const angle = openAngle * progress;
    const projected = theta => Math.cos(theta) / (1 + .22 * Math.sin(theta));
    const reach = (projected(angle) - projected(openAngle)) / (1 - projected(openAngle));
    const free = mix(inner, 379.5, reach);
    const depth = Math.sin(angle) / Math.sin(openAngle);
    const farTop = mix(top, innerTop, depth), farBottom = mix(bottom, innerBottom, depth);
    const strips = Math.max(12, Math.round(Math.abs(free-hinge)/4));
    const strip = (free-hinge)/strips;
    const sourceStrip = (inner-hinge)/strips;
    context.save();
    context.beginPath();
    context.moveTo(hinge,top);
    context.lineTo(free,farTop);
    context.lineTo(free,farBottom);
    context.lineTo(hinge,bottom);
    context.closePath();
    context.clip();
    for (let i=0;i<strips;i++) {
      const u = (i+.5)/strips;
      const sourceX = hinge + sourceStrip * (i + direction);
      const destX = hinge + strip * (i + direction);
      const sourceStart = sampleTop + (innerTop-top)*u;
      const sourceEnd = mix(bottom,innerBottom,u);
      const destStart = mix(top,farTop,u);
      const destEnd = mix(bottom,farBottom,u);
      // Slightly overlap strips within the silhouette so no light appears between them.
      context.drawImage(texture, sourceX, sourceStart, Math.abs(sourceStrip), sourceEnd-sourceStart,
        destX-.35, destStart-1, Math.abs(strip)+.8, destEnd-destStart+2);
    }
    context.fillStyle = 'rgba(50, 19, 5, ' + (.14*reach) + ')';
    context.fillRect(Math.min(hinge,free), top, Math.abs(hinge-free), bottom-top);
    context.restore();
  }
  function paint(left,right) {
    context.clearRect(0,0,width,height);
    paintDoor(doors[0],left,0);
    paintDoor(doors[1],right,1);
    context.save();
    context.clip(foreground);
    context.drawImage(texture,0,0);
    context.restore();
  }
  function finish() {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    canvas.width = texture.width = 0;
    observer.disconnect();
  }
  function tryReveal() {
    if (started || !motion.matches || !image.complete || !image.naturalWidth) return;
    if (canvas.hidden) {
      canvas.width = Math.min(width, Math.max(1, Math.round(figure.clientWidth * Math.min(devicePixelRatio,2))));
      canvas.height = Math.round(canvas.width * height / width);
      context.setTransform(canvas.width / width,0,0,canvas.height / height,0,0);
      // Normalize the responsive source once so srcset density cannot shift the crop coordinates.
      textureContext.drawImage(image,0,0,width,height);
      paint(0,0);
      canvas.hidden = false;
    }
    if (!visible) return;
    started = true;
    let start;
    const ease = t => {
      const x = Math.min(1, Math.max(0,t));
      return x*x*(3-2*x);
    };
    function tick(now) {
      start ??= now;
      const ms = now - start;
      if (ms >= 1740) { finish(); return; }
      paint(ease(ms/1450),ease((ms-105)/1450));
      canvas.style.opacity = String(1-ease((ms-1370)/370));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (started && !entry.isIntersecting) {
      finish();
      return;
    }
    visible = entry.intersectionRatio >= .3;
    tryReveal();
  }, {threshold:.3});
  observer.observe(figure);
  image.addEventListener('load',tryReveal);
  motion.addEventListener('change', () => {
    if (!motion.matches && started) finish();
    else tryReveal();
  });
  tryReveal();
})();
