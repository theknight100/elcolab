const ADMIN = { devices:[], safety:[], quizzes:{}, settings:{}, original:{}, dirty:false, tab:'devices', editingDeviceId:null, editingSafetyId:null };
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

async function loadJSON(p){ const r = await fetch(p); if(!r.ok) throw new Error(p); return r.json(); }
function toast(m, t){ const x = document.createElement('div'); x.className = 'toast ' + (t||'info'); x.textContent = m; document.body.appendChild(x); setTimeout(()=>x.remove(), 3000); }
function escapeHTML(s){ return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function markDirty(){ ADMIN.dirty = true; const i = $('#dirty-indicator'); if(i) i.textContent = '● تغييرات غير مصدّرة'; }
function splitLines(v){ return (v||'').split('\n').map(s=>s.trim()).filter(Boolean); }

async function bootAdmin(){
  const th = localStorage.getItem('lab-theme');
  if(th) document.documentElement.dataset.theme = th;
  const b = $('#themeBtn');
  if(b){ b.textContent = document.documentElement.dataset.theme==='dark'?'☀️':'🌙';
    b.onclick = ()=>{ const c = document.documentElement.dataset.theme==='dark'?'light':'dark';
      document.documentElement.dataset.theme = c; localStorage.setItem('lab-theme',c);
      b.textContent = c==='dark'?'☀️':'🌙'; }; }
  try{ const s = await loadJSON('data/settings.json'); ADMIN.settings = s; ADMIN.original.settings = JSON.parse(JSON.stringify(s)); renderLogin(); }
  catch(e){ $('#adminApp').innerHTML = '<div class="login-box"><h1>خطأ</h1><p>تعذّر تحميل الإعدادات.</p></div>'; }
}

function renderLogin(){
  $('#adminApp').innerHTML = '<div class="login-box"><h1>🔐 لوحة الإدارة</h1><p>للمشرف فقط.</p><input id="pw" type="password" placeholder="كلمة المرور" autofocus><button id="loginBtn">دخول</button><div class="warning">⚠️ حماية خفيفة — فعّل Cloudflare Access بعد النشر.</div></div>';
  const submit = ()=>{ const v = $('#pw').value.trim(); if(v === ADMIN.settings.adminPassword){ loadAdminData(); } else { toast('كلمة المرور غير صحيحة','error'); $('#pw').value=''; } };
  $('#loginBtn').onclick = submit;
  $('#pw').onkeydown = e => e.key === 'Enter' && submit();
}

async function loadAdminData(){
  try{
    const [d,s,q] = await Promise.all([loadJSON('data/devices.json'), loadJSON('data/safety.json'), loadJSON('data/quizzes.json').catch(()=>({}))]);
    ADMIN.devices = d; ADMIN.safety = s; ADMIN.quizzes = q || {};
    ADMIN.original.devices = JSON.parse(JSON.stringify(d));
    ADMIN.original.safety = JSON.parse(JSON.stringify(s));
    ADMIN.original.quizzes = JSON.parse(JSON.stringify(q || {}));
    renderAdmin();
  } catch(e){ toast('تعذّر تحميل البيانات','error'); }
}

function renderAdmin(){
  $('#adminApp').innerHTML = `
    <div class="admin-header">
      <div><h1>لوحة الإدارة</h1><small id="dirty-indicator" style="color:var(--warning);font-weight:700"></small></div>
      <div class="admin-actions">
        <button class="admin-btn" id="exportAll">💾 تصدير كل JSON</button>
        <button class="admin-btn danger" id="resetAll">↺ استعادة الأصل</button>
      </div>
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
  $$('.admin-tabs button').forEach(b=>{
    b.onclick = ()=>{
      $$('.admin-tabs button').forEach(x=>x.classList.remove('active'));
      $$('.admin-panel').forEach(x=>x.classList.remove('active'));
      b.classList.add('active'); ADMIN.tab = b.dataset.tab;
      $('#panel-'+ADMIN.tab).classList.add('active');
      renderTab();
    };
  });
  $('#exportAll').onclick = exportAll;
  $('#resetAll').onclick = ()=>{
    if(!confirm('استعادة البيانات الأصلية؟')) return;
    ADMIN.devices = JSON.parse(JSON.stringify(ADMIN.original.devices));
    ADMIN.safety = JSON.parse(JSON.stringify(ADMIN.original.safety));
    ADMIN.quizzes = JSON.parse(JSON.stringify(ADMIN.original.quizzes));
    ADMIN.settings = JSON.parse(JSON.stringify(ADMIN.original.settings));
    ADMIN.dirty = false; renderAdmin(); toast('تمت الاستعادة','success');
  };
  renderTab();
}

function renderTab(){
  const t = ADMIN.tab;
  if(t === 'devices') renderDevices();
  else if(t === 'safety') renderSafety();
  else if(t === 'quizzes') renderQuizzesTab();
  else if(t === 'settings') renderSettings();
  else if(t === 'analytics') renderAnalytics();
  else if(t === 'export') renderExport();
}

function renderDevices(){
  const p = $('#panel-devices');
  if(ADMIN.editingDeviceId !== null){ renderDeviceForm(); return; }
  p.innerHTML = `<div class="admin-toolbar"><h2>الأجهزة (${ADMIN.devices.length})</h2><div class="admin-actions"><button class="admin-btn primary" id="newDevice">➕ جهاز جديد</button></div></div>
    <div class="admin-list">${ADMIN.devices.map(d=>`
      <div class="admin-row"><div class="info"><h4>${d.icon||'🔧'} ${escapeHTML(d.name)} <small>(${escapeHTML(d.en||'')})</small></h4>
      <small>${escapeHTML(d.model||'')} · ${escapeHTML(d.category||'')} ${d.variants?'· '+d.variants.length+' نسخة':''}</small></div>
      <div class="row-actions"><button onclick="editDevice('${d.id}')">✏️</button><button class="danger" onclick="deleteDevice('${d.id}')">🗑️</button></div></div>`).join('')}
    </div>`;
  $('#newDevice').onclick = ()=>{ ADMIN.editingDeviceId = '__new__'; renderDevices(); };
}
function editDevice(id){ ADMIN.editingDeviceId = id; renderDevices(); }
function deleteDevice(id){
  if(!confirm('حذف الجهاز؟')) return;
  ADMIN.devices = ADMIN.devices.filter(x=>x.id !== id); delete ADMIN.quizzes[id];
  markDirty(); renderDevices();
  $$('.admin-tabs button')[0].textContent = '📦 الأجهزة (' + ADMIN.devices.length + ')';
}

function renderDeviceForm(){
  const isNew = ADMIN.editingDeviceId === '__new__';
  const d = isNew ? {id:'',name:'',en:'',tag:'',icon:'🔧',model:'',asset:'',category:'قياس',danger:'low',specs:[],image:'',video:'',why:'',where:[],how:[],safety:'',faults:[],engineer:'',variants:[]} : ADMIN.devices.find(x=>x.id===ADMIN.editingDeviceId);
  const vt = (d.variants||[]).map(v=>(v.asset||'')+' | '+(v.model||'')+' | '+(v.specs||[]).join('، ')+' | '+(v.image||'')+' | '+(v.note||'')).join('\n');
  $('#panel-devices').innerHTML = `
  <div class="admin-toolbar"><h2>${isNew?'➕ جهاز جديد':'✏️ تعديل: '+escapeHTML(d.name)}</h2><div class="admin-actions"><button class="admin-btn" onclick="cancelDeviceEdit()">إلغاء</button></div></div>
  <form class="admin-form" id="deviceForm"><div class="form-grid">
    <div class="form-field"><label>المعرّف</label><input name="id" value="${escapeHTML(d.id)}" ${isNew?'':'disabled'} required></div>
    <div class="form-field"><label>الاسم العربي</label><input name="name" value="${escapeHTML(d.name)}" required></div>
    <div class="form-field"><label>الاسم الإنجليزي</label><input name="en" value="${escapeHTML(d.en||'')}"></div>
    <div class="form-field"><label>الأيقونة</label><input name="icon" value="${escapeHTML(d.icon||'🔧')}"></div>
    <div class="form-field full"><label>الوصف القصير</label><input name="tag" value="${escapeHTML(d.tag||'')}"></div>
    <div class="form-field"><label>الموديل</label><input name="model" value="${escapeHTML(d.model||'')}"></div>
    <div class="form-field"><label>رقم الأصل</label><input name="asset" value="${escapeHTML(d.asset||'')}"></div>
    <div class="form-field"><label>التصنيف</label><select name="category">${['قياس','تغذية','تحليل','تصنيع','سلامة'].map(c=>`<option ${c===d.category?'selected':''}>${c}</option>`).join('')}</select></div>
    <div class="form-field"><label>الخطورة</label><select name="danger"><option value="low" ${d.danger==='low'?'selected':''}>منخفض</option><option value="medium" ${d.danger==='medium'?'selected':''}>متوسط</option><option value="high" ${d.danger==='high'?'selected':''}>عالٍ</option></select></div>
    <div class="form-field full"><label>الصورة</label><input name="image" value="${escapeHTML(d.image||'')}" placeholder="img/x.png"></div>
    <div class="form-field full"><label>الفيديو</label><input name="video" value="${escapeHTML(d.video||'')}"></div>
    <div class="form-field full"><label>لماذا</label><textarea name="why">${escapeHTML(d.why||'')}</textarea></div>
    <div class="form-field full"><label>أين (سطر/عنصر)</label><textarea name="where">${(d.where||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>كيف (سطر/خطوة)</label><textarea name="how">${(d.how||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>كيف يفيدك</label><textarea name="engineer">${escapeHTML(d.engineer||'')}</textarea></div>
    <div class="form-field full"><label>تحذير السلامة</label><textarea name="safety">${escapeHTML(d.safety||'')}</textarea></div>
    <div class="form-field full"><label>المواصفات (سطر/مواصفة)</label><textarea name="specs">${(d.specs||[]).join('\n')}</textarea></div>
    <div class="form-field full"><label>الأعطال (العرض | السبب)</label><textarea name="faults">${(d.faults||[]).map(f=>f.t+' | '+f.s).join('\n')}</textarea></div>
    <div class="form-field full"><label>النسخ (الأصل | الموديل | مواصفات | صورة | ملاحظة)</label><textarea name="variants" style="min-height:110px">${escapeHTML(vt)}</textarea></div>
  </div><div class="form-actions"><button type="submit" class="admin-btn primary">💾 حفظ</button><button type="button" class="admin-btn" onclick="cancelDeviceEdit()">إلغاء</button></div></form>`;
  $('#deviceForm').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const variants = splitLines(fd.get('variants')).map(l=>{const p=l.split('|').map(x=>x.trim());return{asset:p[0]||'',model:p[1]||'',specs:(p[2]||'').split('،').map(s=>s.trim()).filter(Boolean),image:p[3]||'',note:p[4]||''};}).filter(v=>v.model);
    const nd = {
      id:fd.get('id').trim(), name:fd.get('name').trim(), en:fd.get('en').trim(), tag:fd.get('tag').trim(),
      icon:fd.get('icon').trim()||'🔧', model:fd.get('model').trim(), asset:fd.get('asset').trim(),
      category:fd.get('category'), danger:fd.get('danger'), image:fd.get('image').trim(), video:fd.get('video').trim(),
      why:fd.get('why').trim(), where:splitLines(fd.get('where')), how:splitLines(fd.get('how')),
      engineer:fd.get('engineer').trim(), safety:fd.get('safety').trim(), specs:splitLines(fd.get('specs')),
      faults:splitLines(fd.get('faults')).map(l=>{const p=l.split('|');return{t:(p[0]||'').trim(),s:p.slice(1).join('|').trim()};}).filter(f=>f.t),
      variants
    };
    if(!nd.id || !nd.name){ toast('المعرّف والاسم مطلوبان','error'); return; }
    if(isNew){ if(ADMIN.devices.some(x=>x.id===nd.id)){ toast('المعرّف مستخدم','error'); return; } ADMIN.devices.push(nd); }
    else { const i = ADMIN.devices.findIndex(x=>x.id===ADMIN.editingDeviceId); ADMIN.devices[i] = nd; }
    ADMIN.editingDeviceId = null; markDirty(); renderDevices();
    $$('.admin-tabs button')[0].textContent = '📦 الأجهزة ('+ADMIN.devices.length+')';
    toast('تم الحفظ','success');
  };
}
function cancelDeviceEdit(){ ADMIN.editingDeviceId = null; renderDevices(); }

function renderSafety(){
  const p = $('#panel-safety');
  if(ADMIN.editingSafetyId !== null){ renderSafetyForm(); return; }
  p.innerHTML = `<div class="admin-toolbar"><h2>السيناريوهات (${ADMIN.safety.length})</h2><div class="admin-actions"><button class="admin-btn primary" id="newSafety">➕ سيناريو</button></div></div>
    <div class="admin-list">${ADMIN.safety.map(s=>`<div class="admin-row"><div class="info"><h4>${escapeHTML(s.title)}</h4><small>${escapeHTML(s.device||'عام')} · ${s.options.length} خيارات</small></div><div class="row-actions"><button onclick="editSafety('${s.id}')">✏️</button><button class="danger" onclick="deleteSafety('${s.id}')">🗑️</button></div></div>`).join('')}</div>`;
  $('#newSafety').onclick = ()=>{ ADMIN.editingSafetyId = '__new__'; renderSafety(); };
}
function editSafety(id){ ADMIN.editingSafetyId = id; renderSafety(); }
function deleteSafety(id){
  if(!confirm('حذف السيناريو؟')) return;
  ADMIN.safety = ADMIN.safety.filter(x=>x.id!==id); markDirty(); renderSafety();
  $$('.admin-tabs button')[1].textContent = '🛡️ السلامة ('+ADMIN.safety.length+')';
}
function renderSafetyForm(){
  const isNew = ADMIN.editingSafetyId === '__new__';
  const s = isNew ? {id:'',title:'',device:'',level:'medium',situation:'',options:[]} : ADMIN.safety.find(x=>x.id===ADMIN.editingSafetyId);
  const ot = (s.options||[]).map(o=>o.text+' | '+(o.correct?'صح':'خطأ')+' | '+o.explain).join('\n');
  $('#panel-safety').innerHTML = `
  <div class="admin-toolbar"><h2>${isNew?'➕ سيناريو':'✏️ تعديل'}</h2><div class="admin-actions"><button class="admin-btn" onclick="cancelSafetyEdit()">إلغاء</button></div></div>
  <form class="admin-form" id="safetyForm"><div class="form-grid">
    <div class="form-field"><label>المعرّف</label><input name="id" value="${escapeHTML(s.id)}" ${isNew?'':'disabled'} required></div>
    <div class="form-field"><label>الخطورة</label><select name="level"><option value="low" ${s.level==='low'?'selected':''}>منخفض</option><option value="medium" ${s.level==='medium'?'selected':''}>متوسط</option><option value="high" ${s.level==='high'?'selected':''}>عالٍ</option></select></div>
    <div class="form-field full"><label>العنوان</label><input name="title" value="${escapeHTML(s.title)}" required></div>
    <div class="form-field full"><label>الجهاز المرتبط</label><input name="device" value="${escapeHTML(s.device||'')}"></div>
    <div class="form-field full"><label>الموقف</label><textarea name="situation" required>${escapeHTML(s.situation||'')}</textarea></div>
    <div class="form-field full"><label>الخيارات (النص | صح/خطأ | التفسير)</label><textarea name="options" style="min-height:160px" required>${escapeHTML(ot)}</textarea></div>
  </div><div class="form-actions"><button type="submit" class="admin-btn primary">💾 حفظ</button><button type="button" class="admin-btn" onclick="cancelSafetyEdit()">إلغاء</button></div></form>`;
  $('#safetyForm').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const options = splitLines(fd.get('options')).map(l=>{const p=l.split('|').map(x=>x.trim());return{text:p[0]||'',correct:(p[1]||'').includes('صح'),explain:p.slice(2).join(' | ').trim()};}).filter(o=>o.text);
    const ns = {id:fd.get('id').trim(),title:fd.get('title').trim(),device:fd.get('device').trim()||null,level:fd.get('level'),situation:fd.get('situation').trim(),options};
    if(!ns.id || !ns.title || options.length<2){ toast('تحقق من الحقول','error'); return; }
    if(isNew){ if(ADMIN.safety.some(x=>x.id===ns.id)){ toast('المعرّف مستخدم','error'); return; } ADMIN.safety.push(ns); }
    else { const i = ADMIN.safety.findIndex(x=>x.id===ADMIN.editingSafetyId); ADMIN.safety[i] = ns; }
    ADMIN.editingSafetyId = null; markDirty(); renderSafety();
    $$('.admin-tabs button')[1].textContent = '🛡️ السلامة ('+ADMIN.safety.length+')';
    toast('تم الحفظ','success');
  };
}
function cancelSafetyEdit(){ ADMIN.editingSafetyId = null; renderSafety(); }

function renderQuizzesTab(){
  $('#panel-quizzes').innerHTML = `
    <div class="admin-toolbar"><h2>الاختبارات (${Object.keys(ADMIN.quizzes).length} جهاز)</h2></div>
    <p style="font-size:12px;color:var(--ink-soft);line-height:1.8;margin-bottom:14px">3 أسئلة اختيار من متعدد لكل جهاز.</p>
    <div class="admin-list">${ADMIN.devices.map(d=>{const q=ADMIN.quizzes[d.id]||[];return '<div class="admin-row"><div class="info"><h4>'+(d.icon||'🔧')+' '+escapeHTML(d.name)+'</h4><small>'+q.length+' أسئلة '+(q.length===3?'✓':'(موصى به 3)')+'</small></div><div class="row-actions"><button onclick="editQuiz(\''+d.id+'\')">✏️ تعديل</button></div></div>';}).join('')}</div>
    <div id="quizEditor" style="margin-top:14px"></div>`;
}
function editQuiz(deviceId){
  const d = ADMIN.devices.find(x=>x.id===deviceId);
  const q = ADMIN.quizzes[deviceId] || [];
  const text = q.map(i=>i.q+' | '+i.options.join('؛ ')+' | '+(i.correct+1)+' | '+i.explain).join('\n');
  $('#quizEditor').innerHTML = `
    <form class="admin-form" id="quizForm"><h3>📝 اختبار: ${escapeHTML(d.name)}</h3>
    <div class="form-grid"><div class="form-field full"><label>الأسئلة (سطر: السؤال | خيار1؛ خيار2؛ خيار3؛ خيار4 | رقم الصحيح 1-4 | التفسير)</label>
    <textarea name="quizText" style="min-height:200px">${escapeHTML(text)}</textarea></div></div>
    <div class="form-actions"><button type="submit" class="admin-btn primary">💾 حفظ</button><button type="button" class="admin-btn" onclick="document.getElementById('quizEditor').innerHTML=''">إغلاق</button></div></form>`;
  $('#quizForm').onsubmit = e => {
    e.preventDefault();
    const raw = new FormData(e.target).get('quizText');
    const qs = splitLines(raw).map(l=>{const p=l.split('|').map(x=>x.trim());const opts=(p[1]||'').split('؛').map(s=>s.trim()).filter(Boolean);const ci=Math.max(0,Math.min(opts.length-1,parseInt(p[2]||'1',10)-1));return{q:p[0]||'',options:opts,correct:ci,explain:p.slice(3).join(' | ').trim()};}).filter(x=>x.q && x.options.length>=2);
    ADMIN.quizzes[deviceId] = qs; markDirty(); renderQuizzesTab();
    $$('.admin-tabs button')[2].textContent = '📝 الاختبارات ('+Object.keys(ADMIN.quizzes).length+')';
    toast('حُفظ '+qs.length+' سؤالاً','success');
  };
}

function renderSettings(){
  const s = ADMIN.settings;
  $('#panel-settings').innerHTML = `
  <form class="admin-form" id="settingsForm"><h3>الإعدادات العامة</h3>
  <div class="form-grid">
    <div class="form-field full"><label>عنوان الموقع</label><input name="siteTitle" value="${escapeHTML(s.siteTitle||'')}"></div>
    <div class="form-field full"><label>الوصف الفرعي</label><input name="siteSubtitle" value="${escapeHTML(s.siteSubtitle||'')}"></div>
    <div class="form-field full"><label>التذييل</label><input name="footer" value="${escapeHTML(s.footer||'')}"></div>
    <div class="form-field"><label>البريد</label><input name="contactEmail" type="email" value="${escapeHTML(s.contactEmail||'')}"></div>
    <div class="form-field"><label>اللون</label><input name="accentColor" type="color" value="${escapeHTML(s.accentColor||'#8E7CC3')}"></div>
    <div class="form-field full"><label>كلمة مرور الإدارة</label><input name="adminPassword" value="${escapeHTML(s.adminPassword||'')}"></div>
  </div><div class="form-actions"><button type="submit" class="admin-btn primary">💾 حفظ</button></div></form>`;
  $('#settingsForm').onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target);
    for(const [k,v] of fd.entries()) ADMIN.settings[k] = v;
    markDirty(); toast('تم الحفظ','success');
  };
}

function renderAnalytics(){
  const raw = JSON.parse(localStorage.getItem('lab-analytics') || '[]');
  const T = {
    views: raw.filter(e=>e.type==='home_view').length,
    deviceViews: raw.filter(e=>e.type==='device_view').length,
    safetyOpens: raw.filter(e=>e.type==='safety_open').length,
    quizAnswers: raw.filter(e=>e.type==='quiz_answer').length,
    quizCorrect: raw.filter(e=>e.type==='quiz_answer' && e.data.correct).length,
    safetyAnswers: raw.filter(e=>e.type==='safety_answer').length,
    safetyCorrect: raw.filter(e=>e.type==='safety_answer' && e.data.correct).length,
    guideViews: raw.filter(e=>e.type==='guide_view').length
  };
  const qr = T.quizAnswers ? Math.round(T.quizCorrect/T.quizAnswers*100) : 0;
  const sr = T.safetyAnswers ? Math.round(T.safetyCorrect/T.safetyAnswers*100) : 0;
  const dc = {}; raw.filter(e=>e.type==='device_view').forEach(e=>{const k=e.data.name||e.data.id;dc[k]=(dc[k]||0)+1;});
  const td = Object.entries(dc).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const md = Math.max(1, ...td.map(x=>x[1]));
  const qbd = {}; raw.filter(e=>e.type==='quiz_answer').forEach(e=>{const k=e.data.deviceId;if(!qbd[k])qbd[k]={total:0,correct:0};qbd[k].total++;if(e.data.correct)qbd[k].correct++;});
  const tq = Object.entries(qbd).map(([id,v])=>({name:(ADMIN.devices.find(d=>d.id===id)||{}).name||id,rate:Math.round(v.correct/v.total*100),total:v.total})).sort((a,b)=>b.total-a.total).slice(0,5);
  $('#panel-analytics').innerHTML = `
    <div class="admin-toolbar"><h2>📊 تحليلات محلية</h2></div>
    <p style="font-size:12px;color:var(--ink-soft);line-height:1.8;margin-bottom:16px">أرقام من متصفحك فقط. للإحصائيات الحقيقية، فعّل Cloudflare Web Analytics.</p>
    <div class="stats-grid">
      <div class="stat-card"><div class="label">مشاهدات الرئيسية</div><div class="value">${T.views}</div></div>
      <div class="stat-card"><div class="label">فتحات الأجهزة</div><div class="value">${T.deviceViews}</div></div>
      <div class="stat-card"><div class="label">الدليل السريع</div><div class="value">${T.guideViews}</div></div>
      <div class="stat-card"><div class="label">سيناريوهات السلامة</div><div class="value">${T.safetyOpens}</div><div class="sub">نجاح: ${sr}%</div></div>
      <div class="stat-card"><div class="label">إجابات الاختبارات</div><div class="value">${T.quizAnswers}</div><div class="sub">نجاح: ${qr}%</div></div>
    </div>
    <div class="bar-chart" style="margin-bottom:16px"><h3>أكثر الأجهزة فتحاً</h3>
      ${td.length ? td.map(([n,c])=>'<div class="bar-item"><span class="name">'+escapeHTML(n)+'</span><div class="bar-wrap"><div class="bar" style="width:'+(c/md*100)+'%"></div></div><span class="val">'+c+'</span></div>').join('') : '<p style="font-size:12px;color:var(--ink-soft)">لا بيانات</p>'}
    </div>
    <div class="bar-chart"><h3>أكثر الاختبارات إجابة</h3>
      ${tq.length ? tq.map(q=>'<div class="bar-item"><span class="name">'+escapeHTML(q.name)+'</span><div class="bar-wrap"><div class="bar" style="width:'+q.rate+'%"></div></div><span class="val">'+q.rate+'%</span></div>').join('') : '<p style="font-size:12px;color:var(--ink-soft)">لا بيانات</p>'}
    </div>
    <div class="admin-actions" style="margin-top:16px"><button class="admin-btn danger" id="clearAnalytics">🗑️ مسح</button></div>`;
  $('#clearAnalytics').onclick = ()=>{ if(!confirm('مسح كل التحليلات؟')) return; localStorage.removeItem('lab-analytics'); renderAnalytics(); toast('تم المسح','success'); };
}

function renderExport(){
  $('#panel-export').innerHTML = `
    <div class="admin-toolbar"><h2>📤 تصدير JSON</h2></div>
    <div class="admin-form"><p style="font-size:12.5px;line-height:1.9;color:var(--ink-soft);margin-bottom:14px">صدّر كل ملف وارفعه إلى مجلد data/ على Cloudflare Pages.</p>
    <div class="admin-actions">
      <button class="admin-btn primary" id="expDevices">devices.json</button>
      <button class="admin-btn primary" id="expSafety">safety.json</button>
      <button class="admin-btn primary" id="expQuizzes">quizzes.json</button>
      <button class="admin-btn primary" id="expSettings">settings.json</button>
    </div></div>`;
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
  setTimeout(()=>URL.revokeObjectURL(u), 1000); toast('تم تصدير '+name,'success');
}
function exportAll(){
  downloadJSON('devices.json', ADMIN.devices);
  setTimeout(()=>downloadJSON('safety.json', ADMIN.safety), 250);
  setTimeout(()=>downloadJSON('quizzes.json', ADMIN.quizzes), 500);
  setTimeout(()=>downloadJSON('settings.json', ADMIN.settings), 750);
}

bootAdmin();
