const STATE = { devices:[], safety:[], quizzes:{}, settings:{} };
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function toast(msg, type='info'){
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 3000);
}

async function loadJSON(path){
  const res = await fetch(path);
  if(!res.ok) throw new Error('فشل تحميل ' + path);
  return res.json();
}

async function bootstrap(){
  try{
    const [devices, safety, quizzes, settings] = await Promise.all([
      loadJSON('data/devices.json'),
      loadJSON('data/safety.json'),
      loadJSON('data/quizzes.json').catch(()=>({})),
      loadJSON('data/settings.json')
    ]);
    STATE.devices = devices;
    STATE.safety = safety;
    STATE.quizzes = quizzes || {};
    STATE.settings = settings;
    applySettings();
    initTheme();
    initPage();
  } catch(err){
    console.error(err);
    toast('تعذّر تحميل البيانات. تأكد من التشغيل عبر خادم محلي.', 'error');
  }
}

function applySettings(){
  const s = STATE.settings;
  if(s.siteTitle) document.title = s.siteTitle + ' — مختبر الإلكترونيك';
  if(s.accentColor) document.documentElement.style.setProperty('--lav-strong', s.accentColor);
  const t = $('#siteTitle'); if(t && s.siteTitle) t.textContent = s.siteTitle;
  const st = $('#siteSubtitle'); if(st && s.siteSubtitle) st.textContent = s.siteSubtitle;
}

function initTheme(){
  const saved = localStorage.getItem('lab-theme');
  if(saved) document.documentElement.dataset.theme = saved;
  const btn = $('#themeBtn');
  if(!btn) return;
  syncThemeBtn(btn);
  btn.addEventListener('click', ()=>{
    const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = cur;
    localStorage.setItem('lab-theme', cur);
    syncThemeBtn(btn);
  });
}
function syncThemeBtn(btn){
  btn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙';
}

function initPage(){
  const page = document.body.dataset.page;
  if(page === 'home') { /* تم استبداله بـ showcase.js */ }
  else if(page === 'device') initDevice();
  else if(page === 'safety') initSafety();
  else if(page === 'guide') initGuide();
}

function initHome(){
  const grid = $('#grid');
  const empty = $('#empty');
  const q = $('#q');
  const dc = $('#deviceCount');
  if(dc) dc.textContent = STATE.devices.length + ' جهازاً';

  function render(filter=''){
    const term = filter.trim().toLowerCase();
    const list = STATE.devices.filter(d => {
      if(!term) return true;
      const hay = (d.name+' '+d.en+' '+d.tag+' '+d.model+' '+d.category).toLowerCase();
      return hay.includes(term);
    });
    grid.innerHTML = list.map(cardHTML).join('');
    empty.hidden = list.length > 0;
    trackEvent('home_view', {filter: term, results: list.length});
  }
  q.addEventListener('input', e => render(e.target.value));
  render();
}

function cardHTML(d){
  const dangerLabel = {low:'منخفض', medium:'متوسط', high:'عالٍ'}[d.danger] || '—';
  const variantsCount = (d.variants && d.variants.length) ? ` <small style="color:var(--lav-strong);font-weight:700">· ${d.variants.length} نسخ</small>` : '';
  return `
  <a class="dcard" href="device.html?id=${encodeURIComponent(d.id)}">
    <div class="ico">${d.icon || '🔧'}</div>
    <h3>${escapeHTML(d.name)}</h3>
    <div class="en">${escapeHTML(d.en || '')}</div>
    <div class="tag">${escapeHTML(d.tag || '')}</div>
    <div class="meta">${escapeHTML(d.model || '')}${variantsCount}</div>
    <span class="danger-badge danger-${d.danger || 'low'}">خطورة: ${dangerLabel}</span>
  </a>`;
}

function initDevice(){
  const app = $('#app');
  const id = new URLSearchParams(location.search).get('id');
  const d = STATE.devices.find(x => x.id === id);
  if(!d){
    app.innerHTML = '<div class="quiz"><h2>لم يُعثر على الجهاز</h2><p><a href="index.html">← عد إلى القائمة</a></p></div>';
    return;
  }
  document.title = d.name + ' — مختبر الإلكترونيك';
  trackEvent('device_view', {id: d.id, name: d.name});
  if(window.LabAchievements) window.LabAchievements.markDeviceVisited(d.id);

  const hasVariants = d.variants && d.variants.length > 0;
  const activeVariant = hasVariants ? d.variants[0] : null;
  const getVariantInfo = (v) => v
    ? { asset:v.asset, model:v.model, specs:v.specs||[], image:v.image, note:v.note }
    : { asset:d.asset, model:d.model, specs:d.specs||[], image:d.image, note:'' };

  const safetyScenarios = STATE.safety.filter(s => s.device === d.id);
  const dangerLabel = {low:'منخفض', medium:'متوسط', high:'عالٍ'}[d.danger] || '—';
  const quiz = STATE.quizzes[d.id] || [];
  const info0 = getVariantInfo(activeVariant);

  app.innerHTML = `
  <div class="backbar noprint"><a href="index.html">← كل الأجهزة</a></div>
  <div class="page">
    <header class="topbar">
      <div class="brand2"><div class="logo">⚡</div><div>مختبر<br>الإلكترونيك</div></div>
      <div class="title-block">
        <h1>${escapeHTML(d.name)}</h1>
        <span>${escapeHTML(d.en || '')}</span>
      </div>
      <div class="qr-box" id="qrAsset">${escapeHTML(info0.asset || 'QR')}</div>
    </header>

    <main class="body">
      ${hasVariants ? '<div class="variants-bar" id="variantsBar">' +
        d.variants.map((v,i)=>`<button data-i="${i}" class="${i===0?'active':''}">${escapeHTML(v.model)}</button>`).join('') +
        '</div>' : ''}

      <div class="device-stage" id="deviceStage">${renderDeviceImage(info0, d)}</div>
      <div class="variant-note" id="variantNote">${escapeHTML(info0.note || '')}</div>

      <div class="model-line" id="modelLine">
        الموديل: ${escapeHTML(info0.model||'—')} &nbsp;•&nbsp;
        رقم الأصل: ${escapeHTML(info0.asset||'—')} &nbsp;•&nbsp;
        خطورة: ${dangerLabel}
      </div>

      <div class="chips" id="specsChips">
        ${info0.specs.map(s=>`<span>${escapeHTML(s)}</span>`).join('')}
      </div>

      <section class="cards">
        <div class="card"><h3>🎯 لماذا نستخدمه؟</h3><p>${escapeHTML(d.why || '')}</p></div>
        <div class="card"><h3>📍 أين يُستخدم؟</h3><ul>${(d.where||[]).map(w=>`<li>${escapeHTML(w)}</li>`).join('')}</ul></div>
        <div class="card"><h3>⚙️ كيف نستخدمه؟</h3><ol>${(d.how||[]).map(h=>`<li>${escapeHTML(h)}</li>`).join('')}</ol></div>
      </section>

      <section class="engineer">
        <h3>🎓 كيف يفيدك كمهندس؟</h3>
        <p>${escapeHTML(d.engineer || '')}</p>
      </section>

      ${d.safety ? `<div class="safety"><span class="ico">⚠️</span><span>${escapeHTML(d.safety)}</span></div>` : ''}

      ${(d.faults||[]).length ? `
      <section class="faults">
        <h3>🔧 أعطال شائعة</h3>
        <ul>${d.faults.map(f=>`<li><b>${escapeHTML(f.t)}</b> ← ${escapeHTML(f.s)}</li>`).join('')}</ul>
      </section>` : ''}

      ${quiz.length ? renderQuizSection(quiz) : ''}

      ${safetyScenarios.length ? `
      <section class="faults" style="background:var(--warning-bg);border-color:var(--warning)">
        <h3 style="color:var(--warning)">🛡️ سيناريوهات سلامة لهذا الجهاز</h3>
        <ul>${safetyScenarios.map(s=>`<li><a href="safety.html?id=${encodeURIComponent(s.id)}" style="text-decoration:underline;color:var(--ink)">${escapeHTML(s.title)}</a></li>`).join('')}</ul>
      </section>` : ''}

      <nav class="actions noprint">
        ${d.video ? `<a class="btn primary" href="${escapeHTML(d.video)}" target="_blank" rel="noopener">▶️ فيديو توضيحي</a>` : ''}
        <a class="btn primary" href="sim.html?id=${encodeURIComponent(d.id)}">🧪 جرّب في المختبر</a>
        <button class="btn" onclick="window.print()">🖨️ طباعة البطاقة</button>
        <a class="btn" href="mailto:${escapeHTML(STATE.settings.contactEmail||'')}?subject=عطل في ${encodeURIComponent(d.name)}">🛠️ بلّغ عن عطل</a>
        <a class="btn" href="index.html">🔙 رجوع</a>
      </nav>

      <div class="foot">${escapeHTML(STATE.settings.footer||'')} · ${escapeHTML(d.name)}</div>
    </main>
  </div>`;

  if(hasVariants){
    $$('#variantsBar button').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.dataset.i, 10);
        const v = d.variants[idx];
        $$('#variantsBar button').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        const info = getVariantInfo(v);
        $('#deviceStage').innerHTML = renderDeviceImage(info, d);
        $('#variantNote').textContent = info.note || '';
        $('#modelLine').innerHTML = 'الموديل: ' + escapeHTML(info.model||'—') + ' &nbsp;•&nbsp; رقم الأصل: ' + escapeHTML(info.asset||'—') + ' &nbsp;•&nbsp; خطورة: ' + dangerLabel;
        $('#specsChips').innerHTML = info.specs.map(s=>'<span>'+escapeHTML(s)+'</span>').join('');
        $('#qrAsset').textContent = info.asset || 'QR';
        trackEvent('variant_switch', {deviceId: d.id, variant: v.model});
      };
    });
  }

  if(quiz.length) initQuiz(quiz, d.id);
}

function renderDeviceImage(info, d){
  if(info.image && (info.image.startsWith('data:') || info.image.startsWith('img/') || info.image.startsWith('http'))){
    return '<img class="device-img" src="' + escapeHTML(info.image) + '" alt="' + escapeHTML(d.name) + '" onerror="this.replaceWith(makePlaceholder(\'' + escapeHTML(d.icon||'🔧') + '\',\'' + escapeHTML(d.name) + '\'))">';
  }
  return makePlaceholder(d.icon||'🔧', d.name);
}

function makePlaceholder(icon, name){
  return '<div class="device-placeholder"><span class="em">' + icon + '</span>ضع صورة الجهاز هنا<br><small>(' + escapeHTML(name) + ')</small></div>';
}

function renderQuizSection(quiz){
  return `
  <section class="device-quiz noprint">
    <h3>📝 اختبر فهمك</h3>
    <div class="subtitle">${quiz.length} أسئلة سريعة — الإجابات مشروحة</div>
    <div id="quizContainer">
      ${quiz.map((item,qi)=>`
        <div class="quiz-item" data-qi="${qi}">
          <div class="q-text">${qi+1}. ${escapeHTML(item.q)}</div>
          <div class="q-options">
            ${item.options.map((opt,oi)=>`<button class="quiz-opt" data-qi="${qi}" data-oi="${oi}">${escapeHTML(opt)}</button>`).join('')}
          </div>
          <div class="q-feedback" id="fb-${qi}"></div>
        </div>`).join('')}
    </div>
    <div id="quizScoreBox"></div>
  </section>`;
}

function initQuiz(quiz, deviceId){
  const answers = new Array(quiz.length).fill(null);
  $$('.quiz-opt').forEach(btn => {
    btn.onclick = () => {
      const qi = parseInt(btn.dataset.qi, 10);
      const oi = parseInt(btn.dataset.oi, 10);
      if(answers[qi] !== null) return;
      const item = quiz[qi];
      const isCorrect = oi === item.correct;
      answers[qi] = { chosen: oi, correct: isCorrect };
      const container = document.querySelector('.quiz-item[data-qi="'+qi+'"]');
      container.querySelectorAll('.quiz-opt').forEach((b,i)=>{
        b.disabled = true;
        if(i === item.correct) b.classList.add('correct');
        else if(i === oi) b.classList.add('wrong');
      });
      document.getElementById('fb-'+qi).innerHTML =
        '<div class="quiz-explain"><b>' + (isCorrect?'✅ صحيح — ':'❌ غير صحيح — ') + '</b>' + escapeHTML(item.explain) + '</div>';
      trackEvent('quiz_answer', {deviceId, questionIndex: qi, correct: isCorrect});
      if(answers.every(a => a !== null)){
        const correct = answers.filter(a => a.correct).length;
        const box = document.getElementById('quizScoreBox');
        const pct = Math.round(correct / quiz.length * 100);
        const cls = pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'bad';
        const msg = pct >= 80 ? '🎉 ممتاز' : pct >= 50 ? '👍 مقبول' : '📖 راجع الجهاز';
        box.innerHTML = '<div class="quiz-score ' + cls + '">' + msg + ' — ' + correct + ' من ' + quiz.length + ' (' + pct + '%)</div>';
        trackEvent('quiz_complete', {deviceId, correct, total: quiz.length});
        if(correct === quiz.length && window.LabAchievements) window.LabAchievements.unlock('quiz-master');
      }
    };
  });
}

function initSafety(){
  const app = $('#app');
  const id = new URLSearchParams(location.search).get('id');
  if(id){
    const s = STATE.safety.find(x => x.id === id);
    if(s){ renderSafetyQuiz(app, s); return; }
  }
  renderSafetyList(app);
}

function renderSafetyList(app){
  app.innerHTML = `
  <section class="hero">
    <h1>سيناريوهات السلامة</h1>
    <p>مواقف واقعية من المختبر. اختر التصرف الصحيح، واعرف لماذا هو الصحيح.</p>
    <div class="hero-stats"><span>${STATE.safety.length} سيناريو</span><span>تفسير هندسي لكل إجابة</span></div>
  </section>
  <div class="scenarios">
    ${STATE.safety.map(s=>{
      const lvl = {low:'منخفض',medium:'متوسط',high:'عالٍ'}[s.level]||'—';
      return '<a class="scenario-card" href="safety.html?id=' + encodeURIComponent(s.id) + '">' +
        '<span class="level danger-' + (s.level||'low') + '">خطورة ' + lvl + '</span>' +
        '<h3>' + escapeHTML(s.title) + '</h3>' +
        '<p>' + escapeHTML(s.situation.slice(0,90)) + '…</p>' +
        '</a>';
    }).join('')}
  </div>`;
}

function renderSafetyQuiz(app, s){
  trackEvent('safety_open', {id: s.id, title: s.title});
  let answered = null;
  app.innerHTML = `
  <div class="backbar"><a href="safety.html">← كل السيناريوهات</a></div>
  <div class="quiz">
    <h2>${escapeHTML(s.title)}</h2>
    <div class="situation">${escapeHTML(s.situation)}</div>
    <div id="options">${s.options.map((o,i)=>`<button class="option" data-i="${i}">${escapeHTML(o.text)}</button>`).join('')}</div>
    <div id="feedback"></div>
  </div>`;
  $$('#options .option').forEach(btn => {
    btn.onclick = () => {
      if(answered !== null) return;
      answered = parseInt(btn.dataset.i, 10);
      const chosen = s.options[answered];
      const correctIdx = s.options.findIndex(o => o.correct);
      $$('#options .option').forEach((b,i)=>{
        b.disabled = true;
        if(s.options[i].correct) b.classList.add('correct');
        else if(i === answered) b.classList.add('wrong');
      });
      $('#feedback').innerHTML =
        '<div class="result-banner ' + (chosen.correct?'good':'bad') + '">' + (chosen.correct?'✅ إجابة صحيحة':'❌ إجابة غير صحيحة') + '</div>' +
        '<div class="explain"><b>التفسير:</b> ' + escapeHTML(chosen.explain) + '</div>' +
        (!chosen.correct && correctIdx >= 0 ? '<div class="explain" style="border-inline-start-color:var(--success)"><b>التصرف الصحيح:</b> ' + escapeHTML(s.options[correctIdx].text) + '</div>' : '') +
        '<div class="form-actions"><button class="btn primary" onclick="location.reload()">🔄 أعد المحاولة</button><a class="btn" href="safety.html">🔙 بقية السيناريوهات</a></div>';
      trackEvent('safety_answer', {id: s.id, correct: chosen.correct});
      if(chosen.correct && window.LabAchievements) window.LabAchievements.unlock('safety-aware');
    };
  });
}

function initGuide(){
  const app = $('#app');
  trackEvent('guide_view', {});
  const devicesList = STATE.devices.map(d =>
    '<a class="guide-tool" href="device.html?id=' + encodeURIComponent(d.id) + '">' +
      '<span class="ico">' + (d.icon || '🔧') + '</span>' +
      '<b>' + escapeHTML(d.name) + '</b>' +
      '<small>' + escapeHTML(d.en || '') + '</small>' +
    '</a>').join('');

  app.innerHTML = `
  <section class="hero">
    <h1>دليل الاستخدام السريع</h1>
    <p>كل ما تحتاجه قبل أول تجربة في المختبر — في صفحة واحدة.</p>
    <div class="hero-stats"><span>لطلبة السنة الأولى</span><span>5 دقائق قراءة</span></div>
  </section>

  <section class="guide-section">
    <h2>1️⃣ قبل أن تبدأ — قائمة تحقق</h2>
    <ul>
      <li>اقرأ اسم الجهاز ورقم أصله قبل تشغيله.</li>
      <li>تحقق من أن الجهاز مفصول عن القدرة قبل التوصيل.</li>
      <li>لا تعمل وحدك على جهد أعلى من 50V.</li>
      <li>اسأل المشرف إذا لم تكن متأكداً — لا تخمّن.</li>
      <li>احفظ مكان زر الإيقاف الطارئ قبل أن تحتاجه.</li>
    </ul>
    <div class="highlight">⚠️ القاعدة الذهبية: <b>افصل القدرة</b> قبل تغيير أي توصيل.</div>
  </section>

  <section class="guide-section">
    <h2>2️⃣ الأدوات الأساسية</h2>
    <p>اضغط أي أداة لقراءة بطاقتها الكاملة:</p>
    <div class="guide-tools">${devicesList}</div>
  </section>

  <section class="guide-section">
    <h2>3️⃣ سير العمل في المختبر</h2>
    <ol>
      <li><b>اقرأ البطاقة:</b> افهم «لماذا» و«أين» و«كيف» قبل التوصيل.</li>
      <li><b>جهّز الدائرة:</b> ابدأ على لوح التجارب لا على لوح لحام.</li>
      <li><b>اضبط جهازك:</b> الجهد والمدى قبل التوصيل — لا بعده.</li>
      <li><b>شغّل وراقب:</b> راقب التيار والجهد أثناء التشغيل.</li>
      <li><b>سجّل النتائج:</b> دفتر المختبر جزء من التجربة.</li>
      <li><b>افصل ونظّف:</b> أعد الأدوات وافصل القدرة قبل المغادرة.</li>
    </ol>
  </section>

  <section class="guide-section">
    <h2>4️⃣ أخطاء شائعة للمبتدئين</h2>
    <ul>
      <li><b>قياس التيار على التوازي</b> بدل التوالي — قد يتلف الفيوز.</li>
      <li><b>قياس المقاومة على دائرة موصولة</b> — القراءة خاطئة والجهاز قد يتلف.</li>
      <li><b>لمس طرف اللحام</b> بعد إطفاء المحطة — يبقى ساخناً دقيقة كاملة.</li>
      <li><b>عدم تفريغ المكثفات</b> قبل القياس — صعقة أو تلف جهاز.</li>
      <li><b>رفع الجهد «للتجربة»</b> — أسرع طريقة لحرق القطع.</li>
      <li><b>تجاهل رائحة الاحتراق</b> — افصل فوراً ولا تنتظر.</li>
    </ul>
  </section>

  <section class="guide-section">
    <h2>5️⃣ نصائح ذهبية</h2>
    <ul>
      <li>اضبط حدّ التيار على المصدر <b>قبل</b> توصيل الدائرة — كل مرة.</li>
      <li>استخدم المجس قصير الأرضي في الأوسيلوسكوب.</li>
      <li>افحص القطعة بـ LCR قبل تركيبها.</li>
      <li>علّم أطرافك بألوان (أحمر = +، أسود = −).</li>
      <li>خذ صورة للدائرة قبل تفكيكها.</li>
      <li>نظّف طرف اللحام قبل كل وصلة.</li>
    </ul>
  </section>

  <section class="guide-section">
    <h2>6️⃣ عند حدوث خطأ</h2>
    <ol>
      <li><b>افصل القدرة فوراً</b> من المفتاح الرئيسي إن أمكن.</li>
      <li><b>لا تلمس</b> شخصاً قد يكون موصولاً بالتيار.</li>
      <li><b>نبّه المشرف</b> فوراً.</li>
      <li><b>لا تحاول الإصلاح</b> دون توجيه.</li>
      <li><b>سجّل ما حدث.</b></li>
    </ol>
    <div class="highlight">🚨 عند الشك في صعقة كهربائية: اتصل بالطوارئ أولاً.</div>
  </section>

  <section class="guide-section" style="text-align:center">
    <h2 style="justify-content:center">🎓 جاهز للبدء؟</h2>
    <p>تدرّب على سيناريوهات السلامة أولاً.</p>
    <div class="actions" style="justify-content:center;margin-top:14px">
      <a class="btn primary" href="safety.html">🛡️ سيناريوهات السلامة</a>
      <a class="btn" href="index.html">📚 كل الأجهزة</a>
    </div>
  </section>`;
}

function escapeHTML(str){
  return String(str || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function trackEvent(type, data){
  try{
    const key = 'lab-analytics';
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    arr.push({ type, data: data || {}, ts: Date.now() });
    if(arr.length > 2000) arr.splice(0, arr.length - 2000);
    localStorage.setItem(key, JSON.stringify(arr));
  } catch(e){}
}

bootstrap();


/* elite-palettes-hook-v1 */
(function(){
  'use strict';
  var ELITE_PALETTES = [
    { val: 'royal-slate',     label: '👑 Royal Slate — كحلي ملكي هادئ' },
    { val: 'emerald-noir',    label: '🌿 Emerald Noir — زمردي داكن' },
    { val: 'warm-espresso',   label: '☕ Warm Espresso — قهوي نحاسي' },
    { val: 'porcelain-light', label: '🏛️ Porcelain Light — بورسلين نهاري' }
  ];
  function applyElitePalette(val){
    if (!val) return;
    document.documentElement.dataset.palette = val;
    try { localStorage.setItem('ui-palette', val); } catch(e){}
    if (val === 'porcelain-light'){
      document.documentElement.dataset.theme = 'light';
    }
  }
  function injectPalettes(){
    var sel = document.getElementById('prefPalette');
    if (!sel) return;
    ELITE_PALETTES.forEach(function(p){
      if (!sel.querySelector('option[value="' + p.val + '"]')){
        var opt = document.createElement('option');
        opt.value = p.val; opt.textContent = p.label;
        sel.appendChild(opt);
      }
    });
    var saved = null;
    try { saved = localStorage.getItem('ui-palette'); } catch(e){}
    if (saved && ELITE_PALETTES.some(function(p){ return p.val === saved; })){
      applyElitePalette(saved);
      sel.value = saved;
    }
    if (!sel._eliteBound){
      sel._eliteBound = true;
      sel.addEventListener('change', function(){
        applyElitePalette(sel.value);
      });
    }
  }
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', injectPalettes);
  } else {
    injectPalettes();
  }
  window.addEventListener('load', injectPalettes);
})();
