(() => {
  const scenery = document.querySelector('.timeline-scenery');
  if (!scenery) return;
  const image = scenery.querySelector('img');
  const frame = scenery.querySelector('.timeline-frame');
  const breeze = scenery.querySelector('.timeline-breeze');
  const ctx = frame.getContext('2d', { alpha: false, willReadFrequently: true });
  const motion = breeze.getContext('2d');
  if (!ctx || !motion) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Hanging lengths are expressed in image-width units, independent of crop ratio.
  const hem={ phone:.188,tablet:.190,landscape:.104,laptop:.105,desktop:.104,wide:.075 };
  let source, wave, width, height, animation = 0, pending = 0, visible = false;
  let last = -Infinity, startedAt = 0;
  const ease = t => {t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const envelope = (y,a,b,end,tail) => ease((y-a)/(b-a))*(1-ease((y-end)/(tail-end)));
  function render() {
    pending = 0;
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
    const scale = W/sw;
    const nativeHeight = Math.round(sh*scale);
    const room = H-nativeHeight;
    const base = document.createElement('canvas');
    base.width = W;
    base.height = nativeHeight;
    const paint = base.getContext('2d', {willReadFrequently:true});
    paint.drawImage(image,0,0,W,nativeHeight);
    const stillPixels = new Uint32Array(paint.getImageData(0,0,W,nativeHeight).data.buffer);
    const expanded = ctx.createImageData(W,H);
    const output = new Uint32Array(expanded.data.buffer);
    // Repeat only the quiet span of texture between the original column reliefs.
    // Both visible ends retain their source proportions and meet the extension.
    const cut=Math.round(nativeHeight*.55);
    const band=Math.min(Math.round(nativeHeight*.065),Math.round(W*.055));
    const cycles=Math.max(1,Math.round(room/(Math.max(1,4*band))));
    const upper=Math.round(nativeHeight*.26);
    const lower=Math.round(nativeHeight*.80);
    const joined=lower+room;
    for(let y=0;y<H;y++){
      let sy;
      if (room>=0) {
        sy=y<cut ? y : y>=cut+room ? y-room
          : cut+Math.round(band*Math.sin(2*Math.PI*cycles*(y-cut)/room));
      } else {
        // Very large displays may need less empty parchment, not smaller ornaments.
        sy=y<upper ? y : y>=Math.max(upper,joined) ? y-room
          : Math.round(upper+(lower-upper)*(y-upper)/(joined-upper));
      }
      const row=stillPixels.subarray(sy*W,(sy+1)*W);
      output.set(row,y*W);
    }
    ctx.putImageData(expanded,0,0);
    const start=0, end=Math.ceil((leafDepth+.036)*W);
    const ratio = Math.min(1, 680/W);
    const bw = breeze.width = Math.round(W*ratio);
    const bh = breeze.height = Math.round((end-start)*ratio);
    breeze.style.top = (start*100/H)+'%';
    breeze.style.height = ((end-start)*100/H)+'%';
    const still = document.createElement('canvas');
    still.width=bw; still.height=bh;
    const stillContext=still.getContext('2d',{willReadFrequently:true});
    stillContext.drawImage(frame,0,start,W,end-start,0,0,bw,bh);
    const data=stillContext.getImageData(0,0,bw,bh).data;
    const next=motion.createImageData(bw,bh);
    const cols=Array.from({length:bw},(_,x)=>{
      const u=x/(bw-1), edge=name==='phone'||name==='tablet'?.061:.037;
      return [ease((u-edge)/.032)*ease((1-edge-u)/.032),Math.sin(u*2*Math.PI),Math.cos(u*2*Math.PI)];
    });
    const rows=Array.from({length:bh},(_,y)=>
      envelope(y*(end-start)/(bh-1)/W,leafDepth*.21,leafDepth*.83,leafDepth,leafDepth+.028));
    wave={bw,bh,data,next,cols,rows,amp:Math.min(6,Math.max(3.3,w*.007))*bw/w};
    scenery.classList.add('is-fitted');
    sync();
  }
  const queue = () => {if (!pending) pending = requestAnimationFrame(render);};
  function sway(now) {
    animation=0;
    if (!visible || reduce.matches || document.hidden || !wave) return;
    if (!startedAt) startedAt=now;
    if (now-last >= 26) {
      last=now;
      const {bw,bh,data,next,cols,rows,amp} = wave;
      const target=next.data, t=now*.001;
      const force=amp*ease((now-startedAt)/550);
      const main=Math.sin(t*.95+.28), ripple=Math.sin(t*.72+1.1), drift=Math.cos(t*.72+1.1);
      for(let y=1;y<bh-1;y++) {
        const weight=rows[y];
        if(weight<.003) continue;
        for(let x=1;x<bw-1;x++) {
          const [edge,sin,cos]=cols[x], influence=weight*edge;
          const i=(y*bw+x)*4;
          if(influence<.006) {target[i+3]=0;continue;}
          const lift=main*.52+(ripple*cos+drift*sin)*.48;
          const dx=force*influence*lift;
          const dy=force*influence*.37*(main-.5*lift);
          const fx=Math.max(0,Math.min(bw-1.001,x-dx)), fy=Math.max(0,Math.min(bh-1.001,y-dy));
          const sx=fx|0, sy0=fy|0, mx=fx-sx,my=fy-sy0;
          const p=(sy0*bw+sx)*4, q=p+bw*4;
          for(let k=0;k<3;k++) {
            const upper=data[p+k]+(data[p+k+4]-data[p+k])*mx;
            const lower=data[q+k]+(data[q+k+4]-data[q+k])*mx;
            target[i+k]=upper+(lower-upper)*my;
          }
          target[i+3]=Math.round(255*ease(influence*4.2)*ease((now-startedAt)/470));
        }
      }
      motion.putImageData(next,0,0);
      breeze.dataset.motion='swaying';
    }
    animation=requestAnimationFrame(sway);
  }
  function sync() {
    if (animation) cancelAnimationFrame(animation);
    animation=0;
    startedAt=0;
    last=-Infinity;
    motion.clearRect(0,0,breeze.width,breeze.height);
    breeze.dataset.motion='still';
    scenery.classList.toggle('is-breezy',Boolean(visible&&!reduce.matches&&!document.hidden&&wave));
    if (visible && !reduce.matches && !document.hidden && wave) animation=requestAnimationFrame(sway);
  }
  if ('IntersectionObserver' in window) {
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
