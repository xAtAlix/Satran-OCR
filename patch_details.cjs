const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Replace the start of the moves container
html = html.replace(/<div class="moves-table-container">/, 
  `<details class="match-info-toggle" open style="margin-top: 14px;">
    <summary style="background: var(--bg-card); padding: 12px 14px; border: 1px solid var(--border); border-radius: 8px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: space-between;">
      <span style="display:flex; align-items:center; gap: 8px;">
        <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;"><path d="M4 10h16M4 14h16M4 6h16M4 18h16"/></svg>
        Hamle Listesi
      </span>
    </summary>
    <div class="moves-table-container" style="border-top-left-radius: 0; border-top-right-radius: 0; border-top: none;">`);

// Replace the end of the container
html = html.replace(/<button type="button" class="btn-sm" onclick="closeSuggestPopup\(\)" style="width:100%;margin-top:6px">Kapat<\/button>\s*<\/div>\s*<\/div>/, 
  `<button type="button" class="btn-sm" onclick="closeSuggestPopup()" style="width:100%;margin-top:6px">Kapat</button>
          </div>
        </div>
  </details>`);

// Fix CSS for summary to have the arrow like before
html = html.replace(/<\/details>/, '</details>');

fs.writeFileSync('index.html', html);
