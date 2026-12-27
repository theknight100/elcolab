/* ═══════════════════════════════════════════════════════
 * coach.js — Coach marks + tips
 * - Points at elements with spotlight + tooltip
 * - Triggers once per event (localStorage)
 * - Tips system: subtle floating suggestions
 * ═══════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var SEEN_KEY = 'lab-coach-seen-v1';
  var SEEN = {};
  try { SEEN = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}'); } catch(e) { SEEN = {}; }
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(SEEN)); } catch(e) {} }
  function hasSeen(id) { return !!SEEN[id]; }
  function markSeen(id) { SEEN[id] = Date.now(); saveSeen(); }
  
  var overlay = null, tooltip = null;
  var seq = [], seqIdx = 0, seqDone = null;
  var activeTarget = null, activeOpts = null;
  var coachOpen = false;
  
  function canShowCoach() {
    if (coachOpen) return false;
    var tour = document.querySelector('.tour-modal.show');
    if (tour) return false;
    return true;
  }
  
  function ensureUI() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'coach-overlay';
    overlay.innerHTML = '<div class="coach-spotlight"></div>';
    document.body.appendChild(overlay);
    tooltip = document.createElement('div');
    tooltip.className = 'coach-tooltip';
    tooltip.innerHTML =
      '<div class="coach-tip-header">' +
        '<span class="coach-tip-step"></span>' +
        '<button class="coach-tip-close" aria-label="إغلاق">✕</button>' +
      '</div>' +
      '<div class="coach-tip-title"></div>' +
      '<div class="coach-tip-body"></div>' +
      '<div class="coach-tip-footer">' +
        '<button class="coach-tip-btn coach-tip-btn-prev">السابق</button>' +
        '<div class="coach-tip-dots"></div>' +
        '<button class="coach-tip-btn coach-tip-btn-next">التالي</button>' +
      '</div>';
    document.body.appendChild(tooltip);
    tooltip.querySelector('.coach-tip-close').onclick = dismissCoach;
    tooltip.querySelector('.coach-tip-btn-prev').onclick = function() {
      if (seqIdx > 0) { seqIdx--; renderStep(); }
    };
    tooltip.querySelector('.coach-tip-btn-next').onclick = function() {
      if (seqIdx >= seq.length - 1) {
        dismissCoach();
        if (seqDone) seqDone();
        return;
      }
      seqIdx++;
      renderStep();
    };
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) dismissCoach();
    });
    document.addEventListener('keydown', function(e) {
      if (!coachOpen) return;
      if (e.key === 'Escape') dismissCoach();
      else if (e.key === 'ArrowRight') tooltip.querySelector('.coach-tip-btn-next').click();
      else if (e.key === 'ArrowLeft') tooltip.querySelector('.coach-tip-btn-prev').click();
    });
  }
  
  function isInViewport(el) {
    var r = el.getBoundingClientRect();
    return r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
  }
  
  function renderStep() {
    var step = seq[seqIdx];
    if (!step) { dismissCoach(); return; }
    var target = document.querySelector(step.selector);
    if (!target) {
      if (seqIdx < seq.length - 1) { seqIdx++; renderStep(); }
      else { dismissCoach(); if (seqDone) seqDone(); }
      return;
    }
    if (!isInViewport(target)) {
      try { target.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' }); } catch(e) {}
      setTimeout(renderStep, 350);
      return;
    }
    var rect = target.getBoundingClientRect();
    var spot = overlay.querySelector('.coach-spotlight');
    spot.style.top = (rect.top - 8) + 'px';
    spot.style.left = (rect.left - 8) + 'px';
    spot.style.width = (rect.width + 16) + 'px';
    spot.style.height = (rect.height + 16) + 'px';
    tooltip.querySelector('.coach-tip-step').textContent = (seqIdx + 1) + ' / ' + seq.length;
    tooltip.querySelector('.coach-tip-title').textContent = step.title || '';
    tooltip.querySelector('.coach-tip-body').textContent = step.body || '';
    var prevBtn = tooltip.querySelector('.coach-tip-btn-prev');
    var nextBtn = tooltip.querySelector('.coach-tip-btn-next');
    prevBtn.style.visibility = seqIdx === 0 ? 'hidden' : 'visible';
    nextBtn.textContent = seqIdx === seq.length - 1 ? '✓ فهمت' : 'التالي';
    var dots = '';
    for (var i = 0; i < seq.length; i++) {
      dots += '<span class="coach-dot' + (i === seqIdx ? ' active' : '') + '"></span>';
    }
    tooltip.querySelector('.coach-tip-dots').innerHTML = dots;
    overlay.classList.add('show');
    tooltip.classList.add('show');
    coachOpen = true;
    positionTooltip(target, step.placement || 'auto');
    activeTarget = target;
    activeOpts = step;
  }
  
  function positionTooltip(target, placement) {
    var rect = target.getBoundingClientRect();
    var tipRect = tooltip.getBoundingClientRect();
    var top, left;
    if (placement === 'auto') {
      if (rect.bottom + tipRect.height + 20 < window.innerHeight) placement = 'bottom';
      else if (rect.top - tipRect.height - 20 > 0) placement = 'top';
      else if (rect.right + tipRect.width + 20 < window.innerWidth) placement = 'right';
      else placement = 'left';
    }
    if (placement === 'top') { top = rect.top - tipRect.height - 14; left = rect.left + rect.width/2 - tipRect.width/2; }
    else if (placement === 'bottom') { top = rect.bottom + 14; left = rect.left + rect.width/2 - tipRect.width/2; }
    else if (placement === 'left') { top = rect.top + rect.height/2 - tipRect.height/2; left = rect.left - tipRect.width - 14; }
    else { top = rect.top + rect.height/2 - tipRect.height/2; left = rect.right + 14; }
    left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));
    top = Math.max(10, Math.min(window.innerHeight - tipRect.height - 10, top));
    tooltip.style.top = top + 'px';
    tooltip.style.left = left + 'px';
    tooltip.setAttribute('data-placement', placement);
  }
  
  function dismissCoach() {
    if (overlay) overlay.classList.remove('show');
    if (tooltip) tooltip.classList.remove('show');
    coachOpen = false;
    activeTarget = null;
    activeOpts = null;
  }
  
  window.LabCoach = {
    sequence: function(steps, done) {
      if (!steps || !steps.length) return;
      if (!canShowCoach()) return;
      ensureUI();
      seq = steps;
      seqIdx = 0;
      seqDone = done;
      setTimeout(renderStep, 250);
    },
    once: function(id, steps, done) {
      if (hasSeen(id)) return;
      if (!canShowCoach()) return;
      markSeen(id);
      window.LabCoach.sequence(steps, done);
    },
    hasSeen: hasSeen,
    reset: function(id) {
      if (id) delete SEEN[id];
      else SEEN = {};
      saveSeen();
    },
    dismiss: dismissCoach,
    isOpen: function() { return coachOpen; }
  };
  
  window.addEventListener('resize', function() {
    if (activeTarget && coachOpen) positionTooltip(activeTarget, activeOpts.placement || 'auto');
  });
  window.addEventListener('scroll', function() {
    if (activeTarget && coachOpen) positionTooltip(activeTarget, activeOpts.placement || 'auto');
  }, true);
  
  /* ═══════════════════════════════════════════════════════
   * TIPS SYSTEM
   * ═══════════════════════════════════════════════════════ */
  var TIPS = [
    '💡 اضغط على أي طرف مضيء لبدء التوصيل',
    '💡 يمكنك أيضاً سحب الطرف لآخر — أسرع!',
    '💡 السلك الأخضر = صحيح · الأحمر = خطأ (انقر عليه لحذفه)',
    '💡 اضغط «أظهر الطرف» للانتقال التلقائي للطرف التالي',
    '💡 غيّر V/DIV على الأوسيلوسكوب لتكبير الموجة',
    '💡 انقر على أي مقبض لتغيير القيمة',
    '💡 أضف مكثفاً — ستلاحظ فرقاً كبيراً في Vdc',
    '💡 زر «↺» يعيد التجربة من جديد',
    '💡 تحت كل خطوة شرح «لماذا» و«الفائدة»',
    '💡 راقب القراءات — تتحدث لحظياً'
  ];
  var tipEl = null, tipIdx = 0, tipTimer = null, tipsEnabled = false;
  
  function ensureTipUI() {
    if (tipEl) return;
    tipEl = document.createElement('div');
    tipEl.className = 'lab-tip-float';
    document.body.appendChild(tipEl);
  }
  
  function showTip(text) {
    if (coachOpen) return;
    if (document.querySelector('.tour-modal.show')) return;
    if (document.body.classList.contains('studio-mode')) return;
    ensureTipUI();
    tipEl.textContent = text;
    tipEl.classList.add('show');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function() { tipEl.classList.remove('show'); }, 5500);
  }
  
  function cycleTips() {
    if (!tipsEnabled) return;
    var tip = TIPS[tipIdx % TIPS.length];
    tipIdx++;
    showTip(tip);
  }
  
  function startTips() {
    if (tipsEnabled) return;
    if (document.body.dataset.page !== 'lab') return;
    tipsEnabled = true;
    setTimeout(function() {
      cycleTips();
      setInterval(cycleTips, 25000);
    }, 10000);
  }
  
  window.LabTips = {
    start: startTips,
    show: showTip,
    stop: function() { tipsEnabled = false; clearTimeout(tipTimer); },
    list: TIPS
  };
  
  if (document.body && document.body.dataset.page === 'lab') {
    setTimeout(startTips, 8000);
  }
  
  /* ═══════════════════════════════════════════════════════
   * DOM OBSERVERS — auto-trigger coach marks
   * ═══════════════════════════════════════════════════════ */
  function checkTriggers() {
    if (!document.body) return;
    var page = document.body.dataset.page || '';
    
    if (page === 'lab') {
      var terms = document.querySelectorAll('.lab-term');
      if (terms.length > 0 && !hasSeen('lab-intro')) {
        setTimeout(function() {
          var firstTerm = document.querySelector('.lab-term');
          window.LabCoach.once('lab-intro', [
            { selector: '.lab-board-wrap', title: '🔌 لوحة الأجهزة', body: 'هذه لوحة المختبر — تحتوي على مولّد · أوسيلوسكوب · أفوميترات · لوحة عناصر. سنركّز على ما تحتاجه الآن.', placement: 'bottom' },
            { selector: '.step-explain', title: '📋 الخطوة الحالية', body: 'هنا شرح الخطوة: ماذا تفعل · لماذا · الفائدة. اقرأه قبل التوصيل.', placement: 'right' },
            { selector: '.lab-term', title: '👆 طرف توصيل', body: 'كل دائرة مضيئة = طرف. اضغط عليه لبدء توصيل سلك.', placement: 'top' }
          ]);
        }, 1500);
      }
      
      var validWires = document.querySelectorAll('.lab-wire.wire-valid');
      if (validWires.length > 0 && !hasSeen('lab-first-success')) {
        setTimeout(function() {
          window.LabCoach.once('lab-first-success', [
            { selector: '.lab-steps-list li.current', title: '✅ توصيل صحيح!', body: 'الخطوة التالية ظهرت. تابع التوصيلات بنفس الطريقة.', placement: 'bottom' }
          ]);
        }, 900);
      }
      
      var invalidWires = document.querySelectorAll('.lab-wire.wire-invalid');
      if (invalidWires.length > 0 && !hasSeen('lab-first-error')) {
        setTimeout(function() {
          window.LabCoach.once('lab-first-error', [
            { selector: '.lab-wire.wire-invalid', title: '❌ توصيل خاطئ', body: 'السلك الأحمر = خطأ في هذا الموضع. انقر عليه لحذفه وحاول مرة أخرى.', placement: 'top' }
          ]);
        }, 700);
      }
      
      var banner = document.querySelector('.completion-banner.show');
      if (banner && !hasSeen('lab-completed')) {
        setTimeout(function() {
          window.LabCoach.once('lab-completed', [
            { selector: '.lab-board-wrap', title: '🎉 الدائرة اكتملت!', body: 'انظر إلى الأوسيلوسكوب — سترى الموجة بعد التقويم. جرّب تغيير التردد والسعة لترى الفرق.', placement: 'bottom' }
          ]);
        }, 1000);
      }
      
      var hint = document.querySelector('.lab-board-hint');
      if (hint && /اختر الطرف الثاني|تم تحديد/.test(hint.textContent || '') && !hasSeen('lab-first-terminal')) {
        window.LabCoach.once('lab-first-terminal', [
          { selector: '.lab-board-hint', title: '👉 اختر الطرف الثاني', body: 'اضغط الطرف الثاني المضيء (أو اسحب إصبعك من الأول إلى الثاني).', placement: 'top' }
        ]);
      }
    }
    
    if (page === 'device') {
      if (document.querySelector('.hotspot') && !hasSeen('device-hotspot-intro')) {
        setTimeout(function() {
          window.LabCoach.once('device-hotspot-intro', [
            { selector: '.hotspot', title: '🎯 نقاط تفاعلية', body: 'اضغط أي نقطة على الجهاز — تفتح شرحاً لوظيفة ذلك الجزء.', placement: 'bottom' }
          ]);
        }, 2000);
      }
    }
    
    if (page === 'home') {
      if (document.querySelector('.carousel-card.active') && !hasSeen('home-carousel-hint')) {
        setTimeout(function() {
          window.LabCoach.once('home-carousel-hint', [
            { selector: '.carousel-card.active', title: '🎠 الأجهزة الخمسة', body: 'اسحب البطاقات يميناً/يساراً أو استخدم الأسهم للتنقل. البطاقة في المنتصف هي المحددة.', placement: 'bottom' }
          ]);
        }, 2500);
      }
    }
  }
  
  var debounceT = null;
  function scheduleCheck() {
    clearTimeout(debounceT);
    debounceT = setTimeout(checkTriggers, 400);
  }
  
  var obs = new MutationObserver(scheduleCheck);
  if (document.body) {
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  setTimeout(checkTriggers, 2000);
})();
