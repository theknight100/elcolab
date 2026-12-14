const ADMIN = window.ADMIN = { devices:[], safety:[], quizzes:{}, settings:{}, original:{}, tab:'devices', editingDeviceId:null, editingSafetyId:null };
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
async function loadJSON(p){ const r = await fetch(p); if(!r.ok) throw new Error(p); return r.json(); }
function toast(m,t){ const x = document.createElement('div'); x.className = 'toast '+(t||'info'); x.textContent = m; document.body.appendChild(x); setTimeout(()=>x.remove(),3000); }
function escapeHTML(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function splitLines(v){ return (v||'').split('\n').map(s=>s.trim()).filter(Boolean); }

// ============ الحفظ على الخادم ============
let __saveTimer = null;
function saveDebounced(){ if(__saveTimer) clearTimeout(__saveTimer); __saveTimer = setTimeout(saveToServer, 500); }
async function saveToServer(){
  const ind = document.getElementById('dirty-indicator');
  if (ind) { ind.textContent = '● جاري الحفظ...'; ind.style.color = 'var(--warning)'; }
  try{
    const r = await Promise.all([
      fetch('/api/save/devices.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ADMIN.devices)}),
      fetch('/api/save/safety.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ADMIN.safety)}),
      fetch('/api/save/quizzes.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ADMIN.quizzes)}),
      fetch('/api/save/settings.json',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(ADMIN.settings)})
    ]);
    if(r.every(x=>x.ok)){
      if(ind){ ind.textContent = '✓ محفوظ على القرص'; ind.style.color = 'var(--success)'; setTimeout(()=>{ if(ind) ind.textContent=''; }, 3000); }
    } else if(ind) { ind.textContent = '⚠️ تعذّر الحفظ'; ind.style.color = 'var(--danger)'; }
  } catch(e){ if(ind) { ind.textContent = '⚠️ '+e.message; ind.style.color = 'var(--danger)'; } }
}
function markDirty(){ saveDebounced(); }

// ============ التهيئة ============
async function bootAdmin(){
  const th = localStorage.getItem('lab-theme');
  if(th) document.documentElement.dataset.theme = th;
  const b = $('#themeBtn');
  if(b){ b.textContent = document.documentElement.dataset.theme==='dark'?'☀️':'🌙';
    b.onclick = ()=>{ const c = document.documentElement.dataset.theme==='dark'?'light':'dark'; document.documentElement.dataset.theme=c; localStorage.setItem('lab-theme',c); b.textContent=c==='dark'?'☀️':'🌙'; }; }
  try{ const s = await loadJSON('data/settings.json'); ADMIN.settings = s; ADMIN.original.settings = JSON.parse(JSON.stringify(s)); renderLogin(); }
  catch(e){ $('#adminApp').innerHTML = '<div class="login-box"><h1>خطأ</h1><p>تعذّر تحميل الإعدادات — تأكد من تشغيل save-server.py</p></div>'; }
}

function renderLogin(){
  $('#adminApp').innerHTML = '<div class="login-box"><h1>🔐 لوحة الإدارة</h1><p>للمشرف فقط</p><input id="pw" type="password" placeholder="كلمة المرور" autocomplete="off" autofocus><button id="loginBtn">دخول</button><div id="loginMsg" style="margin-top:10px;font-size:12px;min-height:18px"></div></div>';
  const submit = ()=>{ const v = $('#pw').value.trim(); if(v === ADMIN.settings.adminPassword){ loadAdminData(); } else { $('#loginMsg').innerHTML = '<span style="color:var(--danger)">✗ غير صحيحة</span>'; } };
  $('#loginBtn').onclick = submit;
  $('#pw').onkeydown = e => { if(e.key==='Enter'){ e.preventDefault(); submit(); } };
}

async function loadAdminData(){
  try{
    const [d,s,q] = await Promise.all([loadJSON('data/devices.json'), loadJSON('data/safety.json'), loadJSON('data/quizzes.json').catch(()=>({}))]);
    ADMIN.devices = d; ADMIN.safety = s; ADMIN.quizzes = q||{};
    ADMIN.original.devices = JSON.parse(JSON.stringify(d));
    ADMIN.original.safety = JSON.parse(JSON.stringify(s));
    ADMIN.original.quizzes = JSON.parse(JSON.stringify(q||{}));
    renderAdmin();
  } catch(e){ toast('تعذّر تحميل البيانات: '+e.message,'error'); }
}

// ============ الهيكل الرئيسي ============
function renderAdmin(){
  $('#adminApp').innerHTML = `
    <div class="admin-header">
      <div><h1>لوحة الإدارة</h1><small id="dirty-indicator" style="font-weight:700"></small></div>
      <div class="admin-actions"><button class="admin-btn" id="exportAll">💾 تصدير</button><button class="admin-btn danger" id="resetAll">↺ استعادة</button></div>
    </div>
    <nav class="admin-tabs">
      <button data-tab="devices" class="active">📦 الأجهزة (${ADMIN.devices.length})</button>
      <button data-tab="safety">🛡️ السلامة (${ADMIN.safety.length})</button>
      <button data-tab="quizzes">📝 الاختبارات (${Object.keys(ADMIN.quizzes).length})</button>
      <button data-tab="settings">⚙️ الإعدادات</button>
      <button data-tab="analytics">📊 التحليلات</button>
      <button data-tab="export">📤 التصدير</button>
    </nav>
    <div id="panel-devices" class="admin-panel active"></div>
    <div id="panel-safety" class="admin-panel"></div>
    <div id="panel-quizzes" class="admin-panel"></div>
    <div id="panel-settings" class="admin-panel"></div>
    <div id="panel-analytics" class="admin-panel"></div>
    <div id="panel-export" class="admin-panel"></div>`;
  $$('.admin-tabs button').forEach(b=>{ b.onclick = ()=>{
    $$('.admin-tabs button').forEach(x=>x.classList.remove('active'));
    $$('.admin-panel').forEach(x=>x.classList.remove('active'));
    b.classList.add('active'); ADMIN.tab = b.dataset.tab;
    document.getElementById('panel-'+ADMIN.tab).classList.add('active'); renderTab();
  };});
  $('#exportAll').onclick = exportAll;
  $('#resetAll').onclick = ()=>{ if(!confirm('استعادة؟')) return;
    ADMIN.devices = JSON.parse(JSON.stringify(ADMIN.original.devices));
    ADMIN.safety = JSON.parse(JSON.stringify(ADMIN.original.safety));
    ADMIN.quizzes = JSON.parse(JSON.stringify(ADMIN.original.quizzes));
    markDirty(); renderAdmin(); toast('تمت الاستعادة','success');
  };
  renderTab();
}

function renderTab(){
  const t = ADMIN.tab;
  if(t==='devices') renderDevices();
  else if(t==='safety') renderSafety();
  else if(t==='quizzes') renderQuizzesTab();
  else if(t==='settings') renderSettings();
  else if(t==='analytics') renderAnalytics();
  else if(t==='export') renderExport();
}

// ============ الأجهزة ============
function renderDevices(){
  if(ADMIN.editingDeviceId !== null){ renderDeviceForm(); return; }
  $('#panel-devices').innerHTML = `<div class="admin-toolbar"><h2>الأجهزة (${ADMIN.devices.length})</h2><div class="admin-actions"><button class="admin-btn primary" id="newDevice">➕ جديد</button></div></div>
    <div class="admin-list">${ADMIN.devices.map(d=>`<div class="admin-row"><div class="info"><h4>${d.icon||'🔧'} ${escapeHTML(d.name)} <small>(${escapeHTML(d.en||'')})</small></h4><small>${escapeHTML(d.model||'')} · ${escapeHTML(d.category||'')} ${d.variants?'· '+d.variants.length+' نسخ':''} ${d.image?'· 📷':''}</small></div><div class="row-actions"><button onclick="editDevice('${d.id}')">✏️</button><button class="danger" onclick="deleteDevice('${d.id}')">🗑️</button></div></div>`).join('')}</div>`;
  $('#newDevice').onclick = ()=>{ ADMIN.editingDeviceId='__new__'; renderDevices(); };
}
function editDevice(id){ ADMIN.editingDeviceId = id; renderDevices(); }
function deleteDevice(id){ if(!confirm('حذف؟')) return; ADMIN.devices = ADMIN.devices.filter(x=>x.id!==id); delete ADMIN.quizzes[id]; markDirty(); renderDevices(); $$('.admin-tabs button')[0].textContent = '📦 الأجهزة ('+ADMIN.devices.length+')'; }
function cancelDeviceEdit(){ ADMIN.editingDeviceId = null; renderDevices(); }

// ============ دالة رفع الصور (مع الضغط) ============
function setupDropzone(zone, input, preview){
  function showImg(v){ 
    if(!v || v.indexOf('<') !== -1){ preview.innerHTML = '<div style="font-size:11px;color:var(--ink-soft)">لا توجد صورة</div>'; return; } 
    preview.innerHTML = ''; 
    const im = document.createElement('img'); 
    im.src = v; 
    im.style.cssText = 'max-height:80px;max-width:100%;border-radius:6px'; 
    im.onerror = ()=>{ preview.innerHTML = '<div style="font-size:11px;color:var(--danger)">⚠️ مسار غير صالح</div>'; }; 
    preview.appendChild(im); 
  }
  showImg(input.value);
  
  function loadF(file){
    if(!file || !file.type.startsWith('image/')) return;
    preview.innerHTML = '<div style="font-size:11px">⏳ جاري المعالجة...</div>';
    const r = new FileReader();
    r.onload = e => { 
      const im = new Image(); 
      im.onload = ()=>{ 
        const c = document.createElement('canvas'); 
        const s = Math.min(400/im.width, 400/im.height, 1); 
        c.width = im.width*s; c.height = im.height*s; 
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); 
        let u; 
        try{ u = c.toDataURL('image/webp', 0.8); }catch(_){ u = c.toDataURL('image/png'); } 
        input.value = u; 
        showImg(u); 
        toast('✓ '+Math.round(u.length*0.75/1024)+' ك.ب','success'); 
      }; 
      im.src = e.target.result; 
    };
    r.readAsDataURL(file);
  }
  
  zone.onclick = ()=>{ const f = document.createElement('input'); f.type='file'; f.accept='image/*'; f.onchange = ()=>{ if(f.files[0]) loadF(f.files[0]); }; f.click(); };
  zone.ondragover = e => { e.preventDefault(); zone.style.background = '#E6E0F5'; };
  zone.ondragleave = ()=>{ zone.style.background = '#F3EFFA'; };
  zone.ondrop = e => { e.preventDefault(); zone.style.background = '#F3EFFA'; if(e.dataTransfer.files[0]) loadF(e.dataTransfer.files[0]); };
  zone.tabIndex = 0;
  zone.onpaste = e => { const items = (e.clipboardData && e.clipboardData.items)||[]; for(let i=0;i<items.length;i++){ if(items[i].type.startsWith('image/')){ loadF(items[i].getAsFile()); e.preventDefault(); return; } } };
  
  // إذا تم تعديل حقل النص يدوياً
  input.oninput = ()=> showImg(input.value);
}

// ============ نموذج الجهاز والنسخ ============
function renderDeviceForm(){
  const isNew = ADMIN.editingDeviceId === '__new__';
  const d = isNew ? {id:'',name:'',en:'',tag:'',icon:'🔧',model:'',asset:'',category:'قياس',danger:'low',specs:[],image:'',video:'',why:'',where:[],how:[],safety:'',faults:[],engineer:'',variants:[]} : ADMIN.devices.find(x=>x.id===ADMIN.editingDeviceId);
  
  $('#panel-devices').innerHTML = `
  <div class="admin-toolbar"><h2>${isNew?'➕ جديد':'✏️ '+escapeHTML(d.name)}</h2><div class="admin-actions"><button class="admin-btn" onclick="cancelDeviceEdit()">إلغاء</button></div></div>
  <form class="admin-form" id="deviceForm"><div class="form-grid">
    <div class="form-field"><label>المعرّف</label><input name="id" value="${escapeHTML(d.id)}" ${isNew?'required':'readonly'}></div>
    <div class="form-field"><label>الاسم</label><input name="name" value="${escapeHTML(d.name)}" required></div>
    <div class="form-field"><label>EN</label><input name="en" value="${escapeHTML(d.en||'')}"></div>
    <div class="form-field"><label>الأيقونة</label><input name="icon" value="${escapeHTML(d.icon||'🔧')}"></div>
    <div class="form-field full"><label>الوصف</label><input name="tag" value="${escapeHTML(d.tag||'')}"></div>
    <div class="form-field"><label>الموديل الأساسي</label><input name="model" value="${escapeHTML(d.model||'')}"></div>
    <div class="form-field"><label>رقم الأصل</label><input name="asset" value="${escapeHTML(d.asset||'')}"></div>
    <div class="form-field"><label>التصنيف</label><select name="category">${['قياس','تغذية','تحليل','تصنيع','سلامة'].map(c=>`<option ${c===d.category?'selected':''}>${c}</option>`).join('')}</select></div>
    <div class="form-field"><label>الخطورة</label><select name="danger"><option value="low" ${d.danger==='low'?'selected':''}>منخفض</option><option value="medium" ${d.danger==='medium'?'selected':''}>متوسط</option><option value="high" ${d.danger==='high'?'selected':''}>عالٍ</option></select></div>
    
    <div class="form-field full"><label>📷 الصورة الأساسية (للجهاز ككل)</label>
      <input name="image" value="${escapeHTML(d.image||'')}" placeholder="أو اسحب صورة هنا">
      <div class="dropzone" style="border:2px dashed #8E7CC3;border-radius:10px;padding:12px;margin-top:6px;text-align:center;cursor:pointer;background:#F3EFFA;color:#6B6480;min-height:60px;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:12px">
        <div style="font-size:22px">🖼️</div><div>اسحب صورة · انقر · Ctrl+V</div>
        <div class="preview"></div>
      </div>
    </div>

    <div class="form-field full"><label>📦 النسخ المتعددة (Models)</label>
      <div id="variantsList" style="display:flex;flex-direction:column;gap:10px;margin-bottom:10px"></div>
      <button type="button" class="admin-btn" id="addVariant" style="font-size:11px">➕ إضافة نسخة (موديل)</button>
      <span class="form-help">كل نسخة لها موديلها، رقمها، ورفع صورة خاص بها.</span>
    </div>
    
    <div class="form-field full"><label>الفيديو</label><input name="video" value="${escapeHTML(d.video||'')}"></div>
    <div class="form-field full"><label>لماذا</label><textarea name="why">${escapeHTML(d.why||'')}</textarea></div>
    <div class="form-field full"><label>أين</label><textarea name="where">${(d.where||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>كيف</label><textarea name="how">${(d.how||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>يفيدك</label><textarea name="engineer">${escapeHTML(d.engineer||'')}</textarea></div>
    <div class="form-field full"><label>السلامة</label><textarea name="safety">${escapeHTML(d.safety||'')}</textarea></div>
    <div class="form-field full"><label>المواصفات</label><textarea name="specs">${(d.specs||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>الأعطال</label><textarea name="faults">${(d.faults||[]).map(f=>f.t+' | '+f.s).join('\n')}</textarea></div>
  </div><div class="form-actions"><button type="submit" class="admin-btn primary">💾 حفظ</button><button type="button" class="admin-btn" onclick="cancelDeviceEdit()">إلغاء</button></div></form>`;

  const form = $('#deviceForm');
  
  // 1. تفعيل صورة الجهاز الأساسية
  const mainZone = form.querySelector('.dropzone');
  const mainInput = form.querySelector('input[name="image"]');
  const mainPreview = mainZone.querySelector('.preview');
  setupDropzone(mainZone, mainInput, mainPreview);

  // 2. إدارة النسخ (Variants)
  const variantsList = $('#variantsList');
  function addVariant(v){
    v = v || {};
    const card = document.createElement('div');
    card.className = 'variant-card';
    card.style.cssText = 'background:var(--lav-bg);border:1px solid var(--lav-line);border-radius:12px;padding:10px';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <b style="font-size:11.5px;color:var(--lav-strong)">نسخة / موديل</b>
        <button type="button" class="admin-btn danger" style="font-size:10px;padding:4px 9px">🗑️ حذف</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        <input data-role="asset" placeholder="رقم الأصل" value="${escapeHTML(v.asset||'')}" style="font-size:12px;padding:6px">
        <input data-role="model" placeholder="الموديل (مثال: RIGOL)" value="${escapeHTML(v.model||'')}" style="font-size:12px;padding:6px">
        <input data-role="specs" placeholder="مواصفات (مفصولة بفاصلة)" value="${escapeHTML((v.specs||[]).join('، '))}" style="grid-column:1/-1;font-size:12px;padding:6px">
      </div>
      <div style="display:flex;gap:6px;margin-top:6px;align-items:center">
        <div class="v-zone" style="flex:1;border:2px dashed var(--lav-line);border-radius:8px;padding:8px;text-align:center;cursor:pointer;background:var(--lav-card);min-height:40px;display:flex;align-items:center;justify-content:center;font-size:11px">
          <div>🖼️ اسحب صورة الموديل</div>
          <div class="v-preview" style="display:none"></div>
        </div>
        <input type="hidden" data-role="image" value="${escapeHTML(v.image||'')}">
      </div>
    `;
    variantsList.appendChild(card);
    
    // ربط منطقة رفع الصورة الخاصة بالنسخة
    const vZone = card.querySelector('.v-zone');
    const vInput = card.querySelector('[data-role="image"]');
    const vPreview = card.querySelector('.v-preview');
    
    // إخفاء النص عند وجود صورة، وإظهارها
    const origShow = setupDropzone; // نحتاج تعديل دالة العرض قليلاً
    // نستخدم نفس دالة setupDropzone لكن مع تعديل بسيط
    setupDropzone(vZone, vInput, vPreview);
    
    card.querySelector('button').onclick = ()=>{ card.remove(); };
  }

  (d.variants || []).forEach(addVariant);
  $('#addVariant').onclick = ()=> addVariant({});

  // 3. الحفظ
  form.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(form);
    const g = k => (fd.get(k) || '').trim();
    
    // جمع النسخ
    const variants = [];
    document.querySelectorAll('.variant-card').forEach(card => {
      const model = card.querySelector('[data-role="model"]').value.trim();
      if(!model) return;
      variants.push({
        asset: card.querySelector('[data-role="asset"]').value.trim(),
        model: model,
        specs: card.querySelector('[data-role="specs"]').value.split('،').map(s=>s.trim()).filter(Boolean),
        image: card.querySelector('[data-role="image"]').value,
        note: ''
      });
    });

    const nd = {
      id:g('id'), name:g('name'), en:g('en'), tag:g('tag'), icon:g('icon')||'🔧',
      model:g('model'), asset:g('asset'), category:g('category'), danger:g('danger'),
      image: g('image').indexOf('<') === -1 ? g('image') : '', // منع حفظ HTML
      video:g('video'), why:g('why'), where:splitLines(g('where')), how:splitLines(g('how')),
      engineer:g('engineer'), safety:g('safety'), specs:splitLines(g('specs')),
      faults:splitLines(g('faults')).map(l=>{ const p=l.split('|'); return {t:(p[0]||'').trim(), s:p.slice(1).join('|').trim()}; }).filter(f=>f.t),
      variants: variants, hotspots: __hotspots
    };
    
    if(!nd.id || !nd.name){ toast('المعرّف والاسم مطلوبان','error'); return; }
    
    if(isNew){ 
      if(ADMIN.devices.some(x=>x.id===nd.id)){ toast('المعرّف مستخدم','error'); return; } 
      ADMIN.devices.push(nd); 
    } else { 
      const i = ADMIN.devices.findIndex(x=>x.id===ADMIN.editingDeviceId); 
      ADMIN.devices[i] = nd; 
    }
    
    ADMIN.editingDeviceId = null; 
    markDirty(); 
    renderDevices();
    $$('.admin-tabs button')[0].textContent = '📦 الأجهزة ('+ADMIN.devices.length+')';
    toast('✓ تم الحفظ','success');
  };
}

// ============ باقي التبويبات ============
function renderSafety(){
  if(ADMIN.editingSafetyId !== null){ renderSafetyForm(); return; }
  $('#panel-safety').innerHTML = `<div class="admin-toolbar"><h2>السيناريوهات (${ADMIN.safety.length})</h2><div class="admin-actions"><button class="admin-btn primary" id="newSafety">➕ جديد</button></div></div><div class="admin-list">${ADMIN.safety.map(s=>`<div class="admin-row"><div class="info"><h4>${escapeHTML(s.title)}</h4><small>${escapeHTML(s.device||'عام')} · ${s.options.length} خيارات</small></div><div class="row-actions"><button onclick="editSafety('${s.id}')">✏️</button><button class="danger" onclick="deleteSafety('${s.id}')">🗑️</button></div></div>`).join('')}</div>`;
  $('#newSafety').onclick = ()=>{ ADMIN.editingSafetyId='__new__'; renderSafety(); };
}
function editSafety(id){ ADMIN.editingSafetyId = id; renderSafety(); }
function deleteSafety(id){ if(!confirm('حذف؟')) return; ADMIN.safety = ADMIN.safety.filter(x=>x.id!==id); markDirty(); renderSafety(); $$('.admin-tabs button')[1].textContent = '🛡️ السلامة ('+ADMIN.safety.length+')'; }
function cancelSafetyEdit(){ ADMIN.editingSafetyId = null; renderSafety(); }
function renderSafetyForm(){
  const isNew = ADMIN.editingSafetyId === '__new__';
  const s = isNew ? {id:'',title:'',device:'',level:'medium',situation:'',options:[]} : ADMIN.safety.find(x=>x.id===ADMIN.editingSafetyId);
  const ot = (s.options||[]).map(o=>o.text+' | '+(o.correct?'صح':'خطأ')+' | '+o.explain).join('\n');
  $('#panel-safety').innerHTML = `<div class="admin-toolbar"><h2>${isNew?'➕':'✏️'}</h2><div class="admin-actions"><button class="admin-btn" onclick="cancelSafetyEdit()">إلغاء</button></div></div><form class="admin-form" id="safetyForm"><div class="form-grid"><div class="form-field"><label>المعرّف</label><input name="id" value="${escapeHTML(s.id)}" ${isNew?'required':'readonly'}></div><div class="form-field"><label>الخطورة</label><select name="level"><option value="low" ${s.level==='low'?'selected':''}>منخفض</option><option value="medium" ${s.level==='medium'?'selected':''}>متوسط</option><option value="high" ${s.level==='high'?'selected':''}>عالٍ</option></select></div><div class="form-field full"><label>العنوان</label><input name="title" value="${escapeHTML(s.title)}" required></div><div class="form-field full"><label>الجهاز</label><input name="device" value="${escapeHTML(s.device||'')}"></div><div class="form-field full"><label>الموقف</label><textarea name="situation" required>${escapeHTML(s.situation||'')}</textarea></div><div class="form-field full"><label>الخيارات (النص | صح/خطأ | التفسير)</label><textarea name="options" style="min-height:160px" required>${escapeHTML(ot)}</textarea></div></div><div class="form-actions"><button type="submit" class="admin-btn primary">💾</button><button type="button" class="admin-btn" onclick="cancelSafetyEdit()">إلغاء</button></div></form>`;
  $('#safetyForm').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); const g = k => (fd.get(k)||'').trim();
    const options = splitLines(g('options')).map(l=>{ const p = l.split('|').map(x=>x.trim()); return {text:p[0]||'', correct:(p[1]||'').includes('صح'), explain:p.slice(2).join(' | ').trim()}; }).filter(o=>o.text);
    const ns = {id:g('id'), title:g('title'), device:g('device')||null, level:g('level'), situation:g('situation'), options};
    if(!ns.id || !ns.title || options.length<2){ toast('تحقق','error'); return; }
    if(isNew){ if(ADMIN.safety.some(x=>x.id===ns.id)){ toast('مستخدم','error'); return; } ADMIN.safety.push(ns); }
    else { const i = ADMIN.safety.findIndex(x=>x.id===ADMIN.editingSafetyId); ADMIN.safety[i] = ns; }
    ADMIN.editingSafetyId = null; markDirty(); renderSafety(); $$('.admin-tabs button')[1].textContent = '🛡️ السلامة ('+ADMIN.safety.length+')'; toast('✓','success');
  };
}

function renderQuizzesTab(){
  $('#panel-quizzes').innerHTML = `<div class="admin-toolbar"><h2>الاختبارات (${Object.keys(ADMIN.quizzes).length})</h2></div><div class="admin-list">${ADMIN.devices.map(d=>{ const q = ADMIN.quizzes[d.id] || []; return `<div class="admin-row"><div class="info"><h4>${d.icon||'🔧'} ${escapeHTML(d.name)}</h4><small>${q.length} أسئلة</small></div><div class="row-actions"><button onclick="editQuiz('${d.id}')">✏️</button></div></div>`; }).join('')}</div><div id="quizEditor" style="margin-top:14px"></div>`;
}
function editQuiz(deviceId){
  const d = ADMIN.devices.find(x=>x.id===deviceId);
  const q = ADMIN.quizzes[deviceId] || [];
  const text = q.map(i=>i.q+' | '+i.options.join('؛ ')+' | '+(i.correct+1)+' | '+i.explain).join('\n');
  $('#quizEditor').innerHTML = `<form class="admin-form" id="quizForm"><h3>${escapeHTML(d.name)}</h3><div class="form-grid"><div class="form-field full"><label>الأسئلة</label><textarea name="quizText" style="min-height:200px">${escapeHTML(text)}</textarea></div></div><div class="form-actions"><button type="submit" class="admin-btn primary">💾</button></div></form>`;
  $('#quizForm').onsubmit = e => { e.preventDefault(); const g = k => (new FormData(e.target).get(k)||'').trim();
    const qs = splitLines(g('quizText')).map(l=>{ const p = l.split('|').map(x=>x.trim()); const opts = (p[1]||'').split('؛').map(s=>s.trim()).filter(Boolean); const ci = Math.max(0, Math.min(opts.length-1, parseInt(p[2]||'1',10)-1)); return {q:p[0]||'', options:opts, correct:ci, explain:p.slice(3).join(' | ').trim()}; }).filter(x=>x.q && x.options.length>=2);
    ADMIN.quizzes[deviceId] = qs; markDirty(); renderQuizzesTab(); $$('.admin-tabs button')[2].textContent = '📝 الاختبارات ('+Object.keys(ADMIN.quizzes).length+')'; toast('✓','success');
  };
}

function renderSettings(){
  const s = ADMIN.settings;
  $('#panel-settings').innerHTML = `<form class="admin-form" id="settingsForm"><div class="form-grid"><div class="form-field full"><label>العنوان</label><input name="siteTitle" value="${escapeHTML(s.siteTitle||'')}"></div><div class="form-field full"><label>الوصف</label><input name="siteSubtitle" value="${escapeHTML(s.siteSubtitle||'')}"></div><div class="form-field full"><label>التذييل</label><input name="footer" value="${escapeHTML(s.footer||'')}"></div><div class="form-field"><label>البريد</label><input name="contactEmail" value="${escapeHTML(s.contactEmail||'')}"></div><div class="form-field"><label>اللون</label><input name="accentColor" type="color" value="${escapeHTML(s.accentColor||'#8E7CC3')}"></div><div class="form-field full"><label>كلمة المرور</label><input name="adminPassword" value="${escapeHTML(s.adminPassword||'')}"></div></div><div class="form-actions"><button type="submit" class="admin-btn primary">💾</button></div></form>`;
  $('#settingsForm').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); for(const [k,v] of fd.entries()) ADMIN.settings[k] = v; markDirty(); toast('✓','success'); };
}

function renderAnalytics(){
  const raw = JSON.parse(localStorage.getItem('lab-analytics') || '[]');
  const T = {views: raw.filter(e=>e.type==='home_view').length, deviceViews: raw.filter(e=>e.type==='device_view').length, safetyOpens: raw.filter(e=>e.type==='safety_open').length, quizAnswers: raw.filter(e=>e.type==='quiz_answer').length, quizCorrect: raw.filter(e=>e.type==='quiz_answer' && e.data.correct).length, guideViews: raw.filter(e=>e.type==='guide_view').length};
  const qr = T.quizAnswers ? Math.round(T.quizCorrect/T.quizAnswers*100) : 0;
  const dc = {}; raw.filter(e=>e.type==='device_view').forEach(e=>{ const k = e.data.name||e.data.id; dc[k] = (dc[k]||0)+1; });
  const td = Object.entries(dc).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const md = Math.max(1, ...td.map(x=>x[1]));
  $('#panel-analytics').innerHTML = `<div class="admin-toolbar"><h2>📊 التحليلات</h2></div><div class="stats-grid"><div class="stat-card"><div class="label">مشاهدات</div><div class="value">${T.views}</div></div><div class="stat-card"><div class="label">أجهزة</div><div class="value">${T.deviceViews}</div></div><div class="stat-card"><div class="label">دليل</div><div class="value">${T.guideViews}</div></div><div class="stat-card"><div class="label">سلامة</div><div class="value">${T.safetyOpens}</div></div><div class="stat-card"><div class="label">اختبارات</div><div class="value">${T.quizAnswers}</div><div class="sub">${qr}%</div></div></div><div class="bar-chart"><h3>أكثر الأجهزة</h3>${td.length ? td.map(([n,c])=>`<div class="bar-item"><span class="name">${escapeHTML(n)}</span><div class="bar-wrap"><div class="bar" style="width:${c/md*100}%"></div></div><span class="val">${c}</span></div>`).join('') : '<p style="font-size:12px;color:var(--ink-soft)">لا بيانات</p>'}</div><div class="admin-actions" style="margin-top:16px"><button class="admin-btn danger" id="clearAnalytics">🗑️ مسح</button></div>`;
  $('#clearAnalytics').onclick = ()=>{ if(!confirm('مسح؟')) return; localStorage.removeItem('lab-analytics'); renderAnalytics(); toast('تم','success'); };
}

function renderExport(){
  $('#panel-export').innerHTML = `<div class="admin-toolbar"><h2>📤 تصدير</h2></div><div class="admin-form"><div class="admin-actions"><button class="admin-btn primary" id="expDevices">devices.json</button><button class="admin-btn primary" id="expSafety">safety.json</button><button class="admin-btn primary" id="expQuizzes">quizzes.json</button><button class="admin-btn primary" id="expSettings">settings.json</button></div></div>`;
  $('#expDevices').onclick = ()=>downloadJSON('devices.json', ADMIN.devices);
  $('#expSafety').onclick = ()=>downloadJSON('safety.json', ADMIN.safety);
  $('#expQuizzes').onclick = ()=>downloadJSON('quizzes.json', ADMIN.quizzes);
  $('#expSettings').onclick = ()=>downloadJSON('settings.json', ADMIN.settings);
}
function downloadJSON(name, data){
  const b = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.href = u; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(u), 1000);
  toast('✓ '+name,'success');
}
function exportAll(){
  downloadJSON('devices.json', ADMIN.devices);
  setTimeout(()=>downloadJSON('safety.json', ADMIN.safety), 200);
  setTimeout(()=>downloadJSON('quizzes.json', ADMIN.quizzes), 400);
  setTimeout(()=>downloadJSON('settings.json', ADMIN.settings), 600);
}

bootAdmin();
