// Language switch: English (en/) vs Chinese–Japanese (site root).
// The choice is saved in localStorage; a saved choice sends visitors to the matching page.
(function () {
  'use strict';
  const KEY = 'yang-lang';
  const isEn = document.documentElement.lang.startsWith('en');
  const page = (location.pathname.split('/').pop() || 'index.html');
  const target = lang => (lang === 'en' ? (isEn ? '' : 'en/') : (isEn ? '../' : '')) +
    (page === 'index.html' ? '' : page) + location.hash;

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if ((saved === 'en' && !isEn) || (saved === 'zhja' && isEn)) {
    location.replace(target(saved) || './');
    return;
  }

  function mount() {
    const nav = document.querySelector('.site-nav');
    if (!nav) return;
    const box = document.createElement('div');
    box.className = 'lang-switch';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Language / 语言');
    [['en', 'En'], ['zhja', 'ZhJa']].forEach(([lang, label]) => {
      const a = document.createElement('a');
      a.textContent = label;
      a.lang = lang === 'en' ? 'en' : 'zh-CN';
      const here = (lang === 'en') === isEn;
      if (here) a.setAttribute('aria-current', 'true');
      a.href = here ? location.href : (target(lang) || './');
      a.addEventListener('click', () => {
        try { localStorage.setItem(KEY, lang); } catch (e) {}
        if (!here) a.href = target(lang) || './';
      });
      box.appendChild(a);
    });
    nav.after(box);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
