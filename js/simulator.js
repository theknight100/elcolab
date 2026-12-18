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
      ch2: { voltsDiv: 2, varGain: 1, position: -2, coupling: 'DC', invert: false, probeSource: 'none' },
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
        '<a href="sim.html?id=analog-scope" class="' + ((DEVICE_ID==='oscilloscope'||DEVICE_ID==='analog-scope')?'active':'') + '">📈 أوسيلوسكوب (MOS-620)</a>' +
        '<a href="sim.html?id=victor-88a" class="' + ((DEVICE_ID==='multimeter'||DEVICE_ID.indexOf('victor')!==-1)?'active':'') + '">🔎 أفوميتر</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005" class="' + ((DEVICE_ID==='psu'||DEVICE_ID.indexOf('apr')!==-1||DEVICE_ID.indexOf('tp')!==-1)?'active':'') + '">🔋 باور سبلاي</a>' +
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
          '<span class="device-screw tl"></span>' +
          '<span class="device-screw tr"></span>' +
          '<span class="device-screw bl"></span>' +
          '<span class="device-screw br"></span>' +
          '<div class="scope-top-bar">' +
            '<div class="scope-brand">MATRIX</div>' +
            '<div class="scope-model">MOS-620 · 20MHz DUAL-TRACE OSCILLOSCOPE</div>' +
            '<div class="device-serial scope">SN MOS620-2024-0421</div>' +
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
    var kV1 = buildKnob(ch1Knobs, { name: 'VOLTS/DIV', guideKey: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 8, onChange: function(v){ state.ch1.voltsDiv = v; render(); } });
    var kVar1 = buildKnob(ch1Knobs, { name: 'VAR', guideKey: 'VAR', small: true, steps: [0.4, 0.6, 0.8, 1.0], format: function(v){ return v === 1 ? 'CAL' : Math.round(v * 100) + '%'; }, initial: 3, onChange: function(v){ state.ch1.varGain = v; render(); } });
    var kP1 = buildKnob(ch1Knobs, { name: 'POSITION', guideKey: 'POSITION', steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 4, onChange: function(v){ state.ch1.position = v; render(); } });

    var ch2Knobs = document.getElementById('ch2Knobs');
    var kV2 = buildKnob(ch2Knobs, { name: 'VOLTS/DIV', guideKey: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 8, onChange: function(v){ state.ch2.voltsDiv = v; render(); } });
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
      state.ch2.voltsDiv = 2; state.ch2.varGain = 1; state.ch2.position = -2; state.ch2.coupling = 'DC'; state.ch2.invert = false; state.ch2.probeSource = 'none';
      state.vertical.mode = 'CH1'; state.vertical.dualMode = 'ALT';
      state.horizontal.timeDiv = 0.5; state.horizontal.position = 0; state.horizontal.mag10 = false; state.horizontal.xyMode = false;
      state.trigger.level = 0; state.trigger.slope = 'rising'; state.trigger.mode = 'AUTO'; state.trigger.source = 'CH1';
      kInten.setIdx(3, true); kFocus.setIdx(3, true); kRot.setIdx(2, true);
      kV1.setIdx(8, true); kVar1.setIdx(3, true); kP1.setIdx(4, true);
      kV2.setIdx(8, true); kVar2.setIdx(3, true); kP2.setIdx(2, true);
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
        u.classList.toggle('active-probe', (b === 'ch1' && state.ch1.probeSource !== 'none') || (b === 'ch2' && state.ch2.probeSource !== 'none') || (b === 'ext' && state.trigger.source === 'EXT'));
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
  'use strict';

  // ===== VC8045-II (مكتبي) — placeholder داكن =====
  if (DEVICE_ID === 'victor-vc8045ii'){
    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الأفوميتر المكتبي — VICTOR VC8045-II</h1>' +
        '<p>وحدة الأفوميتر المكتبي قيد التطوير</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a>' +
        '<a href="sim.html?id=victor-88a">🔎 أفوميتر</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005">🔋 باور سبلاي</a>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="sim-placeholder">' +
          '<h3>🚧 قيد التطوير</h3>' +
          '<p>وحدة الأفوميتر المكتبي VICTOR VC8045-II قيد الإعداد.</p>' +
        '</div>' +
      '</div>';
    return;
  }

  // ===== VICTOR 88A (محمول) — محاكي كامل =====
  var DIAL_POSITIONS = [
    {id:'OFF',  label:'OFF',  angle:-135, range:''},
    {id:'VAC',  label:'V~',   angle:-105, range:'2·20·200·750'},
    {id:'VDC',  label:'V⎓',   angle:-75,  range:'200m·2·20·200·1000'},
    {id:'MV',   label:'mV⎓',  angle:-45,  range:'200·2000'},
    {id:'OHM',  label:'Ω',    angle:-15,  range:'200·2k·20k·200k·2M'},
    {id:'CONT', label:'•)))', angle:15,   range:'200'},
    {id:'DIODE',label:'▷|',   angle:45,   range:'2V'},
    {id:'MA',   label:'mA⎓',  angle:75,   range:'2·20·200'},
    {id:'A',    label:'A⎓',   angle:105,  range:'2·20'},
    {id:'UA',   label:'µA⎓',  angle:135,  range:'20·200'}
  ];

  var ELEMENTS = [
    {id:'bat9',   label:'بطارية 9V',         icon:'🔋', type:'dc-source', v:9,    rint:0.5},
    {id:'src10',  label:'مصدر 10V DC',        icon:'⚡', type:'dc-source', v:10,   rint:0.1},
    {id:'src220', label:'مصدر 220V~',         icon:'🏭', type:'ac-source', v:220,  freq:50},
    {id:'r220',   label:'مقاومة 220Ω',        icon:'🟫', type:'resistor',  r:220},
    {id:'cap100', label:'مكثف 100µF',         icon:'⚪', type:'capacitor', c:100e-6},
    {id:'led',    label:'LED أحمر',           icon:'🔴', type:'diode',     vf:1.8},
    {id:'diode',  label:'دايود 1N4007',       icon:'▶️', type:'diode',     vf:0.65},
    {id:'wire',   label:'سلك (قصر)',          icon:'➰', type:'wire',      r:0.02},
    {id:'open',   label:'دائرة مفتوحة',       icon:'✂️', type:'open'},
    {id:'load',   label:'حمل تيار (9V/220Ω)', icon:'💡', type:'current-load', i:0.0409, vDrop:9}
  ];

  var GUIDE_DATA = {
    'mm-screen': { title:'شاشة LCD', tag:'العرض', benefit:'تعرض القيمة المقاسة مع الوحدة وحالة الجهاز (AUTO/HOLD/MAX/MIN/REL).', tip:'إذا ظهرت OL فالمدى أصغر من القيمة — ارفع المدى أو غيّر الوظيفة.' },
    'mm-dial': { title:'المقبض الدوّار', tag:'اختيار الوظيفة', benefit:'يحدد نوع القياس: جهد، تيار، مقاومة، استمرارية، دايود.', tip:'لا تقِس جهداً على وضع الأمبير أو المقاومة — قد ينفجر الفيوز.' },
    'mm-jacks': { title:'مداخل المجسّات', tag:'التوصيل', benefit:'COM للمجس الأسود، VΩ للأحمر (جهد/مقاومة)، mA/10A للتيار.', tip:'تأكد من موضع المجس الأحمر قبل كل قياس.' },
    'mm-hold': { title:'زر HOLD', tag:'تثبيت القراءة', benefit:'يثبّت القراءة الحالية على الشاشة.', tip:'مفيد لالتقاط قراءات متغيرة.' },
    'mm-maxmin': { title:'زر MAX/MIN', tag:'تسجيل', benefit:'يسجل أعلى وأدنى قراءة.', tip:'اضغط مرة للبدء، ومرة للتبديل.' },
    'mm-rel': { title:'زر REL', tag:'الصفر النسبي', benefit:'يطرح القراءة الحالية كصفر مرجعي.', tip:'مفيد لقياس فرق الجهد أو المقاومة.' },
    'mm-board': { title:'لوحة الاختبار', tag:'العناصر', benefit:'اختر عنصراً، ضع المجسّين على طرفيه A و B، واقرأ النتيجة.', tip:'ابدأ بالبطارية ثم المقاومة ثم المكثف.' },
    'mm-probes': { title:'المجسّات', tag:'التوصيل', benefit:'اختر المجس الأحمر ثم انقر على طرف A، ثم يتغير تلقائياً للأسود.', tip:'عكس المجسّين يعطي إشارة سالبة في الجهد.' }
  };

  var state = {
    power: true, dial: 'VDC', hold: false, holdValue: null,
    rel: false, relOffset: 0,
    maxMin: { active: false, min: Infinity, max: -Infinity },
    redProbe: { el: null, term: null }, blackProbe: { el: null, term: null },
    activeProbe: 'red', fuseBlown: false,
    capStart: null, capKey: null, inspectMode: false,
    lastReading: { text: '---', unit: '' }
  };

  function fmtR(r){
    if (r >= 1e6) return (r/1e6).toFixed(2) + ' MΩ';
    if (r >= 1e3) return (r/1e3).toFixed(2) + ' kΩ';
    return r.toFixed(2) + ' Ω';
  }

  var dialLabelsHtml = '';
  DIAL_POSITIONS.forEach(function(pos){
    var rad = pos.angle * Math.PI / 180, R = 86;
    var x = 110 + R * Math.sin(rad), y = 110 - R * Math.cos(rad);
    var rangeHtml = pos.range ? '<span class="mm-dial-range">' + pos.range + '</span>' : '';
    dialLabelsHtml += '<button class="mm-dial-label" data-dial="' + pos.id + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">' + pos.label + rangeHtml + '</button>';
  });

  app.innerHTML =
    '<div class="sim-header">' +
      '<h1>🧪 مختبر الأفوميتر المحمول — VICTOR 88A</h1>' +
      '<p>قياسات حقيقية · مقاومة دخل 10MΩ · حماية فيوز · استمرارية</p>' +
    '</div>' +
    '<div class="sim-device-picker">' +
      '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a>' +
      '<a href="sim.html?id=victor-88a" class="active">🔎 أفوميتر</a>' +
      '<a href="sim.html?id=lwdqgs-apr3005">🔋 باور سبلاي</a>' +
    '</div>' +
    '<div class="sim-ux-bar">' +
      '<div class="sim-ux-group">' +
        '<button class="ux-pill-btn" id="mmInspectBtn">🔍 وضع شرح العناصر</button>' +
        '<button class="ux-pill-btn" id="mmResetBtn">↺ ضبط افتراضي</button>' +
      '</div>' +
    '</div>' +
    '<div class="sim-layout">' +
      '<div class="real-mm" id="realMm">' +
        '<span class="device-screw tl"></span>' +
        '<span class="device-screw tr"></span>' +
        '<span class="device-screw bl"></span>' +
        '<span class="device-screw br"></span>' +
        '<div class="mm-brand-row">' +
          '<span class="mm-brand">VICTOR</span>' +
          '<span class="mm-model">88A · DIGITAL MULTIMETER</span>' +
        '</div>' +
        '<div class="mm-screen-wrap" data-guide="mm-screen">' +
          '<div class="mm-screen">' +
            '<div class="mm-indicators">' +
              '<span id="mmIndAuto">AUTO</span>' +
              '<span id="mmIndHold">HOLD</span>' +
              '<span id="mmIndMax">MAX</span>' +
              '<span id="mmIndMin">MIN</span>' +
              '<span id="mmIndRel">REL</span>' +
              '<span id="mmIndBeep">🔊</span>' +
            '</div>' +
            '<div class="mm-digits" id="mmDigits">---</div>' +
            '<div class="mm-unit" id="mmUnit"></div>' +
          '</div>' +
        '</div>' +
        '<div class="mm-buttons">' +
          '<button class="mm-btn" id="mmHoldBtn" data-guide="mm-hold">HOLD</button>' +
          '<button class="mm-btn" id="mmMaxMinBtn" data-guide="mm-maxmin">MAX/MIN</button>' +
          '<button class="mm-btn" id="mmRelBtn" data-guide="mm-rel">REL</button>' +
        '</div>' +
        '<div class="mm-dial-wrap" data-guide="mm-dial">' +
          dialLabelsHtml +
          '<div class="mm-dial-knob" id="mmDialKnob"><div class="mm-dial-pointer"></div></div>' +
        '</div>' +
        '<div class="mm-jacks" data-guide="mm-jacks">' +
          '<div class="mm-jack black"><div class="mm-jack-hole"></div><span>COM</span></div>' +
          '<div class="mm-jack red"><div class="mm-jack-hole"></div><span>VΩ</span></div>' +
          '<div class="mm-jack red"><div class="mm-jack-hole"></div><span>mA</span></div>' +
          '<div class="mm-jack red"><div class="mm-jack-hole"></div><span>10A</span></div>' +
        '</div>' +
        '<div class="device-serial mm">SN 88A-2024-0784</div>' +
      '</div>' +
      '<div class="mm-board" data-guide="mm-board">' +
        '<div class="mm-board-title">🔌 لوحة الاختبار — عناصر قابلة للنقر</div>' +
        '<div class="mm-probes-bar" data-guide="mm-probes">' +
          '<button class="mm-probe-btn red active" id="redProbeBtn">🔴 المجس الأحمر</button>' +
          '<button class="mm-probe-btn black" id="blackProbeBtn">⚫ المجس الأسود</button>' +
        '</div>' +
        '<div class="mm-elements" id="mmElements"></div>' +
        '<div class="mm-message" id="mmMessage">اختر وظيفة، ثم ضع المجسّين على عنصر.</div>' +
      '</div>' +
    '</div>' +
    '<div class="element-infographic" id="mmInfoBox" role="dialog" aria-live="polite">' +
      '<div class="ei-top">' +
        '<div><span class="ei-title" id="mmEiTitle"></span> <span class="ei-badge" id="mmEiBadge"></span></div>' +
        '<button class="ei-close" id="mmEiClose" aria-label="إغلاق">✕</button>' +
      '</div>' +
      '<div class="ei-points">' +
        '<div class="ei-box"><b>المزايا والوظيفة</b><span id="mmEiBenefit"></span></div>' +
        '<div class="ei-box"><b>نصيحة عملية</b><span id="mmEiTip"></span></div>' +
      '</div>' +
    '</div>';

  var infoBox = document.getElementById('mmInfoBox');
  function showGuide(key){
    var d = GUIDE_DATA[key]; if (!d) return;
    document.getElementById('mmEiTitle').textContent = d.title;
    document.getElementById('mmEiBadge').textContent = d.tag;
    document.getElementById('mmEiBenefit').textContent = d.benefit;
    document.getElementById('mmEiTip').textContent = d.tip;
    infoBox.classList.add('open');
  }
  document.getElementById('mmEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });

  app.addEventListener('click', function(e){
    var gEl = e.target.closest('[data-guide]');
    if (!gEl || !state.inspectMode) return;
    showGuide(gEl.dataset.guide);
    e.stopPropagation(); e.preventDefault();
  }, true);

  var elContainer = document.getElementById('mmElements');
  ELEMENTS.forEach(function(el){
    var card = document.createElement('div');
    card.className = 'mm-element';
    card.dataset.el = el.id;
    card.innerHTML =
      '<div class="mm-el-icon">' + el.icon + '</div>' +
      '<div class="mm-el-label">' + el.label + '</div>' +
      '<div class="mm-el-pads">' +
        '<button class="mm-pad" data-el="' + el.id + '" data-term="A">A</button>' +
        '<button class="mm-pad" data-el="' + el.id + '" data-term="B">B</button>' +
      '</div>';
    elContainer.appendChild(card);
  });

  function resetCapTimer(){ state.capStart = null; state.capKey = null; }

  function setDial(id){
    state.dial = id;
    var pos = DIAL_POSITIONS.find(function(p){ return p.id === id; });
    if (pos) document.getElementById('mmDialKnob').style.transform = 'rotate(' + pos.angle + 'deg)';
    document.querySelectorAll('.mm-dial-label').forEach(function(b){
      b.classList.toggle('active', b.dataset.dial === id);
    });
    resetCapTimer();
    render();
  }

  document.querySelectorAll('.mm-dial-label').forEach(function(btn){
    btn.addEventListener('click', function(e){
      if (state.inspectMode){ showGuide('mm-dial'); return; }
      e.stopPropagation();
      setDial(btn.dataset.dial);
    });
  });

  function setActiveProbe(which){
    state.activeProbe = which;
    document.getElementById('redProbeBtn').classList.toggle('active', which === 'red');
    document.getElementById('blackProbeBtn').classList.toggle('active', which === 'black');
  }
  document.getElementById('redProbeBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('mm-probes'); return; }
    setActiveProbe('red');
  });
  document.getElementById('blackProbeBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('mm-probes'); return; }
    setActiveProbe('black');
  });

  document.querySelectorAll('.mm-pad').forEach(function(pad){
    pad.addEventListener('click', function(e){
      if (state.inspectMode){ showGuide('mm-board'); return; }
      e.stopPropagation();
      var elId = pad.dataset.el, term = pad.dataset.term;
      if (state.activeProbe === 'red'){
        state.redProbe = { el: elId, term: term };
        setActiveProbe('black');
      } else {
        state.blackProbe = { el: elId, term: term };
        setActiveProbe('red');
      }
      resetCapTimer();
      render();
    });
  });

  document.getElementById('mmHoldBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('mm-hold'); return; }
    state.hold = !state.hold;
    state.holdValue = state.hold ? Object.assign({}, state.lastReading) : null;
    this.classList.toggle('active', state.hold);
    render();
  });
  document.getElementById('mmMaxMinBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('mm-maxmin'); return; }
    if (!state.maxMin.active) state.maxMin = { active: true, min: Infinity, max: -Infinity };
    else state.maxMin.active = false;
    this.classList.toggle('active', state.maxMin.active);
    render();
  });
  document.getElementById('mmRelBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('mm-rel'); return; }
    state.rel = !state.rel;
    state.relOffset = (state.rel && state.lastReading.value !== undefined && !isNaN(state.lastReading.value)) ? state.lastReading.value : 0;
    this.classList.toggle('active', state.rel);
    render();
  });

  var inspectBtn = document.getElementById('mmInspectBtn');
  inspectBtn.addEventListener('click', function(){
    state.inspectMode = !state.inspectMode;
    inspectBtn.classList.toggle('active', state.inspectMode);
    document.getElementById('realMm').classList.toggle('inspect-mode', state.inspectMode);
    if (!state.inspectMode) infoBox.classList.remove('open');
  });

  document.getElementById('mmResetBtn').addEventListener('click', function(){
    state.hold = false; state.holdValue = null;
    state.rel = false; state.relOffset = 0;
    state.maxMin = { active: false, min: Infinity, max: -Infinity };
    state.redProbe = { el: null, term: null }; state.blackProbe = { el: null, term: null };
    state.activeProbe = 'red'; state.fuseBlown = false;
    state.capStart = null; state.capKey = null;
    document.getElementById('mmHoldBtn').classList.remove('active');
    document.getElementById('mmMaxMinBtn').classList.remove('active');
    document.getElementById('mmRelBtn').classList.remove('active');
    setActiveProbe('red');
    setDial('VDC');
  });

  function computeReading(){
    if (state.fuseBlown) return { value: NaN, unit: '', text: 'FUSE', error: 'fuse' };
    if (!state.power) return { value: NaN, unit: '', text: '---', message: 'الجهاز مطفأ' };
    if (state.dial === 'OFF') return { value: NaN, unit: '', text: '---', message: 'اختر وظيفة من المقبض' };
    var rp = state.redProbe, bp = state.blackProbe;
    if (!rp.el || !bp.el) return { value: NaN, unit: '', text: '---', message: 'ضع المجسّين على طرفَي عنصر' };
    if (rp.el !== bp.el) return { value: NaN, unit: '', text: '---', message: 'المجسّان على عنصرين مختلفين' };
    var el = ELEMENTS.find(function(e){ return e.id === rp.el; });
    if (!el) return { value: NaN, unit: '', text: '---' };
    var sign = (rp.term === 'A') ? 1 : -1;

    if ((state.dial === 'OHM' || state.dial === 'CONT' || state.dial === 'DIODE') &&
        (el.type === 'dc-source' || el.type === 'ac-source') && el.v >= 5){
      state.fuseBlown = true;
      return { value: NaN, unit: 'Ω', text: 'OL', message: '💥 انفجر الفيوز! قِس المقاومة على دائرة مفصولة عن القدرة.', error: 'fuse-blow' };
    }
    if ((state.dial === 'MA' || state.dial === 'A' || state.dial === 'UA') &&
        (el.type === 'dc-source' || el.type === 'ac-source') && el.v >= 5){
      state.fuseBlown = true;
      return { value: NaN, unit: '', text: 'OL', message: '💥 قصر — انفجر الفيوز!', error: 'fuse-blow' };
    }

    if (state.dial === 'VDC' || state.dial === 'MV'){
      var mult = (state.dial === 'MV') ? 1000 : 1;
      var unit = (state.dial === 'MV') ? 'mV' : 'V';
      if (el.type === 'dc-source'){
        var v = el.v * 10e6 / (10e6 + (el.rint || 0));
        return { value: sign * v * mult, unit: unit, text: (sign * v * mult).toFixed(state.dial === 'MV' ? 1 : 2) };
      }
      if (el.type === 'ac-source') return { value: 0, unit: unit, text: '0.00' };
      if (el.type === 'current-load') return { value: sign * el.vDrop * mult, unit: unit, text: (sign * el.vDrop * mult).toFixed(2) };
      return { value: 0, unit: unit, text: '0.00' };
    }

    if (state.dial === 'VAC'){
      if (el.type === 'ac-source') return { value: el.v, unit: 'V~', text: el.v.toFixed(1) };
      return { value: 0, unit: 'V~', text: '0.00' };
    }

    if (state.dial === 'OHM'){
      if (el.type === 'resistor') return { value: el.r, unit: 'Ω', text: fmtR(el.r) };
      if (el.type === 'wire') return { value: el.r, unit: 'Ω', text: fmtR(el.r) };
      if (el.type === 'open') return { value: NaN, unit: 'Ω', text: 'OL' };
      if (el.type === 'current-load') return { value: 220, unit: 'Ω', text: fmtR(220) };
      if (el.type === 'diode'){
        if (sign === 1) return { value: 400, unit: 'Ω', text: '400 Ω' };
        return { value: NaN, unit: 'Ω', text: 'OL' };
      }
      if (el.type === 'capacitor'){
        if (state.capKey !== el.id){ state.capKey = el.id; state.capStart = Date.now(); }
        var elapsed = (Date.now() - state.capStart) / 1000;
        var r = 100 * Math.pow(100, elapsed);
        if (r > 10e6) return { value: NaN, unit: 'Ω', text: 'OL' };
        return { value: r, unit: 'Ω', text: fmtR(r) };
      }
      return { value: NaN, unit: 'Ω', text: 'OL' };
    }

    if (state.dial === 'CONT'){
      if (el.type === 'wire') return { value: el.r, unit: 'Ω', text: fmtR(el.r), beep: true };
      if (el.type === 'resistor' && el.r < 50) return { value: el.r, unit: 'Ω', text: fmtR(el.r), beep: true };
      if (el.type === 'resistor') return { value: el.r, unit: 'Ω', text: fmtR(el.r), beep: false };
      if (el.type === 'open') return { value: NaN, unit: 'Ω', text: 'OL', beep: false };
      if (el.type === 'diode' && sign === 1) return { value: el.vf * 100, unit: 'Ω', text: '—', beep: true };
      if (el.type === 'capacitor'){
        if (state.capKey !== el.id){ state.capKey = el.id; state.capStart = Date.now(); }
        var e2 = (Date.now() - state.capStart) / 1000;
        var r2 = 100 * Math.pow(100, e2);
        if (r2 > 10e6) return { value: NaN, unit: 'Ω', text: 'OL', beep: false };
        return { value: r2, unit: 'Ω', text: fmtR(r2), beep: r2 < 50 };
      }
      return { value: NaN, unit: 'Ω', text: 'OL', beep: false };
    }

    if (state.dial === 'DIODE'){
      if (el.type === 'diode' || el.type === 'led'){
        if (sign === 1) return { value: el.vf, unit: 'V', text: el.vf.toFixed(2), beep: true };
        return { value: NaN, unit: 'V', text: 'OL' };
      }
      if (el.type === 'wire') return { value: 0.02, unit: 'V', text: '0.00', beep: true };
      return { value: NaN, unit: 'V', text: 'OL' };
    }

    if (state.dial === 'MA' || state.dial === 'A' || state.dial === 'UA'){
      if (el.type === 'current-load'){
        var i = el.i;
        if (state.dial === 'MA') return { value: i * 1000, unit: 'mA', text: (i * 1000).toFixed(2) };
        if (state.dial === 'A') return { value: i, unit: 'A', text: i.toFixed(3) };
        return { value: i * 1e6, unit: 'µA', text: (i * 1e6).toFixed(0) };
      }
      return { value: 0, unit: state.dial === 'MA' ? 'mA' : (state.dial === 'A' ? 'A' : 'µA'), text: '0.00' };
    }

    return { value: NaN, unit: '', text: '---' };
  }

  function render(){
    var r = computeReading();

    if (state.rel && r.value !== undefined && !isNaN(r.value)){
      r = Object.assign({}, r, { value: r.value - state.relOffset, text: (r.value - state.relOffset).toFixed(2) });
    }

    if (state.maxMin.active && r.value !== undefined && !isNaN(r.value)){
      if (r.value < state.maxMin.min) state.maxMin.min = r.value;
      if (r.value > state.maxMin.max) state.maxMin.max = r.value;
    }

    state.lastReading = r;
    var display = (state.hold && state.holdValue) ? state.holdValue : r;

    document.getElementById('mmDigits').textContent = display.text || '---';
    document.getElementById('mmUnit').textContent = display.unit || '';

    document.getElementById('mmIndAuto').classList.toggle('on', !['OHM','CONT'].includes(state.dial));
    document.getElementById('mmIndHold').classList.toggle('on', state.hold);
    document.getElementById('mmIndMax').classList.toggle('on', state.maxMin.active);
    document.getElementById('mmIndMin').classList.toggle('on', state.maxMin.active);
    document.getElementById('mmIndRel').classList.toggle('on', state.rel);
    document.getElementById('mmIndBeep').classList.toggle('on', !!display.beep);

    var msgEl = document.getElementById('mmMessage');
    msgEl.className = 'mm-message';
    if (r.error === 'fuse-blow'){ msgEl.classList.add('error'); msgEl.textContent = r.message; }
    else if (r.error === 'fuse'){ msgEl.classList.add('error'); msgEl.textContent = '💥 الفيوز محترق — اضغط «ضبط افتراضي» لإعادة ضبط الجهاز.'; }
    else if (r.message){ msgEl.classList.add('info'); msgEl.textContent = r.message; }
    else {
      msgEl.classList.add('info');
      var elName = '';
      if (state.redProbe.el === state.blackProbe.el && state.redProbe.el){
        var el = ELEMENTS.find(function(e){ return e.id === state.redProbe.el; });
        if (el) elName = el.label;
      }
      var txt = 'القراءة: ' + (display.text || '---') + ' ' + (display.unit || '') + (elName ? ' — ' + elName : '');
      if (state.maxMin.active && !isNaN(state.maxMin.min) && !isNaN(state.maxMin.max)){
        txt += ' | MAX: ' + state.maxMin.max.toFixed(2) + ' · MIN: ' + state.maxMin.min.toFixed(2);
      }
      msgEl.textContent = txt;
    }

    document.querySelectorAll('.mm-pad').forEach(function(pad){
      var isRed = state.redProbe.el === pad.dataset.el && state.redProbe.term === pad.dataset.term;
      var isBlack = state.blackProbe.el === pad.dataset.el && state.blackProbe.term === pad.dataset.term;
      pad.classList.toggle('red-attached', isRed);
      pad.classList.toggle('black-attached', isBlack);
    });

    document.querySelectorAll('.mm-element').forEach(function(card){
      var elId = card.dataset.el;
      card.classList.toggle('connected', state.redProbe.el === elId && state.blackProbe.el === elId);
    });
  }

  setInterval(function(){
    if (state.capKey && (state.dial === 'OHM' || state.dial === 'CONT')) render();
  }, 250);

  setDial('VDC');
  render();
}
  function initPsu(){
  // ===== TP-1305EC (رقمي) — placeholder =====
  if (DEVICE_ID === 'tp1305ec'){
    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الباور سبلاي — Ahl Al Kawther TP-1305EC</h1>' +
        '<p>وحدة المصدر الرقمي (شاشة LED) قيد التطوير</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب (MOS-620)</a>' +
        '<a href="sim.html?id=victor-88a">🔎 أفوميتر</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005" class="active">🔋 باور سبلاي</a>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="real-psu" style="padding:50px 24px;text-align:center">' +
          '<h3 style="color:#f2d492;font-size:18px;margin-bottom:8px">🚧 قيد التطوير</h3>' +
          '<p style="color:#b8b08d;font-size:14px">وحدة المصدر الرقمي TP-1305EC قيد الإعداد.</p>' +
        '</div>' +
      '</div>';
    return;
  }

  // ===== APR-3005 (تناظري) — التنفيذ الكامل =====

  var V_STEPS = [];
  for (var v = 0; v <= 30; v += 0.5) V_STEPS.push(Math.round(v * 10) / 10);
  var I_STEPS = [];
  for (var i = 0; i <= 5; i += 0.1) I_STEPS.push(Math.round(i * 10) / 10);

  var GUIDE_DATA = {
    'v-meter': {
      title: 'الفولتميتر التناظري (V)',
      tag: 'مراقبة الجهد',
      benefit: 'يعرض جهد الخرج اللحظي عبر مؤشر متحرك، فيمنحك إحساساً فورياً باتجاه التغير.',
      tip: 'اقرأ القيمة عند استقرار الإبرة — التذبذب يعني عدم استقرار الحمل.'
    },
    'a-meter': {
      title: 'الأمبيرميتر التناظري (A)',
      tag: 'مراقبة التيار',
      benefit: 'يعرض التيار المسحوب من الحمل. مؤشر حيوي لكشف القصر والتحميل الزائد.',
      tip: 'راقب الإبرة عند توصيل أي حمل جديد — قفزة مفاجئة تعني قصراً.'
    },
    'voltage-knob': {
      title: 'مقبض ضبط الجهد (VOLTAGE)',
      tag: 'التحكم في الخرج',
      benefit: 'يضبط جهد الخرج من 0 إلى 30 فولت. اضبطه قبل توصيل الحمل.',
      tip: 'لا ترفع الجهد فجأة على دائرة حساسة — ابدأ منخفضاً ثم ارفع تدريجياً.'
    },
    'current-knob': {
      title: 'مقبض حد التيار (CURRENT)',
      tag: 'الحماية',
      benefit: 'يحدد الحد الأقصى للتيار (0-5A). عند تجاوزه يدخل الجهاز في وضع CC وينخفض الجهد تلقائياً.',
      tip: 'اضبطه على 1.5× التيار المتوقع للحمل — يحميك من القصر دون أن يقطع التشغيل العادي.'
    },
    'output-plus': {
      title: 'طرف الخرج الموجب (+)',
      tag: 'الخرج',
      benefit: 'الطرف الموجب لجهد الخرج. يُوصل بحمل الدائرة.',
      tip: 'التزم بالقطبية — عكسها قد يحرق الدوائر الحساسة.'
    },
    'output-minus': {
      title: 'طرف الخرج السالب (−)',
      tag: 'الخرج',
      benefit: 'الطرف السالب (المرجعي) لجهد الخرج.',
      tip: 'عادةً يُربط بالأرضي المشترك للدائرة.'
    },
    'output-gnd': {
      title: 'طرف الأرضي (GND)',
      tag: 'الخرج',
      benefit: 'أرضي الجهاز — يُربط بأرضي الدائرة عند الحاجة لمرجع مشترك.',
      tip: 'لا تستخدمه كطرف خرج رئيسي — هو مرجعي فقط.'
    },
    'power': {
      title: 'مفتاح التشغيل (POWER)',
      tag: 'التشغيل',
      benefit: 'يشغّل/يفصل الخرج الرئيسي. عند الفصل تنطفئ الإبرتان وتعودان للصفر.',
      tip: 'أطفئه قبل أي تعديل على التوصيلات.'
    },
    'load-board': {
      title: 'لوحة الحمل',
      tag: 'اختبار',
      benefit: 'اختر مقاومة الحمل لترى كيف يتصرف المصدر تحت أحمال مختلفة.',
      tip: 'جرّب القصر مع حد تيار منخفض لترى وضع CC عملياً.'
    }
  };

  var state = {
    power: false,
    vSet: 12,
    iSet: 2,
    load: null,   // null = مفتوح · رقم = مقاومة بالأوم · 0 = قصر
  ledBurnt: false,
  ledOver: 0,
  heat: 0,
  thermalLock: false,
    inspectMode: false
  };

  function fmtV(v){ return v.toFixed(2) + ' V'; }
  function fmtI(a){ return a.toFixed(3) + ' A'; }
  function loadLabel(r){
    if (r === null) return 'مفتوح (∞)';
    if (r === 0) return 'قصر (0 Ω)';
    if (r === 'led') return 'LED (1.8V · 330Ω)';
    return r + ' Ω';
  }

  function buildMeterSVG(opts){
    var maxV = opts.maxValue, majorStep = opts.majorStep, minorPerMajor = opts.minorPerMajor || 5;
    var cx = 60, cy = 55, R_outer = 40, R_inner_major = 33, R_inner_minor = 37, R_label = 26;
    var svg = '<svg viewBox="0 0 120 70" class="psu-meter-svg" preserveAspectRatio="xMidYMid meet">';
    svg += '<rect x="0" y="0" width="120" height="70" rx="4" fill="#f5f0e0"/>';
    svg += '<path d="M 20 55 A 40 40 0 0 1 100 55" fill="none" stroke="#2a1f12" stroke-width="2.5"/>';
    var majorCount = Math.round(maxV / majorStep);
    var totalTicks = majorCount * minorPerMajor;
    for (var i = 0; i <= totalTicks; i++){
      var isMajor = i % minorPerMajor === 0;
      var frac = i / totalTicks;
      var deg = -90 + frac * 180;
      var rad = deg * Math.PI / 180;
      var sin = Math.sin(rad), cos = Math.cos(rad);
      var outerX = cx + R_outer * sin, outerY = cy - R_outer * cos;
      var innerR = isMajor ? R_inner_major : R_inner_minor;
      var innerX = cx + innerR * sin, innerY = cy - innerR * cos;
      svg += '<line x1="' + innerX.toFixed(1) + '" y1="' + innerY.toFixed(1) +
             '" x2="' + outerX.toFixed(1) + '" y2="' + outerY.toFixed(1) +
             '" stroke="#2a1f12" stroke-width="' + (isMajor ? 1.6 : 0.7) + '"/>';
      if (isMajor){
        var lblVal = frac * maxV;
        var lblX = cx + R_label * sin, lblY = cy - R_label * cos;
        var txt = opts.formatLabel ? opts.formatLabel(lblVal) : Math.round(lblVal).toString();
        svg += '<text x="' + lblX.toFixed(1) + '" y="' + lblY.toFixed(1) +
               '" font-size="5.5" font-weight="700" fill="#2a1f12" text-anchor="middle" dominant-baseline="middle">' +
               txt + '</text>';
      }
    }
    svg += '<line class="psu-needle" x1="60" y1="55" x2="60" y2="20" stroke="#c00" stroke-width="2.2" stroke-linecap="round" transform="rotate(-90 60 55)"/>';
    svg += '<circle cx="60" cy="55" r="5" fill="#1a1208"/>';
    svg += '<circle cx="60" cy="55" r="2" fill="#999"/>';
    svg += '</svg>';
    return svg;
  }

  app.innerHTML =
    '<div class="sim-header">' +
      '<h1>🧪 مختبر الباور سبلاي — LWDQGS APR-3005</h1>' +
      '<p>تناظري · 0–30 فولت · 0–5 أمبير · لوحة حمل قابلة للتوصيل</p>' +
    '</div>' +
    '<div class="sim-device-picker">' +
      '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب (MOS-620)</a>' +
      '<a href="sim.html?id=victor-88a">🔎 أفوميتر</a>' +
      '<a href="sim.html?id=lwdqgs-apr3005" class="active">🔋 باور سبلاي</a>' +
    '</div>' +
    '<div class="sim-ux-bar">' +
      '<div class="sim-ux-group">' +
        '<button class="ux-pill-btn" id="psuInspectBtn">🔍 وضع شرح العناصر</button>' +
        '<button class="ux-pill-btn" id="psuResetBtn">↺ ضبط افتراضي</button>' +
        '<button class=\"ux-pill-btn\" id=\"psuRepairBtn\">🔧 استبدال التالف</button>' +
      '</div>' +
    '</div>' +
    '<div class="sim-layout">' +
      '<div class="real-psu" id="realPsu">' +
        '<span class="device-screw tl"></span>' +
        '<span class="device-screw tr"></span>' +
        '<span class="device-screw bl"></span>' +
        '<span class="device-screw br"></span>' +
        '<div class="psu-top-bar">' +
          '<div class="psu-brand">LWDQGS</div>' +
          '<div class="psu-model">APR-3005 · DC POWER SUPPLY · 0-30V · 0-5A</div>' +
        '</div>' +
        '<div class="psu-face">' +
          '<div class="psu-meters">' +
            '<div class="psu-meter" data-guide="v-meter">' +
              '<div class="psu-meter-title">VOLTS</div>' +
              buildMeterSVG({ maxValue: 30, majorStep: 5, minorPerMajor: 5 }) +
              '<div class="psu-meter-unit">V</div>' +
              '<div class="psu-meter-readout" id="vReadout">0.00 V</div>' +
            '</div>' +
            '<div class="psu-meter" data-guide="a-meter">' +
              '<div class="psu-meter-title">AMPS</div>' +
              buildMeterSVG({ maxValue: 5, majorStep: 1, minorPerMajor: 5 }) +
              '<div class="psu-meter-unit">A</div>' +
              '<div class="psu-meter-readout" id="aReadout">0.000 A</div>' +
            '</div>' +
            '<div class="psu-mode-panel">' +
              '<div class="psu-mode-led" id="cvLed">CV</div>' +
              '<div class="psu-mode-led" id="ccLed">CC</div>' +
            '</div>' +
          '</div>' +
          '<div class="psu-controls">' +
            '<div class="psu-knob-wrap" data-guide="voltage-knob" id="vKnobWrap"></div>' +
            '<div class="psu-knob-wrap" data-guide="current-knob" id="iKnobWrap"></div>' +
          '</div>' +
          '<div class="psu-output-row">' +
            '<div class="psu-output-title">OUTPUT</div>' +
            '<div class="psu-terminals">' +
              '<div class="psu-terminal red" data-guide="output-plus"><span>+</span></div>' +
              '<div class="psu-terminal black" data-guide="output-minus"><span>−</span></div>' +
              '<div class="psu-terminal green" data-guide="output-gnd"><span>GND</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="psu-bottom">' +
          '<button class="psu-power-btn" id="psuPowerBtn" data-guide="power"><span>⏻ POWER</span></button>' +
          '<span class="psu-power-led" id="psuPowerLed"></span>' +
          '<div class="psu-serial">SER: APR-3005-2024</div>' +
        '</div>' +
      '</div>' +
      '<div class="psu-load-board" data-guide="load-board">' +
        '<div class="plb-title">🔌 لوحة الحمل — اختر حملاً</div>' +
        '<div class="plb-grid">' +
          '<button class="plb-item active" data-load="null">مفتوح (∞)</button>' +
          '<button class="plb-item" data-load="100">100 Ω</button>' +
          '<button class="plb-item" data-load="47">47 Ω</button>' +
          '<button class="plb-item" data-load="22">22 Ω</button>' +
          '<button class="plb-item" data-load="10">10 Ω</button>' +
          '<button class="plb-item" data-load="5">5 Ω</button>' +
          '<button class="plb-item" data-load="0">قصر (0 Ω)</button>' +
          '<button class=\"plb-item\" data-load="led">💡 LED (يحرق عند > 20mA)</button>' +
        '</div>' +
        '<div class="plb-info">' +
          '<span>الحمل الحالي: <b id="plbCurrentLoad">مفتوح (∞)</b></span>' +
          '<span>التيار المتوقع: <b id="plbExpectedI">—</b></span>' +
        '</div>' +
        '<div class="psu-message" id="psuMessage"></div>' +
      '</div>' +
    '</div>' +
    '<div class="element-infographic" id="psuInfoBox" role="dialog" aria-live="polite">' +
      '<div class="ei-top">' +
        '<div><span class="ei-title" id="psuEiTitle"></span> <span class="ei-badge" id="psuEiBadge"></span></div>' +
        '<button class="ei-close" id="psuEiClose" aria-label="إغلاق">✕</button>' +
      '</div>' +
      '<div class="ei-points">' +
        '<div class="ei-box"><b>المزايا والوظيفة</b><span id="psuEiBenefit"></span></div>' +
        '<div class="ei-box"><b>نصيحة عملية</b><span id="psuEiTip"></span></div>' +
      '</div>' +
    '</div>';

  var infoBox = document.getElementById('psuInfoBox');
  function showGuide(key){
    var d = GUIDE_DATA[key];
    if (!d) return;
    document.getElementById('psuEiTitle').textContent = d.title;
    document.getElementById('psuEiBadge').textContent = d.tag;
    document.getElementById('psuEiBenefit').textContent = d.benefit;
    document.getElementById('psuEiTip').textContent = d.tip || 'اضبطه وراقب أثره على القراءات.';
    infoBox.classList.add('open');
  }
  document.getElementById('psuEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });

  app.addEventListener('click', function(e){
    var gEl = e.target.closest('[data-guide]');
    if (!gEl) return;
    if (state.inspectMode){
      showGuide(gEl.dataset.guide);
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);

  function buildKnob(container, cfg){
    var idx = cfg.initial;
    var wrap = document.createElement('div');
    wrap.className = 'psu-knob-wrap';
    wrap.innerHTML =
      '<div class="psu-knob">' +
        '<div class="psu-knob-pointer"></div>' +
        '<div class="psu-knob-center"></div>' +
      '</div>' +
      '<div class="psu-knob-label">' + cfg.name + (cfg.sub ? ' <small class="psu-knob-sub">' + cfg.sub + '</small>' : '') + '</div>' +
      '<div class="psu-knob-value"></div>';
    container.appendChild(wrap);
    var knob = wrap.querySelector('.psu-knob');
    var valEl = wrap.querySelector('.psu-knob-value');

    function updateVisual(){
      var pct = cfg.steps.length > 1 ? idx / (cfg.steps.length - 1) : 0;
      knob.style.transform = 'rotate(' + (-135 + pct * 270) + 'deg)';
      valEl.textContent = cfg.format(cfg.steps[idx]);
    }
    function setIdx(i){
      idx = Math.max(0, Math.min(cfg.steps.length - 1, i));
      updateVisual();
      cfg.onChange(cfg.steps[idx]);
    }

    var startY = 0, startIdx = 0, dragging = false, moved = false;
    knob.addEventListener('pointerdown', function(e){
      if (state.inspectMode){ showGuide(cfg.guideKey); return; }
      dragging = true; moved = false; startY = e.clientY; startIdx = idx;
      knob.setPointerCapture(e.pointerId);
      knob.classList.add('grabbing');
      e.preventDefault();
    });
    knob.addEventListener('pointermove', function(e){
      if (!dragging) return;
      var dy = startY - e.clientY;
      if (Math.abs(dy) > 4) moved = true;
      var stepDelta = Math.round(dy / 8);
      var newIdx = Math.max(0, Math.min(cfg.steps.length - 1, startIdx + stepDelta));
      if (newIdx !== idx) setIdx(newIdx);
    });
    knob.addEventListener('pointerup', function(e){
      if (state.inspectMode) return;
      if (dragging && !moved) setIdx(Math.min(cfg.steps.length - 1, idx + 1));
      dragging = false;
      knob.classList.remove('grabbing');
    });
    knob.addEventListener('pointercancel', function(){
      dragging = false; knob.classList.remove('grabbing');
    });
    valEl.addEventListener('click', function(){
      if (state.inspectMode) showGuide(cfg.guideKey);
    });
    updateVisual();
    return { setIdx: setIdx };
  }

  var kV = buildKnob(document.getElementById('vKnobWrap'), {
    name: 'VOLTAGE', sub: 'COARSE', guideKey: 'voltage-knob', steps: V_STEPS, initial: 24,
    format: fmtV,
    onChange: function(v){ state.vSet = v; render(); }
  });
  var kI = buildKnob(document.getElementById('iKnobWrap'), {
    name: 'CURRENT', sub: 'COARSE', guideKey: 'current-knob', steps: I_STEPS, initial: 20,
    format: fmtI,
    onChange: function(v){ state.iSet = v; render(); }
  });

  document.querySelectorAll('.plb-item').forEach(function(btn){
    btn.addEventListener('click', function(){
      if (state.inspectMode){ showGuide('load-board'); return; }
      var raw = btn.dataset.load;
      state.load = raw === 'null' ? null : (raw === 'led' ? 'led' : parseFloat(raw));
      document.querySelectorAll('.plb-item').forEach(function(b){ b.classList.toggle('active', b === btn); });
      render();
    });
  });

  document.getElementById('psuPowerBtn').addEventListener('click', function(){
    if (state.inspectMode){ showGuide('power'); return; }
    state.power = !state.power;
    this.classList.toggle('off', !state.power);
    document.getElementById('psuPowerLed').classList.toggle('on', state.power);
    render();
  });

  var inspectBtn = document.getElementById('psuInspectBtn');
  inspectBtn.addEventListener('click', function(){
    state.inspectMode = !state.inspectMode;
    inspectBtn.classList.toggle('active', state.inspectMode);
    document.getElementById('realPsu').classList.toggle('inspect-mode', state.inspectMode);
    if (!state.inspectMode) infoBox.classList.remove('open');
  });

  document.getElementById('psuResetBtn').addEventListener('click', function(){
    state.power = false; state.vSet = 12; state.iSet = 2; state.load = null; state.ledBurnt = false; state.ledOver = 0; state.heat = 0; state.thermalLock = false;
    kV.setIdx(24); kI.setIdx(20);
    document.getElementById('psuPowerBtn').classList.add('off');
    document.getElementById('psuPowerLed').classList.remove('on');
    document.querySelectorAll('.plb-item').forEach(function(b){ b.classList.toggle('active', b.dataset.load === 'null'); });
    render();
  });

  var needleV = null, needleA = null;

  function calcOutput(){
    if (!state.power || state.thermalLock) return { v: 0, i: 0, mode: 'OFF' };
    var R = state.load;
    if (R === null) return { v: state.vSet, i: 0, mode: 'CV' };
    if (R === 0) return { v: 0, i: state.iSet, mode: 'CC' };
    if (R === 'led'){
      if (state.ledBurnt) return { v: state.vSet, i: 0, mode: 'CV', led: true, burnt: true };
      var vf = 1.8, rs = 330;
      if (state.vSet <= vf) return { v: state.vSet, i: 0, mode: 'CV', led: true };
      var iNeed = (state.vSet - vf) / rs;
      if (iNeed <= state.iSet) return { v: state.vSet, i: iNeed, mode: 'CV', led: true };
      return { v: vf + state.iSet * rs, i: state.iSet, mode: 'CC', led: true };
    }
    var iLoad = state.vSet / R;
    if (iLoad <= state.iSet) return { v: state.vSet, i: iLoad, mode: 'CV' };
    return { v: state.iSet * R, i: state.iSet, mode: 'CC' };
  }

  function render(){
    var out = calcOutput();
    if (!needleV) needleV = document.querySelectorAll('.psu-needle')[0];
    if (!needleA) needleA = document.querySelectorAll('.psu-needle')[1];
    var vAngle = -90 + (out.v / 30) * 180;
    var aAngle = -90 + (out.i / 5) * 180;
    if (needleV) needleV.setAttribute('transform', 'rotate(' + vAngle.toFixed(2) + ' 60 55)');
    if (needleA) needleA.setAttribute('transform', 'rotate(' + aAngle.toFixed(2) + ' 60 55)');

    document.getElementById('vReadout').textContent = fmtV(out.v);
    document.getElementById('aReadout').textContent = fmtI(out.i);
    document.getElementById('cvLed').classList.toggle('active', out.mode === 'CV');
    document.getElementById('ccLed').classList.toggle('active', out.mode === 'CC');

    document.getElementById('plbCurrentLoad').textContent = loadLabel(state.load);
    var expectedI;
    if (state.load === null) expectedI = '0 A';
    else if (state.load === 0) expectedI = state.iSet.toFixed(2) + ' A (محدود)';
    else if (state.load === 'led'){
      var _need = state.vSet > 1.8 ? (state.vSet - 1.8) / 330 : 0;
      expectedI = state.ledBurnt ? '0 A (محترق)' : Math.min(_need, state.iSet).toFixed(3) + ' A';
    }
    else expectedI = Math.min(state.vSet / state.load, state.iSet).toFixed(3) + ' A';
    document.getElementById('plbExpectedI').textContent = expectedI;

    var msgEl = document.getElementById('psuMessage');
    msgEl.className = 'psu-message';
    if (state.thermalLock){
      msgEl.classList.add('error');
      msgEl.textContent = '🔥 الحماية الحرارية فصلت الخرج — برد الجهاز ثم اضغط «استبدال التالف» أو «ضبط افتراضي».';
    } else if (!state.power){
      msgEl.textContent = 'الخرج مطفأ — اضغط POWER لتشغيل الخرج.';
    } else if (state.load === 'led' && state.ledBurnt){
      msgEl.classList.add('error');
      msgEl.textContent = '💡 احترق الـ LED — التيار تجاوز 20mA. اضغط «استبدال التالف» لإعادته.';
    } else if (state.load === 0){
      msgEl.classList.add('error');
      msgEl.textContent = '⚠ قصر! الجهاز في وضع CC — التيار محدود عند ' + state.iSet.toFixed(2) + ' A والجهد صفر.';
    } else if (out.mode === 'CC'){
      msgEl.classList.add('warn');
      msgEl.textContent = 'CC — الحمل يطلب أكثر من حد التيار؛ انخفض الجهد تلقائياً إلى ' + out.v.toFixed(2) + ' V.' + (state.heat > 6 ? ' 🌡️ حرارة مرتفعة — خفّض التيار.' : '');
    } else if (state.load === null){
      msgEl.classList.add('info');
      msgEl.textContent = 'دائرة مفتوحة — لا تيار. الجهد = ' + state.vSet.toFixed(2) + ' V.';
    } else if (state.load === 'led'){
      msgEl.classList.add('info');
      msgEl.textContent = 'LED — جهد أمامي 1.8V · مقاومة 330Ω · التيار ' + out.i.toFixed(3) + ' A' + (out.i > 0.02 ? ' ⚠️ فوق 20mA — ستحترق قريباً!' : ' (آمن)');
    } else {
      msgEl.classList.add('info');
      msgEl.textContent = 'CV — تشغيل طبيعي. الحمل ' + state.load + ' Ω يسحب ' + out.i.toFixed(3) + ' A.';
    }
  }

  setInterval(function(){
    if (!state.power || state.inspectMode) return;
    var out = calcOutput();
    if (state.load === 'led' && !state.ledBurnt && out.i > 0.02){
      state.ledOver += 0.25;
      if (state.ledOver >= 1.5) state.ledBurnt = true;
    } else if (state.load !== 'led'){ state.ledOver = 0; }
    if (out.mode === 'CC' && state.iSet >= 4) state.heat += 0.25;
    else state.heat = Math.max(0, state.heat - 0.15);
    if (state.heat > 14 && !state.thermalLock){
      state.thermalLock = true; state.power = false;
      var pb = document.getElementById('psuPowerBtn');
      if (pb) pb.classList.add('off');
      var pl = document.getElementById('psuPowerLed');
      if (pl) pl.classList.remove('on');
    }
    render();
  }, 250);
  var repairBtn = document.getElementById('psuRepairBtn');
  if (repairBtn) repairBtn.addEventListener('click', function(){
    state.ledBurnt = false; state.ledOver = 0; state.heat = 0; state.thermalLock = false;
    render();
  });
  render();
}
})();
