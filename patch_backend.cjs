const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

// Bypass the API check
html = html.replace(/if \(!apiConfig\.gemini\.active && !apiConfig\.groq\.active && !puterAuthed\) \{[\s\S]*?return;\s*\}/, 
`// Backend proxy handles auth automatically
  if (!apiConfig.gemini.active && !apiConfig.groq.active) {
    // we use the local proxy
  }`);

// Replace the Puter fallback block with fetch to /api/analyze
const backendCall = `
        trackLog("AI Studio Backend deneniyor...");
        t2.textContent = "AI Studio Backend ile analiz ediliyor";
        try {
          const resp = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: MASTER_PROMPT, imageBase64: pageObj.base64 })
          });
          if (!resp.ok) {
             const errData = await resp.json();
             throw new Error(errData.error || 'Backend hatası');
          }
          const data = await resp.json();
          const raw = data.content;
          const cleaned = raw.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
          parsed = JSON.parse(cleaned);
          usedModel = "Gemini 2.5 Pro (Backend)";
        } catch(e) { console.warn(e);
          trackLog(\`Hata: \${e.message}\`);
        }
`;

html = html.replace(/\/\/ 2\. Puter Fallback[\s\S]*?if \(!parsed \|\| !parsed\.moves\) throw new Error\("Format okunamadı"\);/, 
  `// 2. Local Backend Fallback\n      else {\n${backendCall}\n      }\n      if (!parsed || !parsed.moves) throw new Error("Format okunamadı");`);

fs.writeFileSync('index.html', html);
