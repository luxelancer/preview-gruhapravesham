import { watchTimelineReveal } from './timeline-reveal.js';

(() => {
  const figure = document.querySelector('.timeline-home-art');
  if (!figure || typeof Path2D === 'undefined') return;
  const image = figure.querySelector('img');
  const canvas = figure.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  // Measurements use the same 760 × 570 composition for both responsive image files.
  const width = 760, height = 570;
  const swingTime = 1450, rightDelay = 105, handoffTime = 120;
  const fullyOpenAt = swingTime + rightDelay;
  const texture = document.createElement('canvas');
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

  const mix = (a,b,t) => a+(b-a)*t;
  let settled = false;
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
    const overlap = .4;
    const xScale = Math.abs(sourceStrip/strip);
    const lineWidth = Math.abs(strip)+2*overlap;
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
      const sourceX = hinge + sourceStrip * (i + direction) - overlap*xScale;
      const destX = hinge + strip * (i + direction) - overlap;
      const sourceStart = mix(top,innerTop,u);
      const sourceEnd = mix(bottom,innerBottom,u);
      const destStart = mix(top,farTop,u);
      const destEnd = mix(bottom,farBottom,u);
      const cleanTop = sourceStart + sampleTop-top;
      const join = mix(destStart,destEnd,(cleanTop-sourceStart)/(sourceEnd-sourceStart));
      // Sample clean wood under the garland while moving. The main carvings
      // map directly to the resting artwork as the leaf reaches its open angle.
      const capStart = mix(sourceStart,cleanTop-5,reach);
      const capScale = (cleanTop-capStart)/(join-destStart);
      context.drawImage(texture, sourceX, capStart-.8*capScale, lineWidth*xScale, cleanTop-capStart+1.4*capScale,
        destX, destStart-.8, lineWidth, join-destStart+1.4);
      const bodyScale = (sourceEnd-cleanTop)/(destEnd-join);
      context.drawImage(texture, sourceX, cleanTop, lineWidth*xScale, sourceEnd-cleanTop+.8*bodyScale,
        destX, join, lineWidth, destEnd-join+.8);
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
  function prepare() {
    if (!image.complete || !image.naturalWidth) return false;
    canvas.width = Math.min(width, Math.max(1, Math.round(figure.clientWidth * Math.min(devicePixelRatio,2))));
    canvas.height = Math.round(canvas.width * height / width);
    context.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    // Normalize the responsive source so srcset density cannot shift the crop coordinates.
    texture.width = width;
    texture.height = height;
    textureContext.drawImage(image,0,0,width,height);
    settled = false;
    return true;
  }
  function ease(t) {
    const x = Math.min(1, Math.max(0,t));
    return x*x*(3-2*x);
  }
  const schedule = watchTimelineReveal(figure, canvas, {
    threshold:.15, duration:fullyOpenAt+handoffTime, scrollLinked:true, prepare,
    draw(ms) {
      if (!settled) {
        paint(ease(ms/swingTime),ease((ms-rightDelay)/swingTime));
        settled = ms >= fullyOpenAt;
      }
      canvas.style.opacity = String(1-ease((ms-fullyOpenAt)/handoffTime));
    },
    release() { texture.width = 0; },
  });
  image.addEventListener('load',schedule);
})();
