/* ═══════════════════════════════════════════════════════
 * tour.js — First-time onboarding tour for each page
 * ═══════════════════════════════════════════════════════ */
(function(){
  'use strict';
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  
  function init() {
    var page = document.body.dataset.page || 'home';
    
    var TOURS = {
      home: {
        icon: '🏠',
        title: 'مرحباً بك في المختبر',
        subtitle: 'جولة سريعة لتعرف ما يمكنك فعله',
        steps: [
          { icon: '🎠', title: 'تصفّح الأجهزة الخمسة', body: 'اسحب البطاقات يميناً/يساراً أو استخدم الأسهم. البطاقة في المنتصف هي الجهاز المحدد.' },
          { icon: '🧪', title: 'المحاكي الحي', body: 'تحت الكاروسيل زر «تعرف على الجهاز بالمختبر» — يفتح محاكياً واقعياً للجهاز المحدد.' },
          { icon: '🎴', title: 'بطاقات المعلومات', body: 'انزل لقراءة البطاقات: لماذا نستخدمه · أين · كيف · الفائدة · السلامة.' },
          { icon: '🧭', title: 'التنقل السريع', body: 'من الأسفل: تجارب المختبر · إنجازاتي · الدليل · السلامة. من ☰ في الأعلى: كل الأقسام.' }
        ]
      },
      device: {
        icon: '🔎',
        title: 'صفحة الجهاز',
        subtitle: 'تعرّف على جهازك من كل زاوية',
        steps: [
          { icon: '🖼️', title: 'نقاط على الجهاز', body: 'انقر أي نقطة مضيئة على الصورة — تفتح بطاقة تشرح وظيفة ذلك الجزء.' },
          { icon: '🎴', title: 'البطاقات الثلاث', body: 'لماذا نستخدمه · أين يُستخدم · كيف نستخدمه — منظمة للتعلّم السريع.' },
          { icon: '🎓', title: 'كيف يفيدك كمهندس', body: 'قسم يربط الجهاز بالممارسة العملية — لماذا يهمّك فعلاً.' },
          { icon: '🧪', title: 'جرّب في المختبر', body: 'زر يفتح المحاكي الحي للجهاز — جرّب قبل المختبر الحقيقي.' },
          { icon: '📝', title: 'اختبر فهمك', body: 'أسئلة سريعة في الأسفل — الإجابات مشروحة بالتفصيل.' }
        ]
      },
      safety: {
        icon: '🛡️',
        title: 'سيناريوهات السلامة',
        subtitle: 'تعلّم من المواقف قبل أن تصادفها',
        steps: [
          { icon: '📋', title: 'اختر سيناريو', body: 'كل بطاقة موقف حقيقي من المختبر — اختر واحداً للبدء.' },
          { icon: '🤔', title: 'اقرأ الموقف', body: 'ستجد 3-4 تصرفات ممكنة. اختر ما تراه صحيحاً.' },
          { icon: '✅', title: 'اقرأ التفسير', body: 'بعد كل إجابة — تفسير هندسي يشرح لماذا هذا صحيح ولماذا الآخر خطأ.' }
        ]
      },
      guide: {
        icon: '📖',
        title: 'الدليل السريع',
        subtitle: 'كل ما تحتاجه قبل أول تجربة',
        steps: [
          { icon: '📋', title: 'قائمة تحقق', body: 'قبل أي تجربة — راجع هذه القائمة لضمان السلامة.' },
          { icon: '🧰', title: 'الأدوات', body: 'اضغط أي أداة لفتح بطاقتها الكاملة (لماذا · أين · كيف).' },
          { icon: '🔄', title: 'سير العمل', body: '6 خطوات ثابتة من قراءة البطاقة إلى تنظيف المكان.' },
          { icon: '🚨', title: 'عند حدوث خطأ', body: '5 خطوات عاجلة — احفظها قبل أن تحتاجها.' }
        ]
      },
      lab: {
        icon: '🔬',
        title: 'تجارب المختبر',
        subtitle: 'تعلّم عملياً: وصّل · قِس · افهم',
        steps: [
          { icon: '🧪', title: 'اختر تجربة', body: '3 تبويبات في الأعلى: نصف موجة · كاملة · قنطرة. كل تجربة لها خطوات مختلفة.' },
          { icon: '📋', title: 'الخطوة الحالية', body: 'الخطوة الحالية مضيئة بلون ذهبي نابض — اقرأ «لماذا» و«الفائدة» قبل التوصيل.' },
          { icon: '👆', title: 'وصّل الأسلاك', body: 'اضغط طرفاً (يضيء أصفر) ثم طرفاً ثانياً — السلك الصحيح أخضر والخاطئ أحمر.' },
          { icon: '📺', title: 'شاهد النتيجة', body: 'عند اكتمال كل التوصيلات — الموجة تظهر على الأوسيلوسكوب والقراءات تتحدّث.' },
          { icon: '⚙️', title: 'مقابض حيّة', body: 'مقابض المولّد والأوسيلوسكوب تعمل بالسحب — غيّر التردد والسعة وشاهد الموجة تتغيّر.' }
        ]
      },
      progress: {
        icon: '🏆',
        title: 'إنجازاتي',
        subtitle: 'رحلتك في المختبر موثّقة',
        steps: [
          { icon: '⚡', title: 'المستوى و XP', body: 'كل 100 XP = مستوى جديد. XP يزيد مع كل توصيل صحيح وتجربة مكتملة.' },
          { icon: '🔥', title: 'الأيام المتتالية', body: 'سجّل دخولك يومياً — الشارة تُفتح بعد 3 و 7 أيام.' },
          { icon: '🏅', title: '13 شارة', body: 'كل شارة لها تحدٍّ خاص — من «أول سلك» إلى «بطل المختبر».' },
          { icon: '🎧', title: 'الصوت والتقدم', body: 'من الأسفل: تفعيل/إيقاف المؤثرات الصوتية، وإعادة تعيين كل التقدم.' }
        ]
      }
    };
    
    var tour = TOURS[page];
    if (!tour) return;
    
    var SEEN_KEY = 'lab-tour-seen-' + page + '-v1';
    var currentStep = 0;
    var modal = null;
    
    // ── FAB
    var fab = document.createElement('button');
    fab.id = 'tourFab';
    fab.className = 'tour-fab';
    fab.setAttribute('aria-label', 'شرح الاستخدام');
    fab.setAttribute('title', 'شرح الاستخدام');
    fab.textContent = '؟';
    document.body.appendChild(fab);
    
    // ── Modal
    modal = document.createElement('div');
    modal.id = 'tourModal';
    modal.className = 'tour-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tourTitle');
    modal.innerHTML =
      '<div class="tour-backdrop" data-tour-close></div>' +
      '<div class="tour-card">' +
        '<div class="tour-header">' +
          '<div class="tour-icon"></div>' +
          '<div class="tour-titles">' +
            '<div class="tour-title" id="tourTitle"></div>' +
            '<div class="tour-subtitle"></div>' +
          '</div>' +
          '<button class="tour-close" aria-label="إغلاق" data-tour-close>✕</button>' +
        '</div>' +
        '<div class="tour-body">' +
          '<div class="tour-step-icon"></div>' +
          '<div class="tour-step-title"></div>' +
          '<div class="tour-step-body"></div>' +
        '</div>' +
        '<div class="tour-dots"></div>' +
        '<div class="tour-footer">' +
          '<button class="tour-btn tour-btn-prev">السابق</button>' +
          '<button class="tour-btn tour-btn-next">التالي</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    
    var $icon = modal.querySelector('.tour-icon');
    var $title = modal.querySelector('.tour-title');
    var $subtitle = modal.querySelector('.tour-subtitle');
    var $stepIcon = modal.querySelector('.tour-step-icon');
    var $stepTitle = modal.querySelector('.tour-step-title');
    var $stepBody = modal.querySelector('.tour-step-body');
    var $dots = modal.querySelector('.tour-dots');
    var $prev = modal.querySelector('.tour-btn-prev');
    var $next = modal.querySelector('.tour-btn-next');
    
    $prev.onclick = function() { go(-1); };
    $next.onclick = function() { go(1); };
    modal.querySelectorAll('[data-tour-close]').forEach(function(el) {
      el.onclick = closeTour;
    });
    fab.onclick = function() { openTour(0); };
    
    document.addEventListener('keydown', function(e) {
      if (!modal.classList.contains('show')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeTour(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
    });
    
    function render() {
      var s = tour.steps[currentStep];
      $icon.textContent = tour.icon;
      $title.textContent = tour.title;
      $subtitle.textContent = tour.subtitle || '';
      $stepIcon.textContent = s.icon;
      $stepTitle.textContent = s.title;
      $stepBody.textContent = s.body;
      
      var dots = '';
      for (var i = 0; i < tour.steps.length; i++) {
        dots += '<span class="tour-dot' + (i === currentStep ? ' active' : '') + '"></span>';
      }
      $dots.innerHTML = dots;
      
      $prev.style.visibility = currentStep === 0 ? 'hidden' : 'visible';
      $next.textContent = currentStep === tour.steps.length - 1 ? '✓ فهمت' : 'التالي';
    }
    
    function go(dir) {
      var n = currentStep + dir;
      if (n < 0) return;
      if (n >= tour.steps.length) { closeTour(); return; }
      currentStep = n;
      render();
    }
    
    function openTour(startIdx) {
      currentStep = startIdx || 0;
      render();
      modal.classList.add('show');
      document.body.style.overflow = 'hidden';
      setTimeout(function() { try { $next.focus(); } catch(e){} }, 100);
    }
    
    function closeTour() {
      modal.classList.remove('show');
      document.body.style.overflow = '';
      try { localStorage.setItem(SEEN_KEY, '1'); } catch(e) {}
    }
    
    try {
      if (!localStorage.getItem(SEEN_KEY)) {
        setTimeout(function() { openTour(0); }, 700);
      }
    } catch(e) {}
  }
})();
