(function(){
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('./sw.js')
      .then(function(){ console.log('✓ PWA: SW registered'); })
      .catch(function(err){ console.warn('PWA: SW failed', err); });
  });
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    if (document.getElementById('pwaInstallBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'pwaInstallBtn';
    btn.textContent = '📲 تثبيت التطبيق';
    btn.style.cssText = 'position:fixed;bottom:80px;left:16px;z-index:9999;padding:10px 18px;border-radius:999px;background:linear-gradient(135deg,#E22974,#4A7CFF);color:#fff;border:none;font-weight:800;font-family:inherit;cursor:pointer;box-shadow:0 8px 24px rgba(226,41,116,0.4);font-size:13px;';
    btn.addEventListener('click', function(){
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function(choice){
        if (choice.outcome === 'accepted') btn.remove();
        deferredPrompt = null;
      });
    });
    document.body.appendChild(btn);
  });
  window.addEventListener('appinstalled', function(){
    var btn = document.getElementById('pwaInstallBtn');
    if (btn) btn.remove();
    deferredPrompt = null;
  });
})();
