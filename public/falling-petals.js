(() => {
  const petals = document.querySelector('.falling-petals');
  const toggle = document.querySelector('.petal-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = true;

  function update() {
    toggle.hidden = reducedMotion.matches;
    petals.hidden = reducedMotion.matches || !enabled;
    toggle.setAttribute('aria-pressed', String(enabled));
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    update();
  });
  reducedMotion.addEventListener('change', update);
  update();
})();
