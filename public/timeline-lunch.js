import { watchTimelineReveal } from './timeline-reveal.js';

(() => {
  const figure = document.querySelector('.timeline-lunch-art');
  if (!figure) return;
  const image = figure.querySelector('img');
  const canvas = figure.querySelector('.timeline-lunch-reveal');
  const context = canvas.getContext('2d');
  if (!context) return;

  const width = 760, height = 570;
  const tileWidth = width / 2, tileHeight = height / 2, columns = 4;
  const lead = 140, servingTime = 300, gap = 30;
  const step = servingTime + gap;
  // Vertical extents of the food masks, including their contact shadows.
  const portions = [
    [66,128], [57,136], [70,134], [81,156], [111,176], [131,211],
    [107,171], [158,202], [193,233], [151,251], [186,247], [115,205],
  ];
  const servedAt = lead + (portions.length - 1) * step + servingTime;
  const leaf = new Image(), atlas = new Image();
  leaf.decoding = atlas.decoding = 'async';
  let atlasRequested = false, settled, preview, served, lastProgress;

  function maskLayer() {
    const surface = document.createElement('canvas');
    surface.width = tileWidth;
    surface.height = tileHeight;
    return surface.getContext('2d');
  }

  // The first atlas tile exposes the original leaf and cup. Each other tile
  // exposes one portion. Together they cover every pixel of the photograph.
  function drawTile(target, index) {
    const x = index % columns * tileWidth;
    const y = Math.floor(index / columns) * tileHeight;
    target.drawImage(atlas,x,y,tileWidth,tileHeight,0,0,tileWidth,tileHeight);
  }

  function prepare() {
    if (!leaf.src) leaf.src = 'art/timeline-lunch-leaf.webp';
    if (!atlasRequested) {
      atlasRequested = true;
      // A CDN can change PNG transparency, which would reveal the wrong areas.
      import('./timeline-lunch-mask.js').then(({default:source}) => { atlas.src = source; }).catch(() => {});
    }
    if ([image,leaf,atlas].some(asset => !asset.complete || !asset.naturalWidth) ||
      atlas.naturalWidth !== columns * tileWidth ||
      atlas.naturalHeight !== Math.ceil((portions.length + 1) / columns) * tileHeight) return false;
    settled ??= maskLayer();
    preview ??= maskLayer();
    if (!settled || !preview) return false;

    const rasterWidth = Math.min(width, Math.max(1, Math.round(image.clientWidth * Math.min(devicePixelRatio,2))));
    canvas.width = rasterWidth;
    canvas.height = Math.round(rasterWidth * height / width);
    context.setTransform(canvas.width / width,0,0,canvas.height / height,0,0);
    settled.globalCompositeOperation = 'source-over';
    settled.clearRect(0,0,tileWidth,tileHeight);
    drawTile(settled,0);
    settled.globalCompositeOperation = 'lighter';
    served = 0;
    lastProgress = -1;
    return true;
  }

  // The full meal stays in the responsive image. Only unserved regions of the
  // empty leaf cover it, so the underlying leaf never changes scale or position.
  function paint(mask) {
    context.clearRect(0,0,width,height);
    context.drawImage(leaf,0,0,width,height);
    context.globalCompositeOperation = 'destination-out';
    context.drawImage(mask.canvas,0,0,width,height);
    context.globalCompositeOperation = 'source-over';
  }

  const ease = progress => progress * progress * (3 - 2 * progress);

  function draw(time) {
    const elapsed = time - lead;
    const previous = served;
    while (served < portions.length && elapsed >= served * step + servingTime) {
      served += 1;
      drawTile(settled,served);
    }
    if (served === portions.length) {
      if (served !== previous) context.clearRect(0,0,width,height);
      return;
    }

    const progress = Math.max(0,(elapsed - served * step) / servingTime);
    if (served === previous && progress === lastProgress) return;
    lastProgress = progress;
    if (!progress) {
      paint(settled);
      return;
    }

    // Ease in the upper edge just ahead of the base. The soft gradient follows
    // the portion's silhouette as it becomes visible and keeps adjacent food fixed.
    const [top,bottom] = portions[served];
    const fade = preview.createLinearGradient(0,top,0,bottom);
    fade.addColorStop(0,'rgba(0,0,0,' + ease(Math.min(1,progress * 1.18)) + ')');
    fade.addColorStop(1,'rgba(0,0,0,' + ease(Math.max(0,(progress - .15) / .85)) + ')');
    preview.clearRect(0,0,tileWidth,tileHeight);
    drawTile(preview,served + 1);
    preview.globalCompositeOperation = 'destination-in';
    preview.fillStyle = fade;
    preview.fillRect(0,0,tileWidth,tileHeight);
    preview.globalCompositeOperation = 'lighter';
    preview.drawImage(settled.canvas,0,0);
    preview.globalCompositeOperation = 'source-over';
    paint(preview);
  }

  const schedule = watchTimelineReveal(figure,canvas,{
    threshold:.34, duration:servedAt + 100, prepare, draw,
  });
  for (const asset of [image,leaf,atlas]) asset.addEventListener('load',schedule);
})();
