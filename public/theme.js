window.applyTheme = (t) => {
  if (t) { try { localStorage.setItem('tema', t); } catch { /* önemsiz */ } }
  let v = t;
  if (!v) { try { v = localStorage.getItem('tema'); } catch { /* önemsiz */ } }
  document.documentElement.dataset.theme = v || 'light';
  document.querySelector('meta[name=theme-color]').content = v === 'dark' ? '#19252a' : '#ffffff';
};
window.applyTheme();
