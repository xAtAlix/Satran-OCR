const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Remove conflicting custom .chessboard CSS
html = html.replace(/\.chessboard\s*\{[\s\S]*?transition:opacity \.3s\s*\}/, '.chessboard { max-width: 440px; margin: 0 auto; }');
html = html.replace(/\.sq\.light[\s\S]*?\.board-nav/m, '.board-nav');

fs.writeFileSync('index.html', html);
