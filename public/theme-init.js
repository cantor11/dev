(() => {
  let theme;
  try {
    theme = localStorage.getItem('jc-portfolio-theme');
  } catch {
    // Storage can be unavailable in a restricted browsing context.
  }
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  document.documentElement.dataset.theme = theme;
})();
