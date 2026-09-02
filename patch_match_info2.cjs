const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

const replacement = `<div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> Tarih</label><input type="date" id="metaDate"></div>
  <div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><circle cx="12" cy="12" r="10"/><path d="m12 8 4 4-4 4"/></svg> Tur</label><input type="number" id="metaRound" placeholder="1"></div>
  <div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/></svg> Masa No</label><input type="number" id="metaBoard" placeholder="1"></div>`;

html = html.replace(/<div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"\/><line x1="16" y1="2" x2="16" y2="6"\/><line x1="8" y1="2" x2="8" y2="6"\/><line x1="3" y1="10" x2="21" y2="10"\/><\/svg> Tarih<\/label><input type="date" id="metaDate"><\/div>/, replacement);

fs.writeFileSync('index.html', html);
