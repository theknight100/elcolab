/* ============================================================
   admin-hotspots.js — محرر النقاط التفاعلية البصري
   ============================================================ */
(function(){
  'use strict';
  if (document.body.dataset.page !== 'admin') return;

  let hotspots = [];
  let selected = -1;

  function esc(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  function ensureUI(form){
    if (form.querySelector('.hotspot-editor')) return true;
    const imageField = form.querySelector('input[name="image"]');
    if (!imageField) return false;

    const wrap = document.createElement('div');
    wrap.className = 'form-field full';
    wrap.innerHTML =
      '<label>📍 النقاط التفاعلية على الصورة (Hotspots)</label>' +
      '<div class="hotspot-editor" id="hotspotEditor">' +
        '<div class="hotspot-image-wrap" id="hotspotImageWrap" style="position:relative;display:inline-block;cursor:crosshair;line-height:0"></div>' +
        '<p style="font-size:12px;color:var(--ink-soft);margin:8px 0">انقر على الصورة لإضافة نقطة · انقر على نقطة لتحديدها · اسحب لإعادة التموضع</p>' +
        '<div id="hotspotList" style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div>' +
      '</div>' +
      '<input type="hidden" name="hotspots" id="hotspotsData">';

    // إدراج بعد حقل الصورة
    imageField.parentNode.insertBefore(wrap, imageField.nextSibling);

    // ربط الأحداث
    const imgWrap = wrap.querySelector('#hotspotImageWrap');
    imgWrap.addEventListener('click', (e) => {
      if (e.target.classList.contains('hs-dot')) return;
      const img = imgWrap.querySelector('img');
      if (!img) return;
      const r = img.getBoundingClientRect();
      const x = +(((e.clientX - r.left) / r.width) * 100).toFixed(1);
      const y = +(((e.clientY - r.top) / r.height) * 100).toFixed(1);
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      hotspots.push({x, y, icon: '🔘', title: '', body: '', detail: '', warn: ''});
      selected = hotspots.length - 1;
      renderAll(imgWrap, wrap.querySelector('#hotspotList'), form);
    });

    return true;
  }

  function renderAll(imgWrap, listEl, form){
    // تحديث الصورة
    const imageInput = form.querySelector('input[name="image"]');
    const src = (imageInput.value || '').trim();
    imgWrap.innerHTML = '';
    if (src && src.indexOf('<') === -1){
      const img = document.createElement('img');
      img.src = src;
      img.style.cssText = 'max-width:100%;max-height:260px;display:block;border-radius:12px';
      img.onerror = () => { imgWrap.innerHTML = '<div style="padding:30px;color:var(--ink-soft);font-size:12px">⚠️ صورة غير موجودة</div>'; };
      imgWrap.appendChild(img);
    } else {
      imgWrap.innerHTML = '<div style="width:240px;height:160px;border:2px dashed var(--lav-line);border-radius:12px;display:grid;place-items:center;color:var(--ink-soft);font-size:12px">أضف صورة أولاً</div>';
    }
    // إضافة النقاط فوق الصورة
    hotspots.forEach((h, i) => {
      const dot = document.createElement('div');
      dot.className = 'hs-dot';
      dot.textContent = h.icon || '🔘';
      dot.title = h.title || '';
      dot.style.cssText =
        'position:absolute;left:' + h.x + '%;top:' + h.y + '%;transform:translate(-50%,-50%);' +
        'width:26px;height:26px;border-radius:50%;display:grid;place-items:center;' +
        'background:linear-gradient(135deg,#E22974,#B01856);color:#fff;cursor:pointer;' +
        'border:2px solid ' + (i === selected ? '#fff' : 'rgba(255,255,255,0.7)') + ';' +
        'box-shadow:0 0 10px rgba(226,41,116,' + (i === selected ? '1' : '0.6') + ');' +
        'font-size:12px;user-select:none;z-index:' + (i === selected ? 10 : 1);
      let dragging = false, startX, startY, origX, origY;
      dot.addEventListener('mousedown', (e) => {
        dragging = true;
        startX = e.clientX; startY = e.clientY;
        origX = h.x; origY = h.y;
        selected = i;
        e.preventDefault();
      });
      const onMove = (e) => {
        if (!dragging) return;
        const img = imgWrap.querySelector('img');
        if (!img) return;
        const r = img.getBoundingClientRect();
        const dx = ((e.clientX - startX) / r.width) * 100;
        const dy = ((e.clientY - startY) / r.height) * 100;
        h.x = Math.max(0, Math.min(100, +(origX + dx).toFixed(1)));
        h.y = Math.max(0, Math.min(100, +(origY + dy).toFixed(1)));
        dot.style.left = h.x + '%';
        dot.style.top = h.y + '%';
      };
      const onUp = () => {
        if (dragging){
          dragging = false;
          renderAll(imgWrap, listEl, form);
        }
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp, {once: true});
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!dragging){ selected = i; renderAll(imgWrap, listEl, form); }
      });
      imgWrap.appendChild(dot);
    });

    // قائمة التحرير
    listEl.innerHTML = '';
    hotspots.forEach((h, i) => {
      const item = document.createElement('div');
      item.style.cssText = 'background:var(--lav-bg);border:1px solid var(--lav-line);border-radius:10px;padding:10px' +
        (i === selected ? ';border-color:var(--c-primary,#E22974)' : '');
      item.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
          '<b style="font-size:12px;color:var(--lav-strong)">نقطة ' + (i+1) + ' (' + h.x + '%, ' + h.y + '%)</b>' +
          '<button type="button" class="hs-del" style="background:transparent;border:none;color:var(--danger);cursor:pointer;font-size:16px">🗑️</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:60px 1fr;gap:6px">' +
          '<input data-k="icon" placeholder="🔘" value="' + esc(h.icon || '') + '" style="text-align:center;font-size:16px">' +
          '<input data-k="title" placeholder="العنوان" value="' + esc(h.title || '') + '">' +
        '</div>' +
        '<textarea data-k="body" placeholder="الشرح المبسط" style="width:100%;min-height:50px;margin-top:6px">' + esc(h.body || '') + '</textarea>' +
        '<textarea data-k="detail" placeholder="تفاصيل هندسية أعمق (اختياري)" style="width:100%;min-height:40px;margin-top:4px">' + esc(h.detail || '') + '</textarea>' +
        '<input data-k="warn" placeholder="⚠️ تحذير (اختياري)" value="' + esc(h.warn || '') + '" style="width:100%;margin-top:4px">';
      item.querySelectorAll('[data-k]').forEach(inp => {
        inp.addEventListener('input', () => {
          hotspots[i][inp.dataset.k] = inp.value;
          syncHidden(form);
        });
        inp.addEventListener('focus', () => { selected = i; });
      });
      item.querySelector('.hs-del').onclick = () => {
        hotspots.splice(i, 1);
        if (selected >= hotspots.length) selected = hotspots.length - 1;
        renderAll(imgWrap, listEl, form);
      };
      listEl.appendChild(item);
    });

    syncHidden(form);
  }

  function syncHidden(form){
    const hidden = form.querySelector('#hotspotsData');
    if (hidden) hidden.value = JSON.stringify(hotspots);
  }

  // ==== المراقبة لظهور نموذج الجهاز ====
  function tryEnhance(){
    const form = document.getElementById('deviceForm');
    if (!form) return;
    if (!ensureUI(form)) return;

    // تحميل الحالة الأولية من ADMIN
    const id = window.ADMIN && window.ADMIN.editingDeviceId;
    if (id === '__new__') {
      hotspots = [];
    } else if (id && window.ADMIN.devices){
      const d = window.ADMIN.devices.find(x => x.id === id);
      hotspots = d && d.hotspots ? d.hotspots.map(h => Object.assign({}, h)) : [];
    }
    selected = -1;

    const imgWrap = form.querySelector('#hotspotImageWrap');
    const listEl = form.querySelector('#hotspotList');
    renderAll(imgWrap, listEl, form);

    // عند تغيّر الصورة في النموذج، حدّث المعاينة
    const imageInput = form.querySelector('input[name="image"]');
    if (imageInput && !imageInput.dataset.hsBound){
      imageInput.dataset.hsBound = '1';
      imageInput.addEventListener('input', () => renderAll(imgWrap, listEl, form));
    }
  }

  new MutationObserver(tryEnhance).observe(document.body, {childList: true, subtree: true});
  document.addEventListener('DOMContentLoaded', tryEnhance);

  console.log('✓ admin-hotspots.js loaded');
})();
