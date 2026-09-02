const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Function to translate Turkish to English PGN
const tr2en = `
function tr2en(m) {
  if (!m) return '';
  return m.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K');
}
`;

// Insert tr2en before confirmMoves
html = html.replace(/function confirmMoves\(\) \{/, tr2en + '\nfunction confirmMoves() {');

// Update confirmMoves to include Round and Board
html = html.replace(/const res = document\.getElementById\('metaResult'\)\.value;/, 
`const res = document.getElementById('metaResult').value;
  const rnd = document.getElementById('metaRound').value || '?';
  const brd = document.getElementById('metaBoard').value || '?';`);

html = html.replace(/let pgn = \`\[Event "\$\{ev\}"\]\\n\[Site "\?"\]\\n\[Date "\$\{d\}"\]\\n\[Round "\?"\]\\n/, 
`let pgn = \`[Event "\${ev}"]\\n[Site "?"]\\n[Date "\${d}"]\\n[Round "\${rnd}"]\\n[Board "\${brd}"]\\n`);

// Update confirmMoves to use tr2en
html = html.replace(/moveStr \+= \`\$\{m\.n\}\. \$\{m\.w \|\| ''\} \$\{m\.b \|\| ''\} \`;/, 
`moveStr += \`\${m.n}. \${tr2en(m.w) || ''} \${tr2en(m.b) || ''} \`;`);

// Fix the PNG copy functions
html = html.replace(/function copyPGNasImage\(\) \{[\s\S]*?\}/, 
`async function copyPGNasImage() {
  const el = document.getElementById('pgnOutput');
  const oldBg = el.style.background;
  el.style.background = 'var(--bg-card)';
  
  try {
    const canvas = await html2canvas(el, {
      backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg-primary') || '#0f0f13',
      scale: 2
    });
    el.style.background = oldBg;
    
    canvas.toBlob(async (blob) => {
      try {
        const item = new ClipboardItem({ "image/png": blob });
        await navigator.clipboard.write([item]);
        showToast('PNG olarak panoya kopyalandı!', 'success');
      } catch (err) {
        // Fallback for browsers that don't support ClipboardItem
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'chess_notation.png';
        a.click();
        showToast('PNG indirildi (pano desteklenmiyor).', 'success');
      }
    }, 'image/png');
  } catch(e) {
    el.style.background = oldBg;
    showToast('PNG oluşturulamadı.', 'error');
  }
}`);

html = html.replace(/function copyCurrentHistoryPNG\(\) \{[\s\S]*?\}/, 
`async function copyCurrentHistoryPNG() {
  const el = document.getElementById('historyDetailPGN');
  const oldBg = el.style.background;
  el.style.background = 'var(--bg-card)';
  try {
    const canvas = await html2canvas(el, {
      backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg-primary') || '#0f0f13',
      scale: 2
    });
    el.style.background = oldBg;
    canvas.toBlob(async (blob) => {
      try {
        const item = new ClipboardItem({ "image/png": blob });
        await navigator.clipboard.write([item]);
        showToast('PNG panoya kopyalandı!', 'success');
      } catch(err) {
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'history_notation.png';
        a.click();
        showToast('PNG indirildi.', 'success');
      }
    }, 'image/png');
  } catch(e) {
    el.style.background = oldBg;
    showToast('PNG oluşturulamadı.', 'error');
  }
}`);

fs.writeFileSync('index.html', html);
