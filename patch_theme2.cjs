const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/root\.classList\.add\('dark'\);/, "root.classList.add('dark');\n  root.setAttribute('data-theme', theme);");

fs.writeFileSync('index.html', html);
