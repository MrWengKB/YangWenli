(function () {
  'use strict';

  // Columns are found by header name, so adding a column (e.g. 日语) needs no code change.
  const COLUMN_RULES = [
    ['note', /备注|附注|^notes?$/i],
    ['book', /^book$/i],
    ['ja', /日语|日文|日本語|^ja(panese)?$/i],
    ['id', /序号|编号|^id$|^no\.?$/i],
    ['text', /语录|正文|中文|^text$|^zh$|^quote$/i],
    ['source', /篇|章|出处|^source$/i],
    ['theme', /主题|分类|^theme$/i],
  ];

  const $ = sel => document.querySelector(sel);
  const EN = document.documentElement.lang.startsWith('en');
  const T = EN ? {
    all: 'All', copy: 'Copy link to this quote', fail: 'Could not load the quotes. Please refresh and try again.',
    total: n => `${n} quotes`, filtered: (n, t) => `Showing ${n} of ${t} quotes`, dash: '— ',
  } : {
    all: '全部', copy: '复制本句链接', fail: '语录加载失败，请稍后刷新重试。',
    total: n => `共 ${n} 句`, filtered: (n, t) => `筛选出 ${n} / ${t} 句`, dash: '—— ',
  };
  const CSV = document.body.dataset.csv || 'quotes-zh-ja.csv';
  const state = { quotes: [], theme: '', book: '', query: '', jaOnly: false };

  function mapColumns(header) {
    const map = {};
    header.forEach((h, i) => {
      const name = h.trim();
      for (const [key, re] of COLUMN_RULES) {
        if (map[key] === undefined && re.test(name)) { map[key] = i; return; }
      }
    });
    return map;
  }

  function bookOf(source) {
    const m = source.match(/《([^》]+)》/);
    return m ? m[1] : '';
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function load(rows) {
    const map = mapColumns(rows[0]);
    const get = (r, k) => (map[k] !== undefined && r[map[k]] !== undefined ? r[map[k]].trim() : '');
    state.quotes = rows.slice(1).map((r, i) => {
      const q = {
        id: get(r, 'id') || String(i + 1),
        text: get(r, 'text'),
        ja: get(r, 'ja'),
        source: get(r, 'source'),
        theme: get(r, 'theme'),
        note: get(r, 'note'),
      };
      q.book = get(r, 'book') || bookOf(q.source);
      q.search = (q.text + ' ' + q.ja + ' ' + q.source + ' ' + q.theme + ' ' + q.note).toLowerCase();
      return q;
    }).filter(q => q.text);
  }

  function buildControls() {
    const themes = [...new Set(state.quotes.map(q => q.theme).filter(Boolean))];
    const counts = {};
    state.quotes.forEach(q => { counts[q.theme] = (counts[q.theme] || 0) + 1; });
    themes.sort((a, b) => counts[b] - counts[a]);
    const box = $('#themes');
    const addChip = (value, label) => {
      const b = el('button', 'chip', label);
      b.type = 'button';
      b.dataset.value = value;
      b.addEventListener('click', () => { state.theme = value; render(); });
      box.appendChild(b);
    };
    addChip('', T.all);
    themes.forEach(t => addChip(t, `${t} ${counts[t]}`));

    const books = [...new Set(state.quotes.map(q => q.book).filter(Boolean))];
    const sel = $('#book');
    books.forEach(b => { const o = el('option', '', b); o.value = b; sel.appendChild(o); });
    sel.addEventListener('change', () => { state.book = sel.value; render(); });

    $('#search').addEventListener('input', e => { state.query = e.target.value.trim().toLowerCase(); render(); });

    if (state.quotes.some(q => q.ja)) {
      $('#ja-only-wrap').hidden = false;
      $('#ja-only').addEventListener('change', e => { state.jaOnly = e.target.checked; render(); });
    }
  }

  function card(q) {
    const li = el('li', 'card');
    li.id = 'q' + q.id;
    li.appendChild(el('p', 'zh', q.text));
    if (q.ja) {
      const ja = el('p', 'ja', q.ja);
      ja.lang = 'ja';
      li.appendChild(ja);
    }
    if (q.note) li.appendChild(el('p', 'note', q.note));
    const meta = el('div', 'meta');
    const num = el('a', 'num', '#' + q.id);
    num.href = '#q' + q.id;
    num.title = T.copy;
    num.addEventListener('click', () => {
      const url = location.href.split('#')[0] + '#q' + q.id;
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    });
    meta.appendChild(num);
    if (q.source) meta.appendChild(el('span', 'source', q.source));
    if (q.theme) {
      const t = el('button', 'tag', q.theme);
      t.type = 'button';
      t.addEventListener('click', () => { state.theme = q.theme; render(); window.scrollTo({ top: $('.controls').offsetTop - 8, behavior: 'smooth' }); });
      meta.appendChild(t);
    }
    li.appendChild(meta);
    return li;
  }

  function render() {
    const list = state.quotes.filter(q =>
      (!state.theme || q.theme === state.theme) &&
      (!state.book || q.book === state.book) &&
      (!state.jaOnly || q.ja) &&
      (!state.query || q.search.includes(state.query)));
    document.querySelectorAll('#themes .chip').forEach(c =>
      c.classList.toggle('active', c.dataset.value === state.theme));
    const ol = $('#list');
    ol.replaceChildren(...list.map(card));
    $('#count').textContent = list.length === state.quotes.length
      ? T.total(list.length)
      : T.filtered(list.length, state.quotes.length);
  }

  function showHero() {
    const q = state.quotes[Math.floor(Math.random() * state.quotes.length)];
    $('#hero-quote').textContent = q.text;
    const ja = $('#hero-ja');
    ja.textContent = q.ja;
    ja.hidden = !q.ja;
    $('#hero-source').textContent = `${T.dash}${q.source}  #${q.id}`;
  }

  function focusHash() {
    const m = location.hash.match(/^#q(\w+)$/);
    if (!m) return;
    const target = document.getElementById('q' + m[1]);
    if (!target) return;
    document.querySelectorAll('.card.highlight').forEach(c => c.classList.remove('highlight'));
    target.classList.add('highlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  fetch(CSV, { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(text => {
      load(parseCSV(text));
      buildControls();
      render();
      showHero();
      $('#hero-next').addEventListener('click', showHero);
      window.addEventListener('hashchange', () => {
        state.theme = ''; state.book = ''; state.query = ''; state.jaOnly = false;
        $('#search').value = ''; $('#book').value = ''; if ($('#ja-only')) $('#ja-only').checked = false;
        render(); focusHash();
      });
      focusHash();
    })
    .catch(err => {
      $('#hero-quote').textContent = T.fail;
      console.error(err);
    });
})();
