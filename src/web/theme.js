const themeButton = $('theme-switch');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let themePreference = 'system';
function setTheme(value) {
  themePreference = value;
  document.documentElement.dataset.theme = value;
  const active = value === 'system' ? (systemTheme.matches ? 'dark' : 'light') : value;
  document.documentElement.dataset.themeResolved = active;
  const next = active === 'dark' ? 'light' : 'dark';
  themeButton.dataset.next = next;
  const label = next === 'dark' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng';
  themeButton.setAttribute('aria-label',label);
  themeButton.title = label;
  themeButton.querySelector('.theme-sun').hidden = next !== 'light';
  themeButton.querySelector('.theme-moon').hidden = next !== 'dark';
}
try {
  const preference = localStorage.getItem('luma60-theme');
  if (['system','light','dark'].includes(preference)) setTheme(preference);
} catch { /* The file origin may have storage disabled. */ }
setTheme(themePreference);
systemTheme.addEventListener('change',() => setTheme(themePreference));
themeButton.addEventListener('click',() => {
  setTheme(themeButton.dataset.next);
  try { localStorage.setItem('luma60-theme',themePreference); }
  catch { /* The theme still works for this session. */ }
});
