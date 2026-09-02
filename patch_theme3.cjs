const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/root\.setAttribute\('data-theme', theme\);/, ""); // remove previous
html = html.replace(/root\.classList\.add\('dark'\);/, "root.classList.add('dark');\n  root.setAttribute('data-theme', theme);");
// wait, if I put it there, it only runs for dark!
// Let's just do a clean replace of the applyTheme function
html = html.replace(/function applyTheme\(theme\) \{[\s\S]*?localStorage\.setItem\('theme', theme\);/, `function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.remove('dark');
  if (theme === 'dark') root.classList.add('dark');
  root.setAttribute('data-theme', theme);
  
  const tBtn = document.getElementById('themeToggle');
  if (theme === 'dark') {
    tBtn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>';
  } else {
    tBtn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
  
  localStorage.setItem('theme', theme);`);

fs.writeFileSync('index.html', html);
