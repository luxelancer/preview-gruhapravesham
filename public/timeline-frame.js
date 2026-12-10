import { createOrnamentMotion } from './ornament-motion.js';

(() => {
  const scenery = document.querySelector('.timeline-scenery');
  if (!scenery) return;
  const image = scenery.querySelector('.timeline-reference img');
  const frame = scenery.querySelector('.timeline-frame');
  const breeze = scenery.querySelector('.timeline-breeze');
  const ctx = frame.getContext('2d', { alpha: false });
  if (!ctx) return;
  const motion = createOrnamentMotion(breeze);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Hanging lengths are expressed in image-width units, independent of crop ratio.
  const hem={ phone:.188,tablet:.190,landscape:.104,laptop:.105,desktop:.104,wide:.075 };
  const canObserve = 'IntersectionObserver' in window;
  let source, width, height, pending = 0;
  let near = !canObserve, visible = !canObserve;
  function render() {
    pending = 0;
    if (!near) return;
    const sw = image.naturalWidth, sh = image.naturalHeight;
    const w = scenery.clientWidth, h = scenery.clientHeight;
    if (!image.complete || !sw || !sh || !w || !h) return;
    const name = image.currentSrc.split('/').pop().split('.')[0];
    const leafDepth = hem[name];
    if (!leafDepth || (name===source && width===w && height===h)) return;
    source = name; width = w; height = h;
    const dpr = Math.min(devicePixelRatio || 1, 1.6, 2200 / w, 3400 / h);
    const W = frame.width = Math.round(w*dpr);
    const H = frame.height = Math.round(h*dpr);
    const nativeHeight = Math.round(sh*W/sw);
    const room = H-nativeHeight;
    const sourceScale=sh/nativeHeight;
    function drawBand(start,end,y,length) {
      if (length<=0) return;
      ctx.drawImage(image,0,start*sourceScale,sw,(end-start)*sourceScale,0,y,W,length);
    }
    // Repeat only the quiet span of texture between the original column reliefs.
    // Both visible ends retain their source proportions and meet the extension.
    if (room>=0) {
      const cut=Math.round(nativeHeight*.55);
      const band=Math.max(1,Math.min(Math.round(nativeHeight*.065),Math.round(W*.055)));
      const quarters=4*Math.max(1,Math.round(room/(4*band)));
      const seam=[cut,cut+band,cut,cut-band,cut];
      drawBand(0,cut,0,cut);
      for (let i=0;i<quarters;i++) {
        const y=cut+Math.round(room*i/quarters);
        const length=cut+Math.round(room*(i+1)/quarters)-y;
        const start=seam[i%4], end=seam[i%4+1];
        if (start<end) drawBand(start,end,y,length);
        else {
          ctx.save();
          ctx.translate(0,y+length);
          ctx.scale(1,-1);
          drawBand(end,start,0,length);
          ctx.restore();
        }
      }
      drawBand(cut,nativeHeight,cut+room,nativeHeight-cut);
    } else {
      // Shorten only the empty middle when the available space is smaller than the source.
      const top=Math.min(Math.round(nativeHeight*.26),Math.round(H*.45));
      const bottom=Math.min(Math.round(nativeHeight*.20),Math.round(H*.45));
      drawBand(0,top,0,top);
      drawBand(top,nativeHeight-bottom,top,H-top-bottom);
      drawBand(nativeHeight-bottom,nativeHeight,H-bottom,bottom);
    }
    const portrait = name === 'phone' || name === 'tablet';
    const inset = portrait ? .067 : name === 'wide' ? .024 : .037;
    const rope = portrait ? .02 : .011;
    const rows = Math.min(H, Math.ceil(W * (rope + (leafDepth - rope) * 1.29 + .01)));
    motion.setScene({
      source:frame, rows, width:w, height:rows * h / H,
      foliage:[inset,1-inset,rope,leafDepth], drapes:portrait ? 2 : name === 'wide' ? 6 : 4,
    });
    scenery.classList.add('is-fitted');
    sync();
  }
  const queue = () => {if (near && !pending) pending = requestAnimationFrame(render);};
  function sync() {
    const play = visible && !reduce.matches && !document.hidden && Boolean(source);
    scenery.classList.toggle('is-breezy', play);
    motion.setPlaying(play);
  }
  if (canObserve) {
    new IntersectionObserver(([entry])=>{
      near=entry.intersectionRatio>=.01;
      queue();
    },{threshold:.01}).observe(scenery);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    observer.observe(breeze);
  }
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(scenery);
  image.addEventListener('load',queue);
  window.addEventListener('resize',queue,{passive:true});
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener?.('change',sync);
  queue();
})();
