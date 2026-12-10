(() => {
  const vignette = document.querySelector('.footer-vignette');
  if (!vignette || !('IntersectionObserver' in window)) return;
  const footer = vignette.closest('.muggulu-footer');
  footer.classList.add('muggulu-armed');
  const observer = new IntersectionObserver(([entry]) => {
    footer.classList.toggle('muggulu-in-view', entry.isIntersecting);
    if (entry.isIntersecting) footer.classList.add('muggulu-drawn');
  });
  observer.observe(vignette);
})();
