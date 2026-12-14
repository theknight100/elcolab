(function(){
  const html = document.documentElement;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  let tier = 'high';
  if (reducedMotion || cores <= 2 || mem <= 2) {
    tier = 'low';
  } else if (cores <= 4 || mem <= 4 || isTouch) {
    tier = 'medium';
  }

  const override = localStorage.getItem('perf-tier');
  if (override === 'low' || override === 'medium' || override === 'high') {
    tier = override;
  }

  html.dataset.perf = tier;
  window.PERF_TIER = tier;
  console.log('[perf] tier:', tier);
})();
