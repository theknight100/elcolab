/* ============================================================
   spa.js — انتقال سلس بين الرئيسية والجهاز (SPA)
   ============================================================ */
(function(){
  if (document.body.dataset.page !== 'home') return;

  const rpg = document.querySelector('.rpg-container');
  const app = document.getElementById('app');
  if (!rpg || !app) {
    console.warn('[spa] containers not found — SPA disabled');
    return;
  }

  // حالة البداية
  if (!history.state) {
    history.replaceState({view: 'home'}, '', location.href);
  }

  function showHome(){
    app.hidden = true;
    app.innerHTML = '';
    rpg.style.display = '';
    rpg.classList.remove('exiting');
    document.title = ((window.STATE && window.STATE.settings && window.STATE.settings.siteTitle) || 'دليل الأجهزة') + ' — مختبر الإلكترونيك';
    window.scrollTo(0, 0);
  }

  function showDevice(id){
    rpg.style.display = 'none';
    app.hidden = false;
    app.classList.add('device-view', 'entering');
    if (typeof window.initDevice === 'function') {
      window.initDevice();
    }
    setTimeout(() => app.classList.remove('entering'), 650);
    window.scrollTo(0, 0);
  }

  window.openDevice = function(id){
    if (!id) return;
    rpg.classList.add('exiting');
    setTimeout(() => {
      history.pushState({view: 'device', id}, '', 'device.html?id=' + encodeURIComponent(id));
      showDevice(id);
    }, 380);
  };

  window.addEventListener('popstate', (e) => {
    if (e.state && e.state.view === 'device') {
      showDevice(e.state.id);
    } else {
      showHome();
    }
  });

  // ربط زر الرجوع داخل صفحة الجهاز (SPA)
  document.addEventListener('click', (e) => {
    const back = e.target.closest('.backbar a[href*="index.html"]');
    if (back && !app.hidden) {
      e.preventDefault();
      if (history.length > 1) history.back();
      else { history.replaceState({view:'home'}, '', 'index.html'); showHome(); }
    }
    // اعتراض رابط الإدارة/الدليل داخل SPA
    const brand = e.target.closest('.site-header .brand');
    if (brand && !app.hidden) {
      e.preventDefault();
      if (history.length > 1) history.back();
      else { history.replaceState({view:'home'}, '', 'index.html'); showHome(); }
    }
  });

  console.log('✓ spa.js loaded');
})();
