const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/\.sq\{[\s\S]*?box-shadow \.15s\n\}/, '');

fs.writeFileSync('index.html', html);
