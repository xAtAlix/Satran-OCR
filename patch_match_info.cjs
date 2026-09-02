const fs = require('fs');
let html = fs.readFileSync('index.html', 'utf8');

const newMatchInfoGrid = `          <div class="match-info-grid" style="grid-template-columns: 1fr 2fr;">
            <div class="form-group"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Beyaz ELO</label><input type="number" id="metaWhiteElo" placeholder="1500"></div>
            <div class="form-group"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 1 0-16 0"/></svg> Beyaz Oyuncu</label><input type="text" id="metaWhite" placeholder="İsim Soyisim"></div>
            
            <div class="form-group"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> Siyah ELO</label><input type="number" id="metaBlackElo" placeholder="1500"></div>
            <div class="form-group"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 1 0-16 0"/></svg> Siyah Oyuncu</label><input type="text" id="metaBlack" placeholder="İsim Soyisim"></div>
            
            <div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg> Turnuva</label><input type="text" id="metaEvent" placeholder="Turnuva"></div>
            <div class="form-group" style="grid-column: span 1"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> Tarih</label><input type="date" id="metaDate"></div>
            
            <div class="form-group" style="grid-column: span 2"><label><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;margin-right:4px;vertical-align:-2px"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg> Sonuç</label>
              <select id="metaResult">
                <option value="*">Bilinmiyor</option>
                <option value="1-0">1-0 (Beyaz kazandı)</option>
                <option value="0-1">0-1 (Siyah kazandı)</option>
                <option value="1/2-1/2">½-½ (Beraberlik)</option>
              </select>
            </div>
          </div>`;

html = html.replace(/<div class="match-info-grid">[\s\S]*?<\/div>\s*<\/div>/, newMatchInfoGrid);

// Fix grid templates in CSS
html = html.replace(/grid-template-columns:2fr 1fr/g, 'grid-template-columns:1fr 2fr');

fs.writeFileSync('index.html', html);
