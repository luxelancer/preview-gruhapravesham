(() => {
  const vignette = document.querySelector('.footer-vignette');
  if (!vignette || !('IntersectionObserver' in window)) return;
  const footer = vignette.closest('.muggulu-footer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let inView=false, frame=0, value=0, last=0;
  function move(now) {
    frame=0;
    if (!inView || reduce.matches) return;
    const {top,height} = footer.getBoundingClientRect();
    const target=Math.max(-1,Math.min(1,(innerHeight*.53-top-height*.48)/(innerHeight*.6+height*.32)));
    const delta=target-value;
    if (Math.abs(delta)<.002) return;
    value+=delta*(1-Math.exp(-Math.min(last ? now-last : 16,50)/76));
    last=now;
    footer.style.setProperty('--scene-depth',value.toFixed(4));
    frame=requestAnimationFrame(move);
  }
  function queue() {
    if (inView && !reduce.matches && !frame) {
      last=0;
      frame=requestAnimationFrame(move);
    }
  }
  footer.classList.add('muggulu-armed');
  const observer = new IntersectionObserver(([entry]) => {
    inView=entry.isIntersecting;
    footer.classList.toggle('muggulu-in-view',inView);
    if (!inView) {
      footer.classList.remove('muggulu-drawn');
      cancelAnimationFrame(frame);
      frame=0;
      return;
    }
    if (entry.intersectionRatio >= .42) footer.classList.add('muggulu-drawn');
    queue();
  }, {threshold:[0,.42]});
  observer.observe(vignette);
  const signature = footer.querySelector('.footer-signature');
  if (signature) {
    const name = signature.querySelector('.signature-name');
    const baseline = signature.querySelector('.signature-baseline');
    const outline = signature.querySelector('.signature-ink text');

    function positionOutline() {
      const [line, nextLine] = name.getClientRects();
      const ready = !reduce.matches && Boolean(line?.width) && !nextLine;
      signature.classList.toggle('signature-ink-ready', ready);
      if (!ready) return;

      // Use the live text's position and baseline so the outline and fill share the same glyphs.
      const {left, top} = outline.ownerSVGElement.getBoundingClientRect();
      outline.setAttribute('x', line.left - left);
      outline.setAttribute('y', baseline.getBoundingClientRect().top - top);
      outline.textContent = name.textContent;
    }

    signature.classList.add('footer-signature-ready');
    const revealSignature = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) signature.classList.remove('signature-in-view');
      else if (entry.intersectionRatio >= .55) signature.classList.add('signature-in-view');
    }, {threshold:[0,.55]});
    revealSignature.observe(signature);
    positionOutline();
    if ('ResizeObserver' in window) new ResizeObserver(positionOutline).observe(name.parentElement);
    document.fonts?.addEventListener('loadingdone', positionOutline);
    reduce.addEventListener?.('change', positionOutline);
    document.addEventListener('invitationlanguagechange', () => {
      if (name.textContent === outline.textContent) return;
      signature.classList.remove('signature-ink-ready');
      positionOutline();
    });
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue,{passive:true});
  reduce.addEventListener?.('change',queue);
})();
