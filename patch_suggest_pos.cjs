const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/const rect = btnEl[\s\S]*?popup\.style\.left = [^;]+;/, "popup.style.display = 'block';");

fs.writeFileSync('index.html', html);
