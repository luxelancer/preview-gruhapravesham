(() => {
  const root = document.documentElement;
  const control = document.querySelector('.language-switch');
  const buttons = [...control.querySelectorAll('[data-language]')];
  const fields = [];
  // The initial document is already in Telugu, including its accessible labels.
  for (const [dataset, attr] of [['en', null], ['enLabel', 'aria-label'], ['enAlt', 'alt']]) {
    const selector = '[data-' + dataset.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()) + ']';
    for (const node of document.querySelectorAll(selector)) {
      fields.push({node, attr, te: attr ? node.getAttribute(attr) : node.textContent, en:node.dataset[dataset]});
    }
  }
  function setLanguage(language) {
    const te = language === 'te';
    root.lang = te ? 'te' : 'en';
    for (const {node, attr, en, te: telugu} of fields) {
      const value = te ? telugu : en;
      if (attr) node.setAttribute(attr, value);
      else node.textContent = value;
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === root.lang)));
  }
  for (const button of buttons) {
    button.addEventListener('click', () => {
      setLanguage(button.dataset.language);
      document.dispatchEvent(new Event('invitationlanguagechange'));
    });
  }
  control.hidden = false;
})();
