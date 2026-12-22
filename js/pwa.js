(function(){
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('./sw.js')
      .then(function(){ console.log('✓ PWA: Service Worker registered'); })
      .catch(function(err){ console.warn('PWA: SW failed', err); });
  });
})();
