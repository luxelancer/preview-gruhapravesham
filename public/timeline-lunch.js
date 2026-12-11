import { watchTimelineReveal } from './timeline-reveal.js';

(() => {
  const figure = document.querySelector('.timeline-lunch-art');
  if (!figure || typeof Path2D === 'undefined') return;
  const image = figure.querySelector('img');
  const backdrop = figure.querySelector('.timeline-lunch-backdrop');
  const flight = figure.querySelector('.timeline-lunch-motion');
  const ground = backdrop.getContext('2d');
  const air = flight.getContext('2d');
  if (!ground || !air) return;

  const width = 760, height = 570;
  const step = 255, dropTime = 375, padding = 12;
  // Silhouettes follow the food in the original 760 × 570 artwork in serving order.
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
  // Rebuild the two parts of the rice mound hidden by the papad and laddu.
  const riceBase = new Path2D(
    'M297 307Q308 320 325 330Q340 355 354 377Q368 390 385 380Q410 370 425 377 ' +
    'Q444 384 465 380Q450 400 426 406Q391 419 355 403Q322 393 306 370Q292 346 297 307Z'
  );
  const servedAt = (portions.length-1)*step+dropTime;
  let sprites, landed, emptyLeaf, unserved;

  function layer(w,h) {
    const surface = document.createElement('canvas');
    surface.width = w;
    surface.height = h;
    return surface.getContext('2d');
  }
  function prepare() {
    if (!leaf.src) leaf.src = 'art/timeline-lunch-leaf.webp';
    if (!image.complete || !image.naturalWidth || !leaf.complete || !leaf.naturalWidth) return false;
    // Use the full decoded image at a common size regardless of its srcset density.
    const served = layer(width,height);
    served.drawImage(image,0,0,width,height);
    emptyLeaf = layer(width,height);
    emptyLeaf.drawImage(leaf,0,0,width,height);
    unserved = layer(width,height);
    sprites = portions.map(([x,y,w,h,outline],index) => {
      const left = x-padding, top = y-padding;
      const cutout = layer(w+padding*2,h+padding*2);
      const mask = layer(cutout.canvas.width,cutout.canvas.height);
      const silhouette = new Path2D(outline);
      mask.translate(-left,-top);
      mask.filter = 'blur(1.6px)';
      mask.lineJoin = 'round';
      mask.lineWidth = 3;
      mask.stroke(silhouette);
      mask.fill(silhouette);
      cutout.drawImage(served.canvas,-left,-top);
      cutout.globalCompositeOperation = 'destination-in';
      cutout.drawImage(mask.canvas,0,0);
      if (index === 0) {
        const hiddenRice = layer(cutout.canvas.width,cutout.canvas.height);
        hiddenRice.translate(-left,-top);
        hiddenRice.drawImage(served.canvas,354,287,64,94,294,313,64,94);
        hiddenRice.drawImage(served.canvas,348,316,110,49,354,361,110,49);
        hiddenRice.globalCompositeOperation = 'destination-in';
        hiddenRice.filter = 'blur(1.6px)';
        hiddenRice.fill(riceBase);
        cutout.globalCompositeOperation = 'destination-over';
        cutout.drawImage(hiddenRice.canvas,0,0);
      }
      return {x,y,w,h,silhouette,surface:cutout.canvas};
    });
    const rasterWidth = Math.min(width, Math.max(1, Math.round(figure.clientWidth * Math.min(devicePixelRatio,2))));
    for (const context of [ground,air]) {
      context.canvas.width = rasterWidth;
      context.canvas.height = Math.round(rasterWidth * height / width);
      context.setTransform(rasterWidth/width,0,0,context.canvas.height/height,0,0);
    }
    landed = 0;
    paintGround();
    flight.hidden = false;
    return true;
  }

  function paintGround() {
    ground.drawImage(image,0,0,width,height);
    if (landed === sprites.length) return;

    // Cover only the portions still in flight. A landing reveals the original
    // pixels in that spot, so the full meal never needs a different ending image.
    const pending = new Path2D();
    for (let index = landed; index < sprites.length; index++) {
      pending.addPath(sprites[index].silhouette);
    }
    unserved.clearRect(0,0,width,height);
    unserved.save();
    unserved.filter = 'blur(3px)';
    unserved.lineJoin = 'round';
    unserved.lineWidth = 16;
    unserved.stroke(pending);
    unserved.fill(pending);
    unserved.filter = 'none';
    unserved.globalCompositeOperation = 'source-in';
    unserved.drawImage(emptyLeaf.canvas,0,0);
    if (landed) {
      // The rice stays whole until the papad and laddu cover its lower edge.
      unserved.globalCompositeOperation = 'source-atop';
      const {x,y,surface} = sprites[0];
      unserved.drawImage(surface,x-padding,y-padding);
    }
    unserved.restore();
    ground.drawImage(unserved.canvas,0,0);
  }

  function draw(ms) {
    air.clearRect(0,0,width,height);
    const count = Math.min(sprites.length, Math.floor((ms+step-dropTime)/step));
    if (count > landed) {
      landed = count;
      paintGround();
    }
    for (let index = landed; index < sprites.length && ms > index*step; index++) {
      const {x,y,w,h,surface} = sprites[index];
      const t = (ms-index*step)/dropTime;
      const fall = Math.min(1,t/.78);
      const distance = (1-fall*fall)*Math.min(72,38+h*.22);
      const settling = Math.max(0,(t-.78)/.22);
      const compression = Math.sin(Math.PI*settling)*(1-settling);
      const direction = index%2 ? -1 : 1;
      const contact = fall*fall*(1-settling);
      const center = x+w/2;

      air.save();
      air.globalAlpha = contact*.3;
      air.translate(center,y+h*.82);
      air.scale(w*(.57-.1*fall),h*.28);
      const shadow = air.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#2c240b');
      shadow.addColorStop(1,'transparent');
      air.fillStyle = shadow;
      air.fillRect(-1,-1,2,2);
      air.restore();

      air.save();
      air.globalAlpha = Math.min(1,t*9);
      air.translate(center+direction*6*(1-fall),y+h-distance);
      air.rotate(direction*.06*(1-fall));
      air.scale(1+.022*compression,1-.05*compression);
      air.drawImage(surface,-w/2-padding,-h-padding);
      air.restore();
    }
  }

  const schedule = watchTimelineReveal(figure, backdrop, {
    threshold:.34, duration:servedAt+100, prepare,
    draw(elapsed) {
      if (landed < sprites.length) draw(elapsed);
    },
    release() {
      flight.hidden = true;
      flight.width = 0;
      sprites = emptyLeaf = unserved = null;
    },
  });
  image.addEventListener('load',schedule);
  leaf.addEventListener('load',schedule);
})();
