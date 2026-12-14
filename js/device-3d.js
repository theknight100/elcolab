/* ============================================================
   device-3d.js — يزيّن .device-stage بـ hotspots + tilt 3D
   يعمل على device.html و index.html (SPA)
   ============================================================ */
(function(){
  'use strict';

  function esc(s){ return String(s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  function getDevice(){
  console.log("[3d-debug] getDevice → STATE:", !!window.STATE, "| devices:", window.STATE && window.STATE.devices ? window.STATE.devices.length : 0);
    const id = new URLSearchParams(location.search).get('id');
    if (!id || !window.STATE || !window.STATE.devices) return null;
    return window.STATE.devices.find(d => d.id === id);
  }

  // ==== Info Panel ====
  function openPanel(device, idx){
    const h = device.hotspots[idx];
    if (!h) return;
    let panel = document.getElementById('infoPanel');
    if (!panel){
      panel = document.createElement('div');
      panel.id = 'infoPanel';
      panel.className = 'info-panel';
      panel.innerHTML = '<div class="info-sheet"><button class="info-close" aria-label="إغلاق">✕</button><div class="info-slot"></div></div>';
      document.body.appendChild(panel);
      panel.querySelector('.info-close').onclick = closePanel;
      panel.addEventListener('click', e => { if (e.target === panel) closePanel(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
    }
    const slot = panel.querySelector('.info-slot');
    slot.innerHTML =
      '<div class="info-icon">' + esc(h.icon || '🔘') + '</div>' +
      '<h3 class="info-title">' + esc(h.title || '') + '</h3>' +
      '<p class="info-body">' + esc(h.body || '') + '</p>' +
      (h.detail ? '<details class="info-detail"><summary>تفاصيل هندسية أعمق</summary>' + esc(h.detail) + '</details>' : '') +
      (h.warn ? '<div class="info-warn">⚠️ ' + esc(h.warn) + '</div>' : '');
    panel.classList.add('show');
    document.body.style.overflow = 'hidden';
    if (typeof window.trackEvent === 'function') {
      window.trackEvent('hotspot_open', {deviceId: device.id, idx: idx});
    }
  }

  function closePanel(){
    const p = document.getElementById('infoPanel');
    if (p) p.classList.remove('show');
    document.body.style.overflow = '';
  }

  // ==== Tilt 3D ====
  function attachTilt(canvas){
    if (window.PERF_TIER === 'low') return;
    let raf = 0;
    canvas.addEventListener('mousemove', e => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        const max = window.PERF_TIER === 'medium' ? 8 : 14;
        canvas.style.transform = 'rotateX(' + (-y * max) + 'deg) rotateY(' + (x * max) + 'deg)';
        canvas.classList.add('tilting');
      });
    });
    canvas.addEventListener('mouseleave', () => {
      cancelAnimationFrame(raf);
      canvas.style.transform = '';
      canvas.classList.remove('tilting');
    });
  }

  // ==== Enhancement ====
  function enhanceStage(stage){
  console.log("[3d-debug] enhanceStage:", stage.id || "(no id)", "| canvas?", !!stage.querySelector(".device-canvas"));
    if (!stage || stage.querySelector('.device-canvas')) return;
    const device = getDevice();
    if (!device) return;

    const img = stage.querySelector('.device-img, .device-placeholder');
    if (!img) return;

    // نقل الصورة داخل canvas
    const canvas = document.createElement('div');
    canvas.className = 'device-canvas';
    canvas.id = 'deviceCanvas';
    stage.removeChild(img);
    canvas.appendChild(img);
    stage.appendChild(canvas);

    // إضافة طبقة النقاط
    const layer = document.createElement('div');
    layer.className = 'hotspots-layer';
    layer.id = 'hotspotsLayer';
    canvas.appendChild(layer);

    const list = device.hotspots || [];
    if (list.length > 0){
      list.forEach((h, i) => {
        const btn = document.createElement('button');
        btn.className = 'hotspot';
        btn.type = 'button';
        btn.dataset.idx = i;
        btn.style.left = (h.x || 50) + '%';
        btn.style.top  = (h.y || 50) + '%';
        btn.textContent = h.icon || '🔘';
        btn.title = h.title || '';
        btn.onclick = (ev) => { ev.stopPropagation(); openPanel(device, i); };
        layer.appendChild(btn);
      });

      // النص العائم
      if (!document.querySelector('.device-hint')){
        const hint = document.createElement('div');
        hint.className = 'device-hint';
        hint.textContent = '👆 اضغط على أي نقطة على الجهاز لرؤية التفاصيل';
        stage.parentNode.insertBefore(hint, stage);
      }
    }

    attachTilt(canvas);
  }

  // ==== المراقبة ====
  function scan(){
    document.querySelectorAll('.device-stage').forEach(enhanceStage);
  }

  const obs = new MutationObserver(() => scan());
  obs.observe(document.body, {childList: true, subtree: true});

  document.addEventListener('DOMContentLoaded', scan);
  window.addEventListener('load', scan);
  setTimeout(scan, 500);

  console.log('✓ device-3d.js loaded');
})();
