const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// 1. Remove it from its current location
html = html.replace(/<div id="suggestPopup"[^>]*>[\s\S]*?<button[^>]*onclick="closeSuggestPopup\(\)"[^>]*>Kapat<\/button>\s*<\/div>/, '');

// 2. Insert it below the board nav
const suggestHtml = `
<div id="suggestPopup" class="suggest-popup" style="display:none; margin-top: 12px; background: rgba(242, 85, 90, 0.08); border: 1px dashed rgba(242, 85, 90, 0.4); padding: 12px; border-radius: 12px;">
  <div class="suggest-title" style="display: flex; align-items: center; gap: 8px; color: var(--error); font-weight: 700; margin-bottom: 8px;">
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 20px; height: 20px;">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
    Geçersiz Hamle! Olası alternatifler:
  </div>
  <div class="suggest-grid" id="suggestList"></div>
  <button type="button" class="btn-sm" onclick="closeSuggestPopup()" style="width:100%; margin-top: 8px; border: 1px solid var(--error); color: var(--error);">Kapat</button>
</div>`;

html = html.replace(/<div class="board-nav">[\s\S]*?<\/div>/, match => match + "\n" + suggestHtml);

fs.writeFileSync('index.html', html);
