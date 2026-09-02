const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/document\.getElementById\('uploadActions'\)\.style\.pointerEvents = 'none';/, 
`document.getElementById('uploadActions').style.pointerEvents = 'none';
  document.getElementById('uploadZone').style.pointerEvents = 'none';
  document.getElementById('pagesList').style.pointerEvents = 'none';
  document.getElementById('pagesList').style.opacity = '0.5';`);

html = html.replace(/document\.getElementById\('uploadActions'\)\.style\.pointerEvents = 'auto';/, 
`document.getElementById('uploadActions').style.pointerEvents = 'auto';
  document.getElementById('uploadZone').style.pointerEvents = 'auto';
  document.getElementById('pagesList').style.pointerEvents = 'auto';
  document.getElementById('pagesList').style.opacity = '1';`);

fs.writeFileSync('index.html', html);
