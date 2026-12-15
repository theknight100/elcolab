(function(){
  'use strict';
  var DEVICE_ID = new URLSearchParams(location.search).get('id') || 'oscilloscope';
  var app = document.getElementById('simApp');
  if (!app) { console.error('simApp not found'); return; }

  if (DEVICE_ID === 'multimeter' || DEVICE_ID === 'victor-88a' || DEVICE_ID === 'victor-vc8045ii') initMultimeter();
  else if (DEVICE_ID === 'psu' || DEVICE_ID === 'lwdqgs-apr3005' || DEVICE_ID === 'tp1305ec') initPsu();
  else initOscilloscope();

  function initOscilloscope(){
    var VOLTS_STEPS = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
    var TIME_STEPS = [
      0.0002, 0.0005, 0.001,
      0.002,  0.005,  0.01,
      0.02,   0.05,   0.1,
      0.2,    0.5,    1,
      2,      5,      10,
      20,     50,     100,
      200,    500
    ];
    var POS_STEPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    var TRIG_STEPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

    // القيم الأكثر استخداماً في التجارب العملية للمعايرة والقياس
    var COMMON_VOLTS = [0.1, 0.2, 0.5, 1, 2, 5];
    var COMMON_TIME = [0.1, 0.2, 0.5, 1, 2];

    var GUIDE_DATA = {
      'crt-screen': {
        title: 'شاشة CRT (8×10 DIV)',
        tag: 'العرض البصري',
        benefit: 'تُظهر شكل الموجة والزمن والجهد بدقة على شبكة 10 أقسام أفقية × 8 أقسام رأسية.',
        tip: 'كل مربع أفقي يمثل TIME/DIV وكل مربع رأسي يمثل VOLTS/DIV.'
      },
      'INTEN': {
        title: 'مقبض INTENSITY (سطوع الشعاع)',
        tag: 'تحكم CRT',
        benefit: 'يضبط سطوع أثر الشعاع الإلكتروني على الشاشة.',
        tip: 'اخفضه قليلاً عند مراقبة الموجات الثابتة لحماية طبقة الفوسفور.'
      },
      'FOCUS': {
        title: 'مقبض FOCUS (حدّة الشعاع)',
        tag: 'تحكم CRT',
        benefit: 'يركّز الشعاع ليصبح الخط رفيعاً وواضحاً بدون تشتت.',
        tip: 'اضبطه بعد ضبط السطوع للحصول على أدق قراءة للخط.'
      },
      'ROTATION': {
        title: 'مقبض TRACE ROTATION',
        tag: 'تحكم CRT',
        benefit: 'يُحاذي خط المسح الأفقي ليكون موازياً تماماً لخط المنتصف الأفقي.',
        tip: 'يُستخدم عند ملاحظة ميلان طفيف في الخط الأفقي.'
      },
      'VOLTS/DIV': {
        title: 'مفتاح VOLTS/DIV (الحساسية الرأسية)',
        tag: 'القسم الرأسي',
        benefit: 'يحدد مقدار الفولت لكل قسم رأسي (من 5mV حتى 5V).',
        tip: 'اضبطه بحيث تشغل الموجة معظم ارتفاع الشاشة دون قص.'
      },
      'VAR': {
        title: 'مقبض VARIABLE / CAL',
        tag: 'القسم الرأسي',
        benefit: 'يغيّر الكسب الرأسي باستمرار؛ وضع CAL هو الوضع المعايَر للقياس الدقيق.',
        tip: 'أعده دائماً إلى CAL عند أخذ قياسات جهد حقيقية.'
      },
      'POSITION': {
        title: 'مقبض POSITION (الإزاحة الرأسية)',
        tag: 'القسم الرأسي',
        benefit: 'يحرّك أثر القناة لأعلى أو لأسفل على الشاشة.',
        tip: 'مفيد لفصل CH1 عن CH2 في وضع DUAL لمقارنتهما بوضوح.'
      },
      'TIME/DIV': {
        title: 'مفتاح TIME/DIV (القاعدة الزمنية)',
        tag: 'القسم الأفقي',
        benefit: 'يحدد الزمن لكل قسم أفقي من 0.2µs إلى 0.5s.',
        tip: 'لرؤية دورتين أو ثلاث واضحة، اجعل TIME/DIV قريباً من ربع الزمن الدوري.'
      },
      'H-POS': {
        title: 'مقبض HORIZONTAL POSITION',
        tag: 'القسم الأفقي',
        benefit: 'يحرّك الموجة يميناً أو يساراً أفقياً.',
        tip: 'يساعد في وضع حافة صاعدة أو نبضة محددة على خط المنتصف للقياس.'
      },
      'LEVEL': {
        title: 'مقبض TRIGGER LEVEL',
        tag: 'التزامن TRIGGER',
        benefit: 'يحدد مستوى الجهد الذي يبدأ عنده المسح الأفقي لتثبيت الصورة.',
        tip: 'أدره ليتقاطع مع الموجة؛ عند استقرار التزامن يضيء مؤشر TRIG\'D.'
      },
      'bnc-ch1': { title: 'منفذ CH1 (X) BNC', tag: 'مدخل الإشارة', benefit: 'مدخل القناة الأولى (ومحور X في وضع X-Y).', tip: 'انقر للتبديل بين GEN-1 وCAL وفصل الإشارة.' },
      'bnc-ch2': { title: 'منفذ CH2 (Y) BNC', tag: 'مدخل الإشارة', benefit: 'مدخل القناة الثانية (ومحور Y في وضع X-Y).', tip: 'انقر لتوصيل GEN-2 أو CAL أو فصل القناة.' },
      'bnc-ext': { title: 'منفذ EXT TRIG BNC', tag: 'تزامن خارجي', benefit: 'يستقبل إشارة تزامن خارجية عند اختيار SOURCE = EXT.' },
      'bnc-cal': { title: 'مخرج المعايرة CAL (2Vp-p · 1kHz)', tag: 'معايرة الجهاز', benefit: 'يخرج موجة مربعة 2Vpp بتردد 1kHz للتحقق من دقة الجهاز.', tip: 'انقر لتوصيله بـ CH1 واختبار VOLTS/DIV و TIME/DIV.' }
    };

    var state = {
      power: true,
      inspectMode: false,
      siteSkin: false,
      crt: { intensity: 85, focus: 90, rotation: 0 },
      ch1: { voltsDiv: 2, varGain: 1, position: 0, coupling: 'DC', probeSource: 'gen1' },
      ch2: { voltsDiv: 2, varGain: 1, position: -1.5, coupling: 'DC', invert: false, probeSource: 'none' },
      vertical: { mode: 'CH1', dualMode: 'ALT' },
      horizontal: { timeDiv: 0.5, position: 0, mag10: false, xyMode: false },
      trigger: { level: 0, slope: 'rising', mode: 'AUTO', source: 'CH1' },
      gen1: { waveform: 'sine', frequency: 1000, amplitude: 5 },
      gen2: { waveform: 'square', frequency: 1000, amplitude: 3 },
      ext:  { waveform: 'sine', frequency: 1000, amplitude: 4 }
    };

    function fmtV(v){ return v < 1 ? Math.round(v * 1000) + ' mV' : v + ' V'; }
    function fmtT(tMs){
      if (tMs >= 1000) return (tMs / 1000) + ' s';
      if (tMs >= 1) return tMs + ' ms';
      var us = tMs * 1000;
      return us >= 1 ? us + ' µs' : Math.round(us * 1000) + ' ns';
    }
    function fmtFreq(hz){
      if (hz >= 1000000) return (hz / 1000000).toFixed(2) + ' MHz';
      if (hz >= 1000) return (hz / 1000).toFixed(2) + ' kHz';
      return hz + ' Hz';
    }

    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الأوسيلوسكوب — MATRIX MOS-620</h1>' +
        '<p>واجهة خفيفة وسريعة تعمل على كافة الأجهزة مع شرح تفاعلي فوري لكل عنصر</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=oscilloscope" class="' + ((DEVICE_ID==='oscilloscope'||DEVICE_ID==='analog-scope')?'active':'') + '">📈 أوسيلوسكوب (MOS-620)</a>' +
        '<a href="sim.html?id=multimeter" class="' + ((DEVICE_ID==='multimeter'||DEVICE_ID.indexOf('victor')!==-1)?'active':'') + '">🔎 مولتيميتر</a>' +
        '<a href="sim.html?id=psu" class="' + ((DEVICE_ID==='psu'||DEVICE_ID.indexOf('apr')!==-1||DEVICE_ID.indexOf('tp')!==-1)?'active':'') + '">🔋 مصدر قدرة</a>' +
      '</div>' +

      '<div class="sim-ux-bar">' +
        '<div class="sim-ux-group">' +
          '<span class="sim-ux-label">المظهر:</span>' +
          '<button class="ux-pill-btn active" id="skinClassicBtn">ألوان الجهاز الأصلية</button>' +
          '<button class="ux-pill-btn" id="skinSiteBtn">ثيم الموقع</button>' +
        '</div>' +
        '<div class="sim-ux-group">' +
          '<button class="ux-pill-btn" id="inspectToggleBtn">🔍 وضع شرح العناصر (إنفوجرافيك)</button>' +
          '<button class="ux-pill-btn" id="resetScopeBtn">↺ ضبط افتراضي</button>' +
        '</div>' +
      '</div>' +

      '<div class="sim-layout">' +
        '<div class="real-scope" id="realScope">' +
          '<div class="scope-top-bar">' +
            '<div class="scope-brand">MATRIX</div>' +
            '<div class="scope-model">MOS-620 · 20MHz DUAL-TRACE OSCILLOSCOPE</div>' +
          '</div>' +

          '<div class="scope-face">' +
            '<div class="crt-column">' +
              '<div class="scope-screen-wrap" data-guide="crt-screen">' +
                '<div class="scope-screen" id="scopeScreen">' +
                  '<canvas id="scopeCanvas" width="900" height="720"></canvas>' +
                  '<div class="scope-readout">' +
                    '<span id="rMode">CH1 · DC</span>' +
                    '<span id="rVert">CH1: 2 V/div</span>' +
                    '<span id="rHoriz">0.5 ms/div</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="scope-section">' +
                '<div class="section-title"><span class="section-title-left">CRT DISPLAY</span></div>' +
                '<div class="knobs-row" id="crtKnobs"></div>' +
              '</div>' +
            '</div>' +

            '<div class="scope-panel">' +
              '<div class="scope-section">' +
                '<div class="section-title">' +
                  '<span class="section-title-left">VERTICAL</span>' +
                  '<span class="trig-led" id="trigLed">TRIG\'D</span>' +
                '</div>' +
                '<div class="vertical-grid">' +
                  '<div class="channel-block">' +
                    '<div class="channel-label"><span>CH 1 (X)</span><span id="ch1SrcBadge">GEN-1</span></div>' +
                    '<div class="knobs-row" id="ch1Knobs"></div>' +
                    '<div class="ctrl-toolbar" id="ch1CouplingBar"></div>' +
                  '</div>' +
                  '<div class="channel-block">' +
                    '<div class="channel-label"><span>CH 2 (Y)</span><span id="ch2SrcBadge">OPEN</span></div>' +
                    '<div class="knobs-row" id="ch2Knobs"></div>' +
                    '<div class="ctrl-toolbar" id="ch2CouplingBar"></div>' +
                  '</div>' +
                '</div>' +
                '<div class="ctrl-toolbar" id="vertModeBar"><span class="ctrl-group-label">MODE:</span></div>' +
              '</div>' +

              '<div class="scope-section">' +
                '<div class="section-title"><span class="section-title-left">HORIZONTAL</span></div>' +
                '<div class="knobs-row" id="horizKnobs"></div>' +
                '<div class="ctrl-toolbar" id="horizModeBar"><span class="ctrl-group-label">SWEEP:</span></div>' +
              '</div>' +

              '<div class="scope-section">' +
                '<div class="section-title"><span class="section-title-left">TRIGGER</span></div>' +
                '<div class="knobs-row" id="trigKnobs"></div>' +
                '<div class="ctrl-toolbar" id="trigModeBar"><span class="ctrl-group-label">MODE:</span></div>' +
                '<div class="ctrl-toolbar" id="trigSourceBar"><span class="ctrl-group-label">SOURCE:</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="scope-bottom">' +
            '<div class="power-group">' +
              '<button class="power-switch" id="powerBtn"><span>⏻ POWER</span></button>' +
              '<span class="power-led" id="powerLed"></span>' +
            '</div>' +
            '<div class="bnc-cluster">' +
              '<div class="bnc-unit active-probe" data-bnc="ch1" data-guide="bnc-ch1"><div class="bnc-connector"></div><div class="bnc-label">CH1 (X)</div></div>' +
              '<div class="bnc-unit" data-bnc="ch2" data-guide="bnc-ch2"><div class="bnc-connector"></div><div class="bnc-label">CH2 (Y)</div></div>' +
              '<div class="bnc-unit" data-bnc="ext" data-guide="bnc-ext"><div class="bnc-connector"></div><div class="bnc-label">EXT TRIG</div></div>' +
              '<div class="bnc-unit" data-bnc="cal" data-guide="bnc-cal"><div class="bnc-connector"></div><div class="bnc-label">CAL 2V 1kHz</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="signal-source">' +
          '<div class="ss-title"><span>🔌 مصادر الإشارة (GEN-1 / GEN-2)</span></div>' +
          '<div class="ss-grid-channels">' +
            '<div class="ss-ch-card">' +
              '<div class="ss-ch-header"><span>مولّد 1</span><span id="gen1Status" style="color:#00ff88">CH1</span></div>' +
              '<div class="ss-controls">' +
                '<div class="ss-group"><label>الموجة</label><div class="ss-wave-btns">' +
                  '<button class="ss-wave-btn active" data-gen="1" data-w="sine">∿</button>' +
                  '<button class="ss-wave-btn" data-gen="1" data-w="square">⊓</button>' +
                  '<button class="ss-wave-btn" data-gen="1" data-w="triangle">△</button>' +
                '</div></div>' +
                '<div class="ss-group"><label>التردد</label><input type="range" id="g1Freq" min="100" max="5000" step="100" value="1000"><span id="g1FreqVal">1.00 kHz</span></div>' +
                '<div class="ss-group"><label>السعة</label><input type="range" id="g1Amp" min="0.5" max="10" step="0.5" value="5"><span id="g1AmpVal">5.0 Vpp</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="ss-ch-card">' +
              '<div class="ss-ch-header"><span>مولّد 2</span><span id="gen2Status" style="color:#f2d492">غير موصل</span></div>' +
              '<div class="ss-controls">' +
                '<div class="ss-group"><label>الموجة</label><div class="ss-wave-btns">' +
                  '<button class="ss-wave-btn active" data-gen="2" data-w="square">⊓</button>' +
                  '<button class="ss-wave-btn" data-gen="2" data-w="sine">∿</button>' +
                  '<button class="ss-wave-btn" data-gen="2" data-w="triangle">△</button>' +
                '</div></div>' +
                '<div class="ss-group"><label>التردد</label><input type="range" id="g2Freq" min="100" max="5000" step="100" value="1000"><span id="g2FreqVal">1.00 kHz</span></div>' +
                '<div class="ss-group"><label>السعة</label><input type="range" id="g2Amp" min="0.5" max="10" step="0.5" value="3"><span id="g2AmpVal">3.0 Vpp</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="element-infographic" id="elementInfographic" role="dialog" aria-live="polite">' +
        '<div class="ei-top">' +
          '<div><span class="ei-title" id="eiTitle"></span> <span class="ei-badge" id="eiBadge"></span></div>' +
          '<button class="ei-close" id="eiClose" aria-label="إغلاق">✕</button>' +
        '</div>' +
        '<div class="ei-points">' +
          '<div class="ei-box"><b>المزايا والوظيفة</b><span id="eiBenefit"></span></div>' +
          '<div class="ei-box"><b>نصيحة عملية</b><span id="eiTip"></span></div>' +
        '</div>' +
      '</div>';

    var infoBox = document.getElementById('elementInfographic');
    function showGuide(key){
      var d = GUIDE_DATA[key];
      if (!d) return;
      document.getElementById('eiTitle').textContent = d.title;
      document.getElementById('eiBadge').textContent = d.tag;
      document.getElementById('eiBenefit').textContent = d.benefit;
      document.getElementById('eiTip').textContent = d.tip || 'اضبطه وراقب أثره المباشر على الشاشة.';
      infoBox.classList.add('open');
    }
    document.getElementById('eiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });

    // إغلاق أي منسدلة أو إنفوجرافيك عند النقر بالخارج
    document.addEventListener('click', function(e){
      if (!e.target.closest('.value-picker-popup') && !e.target.closest('.knob') && !e.target.closest('.knob-value')){
        var openPopups = document.querySelectorAll('.value-picker-popup');
        openPopups.forEach(function(p){ p.remove(); });
      }
    });

    app.addEventListener('click', function(e){
      var gEl = e.target.closest('[data-guide]');
      if (!gEl) return;
      if (state.inspectMode || gEl.dataset.guide === 'crt-screen'){
        showGuide(gEl.dataset.guide);
        if (state.inspectMode){ e.stopPropagation(); e.preventDefault(); }
      }
    }, true);

    function buildKnob(container, cfg){
      var idx = cfg.initial;
      var wrap = document.createElement('div');
      wrap.className = 'knob-wrap';
      wrap.setAttribute('data-guide', cfg.guideKey || cfg.name);
      wrap.innerHTML =
        '<div class="knob' + (cfg.small ? ' small' : '') + '" tabindex="0" role="slider" aria-label="' + cfg.name + '">' +
          '<div class="knob-pointer"></div><div class="knob-center"></div>' +
        '</div>' +
        '<div class="knob-label">' + cfg.name + '</div>' +
        '<div class="knob-value"></div>';
      container.appendChild(wrap);

      var knob = wrap.querySelector('.knob');
      var valEl = wrap.querySelector('.knob-value');

      function updateVisual(){
        var pct = cfg.steps.length > 1 ? idx / (cfg.steps.length - 1) : 0;
        knob.style.transform = 'rotate(' + (-135 + pct * 270) + 'deg)';
        valEl.textContent = cfg.format(cfg.steps[idx]);
      }
      function setIdx(i, silent){
        idx = Math.max(0, Math.min(cfg.steps.length - 1, i));
        updateVisual();
        if (!silent) cfg.onChange(cfg.steps[idx]);
      }

      // إظهار نافذة الاختيار اليدوي المنسدلة (Dropdown / Popup)
      function showManualPicker(targetEl){
        var old = document.querySelectorAll('.value-picker-popup');
        old.forEach(function(p){ p.remove(); });

        var pop = document.createElement('div');
        pop.className = 'value-picker-popup';

        // تصنيف القيم الأكثر استخداماً في التجارب
        var commonValues = [];
        var allValues = [];
        cfg.steps.forEach(function(val, sIdx){
          var isCommon = false;
          if (cfg.name === 'VOLTS/DIV' && COMMON_VOLTS.indexOf(val) !== -1) isCommon = true;
          if (cfg.name === 'TIME/DIV' && COMMON_TIME.indexOf(val) !== -1) isCommon = true;

          var itemObj = { val: val, sIdx: sIdx, label: cfg.format(val), isCommon: isCommon };
          if (isCommon) commonValues.push(itemObj);
          allValues.push(itemObj);
        });

        var html = '';
        if (commonValues.length > 0){
          html += '<div class="vpp-section-title">الأكثر استخداماً (تجارب)</div>';
          commonValues.forEach(function(item){
            html += '<div class="vpp-item" data-idx="' + item.sIdx + '">' + item.label + ' <span class="vpp-tag">شائع</span></div>';
          });
          html += '<div class="vpp-section-title">كل التدريجات</div>';
        }

        allValues.forEach(function(item){
          var activeClass = item.sIdx === idx ? ' active' : '';
          html += '<div class="vpp-item' + activeClass + '" data-idx="' + item.sIdx + '">' + item.label + '</div>';
        });

        pop.innerHTML = html;
        wrap.appendChild(pop);

        pop.querySelectorAll('.vpp-item').forEach(function(item){
          item.addEventListener('click', function(e){
            e.stopPropagation();
            setIdx(parseInt(item.dataset.idx, 10));
            pop.remove();
          });
        });
      }

      knob.addEventListener('click', function(e){
        if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; }
        e.stopPropagation();
        showManualPicker(knob);
      });

      valEl.addEventListener('click', function(e){
        if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; }
        e.stopPropagation();
        showManualPicker(valEl);
      });

      var startY = 0, startIdx = 0, dragging = false;
      knob.addEventListener('pointerdown', function(e){
        if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; }
        dragging = true; knob._dragged = false; startY = e.clientY; startIdx = idx;
        knob.setPointerCapture(e.pointerId); knob.classList.add('grabbing'); e.preventDefault();
      });
      knob.addEventListener('pointermove', function(e){
        if (!dragging) return;
        var dy = startY - e.clientY;
        if (Math.abs(dy) > 6) knob._dragged = true;
        var stepDelta = Math.round(dy / 26);
        var newIdx = Math.max(0, Math.min(cfg.steps.length - 1, startIdx + stepDelta));
        if (newIdx !== idx) setIdx(newIdx);
      });
      knob.addEventListener('pointerup', function(){ dragging = false; knob.classList.remove('grabbing'); setTimeout(function(){ knob._dragged = false; }, 15); });
      knob.addEventListener('pointercancel', function(){ dragging = false; knob.classList.remove('grabbing'); });

      updateVisual();
      return { setIdx: setIdx };
    }

    var crtRow = document.getElementById('crtKnobs');
    var kInten = buildKnob(crtRow, { name: 'INTEN', guideKey: 'INTEN', small: true, steps: [25, 45, 65, 85, 100], format: function(v){ return v + '%'; }, initial: 3, onChange: function(v){ state.crt.intensity = v; render(); } });
    var kFocus = buildKnob(crtRow, { name: 'FOCUS', guideKey: 'FOCUS', small: true, steps: [35, 55, 75, 90, 100], format: function(v){ return v + '%'; }, initial: 3, onChange: function(v){ state.crt.focus = v; render(); } });
    var kRot   = buildKnob(crtRow, { name: 'ROTATE', guideKey: 'ROTATION', small: true, steps: [-3, -1.5, 0, 1.5, 3], format: function(v){ return (v > 0 ? '+' : '') + v + '°'; }, initial: 2, onChange: function(v){ state.crt.rotation = v; render(); } });

    var ch1Knobs = document.getElementById('ch1Knobs');
    var kV1 = buildKnob(ch1Knobs, { name: 'VOLTS/DIV', guideKey: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 7, onChange: function(v){ state.ch1.voltsDiv = v; render(); } });
    var kVar1 = buildKnob(ch1Knobs, { name: 'VAR', guideKey: 'VAR', small: true, steps: [0.4, 0.6, 0.8, 1.0], format: function(v){ return v === 1 ? 'CAL' : Math.round(v * 100) + '%'; }, initial: 3, onChange: function(v){ state.ch1.varGain = v; render(); } });
    var kP1 = buildKnob(ch1Knobs, { name: 'POSITION', guideKey: 'POSITION', steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 4, onChange: function(v){ state.ch1.position = v; render(); } });

    var ch2Knobs = document.getElementById('ch2Knobs');
    var kV2 = buildKnob(ch2Knobs, { name: 'VOLTS/DIV', guideKey: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 7, onChange: function(v){ state.ch2.voltsDiv = v; render(); } });
    var kVar2 = buildKnob(ch2Knobs, { name: 'VAR', guideKey: 'VAR', small: true, steps: [0.4, 0.6, 0.8, 1.0], format: function(v){ return v === 1 ? 'CAL' : Math.round(v * 100) + '%'; }, initial: 3, onChange: function(v){ state.ch2.varGain = v; render(); } });
    var kP2 = buildKnob(ch2Knobs, { name: 'POSITION', guideKey: 'POSITION', steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 2, onChange: function(v){ state.ch2.position = v; render(); } });

    function setupCouplingBar(containerId, chKey, includeInv){
      var bar = document.getElementById(containerId);
      ['AC', 'GND', 'DC'].forEach(function(mode){
        var btn = document.createElement('button');
        btn.className = 'switch-btn' + (state[chKey].coupling === mode ? ' active' : '');
        btn.textContent = mode;
        btn.addEventListener('click', function(){
          if (state.inspectMode){ showGuide(chKey === 'ch1' ? 'VOLTS/DIV' : 'VOLTS/DIV'); return; }
          state[chKey].coupling = mode;
          bar.querySelectorAll('.switch-btn').forEach(function(b){
            if (['AC','GND','DC'].indexOf(b.textContent) !== -1) b.classList.toggle('active', b.textContent === mode);
          });
          render();
        });
        bar.appendChild(btn);
      });
      if (includeInv){
        var invBtn = document.createElement('button');
        invBtn.className = 'switch-btn';
        invBtn.textContent = 'CH2 INV';
        invBtn.addEventListener('click', function(){
          if (state.inspectMode){ showGuide('VOLTS/DIV'); return; }
          state.ch2.invert = !state.ch2.invert;
          invBtn.classList.toggle('active', state.ch2.invert);
          render();
        });
        bar.appendChild(invBtn);
      }
    }
    setupCouplingBar('ch1CouplingBar', 'ch1', false);
    setupCouplingBar('ch2CouplingBar', 'ch2', true);

    var vertModeBar = document.getElementById('vertModeBar');
    ['CH1', 'CH2', 'DUAL', 'ADD'].forEach(function(m){
      var btn = document.createElement('button');
      btn.className = 'switch-btn' + (state.vertical.mode === m ? ' active' : '');
      btn.textContent = m;
      btn.addEventListener('click', function(){
        if (state.inspectMode){ showGuide('VOLTS/DIV'); return; }
        state.vertical.mode = m;
        vertModeBar.querySelectorAll('.switch-btn').forEach(function(b){
          if (['CH1','CH2','DUAL','ADD'].indexOf(b.textContent) !== -1) b.classList.toggle('active', b.textContent === m);
        });
        render();
      });
      vertModeBar.appendChild(btn);
    });
    var dualToggle = document.createElement('button');
    dualToggle.className = 'switch-btn';
    dualToggle.textContent = 'ALT';
    dualToggle.addEventListener('click', function(){
      if (state.inspectMode){ showGuide('VOLTS/DIV'); return; }
      state.vertical.dualMode = state.vertical.dualMode === 'ALT' ? 'CHOP' : 'ALT';
      dualToggle.textContent = state.vertical.dualMode;
      dualToggle.classList.toggle('active', state.vertical.dualMode === 'CHOP');
      render();
    });
    vertModeBar.appendChild(dualToggle);

    var horizKnobs = document.getElementById('horizKnobs');
    var kT = buildKnob(horizKnobs, { name: 'TIME/DIV', guideKey: 'TIME/DIV', steps: TIME_STEPS, format: fmtT, initial: 10, onChange: function(v){ state.horizontal.timeDiv = v; render(); } });
    var kHP = buildKnob(horizKnobs, { name: 'H-POS', guideKey: 'H-POS', small: true, steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 4, onChange: function(v){ state.horizontal.position = v; render(); } });

    var horizModeBar = document.getElementById('horizModeBar');
    var magBtn = document.createElement('button');
    magBtn.className = 'switch-btn';
    magBtn.textContent = '×10 MAG';
    magBtn.addEventListener('click', function(){
      if (state.inspectMode){ showGuide('TIME/DIV'); return; }
      state.horizontal.mag10 = !state.horizontal.mag10; magBtn.classList.toggle('active', state.horizontal.mag10); render();
    });
    var xyBtn = document.createElement('button');
    xyBtn.className = 'switch-btn';
    xyBtn.textContent = 'X-Y';
    xyBtn.addEventListener('click', function(){
      if (state.inspectMode){ showGuide('TIME/DIV'); return; }
      state.horizontal.xyMode = !state.horizontal.xyMode; xyBtn.classList.toggle('active', state.horizontal.xyMode); render();
    });
    horizModeBar.appendChild(magBtn);
    horizModeBar.appendChild(xyBtn);

    var trigKnobs = document.getElementById('trigKnobs');
    var kTr = buildKnob(trigKnobs, { name: 'LEVEL', guideKey: 'LEVEL', steps: TRIG_STEPS, format: function(v){ return v === 0 ? '0 div' : (v > 0 ? '+' : '') + v + ' div'; }, initial: 4, onChange: function(v){ state.trigger.level = v; render(); } });
    var slopeBtn = document.createElement('button');
    slopeBtn.className = 'switch-btn active';
    slopeBtn.textContent = 'SLOPE: +';
    slopeBtn.style.marginTop = '12px';
    slopeBtn.addEventListener('click', function(){
      if (state.inspectMode){ showGuide('LEVEL'); return; }
      state.trigger.slope = state.trigger.slope === 'rising' ? 'falling' : 'rising'; slopeBtn.textContent = state.trigger.slope === 'rising' ? 'SLOPE: +' : 'SLOPE: -'; render();
    });
    trigKnobs.appendChild(slopeBtn);

    var trigModeBar = document.getElementById('trigModeBar');
    ['AUTO', 'NORM', 'TV-V', 'TV-H'].forEach(function(tm){
      var b = document.createElement('button');
      b.className = 'switch-btn' + (state.trigger.mode === tm ? ' active' : '');
      b.textContent = tm;
      b.addEventListener('click', function(){
        if (state.inspectMode){ showGuide('LEVEL'); return; }
        state.trigger.mode = tm; trigModeBar.querySelectorAll('.switch-btn').forEach(function(el){ el.classList.toggle('active', el.textContent === tm); }); render();
      });
      trigModeBar.appendChild(b);
    });

    var trigSourceBar = document.getElementById('trigSourceBar');
    ['CH1', 'CH2', 'LINE', 'EXT'].forEach(function(ts){
      var b = document.createElement('button');
      b.className = 'switch-btn' + (state.trigger.source === ts ? ' active' : '');
      b.textContent = ts;
      b.addEventListener('click', function(){
        if (state.inspectMode){ showGuide('LEVEL'); return; }
        state.trigger.source = ts; trigSourceBar.querySelectorAll('.switch-btn').forEach(function(el){ el.classList.toggle('active', el.textContent === ts); }); render();
      });
      trigSourceBar.appendChild(b);
    });

    document.querySelectorAll('.ss-wave-btn').forEach(function(btn){
      btn.addEventListener('click', function(){
        var g = btn.dataset.gen === '2' ? 'gen2' : 'gen1';
        document.querySelectorAll('.ss-wave-btn[data-gen="' + btn.dataset.gen + '"]').forEach(function(b){ b.classList.remove('active'); });
        btn.classList.add('active');
        state[g].waveform = btn.dataset.w;
        render();
      });
    });
    document.getElementById('g1Freq').addEventListener('input', function(e){ state.gen1.frequency = parseInt(e.target.value, 10); document.getElementById('g1FreqVal').textContent = fmtFreq(state.gen1.frequency); render(); });
    document.getElementById('g1Amp').addEventListener('input', function(e){ state.gen1.amplitude = parseFloat(e.target.value); document.getElementById('g1AmpVal').textContent = state.gen1.amplitude.toFixed(1) + ' Vpp'; render(); });
    document.getElementById('g2Freq').addEventListener('input', function(e){ state.gen2.frequency = parseInt(e.target.value, 10); document.getElementById('g2FreqVal').textContent = fmtFreq(state.gen2.frequency); render(); });
    document.getElementById('g2Amp').addEventListener('input', function(e){ state.gen2.amplitude = parseFloat(e.target.value); document.getElementById('g2AmpVal').textContent = state.gen2.amplitude.toFixed(1) + ' Vpp'; render(); });

    document.getElementById('powerBtn').addEventListener('click', function(e){
      if (state.inspectMode){ showGuide('crt-screen'); return; }
      state.power = !state.power;
      e.currentTarget.classList.toggle('off', !state.power);
      render();
    });

    document.querySelectorAll('.bnc-unit').forEach(function(u){
      u.addEventListener('click', function(){
        if (state.inspectMode){ showGuide(u.dataset.guide); return; }
        var which = u.dataset.bnc;
        if (which === 'ch1'){
          var cycle1 = ['gen1', 'cal', 'none'];
          state.ch1.probeSource = cycle1[(cycle1.indexOf(state.ch1.probeSource) + 1) % cycle1.length];
        } else if (which === 'ch2'){
          var cycle2 = ['none', 'gen2', 'cal'];
          state.ch2.probeSource = cycle2[(cycle2.indexOf(state.ch2.probeSource) + 1) % cycle2.length];
          if (state.ch2.probeSource !== 'none' && state.vertical.mode === 'CH1') state.vertical.mode = 'DUAL';
        } else if (which === 'cal'){
          state.ch1.probeSource = 'cal';
        }
        render();
      });
    });

    var scopeEl = document.getElementById('realScope');
    var skinClassicBtn = document.getElementById('skinClassicBtn');
    var skinSiteBtn = document.getElementById('skinSiteBtn');
    skinClassicBtn.addEventListener('click', function(){
      state.siteSkin = false; scopeEl.classList.remove('site-skin');
      skinClassicBtn.classList.add('active'); skinSiteBtn.classList.remove('active');
    });
    skinSiteBtn.addEventListener('click', function(){
      state.siteSkin = true; scopeEl.classList.add('site-skin');
      skinSiteBtn.classList.add('active'); skinClassicBtn.classList.remove('active');
    });

    var inspectBtn = document.getElementById('inspectToggleBtn');
    inspectBtn.addEventListener('click', function(){
      state.inspectMode = !state.inspectMode;
      inspectBtn.classList.toggle('active', state.inspectMode);
      scopeEl.classList.toggle('inspect-mode', state.inspectMode);
      if (!state.inspectMode) infoBox.classList.remove('open');
    });

    document.getElementById('resetScopeBtn').addEventListener('click', function(){
      state.ch1.voltsDiv = 2; state.ch1.varGain = 1; state.ch1.position = 0; state.ch1.coupling = 'DC'; state.ch1.probeSource = 'gen1';
      state.ch2.voltsDiv = 2; state.ch2.varGain = 1; state.ch2.position = -1.5; state.ch2.coupling = 'DC'; state.ch2.invert = false; state.ch2.probeSource = 'none';
      state.vertical.mode = 'CH1'; state.vertical.dualMode = 'ALT';
      state.horizontal.timeDiv = 0.5; state.horizontal.position = 0; state.horizontal.mag10 = false; state.horizontal.xyMode = false;
      state.trigger.level = 0; state.trigger.slope = 'rising'; state.trigger.mode = 'AUTO'; state.trigger.source = 'CH1';
      kInten.setIdx(3, true); kFocus.setIdx(3, true); kRot.setIdx(2, true);
      kV1.setIdx(7, true); kVar1.setIdx(3, true); kP1.setIdx(4, true);
      kV2.setIdx(7, true); kVar2.setIdx(3, true); kP2.setIdx(2, true);
      kT.setIdx(10, true); kHP.setIdx(4, true); kTr.setIdx(4, true);
      render();
    });

    function sampleSource(srcType, tSec){
      if (srcType === 'none') return 0;
      if (srcType === 'cal') return ((tSec * 1000) % 1) < 0.5 ? 1.0 : -1.0;
      var g = srcType === 'gen2' ? state.gen2 : (srcType === 'ext' ? state.ext : state.gen1);
      var phase = (tSec * g.frequency) % 1;
      if (phase < 0) phase += 1;
      var norm = g.waveform === 'sine' ? Math.sin(phase * 2 * Math.PI)
        : (g.waveform === 'square' ? (phase < 0.5 ? 1 : -1)
        : (phase < 0.25 ? phase * 4 : (phase < 0.75 ? 2 - phase * 4 : phase * 4 - 4)));
      return norm * (g.amplitude / 2);
    }
    function evalChannelVolts(chCfg, tSec){
      if (chCfg.coupling === 'GND') return 0;
      var v = sampleSource(chCfg.probeSource, tSec);
      if (chCfg === state.ch2 && state.ch2.invert) v = -v;
      return v;
    }

    var canvas = document.getElementById('scopeCanvas');
    var ctx = canvas.getContext('2d');
    var screenEl = document.getElementById('scopeScreen');
    var trigLed = document.getElementById('trigLed');

    function drawScope(){
      var W = canvas.width, H = canvas.height;
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (!state.power){
        ctx.fillStyle = '#020805'; ctx.fillRect(0, 0, W, H);
        trigLed.classList.remove('locked'); ctx.restore(); return;
      }

      var intenFactor = state.crt.intensity / 100;
      ctx.fillStyle = '#071811'; ctx.fillRect(0, 0, W, H);

      ctx.translate(W / 2, H / 2);
      ctx.rotate((state.crt.rotation * Math.PI) / 180);
      ctx.translate(-W / 2, -H / 2);

      var DIV_X = 10, DIV_Y = 8, pxX = W / DIV_X, pxY = H / DIV_Y;
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.14)'; ctx.lineWidth = 1;
      for (var i = 1; i < DIV_X; i++){ ctx.beginPath(); ctx.moveTo(i * pxX, 0); ctx.lineTo(i * pxX, H); ctx.stroke(); }
      for (var j = 1; j < DIV_Y; j++){ ctx.beginPath(); ctx.moveTo(0, j * pxY); ctx.lineTo(W, j * pxY); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.35)';
      ctx.beginPath(); ctx.moveTo(W/2, 0); ctx.lineTo(W/2, H); ctx.moveTo(0, H/2); ctx.lineTo(W, H/2); ctx.stroke();

      if (state.horizontal.xyMode){
        trigLed.classList.remove('locked');
        var pxVX = pxX / (state.ch1.voltsDiv * state.ch1.varGain);
        var pxVY = pxY / (state.ch2.voltsDiv * state.ch2.varGain);
        var cx = W / 2 + state.horizontal.position * pxX;
        var cy = H / 2 - state.ch2.position * pxY;
        ctx.strokeStyle = 'rgba(0,255,136,' + (0.92 * intenFactor) + ')'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (var k = 0; k <= 800; k++){
          var tXY = (k / 800) * 0.02;
          var xPos = cx + evalChannelVolts(state.ch1, tXY) * pxVX;
          var yPos = cy - evalChannelVolts(state.ch2, tXY) * pxVY;
          if (k === 0) ctx.moveTo(xPos, yPos); else ctx.lineTo(xPos, yPos);
        }
        ctx.stroke(); ctx.restore(); return;
      }

      var trigCh = state.trigger.source === 'CH2' ? state.ch2 : state.ch1;
      var trigVolts = state.trigger.level * (trigCh.voltsDiv * trigCh.varGain);
      var activeGen = state.trigger.source === 'CH2' ? state.gen2 : (state.trigger.source === 'EXT' ? state.ext : state.gen1);
      var peakVolts = trigCh.probeSource === 'cal' ? 1 : activeGen.amplitude / 2;
      var trigOk = Math.abs(trigVolts) <= peakVolts * 1.05;

      var t0Sec = 0.00037;
      if (state.trigger.mode === 'NORM' && !trigOk){ trigLed.classList.remove('locked'); ctx.restore(); return; }
      if (trigOk){
        trigLed.classList.add('locked');
        var period = 1 / Math.max(1, trigCh.probeSource === 'cal' ? 1000 : activeGen.frequency);
        for (var s = 0; s < 200; s++){
          var ta = (s / 200) * period, tb = ((s + 1) / 200) * period;
          var va = sampleSource(trigCh.probeSource, ta), vb = sampleSource(trigCh.probeSource, tb);
          if ((state.trigger.slope === 'rising' && va <= trigVolts && vb >= trigVolts) ||
              (state.trigger.slope === 'falling' && va >= trigVolts && vb <= trigVolts)){ t0Sec = ta; break; }
        }
      } else { trigLed.classList.remove('locked'); }

      var effTMs = state.horizontal.mag10 ? (state.horizontal.timeDiv / 10) : state.horizontal.timeDiv;
      var totalTimeSec = (effTMs * DIV_X) / 1000;
      var hOffsetSec = -state.horizontal.position * (effTMs / 1000);

      function plotTrace(fnV, vDiv, vGain, posDiv, rgb){
        var pxPerV = pxY / (vDiv * vGain);
        var baseY = H / 2 - posDiv * pxY;
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.95 * intenFactor) + ')';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (var px = 0; px <= W; px += 2){
          var y = baseY - fnV(t0Sec + hOffsetSec + (px / W) * totalTimeSec) * pxPerV;
          if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
        }
        ctx.stroke();
      }

      if (state.vertical.mode === 'CH1' || state.vertical.mode === 'DUAL'){
        plotTrace(function(t){ return evalChannelVolts(state.ch1, t); }, state.ch1.voltsDiv, state.ch1.varGain, state.ch1.position, '0,255,136');
      }
      if (state.vertical.mode === 'CH2' || state.vertical.mode === 'DUAL'){
        plotTrace(function(t){ return evalChannelVolts(state.ch2, t); }, state.ch2.voltsDiv, state.ch2.varGain, state.ch2.position, '86,204,242');
      }
      if (state.vertical.mode === 'ADD'){
        plotTrace(function(t){ return evalChannelVolts(state.ch1, t) + evalChannelVolts(state.ch2, t); }, state.ch1.voltsDiv, state.ch1.varGain, state.ch1.position, '242,212,146');
      }
      ctx.restore();
    }

    function updateReadouts(){
      document.getElementById('ch1SrcBadge').textContent = state.ch1.probeSource.toUpperCase();
      document.getElementById('ch2SrcBadge').textContent = state.ch2.probeSource.toUpperCase();
      document.getElementById('gen1Status').textContent = state.ch1.probeSource === 'gen1' ? 'متصل بـ CH1' : 'غير موصل';
      document.getElementById('gen2Status').textContent = state.ch2.probeSource === 'gen2' ? 'متصل بـ CH2' : 'غير موصل';
      document.querySelectorAll('.bnc-unit').forEach(function(u){
        var b = u.dataset.bnc;
        u.classList.toggle('active-probe', (b === 'ch1' && state.ch1.probeSource !== 'none') || (b === 'ch2' && state.ch2.probeSource !== 'none') || b === 'ext');
      });
      document.getElementById('rMode').textContent = state.horizontal.xyMode ? 'X-Y' : (state.vertical.mode + ' · ' + state.ch1.coupling);
      document.getElementById('rVert').textContent = 'CH1: ' + fmtV(state.ch1.voltsDiv * state.ch1.varGain) + '/div';
      var effT = state.horizontal.mag10 ? (state.horizontal.timeDiv / 10) : state.horizontal.timeDiv;
      document.getElementById('rHoriz').textContent = fmtT(effT) + '/div';
    }

    function render(){
      screenEl.classList.toggle('off', !state.power);
      drawScope();
      updateReadouts();
    }
    render();
  }

  function initMultimeter(){
    app.innerHTML = '<div class="sim-header"><h1>🧪 مختبر المولتيميتر</h1><p>قريباً — قياسات حقيقية مع مقابض تفاعلية</p></div><div class="sim-device-picker"><a href="sim.html?id=oscilloscope">📈 أوسيلوسكوب (MOS-620)</a><a href="sim.html?id=multimeter" class="active">🔎 مولتيميتر</a><a href="sim.html?id=psu">🔋 مصدر قدرة</a></div><div class="sim-layout"><div class="real-scope" style="padding:50px 24px;text-align:center"><h3 style="color:#f2d492;font-size:18px;margin-bottom:8px">🚧 قيد التطوير</h3><p style="color:#b8b08d;font-size:14px">وحدة المولتيميتر قيد الإعداد.</p></div></div>';
  }
  function initPsu(){
    app.innerHTML = '<div class="sim-header"><h1>🧪 مختبر مصدر القدرة</h1><p>قريباً — جهد وتيار وشاشة LED وحمل افتراضي</p></div><div class="sim-device-picker"><a href="sim.html?id=oscilloscope">📈 أوسيلوسكوب (MOS-620)</a><a href="sim.html?id=multimeter">🔎 مولتيميتر</a><a href="sim.html?id=psu" class="active">🔋 مصدر قدرة</a></div><div class="sim-layout"><div class="real-scope" style="padding:50px 24px;text-align:center"><h3 style="color:#f2d492;font-size:18px;margin-bottom:8px">🚧 قيد التطوير</h3><p style="color:#b8b08d;font-size:14px">وحدة مصدر القدرة قيد الإعداد.</p></div></div>';
  }
})();
