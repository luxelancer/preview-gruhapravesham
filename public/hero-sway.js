import { createOrnamentMotion } from './ornament-motion.js';

(() => {
  const hero = document.querySelector('.welcome');
  const image = hero?.querySelector('.supplied-hero-art img');
  const canvas = hero?.querySelector('.hero-ornament-motion');
  const stage = hero?.querySelector('.hero-stage-art');
  const gate = document.getElementById('entrance');
  if (!canvas || !stage || !image || !gate) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const still = stage.getContext('2d', { alpha: false });
  if (!still) return;
  const motion = createOrnamentMotion(canvas);
  // Garland edges, rope and leaf tips, followed by the bell pivots and travel bounds.
  // Heights and widths are measured in source-image width units.
  const maps = {
    phone: { foliage:[.137,.863,.177,.302], bell:[.285,.717,.171,.047,.222], tassels:[.445,.343] },
    tablet: { foliage:[.128,.871,.082,.169], bell:[.268,.733,.078,.036,.144], tassels:[.253,.194] },
    wide: { foliage:[.113,.886,.069,.139], bell:[.258,.740,.065,.034,.119], tassels:[.215,.166] },
    desktop: { foliage:[.117,.882,.066,.134], bell:[.258,.737,.062,.034,.120], tassels:[.214,.158] },
  };
  // Reshape the spacing between motifs, not the whole photo. Keep the carved
  // header, central opening and rangoli in separate continuous vertical bands.
  const joins = {
    phone: [.222,.552,.710,.622],
    tablet: [.315,.768,.936,.772],
    wide: [.315,.758,.938,.774],
    desktop: [.320,.804,.963,.800],
  };
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  // Everything above this point in the phone artwork includes the carved frame or rangoli.
  const phoneFloorTail = .875;
  let visible = false, layout;
  function size() {
    const src = image.currentSrc.split('/').pop();
    const key = src?.replace(/^hero-temple-/, '').replace(/\.webp$/, '');
    const m = maps[key], edges = joins[key];
    if (!m || !edges || !image.complete || !image.naturalWidth || !hero.clientWidth) return false;
    hero.classList.add('is-framed');
    const width=hero.clientWidth, height=stage.clientHeight, native=image.naturalHeight;
    const fitted = width * native / image.naturalWidth;
    const dpr = Math.min(devicePixelRatio || 1, width < 640 ? 1.35 : 1.45, 2400 / width, 2450 / height);
    if (layout?.src === src && layout.width === width && layout.stageHeight === height && layout.stageDpr === dpr) {
      return;
    }
    stage.width=Math.round(width*dpr);
    stage.height=Math.round(height*dpr);
    const [head, floor, motif, floorAim] = edges;
    const preservePhone = key === 'phone' && fitted * phoneFloorTail < height;
    const ratio = fitted/height;
    const close = 1 - Math.min(Math.abs(ratio-1)*3, 1);
    const dstHead = preservePhone ? fitted * head : clamp(fitted*head, height*head*.86, height*head*1.13);
    const dstFloor = height*(floor*close + floorAim*(1-close));
    const dstMotif = Math.min(height*.977, dstFloor + Math.min(fitted, height*1.04)*(motif-floor));
    const from = preservePhone ? [0, phoneFloorTail, 1] : [0, head, floor, motif, 1];
    const to = preservePhone ? [0, fitted * phoneFloorTail, height] : [0, dstHead, dstFloor, dstMotif, height];
    for (let i=0;i<from.length-1;i++) {
      const y0=Math.round(from[i]*native),y1=Math.round(from[i+1]*native);
      const a=Math.round(to[i]*stage.height/height),b=Math.round(to[i+1]*stage.height/height);
      still.drawImage(image,0,y0,image.naturalWidth,y1-y0,0,a,stage.width,b-a);
    }
    // Map ornament anchors through the same vertical bands as the static artwork.
    const [left,right,rope,tips] = m.foliage;
    const [bellLeft,bellRight,pivot,bellMargin,bellLength] = m.bell;
    const mapY = y => {
      const nativeY = y * image.naturalWidth / native;
      const band = from.findIndex((end,index) => index > 0 && nativeY <= end);
      if (band < 1) return 1;
      return (to[band - 1] + (to[band] - to[band - 1]) *
        (nativeY - from[band - 1]) / (from[band] - from[band - 1])) / width;
    };
    const top = mapY(rope), bottom = mapY(tips);
    const bellTop = mapY(pivot), bellEnd = mapY(pivot + bellLength);
    const hanging = m.tassels.map(mapY);
    const end = Math.max(top + (bottom - top) * 1.29, bellEnd, ...hanging);
    const bandHeight = Math.min(height, Math.ceil(width * (end + .012)));
    const rows = Math.min(stage.height, Math.round(stage.height * bandHeight / height));
    motion.setScene({
      source:stage, rows, width, height:rows * height / stage.height, drapes:0, hanging,
      foliage:[left,right,top,bottom],
      bells:[[bellLeft,bellTop,bellMargin,bellEnd-bellTop],[bellRight,bellTop,bellMargin,bellEnd-bellTop]],
    });
    layout = {src, width, stageHeight:height, stageDpr:dpr};
  }
  function update() {
    motion.setPlaying(visible && gate.hidden && !reduce.matches && !document.hidden);
  }
  function reframe() {
    size();
    update();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(canvas);
  } else {
    visible=true;update();
  }
  new MutationObserver(update).observe(gate,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',reframe,{passive:true});
  image.addEventListener('load',reframe);
  reduce.addEventListener?.('change',update);
  document.addEventListener('visibilitychange',update);
  reframe();
})();
