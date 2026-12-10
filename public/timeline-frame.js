(() => {
  const scenery = document.querySelector('.timeline-scenery');
  if (!scenery) return;
  const image = scenery.querySelector('.timeline-reference img');
  const frame = scenery.querySelector('.timeline-frame');
  const breeze = scenery.querySelector('.timeline-breeze');
  const ctx = frame.getContext('2d', { alpha: false });
  const motion = breeze.getContext('2d');
  if (!ctx || !motion) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Hanging lengths are expressed in image-width units, independent of crop ratio.
  const hem={ phone:.188,tablet:.190,landscape:.104,laptop:.105,desktop:.104,wide:.075 };
  const canObserve = 'IntersectionObserver' in window;
  let source, wave, width, height, animation = 0, pending = 0;
  let near = !canObserve, visible = !canObserve;
  let last = -Infinity, startedAt = 0;
  const ease = t => {t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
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
    const end=Math.ceil((leafDepth+.036)*W);
    const ratio = Math.min(1, 640/W);
    const bw = breeze.width = Math.round(W*ratio);
    const bh = breeze.height = Math.round(end*ratio);
    breeze.style.height = (end*100/H)+'%';
    const still = document.createElement('canvas');
    still.width=bw;
    still.height=bh;
    still.getContext('2d').drawImage(frame,0,0,W,end,0,0,bw,bh);
    const inset=name==='phone'||name==='tablet'?.061:.037;
    const left=Math.round(bw*inset), right=bw-left;
    const count=Math.min(48,Math.max(24,Math.round(bw/12)));
    const strips=Array.from({length:count},(_,i)=>{
      const u=(i+.5)/count;
      const x=left+Math.round((right-left)*i/count);
      const next=left+Math.round((right-left)*(i+1)/count);
      return {x,w:next-x,phase:u*2*Math.PI,weight:ease(u/.08)*ease((1-u)/.08)};
    });
    wave={still,strips,top:Math.round(bh*.20),tips:Math.round(bh*.82),bottom:bh,amp:Math.min(5,w*.007)*bw/w};
    scenery.classList.add('is-fitted');
    sync();
  }
  const queue = () => {if (near && !pending) pending = requestAnimationFrame(render);};
  function sway(now) {
    animation=0;
    if (!visible || reduce.matches || document.hidden || !wave) return;
    if (!startedAt) startedAt=now;
    if (now-last >= 30) {
      last=now;
      const {still,strips,top,tips,bottom,amp} = wave;
      const t=now*.001;
      const force=amp*ease((now-startedAt)/550);
      const pulse=Math.sin(t*.95+.28)*.42;
      // Pin the rope and blend the moving leaf tips back into the static paper at the bottom.
      for (const {x,w,phase,weight} of strips) {
        if (!w) continue;
        const offset=force*weight*(pulse+Math.sin(t*.72+phase)*.58);
        motion.drawImage(still,x,top,w,tips-top,x,top,w,tips-top+offset);
        motion.drawImage(still,x,tips,w,bottom-tips,x,tips+offset,w,bottom-tips-offset);
      }
    }
    animation=requestAnimationFrame(sway);
  }
  function sync() {
    if (animation) cancelAnimationFrame(animation);
    animation=0;
    startedAt=0;
    last=-Infinity;
    motion.clearRect(0,0,breeze.width,breeze.height);
    scenery.classList.toggle('is-breezy',Boolean(visible&&!reduce.matches&&!document.hidden&&wave));
    if (visible && !reduce.matches && !document.hidden && wave) animation=requestAnimationFrame(sway);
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
