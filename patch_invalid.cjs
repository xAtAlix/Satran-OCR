const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/if \(p && tc\.turn\(\) === p\.charAt\(0\)\) \{/, 
  `if (p && tc.turn() === p.charAt(0)) {`);

html = html.replace(/setTimeout\(\(\) => \{\s*\$\('#chessboard \.square-' \+ target\)\.click\(\);\s*\}, 50\);\s*\}/, 
  `setTimeout(() => {
         $('#chessboard .square-' + target).click();
       }, 50);
    } else {
       showToast('Geçersiz hamle!', 'error');
    }`);

fs.writeFileSync('index.html', html);
