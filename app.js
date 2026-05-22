/* =====================================================
   app.js — WebDrop v4  (Multi-file, GitHub Pages)
   ===================================================== */
'use strict';

// ─── Constants ────────────────────────────────────────
const _isLocalhost  = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const GITHUB_API    = _isLocalhost ? '/api/github' : 'https://api.github.com';
const STORAGE_TOKEN = 'htmltoqr_github_token';
const STORAGE_USER  = 'htmltoqr_github_user';
const STORAGE_HIST  = 'htmltoqr_history';
const GITHUB_REPO   = 'webdrop';

// ─── DOM References ───────────────────────────────────
const $ = (id) => document.getElementById(id);
const tokenInput        = $('github-token-input');
const togglePassBtn     = $('toggle-token-visibility');
const saveTokenBtn      = $('btn-save-token');
const tokenStatusBadge  = $('token-status-badge');
const dropZone          = $('drop-zone');
const fileInput         = $('file-input');
const browseBtn         = $('btn-browse');
const deployBtn         = $('btn-deploy');
const progressContainer = $('progress-container');
const progressBar       = $('progress-bar');
const progressLabel     = $('progress-label');
const progressSublabel  = $('progress-sublabel');
const stepResult        = $('step-result');
const resultsGrid       = $('results-grid');
const resultsSummary    = $('results-summary');
const btnDownloadAll    = $('btn-download-all');
const historyList       = $('history-list');
const historyEmpty      = $('history-empty');
const clearHistBtn      = $('btn-clear-history');
const toast             = $('toast');
const btnSettings       = $('btn-settings');
const settingsModal     = $('settings-modal');
const btnCloseSetting   = $('btn-close-settings');
const fileListEl        = $('file-list');

// ─── State ────────────────────────────────────────────
let selectedFiles  = [];   // Array<File>
let deployResults  = [];   // Array<DeployResult>
let toastHideTimer = null;
let cachedUsername = null;
let abortDeploy    = false;

// ─── Init ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  checkProtocol();
  loadCredentials();
  renderHistory();
  bindEvents();
});

// ─── Protocol Warning ─────────────────────────────────
function checkProtocol() {
  if (window.location.protocol !== 'file:') return;
  const warning = document.createElement('div');
  warning.id = 'protocol-warning';
  warning.setAttribute('role', 'alert');
  warning.style.cssText = [
    'background:linear-gradient(135deg,#7c2d12,#991b1b)',
    'border-bottom:1px solid rgba(248,113,113,0.35)',
    'padding:13px 24px', 'display:flex', 'align-items:center',
    'gap:12px', 'font-size:0.84rem', 'color:#fca5a5',
    'position:sticky', 'top:64px', 'z-index:98', 'flex-wrap:wrap',
  ].join(';');
  warning.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true">
      <path d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495z" stroke="currentColor" stroke-width="1.8"/>
      <path d="M10 8v3M10 13.5h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
    <span style="flex:1">
      <strong>⚠️ Cần chạy qua local server!</strong>
      Hãy chạy: <code style="background:rgba(0,0,0,0.35);padding:2px 8px;border-radius:5px;font-family:monospace">node server.js</code>
      rồi mở <a href="http://localhost:3000" style="color:#fbbf24;font-weight:600;text-decoration:underline" target="_blank">http://localhost:3000</a>
    </span>
    <button onclick="document.getElementById('protocol-warning').remove()"
      style="background:none;border:none;color:#fca5a5;cursor:pointer;font-size:1.4rem;line-height:1;flex-shrink:0"
      aria-label="Đóng">×</button>
  `;
  const header = document.querySelector('.header');
  if (header?.nextSibling) header.parentNode.insertBefore(warning, header.nextSibling);
  else document.body.prepend(warning);
}

// ─── Credentials ──────────────────────────────────────
function loadCredentials() {
  const token    = localStorage.getItem(STORAGE_TOKEN);
  const username = localStorage.getItem(STORAGE_USER);
  if (token) {
    tokenInput.value = token;
    cachedUsername   = username || null;
    markTokenSaved(username);
  }
}

async function saveToken() {
  const token = tokenInput.value.trim();
  if (!token) {
    showToast('Vui lòng nhập GitHub Personal Access Token!', 'error');
    tokenInput.focus();
    return;
  }
  showToast('Đang xác thực token GitHub...', 'info');
  saveTokenBtn.disabled = true;
  try {
    const res = await githubFetch('/user', token);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(`❌ Token lỗi: ${err.message || 'Không hợp lệ'}`, 'error');
      return;
    }
    const user     = await res.json();
    cachedUsername = user.login;
    localStorage.setItem(STORAGE_TOKEN, token);
    localStorage.setItem(STORAGE_USER, user.login);
    markTokenSaved(user.login);
    showToast(`✅ Xác thực thành công: ${user.login}`, 'success');
    updateDeployBtn();
    settingsModal.hidden = true;
  } catch (err) {
    console.error('[saveToken]', err);
    showToast('Lỗi kết nối. Hãy chắc server.js đang chạy.', 'error');
  } finally {
    saveTokenBtn.disabled = false;
  }
}

function markTokenSaved(username) {
  tokenStatusBadge.innerHTML = `
    <span class="status-badge saved">
      <svg width="10" height="10" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" fill="currentColor"/>
      </svg>
      ${username ? escapeHtml(username) : 'Đã lưu'}
    </span>
  `;
}

// ─── File Handling (multi-file) ───────────────────────
function handleFilesSelect(fileList) {
  const htmlFiles = Array.from(fileList).filter(f => /\.(html|htm)$/i.test(f.name));
  if (!htmlFiles.length) {
    showToast('Chỉ chấp nhận file .html hoặc .htm!', 'error');
    return;
  }
  // Add files, skip duplicates by name
  let added = 0;
  htmlFiles.forEach(f => {
    if (!selectedFiles.find(s => s.name === f.name)) {
      selectedFiles.push(f);
      added++;
    }
  });
  if (added === 0) showToast('File đã có trong danh sách!', 'info');
  renderFileList();
  updateDeployBtn();
}

function removeFile(idx) {
  selectedFiles.splice(idx, 1);
  renderFileList();
  updateDeployBtn();
  if (!selectedFiles.length) resetDropZone();
}
window.removeFile = removeFile;

function clearAllFiles() {
  selectedFiles = [];
  renderFileList();
  updateDeployBtn();
  resetDropZone();
}
window.clearAllFiles = clearAllFiles;

function resetDropZone() {
  dropZone.classList.remove('file-ready');
  const title = dropZone.querySelector('.drop-title');
  const sub   = dropZone.querySelector('.drop-subtitle');
  const btn   = dropZone.querySelector('#btn-browse');
  if (title) title.innerHTML = `Kéo file <code>.html</code> vào đây`;
  if (sub)   sub.style.display = '';
  if (btn)   btn.style.display = '';
}

function renderFileList() {
  if (!selectedFiles.length) { fileListEl.hidden = true; return; }
  fileListEl.hidden = false;
  const totalSize = selectedFiles.reduce((s, f) => s + f.size, 0);

  fileListEl.innerHTML = `
    <div class="file-list-header">
      <span>${selectedFiles.length} file · ${formatBytes(totalSize)}</span>
      <button class="btn-text" onclick="clearAllFiles()">Xoá tất cả</button>
    </div>
    <div class="file-list-items">
      ${selectedFiles.map((f, i) => `
        <div class="file-list-item">
          <div class="file-item-badge">HTML</div>
          <div class="file-item-info">
            <div class="file-item-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</div>
            <div class="file-item-size">${formatBytes(f.size)}</div>
          </div>
          <button class="file-item-remove" onclick="removeFile(${i})"
                  aria-label="Xoá ${escapeHtml(f.name)}" title="Xoá file này">✕</button>
        </div>
      `).join('')}
    </div>
    <div class="file-list-footer">
      <button class="btn-text" onclick="document.getElementById('file-input').click()"
              style="font-size:0.82rem;color:var(--accent-hover);">+ Thêm file</button>
    </div>
  `;

  // Update drop zone visual
  dropZone.classList.add('file-ready');
  const title = dropZone.querySelector('.drop-title');
  const sub   = dropZone.querySelector('.drop-subtitle');
  const btn   = dropZone.querySelector('#btn-browse');
  if (title) title.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none"
         style="display:inline;vertical-align:-2px;margin-right:5px" aria-hidden="true">
      <path d="M9 12l2 2 4-4" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12 3H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7l-4-4z" stroke="#34d399" stroke-width="1.8"/>
    </svg>
    <span style="color:#34d399">${selectedFiles.length} file đã chọn</span>`;
  if (sub) sub.style.display = 'none';
  if (btn) btn.style.display = 'none';
}

// ─── Deploy (sequential batch) ────────────────────────
async function doDeploy() {
  const token = localStorage.getItem(STORAGE_TOKEN);
  if (!token)                { showToast('Bạn chưa lưu GitHub Token!', 'error'); return; }
  if (!selectedFiles.length) { showToast('Vui lòng chọn file HTML!',  'error'); return; }

  stepResult.hidden = true;
  deployResults     = [];
  abortDeploy       = false;
  setDeployLoading(true);

  try {
    // 1. Authenticate
    setProgress(5, 'Đang xác thực GitHub...', '');
    if (!cachedUsername) {
      const userRes = await githubFetch('/user', token);
      if (!userRes.ok) throw new Error('GitHub Token không hợp lệ. Vui lòng lưu lại token.');
      const u = await userRes.json();
      cachedUsername = u.login;
      localStorage.setItem(STORAGE_USER, cachedUsername);
    }

    // 2. Ensure repo + Pages (once for all files)
    setProgress(10, 'Đang kiểm tra repository...', '');
    await ensureRepoAndPages(cachedUsername, GITHUB_REPO, token);

    // 3. Upload each file sequentially
    const total = selectedFiles.length;
    for (let i = 0; i < total; i++) {
      if (abortDeploy) break;
      const file = selectedFiles[i];
      const pct  = 15 + Math.round((i / total) * 80);
      setProgress(pct, `Đang upload (${i + 1} / ${total})...`, file.name);

      try {
        const result = await deployOneFile(file, cachedUsername, GITHUB_REPO, token);
        deployResults.push({ ...result, status: 'ok' });
        saveToHistory({ ...result, deployedAt: new Date().toISOString() });
      } catch (err) {
        console.error(`[Deploy] ${file.name}:`, err);
        deployResults.push({
          filename: file.name, url: '', status: 'error', errorMsg: err.message,
        });
      }
    }

    setProgress(100, 'Hoàn thành! 🎉', '');
    await delay(300);

    renderDeployResults();
    renderHistory();

    const okCount  = deployResults.filter(r => r.status === 'ok').length;
    const errCount = deployResults.filter(r => r.status === 'error').length;
    showToast(
      errCount
        ? `✅ ${okCount} file OK · ❌ ${errCount} lỗi`
        : `🚀 Upload thành công ${okCount} file! Site live sau 1–3 phút.`,
      okCount ? 'success' : 'error'
    );

  } catch (err) {
    console.error('[Deploy Error]', err);
    showToast(`❌ Lỗi: ${err.message}`, 'error');
  } finally {
    setDeployLoading(false);
    resetProgress();
  }
}

async function deployOneFile(file, username, repoName, token) {
  const baseName = file.name.replace(/\.(html|htm)$/i, '');
  const fileName = (slugify(baseName) || 'page') + '.html';

  // Read file → base64
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result.split(',')[1]);
    reader.onerror = () => reject(new Error(`Lỗi đọc file: ${file.name}`));
    reader.readAsDataURL(file);
  });

  // Check existing SHA (required to update an existing file)
  let existingSha = null;
  const checkRes  = await githubFetch(
    `/repos/${username}/${repoName}/contents/${fileName}`, token
  );
  if (checkRes.ok) existingSha = (await checkRes.json()).sha;

  // Upload
  const uploadBody = { message: `Upload ${fileName} via WebDrop`, content: base64 };
  if (existingSha) uploadBody.sha = existingSha;

  const uploadRes = await githubFetch(
    `/repos/${username}/${repoName}/contents/${fileName}`, token,
    { method: 'PUT', body: JSON.stringify(uploadBody) }
  );

  if (!uploadRes.ok) {
    const errData = await uploadRes.json().catch(() => ({}));
    throw new Error(errData.message || `Upload thất bại: ${fileName}`);
  }

  return {
    url:      `https://${username}.github.io/${repoName}/${fileName}`,
    filename: file.name,
    repoName,
  };
}

// ─── Ensure Repo + Pages ──────────────────────────────
async function ensureRepoAndPages(username, repoName, token) {
  const repoRes = await githubFetch(`/repos/${username}/${repoName}`, token);
  let defaultBranch = 'main';

  if (repoRes.ok) {
    const info = await repoRes.json();
    defaultBranch = info.default_branch || 'main';
    await ensurePages(username, repoName, token, defaultBranch);
    return;
  }
  if (repoRes.status !== 404) throw new Error(`Lỗi kiểm tra repo: HTTP ${repoRes.status}`);

  setProgress(28, 'Đang tạo repository lần đầu...', '');
  const createRes = await githubFetch('/user/repos', token, {
    method: 'POST',
    body: JSON.stringify({
      name: repoName, description: 'HTML files hosted via WebDrop',
      private: false, auto_init: true,
    }),
  });
  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}));
    throw new Error(`Không thể tạo repo: ${err.message || 'Lỗi không xác định'}`);
  }
  const createdInfo = await createRes.json();
  defaultBranch = createdInfo.default_branch || 'main';
  setProgress(35, `Đang khởi tạo nhánh ${defaultBranch}...`, '');
  await delay(4000);
  await ensurePages(username, repoName, token, defaultBranch);
}

async function ensurePages(username, repoName, token, branch) {
  const checkRes = await githubFetch(`/repos/${username}/${repoName}/pages`, token);
  if (checkRes.ok) return;
  const pagesRes = await githubFetch(`/repos/${username}/${repoName}/pages`, token, {
    method: 'POST',
    body:   JSON.stringify({ source: { branch, path: '/' } }),
  });
  if (!pagesRes.ok && pagesRes.status !== 409 && pagesRes.status !== 422) {
    const body = await pagesRes.text().catch(() => '');
    console.warn(`[Pages] Không thể bật trên nhánh ${branch}: ${pagesRes.status}`, body);
  }
}

// ─── Render Results Grid ──────────────────────────────
function renderDeployResults() {
  const okCount  = deployResults.filter(r => r.status === 'ok').length;
  const errCount = deployResults.filter(r => r.status === 'error').length;

  resultsSummary.textContent = errCount
    ? `${okCount} file thành công · ${errCount} file lỗi`
    : `${okCount} file đã upload · Site sẽ live sau 1–3 phút`;

  if (btnDownloadAll) {
    btnDownloadAll.style.display = okCount > 0 ? 'inline-flex' : 'none';
  }

  resultsGrid.innerHTML = '';
  deployResults.forEach((result, idx) => {
    const card = document.createElement('div');
    card.className = 'result-qr-card' + (result.status === 'error' ? ' status-error' : '');
    card.setAttribute('role', 'listitem');

    const displayName = (result.filename || '')
      .replace(/\.(html|htm)$/i, '')
      .replace(/[_-]/g, ' ');

    if (result.status === 'error') {
      card.innerHTML = `
        <div class="qr-error-icon">✕</div>
        <p class="result-qr-name">${escapeHtml(displayName)}</p>
        <p class="result-qr-error">${escapeHtml(result.errorMsg || 'Lỗi không xác định')}</p>
      `;
    } else {
      const shortUrl = result.url.replace('https://', '');
      card.innerHTML = `
        <div class="result-qr-mini" id="qr-mini-${idx}"></div>
        <p class="result-qr-name" title="${escapeHtml(result.filename)}">${escapeHtml(displayName)}</p>
        <div class="result-qr-url-row">
          <a class="result-qr-url" href="${escapeHtml(result.url)}"
             target="_blank" rel="noopener noreferrer"
             title="${escapeHtml(result.url)}">${escapeHtml(shortUrl)}</a>
          <button class="btn-icon btn-copy-mini" data-url="${escapeHtml(result.url)}"
                  title="Sao chép URL" aria-label="Sao chép URL">
            <svg viewBox="0 0 20 20" fill="none">
              <rect x="7" y="7" width="10" height="12" rx="2" stroke="currentColor" stroke-width="1.8"/>
              <path d="M3 13V3h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div class="result-qr-actions">
          <a class="btn-outline btn-sm full-width" href="${escapeHtml(result.url)}"
             target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 20 20" fill="none">
              <path d="M10 3H5a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-5M13 3h4m0 0v4m0-4L9 11"
                    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Mở
          </a>
          <button class="btn-primary btn-sm full-width" onclick="downloadQRByIndex(${idx})"
                  aria-label="Tải QR code">
            <svg viewBox="0 0 20 20" fill="none">
              <path d="M10 12V3M10 12l-3-3M10 12l3-3M3 17h14"
                    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Tải QR
          </button>
        </div>
      `;

      // Generate QR code (160px display size)
      const qrContainer = card.querySelector('.result-qr-mini');
      // eslint-disable-next-line no-new
      new QRCode(qrContainer, {
        text:         result.url,
        width:        160,
        height:       160,
        colorDark:    '#1a0a3a',
        colorLight:   '#ffffff',
        correctLevel: QRCode.CorrectLevel.H,
      });
    }
    resultsGrid.appendChild(card);
  });

  // Bind copy buttons
  resultsGrid.querySelectorAll('.btn-copy-mini').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.url).catch(() => {});
      showToast('Đã sao chép URL! ✓', 'info');
    });
  });

  stepResult.hidden = false;
  stepResult.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─── Download QR by Index ─────────────────────────────
window.downloadQRByIndex = function(idx) {
  const result = deployResults[idx];
  if (!result || result.status === 'error') return;

  // Generate high-res QR off-screen (256px)
  const tempDiv = document.createElement('div');
  tempDiv.style.cssText = 'position:fixed;top:-9999px;left:-9999px;';
  document.body.appendChild(tempDiv);

  // eslint-disable-next-line no-new
  new QRCode(tempDiv, {
    text:         result.url,
    width:        256,
    height:       256,
    colorDark:    '#1a0a3a',
    colorLight:   '#ffffff',
    correctLevel: QRCode.CorrectLevel.H,
  });

  setTimeout(() => {
    const qrCanvas = tempDiv.querySelector('canvas');
    const qrImg    = tempDiv.querySelector('img');
    makeAndDownloadQRCard(qrCanvas, qrImg, result);
    document.body.removeChild(tempDiv);
  }, 200);
};

// ─── Download All QRs ─────────────────────────────────
async function downloadAllQRs() {
  const okCount = deployResults.filter(r => r.status === 'ok').length;
  if (!okCount) return;
  showToast(`Đang chuẩn bị ${okCount} QR...`, 'info');
  for (let i = 0; i < deployResults.length; i++) {
    if (deployResults[i].status !== 'ok') continue;
    window.downloadQRByIndex(i);
    await delay(700); // stagger to avoid browser download blocking
  }
}

// ─── QR Card PNG Generation ───────────────────────────
function makeAndDownloadQRCard(qrCanvas, qrImg, result) {
  const SCALE     = 2;
  const qrSize    = qrCanvas ? qrCanvas.width : 256;
  const padH      = 36;
  const padTop    = 64;
  const padQr     = 20;
  const padBottom = 48;
  const cardW     = qrSize + padH * 2;
  const cardH     = padTop + qrSize + padQr + padBottom;

  const out = document.createElement('canvas');
  out.width  = cardW * SCALE;
  out.height = cardH * SCALE;
  const ctx  = out.getContext('2d');
  ctx.scale(SCALE, SCALE);

  // White background with rounded corners
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 0, 0, cardW, cardH, 20);
  ctx.fill();

  // Blue title (filename without extension)
  const rawName   = (result.filename || 'QR Code').replace(/\.(html|htm)$/i, '');
  const titleText = rawName.replace(/[_-]/g, ' ').trim();
  const titleSize = clampFont(titleText, cardW - padH * 2 - 8, 19);
  ctx.fillStyle    = '#2563eb';
  ctx.font         = `700 ${titleSize}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(truncateText(ctx, titleText, cardW - padH * 2 - 8), cardW / 2, padTop / 2);

  // QR code image
  if (qrCanvas)   ctx.drawImage(qrCanvas, padH, padTop);
  else if (qrImg) ctx.drawImage(qrImg, padH, padTop, qrSize, qrSize);

  // Divider line
  const divY = padTop + qrSize + padQr * 0.5;
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth   = 1;
  ctx.beginPath();
  ctx.moveTo(padH + 8, divY);
  ctx.lineTo(cardW - padH - 8, divY);
  ctx.stroke();

  // URL label
  const urlClean = (result.url || '').replace(/^https?:\/\//, '');
  ctx.fillStyle    = '#9ca3af';
  ctx.font         = `400 10.5px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(truncateText(ctx, urlClean, cardW - padH * 2 - 8), cardW / 2, divY + (cardH - divY) / 2);

  // Trigger download
  const name = (result.filename || 'qr').replace(/\.(html|htm)$/i, '');
  const link = document.createElement('a');
  link.download = `QR_${slugify(name) || 'code'}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
  showToast('Đã tải QR Code! ✓', 'success');
}

// ─── History ──────────────────────────────────────────
function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_HIST) || '[]'); }
  catch { return []; }
}

function saveToHistory(item) {
  const hist = loadHistory();
  hist.unshift(item);
  localStorage.setItem(STORAGE_HIST, JSON.stringify(hist.slice(0, 50)));
}

function renderHistory() {
  historyList.querySelectorAll('.history-item').forEach(el => el.remove());
  const hist = loadHistory();
  if (hist.length === 0) { historyEmpty.style.display = 'flex'; return; }
  historyEmpty.style.display = 'none';

  hist.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.setAttribute('role', 'listitem');
    const shortName = item.filename || 'index.html';
    const ext       = shortName.split('.').pop().toUpperCase();

    div.innerHTML = `
      <div class="history-icon" aria-hidden="true">${escapeHtml(ext)}</div>
      <div class="history-info">
        <div class="history-name" title="${escapeHtml(shortName)}">${escapeHtml(shortName)}</div>
        <div class="history-url"  title="${escapeHtml(item.url)}">${escapeHtml(item.url)}</div>
      </div>
      <div class="history-time">${timeAgo(item.deployedAt)}</div>
      <div class="history-actions">
        <a class="history-btn" href="${escapeHtml(item.url)}" target="_blank"
           rel="noopener noreferrer" aria-label="Mở ${escapeHtml(shortName)}">
          <svg width="10" height="10" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M10 3H5a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-5M13 3h4m0 0v4m0-4L9 11"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>Mở
        </a>
        <button class="history-btn" data-idx="${idx}" aria-label="Hiện lại QR cho ${escapeHtml(shortName)}">
          <svg width="10" height="10" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <rect x="2"  y="2"  width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/>
            <rect x="11" y="2"  width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/>
            <rect x="2"  y="11" width="7" height="7" rx="1" stroke="currentColor" stroke-width="2"/>
            <rect x="14" y="14" width="3" height="3" fill="currentColor"/>
          </svg>QR
        </button>
      </div>
    `;
    div.querySelector('[data-idx]').addEventListener('click', () => showQRFromHistory(item));
    historyList.appendChild(div);
  });
}

function showQRFromHistory(item) {
  // Re-use the results grid with a single item
  deployResults = [{
    url:      item.url,
    filename: item.filename,
    repoName: item.repoName || GITHUB_REPO,
    status:   'ok',
  }];
  renderDeployResults();
  showToast('Đã hiện lại QR từ lịch sử', 'info');
}

function clearHistory() {
  if (loadHistory().length === 0) return;
  localStorage.removeItem(STORAGE_HIST);
  renderHistory();
  showToast('Đã xoá lịch sử', 'info');
}

// ─── GitHub API Helper ────────────────────────────────
function githubFetch(path, token, options = {}) {
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Accept':        'application/vnd.github.v3+json',
    'Content-Type':  'application/json',
    ...(options.headers || {}),
  };
  const { headers: _ignored, ...restOptions } = options;
  return fetch(`${GITHUB_API}${path}`, { ...restOptions, headers });
}

// ─── UI Helpers ───────────────────────────────────────
function setProgress(pct, label, sublabel = '') {
  progressContainer.hidden = false;
  progressContainer.removeAttribute('aria-hidden');
  progressBar.style.width   = `${pct}%`;
  progressLabel.textContent = label;
  if (progressSublabel) progressSublabel.textContent = sublabel;
}

function resetProgress() {
  setTimeout(() => {
    progressBar.style.width   = '0%';
    progressLabel.textContent = '';
    if (progressSublabel) progressSublabel.textContent = '';
    progressContainer.hidden  = true;
    progressContainer.setAttribute('aria-hidden', 'true');
  }, 600);
}

function setDeployLoading(loading) {
  const content   = deployBtn.querySelector('.btn-deploy-content');
  const loadingEl = deployBtn.querySelector('.btn-deploy-loading');
  deployBtn.disabled = loading;
  deployBtn.setAttribute('aria-busy', String(loading));
  content.hidden   = loading;
  loadingEl.hidden = !loading;
}

function updateDeployBtn() {
  const hasToken = !!localStorage.getItem(STORAGE_TOKEN);
  const hasFiles = selectedFiles.length > 0;
  deployBtn.disabled = !(hasToken && hasFiles);
}

function showToast(msg, type = 'info') {
  clearTimeout(toastHideTimer);
  toast.textContent = msg;
  toast.className   = `toast ${type} show`;
  toastHideTimer = setTimeout(() => { toast.className = 'toast'; }, 4500);
}

// ─── String Utilities ─────────────────────────────────
function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function formatBytes(bytes) {
  if (bytes < 1024)    return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function timeAgo(isoStr) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const m    = Math.floor(diff / 60_000);
  if (m < 1)  return 'vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return new Date(isoStr).toLocaleDateString('vi-VN');
}

// ─── Canvas Helpers ───────────────────────────────────
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y,     x + w, y + r,     r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x,     y + h, x,     y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y,         x + r, y,         r);
  ctx.closePath();
}

function clampFont(text, maxWidth, defaultSize) {
  const approxW = defaultSize * 0.56;
  if (text.length * approxW <= maxWidth) return defaultSize;
  return Math.max(11, Math.floor(maxWidth / (text.length * 0.59)));
}

function truncateText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
  return t + '…';
}

// ─── Event Binding ────────────────────────────────────
function bindEvents() {
  // Token
  saveTokenBtn.addEventListener('click', saveToken);
  tokenInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveToken(); });
  togglePassBtn.addEventListener('click', () => {
    const isPass = tokenInput.type === 'password';
    tokenInput.type = isPass ? 'text' : 'password';
    togglePassBtn.querySelector('svg').innerHTML = isPass
      ? `<path d="M13.875 18.825A10.05 10.05 0 0112 19C7 19 2.73 15.54 1 10.5c.783-2.218 2.22-4.116 4.07-5.46M6.53 6.53A9.94 9.94 0 0112 5c5 0 9.27 3.46 11 8.5a10.06 10.06 0 01-4.293 5.218M6.53 6.53L3 3m3.53 3.53l7.94 7.94M9.88 9.88A3 3 0 0114.12 14.12M9.88 9.88L3 3m6.88 6.88L21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="M10 4C5.58 4 2 10 2 10s3.58 6 8 6 8-6 8-6-3.58-6-8-6zm0 10a4 4 0 110-8 4 4 0 010 8zm0-6a2 2 0 100 4 2 2 0 000-4z" fill="currentColor"/>`;
  });

  // Settings modal
  btnSettings.addEventListener('click', () => { settingsModal.hidden = false; });
  btnCloseSetting.addEventListener('click', () => { settingsModal.hidden = true; });
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.hidden = true;
  });

  // File selection — supports multiple files
  browseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) handleFilesSelect(fileInput.files);
    fileInput.value = ''; // reset so same files can be re-selected next time
  });
  dropZone.addEventListener('click', (e) => {
    if (e.target !== browseBtn && !e.target.closest('.file-list-footer')) fileInput.click();
  });
  dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault(); dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', (e) => {
    if (!dropZone.contains(e.relatedTarget)) dropZone.classList.remove('drag-over');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault(); dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) handleFilesSelect(e.dataTransfer.files);
  });

  // Deploy
  deployBtn.addEventListener('click', doDeploy);

  // Download all QRs button
  if (btnDownloadAll) btnDownloadAll.addEventListener('click', downloadAllQRs);

  // History
  clearHistBtn.addEventListener('click', clearHistory);

  // Paste files
  document.addEventListener('paste', (e) => {
    const files = e.clipboardData?.files;
    if (files?.length) handleFilesSelect(files);
  });
}
