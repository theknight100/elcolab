(function(){
  'use strict';
  const LS = { owner:'gh_owner', repo:'gh_repo', branch:'gh_branch', token:'gh_token' };
  const FILES = [
    { file:'devices.json',  get:()=>ADMIN.devices },
    { file:'safety.json',   get:()=>ADMIN.safety },
    { file:'quizzes.json',  get:()=>ADMIN.quizzes },
    { file:'settings.json', get:()=>ADMIN.settings }
  ];

  function getCfg(){
    return {
      owner: (localStorage.getItem(LS.owner) || 'theknight100').trim(),
      repo:  (localStorage.getItem(LS.repo)  || 'elcolab').trim(),
      branch:(localStorage.getItem(LS.branch)|| 'main').trim(),
      token: (localStorage.getItem(LS.token) || '').trim()
    };
  }

  function b64EncodeUnicode(str){
    const bytes = new TextEncoder().encode(str);
    const chunk = 0x8000;
    let bin = '';
    for (let i = 0; i < bytes.length; i += chunk){
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  async function ghFetch(url, opts){
    opts = opts || {};
    const cfg = getCfg();
    opts.headers = Object.assign({
      'Authorization': 'Bearer ' + cfg.token,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, opts.headers || {});
    return fetch(url, opts);
  }

  async function pushOneFile(file, obj, cfg, idx, total){
    const ind = document.getElementById('dirty-indicator');
    if (ind) {
      ind.textContent = '⏳ GitHub ' + idx + '/' + total + ': ' + file;
      ind.style.color = 'var(--warning)';
    }
    const apiBase = 'https://api.github.com/repos/' +
      encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo) +
      '/contents/data/' + encodeURIComponent(file);
    const getUrl = apiBase + '?ref=' + encodeURIComponent(cfg.branch) + '&t=' + Date.now();

    let sha = null;
    const gres = await ghFetch(getUrl, { method:'GET' });
    if (gres.status === 200) {
      const gdata = await gres.json();
      sha = gdata.sha;
    } else if (gres.status !== 404) {
      const txt = await gres.text();
      throw new Error('GET ' + file + ' → ' + gres.status + ': ' + txt.slice(0,140));
    }

    const contentStr = JSON.stringify(obj, null, 2);
    const b64 = b64EncodeUnicode(contentStr);
    const body = { message: 'Update ' + file + ' from Admin Panel', content: b64, branch: cfg.branch };
    if (sha) body.sha = sha;

    let putRes = await ghFetch(apiBase, {
      method:'PUT',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify(body)
    });

    if (putRes.status === 409) {
      const retryGet = await ghFetch(getUrl, { method:'GET' });
      if (retryGet.status === 200) {
        const d2 = await retryGet.json();
        body.sha = d2.sha;
        putRes = await ghFetch(apiBase, {
          method:'PUT',
          headers:{ 'Content-Type':'application/json' },
          body: JSON.stringify(body)
        });
      }
    }

    if (!putRes.ok) {
      const txt = await putRes.text();
      throw new Error('PUT ' + file + ' → ' + putRes.status + ': ' + txt.slice(0,160));
    }
    return putRes.json();
  }

  async function pushAllToGitHub(){
    const cfg = getCfg();
    if (!cfg.token) throw new Error('NO_TOKEN');
    if (!window.ADMIN) throw new Error('ADMIN not loaded');

    const devSize = JSON.stringify(ADMIN.devices || []).length;
    if (devSize > 4 * 1024 * 1024) {
      console.warn('devices.json is ' + Math.round(devSize/1024/1024*10)/10 + ' MB — keep under 4MB');
    }

    const start = Date.now();
    for (let i = 0; i < FILES.length; i++) {
      await pushOneFile(FILES[i].file, FILES[i].get(), cfg, i+1, FILES.length);
    }
    const sec = Math.round((Date.now() - start) / 1000);
    const ind = document.getElementById('dirty-indicator');
    if (ind) {
      ind.textContent = '✓ GitHub: تم الحفظ (' + sec + 'ث) — النشر بعد ~30ث';
      ind.style.color = 'var(--success)';
      setTimeout(function(){ if(ind) ind.textContent = ''; }, 6000);
    }
    if (window.toast) toast('✓ تم الحفظ في GitHub — سيظهر الموقع بعد ~30 ثانية', 'success');
  }

  // Override saveToServer
  const origSaveToServer = window.saveToServer;
  window.saveToServer = async function(){
    const cfg = getCfg();
    if (cfg.token) {
      try {
        await pushAllToGitHub();
        return;
      } catch(err){
        const ind = document.getElementById('dirty-indicator');
        if (ind) {
          ind.textContent = '⚠️ GitHub: ' + (err.message === 'NO_TOKEN' ? 'لا يوجد توكن' : err.message);
          ind.style.color = 'var(--danger)';
        }
        if (window.toast) toast('فشل الحفظ في GitHub: ' + err.message, 'error');
        return;
      }
    }

    if (typeof origSaveToServer === 'function') {
      try {
        await origSaveToServer();
        return;
      } catch(e){ /* local also fails on GitHub Pages */ }
    }

    const ind = document.getElementById('dirty-indicator');
    if (ind) {
      ind.textContent = '⚠️ أضف GitHub Token من زر 🔗 GitHub';
      ind.style.color = 'var(--danger)';
    }
    if (window.toast) toast('أضف توكن GitHub من زر 🔗 GitHub لحفظ التغييرات على الإنترنت', 'error');
  };

  // Styles
  function injectStyles(){
    if (document.getElementById('gh-style')) return;
    const st = document.createElement('style');
    st.id = 'gh-style';
    st.textContent =
      '.gh-modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.75);backdrop-filter:blur(6px);z-index:2000;display:none;align-items:center;justify-content:center;padding:20px}' +
      '.gh-modal-bg.show{display:flex}' +
      '.gh-modal{background:var(--c-card-bg,#24132F);border:1px solid var(--glass-border,rgba(255,255,255,.15));border-radius:20px;padding:24px;width:100%;max-width:480px;color:var(--ink,#fff);box-shadow:0 20px 60px rgba(0,0,0,.7)}' +
      '.gh-modal h3{margin:0 0 12px;font-size:18px;color:var(--c-primary,#E22974)}' +
      '.gh-field{display:flex;flex-direction:column;gap:5px;margin-bottom:12px}' +
      '.gh-field label{font-size:12px;font-weight:700;color:var(--ink-soft,#B4A5C3)}' +
      '.gh-field input{font-family:inherit;font-size:13px;padding:9px 12px;border-radius:10px;border:1px solid var(--glass-border,rgba(255,255,255,.15));background:rgba(0,0,0,.3);color:var(--ink,#fff)}' +
      '.gh-field input:focus{outline:none;border-color:var(--c-primary,#E22974)}' +
      '.gh-note{font-size:11.5px;line-height:1.6;color:var(--ink-soft,#B4A5C3);background:rgba(0,0,0,.25);padding:10px;border-radius:8px;margin-bottom:12px}' +
      '.gh-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}' +
      '.gh-btn{font-family:inherit;font-size:12.5px;font-weight:700;padding:9px 16px;border-radius:999px;cursor:pointer;border:1px solid var(--glass-border,rgba(255,255,255,.15));background:rgba(0,0,0,.3);color:var(--ink,#fff)}' +
      '.gh-btn.primary{background:var(--c-primary,#E22974);border-color:var(--c-primary,#E22974);color:#fff}' +
      '.gh-status{font-size:12px;margin-top:10px;min-height:18px}' +
      '.gh-badge{font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.3);border:1px solid var(--glass-border,rgba(255,255,255,.15));color:var(--ink-soft,#B4A5C3);margin-right:8px}' +
      '.gh-badge.ok{color:#10B981;border-color:#10B981}';
    document.head.appendChild(st);
  }

  function openModal(){
    injectStyles();
    let bg = document.getElementById('ghModalBg');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'ghModalBg';
      bg.className = 'gh-modal-bg';
      bg.innerHTML =
        '<div class="gh-modal">' +
        '<h3>🔗 إعدادات GitHub — الحفظ التلقائي</h3>' +
        '<div class="gh-note">' +
          'أنشئ <b>Fine-grained Personal Access Token</b> من GitHub: ' +
          '<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" style="color:var(--c-secondary,#4A7CFF)">إنشاء توكن</a><br>' +
          'الصلاحية: <b>Contents → Read and write</b> على مستودع <code>elcolab</code> فقط.<br>' +
          'التوكن يُحفظ في متصفحك فقط (localStorage).' +
        '</div>' +
        '<div class="gh-field"><label>GitHub Username</label><input id="ghOwner"></div>' +
        '<div class="gh-field"><label>Repository</label><input id="ghRepo"></div>' +
        '<div class="gh-field"><label>Branch</label><input id="ghBranch"></div>' +
        '<div class="gh-field"><label>Personal Access Token</label><input id="ghToken" type="password" placeholder="github_pat_..."></div>' +
        '<div class="gh-status" id="ghStatus"></div>' +
        '<div class="gh-row">' +
          '<button class="gh-btn primary" id="ghSaveBtn">💾 حفظ الإعدادات</button>' +
          '<button class="gh-btn" id="ghTestBtn">🧪 اختبار الاتصال</button>' +
          '<button class="gh-btn" id="ghClearBtn">🗑️ مسح التوكن</button>' +
          '<button class="gh-btn" id="ghCloseBtn">إغلاق</button>' +
        '</div></div>';
      document.body.appendChild(bg);
      bg.addEventListener('click', function(e){ if (e.target === bg) bg.classList.remove('show'); });
      document.getElementById('ghCloseBtn').onclick = function(){ bg.classList.remove('show'); };

      document.getElementById('ghSaveBtn').onclick = function(){
        localStorage.setItem(LS.owner, document.getElementById('ghOwner').value.trim());
        localStorage.setItem(LS.repo, document.getElementById('ghRepo').value.trim());
        localStorage.setItem(LS.branch, document.getElementById('ghBranch').value.trim() || 'main');
        localStorage.setItem(LS.token, document.getElementById('ghToken').value.trim());
        document.getElementById('ghStatus').innerHTML = '<span style="color:#10B981">✓ تم حفظ الإعدادات في هذا المتصفح</span>';
        updateBadge();
        if (window.toast) toast('✓ تم حفظ إعدادات GitHub', 'success');
      };

      document.getElementById('ghTestBtn').onclick = async function(){
        const st = document.getElementById('ghStatus');
        st.innerHTML = '⏳ جاري الاختبار...';
        const owner = document.getElementById('ghOwner').value.trim();
        const repo = document.getElementById('ghRepo').value.trim();
        const branch = document.getElementById('ghBranch').value.trim() || 'main';
        const token = document.getElementById('ghToken').value.trim();
        if (!token) { st.innerHTML = '<span style="color:#EF4444">✗ أدخل التوكن أولاً</span>'; return; }
        try {
          const res = await fetch('https://api.github.com/repos/' + owner + '/' + repo + '/contents/data/settings.json?ref=' + branch + '&t=' + Date.now(), {
            headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json' }
          });
          if (res.ok) {
            st.innerHTML = '<span style="color:#10B981">✓ الاتصال ناجح — التوكن يعمل</span>';
          } else {
            const txt = await res.text();
            st.innerHTML = '<span style="color:#EF4444">✗ فشل (' + res.status + '): ' + txt.slice(0,120) + '</span>';
          }
        } catch(err){
          st.innerHTML = '<span style="color:#EF4444">✗ خطأ: ' + err.message + '</span>';
        }
      };

      document.getElementById('ghClearBtn').onclick = function(){
        localStorage.removeItem(LS.token);
        document.getElementById('ghToken').value = '';
        document.getElementById('ghStatus').innerHTML = '<span style="color:#F59E0B">تم مسح التوكن من هذا المتصفح</span>';
        updateBadge();
      };
    }
    const cfg = getCfg();
    document.getElementById('ghOwner').value = cfg.owner;
    document.getElementById('ghRepo').value = cfg.repo;
    document.getElementById('ghBranch').value = cfg.branch;
    document.getElementById('ghToken').value = cfg.token;
    document.getElementById('ghStatus').innerHTML = '';
    bg.classList.add('show');
  }

  function updateBadge(){
    const el = document.getElementById('ghBadge');
    if (!el) return;
    const cfg = getCfg();
    if (cfg.token) {
      el.textContent = '🟢 GitHub متصل';
      el.className = 'gh-badge ok';
    } else {
      el.textContent = '⚪ GitHub غير مهيأ';
      el.className = 'gh-badge';
    }
  }

  function injectHeaderUI(){
    const header = document.querySelector('.admin-header .admin-actions');
    if (header && !document.getElementById('ghOpenBtn')) {
      const btn = document.createElement('button');
      btn.id = 'ghOpenBtn';
      btn.className = 'admin-btn';
      btn.style.cssText = 'background:linear-gradient(135deg,#4A7CFF,#6B7FD7);color:#fff;border:none';
      btn.textContent = '🔗 GitHub';
      btn.onclick = openModal;
      header.insertBefore(btn, header.firstChild);
    }
    if (!document.getElementById('ghBadge')) {
      const wrap = document.querySelector('.admin-header > div');
      if (wrap) {
        const badge = document.createElement('span');
        badge.id = 'ghBadge';
        badge.className = 'gh-badge';
        wrap.appendChild(badge);
      }
    }
    updateBadge();
  }

  // Wrap renderAdmin if present
  if (typeof window.renderAdmin === 'function') {
    const orig = window.renderAdmin;
    window.renderAdmin = function(){
      orig.apply(this, arguments);
      injectHeaderUI();
    };
  } else {
    const obs = new MutationObserver(function(){
      if (document.querySelector('.admin-header')) injectHeaderUI();
    });
    obs.observe(document.body, { childList:true, subtree:true });
  }

  console.log('✓ github-save.js loaded — auto-save to GitHub ready');
})();
