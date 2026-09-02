const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Fix theme icons
html = html.replace(/if \(theme === 'dark'\) \{\s*tBtn\.innerHTML = '<svg[^>]*><circle cx="12" cy="12" r="5"\/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"\/><\/svg>';\s*\} else \{\s*tBtn\.innerHTML = '<svg[^>]*><path d="M21 12\.79A9 9 0 1 1 11\.21 3 7 7 0 0 0 21 12\.79z"\/><\/svg>';\s*\}/, 
`if (theme === 'dark') {
    tBtn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  } else {
    tBtn.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>';
  }`);

// Fix history emojis to SVGs
html = html.replace(/>🗑️ Tümünü Sil</g, `><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;margin-right:4px;vertical-align:-3px"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>Tümünü Sil<`);

html = html.replace(/<button class="btn btn-danger" onclick="deleteCurrentHistoryEntry\(\)">[\s\S]*?Sil[\s\S]*?<\/button>/, 
`<button class="btn btn-danger" onclick="deleteCurrentHistoryEntry()">
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          Sil
        </button>`);

// Fix Trophy ELO icons
html = html.replace(/<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"\/>/g, `<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>`);

// Re-write the Moves table to a flex list
// First, CSS modifications
const newCss = `
.moves-list { display: flex; flex-direction: column; gap: 8px; padding: 12px; }
.move-row {
  display: grid; grid-template-columns: 24px 28px 1fr 1fr 32px; gap: 8px; align-items: center;
  background: var(--bg-card); border-radius: 12px; padding: 6px;
  border: 1px solid transparent; transition: all 0.2s;
}
.move-row:hover { background: var(--bg-card-hover); border-color: var(--border); }
.move-row.row-active { background: var(--bg-card-hover); border-color: var(--accent); }
.drag-handle { color: var(--text-dim); cursor: grab; display: flex; justify-content: center; opacity: 0.5; }
.drag-handle:active { cursor: grabbing; }
.move-num { color: var(--text-dim); font-weight: 700; font-size: 0.85rem; text-align: right; }
.move-cell { position: relative; }
.move-input {
  width: 100%; min-height: 42px; padding: 8px; border-radius: 8px;
  border: 1px solid var(--border); background: var(--bg-input); color: var(--text-primary);
  text-align: center; font-family: 'Courier New', monospace; font-size: 16px; font-weight: 700;
  transition: all 0.2s;
}
.move-input:focus { outline: none; border-color: var(--accent); background: var(--bg-elevated); }
.move-input.invalid { border-color: var(--error); color: var(--error); }
.move-del-btn {
  width: 32px; height: 32px; border-radius: 8px; border: none; background: transparent;
  color: var(--text-dim); display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: all 0.2s;
}
.move-del-btn:hover { background: rgba(242,85,90,0.1); color: var(--error); }
.suggest-btn {
  position: absolute; right: 4px; top: 50%; transform: translateY(-50%);
  width: 22px; height: 22px; border-radius: 50%; background: var(--error); color: #fff;
  border: none; font-size: 11px; font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center;
}
`;

html = html.replace(/<style>([\s\S]*?)<\/style>/, function(match, p1) {
  // Remove old table styles
  let cleaned = p1.replace(/\.moves-table-container[\s\S]*?\.move-input\.invalid\{[^}]*\}/, '');
  cleaned = cleaned.replace(/\.moves-table th\{[^}]*\}/g, '');
  cleaned = cleaned.replace(/\.moves-table td\{[^}]*\}/g, '');
  cleaned = cleaned.replace(/\.move-input\{[^}]*\}/g, '');
  return `<style>${cleaned}\n${newCss}</style>`;
});

// HTML Table to Div
html = html.replace(/<table class="moves-table">[\s\S]*?<tbody id="movesTableBody"><\/tbody>\s*<\/table>/, 
  `<div class="moves-list" id="movesTableBody"></div>`);

// Replace the renderTable JS
html = html.replace(/function renderTable\(\) \{[\s\S]*?const ban = document\.getElementById\('suspiciousBanner'\);/, 
`function renderTable() {
  const tbody = document.getElementById('movesTableBody');
  tbody.innerHTML = '';
  
  let tempChess = new Chess();
  let errCount = 0;
  let warnCount = 0;
  
  currentMoves.forEach((m, idx) => {
    let tr = document.createElement('div');
    tr.className = 'move-row';
    
    let wVal = validateMove(tempChess.fen(), m.w);
    let wClass = m.w ? (wVal.valid ? '' : 'invalid') : '';
    if (wVal.valid && m.w) tempChess.load(wVal.fen);
    else if (m.w) errCount++;
    
    let bVal = validateMove(tempChess.fen(), m.b);
    let bClass = m.b ? (bVal.valid ? '' : 'invalid') : '';
    if (bVal.valid && m.b) tempChess.load(bVal.fen);
    else if (m.b) errCount++;

    if (!wVal.valid && m.w) warnCount++;
    if (!bVal.valid && m.b) warnCount++;

    tr.innerHTML = \`
      <div class="drag-handle" title="Sürükle">⣿</div>
      <div class="move-num">\${m.n}.</div>
      <div class="move-cell">
        <input type="text" class="move-input \${wClass}" value="\${m.w}" onchange="updateMove(\${idx}, 'w', this.value)"
                onfocus="updateBoard(\${idx*2})" onkeydown="handleKey(event, \${idx}, 'w')">
        \${!wVal.valid && m.w ? \`<button class="suggest-btn" onclick="showSuggest(\${idx}, 'w', this)" tabindex="-1">?</button>\` : ''}
      </div>
      <div class="move-cell">
        <input type="text" class="move-input \${bClass}" value="\${m.b}" onchange="updateMove(\${idx}, 'b', this.value)"
                onfocus="updateBoard(\${idx*2 + 1})" onkeydown="handleKey(event, \${idx}, 'b')">
        \${!bVal.valid && m.b ? \`<button class="suggest-btn" onclick="showSuggest(\${idx}, 'b', this)" tabindex="-1">?</button>\` : ''}
      </div>
      <button class="move-del-btn" onclick="deleteMove(\${idx})" tabindex="-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
      </button>
    \`;
    tbody.appendChild(tr);
  });
  const ban = document.getElementById('suspiciousBanner');`);

// Fix Sayfa Ekle button styling to match UI
html = html.replace(/addDiv\.className = 'pg-add-btn';[\s\S]*?addDiv\.textContent = '➕ Sayfa Ekle';/, 
`addDiv.className = 'pg-add-btn btn btn-primary';
  addDiv.style.width = '100%';
  addDiv.style.padding = '12px';
  addDiv.style.marginTop = '10px';
  addDiv.style.justifyContent = 'center';
  addDiv.innerHTML = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px"><path d="M12 5v14"/><path d="M5 12h14"/></svg> Sayfa Ekle';`);

// Puter check catch block warning
html = html.replace(/} catch \(e\) {/g, `} catch(e) { console.warn(e);`);
html = html.replace(/showToast\('Bağlantı iptal edildi', 'error'\);/, `showToast('Puter ile bağlanılamadı. Lütfen API anahtarı kullanın veya yeni sekmede açın.', 'error');`);

fs.writeFileSync('index.html', html);
