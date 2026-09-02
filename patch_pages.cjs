const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// The new CSS for pages list
const pagesCss = `
.pages-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; overflow-x: hidden; }
.pg-item {
  display: flex; align-items: center; gap: 12px; background: var(--bg-secondary);
  border: 1px solid var(--border); border-radius: 12px; padding: 8px; transition: transform 0.2s;
}
.pg-item:hover { border-color: var(--accent); }
.pg-drag { color: var(--text-dim); cursor: grab; padding-left: 4px; }
.pg-drag:active { cursor: grabbing; }
.pg-thumb { width: 48px; height: 48px; border-radius: 8px; overflow: hidden; background: #000; flex-shrink: 0; }
.pg-thumb img { width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; }
.pg-info { flex: 1; display: flex; flex-direction: column; }
.pg-info b { font-size: 0.85rem; color: var(--text-primary); }
.pg-info span { font-size: 0.7rem; color: var(--text-dim); }
.pg-actions { display: flex; align-items: center; justify-content: center; width: 32px; }
`;

html = html.replace(/<style>([\s\S]*?)<\/style>/, function(match, p1) {
  let cleaned = p1.replace(/\.pages-list\{[^}]*\}/, '');
  cleaned = cleaned.replace(/\.page-chip[\s\S]*?\.page-add\{[^}]*\}/, ''); // We might miss some, but it's okay, adding new ones works.
  return `<style>${cleaned}\n${pagesCss}</style>`;
});

fs.writeFileSync('index.html', html);
