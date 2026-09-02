
// --- KONFİGÜRASYON ---
let apiConfig = {
  gemini: { key: localStorage.getItem('geminiApiKey') || '', id: 'google/gemini-2.5-pro', active: true },
  groq:   { key: localStorage.getItem('groqApiKey') || '', id: 'groq/llama-3.2-90b-vision-preview', active: false }
};

let fallbackQueue = [];
try {
  const stored = localStorage.getItem('ocr_queue_v2');
  if (stored) fallbackQueue = JSON.parse(stored);
} catch(e) {}
if (fallbackQueue.length === 0) {
  fallbackQueue = [
    { brand: 'Puter', type: 'puter', id: 'claude-3-5-sonnet', lbl: 'Claude 3.5 Sonnet' },
    { brand: 'Puter', type: 'puter', id: 'gpt-4o', lbl: 'GPT-4o' }
  ];
}
function saveQueue() { localStorage.setItem('ocr_queue_v2', JSON.stringify(fallbackQueue)); }

// --- DURUM DEĞİŞKENLERİ ---
let uploadedFile = null;
let processedImageBase64 = null;
let currentStage = 1;
let currentMoves = [];
let chess = new Chess();
let boardObj = null;
let boardPly = 0;
let historyUndo = [];
let historyRedo = [];

// Çoklu Sayfa
let matchPages = [];

// Kırpma
let cropper = null;
let activeFileObj = null;
let isCroppingPage = false;
let pageCropIndex = -1;

// Puter
let puterAuthed = false;
let puterCooldownEnd = 0;

// Tema
let currentTheme = localStorage.getItem('theme') || 'system';

// --- UTILS ---
const showToast = (msg, type = 'info') => {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast toast-${type} show`;
  setTimeout(() => t.classList.remove('show'), 3500);
};

const getBase64 = file => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.readAsDataURL(file);
  r.onload = () => resolve(r.result);
  r.onerror = e => reject(e);
});

function resizeImage(base64Str, maxW=1200, maxH=1200, quality=0.85) {
  return new Promise(resolve => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > maxW || h > maxH) {
        const ratio = Math.min(maxW/w, maxH/h);
        w *= ratio; h *= ratio;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
  });
}

const safePuterCall = async (fn, ...args) => {
  const cd = parseInt(localStorage.getItem('puterCooldown') || '0', 10);
  if (Date.now() < cd) throw new Error('COOLDOWN');
  try {
    return await fn(...args);
  } catch(e) {
    if (e.message && e.message.includes('rate_limit')) {
      const lockUntil = Date.now() + (2 * 60 * 1000);
      localStorage.setItem('puterCooldown', lockUntil.toString());
      throw new Error('COOLDOWN');
    }
    throw e;
  }
};

// --- BAŞLANGIÇ ---
document.addEventListener('DOMContentLoaded', async () => {
  applyTheme(currentTheme);
  updatePuterUI();
  updateHistoryBadge();
  setupDragDrop();
  setupPagesSortable();

  try {
    if (puter.isSignedIn()) {
      puterAuthed = true;
      document.getElementById('puterBtn').classList.remove('off');
    }
  } catch(e) { console.warn("Puter check failed:", e); }

  document.getElementById('fileInput').addEventListener('change', e => handleFile(e.target.files[0]));
  document.getElementById('cameraInput').addEventListener('change', e => handleFile(e.target.files[0]));
  document.getElementById('pageInput').addEventListener('change', e => handlePageFile(e.target.files[0]));

  setTimeout(() => {
    if (!localStorage.getItem('tour_seen')) {
      openTour();
      localStorage.setItem('tour_seen', '1');
    }
  }, 1000);
});

// --- TEMA ---
function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.remove('dark');
  let isDark = false;
  if (theme === 'dark') isDark = true;
  else if (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) isDark = true;
  
  if (isDark) root.classList.add('dark');
  
  const tBtn = document.getElementById('themeToggle');
  if (theme === 'system') tBtn.textContent = '🌓 Otomatik';
  else if (theme === 'dark') tBtn.textContent = '🌙 Koyu';
  else tBtn.textContent = '☀️ Açık';
  
  localStorage.setItem('theme', theme);
  currentTheme = theme;
}
function toggleTheme() {
  if (currentTheme === 'system') applyTheme('light');
  else if (currentTheme === 'light') applyTheme('dark');
  else applyTheme('system');
}
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (currentTheme === 'system') applyTheme('system');
});

// --- PUTER BAĞLANTISI ---
function openPuterInfo() {
  renderQueueList();
  renderAddCatalog();
  document.getElementById('puterModal').classList.add('show');
  checkPuterStatus();
}
function closePuterInfo() { document.getElementById('puterModal').classList.remove('show'); }
function checkPuterStatus() {
  const cd = parseInt(localStorage.getItem('puterCooldown') || '0', 10);
  const isCooldown = Date.now() < cd;

  if (puterAuthed) {
    document.getElementById('connTitle').textContent = '🟢 Puter Bağlı';
    document.getElementById('connTitle').style.color = 'var(--success)';
    document.getElementById('connDesc').textContent = 'Seçtiğiniz modeller kullanılabilir durumda.';
    document.getElementById('connectBtn').style.display = 'none';
    document.getElementById('signOutBtn').style.display = 'inline-flex';
    document.getElementById('lockNote').style.display = 'none';
    document.getElementById('connBox').classList.remove('off');
  } else {
    document.getElementById('connTitle').textContent = '🔴 Puter bağlı değil';
    document.getElementById('connTitle').style.color = 'var(--error)';
    document.getElementById('connDesc').textContent = 'Model kullanabilmek için Puter hesabınızla bağlanmanız gerekiyor. Ücretsizdir.';
    document.getElementById('connectBtn').style.display = 'inline-flex';
    document.getElementById('signOutBtn').style.display = 'none';
    document.getElementById('lockNote').style.display = 'block';
    document.getElementById('connBox').classList.add('off');
  }

  if (isCooldown && puterAuthed) {
    document.getElementById('cooldownBox').style.display = 'block';
    const leftMins = Math.ceil((cd - Date.now()) / 60000);
    document.getElementById('cooldownDesc').textContent = `Çok fazla istek yapıldı. API geçici olarak kilitlendi. (~${leftMins} dk)`;
  } else {
    document.getElementById('cooldownBox').style.display = 'none';
  }
}
async function connectPuter() {
  try {
    await puter.signIn();
    puterAuthed = true;
    document.getElementById('puterBtn').classList.remove('off');
    checkPuterStatus();
    showToast('Puter ile bağlanıldı', 'success');
  } catch (e) {
    showToast('Bağlantı iptal edildi', 'error');
  }
}
function disconnectPuter() {
  puter.signOut();
  puterAuthed = false;
  document.getElementById('puterBtn').classList.add('off');
  checkPuterStatus();
}
function resetPuterCooldown() {
  localStorage.removeItem('puterCooldown');
  checkPuterStatus();
  showToast('Bekleme süresi sıfırlandı, tekrar deneyebilirsiniz.', 'success');
}
function openPuterSite() { window.open('https://puter.com', '_blank'); }

// --- MODEL SIRASI YÖNETİMİ ---
function renderQueueList() {
  const ls = document.getElementById('queueList');
  ls.innerHTML = '';
  document.getElementById('queueCount').textContent = fallbackQueue.length + ' model';
  
  if (!puterAuthed) {
    ls.innerHTML = '<div class="qempty">Kullanılabilir modelleri görmek için Puter ile bağlanın.</div>';
    return;
  }
  
  if (fallbackQueue.length === 0) {
    ls.innerHTML = '<div class="qempty">Sıra boş. Aşağıdan model ekleyin.</div>';
    return;
  }

  fallbackQueue.forEach((m, idx) => {
    const el = document.createElement('div');
    el.className = 'qitem';
    el.innerHTML = `
      <div class="qitem-drag" title="Sürükle">⣿</div>
      <div class="qitem-info">
        <b>${m.brand}</b>
        <span>${m.lbl}</span>
      </div>
      <div class="qitem-actions">
        <button class="btn-ghost" onclick="queueRemove(${idx})" style="color:var(--error);padding:4px">✕</button>
      </div>
    `;
    ls.appendChild(el);
  });

  if (window.qSortable) window.qSortable.destroy();
  window.qSortable = new Sortable(ls, {
    handle: '.qitem-drag',
    animation: 150,
    onEnd: (evt) => {
      const item = fallbackQueue.splice(evt.oldIndex, 1)[0];
      fallbackQueue.splice(evt.newIndex, 0, item);
      saveQueue();
      renderQueueList();
    }
  });
}

function queueRemove(idx) {
  fallbackQueue.splice(idx, 1);
  saveQueue();
  renderQueueList();
}
function queueClear() {
  fallbackQueue = [];
  saveQueue();
  renderQueueList();
}
function queueLoadDefault() {
  fallbackQueue = [
    { brand: 'Puter', type: 'puter', id: 'claude-3-5-sonnet', lbl: 'Claude 3.5 Sonnet' },
    { brand: 'Puter', type: 'puter', id: 'gpt-4o', lbl: 'GPT-4o' }
  ];
  saveQueue();
  renderQueueList();
}

function openAddPanel() {
  if (!puterAuthed) { showToast('Önce bağlanmalısınız', 'error'); return; }
  document.getElementById('addPanel').style.display = 'block';
  document.getElementById('queueBox').style.display = 'none';
}
function closeAddPanel() {
  document.getElementById('addPanel').style.display = 'none';
  document.getElementById('queueBox').style.display = 'block';
}

const CATALOG = [
  { brand: 'Anthropic', models: [
    { id: 'claude-3-5-sonnet', lbl: 'Claude 3.5 Sonnet' },
    { id: 'claude-3-haiku', lbl: 'Claude 3 Haiku' }
  ]},
  { brand: 'OpenAI', models: [
    { id: 'gpt-4o', lbl: 'GPT-4o' },
    { id: 'gpt-4o-mini', lbl: 'GPT-4o Mini' }
  ]},
  { brand: 'Meta', models: [
    { id: 'meta-llama/Llama-3.2-90B-Vision-Instruct-Turbo', lbl: 'Llama 3.2 90B Vision' }
  ]},
  { brand: 'Google', models: [
    { id: 'gemini-1.5-pro', lbl: 'Gemini 1.5 Pro' },
    { id: 'gemini-1.5-flash', lbl: 'Gemini 1.5 Flash' }
  ]}
];
let activeBrand = 'Anthropic';

function renderAddCatalog() {
  const bTab = document.getElementById('brandTabs');
  bTab.innerHTML = '';
  CATALOG.forEach(b => {
    const btn = document.createElement('button');
    btn.className = 'brand-tab ' + (b.brand === activeBrand ? 'active' : '');
    btn.textContent = b.brand;
    btn.onclick = () => { activeBrand = b.brand; renderAddCatalog(); };
    bTab.appendChild(btn);
  });

  const catObj = CATALOG.find(b => b.brand === activeBrand);
  const cList = document.getElementById('catalogList');
  cList.innerHTML = '';
  catObj.models.forEach(m => {
    const inQueue = fallbackQueue.find(q => q.id === m.id);
    const el = document.createElement('div');
    el.className = 'cat-item ' + (inQueue ? 'added' : '');
    el.innerHTML = `
      <div class="cat-item-info">
        <b>${m.lbl}</b>
        <span>${m.id}</span>
      </div>
      <button class="btn-sm" ${inQueue ? 'disabled' : ''} onclick="queueAdd('${m.id}', '${m.lbl}')">
        ${inQueue ? '✓ Eklendi' : 'Ekle'}
      </button>
    `;
    cList.appendChild(el);
  });
}
function queueAdd(id, lbl) {
  fallbackQueue.push({ brand: activeBrand, type: 'puter', id, lbl });
  saveQueue();
  renderAddCatalog();
  renderQueueList();
  showToast(`${lbl} eklendi`, 'success');
}

async function testQueueNow() {
  if (!puterAuthed) { showToast('Puter bağlı değil!', 'error'); return; }
  if (fallbackQueue.length === 0) { showToast('Sıra boş!', 'error'); return; }
  
  const cd = parseInt(localStorage.getItem('puterCooldown') || '0', 10);
  if (Date.now() < cd) { showToast('Bekleme süresi bitmedi!', 'error'); return; }

  const btn = document.querySelector('.qtest');
  btn.textContent = '⏳ Test Ediliyor...';
  btn.disabled = true;

  try {
    for (let i = 0; i < fallbackQueue.length; i++) {
      const mod = fallbackQueue[i];
      try {
        const resp = await safePuterCall(() => puter.ai.chat('Say "hello"', { model: mod.id }));
        if (resp && resp.message) {
          showToast(`✅ ${mod.lbl} çalışıyor!`, 'success');
          break;
        }
      } catch(e) {
        console.log(`[TEST] ${mod.lbl} failed:`, e.message);
        if (e.message === 'COOLDOWN' || i === fallbackQueue.length - 1) {
          throw e;
        }
      }
    }
  } catch(e) {
    if (e.message === 'COOLDOWN') showToast('Rate limit: API kilitlendi.', 'error');
    else showToast('Hiçbir model yanıt vermedi.', 'error');
    checkPuterStatus();
  }
  
  btn.textContent = '⚡ Sırayı Test Et';
  btn.disabled = false;
}

// --- API AYARLARI MODAL ---
function openApiKeyModal() {
  document.getElementById('geminiApiKey').value = apiConfig.gemini.key;
  document.getElementById('groqApiKey').value = apiConfig.groq.key;
  updateSavedKeyInfo();
  document.getElementById('apiKeyModal').classList.add('show');
}
function closeApiKeyModal() { document.getElementById('apiKeyModal').classList.remove('show'); }
function switchProvider(prov) {
  document.querySelectorAll('.provider-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.provider-tab[data-provider="${prov}"]`).classList.add('active');
  document.querySelectorAll('.api-section').forEach(s => s.classList.remove('active'));
  document.getElementById(`${prov}Section`).classList.add('active');
}
function updateSavedKeyInfo() {
  const info = document.getElementById('savedKeyInfo');
  const gHas = !!apiConfig.gemini.key;
  const grHas = !!apiConfig.groq.key;
  if (!gHas && !grHas) {
    info.style.display = 'none';
  } else {
    info.style.display = 'block';
    info.className = 'security-note';
    info.style.marginBottom = '12px';
    let text = 'Şu an kayıtlı anahtarlar: ';
    if (gHas) text += '🔵 Gemini ';
    if (grHas) text += '🟢 Groq ';
    info.innerHTML = `<strong>${text}</strong><br>Bunu kullanarak Puter'a ihtiyaç duymadan analiz yapabilirsiniz.`;
  }
}
function saveApiKey() {
  const gKey = document.getElementById('geminiApiKey').value.trim();
  const grKey = document.getElementById('groqApiKey').value.trim();
  apiConfig.gemini.key = gKey;
  apiConfig.groq.key = grKey;
  if (gKey) localStorage.setItem('geminiApiKey', gKey); else localStorage.removeItem('geminiApiKey');
  if (grKey) localStorage.setItem('groqApiKey', grKey); else localStorage.removeItem('groqApiKey');
  
  apiConfig.gemini.active = !!gKey;
  apiConfig.groq.active = (!gKey && !!grKey);
  
  updatePuterUI();
  updateSavedKeyInfo();
  showToast('Anahtarlar kaydedildi', 'success');
  closeApiKeyModal();
}
function clearApiKeys() {
  document.getElementById('geminiApiKey').value = '';
  document.getElementById('groqApiKey').value = '';
  saveApiKey();
}
function updatePuterUI() {
  const pBtn = document.getElementById('puterBtn');
  if (apiConfig.gemini.key || apiConfig.groq.key) {
    pBtn.style.display = 'none'; // Kendi key'i varsa puter gizle
  } else {
    pBtn.style.display = 'inline-flex';
  }
}

// --- DOSYA YÜKLEME ---
function setupDragDrop() {
  const uz = document.getElementById('uploadZone');
  uz.addEventListener('dragover', e => { e.preventDefault(); uz.classList.add('dragover'); });
  uz.addEventListener('dragleave', e => { e.preventDefault(); uz.classList.remove('dragover'); });
  uz.addEventListener('drop', e => {
    e.preventDefault(); uz.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });
  uz.addEventListener('click', triggerUpload);
}
function triggerUpload() { document.getElementById('fileInput').click(); }

async function processFileToDataURL(file) {
  if (file.type === 'image/heic' || file.name.toLowerCase().endsWith('.heic')) {
    showToast('HEIC dönüştürülüyor...', 'info');
    try {
      const blob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.8 });
      return await getBase64(blob);
    } catch (e) {
      showToast('HEIC dönüşümü başarısız oldu.', 'error');
      throw e;
    }
  } else {
    return await getBase64(file);
  }
}

async function handleFile(file) {
  if (!file) return;
  activeFileObj = file;
  isCroppingPage = false;
  
  try {
    const base64 = await processFileToDataURL(file);
    openCropModal(base64);
  } catch(e) { console.error(e); }
}

// --- KESME (CROP) İŞLEMİ ---
function openCropModal(base64) {
  const img = document.getElementById('cropImage');
  img.src = base64;
  document.getElementById('cropModal').classList.add('show');
  
  if (cropper) { cropper.destroy(); }
  cropper = new Cropper(img, {
    viewMode: 1,
    dragMode: 'crop',
    autoCropArea: 0.8,
    restore: false,
    guides: true,
    center: true,
    highlight: false,
    cropBoxMovable: true,
    cropBoxResizable: true,
    toggleDragModeOnDblclick: false,
  });
}
function closeCropModal() {
  document.getElementById('cropModal').classList.remove('show');
  if (cropper) { cropper.destroy(); cropper = null; }
}
function rotateCrop(deg) { if (cropper) cropper.rotate(deg); }
function cropZoom(ratio) { if (cropper) cropper.zoom(ratio); }
function cropReset() { if (cropper) cropper.reset(); }

async function skipCrop() {
  if (!cropper) return;
  const dataUrl = await resizeImage(document.getElementById('cropImage').src);
  closeCropModal();
  finalizeFileUpload(dataUrl);
}

async function applyCrop() {
  if (!cropper) return;
  const canvas = cropper.getCroppedCanvas({
    maxWidth: 2000,
    maxHeight: 2000,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high'
  });
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  closeCropModal();
  finalizeFileUpload(dataUrl);
}

async function finalizeFileUpload(dataUrl) {
  if (isCroppingPage) {
    if (pageCropIndex >= 0 && pageCropIndex < matchPages.length) {
      matchPages[pageCropIndex].base64 = dataUrl;
    } else {
      matchPages.push({ base64: dataUrl, id: 'pg_' + Date.now() });
    }
    renderPages();
    return;
  }

  uploadedFile = activeFileObj;
  processedImageBase64 = dataUrl;
  
  const uz = document.getElementById('uploadZone');
  const pc = document.getElementById('previewContainer');
  const fi = document.getElementById('fileInfo');
  
  uz.style.display = 'none';
  pc.style.display = 'block';
  document.getElementById('previewImg').src = processedImageBase64;
  
  let sizeKB = (dataUrl.length * 0.75) / 1024;
  let sizeStr = sizeKB > 1024 ? (sizeKB/1024).toFixed(1) + ' MB' : Math.round(sizeKB) + ' KB';
  fi.innerHTML = `<b>${uploadedFile.name}</b> (${sizeStr}) <button onclick="resetUpload()" class="btn-ghost" style="color:var(--error);font-size:.8rem;padding:2px 8px;margin-left:8px">Sil</button>`;
  
  document.getElementById('analyzeBtn').disabled = false;
  
  matchPages = [];
  document.getElementById('pagesBox').style.display = 'block';
  renderPages();
}

function resetUpload() {
  uploadedFile = null;
  processedImageBase64 = null;
  matchPages = [];
  document.getElementById('uploadZone').style.display = 'flex';
  document.getElementById('previewContainer').style.display = 'none';
  document.getElementById('pagesBox').style.display = 'none';
  document.getElementById('analyzeBtn').disabled = true;
  document.getElementById('fileInput').value = '';
  document.getElementById('cameraInput').value = '';
}

function showOriginal() {
  if (processedImageBase64) document.getElementById('previewImg').src = processedImageBase64;
  if (processedImageBase64) document.getElementById('editPreviewImg').src = processedImageBase64;
  document.querySelectorAll('#btnOriginal, #btnOriginal2').forEach(b => b.classList.add('toggle-active'));
  document.querySelectorAll('#btnProcessed, #btnProcessed2').forEach(b => b.classList.remove('toggle-active'));
}
function showProcessed() {
  document.querySelectorAll('#btnProcessed, #btnProcessed2').forEach(b => b.classList.add('toggle-active'));
  document.querySelectorAll('#btnOriginal, #btnOriginal2').forEach(b => b.classList.remove('toggle-active'));
}

// --- ÇOKLU SAYFA ---
function handlePageFile(file) {
  if (!file) return;
  activeFileObj = file;
  isCroppingPage = true;
  pageCropIndex = -1; 
  processFileToDataURL(file).then(base64 => openCropModal(base64));
}
function setupPagesSortable() {
  const pl = document.getElementById('pagesList');
  if (window.pSortable) window.pSortable.destroy();
  window.pSortable = new Sortable(pl, {
    animation: 150,
    handle: '.pg-drag',
    onEnd: (evt) => {
      const item = matchPages.splice(evt.oldIndex, 1)[0];
      matchPages.splice(evt.newIndex, 0, item);
      renderPages();
    }
  });
}
function renderPages() {
  const pl = document.getElementById('pagesList');
  pl.innerHTML = '';
  document.getElementById('pagesCount').textContent = (matchPages.length + 1) + ' sayfa';
  
  // Ana sayfa
  const mDiv = document.createElement('div');
  mDiv.className = 'pg-item';
  mDiv.innerHTML = `
    <div class="pg-drag" style="opacity:0.3;cursor:default">⣿</div>
    <div class="pg-thumb"><img src="${processedImageBase64}"></div>
    <div class="pg-info"><b>Ana Sayfa</b><span>Başlangıç</span></div>
    <div class="pg-actions"></div>
  `;
  pl.appendChild(mDiv);

  matchPages.forEach((pg, idx) => {
    const el = document.createElement('div');
    el.className = 'pg-item';
    el.innerHTML = `
      <div class="pg-drag" title="Sürükle">⣿</div>
      <div class="pg-thumb"><img src="${pg.base64}" onclick="openLightbox(this.src)"></div>
      <div class="pg-info"><b>Sayfa ${idx+2}</b><span>Devamı</span></div>
      <div class="pg-actions">
        <button class="btn-ghost" onclick="removePage(${idx})" style="color:var(--error);padding:4px">✕</button>
      </div>
    `;
    pl.appendChild(el);
  });

  const addDiv = document.createElement('div');
  addDiv.className = 'pg-add-btn';
  addDiv.textContent = '➕ Sayfa Ekle';
  addDiv.onclick = () => document.getElementById('pageInput').click();
  pl.appendChild(addDiv);
}
function removePage(idx) {
  matchPages.splice(idx, 1);
  renderPages();
}

// --- MASTER PROMPT BAĞLANTISI ---
const MASTER_PROMPT = `
Satranç notasyon kağıdını okuyup hamleleri çıkar.
Çıktı SADECE JSON formatında olmalı.
Hamle numaraları sırayla gitmeli.
Kurallar:
- Sadece standart notasyon kullan: Ş(Şah), V(Vezir), K(Kale), F(Fil), A(At).
- Rok: O-O veya O-O-O.
- Şah çekme (+), mat (#), alma (x) işaretlerini koru.
- Belirsizse en mantıklı satranç hamlesini tahmin et (örn. Ac6 yerine uc6 yazıyorsa Ac6 yap).
- JSON formatı:
{
  "moves": [
    {"n": 1, "w": "e4", "b": "e5"},
    {"n": 2, "w": "Af3", "b": "Ac6"}
  ]
}
`;

// --- ANALİZ ---
async function startAnalysis() {
  if (!apiConfig.gemini.active && !apiConfig.groq.active && !puterAuthed) {
    showToast("Puter ile bağlanın veya API anahtarı girin.", "error");
    openPuterInfo();
    return;
  }
  
  const spin = document.getElementById('analyzeSpinner');
  const btn = document.getElementById('analyzeBtn');
  const stat = document.getElementById('analyzeStatus');
  
  btn.style.display = 'none';
  spin.style.display = 'flex';
  stat.style.display = 'block';
  document.getElementById('aiTrack').innerHTML = '';
  document.getElementById('uploadActions').style.pointerEvents = 'none';
  document.getElementById('uploadActions').style.opacity = '0.5';
  
  const t1 = document.getElementById('aiT1');
  const t2 = document.getElementById('aiT2');
  t1.textContent = "Yapay zekâ devrede";
  
  let allPages = [{ base64: processedImageBase64 }];
  allPages.push(...matchPages);
  
  let combinedMoves = [];
  let moveCounter = parseInt(document.getElementById('startMoveNum').value) || 1;
  let hasError = false;

  const trackLog = (msg) => {
    stat.textContent = msg;
    const p = document.createElement('div');
    p.textContent = `• ${msg}`;
    document.getElementById('aiTrack').appendChild(p);
  };
  
  for (let i = 0; i < allPages.length; i++) {
    const pageObj = allPages[i];
    trackLog(`Sayfa ${i+1}/${allPages.length} okunuyor...`);
    t2.textContent = `Resim ${i+1} işleniyor...`;
    
    try {
      let b64 = pageObj.base64;
      if (b64.startsWith('data:')) b64 = b64.split(',')[1];
      
      let parsed = null;
      let usedModel = '';
      
      // 1. Kendi Key'leri
      if (apiConfig.gemini.active) {
        trackLog("Gemini (Custom Key) deneniyor...");
        parsed = await analyzeWithGemini(b64, apiConfig.gemini.key);
        usedModel = "Gemini";
      } else if (apiConfig.groq.active) {
        trackLog("Groq (Custom Key) deneniyor...");
        parsed = await analyzeWithGroq(b64, apiConfig.groq.key);
        usedModel = "Groq";
      } 
      // 2. Puter Fallback
      else {
        for (let j = 0; j < fallbackQueue.length; j++) {
          const mod = fallbackQueue[j];
          trackLog(`${mod.lbl} deneniyor...`);
          t2.textContent = `${mod.lbl} ile analiz ediliyor`;
          try {
            const resp = await safePuterCall(() => puter.ai.chat(
              [{ role: "user", content: [
                { type: "text", text: MASTER_PROMPT },
                { type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } }
              ]}],
              { model: mod.id }
            ));
            
            const raw = resp?.message?.content || resp?.toString();
            if (raw) {
              const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
              parsed = JSON.parse(cleaned);
              usedModel = mod.lbl;
              break;
            }
          } catch (e) {
            console.log(`[Puter] ${mod.lbl} failed:`, e);
            trackLog(`Hata: ${mod.lbl} (${e.message})`);
            if (e.message === 'COOLDOWN') throw e; // Dışarı fırlat
          }
        }
      }

      if (!parsed || !parsed.moves) throw new Error("Format okunamadı");
      trackLog(`Başarılı (${usedModel}): ${parsed.moves.length} hamle bulundu.`);
      
      parsed.moves.forEach(m => {
        combinedMoves.push({ n: moveCounter++, w: m.w || '', b: m.b || '' });
      });
      
    } catch (e) {
      hasError = true;
      trackLog(`❌ Sayfa ${i+1} Hata: ${e.message}`);
      if (e.message === 'COOLDOWN') {
         showToast("API kilitlendi, bekleme süresi aktif. Lütfen bekleyin.", "error");
         checkPuterStatus();
         break;
      }
    }
  }

  spin.style.display = 'none';
  btn.style.display = 'inline-flex';
  document.getElementById('uploadActions').style.pointerEvents = 'auto';
  document.getElementById('uploadActions').style.opacity = '1';
  
  if (combinedMoves.length > 0) {
    currentMoves = combinedMoves;
    showStage(2);
    initEditor();
    if (hasError) showToast("Bazı sayfalar okunamadı, okunanlar eklendi.", "warning");
    else showToast("Analiz tamamlandı!", "success");
  } else {
    showToast("Hiçbir hamle çıkarılamadı.", "error");
  }
}

// REST API Çağrıları (Custom Key)
async function analyzeWithGemini(b64, key) {
  const payload = {
    contents: [{
      parts: [
        { text: MASTER_PROMPT },
        { inlineData: { mimeType: "image/jpeg", data: b64 } }
      ]
    }],
    generationConfig: { responseMimeType: "application/json" }
  };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${key}`, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!data.candidates) throw new Error(data.error?.message || "Gemini hatası");
  return JSON.parse(data.candidates[0].content.parts[0].text);
}
async function analyzeWithGroq(b64, key) {
  const payload = {
    model: apiConfig.groq.id,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: MASTER_PROMPT },
        { type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } }
      ]
    }],
    response_format: { type: "json_object" }
  };
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST', headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${key}`}, body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!data.choices) throw new Error(data.error?.message || "Groq hatası");
  return JSON.parse(data.choices[0].message.content);
}

// --- DÜZENLEME (STAGE 2) ---
function initEditor() {
  document.getElementById('editPreviewImg').src = processedImageBase64;
  showOriginal();
  saveState();
  
  if (!boardObj) {
    boardObj = Chessboard('chessboard', {
      pieceTheme: 'https://chessboardjs.com/img/chesspieces/wikipedia/{piece}.png',
      position: 'start',
      draggable: true,
      onDrop: handleBoardDrop
    });
  }
  
  renderTable();
  updateBoard(0);
}

function handleBoardDrop(source, target) {
  const mStr = `${source}-${target}`;
  let possible = chess.moves({ verbose: true });
  let move = possible.find(m => m.from === source && m.to === target);
  
  if (!move) {
    let pProm = possible.filter(m => m.from === source && m.to === target && m.promotion);
    if (pProm.length > 0) move = pProm[0];
  }

  if (move) {
    const isWhite = chess.turn() === 'w';
    let pgnMove = move.san;
    pgnMove = pgnMove.replace('N','A').replace('B','F').replace('R','K').replace('Q','V').replace('K','Ş');
    
    let rowIndex = Math.floor(boardPly / 2);
    if (!currentMoves[rowIndex]) {
      currentMoves[rowIndex] = { n: currentMoves.length ? currentMoves[currentMoves.length-1].n + 1 : 1, w:'', b:'' };
    }
    
    if (isWhite) currentMoves[rowIndex].w = pgnMove;
    else currentMoves[rowIndex].b = pgnMove;
    
    saveState();
    renderTable();
    updateBoard(boardPly + 1);
    showToast(`Hamle kaydedildi: ${pgnMove}`, 'success');
  } else {
    showToast('Geçersiz hamle', 'error');
    return 'snapback';
  }
}

function flipBoard() { if (boardObj) boardObj.flip(); }

function validateMove(fen, moveTR) {
  if (!moveTR) return { valid: true };
  const temp = new Chess(fen);
  let moveEN = moveTR.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K');
  if (moveEN === 'O-O' || moveEN === '0-0') moveEN = 'O-O';
  if (moveEN === 'O-O-O' || moveEN === '0-0-0') moveEN = 'O-O-O';
  const res = temp.move(moveEN);
  return { valid: res !== null, fen: res ? temp.fen() : fen };
}

function renderTable() {
  const tbody = document.getElementById('movesTableBody');
  tbody.innerHTML = '';
  
  let tempChess = new Chess();
  let errCount = 0;
  let warnCount = 0;
  
  currentMoves.forEach((m, idx) => {
    let tr = document.createElement('tr');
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

    tr.innerHTML = `
      <td class="drag-handle" title="Sürükle">⣿</td>
      <td>${m.n}</td>
      <td>
        <input type="text" class="${wClass}" value="${m.w}" onchange="updateMove(${idx}, 'w', this.value)" 
               onfocus="updateBoard(${idx*2})" onkeydown="handleKey(event, ${idx}, 'w')">
        ${!wVal.valid && m.w ? `<button class="suggest-btn" onclick="showSuggest(${idx}, 'w', this)" tabindex="-1">?</button>` : ''}
      </td>
      <td>
        <input type="text" class="${bClass}" value="${m.b}" onchange="updateMove(${idx}, 'b', this.value)" 
               onfocus="updateBoard(${idx*2 + 1})" onkeydown="handleKey(event, ${idx}, 'b')">
        ${!bVal.valid && m.b ? `<button class="suggest-btn" onclick="showSuggest(${idx}, 'b', this)" tabindex="-1">?</button>` : ''}
      </td>
      <td><button class="btn-ghost" style="color:var(--error)" onclick="deleteMove(${idx})" tabindex="-1">✕</button></td>
    `;
    tbody.appendChild(tr);
  });

  const ban = document.getElementById('suspiciousBanner');
  if (errCount > 0) {
    ban.style.display = 'flex';
    document.getElementById('suspiciousCount').textContent = errCount;
  } else {
    ban.style.display = 'none';
  }

  if (window.tSortable) window.tSortable.destroy();
  window.tSortable = new Sortable(tbody, {
    handle: '.drag-handle',
    animation: 150,
    onEnd: (evt) => {
      const item = currentMoves.splice(evt.oldIndex, 1)[0];
      currentMoves.splice(evt.newIndex, 0, item);
      renumberMoves();
      saveState();
      renderTable();
    }
  });
}

function handleKey(e, idx, col) {
  if (e.key === 'ArrowDown' || e.key === 'Enter') {
    e.preventDefault();
    const nextRow = document.querySelectorAll('.move-row')[idx + 1];
    if (nextRow) nextRow.querySelectorAll('input')[col==='w'?0:1].focus();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    const prevRow = document.querySelectorAll('.move-row')[idx - 1];
    if (prevRow) prevRow.querySelectorAll('input')[col==='w'?0:1].focus();
  }
}

function updateMove(idx, color, val) {
  currentMoves[idx][color] = val.trim();
  saveState();
  renderTable();
}
function addMove() {
  const n = currentMoves.length > 0 ? currentMoves[currentMoves.length - 1].n + 1 : 1;
  currentMoves.push({ n, w: '', b: '' });
  saveState();
  renderTable();
}
function deleteMove(idx) {
  currentMoves.splice(idx, 1);
  renumberMoves();
  saveState();
  renderTable();
}
function renumberMoves() {
  let start = parseInt(document.getElementById('startMoveNum').value) || 1;
  currentMoves.forEach(m => m.n = start++);
}
function jumpToNextSuspicious() {
  const errInp = document.querySelector('input.invalid');
  if (errInp) { errInp.focus(); errInp.scrollIntoView({behavior:'smooth', block:'center'}); }
}

// --- CANLI TAHTA ---
function updateBoard(targetPly) {
  if (targetPly < 0) targetPly = 0;
  const maxPly = currentMoves.length * 2;
  if (targetPly > maxPly) targetPly = maxPly;
  
  chess.reset();
  let curr = 0;
  
  for (let i = 0; i < currentMoves.length; i++) {
    if (curr >= targetPly) break;
    if (currentMoves[i].w) {
      let e = currentMoves[i].w.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K');
      if(chess.move(e)) curr++; else break;
    }
    
    if (curr >= targetPly) break;
    if (currentMoves[i].b) {
      let e = currentMoves[i].b.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K');
      if(chess.move(e)) curr++; else break;
    }
  }
  
  boardPly = curr;
  boardObj.position(chess.fen(), true); // Animasyonlu geçiş
  document.getElementById('plyLabel').textContent = `${boardPly} / ${maxPly}`;
}
function goPly(ply) { updateBoard(ply); }

// --- HAMLE ÖNERİ (SUGGEST) ---
function showSuggest(idx, color, btnEl) {
  const popup = document.getElementById('suggestPopup');
  const list = document.getElementById('suggestList');
  list.innerHTML = '';
  
  let tc = new Chess();
  for(let i=0; i<idx; i++) {
    if(currentMoves[i].w) tc.move(currentMoves[i].w.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
    if(currentMoves[i].b) tc.move(currentMoves[i].b.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
  }
  if(color === 'b' && currentMoves[idx].w) {
    tc.move(currentMoves[idx].w.replace(/A/g,'N').replace(/F/g,'B').replace(/K/g,'R').replace(/V/g,'Q').replace(/Ş/g,'K'));
  }
  
  const moves = tc.moves();
  moves.forEach(m => {
    let tM = m.replace('N','A').replace('B','F').replace('R','K').replace('Q','V').replace('K','Ş');
    let c = document.createElement('div');
    c.className = 'suggest-item';
    c.textContent = tM;
    c.onclick = () => {
      updateMove(idx, color, tM);
      closeSuggestPopup();
    };
    list.appendChild(c);
  });
  
  const rect = btnEl.getBoundingClientRect();
  const cont = document.querySelector('.moves-table-container').getBoundingClientRect();
  
  popup.style.display = 'block';
  popup.style.top = (rect.bottom - cont.top + 5) + 'px';
  popup.style.left = Math.min((rect.left - cont.left), cont.width - 220) + 'px';
}
function closeSuggestPopup() { document.getElementById('suggestPopup').style.display = 'none'; }

// --- GERİ/İLERİ AL (UNDO/REDO) ---
function saveState() {
  historyUndo.push(JSON.stringify(currentMoves));
  if (historyUndo.length > 20) historyUndo.shift();
  historyRedo = [];
  updateUndoUI();
}
function undo() {
  if (historyUndo.length > 1) {
    historyRedo.push(historyUndo.pop());
    currentMoves = JSON.parse(historyUndo[historyUndo.length - 1]);
    renderTable();
    updateUndoUI();
  }
}
function redo() {
  if (historyRedo.length > 0) {
    const s = historyRedo.pop();
    currentMoves = JSON.parse(s);
    historyUndo.push(s);
    renderTable();
    updateUndoUI();
  }
}
function updateUndoUI() {
  document.getElementById('undoBtn').disabled = historyUndo.length <= 1;
  document.getElementById('redoBtn').disabled = historyRedo.length === 0;
}
document.addEventListener('keydown', e => {
  if (currentStage === 2 && e.ctrlKey) {
    if (e.key === 'z') { e.preventDefault(); undo(); }
    if (e.key === 'y') { e.preventDefault(); redo(); }
  }
});

// --- METİN OLARAK DÜZENLE ---
function openRawPGNEditor() {
  const modal = document.getElementById('rawPgnModal');
  const input = document.getElementById('rawPgnInput');
  
  let rawText = '';
  currentMoves.forEach(m => {
    if (m.w || m.b) {
      rawText += `${m.n}. ${m.w} ${m.b} `;
    }
  });
  input.value = rawText.trim();
  modal.classList.add('show');
}

function closeRawPGNEditor() {
  document.getElementById('rawPgnModal').classList.remove('show');
}

function applyRawPGN() {
  const input = document.getElementById('rawPgnInput').value.trim();
  if (!input) { closeRawPGNEditor(); return; }

  const tokens = input.split(/\s+/);
  let newMoves = [];
  let currentObj = null;
  let moveNum = parseInt(document.getElementById('startMoveNum').value) || 1;

  for (let i = 0; i < tokens.length; i++) {
    let t = tokens[i];
    if (t.match(/^\d+\.$/)) { // Hamle numarası (örn 1.)
      if (currentObj && (currentObj.w || currentObj.b)) {
        newMoves.push(currentObj);
      }
      currentObj = { n: parseInt(t), w: '', b: '' };
    } else {
      if (!currentObj) currentObj = { n: moveNum++, w: '', b: '' };
      
      if (!currentObj.w) {
        currentObj.w = t;
      } else if (!currentObj.b) {
        currentObj.b = t;
        newMoves.push(currentObj);
        currentObj = null;
        moveNum++;
      }
    }
  }
  if (currentObj && (currentObj.w || currentObj.b)) newMoves.push(currentObj);

  if (newMoves.length > 0) {
    currentMoves = newMoves;
    saveState();
    renderTable();
    showToast('Hamleler metinden uygulandı.', 'success');
  }
  closeRawPGNEditor();
}

// --- ONAYLAMA (STAGE 3) ---
function confirmMoves() {
  showStage(3);
  const out = document.getElementById('pgnOutput');
  
  const w = document.getElementById('metaWhite').value || '?';
  const b = document.getElementById('metaBlack').value || '?';
  const we = document.getElementById('metaWhiteElo').value || '';
  const be = document.getElementById('metaBlackElo').value || '';
  const ev = document.getElementById('metaEvent').value || '?';
  const d = document.getElementById('metaDate').value || new Date().toISOString().split('T')[0].replace(/-/g,'.');
  const res = document.getElementById('metaResult').value;
  
  let pgn = `[Event "${ev}"]\n[Site "?"]\n[Date "${d}"]\n[Round "?"]\n[White "${w}"]\n[Black "${b}"]\n[Result "${res}"]\n`;
  if (we) pgn += `[WhiteElo "${we}"]\n`;
  if (be) pgn += `[BlackElo "${be}"]\n`;
  pgn += "\n";
  
  let moveStr = "";
  let validMoveCount = 0;
  currentMoves.forEach(m => {
    if (m.w || m.b) {
      moveStr += `${m.n}. ${m.w || ''} ${m.b || ''} `;
      if (m.w) validMoveCount++;
      if (m.b) validMoveCount++;
    }
  });
  moveStr += res;
  
  out.textContent = pgn + moveStr.trim();
  document.getElementById('totalMovesInfo').textContent = `Toplam ${validMoveCount} yarım hamle (ply) analiz edildi.`;
  
  saveToHistory({
    id: Date.now().toString(),
    date: new Date().toISOString(),
    event: ev, white: w, black: b, result: res,
    moves: validMoveCount,
    pgn: out.textContent,
    photo: processedImageBase64
  });
  updateHistoryBadge();
}

// --- PAYLAŞIM ---
function copyPGN() {
  const text = document.getElementById('pgnOutput').textContent;
  navigator.clipboard.writeText(text).then(() => showToast('PGN kopyalandı!','success'));
}
function copyPGNasImage() {
  showToast('PNG yakında eklenecek','info'); // Şimdilik gizli (user request)
}
function goBackToEdit() { showStage(2); }
function resetApp() {
  resetUpload();
  currentMoves = [];
  historyUndo = [];
  historyRedo = [];
  matchPages = [];
  document.getElementById('metaWhite').value = '';
  document.getElementById('metaBlack').value = '';
  showStage(1);
}

function showStage(s) {
  currentStage = s;
  document.querySelectorAll('.stage').forEach(el => el.classList.remove('active'));
  document.getElementById(`stage-${s}`).classList.add('active');
  
  document.querySelectorAll('.progress-bar .step').forEach((el, i) => {
    if (i + 1 === s) el.classList.add('current');
    else el.classList.remove('current');
  });
}

function showMainView() {
  document.getElementById('historyView').classList.remove('active');
  document.getElementById('mainView').classList.add('active');
}
function showHistoryPage() {
  document.getElementById('mainView').classList.remove('active');
  document.getElementById('historyView').classList.add('active');
  loadHistoryList();
}

// --- GEÇMİŞ (HISTORY) YÖNETİMİ ---
function getHistory() {
  try { return JSON.parse(localStorage.getItem('chess_ocr_history') || '[]'); }
  catch(e) { return []; }
}
function saveToHistory(entry) {
  const h = getHistory();
  h.unshift(entry);
  localStorage.setItem('chess_ocr_history', JSON.stringify(h.slice(0,50)));
}
function updateHistoryBadge() {
  const bdg = document.getElementById('historyBadge');
  const cnt = getHistory().length;
  if (cnt > 0) { bdg.textContent = cnt; bdg.style.display = 'inline-flex'; }
  else { bdg.style.display = 'none'; }
}

let activeHistoryEntries = [];
function loadHistoryList() {
  activeHistoryEntries = getHistory();
  applyHistoryFilters();
  document.getElementById('historyDetailView').style.display = 'none';
  document.getElementById('historyListView').style.display = 'block';
}

function applyHistoryFilters() {
  const q = document.getElementById('historySearchInput').value.toLowerCase();
  const sort = document.getElementById('historySortSelect').value;
  const resF = document.getElementById('historyResultFilter').value;
  
  let filtered = activeHistoryEntries.filter(e => {
    const txt = `${e.white} ${e.black} ${e.event}`.toLowerCase();
    const matchQ = txt.includes(q);
    const matchR = resF === 'all' || e.result === resF;
    return matchQ && matchR;
  });
  
  filtered.sort((a,b) => {
    if (sort === 'date-desc') return new Date(b.date) - new Date(a.date);
    if (sort === 'date-asc') return new Date(a.date) - new Date(b.date);
    if (sort === 'moves-desc') return b.moves - a.moves;
    if (sort === 'moves-asc') return a.moves - b.moves;
    return 0;
  });
  
  const ls = document.getElementById('historyList');
  ls.innerHTML = '';
  
  if (filtered.length === 0) {
    document.getElementById('historyEmpty').style.display = 'block';
  } else {
    document.getElementById('historyEmpty').style.display = 'none';
    filtered.forEach(e => {
      const d = new Date(e.date).toLocaleDateString('tr-TR', {day:'numeric',month:'short'});
      const el = document.createElement('div');
      el.className = 'history-card';
      el.onclick = () => openHistoryDetail(e.id);
      
      let badgeColor = 'var(--text-dim)';
      let badgeTxt = e.result;
      if (e.result === '1-0') { badgeColor = '#10b981'; badgeTxt = 'Beyaz K.'; }
      else if (e.result === '0-1') { badgeColor = '#ef4444'; badgeTxt = 'Siyah K.'; }
      else if (e.result === '1/2-1/2') { badgeColor = '#f59e0b'; badgeTxt = 'Berabere'; }
      
      el.innerHTML = `
        <div class="hc-img"><img src="${e.photo || ''}" alt="Thumb"></div>
        <div class="hc-content">
          <div class="hc-title">${e.white !== '?' ? e.white : 'Oyuncu 1'} <span>vs</span> ${e.black !== '?' ? e.black : 'Oyuncu 2'}</div>
          <div class="hc-sub">🏆 ${e.event} • 📅 ${d}</div>
          <div class="hc-foot">
            <span class="hc-moves">♟️ ${e.moves} hamle</span>
            <span class="hc-res" style="color:${badgeColor}">${badgeTxt}</span>
          </div>
        </div>
      `;
      ls.appendChild(el);
    });
  }
}

let currHistoryId = null;
function openHistoryDetail(id) {
  currHistoryId = id;
  const entry = activeHistoryEntries.find(e => e.id === id);
  if (!entry) return;
  
  document.getElementById('historyListView').style.display = 'none';
  document.getElementById('historyDetailView').style.display = 'block';
  
  document.getElementById('historyDetailPhoto').src = entry.photo;
  document.getElementById('historyDetailPGN').textContent = entry.pgn;
  
  const d = new Date(entry.date).toLocaleString('tr-TR');
  document.getElementById('historyDetailInfo').innerHTML = `
    <b>Tarih:</b> ${d} <br>
    <b>Oyun:</b> ${entry.white} - ${entry.black} <br>
    <b>Turnuva:</b> ${entry.event} <br>
    <b>Sonuç:</b> ${entry.result} <br>
    <b>Hamle Sayısı:</b> ${entry.moves} ply
  `;
}
function closeHistoryDetail() {
  document.getElementById('historyDetailView').style.display = 'none';
  document.getElementById('historyListView').style.display = 'block';
  currHistoryId = null;
}
function copyCurrentHistoryPGN() {
  const t = document.getElementById('historyDetailPGN').textContent;
  navigator.clipboard.writeText(t).then(() => showToast('PGN kopyalandı!','success'));
}
function copyCurrentHistoryPNG() { showToast('PNG kopyalama yakında eklenecek','info'); }
function deleteCurrentHistoryEntry() {
  if (!confirm('Bu analizi silmek istediğinize emin misiniz?')) return;
  let h = getHistory();
  h = h.filter(e => e.id !== currHistoryId);
  localStorage.setItem('chess_ocr_history', JSON.stringify(h));
  updateHistoryBadge();
  closeHistoryDetail();
  loadHistoryList();
  showToast('Kayıt silindi','success');
}
function clearAllHistory() {
  if (!confirm('Tüm geçmişi silmek istediğinize emin misiniz? Geri alınamaz!')) return;
  localStorage.removeItem('chess_ocr_history');
  updateHistoryBadge();
  loadHistoryList();
  showToast('Tüm geçmiş temizlendi','success');
}

function editCurrentHistoryEntry() {
  const entry = activeHistoryEntries.find(e => e.id === currHistoryId);
  if (!entry) return;
  
  resetUpload();
  processedImageBase64 = entry.photo;
  
  const pgnTxt = entry.pgn;
  const moveMatch = pgnTxt.split('\n\n');
  const movesRaw = moveMatch.length > 1 ? moveMatch[1] : '';
  
  const moveRegex = /(\d+)\.\s+([^\s]+)(?:\s+([^\s]+))?/g;
  let movesParsed = [];
  let match;
  while ((match = moveRegex.exec(movesRaw)) !== null) {
    movesParsed.push({
      n: parseInt(match[1]),
      w: match[2] || '',
      b: match[3] && match[3] !== '*' && match[3] !== '1-0' && match[3] !== '0-1' && match[3] !== '1/2-1/2' ? match[3] : ''
    });
  }
  
  if (movesParsed.length === 0) movesParsed.push({n:1, w:'', b:''});
  
  currentMoves = movesParsed;
  
  // Meta verileri doldur
  const getMeta = (regex) => { const m = pgnTxt.match(regex); return m ? m[1] : ''; };
  document.getElementById('metaWhite').value = getMeta(/\[White "([^"]+)"\]/);
  document.getElementById('metaBlack').value = getMeta(/\[Black "([^"]+)"\]/);
  document.getElementById('metaWhiteElo').value = getMeta(/\[WhiteElo "([^"]+)"\]/);
  document.getElementById('metaBlackElo').value = getMeta(/\[BlackElo "([^"]+)"\]/);
  document.getElementById('metaEvent').value = getMeta(/\[Event "([^"]+)"\]/);
  const dVal = getMeta(/\[Date "([^"]+)"\]/).replace(/\./g, '-');
  document.getElementById('metaDate').value = dVal;
  document.getElementById('metaResult').value = getMeta(/\[Result "([^"]+)"\]/) || '*';
  
  showMainView();
  showStage(2);
  initEditor();
  showToast('Geçmiş kayıt düzenlemeye açıldı', 'info');
}

// --- TEST OYUNU YÜKLE ---
function loadTestGame() {
  resetUpload();
  // Örnek resim placeholder (gerçekte kullanıcı resmi yükleyebilir, test için boş)
  processedImageBase64 = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23eee'/%3E%3Ctext x='15' y='50' font-family='sans-serif' font-size='12' fill='%23999'%3EÖrnek Fotoğraf%3C/text%3E%3C/svg%3E";
  
  currentMoves = [
    { n: 1, w: "e4", b: "e5" },
    { n: 2, w: "Af3", b: "Ac6" },
    { n: 3, w: "Fb5", b: "a6" },
    { n: 4, w: "Fa4", b: "Af6" },
    { n: 5, w: "O-O", b: "Fe7" },
    { n: 6, w: "Ke1", b: "b5" },
    { n: 7, w: "Fb3", b: "d6" }
  ];
  
  document.getElementById('metaWhite').value = "Mikhail Tal";
  document.getElementById('metaBlack').value = "Bobby Fischer";
  document.getElementById('metaEvent').value = "Bled 1961";
  document.getElementById('metaResult').value = "1-0";
  
  showStage(2);
  initEditor();
  showToast("Test oyunu yüklendi", "info");
}

// --- TOUR (NASIL KULLANILIR) ---
let tourIndex = 0;
function openTour() {
  document.getElementById('tourModal').classList.add('show');
  tourGoTo(0);
}
function closeTour() { document.getElementById('tourModal').classList.remove('show'); }
function tourGo(dir) {
  const slides = document.querySelectorAll('.tour-slide');
  let next = tourIndex + dir;
  if (next < 0) next = 0;
  if (next >= slides.length) next = slides.length - 1;
  tourGoTo(next);
}
function tourGoTo(idx) {
  const slides = document.querySelectorAll('.tour-slide');
  slides.forEach(s => s.classList.remove('on'));
  slides[idx].classList.add('on');
  tourIndex = idx;
  
  document.getElementById('tourPrev').style.visibility = idx === 0 ? 'hidden' : 'visible';
  if (idx === slides.length - 1) {
    document.getElementById('tourNext').textContent = 'Anladım ✓';
    document.getElementById('tourNext').onclick = closeTour;
  } else {
    document.getElementById('tourNext').textContent = 'İleri →';
    document.getElementById('tourNext').onclick = () => tourGo(1);
  }
  
  const dC = document.getElementById('tourDots');
  dC.innerHTML = '';
  for(let i=0; i<slides.length; i++) {
    const d = document.createElement('div');
    d.className = 'tdot ' + (i===idx ? 'on' : '');
    d.onclick = () => tourGoTo(i);
    dC.appendChild(d);
  }
}

// --- LIGHTBOX ---
function openLightbox(src) {
  const lb = document.getElementById('lightbox');
  document.getElementById('lightboxImg').src = src;
  lb.classList.add('show');
}
function closeLightbox() { document.getElementById('lightbox').classList.remove('show'); }

