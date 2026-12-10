(() => {
  const root = document.documentElement;
  const control = document.querySelector('.language-switch');
  const buttons = [...control.querySelectorAll('[data-language]')];
  const title = document.title;
  const key = 'temple-garden-language';
  const fields = [];
  for (const [dataset, attr] of [['te', null], ['teLabel', 'aria-label'], ['teAlt', 'alt']]) {
    const selector = '[data-' + dataset.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()) + ']';
    for (const node of document.querySelectorAll(selector)) {
      fields.push({node, attr, en: attr ? node.getAttribute(attr) : node.textContent, te:node.dataset[dataset]});
    }
  }
  function setLanguage(language, persist = false) {
    const te = language === 'te';
    root.lang = te ? 'te' : 'en';
    document.title = te ? 'యజ్ఞ – మానస · గృహప్రవేశ ఆహ్వానం' : title;
    for (const {node, attr, en, te: translation} of fields) {
      const value = te ? translation : en;
      if (attr) node.setAttribute(attr, value);
      else node.textContent = value;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === root.lang)));
    if (persist) {
      try { localStorage.setItem(key, root.lang); } catch {}
      document.dispatchEvent(new Event('invitationlanguagechange'));
    }
  }
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  setLanguage(saved);
  for (const button of buttons) button.addEventListener('click', () => setLanguage(button.dataset.language, true));
  control.hidden = false;
})();
