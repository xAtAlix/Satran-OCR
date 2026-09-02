const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Unhide PNG buttons
html = html.replace(/<button type="button" class="btn btn-primary" style="display:none;" onclick="copyPGNasImage\(\)">/, 
  '<button type="button" class="btn btn-primary" onclick="copyPGNasImage()">');
html = html.replace(/<button type="button" class="btn btn-secondary" style="display:none;" onclick="copyCurrentHistoryPNG\(\)">/, 
  '<button type="button" class="btn btn-secondary" onclick="copyCurrentHistoryPNG()">');

// Add html2canvas script
html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/sortablejs@1\.15\.2\/Sortable\.min\.js"><\/script>/, 
  '<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>');

fs.writeFileSync('index.html', html);
