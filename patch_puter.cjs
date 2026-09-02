const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

html = html.replace(/showToast\('Puter ile bağlanılamadı\. Lütfen API anahtarı kullanın veya yeni sekmede açın\.', 'error'\);/, 
  "showToast('Puter ile bağlanılamadı. Önizleme ekranında (iframe) engellenmiş olabilir. Lütfen uygulamayı sağ üstten YENİ SEKMEDE AÇIN.', 'error');");

fs.writeFileSync('index.html', html);
