(() => {
  const footer = document.querySelector('.muggulu-footer');
  if (!footer || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  footer.classList.add('muggulu-armed');
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      footer.classList.add('muggulu-drawn');
      observer.disconnect();
    }
  }, { threshold: .18 });
  observer.observe(footer);
})();
