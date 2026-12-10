(() => {
  const hero = document.querySelector('.welcome');
  const image = hero?.querySelector('.supplied-hero-art img');
  const canvas = hero?.querySelector('.hero-ornament-motion');
  const stage = hero?.querySelector('.hero-stage-art');
  const gate = document.getElementById('entrance');
  if (!canvas || !stage || !image || !gate) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = canvas.getContext('2d', { alpha: false });
  const still = stage.getContext('2d', { alpha: false });
  if (!still) return;
  // Authored normalized regions: left/right bell centers, bell width and y bounds, then toran bounds.
  const maps = {
    phone: [.285, .716, .037, .101, .214, .128, .858, .102, .181, 4],
    tablet: [.269, .735, .026, .104, .283, .132, .866, .106, .209, 4],
    wide: [.260, .739, .025, .099, .284, .123, .876, .103, .204, 4],
    desktop: [.259, .737, .027, .102, .313, .128, .876, .103, .229, 4],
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
  let raf = 0, last = 0, elapsed = 0, visible = false, dirty = true, layout;
  const TAU = Math.PI * 2;
  const smooth = x => { x = Math.max(0, Math.min(x, 1)); return x * x * (3 - 2 * x); };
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
      dirty = false;
      return true;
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
    canvas.classList.remove('is-rendering');
    last=0;
    canvas.width = Math.min(stage.width, Math.round(width * 1.15), 1600);
    const motionDpr = canvas.width / width;
    canvas.height = Math.round(dstHead*motionDpr);
    canvas.style.height = `${dstHead}px`;
    ctx?.setTransform(motionDpr, 0, 0, motionDpr, 0, 0);
    layout = { src, m, width, height:dstHead/head, stageHeight:height, stageDpr:dpr,
      sx:image.naturalWidth/width, sy:native/(dstHead/head), dpr:motionDpr };
    dirty = false;
    return true;
  }
  function tile(x, y, w, h, a, b, dw, dh) {
    if (w > 0 && h > 0 && dw > 0 && dh > 0) {
      ctx.drawImage(image, x * layout.sx, y * layout.sy, w * layout.sx, h * layout.sy, a, b, dw, dh);
    }
  }
  function toran(t, gain) {
    const {m,width,height,dpr} = layout;
    const x0 = m[5] * width, x1 = m[6] * width;
    const top = m[7] * height, bottom = m[8] * height, h = bottom - top;
    const a = top + h * .16, b = top + h * .82;
    const n = Math.min(52, Math.max(26, Math.ceil((x1 - x0) / 15)));
    const pixel = 1 / dpr;
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, arch = u * m[9];
      const anchors = Math.pow(Math.sin(Math.PI * (arch % 1)), .8);
      const offset = (Math.sin(t * TAU / 8.9 + Math.floor(arch) * 1.43) * 3.3
        + Math.sin(t * TAU / 6.7 + arch * 2.1) * 1.05) * anchors * gain;
      const x = Math.round((x0 + (x1-x0) * i / n) * dpr) * pixel;
      const next = Math.round((x0 + (x1-x0) * (i+1) / n) * dpr) * pixel;
      const w = next - x;
      tile(x,top,w,a-top,x,top,w,a-top+offset);
      tile(x,a,w,b-a,x,a+offset,w,b-a);
      tile(x,b,w,bottom-b,x,b+offset,w,bottom-b-offset);
    }
  }
  function bell(center, t, gain, index) {
    const {m,width,height,dpr} = layout;
    const x0 = (center-m[2]) * width, x1 = (center+m[2]) * width, w=x1-x0;
    const top = m[3]*height, bottom = m[4]*height, span=bottom-top;
    const a=x0+w*.20, b=x1-w*.20, pixel=1/dpr;
    const tip = Math.min(8.8, Math.max(3.15, height*.0075))
      * Math.sin(t * TAU / (index ? 8.8 : 7.6) + (index ? 1.73 : 0)) * gain;
    const rows=16;
    for (let i=0; i<rows; i++) {
      const u=(i+.5)/rows;
      const y=Math.round((top+span*i/rows)*dpr)*pixel;
      const end=Math.round((top+span*(i+1)/rows)*dpr)*pixel;
      const dy=end-y;
      // Chain mount stays fixed; soften only the blank wall beyond the clapper.
      const offset=tip*Math.min(u/.76,1)*(1-smooth((u-.86)/.14));
      tile(x0,y,a-x0,dy,x0,y,a-x0+offset,dy);
      tile(a,y,b-a,dy,a+offset,y,b-a,dy);
      tile(b,y,x1-b,dy,b+offset,y,x1-b-offset,dy);
    }
  }
  const active = () => visible && gate.hidden && !reduce.matches && !document.hidden;
  function tick(now) {
    raf=0;
    if (!active() || !ctx) return;
    if (dirty && !size()) return;
    if (last && now-last<33) { raf=requestAnimationFrame(tick); return; }
    const firstFrame=!last;
    if (!firstFrame) elapsed+=Math.min(now-last,70);
    last=now;
    const {width,dpr,m} = layout, h=canvas.height/dpr;
    tile(0,0,width,h,0,0,width,h);
    const gain=smooth(elapsed/1150), t=elapsed/1000;
    toran(t,gain);bell(m[0],t,gain,0);bell(m[1],t,gain,1);
    if (firstFrame) canvas.classList.add('is-rendering');
    raf=requestAnimationFrame(tick);
  }
  function update() {
    const play=active();
    if (play && ctx && !raf) { last=0;raf=requestAnimationFrame(tick); }
    if (!play && raf) { cancelAnimationFrame(raf);raf=0; }
    if (reduce.matches) canvas.classList.remove('is-rendering');
  }
  function reframe() {
    dirty=true;size();update();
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
