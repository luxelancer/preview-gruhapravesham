(() => {
  const figure = document.querySelector('.timeline-lunch-art');
  if (!figure || !('IntersectionObserver' in window) || typeof Path2D === 'undefined') return;
  const image = figure.querySelector('img');
  const canvas = figure.querySelector('canvas');
  const context = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!context) return;

  const width = 760, height = 570;
  const step = 220, dropTime = 310, settleTime = 260;
  // Crops trace the food in the original 760 × 570 artwork in serving order.
  const portions = [
    // Rice
    [291,232,211,165,'M297 284Q303 269 313 265L316 255 330 249 340 245 355 241 369 236 387 239 400 234 421 240 438 245 455 257 471 270 484 286 491 301 495 324 491 347 484 366 483 380 467 387 449 390Q434 373 415 373Q389 372 373 394L359 391 344 388 334 366 321 342 301 328 294 315 296 299 293 294Z'],
    // Mixed vegetables, potatoes, greens and eggplant
    [285,161,140,101,'M291 206L298 196 302 183 315 184 325 174 336 176 345 170 352 173 362 164 373 172 385 169 396 182 408 186 420 201 415 218 409 231 396 234 382 235 367 241 352 244 343 249 331 259 319 254 309 241 304 228 291 224Z'],
    [404,142,133,115,'M408 198L412 184 426 177 431 165 443 163 449 150 462 145 475 148 482 145 493 153 501 150 508 162 516 169 522 176 530 181 533 198 527 215 516 228 510 240 495 249 478 251 466 245 452 243 444 237 431 236 423 227 409 223Z'],
    [516,169,129,91,'M519 220L524 210 525 199 536 194 538 185 552 184 559 176 571 174 582 177 591 172 603 179 613 181 623 189 632 196 637 207 640 221 633 235 620 243 605 249 591 251 576 253 562 255 547 251 533 244 523 233Z'],
    [185,189,134,109,'M188 244L190 229 196 221 200 212 212 212 220 204 231 199 243 194 257 193 270 196 282 202 288 208 296 213 307 225 312 240 316 254 308 270 297 280 282 284 269 288 252 291 238 291 223 283 210 286 198 275 190 263Z'],
    // Red curry and dal
    [546,226,129,99,'M550 282L555 267 563 255 572 252 579 243 592 240 604 234 617 231 630 237 643 241 654 251 661 262 660 275 670 285 668 301 659 312 648 317 629 321 613 319 600 320 584 316 574 306 560 302 552 292Z'],
    [479,277,134,118,'M484 332Q486 319 492 310L492 299 505 293 517 289 530 286 545 288 556 281 569 289 578 297 588 304 598 313 604 327 607 342 605 356 598 369 588 376 572 380 558 386 539 390 524 389 512 386 502 376 491 372 484 358Z'],
    // Raita, pickle and salt
    [96,240,126,90,'M100 286Q103 271 113 265L124 258 133 255 141 246 152 245 163 248 174 245 184 251 195 253 201 264 211 273 216 286 216 299 209 308 196 318 185 321 173 325 155 326 141 322 127 322 114 314 106 306Z'],
    [89,319,94,72,'M93 361L97 350 100 340 109 336 117 331 128 324 140 324 148 331 158 330 164 338 171 342 174 352 179 362 174 370 163 374 156 380 145 378 135 384 123 382 116 376 105 376 99 369Z'],
    [116,392,64,47,'M120 415L124 406 129 400 137 398 143 395 153 399 160 401 166 409 173 414 175 422 166 428 156 433 142 434 132 430 124 425Z'],
    // Papad and laddu
    [177,313,181,163,'M182 401L187 385 192 367 200 354 214 344 231 335 248 326 264 323 281 320 298 325 311 332 325 344 334 356 341 370 346 391 349 409 348 429 336 446 320 456 303 465 285 469 269 470 253 467 236 459 222 452 207 444 195 432 185 419Z'],
    [356,367,110,101,'M361 418L367 402 375 388 387 380 401 374 417 374 432 377 444 386 452 399 458 415 459 430 453 441 444 450 432 457 416 462 400 460 386 456 375 447 366 435Z'],
  ];
  const leaf = new Image();
  leaf.decoding = 'async';
  let base, sprites, near = false, visible = false, started = false, finished = false;
  let frame = 0, deadline;

  function layer(w,h) {
    const surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
    return surface.getContext('2d');
  }
  function prepare() {
    // Use the full decoded image at a common size regardless of its srcset density.
    const served = layer(width,height);
    served.drawImage(image,0,0,width,height);
    const uncovered = layer(width,height);
    uncovered.drawImage(leaf,0,0,width,height);
    uncovered.globalCompositeOperation = 'destination-in';
    uncovered.filter = 'blur(5px)';
    // Retain the original background, cup and outer contour of the leaf.
    uncovered.fill(new Path2D(
      'M71 329Q91 276 123 252L183 219Q217 198 255 190L288 177 333 165 393 153 ' +
      '445 143Q476 134 515 137L576 151 621 167 655 187 690 208 683 270 668 318 ' +
      '627 355 565 397 505 421 454 451 409 472 314 481 237 481 167 474 104 455 79 432Z'
    ));
    const background = layer(width,height);
    background.drawImage(served.canvas,0,0);
    background.drawImage(uncovered.canvas,0,0);
    base = background.canvas;
    sprites = portions.map(([x,y,w,h,outline]) => {
      const cutout = layer(w,h);
      cutout.translate(-x,-y);
      cutout.clip(new Path2D(outline));
      cutout.drawImage(served.canvas,0,0);
      return {x,y,w,h,surface:cutout.canvas};
    });
    const rasterWidth = Math.min(width, Math.max(1, Math.round(figure.clientWidth * Math.min(devicePixelRatio,2))));
    canvas.width = rasterWidth;
    canvas.height = Math.round(rasterWidth * height / width);
    context.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    context.drawImage(base,0,0,width,height);
    canvas.hidden = false;
  }

  function draw(ms) {
    context.drawImage(base,0,0,width,height);
    sprites.forEach(({x,y,w,h,surface}, index) => {
      const t = Math.min(1,(ms - index*step)/dropTime);
      if (t <= 0) return;
      if (t === 1) { context.drawImage(surface,x,y); return; }

      const fall = Math.min(1,t/.76);
      const distance = (1-fall*fall) * Math.min(96,44+h*.34);
      const landing = Math.max(0,(t-.76)/.24);
      const settle = Math.sin(landing*Math.PI) * (1-landing);
      const tilt = (index%2 ? -.10 : .10) * (1-fall);
      context.save();
      context.globalAlpha = Math.min(1,t*5);
      context.translate(x+w/2,y+h-distance-settle*4);
      context.rotate(tilt);
      context.scale(.96+.04*fall+.035*settle,.97+.03*fall-.06*settle);
      context.drawImage(surface,-w/2,-h);
      context.restore();
    });
  }

  function finish() {
    finished = true;
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    canvas.width = 0;
    base = sprites = null;
    proximity.disconnect();
    viewport.disconnect();
  }
  function update() {
    if (finished || started || !motion.matches || !near) return;
    if (!leaf.src) leaf.src = 'art/timeline-lunch-leaf.webp';
    if (!base && image.complete && image.naturalWidth && leaf.complete && leaf.naturalWidth) prepare();
    if (!visible) return;
    if (!base) {
      deadline ??= setTimeout(finish,320);
      return;
    }

    started = true;
    clearTimeout(deadline);
    let start, settling = false;
    const servedAt = (sprites.length-1)*step+dropTime;
    function tick(now) {
      start ??= now;
      const elapsed = now-start;
      if (elapsed >= servedAt+settleTime) { finish(); return; }
      if (elapsed < servedAt) draw(elapsed);
      else {
        if (!settling) draw(servedAt);
        settling = true;
        canvas.style.opacity = String(1-(elapsed-servedAt)/settleTime);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  const proximity = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    update();
  }, {rootMargin:'420px 0px'});
  const viewport = new IntersectionObserver(([entry]) => {
    if (started && !entry.isIntersecting) { finish(); return; }
    visible = entry.intersectionRatio >= .34;
    if (visible && !motion.matches) finish();
    else update();
  }, {threshold:.34});
  image.addEventListener('load',update);
  leaf.addEventListener('load',update);
  leaf.addEventListener('error',finish);
  motion.addEventListener('change',() => {
    if (!motion.matches && (started || visible)) finish();
    else update();
  });
  proximity.observe(figure);
  viewport.observe(figure);
})();
