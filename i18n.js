// Language: the app is written in Danish; with English chosen, every piece of text is swapped
// for its English version as it is drawn (one word list, so no screen has to know about languages).
(function () {
  const KEY = 'whist4.lang';
  const lang = () => { try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'da'; } catch { return 'da'; } };
  window.getLang = lang;
  window.setLang = l => { try { localStorage.setItem(KEY, l); } catch {} location.reload(); };
  document.documentElement.lang = lang();

  const EN = window.I18N_EN || {};       // exact sentences:  'Danish' -> 'English'
  const RULES = window.I18N_RULES || [];  // sentences with names or numbers: [regex, replacement]
  const seen = window.__i18nMissing = new Set();
  const ENGLISH = new Set(Object.values(EN).filter(v => typeof v === 'string')); // already translated text

  const tr = s => {
    const t = s.trim();
    if (!t || !/[a-zA-ZæøåÆØÅ]/.test(t)) return s;
    let out = EN[t];
    if (out === undefined) for (const [re, rep] of RULES) if (re.test(t)) { out = t.replace(re, rep); break; }
    if (out === undefined) { if (!ENGLISH.has(t)) seen.add(t); return s; }
    return s.replace(t, out);
  };
  window.tr = s => (lang() === 'en' ? tr(String(s)) : s);
  if (lang() !== 'en') return;

  const ATTRS = ['placeholder', 'title', 'aria-label'];
  const fix = node => {
    if (node.nodeType === 3) {
      if (node.parentNode && /^(SCRIPT|STYLE)$/.test(node.parentNode.nodeName)) return;
      const v = tr(node.nodeValue); if (v !== node.nodeValue) node.nodeValue = v;
      return;
    }
    if (node.nodeType !== 1) return;
    for (const a of ATTRS) if (node.hasAttribute(a)) { const v = tr(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); }
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) fix(n);
      else for (const a of ATTRS) if (n.hasAttribute(a)) { const v = tr(n.getAttribute(a)); if (v !== n.getAttribute(a)) n.setAttribute(a, v); }
    }
  };
  const start = () => {
    fix(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') fix(m.target);
        else if (m.type === 'attributes') fix(m.target);
        else m.addedNodes.forEach(fix);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    document.title = tr(document.title);
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
