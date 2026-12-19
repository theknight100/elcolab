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
    var TIME_STEPS = [0.0002,0.0005,0.001,0.002,0.005,0.01,0.02,0.05,0.1,0.2,0.5,1,2,5,10,20,50,100,200,500];
    var POS_STEPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    var TRIG_STEPS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    var COMMON_VOLTS = [0.1, 0.2, 0.5, 1, 2, 5];
    var COMMON_TIME = [0.1, 0.2, 0.5, 1, 2];

    var GUIDE_DATA = {
      'crt-screen': { title:'شاشة CRT (8×10 DIV)', tag:'العرض البصري', benefit:'تُظهر شكل الموجة والزمن والجهد بدقة على شبكة 10 أقسام أفقية × 8 أقسام رأسية.', tip:'كل مربع أفقي يمثل TIME/DIV وكل مربع رأسي يمثل VOLTS/DIV.' },
      'INTEN': { title:'مقبض INTENSITY (سطوع الشعاع)', tag:'تحكم CRT', benefit:'يضبط سطوع أثر الشعاع الإلكتروني على الشاشة.', tip:'اخفضه قليلاً عند مراقبة الموجات الثابتة لحماية طبقة الفوسفور.' },
      'FOCUS': { title:'مقبض FOCUS (حدّة الشعاع)', tag:'تحكم CRT', benefit:'يركّز الشعاع ليصبح الخط رفيعاً وواضحاً بدون تشتت.', tip:'اضبطه بعد ضبط السطوع للحصول على أدق قراءة للخط.' },
      'ROTATION': { title:'مقبض TRACE ROTATION', tag:'تحكم CRT', benefit:'يُحاذي خط المسح الأفقي ليكون موازياً تماماً لخط المنتصف الأفقي.', tip:'يُستخدم عند ملاحظة ميلان طفيف في الخط الأفقي.' },
      'VOLTS/DIV': { title:'مفتاح VOLTS/DIV (الحساسية الرأسية)', tag:'القسم الرأسي', benefit:'يحدد مقدار الفولت لكل قسم رأسي (من 5mV حتى 5V).', tip:'اضبطه بحيث تشغل الموجة معظم ارتفاع الشاشة دون قص.' },
      'VAR': { title:'مقبض VARIABLE / CAL', tag:'القسم الرأسي', benefit:'يغيّر الكسب الرأسي باستمرار؛ وضع CAL هو الوضع المعايَر للقياس الدقيق.', tip:'أعده دائماً إلى CAL عند أخذ قياسات جهد حقيقية.' },
      'POSITION': { title:'مقبض POSITION (الإزاحة الرأسية)', tag:'القسم الرأسي', benefit:'يحرّك أثر القناة لأعلى أو لأسفل على الشاشة.', tip:'مفيد لفصل CH1 عن CH2 في وضع DUAL لمقارنتهما بوضوح.' },
      'TIME/DIV': { title:'مفتاح TIME/DIV (القاعدة الزمنية)', tag:'القسم الأفقي', benefit:'يحدد الزمن لكل قسم أفقي من 0.2µs إلى 0.5s.', tip:'لرؤية دورتين أو ثلاث واضحة، اجعل TIME/DIV قريباً من ربع الزمن الدوري.' },
      'H-POS': { title:'مقبض HORIZONTAL POSITION', tag:'القسم الأفقي', benefit:'يحرّك الموجة يميناً أو يساراً أفقياً.', tip:'يساعد في وضع حافة صاعدة أو نبضة محددة على خط المنتصف للقياس.' },
      'LEVEL': { title:'مقبض TRIGGER LEVEL', tag:'التزامن TRIGGER', benefit:'يحدد مستوى الجهد الذي يبدأ عنده المسح الأفقي لتثبيت الصورة.', tip:'أدره ليتقاطع مع الموجة؛ عند استقرار التزامن يضيء مؤشر TRIG\'D.' },
      'bnc-ch1': { title:'منفذ CH1 (X) BNC', tag:'مدخل الإشارة', benefit:'مدخل القناة الأولى (ومحور X في وضع X-Y).', tip:'انقر للتبديل بين GEN-1 وCAL وفصل الإشارة.' },
      'bnc-ch2': { title:'منفذ CH2 (Y) BNC', tag:'مدخل الإشارة', benefit:'مدخل القناة الثانية (ومحور Y في وضع X-Y).', tip:'انقر لتوصيل GEN-2 أو CAL أو فصل القناة.' },
      'bnc-ext': { title:'منفذ EXT TRIG BNC', tag:'تزامن خارجي', benefit:'يستقبل إشارة تزامن خارجية عند اختيار SOURCE = EXT.' },
      'bnc-cal': { title:'مخرج المعايرة CAL (2Vp-p · 1kHz)', tag:'معايرة الجهاز', benefit:'يخرج موجة مربعة 2Vpp بتردد 1kHz للتحقق من دقة الجهاز.', tip:'انقر لتوصيله بـ CH1 واختبار VOLTS/DIV و TIME/DIV.' }
    };

    var state = {
      power: true, inspectMode: false, siteSkin: false,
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
    function fmtT(tMs){ if (tMs >= 1000) return (tMs / 1000) + ' s'; if (tMs >= 1) return tMs + ' ms'; var us = tMs * 1000; return us >= 1 ? us + ' µs' : Math.round(us * 1000) + ' ns'; }
    function fmtFreq(hz){ if (hz >= 1000000) return (hz / 1000000).toFixed(2) + ' MHz'; if (hz >= 1000) return (hz / 1000).toFixed(2) + ' kHz'; return hz + ' Hz'; }

    app.innerHTML =
      '<div class="sim-header"><h1>🧪 مختبر الأوسيلوسكوب — MATRIX MOS-620</h1><p>20MHz DUAL-TRACE OSCILLOSCOPE · 8×10 DIV CRT</p></div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=analog-scope" class="' + ((DEVICE_ID==='oscilloscope'||DEVICE_ID==='analog-scope')?'active':'') + '">📈 أوسيلوسكوب</a>' +
        '<a href="sim.html?id=victor-88a" class="' + ((DEVICE_ID==='multimeter'||DEVICE_ID.indexOf('victor')!==-1)?'active':'') + '">🔎 أفوميتر</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005" class="' + ((DEVICE_ID==='psu'||DEVICE_ID.indexOf('apr')!==-1||DEVICE_ID.indexOf('tp')!==-1)?'active':'') + '">🔋 باور سبلاي</a>' +
      '<a href="sim.html?id=victor-vc8045ii" class="' + ((DEVICE_ID==='victor-vc8045ii')?'active':'') + '">📊 أفوميتر مكتبي</a>' +
          '<a href="sim.html?id=tp1305ec" class="' + ((DEVICE_ID==='tp1305ec')?'active':'') + '">⚡ باور سبلاي رقمي</a>' +
          '</div>' +
      '<div class="sim-ux-bar">' +
        '<div class="sim-ux-group"><span class="sim-ux-label">المظهر:</span>' +
          '<button class="ux-pill-btn active" id="skinClassicBtn">ألوان الجهاز</button>' +
          '<button class="ux-pill-btn" id="skinSiteBtn">ثيم الموقع</button></div>' +
        '<div class="sim-ux-group">' +
          '<button class="ux-pill-btn" id="inspectToggleBtn">🔍 شرح العناصر</button>' +
          '<button class="ux-pill-btn" id="resetScopeBtn">↺ ضبط افتراضي</button></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="real-scope m620-chassis" id="realScope">' +
          '<span class="m-screw tl"></span><span class="m-screw tr"></span><span class="m-screw bl"></span><span class="m-screw br"></span>' +
          '<div class="m620-top"><div class="m620-brand">MATRIX</div><div class="m620-model">MOS-620 · 20MHz DUAL-TRACE OSCILLOSCOPE · SN 0421</div></div>' +
          '<div class="m620-face">' +
            '<div class="m620-left">' +
              '<div class="m620-crt-bezel" data-guide="crt-screen">' +
                '<div class="scope-screen" id="scopeScreen">' +
                  '<canvas id="scopeCanvas" width="900" height="720"></canvas>' +
                  '<div class="scope-readout"><span id="rMode">CH1 · DC</span><span id="rVert">CH1: 2 V/div</span><span id="rHoriz">0.5 ms/div</span></div>' +
                '</div>' +
              '</div>' +
              '<div class="m620-crt-ctrl"><div class="m620-sec-lbl">CRT DISPLAY</div><div class="knobs-row" id="crtKnobs"></div></div>' +
            '</div>' +
            '<div class="m620-panel">' +
              '<div class="m620-block">' +
                '<div class="m620-block-hd"><span>VERTICAL</span><span class="trig-led" id="trigLed">TRIG\'D</span></div>' +
                '<div class="vertical-grid">' +
                  '<div class="channel-block"><div class="channel-label"><span>CH 1 (X)</span><span id="ch1SrcBadge">GEN-1</span></div><div class="knobs-row" id="ch1Knobs"></div><div class="ctrl-toolbar" id="ch1CouplingBar"></div></div>' +
                  '<div class="channel-block"><div class="channel-label"><span>CH 2 (Y)</span><span id="ch2SrcBadge">OPEN</span></div><div class="knobs-row" id="ch2Knobs"></div><div class="ctrl-toolbar" id="ch2CouplingBar"></div></div>' +
                '</div>' +
                '<div class="ctrl-toolbar" id="vertModeBar"><span class="ctrl-group-label">MODE:</span></div>' +
              '</div>' +
              '<div class="m620-block"><div class="m620-block-hd"><span>HORIZONTAL</span></div><div class="knobs-row" id="horizKnobs"></div><div class="ctrl-toolbar" id="horizModeBar"><span class="ctrl-group-label">SWEEP:</span></div></div>' +
              '<div class="m620-block"><div class="m620-block-hd"><span>TRIGGER</span></div><div class="knobs-row" id="trigKnobs"></div><div class="ctrl-toolbar" id="trigModeBar"><span class="ctrl-group-label">MODE:</span></div><div class="ctrl-toolbar" id="trigSourceBar"><span class="ctrl-group-label">SOURCE:</span></div></div>' +
            '</div>' +
          '</div>' +
          '<div class="m620-bottom">' +
            '<div class="power-group"><button class="power-switch" id="powerBtn"><span>⏻ POWER</span></button><span class="power-led" id="powerLed"></span></div>' +
            '<div class="bnc-cluster">' +
              '<div class="bnc-unit active-probe" data-bnc="ch1" data-guide="bnc-ch1"><div class="bnc-connector"></div><div class="bnc-label">CH1 (X)</div></div>' +
              '<div class="bnc-unit" data-bnc="ch2" data-guide="bnc-ch2"><div class="bnc-connector"></div><div class="bnc-label">CH2 (Y)</div></div>' +
              '<div class="bnc-unit" data-bnc="ext" data-guide="bnc-ext"><div class="bnc-connector"></div><div class="bnc-label">EXT TRIG</div></div>' +
              '<div class="bnc-unit" data-bnc="cal" data-guide="bnc-cal"><div class="bnc-connector"></div><div class="bnc-label">CAL 2V 1kHz</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="signal-source"><div class="ss-title"><span>🔌 مصادر الإشارة (GEN-1 / GEN-2)</span></div>' +
          '<div class="ss-grid-channels">' +
            '<div class="ss-ch-card"><div class="ss-ch-header"><span>مولّد 1</span><span id="gen1Status" style="color:#00ff88">CH1</span></div><div class="ss-controls">' +
              '<div class="ss-group"><label>الموجة</label><div class="ss-wave-btns"><button class="ss-wave-btn active" data-gen="1" data-w="sine">∿</button><button class="ss-wave-btn" data-gen="1" data-w="square">⊓</button><button class="ss-wave-btn" data-gen="1" data-w="triangle">△</button></div></div>' +
              '<div class="ss-group"><label>التردد</label><input type="range" id="g1Freq" min="100" max="5000" step="100" value="1000"><span id="g1FreqVal">1.00 kHz</span></div>' +
              '<div class="ss-group"><label>السعة</label><input type="range" id="g1Amp" min="0.5" max="10" step="0.5" value="5"><span id="g1AmpVal">5.0 Vpp</span></div>' +
            '</div></div>' +
            '<div class="ss-ch-card"><div class="ss-ch-header"><span>مولّد 2</span><span id="gen2Status" style="color:#f2d492">غير موصل</span></div><div class="ss-controls">' +
              '<div class="ss-group"><label>الموجة</label><div class="ss-wave-btns"><button class="ss-wave-btn active" data-gen="2" data-w="square">⊓</button><button class="ss-wave-btn" data-gen="2" data-w="sine">∿</button><button class="ss-wave-btn" data-gen="2" data-w="triangle">△</button></div></div>' +
              '<div class="ss-group"><label>التردد</label><input type="range" id="g2Freq" min="100" max="5000" step="100" value="1000"><span id="g2FreqVal">1.00 kHz</span></div>' +
              '<div class="ss-group"><label>السعة</label><input type="range" id="g2Amp" min="0.5" max="10" step="0.5" value="3"><span id="g2AmpVal">3.0 Vpp</span></div>' +
            '</div></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="element-infographic" id="elementInfographic" role="dialog" aria-live="polite">' +
        '<div class="ei-top"><div><span class="ei-title" id="eiTitle"></span> <span class="ei-badge" id="eiBadge"></span></div><button class="ei-close" id="eiClose" aria-label="إغلاق">✕</button></div>' +
        '<div class="ei-points"><div class="ei-box"><b>المزايا والوظيفة</b><span id="eiBenefit"></span></div><div class="ei-box"><b>نصيحة عملية</b><span id="eiTip"></span></div></div>' +
      '</div>';

    var infoBox = document.getElementById('elementInfographic');
    function showGuide(key){
      var d = GUIDE_DATA[key]; if (!d) return;
      document.getElementById('eiTitle').textContent = d.title;
      document.getElementById('eiBadge').textContent = d.tag;
      document.getElementById('eiBenefit').textContent = d.benefit;
      document.getElementById('eiTip').textContent = d.tip || 'اضبطه وراقب أثره المباشر على الشاشة.';
      infoBox.classList.add('open');
    }
    document.getElementById('eiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });

    document.addEventListener('click', function(e){
      if (!e.target.closest('.value-picker-popup') && !e.target.closest('.knob') && !e.target.closest('.knob-value')){
        document.querySelectorAll('.value-picker-popup').forEach(function(p){ p.remove(); });
      }
    });

    app.addEventListener('click', function(e){
      var gEl = e.target.closest('[data-guide]'); if (!gEl) return;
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
      wrap.innerHTML = '<div class="knob' + (cfg.small ? ' small' : '') + '" tabindex="0" role="slider" aria-label="' + cfg.name + '"><div class="knob-pointer"></div><div class="knob-center"></div></div><div class="knob-label">' + cfg.name + '</div><div class="knob-value"></div>';
      container.appendChild(wrap);
      var knob = wrap.querySelector('.knob');
      var valEl = wrap.querySelector('.knob-value');
      function updateVisual(){
        var pct = cfg.steps.length > 1 ? idx / (cfg.steps.length - 1) : 0;
        knob.style.transform = 'rotate(' + (-135 + pct * 270) + 'deg)';
        valEl.textContent = cfg.format(cfg.steps[idx]);
      }
      function setIdx(i, silent){ idx = Math.max(0, Math.min(cfg.steps.length - 1, i)); updateVisual(); if (!silent) cfg.onChange(cfg.steps[idx]); }
      function showManualPicker(){
        document.querySelectorAll('.value-picker-popup').forEach(function(p){ p.remove(); });
        var pop = document.createElement('div'); pop.className = 'value-picker-popup';
        var commonValues = [], allValues = [];
        cfg.steps.forEach(function(val, sIdx){
          var isCommon = (cfg.name === 'VOLTS/DIV' && COMMON_VOLTS.indexOf(val) !== -1) || (cfg.name === 'TIME/DIV' && COMMON_TIME.indexOf(val) !== -1);
          var item = { val: val, sIdx: sIdx, label: cfg.format(val), isCommon: isCommon };
          if (isCommon) commonValues.push(item);
          allValues.push(item);
        });
        var html = '';
        if (commonValues.length > 0){
          html += '<div class="vpp-section-title">الأكثر استخداماً (تجارب)</div>';
          commonValues.forEach(function(item){ html += '<div class="vpp-item" data-idx="' + item.sIdx + '">' + item.label + ' <span class="vpp-tag">شائع</span></div>'; });
          html += '<div class="vpp-section-title">كل التدريجات</div>';
        }
        allValues.forEach(function(item){ html += '<div class="vpp-item' + (item.sIdx === idx ? ' active' : '') + '" data-idx="' + item.sIdx + '">' + item.label + '</div>'; });
        pop.innerHTML = html; wrap.appendChild(pop);
        pop.querySelectorAll('.vpp-item').forEach(function(item){ item.addEventListener('click', function(e){ e.stopPropagation(); setIdx(parseInt(item.dataset.idx, 10)); pop.remove(); }); });
      }
      knob.addEventListener('click', function(e){ if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; } e.stopPropagation(); showManualPicker(); });
      valEl.addEventListener('click', function(e){ if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; } e.stopPropagation(); showManualPicker(); });
      var startY = 0, startIdx = 0, dragging = false;
      knob.addEventListener('pointerdown', function(e){ if (state.inspectMode){ showGuide(cfg.guideKey || cfg.name); return; } dragging = true; knob._dragged = false; startY = e.clientY; startIdx = idx; knob.setPointerCapture(e.pointerId); knob.classList.add('grabbing'); e.preventDefault(); });
      knob.addEventListener('pointermove', function(e){ if (!dragging) return; var dy = startY - e.clientY; if (Math.abs(dy) > 6) knob._dragged = true; var stepDelta = Math.round(dy / 26); var newIdx = Math.max(0, Math.min(cfg.steps.length - 1, startIdx + stepDelta)); if (newIdx !== idx) setIdx(newIdx); });
      knob.addEventListener('pointerup', function(){ dragging = false; knob.classList.remove('grabbing'); setTimeout(function(){ knob._dragged = false; }, 15); });
      knob.addEventListener('pointercancel', function(){ dragging = false; knob.classList.remove('grabbing'); });
      updateVisual();
      return { setIdx: setIdx };
    }

    var crtRow = document.getElementById('crtKnobs');
    var kInten = buildKnob(crtRow, { name:'INTEN', guideKey:'INTEN', small:true, steps:[25,45,65,85,100], format:function(v){return v+'%';}, initial:3, onChange:function(v){state.crt.intensity=v;render();} });
    var kFocus = buildKnob(crtRow, { name:'FOCUS', guideKey:'FOCUS', small:true, steps:[35,55,75,90,100], format:function(v){return v+'%';}, initial:3, onChange:function(v){state.crt.focus=v;render();} });
    var kRot = buildKnob(crtRow, { name:'ROTATE', guideKey:'ROTATION', small:true, steps:[-3,-1.5,0,1.5,3], format:function(v){return (v>0?'+':'')+v+'°';}, initial:2, onChange:function(v){state.crt.rotation=v;render();} });

    var ch1Knobs = document.getElementById('ch1Knobs');
    var kV1 = buildKnob(ch1Knobs, { name:'VOLTS/DIV', guideKey:'VOLTS/DIV', steps:VOLTS_STEPS, format:fmtV, initial:8, onChange:function(v){state.ch1.voltsDiv=v;render();} });
    var kVar1 = buildKnob(ch1Knobs, { name:'VAR', guideKey:'VAR', small:true, steps:[0.4,0.6,0.8,1.0], format:function(v){return v===1?'CAL':Math.round(v*100)+'%';}, initial:3, onChange:function(v){state.ch1.varGain=v;render();} });
    var kP1 = buildKnob(ch1Knobs, { name:'POSITION', guideKey:'POSITION', steps:POS_STEPS, format:function(v){return v===0?'0':(v>0?'+':'')+v;}, initial:4, onChange:function(v){state.ch1.position=v;render();} });

    var ch2Knobs = document.getElementById('ch2Knobs');
    var kV2 = buildKnob(ch2Knobs, { name:'VOLTS/DIV', guideKey:'VOLTS/DIV', steps:VOLTS_STEPS, format:fmtV, initial:8, onChange:function(v){state.ch2.voltsDiv=v;render();} });
    var kVar2 = buildKnob(ch2Knobs, { name:'VAR', guideKey:'VAR', small:true, steps:[0.4,0.6,0.8,1.0], format:function(v){return v===1?'CAL':Math.round(v*100)+'%';}, initial:3, onChange:function(v){state.ch2.varGain=v;render();} });
    var kP2 = buildKnob(ch2Knobs, { name:'POSITION', guideKey:'POSITION', steps:POS_STEPS, format:function(v){return v===0?'0':(v>0?'+':'')+v;}, initial:2, onChange:function(v){state.ch2.position=v;render();} });

    function setupCouplingBar(id, chKey, incInv){
      var bar = document.getElementById(id);
      ['AC','GND','DC'].forEach(function(mode){
        var btn = document.createElement('button'); btn.className = 'switch-btn' + (state[chKey].coupling===mode?' active':''); btn.textContent = mode;
        btn.addEventListener('click', function(){
          if (state.inspectMode){ showGuide('VOLTS/DIV'); return; }
          state[chKey].coupling = mode;
          bar.querySelectorAll('.switch-btn').forEach(function(b){ if (['AC','GND','DC'].indexOf(b.textContent)!==-1) b.classList.toggle('active', b.textContent===mode); });
          render();
        });
        bar.appendChild(btn);
      });
      if (incInv){
        var invBtn = document.createElement('button'); invBtn.className = 'switch-btn'; invBtn.textContent = 'CH2 INV';
        invBtn.addEventListener('click', function(){ if (state.inspectMode){showGuide('VOLTS/DIV');return;} state.ch2.invert=!state.ch2.invert; invBtn.classList.toggle('active', state.ch2.invert); render(); });
        bar.appendChild(invBtn);
      }
    }
    setupCouplingBar('ch1CouplingBar','ch1',false);
    setupCouplingBar('ch2CouplingBar','ch2',true);

    var vertModeBar = document.getElementById('vertModeBar');
    ['CH1','CH2','DUAL','ADD'].forEach(function(m){
      var btn = document.createElement('button'); btn.className = 'switch-btn' + (state.vertical.mode===m?' active':''); btn.textContent = m;
      btn.addEventListener('click', function(){ if (state.inspectMode){showGuide('VOLTS/DIV');return;} state.vertical.mode=m; vertModeBar.querySelectorAll('.switch-btn').forEach(function(b){ if (['CH1','CH2','DUAL','ADD'].indexOf(b.textContent)!==-1) b.classList.toggle('active', b.textContent===m); }); render(); });
      vertModeBar.appendChild(btn);
    });
    var dualToggle = document.createElement('button'); dualToggle.className='switch-btn'; dualToggle.textContent='ALT';
    dualToggle.addEventListener('click', function(){ if (state.inspectMode){showGuide('VOLTS/DIV');return;} state.vertical.dualMode = state.vertical.dualMode==='ALT'?'CHOP':'ALT'; dualToggle.textContent=state.vertical.dualMode; dualToggle.classList.toggle('active', state.vertical.dualMode==='CHOP'); render(); });
    vertModeBar.appendChild(dualToggle);

    var horizKnobs = document.getElementById('horizKnobs');
    var kT = buildKnob(horizKnobs, { name:'TIME/DIV', guideKey:'TIME/DIV', steps:TIME_STEPS, format:fmtT, initial:10, onChange:function(v){state.horizontal.timeDiv=v;render();} });
    var kHP = buildKnob(horizKnobs, { name:'H-POS', guideKey:'H-POS', small:true, steps:POS_STEPS, format:function(v){return v===0?'0':(v>0?'+':'')+v;}, initial:4, onChange:function(v){state.horizontal.position=v;render();} });

    var horizModeBar = document.getElementById('horizModeBar');
    var magBtn = document.createElement('button'); magBtn.className='switch-btn'; magBtn.textContent='×10 MAG';
    magBtn.addEventListener('click', function(){ if (state.inspectMode){showGuide('TIME/DIV');return;} state.horizontal.mag10=!state.horizontal.mag10; magBtn.classList.toggle('active', state.horizontal.mag10); render(); });
    var xyBtn = document.createElement('button'); xyBtn.className='switch-btn'; xyBtn.textContent='X-Y';
    xyBtn.addEventListener('click', function(){ if (state.inspectMode){showGuide('TIME/DIV');return;} state.horizontal.xyMode=!state.horizontal.xyMode; xyBtn.classList.toggle('active', state.horizontal.xyMode); render(); });
    horizModeBar.appendChild(magBtn); horizModeBar.appendChild(xyBtn);

    var trigKnobs = document.getElementById('trigKnobs');
    var kTr = buildKnob(trigKnobs, { name:'LEVEL', guideKey:'LEVEL', steps:TRIG_STEPS, format:function(v){return v===0?'0 div':(v>0?'+':'')+v+' div';}, initial:4, onChange:function(v){state.trigger.level=v;render();} });
    var slopeBtn = document.createElement('button'); slopeBtn.className='switch-btn active'; slopeBtn.textContent='SLOPE: +'; slopeBtn.style.marginTop='12px';
    slopeBtn.addEventListener('click', function(){ if (state.inspectMode){showGuide('LEVEL');return;} state.trigger.slope = state.trigger.slope==='rising'?'falling':'rising'; slopeBtn.textContent=state.trigger.slope==='rising'?'SLOPE: +':'SLOPE: -'; render(); });
    trigKnobs.appendChild(slopeBtn);

    var trigModeBar = document.getElementById('trigModeBar');
    ['AUTO','NORM','TV-V','TV-H'].forEach(function(tm){
      var b = document.createElement('button'); b.className='switch-btn' + (state.trigger.mode===tm?' active':''); b.textContent=tm;
      b.addEventListener('click', function(){ if (state.inspectMode){showGuide('LEVEL');return;} state.trigger.mode=tm; trigModeBar.querySelectorAll('.switch-btn').forEach(function(el){el.classList.toggle('active', el.textContent===tm);}); render(); });
      trigModeBar.appendChild(b);
    });

    var trigSourceBar = document.getElementById('trigSourceBar');
    ['CH1','CH2','LINE','EXT'].forEach(function(ts){
      var b = document.createElement('button'); b.className='switch-btn' + (state.trigger.source===ts?' active':''); b.textContent=ts;
      b.addEventListener('click', function(){ if (state.inspectMode){showGuide('LEVEL');return;} state.trigger.source=ts; trigSourceBar.querySelectorAll('.switch-btn').forEach(function(el){el.classList.toggle('active', el.textContent===ts);}); render(); });
      trigSourceBar.appendChild(b);
    });

    document.querySelectorAll('.ss-wave-btn').forEach(function(btn){
      btn.addEventListener('click', function(){ var g = btn.dataset.gen==='2'?'gen2':'gen1'; document.querySelectorAll('.ss-wave-btn[data-gen="'+btn.dataset.gen+'"]').forEach(function(b){b.classList.remove('active');}); btn.classList.add('active'); state[g].waveform=btn.dataset.w; render(); });
    });
    document.getElementById('g1Freq').addEventListener('input', function(e){ state.gen1.frequency=parseInt(e.target.value,10); document.getElementById('g1FreqVal').textContent=fmtFreq(state.gen1.frequency); render(); });
    document.getElementById('g1Amp').addEventListener('input', function(e){ state.gen1.amplitude=parseFloat(e.target.value); document.getElementById('g1AmpVal').textContent=state.gen1.amplitude.toFixed(1)+' Vpp'; render(); });
    document.getElementById('g2Freq').addEventListener('input', function(e){ state.gen2.frequency=parseInt(e.target.value,10); document.getElementById('g2FreqVal').textContent=fmtFreq(state.gen2.frequency); render(); });
    document.getElementById('g2Amp').addEventListener('input', function(e){ state.gen2.amplitude=parseFloat(e.target.value); document.getElementById('g2AmpVal').textContent=state.gen2.amplitude.toFixed(1)+' Vpp'; render(); });

    document.getElementById('powerBtn').addEventListener('click', function(e){ if (state.inspectMode){showGuide('crt-screen');return;} state.power=!state.power; e.currentTarget.classList.toggle('off', !state.power); render(); });

    document.querySelectorAll('.bnc-unit').forEach(function(u){
      u.addEventListener('click', function(){
        if (state.inspectMode){ showGuide(u.dataset.guide); return; }
        var which = u.dataset.bnc;
        if (which==='ch1'){ var c1=['gen1','cal','none']; state.ch1.probeSource=c1[(c1.indexOf(state.ch1.probeSource)+1)%c1.length]; }
        else if (which==='ch2'){ var c2=['none','gen2','cal']; state.ch2.probeSource=c2[(c2.indexOf(state.ch2.probeSource)+1)%c2.length]; if (state.ch2.probeSource!=='none'&&state.vertical.mode==='CH1') state.vertical.mode='DUAL'; }
        else if (which==='cal'){ state.ch1.probeSource='cal'; }
        render();
      });
    });

    var scopeEl = document.getElementById('realScope');
    document.getElementById('skinClassicBtn').addEventListener('click', function(){ state.siteSkin=false; scopeEl.classList.remove('site-skin'); this.classList.add('active'); document.getElementById('skinSiteBtn').classList.remove('active'); });
    document.getElementById('skinSiteBtn').addEventListener('click', function(){ state.siteSkin=true; scopeEl.classList.add('site-skin'); this.classList.add('active'); document.getElementById('skinClassicBtn').classList.remove('active'); });
    var inspectBtn = document.getElementById('inspectToggleBtn');
    inspectBtn.addEventListener('click', function(){ state.inspectMode=!state.inspectMode; inspectBtn.classList.toggle('active', state.inspectMode); scopeEl.classList.toggle('inspect-mode', state.inspectMode); if (!state.inspectMode) infoBox.classList.remove('open'); });
    document.getElementById('resetScopeBtn').addEventListener('click', function(){
      state.ch1={voltsDiv:2,varGain:1,position:0,coupling:'DC',probeSource:'gen1'};
      state.ch2={voltsDiv:2,varGain:1,position:-2,coupling:'DC',invert:false,probeSource:'none'};
      state.vertical={mode:'CH1',dualMode:'ALT'}; state.horizontal={timeDiv:0.5,position:0,mag10:false,xyMode:false};
      state.trigger={level:0,slope:'rising',mode:'AUTO',source:'CH1'};
      kInten.setIdx(3,true); kFocus.setIdx(3,true); kRot.setIdx(2,true);
      kV1.setIdx(8,true); kVar1.setIdx(3,true); kP1.setIdx(4,true);
      kV2.setIdx(8,true); kVar2.setIdx(3,true); kP2.setIdx(2,true);
      kT.setIdx(10,true); kHP.setIdx(4,true); kTr.setIdx(4,true);
      render();
    });

    function sampleSource(srcType, tSec){
      if (srcType==='none') return 0;
      if (srcType==='cal') return ((tSec*1000)%1)<0.5?1.0:-1.0;
      var g = srcType==='gen2'?state.gen2:(srcType==='ext'?state.ext:state.gen1);
      var phase = (tSec*g.frequency)%1; if (phase<0) phase+=1;
      var norm = g.waveform==='sine'?Math.sin(phase*2*Math.PI):(g.waveform==='square'?(phase<0.5?1:-1):(phase<0.25?phase*4:(phase<0.75?2-phase*4:phase*4-4)));
      return norm*(g.amplitude/2);
    }
    function evalChannelVolts(chCfg, tSec){ if (chCfg.coupling==='GND') return 0; var v=sampleSource(chCfg.probeSource,tSec); if (chCfg===state.ch2&&state.ch2.invert) v=-v; return v; }

    var canvas = document.getElementById('scopeCanvas'), ctx = canvas.getContext('2d');
    var screenEl = document.getElementById('scopeScreen'), trigLed = document.getElementById('trigLed');

    function drawScope(){
      var W=canvas.width, H=canvas.height; ctx.save(); ctx.clearRect(0,0,W,H);
      if (!state.power){ ctx.fillStyle='#020805'; ctx.fillRect(0,0,W,H); trigLed.classList.remove('locked'); ctx.restore(); return; }
      var intenFactor = state.crt.intensity/100;
      ctx.fillStyle='#071811'; ctx.fillRect(0,0,W,H);
      ctx.translate(W/2,H/2); ctx.rotate((state.crt.rotation*Math.PI)/180); ctx.translate(-W/2,-H/2);
      var DIV_X=10, DIV_Y=8, pxX=W/DIV_X, pxY=H/DIV_Y;
      ctx.strokeStyle='rgba(0,255,136,0.14)'; ctx.lineWidth=1;
      for (var i=1;i<DIV_X;i++){ ctx.beginPath(); ctx.moveTo(i*pxX,0); ctx.lineTo(i*pxX,H); ctx.stroke(); }
      for (var j=1;j<DIV_Y;j++){ ctx.beginPath(); ctx.moveTo(0,j*pxY); ctx.lineTo(W,j*pxY); ctx.stroke(); }
      ctx.strokeStyle='rgba(0,255,136,0.35)'; ctx.beginPath(); ctx.moveTo(W/2,0); ctx.lineTo(W/2,H); ctx.moveTo(0,H/2); ctx.lineTo(W,H/2); ctx.stroke();
      if (state.horizontal.xyMode){
        trigLed.classList.remove('locked');
        var pxVX=pxX/(state.ch1.voltsDiv*state.ch1.varGain), pxVY=pxY/(state.ch2.voltsDiv*state.ch2.varGain);
        var cx=W/2+state.horizontal.position*pxX, cy=H/2-state.ch2.position*pxY;
        ctx.strokeStyle='rgba(0,255,136,'+(0.92*intenFactor)+')'; ctx.lineWidth=2.5; ctx.beginPath();
        for (var k=0;k<=800;k++){ var tXY=(k/800)*0.02; var xPos=cx+evalChannelVolts(state.ch1,tXY)*pxVX; var yPos=cy-evalChannelVolts(state.ch2,tXY)*pxVY; if(k===0) ctx.moveTo(xPos,yPos); else ctx.lineTo(xPos,yPos); }
        ctx.stroke(); ctx.restore(); return;
      }
      var trigCh = state.trigger.source==='CH2'?state.ch2:state.ch1;
      var trigVolts = state.trigger.level*(trigCh.voltsDiv*trigCh.varGain);
      var activeGen = state.trigger.source==='CH2'?state.gen2:(state.trigger.source==='EXT'?state.ext:state.gen1);
      var peakVolts = trigCh.probeSource==='cal'?1:activeGen.amplitude/2;
      var trigOk = Math.abs(trigVolts)<=peakVolts*1.05, t0Sec=0.00037;
      if (state.trigger.mode==='NORM'&&!trigOk){ trigLed.classList.remove('locked'); ctx.restore(); return; }
      if (trigOk){
        trigLed.classList.add('locked');
        var period = 1/Math.max(1, trigCh.probeSource==='cal'?1000:activeGen.frequency);
        for (var s=0;s<200;s++){ var ta=(s/200)*period, tb=((s+1)/200)*period; var va=sampleSource(trigCh.probeSource,ta), vb=sampleSource(trigCh.probeSource,tb);
          if ((state.trigger.slope==='rising'&&va<=trigVolts&&vb>=trigVolts)||(state.trigger.slope==='falling'&&va>=trigVolts&&vb<=trigVolts)){ t0Sec=ta; break; }
        }
      } else trigLed.classList.remove('locked');
      var effTMs = state.horizontal.mag10?(state.horizontal.timeDiv/10):state.horizontal.timeDiv;
      var totalTimeSec = (effTMs*DIV_X)/1000, hOffsetSec = -state.horizontal.position*(effTMs/1000);
      function plotTrace(fnV,vDiv,vGain,posDiv,rgb){ var pxPerV=pxY/(vDiv*vGain), baseY=H/2-posDiv*pxY; ctx.strokeStyle='rgba('+rgb+','+(0.95*intenFactor)+')'; ctx.lineWidth=2.6; ctx.beginPath(); for (var px=0;px<=W;px+=2){ var y=baseY-fnV(t0Sec+hOffsetSec+(px/W)*totalTimeSec)*pxPerV; if(px===0) ctx.moveTo(px,y); else ctx.lineTo(px,y); } ctx.stroke(); }
      if (state.vertical.mode==='CH1'||state.vertical.mode==='DUAL') plotTrace(function(t){return evalChannelVolts(state.ch1,t);},state.ch1.voltsDiv,state.ch1.varGain,state.ch1.position,'0,255,136');
      if (state.vertical.mode==='CH2'||state.vertical.mode==='DUAL') plotTrace(function(t){return evalChannelVolts(state.ch2,t);},state.ch2.voltsDiv,state.ch2.varGain,state.ch2.position,'86,204,242');
      if (state.vertical.mode==='ADD') plotTrace(function(t){return evalChannelVolts(state.ch1,t)+evalChannelVolts(state.ch2,t);},state.ch1.voltsDiv,state.ch1.varGain,state.ch1.position,'242,212,146');
      ctx.restore();
    }
    function updateReadouts(){
      document.getElementById('ch1SrcBadge').textContent = state.ch1.probeSource.toUpperCase();
      document.getElementById('ch2SrcBadge').textContent = state.ch2.probeSource.toUpperCase();
      document.getElementById('gen1Status').textContent = state.ch1.probeSource==='gen1'?'متصل بـ CH1':'غير موصل';
      document.getElementById('gen2Status').textContent = state.ch2.probeSource==='gen2'?'متصل بـ CH2':'غير موصل';
      document.querySelectorAll('.bnc-unit').forEach(function(u){ var b=u.dataset.bnc; u.classList.toggle('active-probe', (b==='ch1'&&state.ch1.probeSource!=='none')||(b==='ch2'&&state.ch2.probeSource!=='none')||(b==='ext'&&state.trigger.source==='EXT')); });
      document.getElementById('rMode').textContent = state.horizontal.xyMode?'X-Y':(state.vertical.mode+' · '+state.ch1.coupling);
      document.getElementById('rVert').textContent = 'CH1: '+fmtV(state.ch1.voltsDiv*state.ch1.varGain)+'/div';
      var effT = state.horizontal.mag10?(state.horizontal.timeDiv/10):state.horizontal.timeDiv;
      document.getElementById('rHoriz').textContent = fmtT(effT)+'/div';
    }
    function render(){ screenEl.classList.toggle('off', !state.power); drawScope(); updateReadouts(); }
    render();
  }

  
  // ============================================================
  // VICTOR VC8045-II — Benchtop Digital Multimeter (19999 counts)
  // ============================================================
  function initVc8045(){
    'use strict';

    var RANGES = {
      VDC: [0.2, 2, 20, 200, 1000],
      VAC: [0.2, 2, 20, 200, 750],
      DCA: [0.002, 0.02, 0.2, 2, 10],
      ACA: [0.002, 0.02, 0.2, 2, 10],
      OHM: [200, 2000, 20000, 200000, 2000000, 20000000],
      CAP: [20e-9, 200e-9, 2e-6, 20e-6, 200e-6],
      CONT: [200],
      DIODE: [2.5],
      HZ: [200, 2000, 20000, 200000],
      TEMP: [100]
    };

    var MODE_LABELS = {
      VDC: 'DC V', VAC: 'AC V (TRMS)', DCA: 'DC A', ACA: 'AC A (TRMS)',
      OHM: 'Ω', CAP: 'CAP', CONT: 'CONT •)))', DIODE: 'DIODE →|', HZ: 'Hz', TEMP: '°C'
    };

    var ELEMENTS = [
      {id:'bat9',    label:'بطارية 9V',             icon:'🔋', type:'dc-source', v:9,    rint:0.5},
      {id:'src10',   label:'مصدر 10V DC دقيق',       icon:'⚡', type:'dc-source', v:10,   rint:0.05},
      {id:'src220',  label:'مصدر 220V~ 50Hz',       icon:'🏭', type:'ac-source', v:220,  freq:50},
      {id:'sig1k',   label:'إشارة 12V~ 1kHz',        icon:'〰️', type:'ac-source', v:12,   freq:1000},
      {id:'r220',    label:'مقاومة 220Ω (±1%)',     icon:'🟫', type:'resistor',  r:220},
      {id:'r1k',     label:'مقاومة 1kΩ',            icon:'🟫', type:'resistor',  r:1000},
      {id:'r10k',    label:'مقاومة 10kΩ',           icon:'🟫', type:'resistor',  r:10000},
      {id:'cap100u', label:'مكثف 100µF',            icon:'⚪', type:'capacitor', c:100e-6},
      {id:'cap10n',  label:'مكثف 10nF',             icon:'⚪', type:'capacitor', c:10e-9},
      {id:'led',     label:'LED أحمر (1.8V)',       icon:'🔴', type:'diode',     vf:1.8},
      {id:'diode',   label:'دايود 1N4007 (0.65V)',  icon:'▶️', type:'diode',     vf:0.65},
      {id:'wire',    label:'سلك (قصر 0.015Ω)',      icon:'➰', type:'wire',      r:0.015},
      {id:'open',    label:'دائرة مفتوحة',          icon:'✂️', type:'open'},
      {id:'load',    label:'حمل تيار 40mA',         icon:'💡', type:'current-load', i:0.04, vDrop:9},
      {id:'tempProbe', label:'مجس حرارة 25.4°C',    icon:'🌡️', type:'temp',      c:25.4}
    ];

    var GUIDE_DATA = {
      'vc-screen': { title:'شاشة VFD/LCD (19999 عدّة)', tag:'العرض', benefit:'تعرض 5 أرقام دقيقة مع الوحدات ومؤشرات AUTO / MAN / TRMS / HOLD / REL / MAX / MIN.', tip:'دقة 0.01mV على مدى 200mV — أدق بـ 10 مرات من الأفوميتر المحمول.' },
      'vc-dial':   { title:'مفتاح الوظيفة الدوّار', tag:'اختيار القياس', benefit:'يحدد نوع القياس: V⎓ · V~ · A⎓ · A~ · Ω · F · Hz · °C · استمرارية · دايود.', tip:'ابدأ دائماً بأعلى مدى ثم انزل — أو استخدم AUTO.' },
      'vc-btns':   { title:'أزرار الوظائف', tag:'التحكم', benefit:'DC/AC للتبديل · AUTO/MAN للمدى · RANGE ▲▼ يدوي · HOLD تثبيت · REL صفر نسبي · MAX/MIN · RATE (S/M/F).', tip:'HOLD مفيد لتوثيق القراءة، وREL لقياس الفروق الدقيقة.' },
      'vc-jacks':  { title:'منافذ Banana الأربعة', tag:'التوصيل', benefit:'10A (أحمر) · mA (أحمر) · COM (أسود) · VΩHz/CAP/°C (أحمر).', tip:'لا تقِس جهداً على مدخل 10A أو mA — يحرق الفيوز.' },
      'vc-board':  { title:'لوحة الاختبار المكتبية', tag:'العناصر', benefit:'عناصر دقيقة قابلة للنقر مع مجسّات A و B.', tip:'جرّب قياس 1kHz على وضع Hz، و10nF على وضع CAP.' }
    };

    var state = {
      power: true,
      mode: 'VDC',
      auto: true,
      rangeIdx: 1,
      hold: false, holdValue: null,
      rel: false, relOffset: 0,
      maxMin: { active: false, min: Infinity, max: -Infinity },
      rate: 'M',
      redProbe: { el: null, term: null },
      blackProbe: { el: null, term: null },
      activeProbe: 'red',
      fuseBlown: false,
      capStart: null, capKey: null,
      inspectMode: false,
      lastReading: { text: '---', unit: '', value: NaN }
    };

    function fmtOhm(r){
      if (r >= 1e6) return (r / 1e6).toFixed(4) + ' MΩ';
      if (r >= 1e3) return (r / 1e3).toFixed(3) + ' kΩ';
      return r.toFixed(2) + ' Ω';
    }

    var dialModes = ['VDC','VAC','DCA','ACA','OHM','CAP','CONT','DIODE','HZ','TEMP'];
    var dialHtml = '';
    dialModes.forEach(function(m, i){
      var ang = -135 + (i / (dialModes.length - 1)) * 270;
      var rad = ang * Math.PI / 180, R = 90;
      var x = 115 + R * Math.sin(rad), y = 115 - R * Math.cos(rad);
      dialHtml += '<button class="vc-dial-lbl' + (m === state.mode ? ' active' : '') + '" data-mode="' + m + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px">' + MODE_LABELS[m].split(' ')[0] + '</button>';
    });

    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الأفوميتر المكتبي — VICTOR VC8045-II</h1>' +
        '<p>BENCHTOP TRUE RMS MULTIMETER · 19999 COUNTS · 0.01mV · 10MΩ</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a>' +
        '<a href="sim.html?id=victor-88a">🔎 أفوميتر محمول</a>' +
        '<a href="sim.html?id=victor-vc8045ii" class="active">📊 أفوميتر مكتبي</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005">🔋 باور سبلاي تناظري</a>' +
        '<a href="sim.html?id=tp1305ec">⚡ باور سبلاي رقمي</a>' +
      '</div>' +
      '<div class="sim-ux-bar">' +
        '<div class="sim-ux-group">' +
          '<button class="ux-pill-btn" id="vcInspectBtn">🔍 شرح العناصر</button>' +
          '<button class="ux-pill-btn" id="vcResetBtn">↺ ضبط افتراضي</button>' +
        '</div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="vc-chassis" id="realVc">' +
          '<span class="m-screw tl"></span><span class="m-screw tr"></span><span class="m-screw bl"></span><span class="m-screw br"></span>' +
          '<div class="vc-top">' +
            '<div class="vc-brand">VICTOR</div>' +
            '<div class="vc-model">VC8045-II · 19999 COUNTS · TRUE RMS · SN 8045-2024</div>' +
          '</div>' +
          '<div class="vc-face">' +
            '<div class="vc-display-col">' +
              '<div class="vc-lcd-bezel" data-guide="vc-screen">' +
                '<div class="vc-lcd">' +
                  '<div class="vc-ind">' +
                    '<span id="vcIndAuto">AUTO</span>' +
                    '<span id="vcIndMan">MAN</span>' +
                    '<span id="vcIndTrms">TRMS</span>' +
                    '<span id="vcIndHold">HOLD</span>' +
                    '<span id="vcIndRel">REL</span>' +
                    '<span id="vcIndMax">MAX</span>' +
                    '<span id="vcIndMin">MIN</span>' +
                    '<span id="vcIndBeep">🔊</span>' +
                  '</div>' +
                  '<div class="vc-digits" id="vcDigits">---</div>' +
                  '<div class="vc-unit-row"><span id="vcUnit"></span><span id="vcModeTag">DC V</span><span id="vcRateTag">M</span></div>' +
                '</div>' +
              '</div>' +
              '<div class="vc-btn-bar" data-guide="vc-btns">' +
                '<button class="vc-btn" id="vcDcAcBtn">DC/AC</button>' +
                '<button class="vc-btn active" id="vcAutoBtn">AUTO</button>' +
                '<button class="vc-btn" id="vcRangeUp">RANGE ▲</button>' +
                '<button class="vc-btn" id="vcRangeDn">RANGE ▼</button>' +
                '<button class="vc-btn" id="vcHoldBtn">HOLD</button>' +
                '<button class="vc-btn" id="vcRelBtn">REL</button>' +
                '<button class="vc-btn" id="vcMaxMinBtn">MAX/MIN</button>' +
                '<button class="vc-btn" id="vcRateBtn">RATE: M</button>' +
                '<button class="vc-btn on" id="vcPwrBtn">POWER</button>' +
              '</div>' +
            '</div>' +
            '<div class="vc-dial-col" data-guide="vc-dial">' +
              '<div class="vc-dial-wrap">' +
                dialHtml +
                '<div class="vc-dial-knob" id="vcDialKnob"><div class="vc-dial-bar"></div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="vc-bottom">' +
            '<div class="vc-jacks" data-guide="vc-jacks">' +
              '<div class="vc-jack"><div class="vc-hole red"></div><span>10A</span></div>' +
              '<div class="vc-jack"><div class="vc-hole red"></div><span>mA</span></div>' +
              '<div class="vc-jack"><div class="vc-hole black"></div><span>COM</span></div>' +
              '<div class="vc-jack"><div class="vc-hole red"></div><span>VΩHz</span></div>' +
            '</div>' +
            '<div class="vc-feet">19999 counts · 0.05% VDC · 10A · True RMS</div>' +
          '</div>' +
        '</div>' +
        '<div class="vc-board" data-guide="vc-board">' +
          '<div class="vc-board-title">🔌 لوحة الاختبار المكتبية — 15 عنصراً</div>' +
          '<div class="vc-probes-bar">' +
            '<button class="mm-probe-btn red active" id="vcRedBtn">🔴 المجس الأحمر</button>' +
            '<button class="mm-probe-btn black" id="vcBlackBtn">⚫ المجس الأسود</button>' +
          '</div>' +
          '<div class="vc-elements" id="vcElements"></div>' +
          '<div class="mm-message" id="vcMessage">اختر وظيفة، ثم ضع المجسّين على عنصر.</div>' +
        '</div>' +
      '</div>' +
      '<div class="element-infographic" id="vcInfoBox" role="dialog" aria-live="polite">' +
        '<div class="ei-top"><div><span class="ei-title" id="vcEiTitle"></span> <span class="ei-badge" id="vcEiBadge"></span></div>' +
        '<button class="ei-close" id="vcEiClose">✕</button></div>' +
        '<div class="ei-points"><div class="ei-box"><b>المزايا والوظيفة</b><span id="vcEiBenefit"></span></div>' +
        '<div class="ei-box"><b>نصيحة عملية</b><span id="vcEiTip"></span></div></div>' +
      '</div>';

    var infoBox = document.getElementById('vcInfoBox');
    function showGuide(key){
      var d = GUIDE_DATA[key]; if (!d) return;
      document.getElementById('vcEiTitle').textContent = d.title;
      document.getElementById('vcEiBadge').textContent = d.tag;
      document.getElementById('vcEiBenefit').textContent = d.benefit;
      document.getElementById('vcEiTip').textContent = d.tip;
      infoBox.classList.add('open');
    }
    document.getElementById('vcEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });
    app.addEventListener('click', function(e){
      var gEl = e.target.closest('[data-guide]');
      if (!gEl || !state.inspectMode) return;
      showGuide(gEl.dataset.guide);
      e.stopPropagation(); e.preventDefault();
    }, true);

    var elContainer = document.getElementById('vcElements');
    ELEMENTS.forEach(function(el){
      var card = document.createElement('div');
      card.className = 'mm-element'; card.dataset.el = el.id;
      card.innerHTML = '<div class="mm-el-icon">' + el.icon + '</div><div class="mm-el-label">' + el.label + '</div>' +
        '<div class="mm-el-pads"><button class="mm-pad" data-el="' + el.id + '" data-term="A">A</button>' +
        '<button class="mm-pad" data-el="' + el.id + '" data-term="B">B</button></div>';
      elContainer.appendChild(card);
    });

    function resetCapTimer(){ state.capStart = null; state.capKey = null; }

    function currentRangeVal(){
      var arr = RANGES[state.mode] || [1];
      var idx = state.rangeIdx;
      if (idx < 0 || idx >= arr.length) idx = arr.length - 1;
      return arr[idx];
    }

    function setMode(m){
      state.mode = m;
      state.rangeIdx = 0;
      state.auto = true;
      document.getElementById('vcAutoBtn').classList.add('active');
      var idx = dialModes.indexOf(m);
      if (idx >= 0){
        var ang = -135 + (idx / (dialModes.length - 1)) * 270;
        document.getElementById('vcDialKnob').style.transform = 'rotate(' + ang + 'deg)';
      }
      document.querySelectorAll('.vc-dial-lbl').forEach(function(b){
        b.classList.toggle('active', b.dataset.mode === m);
      });
      resetCapTimer();
      render();
    }

    document.querySelectorAll('.vc-dial-lbl').forEach(function(btn){
      btn.addEventListener('click', function(e){
        if (state.inspectMode){ showGuide('vc-dial'); return; }
        e.stopPropagation();
        setMode(btn.dataset.mode);
      });
    });

    function setActiveProbe(which){
      state.activeProbe = which;
      document.getElementById('vcRedBtn').classList.toggle('active', which === 'red');
      document.getElementById('vcBlackBtn').classList.toggle('active', which === 'black');
    }
    document.getElementById('vcRedBtn').addEventListener('click', function(){ setActiveProbe('red'); });
    document.getElementById('vcBlackBtn').addEventListener('click', function(){ setActiveProbe('black'); });

    document.querySelectorAll('.vc-elements .mm-pad, .vc-board .mm-pad').forEach(function(pad){
      pad.addEventListener('click', function(e){
        if (state.inspectMode){ showGuide('vc-board'); return; }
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

    document.getElementById('vcPwrBtn').addEventListener('click', function(){
      state.power = !state.power;
      this.classList.toggle('on', state.power);
      render();
    });

    document.getElementById('vcDcAcBtn').addEventListener('click', function(){
      var m = state.mode;
      if (m === 'VDC') setMode('VAC');
      else if (m === 'VAC') setMode('VDC');
      else if (m === 'DCA') setMode('ACA');
      else if (m === 'ACA') setMode('DCA');
    });

    document.getElementById('vcAutoBtn').addEventListener('click', function(){
      state.auto = !state.auto;
      this.classList.toggle('active', state.auto);
      document.getElementById('vcIndAuto').classList.toggle('on', state.auto);
      document.getElementById('vcIndMan').classList.toggle('on', !state.auto);
      render();
    });

    document.getElementById('vcRangeUp').addEventListener('click', function(){
      var arr = RANGES[state.mode] || [1];
      if (state.rangeIdx < arr.length - 1){ state.rangeIdx++; state.auto = false; document.getElementById('vcAutoBtn').classList.remove('active'); render(); }
    });
    document.getElementById('vcRangeDn').addEventListener('click', function(){
      if (state.rangeIdx > 0){ state.rangeIdx--; state.auto = false; document.getElementById('vcAutoBtn').classList.remove('active'); render(); }
    });

    document.getElementById('vcHoldBtn').addEventListener('click', function(){
      state.hold = !state.hold;
      state.holdValue = state.hold ? Object.assign({}, state.lastReading) : null;
      this.classList.toggle('active', state.hold);
      render();
    });
    document.getElementById('vcRelBtn').addEventListener('click', function(){
      state.rel = !state.rel;
      state.relOffset = (state.rel && !isNaN(state.lastReading.value)) ? state.lastReading.value : 0;
      this.classList.toggle('active', state.rel);
      render();
    });
    document.getElementById('vcMaxMinBtn').addEventListener('click', function(){
      if (!state.maxMin.active) state.maxMin = { active: true, min: Infinity, max: -Infinity };
      else state.maxMin.active = false;
      this.classList.toggle('active', state.maxMin.active);
      render();
    });
    document.getElementById('vcRateBtn').addEventListener('click', function(){
      var order = ['S', 'M', 'F'];
      state.rate = order[(order.indexOf(state.rate) + 1) % order.length];
      this.textContent = 'RATE: ' + state.rate;
      document.getElementById('vcRateTag').textContent = state.rate;
      render();
    });

    var vcInspect = document.getElementById('vcInspectBtn');
    vcInspect.addEventListener('click', function(){
      state.inspectMode = !state.inspectMode;
      vcInspect.classList.toggle('active', state.inspectMode);
      document.getElementById('realVc').classList.toggle('inspect-mode', state.inspectMode);
      if (!state.inspectMode) infoBox.classList.remove('open');
    });

    document.getElementById('vcResetBtn').addEventListener('click', function(){
      state.power = true; state.hold = false; state.holdValue = null;
      state.rel = false; state.relOffset = 0;
      state.maxMin = { active: false, min: Infinity, max: -Infinity };
      state.redProbe = { el: null, term: null }; state.blackProbe = { el: null, term: null };
      state.activeProbe = 'red'; state.fuseBlown = false; state.rate = 'M';
      state.capStart = null; state.capKey = null;
      document.getElementById('vcHoldBtn').classList.remove('active');
      document.getElementById('vcRelBtn').classList.remove('active');
      document.getElementById('vcMaxMinBtn').classList.remove('active');
      document.getElementById('vcPwrBtn').classList.add('on');
      document.getElementById('vcRateBtn').textContent = 'RATE: M';
      setActiveProbe('red');
      setMode('VDC');
    });

    function computeReading(){
      if (state.fuseBlown) return { value: NaN, unit: '', text: 'FUSE', error: 'fuse' };
      if (!state.power) return { value: NaN, unit: '', text: '---', message: 'الجهاز مطفأ — اضغط POWER.' };
      var rp = state.redProbe, bp = state.blackProbe;
      if (!rp.el || !bp.el) return { value: NaN, unit: '', text: '---', message: 'ضع المجسّين على طرفَي عنصر.' };
      if (rp.el !== bp.el) return { value: NaN, unit: '', text: '---', message: 'المجسّان على عنصرين مختلفين.' };
      var el = ELEMENTS.find(function(e){ return e.id === rp.el; });
      if (!el) return { value: NaN, unit: '', text: '---' };
      var sign = (rp.term === 'A') ? 1 : -1;
      var range = currentRangeVal();

      // حماية الفيوز عند القياس على مصدر جهد عالٍ في أوضاع المقاومة/التيار
      if ((state.mode === 'OHM' || state.mode === 'CONT' || state.mode === 'DIODE' || state.mode === 'CAP') &&
          (el.type === 'dc-source' || el.type === 'ac-source') && el.v >= 5){
        state.fuseBlown = true;
        return { value: NaN, unit: '', text: 'FUSE', message: '💥 انفجر الفيوز الداخلي! لا تقِس Ω أو F على مصدر جهد.', error: 'fuse' };
      }
      if ((state.mode === 'DCA' || state.mode === 'ACA') && (el.type === 'dc-source' || el.type === 'ac-source') && el.v >= 5){
        state.fuseBlown = true;
        return { value: NaN, unit: '', text: 'FUSE', message: '💥 قصر — انفجر الفيوز! الأمبيرميتر يوصل على التوالي.', error: 'fuse' };
      }

      if (state.mode === 'VDC'){
        var vin = 0;
        if (el.type === 'dc-source') {
          var zin = (range <= 0.2) ? 1e9 : 10e6;
          vin = el.v * zin / (zin + (el.rint || 0));
        } else if (el.type === 'current-load') {
          vin = el.vDrop;
        } else if (el.type === 'ac-source') {
          vin = 0;
        }
        var val = sign * vin;
        var unit = range <= 0.2 ? 'mV' : 'V';
        var dispVal = range <= 0.2 ? val * 1000 : val;
        var text = Math.abs(dispVal) > range * 1.05 ? 'OL' : dispVal.toFixed(range <= 0.2 ? 2 : 3);
        return { value: val, unit: unit, text: text };
      }

      if (state.mode === 'VAC'){
        if (el.type === 'ac-source'){
          var vrms = el.v;
          var unit2 = range <= 0.2 ? 'mV' : 'V';
          var d2 = range <= 0.2 ? vrms * 1000 : vrms;
          return { value: vrms, unit: unit2, text: d2.toFixed(2) };
        }
        return { value: 0, unit: 'V~', text: '0.000' };
      }

      if (state.mode === 'OHM'){
        if (el.type === 'resistor' || el.type === 'wire'){
          if (state.auto){
            var arr = RANGES.OHM;
            var pick = arr.length - 1;
            for (var i = 0; i < arr.length; i++){ if (el.r <= arr[i]){ pick = i; break; } }
            state.rangeIdx = pick;
            range = arr[pick];
          }
          if (el.r > range * 1.05) return { value: NaN, unit: 'Ω', text: 'OL' };
          return { value: el.r, unit: 'Ω', text: fmtOhm(el.r) };
        }
        if (el.type === 'open') return { value: NaN, unit: 'Ω', text: 'OL' };
        if (el.type === 'diode') return sign === 1 ? { value: 400, unit: 'Ω', text: '400.0 Ω' } : { value: NaN, unit: 'Ω', text: 'OL' };
        if (el.type === 'capacitor'){
          if (state.capKey !== el.id){ state.capKey = el.id; state.capStart = Date.now(); }
          var sec = (Date.now() - state.capStart) / 1000;
          var rv = 100 * Math.pow(120, sec);
          return rv > 2e7 ? { value: NaN, unit: 'Ω', text: 'OL' } : { value: rv, unit: 'Ω', text: fmtOhm(rv) };
        }
        return { value: 0, unit: 'Ω', text: '0.000 Ω' };
      }

      if (state.mode === 'CONT'){
        if (el.type === 'wire') return { value: el.r, unit: 'Ω', text: fmtOhm(el.r), beep: true };
        if (el.type === 'resistor') return { value: el.r, unit: 'Ω', text: fmtOhm(el.r), beep: el.r < 30 };
        if (el.type === 'open') return { value: NaN, unit: 'Ω', text: 'OL', beep: false };
        return { value: NaN, unit: 'Ω', text: 'OL', beep: false };
      }

      if (state.mode === 'DIODE'){
        if (el.type === 'diode' || el.type === 'led'){
          return sign === 1 ? { value: el.vf, unit: 'V', text: el.vf.toFixed(3), beep: true } : { value: NaN, unit: 'V', text: 'OL' };
        }
        if (el.type === 'wire') return { value: 0.015, unit: 'V', text: '0.015', beep: true };
        return { value: NaN, unit: 'V', text: 'OL' };
      }

      if (state.mode === 'DCA' || state.mode === 'ACA'){
        if (el.type === 'current-load'){
          var cur = el.i;
          var unit3 = range < 1 ? 'mA' : 'A';
          var d3 = range < 1 ? cur * 1000 : cur;
          return { value: cur, unit: unit3, text: d3.toFixed(range < 0.02 ? 3 : 2) };
        }
        return { value: 0, unit: range < 1 ? 'mA' : 'A', text: '0.000' };
      }

      if (state.mode === 'CAP'){
        if (el.type === 'capacitor'){
          var uF = el.c * 1e6;
          var u = el.c < 1e-6 ? 'nF' : 'µF';
          var valC = el.c < 1e-6 ? el.c * 1e9 : uF;
          return { value: el.c, unit: u, text: valC.toFixed(2) };
        }
        return { value: 0, unit: 'µF', text: '0.00' };
      }

      if (state.mode === 'HZ'){
        if (el.type === 'ac-source'){
          var f = el.freq || 50;
          return { value: f, unit: 'Hz', text: f.toFixed(2) };
        }
        return { value: 0, unit: 'Hz', text: '0.000' };
      }

      if (state.mode === 'TEMP'){
        if (el.type === 'temp'){
          var tc = el.c;
          return { value: tc, unit: '°C', text: tc.toFixed(1) };
        }
        return { value: 25.0, unit: '°C', text: '25.0' };
      }

      return { value: NaN, unit: '', text: '---' };
    }

    function render(){
      var r = computeReading();
      if (state.rel && !isNaN(r.value)) {
        r = Object.assign({}, r, { value: r.value - state.relOffset, text: (r.value - state.relOffset).toFixed(3) });
      }
      if (state.maxMin.active && !isNaN(r.value)){
        if (r.value < state.maxMin.min) state.maxMin.min = r.value;
        if (r.value > state.maxMin.max) state.maxMin.max = r.value;
      }
      state.lastReading = r;
      var display = (state.hold && state.holdValue) ? state.holdValue : r;

      document.getElementById('vcDigits').textContent = state.power ? (display.text || '---') : '';
      document.getElementById('vcUnit').textContent = state.power ? (display.unit || '') : '';
      document.getElementById('vcModeTag').textContent = MODE_LABELS[state.mode] || state.mode;

      document.getElementById('vcIndAuto').classList.toggle('on', state.auto);
      document.getElementById('vcIndMan').classList.toggle('on', !state.auto);
      document.getElementById('vcIndTrms').classList.toggle('on', state.mode === 'VAC' || state.mode === 'ACA');
      document.getElementById('vcIndHold').classList.toggle('on', state.hold);
      document.getElementById('vcIndRel').classList.toggle('on', state.rel);
      document.getElementById('vcIndMax').classList.toggle('on', state.maxMin.active);
      document.getElementById('vcIndMin').classList.toggle('on', state.maxMin.active);
      document.getElementById('vcIndBeep').classList.toggle('on', !!display.beep);

      var msgEl = document.getElementById('vcMessage');
      msgEl.className = 'mm-message';
      if (r.error === 'fuse'){ msgEl.classList.add('error'); msgEl.textContent = r.message; }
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
          txt += ' | MAX: ' + state.maxMin.max.toFixed(3) + ' · MIN: ' + state.maxMin.min.toFixed(3);
        }
        msgEl.textContent = txt;
      }

      document.querySelectorAll('.vc-board .mm-pad').forEach(function(pad){
        pad.classList.toggle('red-attached', state.redProbe.el === pad.dataset.el && state.redProbe.term === pad.dataset.term);
        pad.classList.toggle('black-attached', state.blackProbe.el === pad.dataset.el && state.blackProbe.term === pad.dataset.term);
      });
      document.querySelectorAll('.vc-board .mm-element').forEach(function(card){
        card.classList.toggle('connected', state.redProbe.el === card.dataset.el && state.blackProbe.el === card.dataset.el);
      });
    }

    setInterval(function(){
      if (state.capKey && (state.mode === 'OHM' || state.mode === 'CONT')) render();
    }, 300);

    setMode('VDC');
    setActiveProbe('red');
    render();
  }

  // ============================================================
  // Ahl Al Kawther TP-1305EC — Digital Regulated DC Power Supply
  // ============================================================
  function initTp1305(){
    'use strict';
    /* tp-close-handler-added */
    document.addEventListener('click', function(e){
      if (!e.target.closest('.tp-value-picker') && !e.target.closest('.tp-knob')){
        document.querySelectorAll('.tp-value-picker').forEach(function(p){ p.remove(); });
      }
    });


    var V_STEPS = [];
    for (var v = 0; v <= 30.05; v += 0.1) V_STEPS.push(Math.round(v * 10) / 10);
    var I_STEPS = [];
    for (var i = 0; i <= 5.01; i += 0.05) I_STEPS.push(Math.round(i * 100) / 100);

    var GUIDE_DATA = {
      'tp-v': { title:'شاشة الجهد (VOLTS)', tag:'عرض 7-Segment', benefit:'تعرض جهد الخرج الفعلي (0.0–30.0V) أو الجهد المضبوط مسبقاً عند فصل الخرج.', tip:'عند دخول الجهاز في وضع CC، راقب انخفاض الجهد هنا.' },
      'tp-a': { title:'شاشة التيار (AMPS)', tag:'عرض 7-Segment', benefit:'تعرض التيار المسحوب فعلياً من الحمل (0.00–5.00A).', tip:'قفزة التيار عند توصيل الحمل تكشف القصر فوراً.' },
      'tp-cv': { title:'مؤشر C.V. (ثبات الجهد)', tag:'وضع التشغيل', benefit:'يضيء أخضر عندما يعمل المصدر بجهد ثابت (الحمل يسحب أقل من حد التيار).', tip:'هذا هو الوضع الطبيعي لمعظم الدوائر.' },
      'tp-cc': { title:'مؤشر C.C. (ثبات التيار)', tag:'وضع الحماية', benefit:'يضيء أحمر عند بلوغ حد التيار؛ ينخفض الجهد تلقائياً ويظل التيار ثابتاً.', tip:'ممتاز لشحن البطاريات وحماية الدوائر من القصر.' },
      'tp-vk': { title:'مقبض الجهد (VOLTAGE)', tag:'0–30V', benefit:'يضبط جهد الخرج بدقة 0.1V. يدور 0–30V.', tip:'اضبط الجهد قبل تشغيل الخرج (OUTPUT ON).' },
      'tp-ik': { title:'مقبض حد التيار (CURRENT)', tag:'0–5.00A', benefit:'يضبط الحد الأقصى للتيار. عند تجاوزه ينتقل الجهاز لوضع CC.', tip:'اضبطه على 1.5× التيار المتوقع للحمل.' },
      'tp-out': { title:'مفتاح الخرج (OUTPUT ON/OFF)', tag:'تشغيل إلكتروني', benefit:'يصل/يفصل جهد الخرج دون الحاجة لإطفاء الجهاز كاملاً.', tip:'أطفئ الخرج قبل توصيل أو فصل الأحمال.' },
      'tp-pwr': { title:'مفتاح الطاقة (POWER)', tag:'الرئيسي', benefit:'يشغّل الجهاز ويضيء الشاشتين.', tip:'أطفئه قبل أي تعديل في التوصيلات.' },
      'tp-terms': { title:'أطراف الخرج (+ / − / GND)', tag:'التوصيل', benefit:'أحمر للموجب +، أسود للسالب −، أخضر للأرضي GND.', tip:'التزم بالقطبية — العكس قد يحرق الحساسات.' },
      'tp-board': { title:'لوحة الأحمال', tag:'اختبار', benefit:'اختر مقاومة أو LED أو قصر لترى سلوك CV/CC والحماية الحرارية.', tip:'جرّب LED مع 12V لترى الاحتراق، و5Ω مع 5A لترى الحماية الحرارية.' }
    };

    var state = {
      power: false,
      outOn: false,
      vSet: 12.0,
      iSet: 2.00,
      load: null,
      inspectMode: false,
      ledBurnt: false,
      ledOver: 0,
      heat: 0,
      thermalLock: false
    };

    function fmtV(v){ return v.toFixed(1); }
    function fmtI(a){ return a.toFixed(2); }
    function loadLabel(r){
      if (r === null) return 'مفتوح (∞)';
      if (r === 0) return 'قصر (0 Ω)';
      if (r === 'led') return 'LED (1.8V · 330Ω)';
      if (r === 'lamp') return 'مصباح 12V (6.8Ω)';
      return r + ' Ω';
    }

    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الباور سبلاي الرقمي — Ahl Al Kawther TP-1305EC</h1>' +
        '<p>DIGITAL DC POWER SUPPLY · 0–30V · 0–5A · شاشات LED + حماية CC</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a>' +
        '<a href="sim.html?id=victor-88a">🔎 أفوميتر محمول</a>' +
        '<a href="sim.html?id=victor-vc8045ii">📊 أفوميتر مكتبي</a>' +
        '<a href="sim.html?id=lwdqgs-apr3005">🔋 باور سبلاي تناظري</a>' +
        '<a href="sim.html?id=tp1305ec" class="active">⚡ باور سبلاي رقمي</a>' +
      '</div>' +
      '<div class="sim-ux-bar">' +
        '<div class="sim-ux-group">' +
          '<button class="ux-pill-btn" id="tpInspectBtn">🔍 شرح العناصر</button>' +
          '<button class="ux-pill-btn" id="tpResetBtn">↺ ضبط افتراضي</button>' +
          '<button class="ux-pill-btn" id="tpRepairBtn">🔧 استبدال التالف</button>' +
        '</div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="tp-chassis" id="realTp">' +
          '<span class="m-screw tl"></span><span class="m-screw tr"></span><span class="m-screw bl"></span><span class="m-screw br"></span>' +
          '<div class="tp-top">' +
            '<div class="tp-brand"><span class="tp-logo">⚡</span> Ahl Al Kawther</div>' +
            '<div class="tp-model">TP-1305EC · DIGITAL DC POWER SUPPLY · 30V / 5A · SN 2024</div>' +
          '</div>' +
          '<div class="tp-face">' +
            '<div class="tp-displays">' +
              '<div class="tp-disp-box" data-guide="tp-v">' +
                '<div class="tp-disp-lbl">VOLTS <span>V</span></div>' +
                '<div class="tp-led-display green" id="tpVoltsDisp">--.-</div>' +
              '</div>' +
              '<div class="tp-disp-box" data-guide="tp-a">' +
                '<div class="tp-disp-lbl">AMPS <span>A</span></div>' +
                '<div class="tp-led-display red" id="tpAmpsDisp">-.--</div>' +
              '</div>' +
              '<div class="tp-status-col">' +
                '<div class="tp-led-ind" id="tpCvLed"><span class="dot"></span>C.V.</div>' +
                '<div class="tp-led-ind" id="tpCcLed"><span class="dot"></span>C.C.</div>' +
                '<div class="tp-led-ind" id="tpOutLed"><span class="dot"></span>OUT</div>' +
              '</div>' +
            '</div>' +
            '<div class="tp-knobs-row">' +
              '<div class="tp-knob-wrap" data-guide="tp-vk" id="tpVKnobWrap"></div>' +
              '<div class="tp-knob-wrap" data-guide="tp-ik" id="tpIKnobWrap"></div>' +
            '</div>' +
            '<div class="tp-controls-row">' +
              '<button class="tp-out-btn off" id="tpOutBtn" data-guide="tp-out"><span>OUTPUT</span><small id="tpOutBtnLbl">OFF</small></button>' +
              '<div class="tp-terms" data-guide="tp-terms">' +
                '<div class="tp-term-wrap"><div class="tp-term red"><span>+</span></div><small>+</small></div>' +
                '<div class="tp-term-wrap"><div class="tp-term black"><span>−</span></div><small>−</small></div>' +
                '<div class="tp-term-wrap"><div class="tp-term green"><span>GND</span></div><small>GND</small></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tp-bottom">' +
            '<button class="tp-power-btn off" id="tpPowerBtn" data-guide="tp-pwr"><span>⏻ POWER</span></button>' +
            '<span class="tp-power-led" id="tpPowerLed"></span>' +
            '<div class="tp-serial">SER: TP1305EC-2024-088</div>' +
          '</div>' +
        '</div>' +
        '<div class="tp-board" data-guide="tp-board">' +
          '<div class="tp-board-title">🔌 لوحة الأحمال — اختر حملاً</div>' +
          '<div class="plb-grid tp-load-grid">' +
            '<button class="plb-item active" data-load="null">مفتوح (∞)</button>' +
            '<button class="plb-item" data-load="100">100 Ω</button>' +
            '<button class="plb-item" data-load="47">47 Ω</button>' +
            '<button class="plb-item" data-load="22">22 Ω</button>' +
            '<button class="plb-item" data-load="10">10 Ω</button>' +
            '<button class="plb-item" data-load="5">5 Ω</button>' +
            '<button class="plb-item" data-load="2">2 Ω</button>' +
            '<button class="plb-item" data-load="0">قصر (0 Ω)</button>' +
            '<button class="plb-item" data-load="led">💡 LED (يحرق > 20mA)</button>' +
            '<button class="plb-item" data-load="lamp">💡 مصباح 12V (6.8Ω)</button>' +
          '</div>' +
          '<div class="plb-info">' +
            '<span>الحمل الحالي: <b id="tpCurrentLoad">مفتوح (∞)</b></span>' +
            '<span>التيار المتوقع: <b id="tpExpectedI">—</b></span>' +
          '</div>' +
          '<div class="psu-message" id="tpMessage">الجهاز مطفأ — اضغط POWER ثم OUTPUT ON.</div>' +
        '</div>' +
      '</div>' +
      '<div class="element-infographic" id="tpInfoBox" role="dialog" aria-live="polite">' +
        '<div class="ei-top"><div><span class="ei-title" id="tpEiTitle"></span> <span class="ei-badge" id="tpEiBadge"></span></div>' +
        '<button class="ei-close" id="tpEiClose">✕</button></div>' +
        '<div class="ei-points"><div class="ei-box"><b>المزايا والوظيفة</b><span id="tpEiBenefit"></span></div>' +
        '<div class="ei-box"><b>نصيحة عملية</b><span id="tpEiTip"></span></div></div>' +
      '</div>';

    var infoBox = document.getElementById('tpInfoBox');
    function showGuide(key){
      var d = GUIDE_DATA[key]; if (!d) return;
      document.getElementById('tpEiTitle').textContent = d.title;
      document.getElementById('tpEiBadge').textContent = d.tag;
      document.getElementById('tpEiBenefit').textContent = d.benefit;
      document.getElementById('tpEiTip').textContent = d.tip;
      infoBox.classList.add('open');
    }
    document.getElementById('tpEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });
    app.addEventListener('click', function(e){
      var gEl = e.target.closest('[data-guide]');
      if (!gEl || !state.inspectMode) return;
      showGuide(gEl.dataset.guide);
      e.stopPropagation(); e.preventDefault();
    }, true);

    function buildTpKnob(container, cfg){
      var idx = cfg.initial;
      var wrap = document.createElement('div');
      wrap.className = 'tp-knob-wrap';
      wrap.innerHTML =
        '<div class="tp-knob-scale"></div>' +
        '<div class="tp-knob"><div class="tp-knob-pointer"></div><div class="tp-knob-center"></div></div>' +
        '<div class="tp-knob-label">' + cfg.name + '</div>' +
        '<div class="tp-knob-value"></div>';
      container.appendChild(wrap);
      var knob = wrap.querySelector('.tp-knob');
      var valEl = wrap.querySelector('.tp-knob-value');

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
        knob.setPointerCapture(e.pointerId); knob.classList.add('grabbing'); e.preventDefault();
      });
      knob.addEventListener('pointermove', function(e){
        if (!dragging) return;
        var dy = startY - e.clientY;
        if (Math.abs(dy) > 4) moved = true;
        var delta = Math.round(dy / 7);
        var ni = Math.max(0, Math.min(cfg.steps.length - 1, startIdx + delta));
        if (ni !== idx) setIdx(ni);
      });
      knob.addEventListener('pointerup', function(){
        /* tap → dropdown below */
        dragging = false; knob.classList.remove('grabbing');
      });
      knob.addEventListener('pointercancel', function(){ dragging = false; knob.classList.remove('grabbing'); });
      updateVisual();
      knob.addEventListener('click', function(e){
        if (state.inspectMode) return;
        if (moved) return;
        e.stopPropagation();
        document.querySelectorAll('.tp-value-picker').forEach(function(p){ p.remove(); });
        var pop = document.createElement('div');
        pop.className = 'tp-value-picker value-picker-popup';
        var common = [], all = [];
        cfg.steps.forEach(function(val, sIdx){
          var isCommon = false;
          if (cfg.name === 'VOLTAGE'){
            if ([1,3,5,9,12,15,18,24,30].indexOf(val) !== -1) isCommon = true;
          } else if (cfg.name === 'CURRENT'){
            var r = Math.round(val * 100) / 100;
            if ([0.1,0.2,0.5,1,2,3,5].indexOf(r) !== -1) isCommon = true;
          }
          var item = { val: val, sIdx: sIdx, label: cfg.format(val), isCommon: isCommon };
          if (isCommon) common.push(item);
          all.push(item);
        });
        var html = '';
        if (common.length > 0){
          html += '<div class="vpp-section-title">قيم شائعة</div>';
          common.forEach(function(it){ html += '<div class="vpp-item" data-idx="' + it.sIdx + '">' + it.label + '</div>'; });
          html += '<div class="vpp-section-title">كل القيم</div>';
        }
        all.forEach(function(it){ html += '<div class="vpp-item' + (it.sIdx === idx ? ' active' : '') + '" data-idx="' + it.sIdx + '">' + it.label + '</div>'; });
        pop.innerHTML = html;
        wrap.appendChild(pop);
        pop.querySelectorAll('.vpp-item').forEach(function(item){
          item.addEventListener('click', function(e){ e.stopPropagation(); setIdx(parseInt(item.dataset.idx, 10)); pop.remove(); });
        });
      });
      return { setIdx: setIdx };
    }

    var kV = buildTpKnob(document.getElementById('tpVKnobWrap'), {
      name: 'VOLTAGE', guideKey: 'tp-vk', steps: V_STEPS, initial: 120, common: [5, 9, 12, 15, 24, 30],
      format: function(v){ return v.toFixed(1) + ' V'; },
      onChange: function(v){ state.vSet = v; render(); }
    });
    var kI = buildTpKnob(document.getElementById('tpIKnobWrap'), {
      name: 'CURRENT', guideKey: 'tp-ik', steps: I_STEPS, initial: 40, common: [0.5, 1, 2, 3, 5],
      format: function(a){ return a.toFixed(2) + ' A'; },
      onChange: function(a){ state.iSet = a; render(); }
    });

    document.querySelectorAll('.tp-board .plb-item').forEach(function(btn){
      btn.addEventListener('click', function(){
        if (state.inspectMode){ showGuide('tp-board'); return; }
        var raw = btn.dataset.load;
        state.load = raw === 'null' ? null : (raw === 'led' ? 'led' : (raw === 'lamp' ? 'lamp' : parseFloat(raw)));
        document.querySelectorAll('.tp-board .plb-item').forEach(function(b){ b.classList.toggle('active', b === btn); });
        render();
      });
    });

    document.getElementById('tpPowerBtn').addEventListener('click', function(){
      if (state.inspectMode){ showGuide('tp-pwr'); return; }
      if (state.thermalLock) return;
      state.power = !state.power;
      if (!state.power) state.outOn = false;
      this.classList.toggle('off', !state.power);
      document.getElementById('tpPowerLed').classList.toggle('on', state.power);
      render();
    });

    document.getElementById('tpOutBtn').addEventListener('click', function(){
      if (state.inspectMode){ showGuide('tp-out'); return; }
      if (!state.power || state.thermalLock) return;
      state.outOn = !state.outOn;
      render();
    });

    var inspectBtn = document.getElementById('tpInspectBtn');
    inspectBtn.addEventListener('click', function(){
      state.inspectMode = !state.inspectMode;
      inspectBtn.classList.toggle('active', state.inspectMode);
      document.getElementById('realTp').classList.toggle('inspect-mode', state.inspectMode);
      if (!state.inspectMode) infoBox.classList.remove('open');
    });

    document.getElementById('tpResetBtn').addEventListener('click', function(){
      state.power = false; state.outOn = false; state.vSet = 12.0; state.iSet = 2.00;
      state.load = null; state.ledBurnt = false; state.ledOver = 0; state.heat = 0; state.thermalLock = false;
      kV.setIdx(120); kI.setIdx(40);
      document.getElementById('tpPowerBtn').classList.add('off');
      document.getElementById('tpPowerLed').classList.remove('on');
      document.querySelectorAll('.tp-board .plb-item').forEach(function(b){ b.classList.toggle('active', b.dataset.load === 'null'); });
      render();
    });

    document.getElementById('tpRepairBtn').addEventListener('click', function(){
      state.ledBurnt = false; state.ledOver = 0; state.heat = 0; state.thermalLock = false;
      state.outOn = false; state.power = false;
      document.getElementById('tpPowerBtn').classList.add('off');
      document.getElementById('tpPowerLed').classList.remove('on');
      render();
    });

    function calcOutput(){
      if (!state.power) return { v: 0, i: 0, mode: 'OFF' };
      if (!state.outOn || state.thermalLock) return { v: 0, i: 0, mode: 'STBY' };
      var R = state.load;
      if (R === null) return { v: state.vSet, i: 0, mode: 'CV' };
      if (R === 0) return { v: 0, i: state.iSet, mode: 'CC' };
      if (R === 'led'){
        if (state.ledBurnt) return { v: state.vSet, i: 0, mode: 'CV' };
        var vf = 1.8, rs = 330;
        if (state.vSet <= vf) return { v: state.vSet, i: 0, mode: 'CV' };
        var iNeed = (state.vSet - vf) / rs;
        if (iNeed <= state.iSet) return { v: state.vSet, i: iNeed, mode: 'CV' };
        return { v: vf + state.iSet * rs, i: state.iSet, mode: 'CC' };
      }
      if (R === 'lamp'){
        var rLamp = 6.8;
        var iLamp = state.vSet / rLamp;
        if (iLamp <= state.iSet) return { v: state.vSet, i: iLamp, mode: 'CV' };
        return { v: state.iSet * rLamp, i: state.iSet, mode: 'CC' };
      }
      var iLoad = state.vSet / R;
      if (iLoad <= state.iSet) return { v: state.vSet, i: iLoad, mode: 'CV' };
      return { v: state.iSet * R, i: state.iSet, mode: 'CC' };
    }

    function render(){
      var out = calcOutput();
      var dispV = (state.power && state.outOn && !state.thermalLock) ? out.v : state.vSet;
      var dispI = (state.power && state.outOn && !state.thermalLock) ? out.i : state.iSet;

      document.getElementById('tpVoltsDisp').textContent = state.power ? dispV.toFixed(1) : '--.-';
      document.getElementById('tpAmpsDisp').textContent = state.power ? dispI.toFixed(2) : '-.--';

      document.getElementById('tpCvLed').classList.toggle('active', out.mode === 'CV');
      document.getElementById('tpCcLed').classList.toggle('active', out.mode === 'CC');
      document.getElementById('tpOutLed').classList.toggle('active', state.power && state.outOn && !state.thermalLock);

      var outBtn = document.getElementById('tpOutBtn');
      outBtn.classList.toggle('off', !(state.power && state.outOn));
      outBtn.classList.toggle('on', state.power && state.outOn);
      document.getElementById('tpOutBtnLbl').textContent = (state.power && state.outOn) ? 'ON' : 'OFF';

      document.getElementById('tpCurrentLoad').textContent = loadLabel(state.load);
      var expI = '0.00 A';
      if (state.load === 0) expI = state.iSet.toFixed(2) + ' A (محدود)';
      else if (state.load === 'led'){
        var need = state.vSet > 1.8 ? (state.vSet - 1.8) / 330 : 0;
        expI = state.ledBurnt ? '0.00 A (محترق)' : Math.min(need, state.iSet).toFixed(3) + ' A';
      } else if (state.load === 'lamp') expI = Math.min(state.vSet / 6.8, state.iSet).toFixed(3) + ' A';
      else if (state.load !== null) expI = Math.min(state.vSet / state.load, state.iSet).toFixed(3) + ' A';
      document.getElementById('tpExpectedI').textContent = expI;

      var msgEl = document.getElementById('tpMessage');
      msgEl.className = 'psu-message';
      if (state.thermalLock){
        msgEl.classList.add('error');
        msgEl.textContent = '🔥 الحماية الحرارية فصلت الخرج — برد الجهاز ثم اضغط «استبدال التالف».';
      } else if (!state.power){
        msgEl.textContent = 'الجهاز مطفأ — اضغط POWER لتشغيل الشاشات.';
      } else if (!state.outOn){
        msgEl.classList.add('warn');
        msgEl.textContent = 'الجهاز جاهز — الشاشات تعرض الإعداد المسبق (' + state.vSet.toFixed(1) + 'V / ' + state.iSet.toFixed(2) + 'A). اضغط OUTPUT ON.';
      } else if (state.load === 'led' && state.ledBurnt){
        msgEl.classList.add('error');
        msgEl.textContent = '💡 احترق الـ LED — التيار تجاوز 20mA. اضغط «استبدال التالف».';
      } else if (state.load === 0){
        msgEl.classList.add('error');
        msgEl.textContent = '⚠ قصر! الجهاز في وضع C.C. — التيار محدود عند ' + state.iSet.toFixed(2) + ' A والجهد صفر.';
      } else if (out.mode === 'CC'){
        msgEl.classList.add('warn');
        msgEl.textContent = 'C.C. — الحمل يطلب أكثر من حد التيار؛ انخفض الجهد إلى ' + out.v.toFixed(2) + ' V.';
      } else if (state.load === null){
        msgEl.classList.add('info');
        msgEl.textContent = 'دائرة مفتوحة — لا تيار. الجهد = ' + state.vSet.toFixed(1) + ' V.';
      } else {
        msgEl.classList.add('info');
        msgEl.textContent = 'C.V. — تشغيل طبيعي. الحمل يسحب ' + out.i.toFixed(3) + ' A.';
      }
    }

    setInterval(function(){
      if (!state.power || !state.outOn || state.inspectMode) return;
      var out = calcOutput();
      if (state.load === 'led' && !state.ledBurnt && out.i > 0.02){
        state.ledOver += 0.25;
        if (state.ledOver >= 1.5) state.ledBurnt = true;
      } else if (state.load !== 'led'){ state.ledOver = 0; }
      if (out.mode === 'CC' && state.iSet >= 4.0) state.heat += 0.25;
      else state.heat = Math.max(0, state.heat - 0.15);
      if (state.heat > 14 && !state.thermalLock){
        state.thermalLock = true;
        state.outOn = false;
        state.power = false;
        document.getElementById('tpPowerBtn').classList.add('off');
        document.getElementById('tpPowerLed').classList.remove('on');
      }
      render();
    }, 250);

    render();
  }


function initMultimeter(){
    'use strict';
    if (DEVICE_ID === 'victor-vc8045ii') { initVc8045(); return; }

    var RANGES = [
      {id:'OHM200', lbl:'200', sym:'Ω', dial:'OHM'}, {id:'OHM2k', lbl:'2k', sym:'Ω', dial:'OHM'}, {id:'OHM20k', lbl:'20k', sym:'Ω', dial:'OHM'},
      {id:'OHM200k', lbl:'200k', sym:'Ω', dial:'OHM'}, {id:'OHM2M', lbl:'2M', sym:'Ω', dial:'OHM'}, {id:'OHM20M', lbl:'20M', sym:'Ω', dial:'OHM'},
      {id:'OFF', lbl:'OFF', sym:'', dial:'OFF'},
      {id:'DCV200m', lbl:'200m', sym:'V⎓', dial:'VDC'}, {id:'DCV2', lbl:'2', sym:'V⎓', dial:'VDC'}, {id:'DCV20', lbl:'20', sym:'V⎓', dial:'VDC'},
      {id:'DCV200', lbl:'200', sym:'V⎓', dial:'VDC'}, {id:'DCV1000', lbl:'1000', sym:'V⎓', dial:'VDC'}, {id:'DCmV', lbl:'200m', sym:'mV⎓', dial:'MV'},
      {id:'ACV750', lbl:'750', sym:'V~', dial:'VAC'}, {id:'ACV200', lbl:'200', sym:'V~', dial:'VAC'}, {id:'ACV20', lbl:'20', sym:'V~', dial:'VAC'},
      {id:'DCA20', lbl:'20A', sym:'A⎓', dial:'A'}, {id:'DCA2', lbl:'2A', sym:'A⎓', dial:'A'}, {id:'DCA200m', lbl:'200m', sym:'mA⎓', dial:'MA'},
      {id:'DCA20m', lbl:'20m', sym:'mA⎓', dial:'MA'}, {id:'DCA200u', lbl:'200µ', sym:'µA⎓', dial:'UA'}, {id:'DCA20u', lbl:'20µ', sym:'µA⎓', dial:'UA'},
      {id:'CONT', lbl:'•)))', sym:'', dial:'CONT'}, {id:'DIODE', lbl:'→|', sym:'', dial:'DIODE'}
    ];

    var ELEMENTS = [
      {id:'bat9', label:'بطارية 9V', icon:'🔋', type:'dc-source', v:9, rint:0.5},
      {id:'src10', label:'مصدر 10V DC', icon:'⚡', type:'dc-source', v:10, rint:0.1},
      {id:'src220', label:'مصدر 220V~', icon:'🏭', type:'ac-source', v:220, freq:50},
      {id:'r220', label:'مقاومة 220Ω', icon:'🟫', type:'resistor', r:220},
      {id:'cap100', label:'مكثف 100µF', icon:'⚪', type:'capacitor', c:100e-6},
      {id:'led', label:'LED أحمر', icon:'🔴', type:'diode', vf:1.8},
      {id:'diode', label:'دايود 1N4007', icon:'▶️', type:'diode', vf:0.65},
      {id:'wire', label:'سلك (قصر)', icon:'➰', type:'wire', r:0.02},
      {id:'open', label:'دائرة مفتوحة', icon:'✂️', type:'open'},
      {id:'load', label:'حمل تيار (9V/220Ω)', icon:'💡', type:'current-load', i:0.0409, vDrop:9}
    ];

    var GUIDE_DATA = {
      'mm-screen': { title:'شاشة LCD', tag:'العرض', benefit:'تعرض القيمة المقاسة مع الوحدة وحالة الجهاز (AUTO/HOLD/MAX/MIN/REL).', tip:'إذا ظهرت OL فالمدى أصغر من القيمة.' },
      'mm-dial': { title:'المقبض الدوّار (29 مدى)', tag:'اختيار الوظيفة', benefit:'يحدد الكمية والمدى: مقاومة، جهد، تيار، استمرارية، دايود.', tip:'لا تقِس جهداً على وضع الأمبير أو المقاومة.' },
      'mm-jacks': { title:'منافذ Banana (10A · mA · COM · VΩ)', tag:'التوصيل', benefit:'COM للأسود، VΩ للجهد/المقاومة، mA و10A للتيار.', tip:'تأكد من موضع الأحمر قبل كل قياس.' },
      'mm-hold': { title:'زر HOLD', tag:'تثبيت', benefit:'يثبّت القراءة على الشاشة.', tip:'مفيد للقراءات المتغيرة.' },
      'mm-maxmin': { title:'زر MAX/MIN', tag:'تسجيل', benefit:'يسجل أعلى وأدنى قراءة.', tip:'اضغط مرة للبدء.' },
      'mm-rel': { title:'زر REL', tag:'صفر نسبي', benefit:'يطرح القراءة الحالية كصفر مرجعي.', tip:'مفيد لقياس الفروق.' },
      'mm-board': { title:'لوحة الاختبار', tag:'العناصر', benefit:'اختر عنصراً وضع المجسّين على A و B.', tip:'ابدأ بالبطارية ثم المقاومة.' },
      'mm-probes': { title:'المجسّات', tag:'التوصيل', benefit:'اختر الأحمر ثم انقر A، ثم الأسود.', tip:'عكس المجسّين يعطي إشارة سالبة.' }
    };

    var state = {
      power: true, dial: 'VDC', hold: false, holdValue: null, rel: false, relOffset: 0,
      maxMin: { active:false, min:Infinity, max:-Infinity },
      redProbe: { el:null, term:null }, blackProbe: { el:null, term:null },
      activeProbe: 'red', fuseBlown: false, capStart: null, capKey: null, inspectMode: false,
      lastReading: { text:'---', unit:'' }
    };

    function fmtR(r){ if (r>=1e6) return (r/1e6).toFixed(2)+' MΩ'; if (r>=1e3) return (r/1e3).toFixed(2)+' kΩ'; return r.toFixed(2)+' Ω'; }

    var ringHtml = '';
    RANGES.forEach(function(pos, idx){
      var ang = -135 + (idx / (RANGES.length - 1)) * 270;
      var rad = ang * Math.PI / 180;
      var R = 132, x = 150 + R * Math.sin(rad), y = 150 - R * Math.cos(rad);
      var rot = ang;
      var isMain = ['OFF','VDC','MV','VAC','OHM','CONT','DIODE','MA','A','UA'].indexOf(pos.dial) !== -1;
      ringHtml += '<button class="v88-ring-lbl' + (isMain?' main':'') + '" data-dial="' + pos.dial + '" data-rid="' + pos.id + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;transform:translate(-50%,-50%) rotate(' + rot.toFixed(0) + 'deg)">' + pos.lbl + '</button>';
    });

    app.innerHTML =
      '<div class="sim-header"><h1>🧪 مختبر الأفوميتر المحمول — VICTOR 88A</h1><p>DIGITAL MULTIMETER · 10MΩ · حماية فيوز · استمرارية</p></div>' +
      '<div class="sim-device-picker"><a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a><a href="sim.html?id=victor-88a" class="active">🔎 أفوميتر</a><a href="sim.html?id=lwdqgs-apr3005">🔋 باور سبلاي</a></div>' +
      '<div class="sim-ux-bar"><div class="sim-ux-group"><button class="ux-pill-btn" id="mmInspectBtn">🔍 شرح العناصر</button><button class="ux-pill-btn" id="mmResetBtn">↺ ضبط افتراضي</button></div></div>' +
      '<div class="sim-layout">' +
        '<div class="real-mm v88-body" id="realMm">' +
          '<span class="m-screw tl"></span><span class="m-screw tr"></span><span class="m-screw bl"></span><span class="m-screw br"></span>' +
          '<div class="v88-holster">' +
            '<div class="v88-face">' +
              '<div class="v88-head"><span class="v88-brand">VICTOR</span><span class="v88-model">88A · DIGITAL MULTIMETER</span></div>' +
              '<div class="v88-lcd-bezel" data-guide="mm-screen">' +
                '<div class="v88-lcd">' +
                  '<div class="v88-ind"><span id="mmIndAuto">AUTO</span><span id="mmIndHold">HOLD</span><span id="mmIndMax">MAX</span><span id="mmIndMin">MIN</span><span id="mmIndRel">REL</span><span id="mmIndBeep">🔊</span></div>' +
                  '<div class="v88-digits" id="mmDigits">---</div>' +
                  '<div class="v88-unit" id="mmUnit"></div>' +
                '</div>' +
              '</div>' +
              '<div class="v88-btns">' +
                '<button class="v88-btn" id="mmHoldBtn" data-guide="mm-hold">HOLD</button>' +
                '<button class="v88-btn" id="mmMaxMinBtn" data-guide="mm-maxmin">MAX/MIN</button>' +
                '<button class="v88-btn" id="mmRelBtn" data-guide="mm-rel">REL</button>' +
                '<button class="v88-btn on" id="mmPwrBtn">POWER</button>' +
              '</div>' +
              '<div class="v88-dial-area" data-guide="mm-dial">' +
                '<div class="v88-ring">' + ringHtml + '</div>' +
                '<div class="v88-knob" id="mmDialKnob"><div class="v88-knob-bar"></div></div>' +
                '<div class="v88-dial-center-cap"></div>' +
              '</div>' +
              '<div class="v88-jacks" data-guide="mm-jacks">' +
                '<div class="v88-jack"><div class="v88-jack-hole red"></div><span>10A</span></div>' +
                '<div class="v88-jack"><div class="v88-jack-hole red"></div><span>mA</span></div>' +
                '<div class="v88-jack"><div class="v88-jack-hole black"></div><span>COM</span></div>' +
                '<div class="v88-jack"><div class="v88-jack-hole red"></div><span>VΩ</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="v88-serial">SN 88A-2024-0784</div>' +
        '</div>' +
        '<div class="mm-board" data-guide="mm-board">' +
          '<div class="mm-board-title">🔌 لوحة الاختبار — عناصر قابلة للنقر</div>' +
          '<div class="mm-probes-bar" data-guide="mm-probes"><button class="mm-probe-btn red active" id="redProbeBtn">🔴 المجس الأحمر</button><button class="mm-probe-btn black" id="blackProbeBtn">⚫ المجس الأسود</button></div>' +
          '<div class="mm-elements" id="mmElements"></div>' +
          '<div class="mm-message" id="mmMessage">اختر وظيفة، ثم ضع المجسّين على عنصر.</div>' +
        '</div>' +
      '</div>' +
      '<div class="element-infographic" id="mmInfoBox" role="dialog" aria-live="polite"><div class="ei-top"><div><span class="ei-title" id="mmEiTitle"></span> <span class="ei-badge" id="mmEiBadge"></span></div><button class="ei-close" id="mmEiClose">✕</button></div><div class="ei-points"><div class="ei-box"><b>المزايا والوظيفة</b><span id="mmEiBenefit"></span></div><div class="ei-box"><b>نصيحة عملية</b><span id="mmEiTip"></span></div></div></div>';

    var infoBox = document.getElementById('mmInfoBox');
    function showGuide(key){ var d=GUIDE_DATA[key]; if(!d) return; document.getElementById('mmEiTitle').textContent=d.title; document.getElementById('mmEiBadge').textContent=d.tag; document.getElementById('mmEiBenefit').textContent=d.benefit; document.getElementById('mmEiTip').textContent=d.tip; infoBox.classList.add('open'); }
    document.getElementById('mmEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });
    app.addEventListener('click', function(e){ var gEl=e.target.closest('[data-guide]'); if(!gEl||!state.inspectMode) return; showGuide(gEl.dataset.guide); e.stopPropagation(); e.preventDefault(); }, true);

    var elContainer = document.getElementById('mmElements');
    ELEMENTS.forEach(function(el){
      var card = document.createElement('div'); card.className='mm-element'; card.dataset.el=el.id;
      card.innerHTML = '<div class="mm-el-icon">'+el.icon+'</div><div class="mm-el-label">'+el.label+'</div><div class="mm-el-pads"><button class="mm-pad" data-el="'+el.id+'" data-term="A">A</button><button class="mm-pad" data-el="'+el.id+'" data-term="B">B</button></div>';
      elContainer.appendChild(card);
    });

    function resetCapTimer(){ state.capStart=null; state.capKey=null; }
    function setDial(id){
      state.dial = id;
      var targetIdx = -1;
      for (var i=0;i<RANGES.length;i++){ if (RANGES[i].dial===id){ targetIdx=i; break; } }
      if (targetIdx===-1) targetIdx=0;
      var ang = -135 + (targetIdx/(RANGES.length-1))*270;
      document.getElementById('mmDialKnob').style.transform = 'rotate(' + ang + 'deg)';
      document.querySelectorAll('.v88-ring-lbl').forEach(function(b){ b.classList.toggle('active', b.dataset.dial===id); });
      resetCapTimer(); render();
    }
    document.querySelectorAll('.v88-ring-lbl').forEach(function(btn){ btn.addEventListener('click', function(e){ if (state.inspectMode){showGuide('mm-dial');return;} e.stopPropagation(); setDial(btn.dataset.dial); }); });

    function setActiveProbe(which){ state.activeProbe=which; document.getElementById('redProbeBtn').classList.toggle('active', which==='red'); document.getElementById('blackProbeBtn').classList.toggle('active', which==='black'); }
    document.getElementById('redProbeBtn').addEventListener('click', function(){ if (state.inspectMode){showGuide('mm-probes');return;} setActiveProbe('red'); });
    document.getElementById('blackProbeBtn').addEventListener('click', function(){ if (state.inspectMode){showGuide('mm-probes');return;} setActiveProbe('black'); });
    document.getElementById('mmPwrBtn').addEventListener('click', function(){ if (state.inspectMode) return; state.power=!state.power; this.classList.toggle('on', state.power); render(); });

    document.querySelectorAll('.mm-pad').forEach(function(pad){
      pad.addEventListener('click', function(e){
        if (state.inspectMode){showGuide('mm-board');return;} e.stopPropagation();
        var elId=pad.dataset.el, term=pad.dataset.term;
        if (state.activeProbe==='red'){ state.redProbe={el:elId,term:term}; setActiveProbe('black'); }
        else { state.blackProbe={el:elId,term:term}; setActiveProbe('red'); }
        resetCapTimer(); render();
      });
    });

    document.getElementById('mmHoldBtn').addEventListener('click', function(){ if (state.inspectMode){showGuide('mm-hold');return;} state.hold=!state.hold; state.holdValue=state.hold?Object.assign({},state.lastReading):null; this.classList.toggle('active', state.hold); render(); });
    document.getElementById('mmMaxMinBtn').addEventListener('click', function(){ if (state.inspectMode){showGuide('mm-maxmin');return;} if (!state.maxMin.active) state.maxMin={active:true,min:Infinity,max:-Infinity}; else state.maxMin.active=false; this.classList.toggle('active', state.maxMin.active); render(); });
    document.getElementById('mmRelBtn').addEventListener('click', function(){ if (state.inspectMode){showGuide('mm-rel');return;} state.rel=!state.rel; state.relOffset=(state.rel&&state.lastReading.value!==undefined&&!isNaN(state.lastReading.value))?state.lastReading.value:0; this.classList.toggle('active', state.rel); render(); });

    var inspectBtn = document.getElementById('mmInspectBtn');
    inspectBtn.addEventListener('click', function(){ state.inspectMode=!state.inspectMode; inspectBtn.classList.toggle('active', state.inspectMode); document.getElementById('realMm').classList.toggle('inspect-mode', state.inspectMode); if (!state.inspectMode) infoBox.classList.remove('open'); });
    document.getElementById('mmResetBtn').addEventListener('click', function(){
      state.hold=false; state.holdValue=null; state.rel=false; state.relOffset=0; state.maxMin={active:false,min:Infinity,max:-Infinity};
      state.redProbe={el:null,term:null}; state.blackProbe={el:null,term:null}; state.activeProbe='red'; state.fuseBlown=false; state.power=true;
      document.getElementById('mmHoldBtn').classList.remove('active'); document.getElementById('mmMaxMinBtn').classList.remove('active'); document.getElementById('mmRelBtn').classList.remove('active'); document.getElementById('mmPwrBtn').classList.add('on');
      setActiveProbe('red'); setDial('VDC');
    });

    function computeReading(){
      if (state.fuseBlown) return { value:NaN, unit:'', text:'FUSE', error:'fuse' };
      if (!state.power) return { value:NaN, unit:'', text:'---', message:'الجهاز مطفأ' };
      if (state.dial==='OFF') return { value:NaN, unit:'', text:'---', message:'اختر وظيفة من المقبض' };
      var rp=state.redProbe, bp=state.blackProbe;
      if (!rp.el||!bp.el) return { value:NaN, unit:'', text:'---', message:'ضع المجسّين على طرفَي عنصر' };
      if (rp.el!==bp.el) return { value:NaN, unit:'', text:'---', message:'المجسّان على عنصرين مختلفين' };
      var el=ELEMENTS.find(function(e){return e.id===rp.el;}); if (!el) return { value:NaN, unit:'', text:'---' };
      var sign=(rp.term==='A')?1:-1;
      if ((state.dial==='OHM'||state.dial==='CONT'||state.dial==='DIODE')&&(el.type==='dc-source'||el.type==='ac-source')&&el.v>=5){ state.fuseBlown=true; return { value:NaN, unit:'Ω', text:'OL', message:'💥 انفجر الفيوز! قِس المقاومة على دائرة مفصولة عن القدرة.', error:'fuse-blow' }; }
      if ((state.dial==='MA'||state.dial==='A'||state.dial==='UA')&&(el.type==='dc-source'||el.type==='ac-source')&&el.v>=5){ state.fuseBlown=true; return { value:NaN, unit:'', text:'OL', message:'💥 قصر — انفجر الفيوز!', error:'fuse-blow' }; }
      if (state.dial==='VDC'||state.dial==='MV'){
        var mult=(state.dial==='MV')?1000:1, unit=(state.dial==='MV')?'mV':'V';
        if (el.type==='dc-source'){ var v=el.v*10e6/(10e6+(el.rint||0)); return { value:sign*v*mult, unit:unit, text:(sign*v*mult).toFixed(state.dial==='MV'?1:2) }; }
        if (el.type==='current-load') return { value:sign*el.vDrop*mult, unit:unit, text:(sign*el.vDrop*mult).toFixed(2) };
        return { value:0, unit:unit, text:'0.00' };
      }
      if (state.dial==='VAC') return el.type==='ac-source'?{value:el.v,unit:'V~',text:el.v.toFixed(1)}:{value:0,unit:'V~',text:'0.00'};
      if (state.dial==='OHM'){
        if (el.type==='resistor'||el.type==='wire') return { value:el.r, unit:'Ω', text:fmtR(el.r) };
        if (el.type==='open') return { value:NaN, unit:'Ω', text:'OL' };
        if (el.type==='current-load') return { value:220, unit:'Ω', text:fmtR(220) };
        if (el.type==='diode') return sign===1?{value:400,unit:'Ω',text:'400 Ω'}:{value:NaN,unit:'Ω',text:'OL'};
        if (el.type==='capacitor'){
          if (state.capKey!==el.id){ state.capKey=el.id; state.capStart=Date.now(); }
          var r=100*Math.pow(100,(Date.now()-state.capStart)/1000);
          return r>10e6?{value:NaN,unit:'Ω',text:'OL'}:{value:r,unit:'Ω',text:fmtR(r)};
        }
        return { value:NaN, unit:'Ω', text:'OL' };
      }
      if (state.dial==='CONT'){
        if (el.type==='wire') return { value:el.r, unit:'Ω', text:fmtR(el.r), beep:true };
        if (el.type==='resistor') return { value:el.r, unit:'Ω', text:fmtR(el.r), beep:el.r<50 };
        if (el.type==='open') return { value:NaN, unit:'Ω', text:'OL', beep:false };
        if (el.type==='diode'&&sign===1) return { value:el.vf*100, unit:'Ω', text:'—', beep:true };
        if (el.type==='capacitor'){
          if (state.capKey!==el.id){ state.capKey=el.id; state.capStart=Date.now(); }
          var r2=100*Math.pow(100,(Date.now()-state.capStart)/1000);
          return r2>10e6?{value:NaN,unit:'Ω',text:'OL',beep:false}:{value:r2,unit:'Ω',text:fmtR(r2),beep:r2<50};
        }
        return { value:NaN, unit:'Ω', text:'OL', beep:false };
      }
      if (state.dial==='DIODE'){
        if (el.type==='diode'||el.type==='led') return sign===1?{value:el.vf,unit:'V',text:el.vf.toFixed(2),beep:true}:{value:NaN,unit:'V',text:'OL'};
        if (el.type==='wire') return { value:0.02, unit:'V', text:'0.00', beep:true };
        return { value:NaN, unit:'V', text:'OL' };
      }
      if (state.dial==='MA'||state.dial==='A'||state.dial==='UA'){
        if (el.type==='current-load'){ var i=el.i; if (state.dial==='MA') return {value:i*1000,unit:'mA',text:(i*1000).toFixed(2)}; if (state.dial==='A') return {value:i,unit:'A',text:i.toFixed(3)}; return {value:i*1e6,unit:'µA',text:(i*1e6).toFixed(0)}; }
        return { value:0, unit:state.dial==='MA'?'mA':(state.dial==='A'?'A':'µA'), text:'0.00' };
      }
      return { value:NaN, unit:'', text:'---' };
    }

    function render(){
      var r = computeReading();
      if (state.rel&&r.value!==undefined&&!isNaN(r.value)) r=Object.assign({},r,{value:r.value-state.relOffset,text:(r.value-state.relOffset).toFixed(2)});
      if (state.maxMin.active&&r.value!==undefined&&!isNaN(r.value)){ if(r.value<state.maxMin.min) state.maxMin.min=r.value; if(r.value>state.maxMin.max) state.maxMin.max=r.value; }
      state.lastReading = r;
      var display = (state.hold&&state.holdValue)?state.holdValue:r;
      document.getElementById('mmDigits').textContent = display.text||'---';
      document.getElementById('mmUnit').textContent = display.unit||'';
      document.getElementById('mmIndAuto').classList.toggle('on', !['OHM','CONT'].includes(state.dial));
      document.getElementById('mmIndHold').classList.toggle('on', state.hold);
      document.getElementById('mmIndMax').classList.toggle('on', state.maxMin.active);
      document.getElementById('mmIndMin').classList.toggle('on', state.maxMin.active);
      document.getElementById('mmIndRel').classList.toggle('on', state.rel);
      document.getElementById('mmIndBeep').classList.toggle('on', !!display.beep);
      var msgEl=document.getElementById('mmMessage'); msgEl.className='mm-message';
      if (r.error==='fuse-blow'){ msgEl.classList.add('error'); msgEl.textContent=r.message; }
      else if (r.error==='fuse'){ msgEl.classList.add('error'); msgEl.textContent='💥 الفيوز محترق — اضغط «ضبط افتراضي».'; }
      else if (r.message){ msgEl.classList.add('info'); msgEl.textContent=r.message; }
      else {
        msgEl.classList.add('info');
        var elName=''; if (state.redProbe.el===state.blackProbe.el&&state.redProbe.el){ var el=ELEMENTS.find(function(e){return e.id===state.redProbe.el;}); if(el) elName=el.label; }
        var txt='القراءة: '+(display.text||'---')+' '+(display.unit||'')+(elName?' — '+elName:'');
        if (state.maxMin.active&&!isNaN(state.maxMin.min)&&!isNaN(state.maxMin.max)) txt+=' | MAX: '+state.maxMin.max.toFixed(2)+' · MIN: '+state.maxMin.min.toFixed(2);
        msgEl.textContent=txt;
      }
      document.querySelectorAll('.mm-pad').forEach(function(pad){ pad.classList.toggle('red-attached', state.redProbe.el===pad.dataset.el&&state.redProbe.term===pad.dataset.term); pad.classList.toggle('black-attached', state.blackProbe.el===pad.dataset.el&&state.blackProbe.term===pad.dataset.term); });
      document.querySelectorAll('.mm-element').forEach(function(card){ card.classList.toggle('connected', state.redProbe.el===card.dataset.el&&state.blackProbe.el===card.dataset.el); });
    }
    setInterval(function(){ if (state.capKey&&(state.dial==='OHM'||state.dial==='CONT')) render(); }, 250);
    setDial('VDC');
  }
  function initPsu(){
    if (DEVICE_ID === 'tp1305ec') { initTp1305(); return; }

    var V_STEPS = []; for (var v=0; v<=30; v+=0.5) V_STEPS.push(Math.round(v*10)/10);
    var I_STEPS = []; for (var i=0; i<=5; i+=0.1) I_STEPS.push(Math.round(i*10)/10);

    var GUIDE_DATA = {
      'v-meter': { title:'الفولتميتر التناظري (V)', tag:'مراقبة الجهد', benefit:'يعرض جهد الخرج اللحظي عبر مؤشر متحرك مع تدريجات 0–30V.', tip:'اقرأ القيمة عند استقرار الإبرة.' },
      'a-meter': { title:'الأمبيرميتر التناظري (A)', tag:'مراقبة التيار', benefit:'يعرض التيار المسحوب من الحمل (0–5A).', tip:'راقب الإبرة عند توصيل حمل جديد — القفزة تعني قصراً.' },
      'voltage-knob': { title:'مقبض الجهد (VOLTAGE)', tag:'التحكم في الخرج', benefit:'يضبط جهد الخرج من 0 إلى 30 فولت.', tip:'اضبطه قبل توصيل الحمل.' },
      'current-knob': { title:'مقبض حد التيار (CURRENT)', tag:'الحماية', benefit:'يحدد حد التيار 0–5A؛ عند تجاوزه يدخل الجهاز في CC وينخفض الجهد.', tip:'اضبطه على 1.5× تيار الحمل.' },
      'output-plus': { title:'طرف الخرج الموجب (+)', tag:'الخرج', benefit:'الطرف الموجب لجهد الخرج.', tip:'التزم بالقطبية.' },
      'output-minus': { title:'طرف الخرج السالب (−)', tag:'الخرج', benefit:'الطرف السالب المرجعي.', tip:'يُربط بأرضي الدائرة.' },
      'output-gnd': { title:'طرف الأرضي (GND)', tag:'الخرج', benefit:'أرضي الجهاز.', tip:'مرجعي فقط.' },
      'power': { title:'مفتاح التشغيل (POWER)', tag:'التشغيل', benefit:'يشغّل/يفصل الخرج الرئيسي.', tip:'أطفئه قبل تعديل التوصيلات.' },
      'load-board': { title:'لوحة الحمل', tag:'اختبار', benefit:'اختر مقاومة أو LED أو قصر لترى سلوك CV/CC.', tip:'جرّب LED مع 12V لترى الاحتراق.' }
    };

    var state = { power:false, vSet:12, iSet:2, load:null, inspectMode:false, ledBurnt:false, ledOver:0, heat:0, thermalLock:false };

    function fmtV(v){ return v.toFixed(2) + ' V'; }
    function fmtI(a){ return a.toFixed(3) + ' A'; }
    function loadLabel(r){ if (r===null) return 'مفتوح (∞)'; if (r===0) return 'قصر (0 Ω)'; if (r==='led') return 'LED (1.8V · 330Ω)'; return r + ' Ω'; }

    function buildMeterSVG(opts){
      var maxV=opts.maxValue, majorStep=opts.majorStep, minorPerMajor=opts.minorPerMajor||5;
      var cx=100, cy=95, R_outer=76, R_major=63, R_minor=70, R_label=48;
      var svg = '<svg viewBox="0 0 200 125" class="ap-meter-svg" preserveAspectRatio="xMidYMid meet">';
      svg += '<rect x="3" y="3" width="194" height="119" rx="8" fill="#f4efe0" stroke="#2a1f12" stroke-width="3"/>';
      svg += '<rect x="10" y="10" width="180" height="105" rx="4" fill="none" stroke="#c8bca0" stroke-width="1"/>';
      svg += '<path d="M 28 92 A 72 72 0 0 1 172 92" fill="none" stroke="#1d150c" stroke-width="2.5"/>';
      var majorCount = Math.round(maxV/majorStep), totalTicks = majorCount*minorPerMajor;
      for (var t=0; t<=totalTicks; t++){
        var isMajor = t%minorPerMajor===0, frac=t/totalTicks, deg=-90+frac*180, rad=deg*Math.PI/180;
        var sin=Math.sin(rad), cos=Math.cos(rad);
        var x1=cx+(isMajor?R_major:R_minor)*sin, y1=cy-(isMajor?R_major:R_minor)*cos;
        var x2=cx+R_outer*sin, y2=cy-R_outer*cos;
        svg += '<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#1d150c" stroke-width="'+(isMajor?2:0.9)+'"/>';
        if (isMajor){
          var lv=frac*maxV, lx=cx+R_label*sin, ly=cy-R_label*cos;
          svg += '<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" font-size="8.5" font-weight="800" fill="#1d150c" text-anchor="middle" dominant-baseline="middle">'+Math.round(lv)+'</text>';
        }
      }
      svg += '<line class="psu-needle" x1="'+cx+'" y1="'+cy+'" x2="'+cx+'" y2="'+(cy-64)+'" stroke="#c41616" stroke-width="3" stroke-linecap="round" transform="rotate(-90 '+cx+' '+cy+')"/>';
      svg += '<circle cx="'+cx+'" cy="'+cy+'" r="8" fill="#1a1208"/><circle cx="'+cx+'" cy="'+cy+'" r="3" fill="#999"/>';
      svg += '<text x="15" y="20" font-size="8" font-weight="900" fill="#1d150c" text-anchor="start">'+(opts.title||'')+'</text>';
      svg += '</svg>';
      return svg;
    }

    app.innerHTML =
      '<div class="sim-header"><h1>🧪 مختبر الباور سبلاي — LWDQGS APR-3005</h1><p>DC POWER SUPPLY · 0–30V · 0–5A · تناظري + لوحة حمل</p></div>' +
      '<div class="sim-device-picker"><a href="sim.html?id=analog-scope">📈 أوسيلوسكوب</a><a href="sim.html?id=victor-88a">🔎 أفوميتر</a><a href="sim.html?id=lwdqgs-apr3005" class="active">🔋 باور سبلاي</a></div>' +
      '<div class="sim-ux-bar"><div class="sim-ux-group"><button class="ux-pill-btn" id="psuInspectBtn">🔍 شرح العناصر</button><button class="ux-pill-btn" id="psuResetBtn">↺ ضبط افتراضي</button><button class="ux-pill-btn" id="psuRepairBtn">🔧 استبدال التالف</button></div></div>' +
      '<div class="sim-layout">' +
        '<div class="real-psu ap-chassis" id="realPsu">' +
          '<span class="m-screw tl"></span><span class="m-screw tr"></span><span class="m-screw bl"></span><span class="m-screw br"></span>' +
          '<div class="ap-top-bar"><div class="ap-brand">LWDQGS</div><div class="ap-model">APR-3005 · DC POWER SUPPLY · 0-30V · 0-5A · SN 2024</div></div>' +
          '<div class="ap-face">' +
            '<div class="ap-meters-row">' +
              '<div class="ap-meter" data-guide="v-meter"><div class="ap-meter-title">VOLTS</div>' + buildMeterSVG({maxValue:30,majorStep:5,minorPerMajor:5,title:'DC V'}) + '<div class="ap-meter-unit">V</div><div class="ap-meter-readout" id="vReadout">0.00 V</div></div>' +
              '<div class="ap-meter" data-guide="a-meter"><div class="ap-meter-title">AMPS</div>' + buildMeterSVG({maxValue:5,majorStep:1,minorPerMajor:5,title:'DC A'}) + '<div class="ap-meter-unit">A</div><div class="ap-meter-readout" id="aReadout">0.000 A</div></div>' +
              '<div class="ap-mode-panel"><div class="ap-mode-led" id="cvLed">C.V.</div><div class="ap-mode-led" id="ccLed">C.C.</div></div>' +
            '</div>' +
            '<div class="ap-controls-row">' +
              '<div class="ap-knob-wrap" data-guide="voltage-knob" id="vKnobWrap"></div>' +
              '<div class="ap-knob-wrap" data-guide="current-knob" id="iKnobWrap"></div>' +
            '</div>' +
            '<div class="ap-output-row">' +
              '<div class="ap-output-title">OUTPUT</div>' +
              '<div class="ap-terminals">' +
                '<div class="ap-term red" data-guide="output-plus"><span>+</span></div>' +
                '<div class="ap-term black" data-guide="output-minus"><span>−</span></div>' +
                '<div class="ap-term green" data-guide="output-gnd"><span>GND</span></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ap-bottom"><button class="ap-power-btn off" id="psuPowerBtn" data-guide="power"><span>⏻ POWER</span></button><span class="ap-power-led" id="psuPowerLed"></span><div class="ap-serial">SER: APR-3005-2024</div></div>' +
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
            '<button class="plb-item" data-load="led">💡 LED (يحرق عند > 20mA)</button>' +
          '</div>' +
          '<div class="plb-info"><span>الحمل الحالي: <b id="plbCurrentLoad">مفتوح (∞)</b></span><span>التيار المتوقع: <b id="plbExpectedI">—</b></span></div>' +
          '<div class="psu-message" id="psuMessage"></div>' +
        '</div>' +
      '</div>' +
      '<div class="element-infographic" id="psuInfoBox" role="dialog" aria-live="polite"><div class="ei-top"><div><span class="ei-title" id="psuEiTitle"></span> <span class="ei-badge" id="psuEiBadge"></span></div><button class="ei-close" id="psuEiClose">✕</button></div><div class="ei-points"><div class="ei-box"><b>المزايا والوظيفة</b><span id="psuEiBenefit"></span></div><div class="ei-box"><b>نصيحة عملية</b><span id="psuEiTip"></span></div></div></div>';

    var infoBox = document.getElementById('psuInfoBox');
    function showGuide(key){ var d=GUIDE_DATA[key]; if(!d) return; document.getElementById('psuEiTitle').textContent=d.title; document.getElementById('psuEiBadge').textContent=d.tag; document.getElementById('psuEiBenefit').textContent=d.benefit; document.getElementById('psuEiTip').textContent=d.tip||''; infoBox.classList.add('open'); }
    document.getElementById('psuEiClose').addEventListener('click', function(){ infoBox.classList.remove('open'); });
    app.addEventListener('click', function(e){ var gEl=e.target.closest('[data-guide]'); if(!gEl) return; if (state.inspectMode){ showGuide(gEl.dataset.guide); e.stopPropagation(); e.preventDefault(); } }, true);

    function buildKnob(container, cfg){
      var idx = cfg.initial;
      var wrap = document.createElement('div'); wrap.className = 'ap-knob-wrap';
      wrap.innerHTML = '<div class="ap-knob-scale"></div><div class="ap-knob"><div class="ap-knob-pointer"></div><div class="ap-knob-center"></div></div><div class="ap-knob-label">' + cfg.name + ' <small class="ap-knob-sub">COARSE</small></div><div class="ap-knob-value"></div>';
      container.appendChild(wrap);
      var knob = wrap.querySelector('.ap-knob'), valEl = wrap.querySelector('.ap-knob-value');
      function updateVisual(){ var pct=cfg.steps.length>1?idx/(cfg.steps.length-1):0; knob.style.transform='rotate('+(-135+pct*270)+'deg)'; valEl.textContent=cfg.format(cfg.steps[idx]); }
      function setIdx(i){ idx=Math.max(0,Math.min(cfg.steps.length-1,i)); updateVisual(); cfg.onChange(cfg.steps[idx]); }
      var startY=0, startIdx=0, dragging=false, moved=false;
      knob.addEventListener('pointerdown', function(e){ if (state.inspectMode){showGuide(cfg.guideKey);return;} dragging=true; moved=false; startY=e.clientY; startIdx=idx; knob.setPointerCapture(e.pointerId); knob.classList.add('grabbing'); e.preventDefault(); });
      knob.addEventListener('pointermove', function(e){ if(!dragging) return; var dy=startY-e.clientY; if(Math.abs(dy)>4) moved=true; var delta=Math.round(dy/8); var ni=Math.max(0,Math.min(cfg.steps.length-1,startIdx+delta)); if(ni!==idx) setIdx(ni); });
      knob.addEventListener('pointerup', function(){ if(dragging&&!moved) setIdx(Math.min(cfg.steps.length-1, idx+1)); dragging=false; knob.classList.remove('grabbing'); });
      knob.addEventListener('pointercancel', function(){ dragging=false; knob.classList.remove('grabbing'); });
      updateVisual(); return { setIdx:setIdx };
    }

    var kV = buildKnob(document.getElementById('vKnobWrap'), { name:'VOLTAGE', guideKey:'voltage-knob', steps:V_STEPS, initial:24, common:[5,9,12,15,24,30], format:fmtV, onChange:function(v){ state.vSet=v; render(); } });
    var kI = buildKnob(document.getElementById('iKnobWrap'), { name:'CURRENT', guideKey:'current-knob', steps:I_STEPS, initial:20, common:[0.5,1,2,3,5], format:fmtI, onChange:function(v){ state.iSet=v; render(); } });

    document.querySelectorAll('.plb-item').forEach(function(btn){
      btn.addEventListener('click', function(){
        if (state.inspectMode){showGuide('load-board');return;}
        var raw=btn.dataset.load; state.load = raw==='null'?null:(raw==='led'?'led':parseFloat(raw));
        document.querySelectorAll('.plb-item').forEach(function(b){ b.classList.toggle('active', b===btn); });
        render();
      });
    });

    document.getElementById('psuPowerBtn').addEventListener('click', function(){
      if (state.inspectMode){showGuide('power');return;}
      if (state.thermalLock) return;
      state.power=!state.power; this.classList.toggle('off', !state.power);
      document.getElementById('psuPowerLed').classList.toggle('on', state.power); render();
    });

    var inspectBtn=document.getElementById('psuInspectBtn');
    inspectBtn.addEventListener('click', function(){ state.inspectMode=!state.inspectMode; inspectBtn.classList.toggle('active', state.inspectMode); document.getElementById('realPsu').classList.toggle('inspect-mode', state.inspectMode); if (!state.inspectMode) infoBox.classList.remove('open'); });

    document.getElementById('psuResetBtn').addEventListener('click', function(){
      state.power=false; state.vSet=12; state.iSet=2; state.load=null; state.ledBurnt=false; state.ledOver=0; state.heat=0; state.thermalLock=false;
      kV.setIdx(24); kI.setIdx(20);
      document.getElementById('psuPowerBtn').classList.add('off'); document.getElementById('psuPowerLed').classList.remove('on');
      document.querySelectorAll('.plb-item').forEach(function(b){ b.classList.toggle('active', b.dataset.load==='null'); });
      render();
    });

    var repairBtn=document.getElementById('psuRepairBtn');
    if (repairBtn) repairBtn.addEventListener('click', function(){ state.ledBurnt=false; state.ledOver=0; state.heat=0; state.thermalLock=false; state.power=false; document.getElementById('psuPowerBtn').classList.add('off'); document.getElementById('psuPowerLed').classList.remove('on'); render(); });

    function calcOutput(){
      if (!state.power || state.thermalLock) return { v:0, i:0, mode:'OFF' };
      var R = state.load;
      if (R===null) return { v:state.vSet, i:0, mode:'CV' };
      if (R===0) return { v:0, i:state.iSet, mode:'CC' };
      if (R==='led'){
        if (state.ledBurnt) return { v:state.vSet, i:0, mode:'CV', led:true, burnt:true };
        var vf=1.8, rs=330;
        if (state.vSet<=vf) return { v:state.vSet, i:0, mode:'CV', led:true };
        var iNeed=(state.vSet-vf)/rs;
        if (iNeed<=state.iSet) return { v:state.vSet, i:iNeed, mode:'CV', led:true };
        return { v:vf+state.iSet*rs, i:state.iSet, mode:'CC', led:true };
      }
      var iLoad = state.vSet / R;
      if (iLoad <= state.iSet) return { v:state.vSet, i:iLoad, mode:'CV' };
      return { v:state.iSet*R, i:state.iSet, mode:'CC' };
    }

    var needleV=null, needleA=null;
    function render(){
      var out = calcOutput();
      if (!needleV) needleV = document.querySelectorAll('.psu-needle')[0];
      if (!needleA) needleA = document.querySelectorAll('.psu-needle')[1];
      var vAng = -90 + (out.v/30)*180, aAng = -90 + (out.i/5)*180;
      if (needleV) needleV.setAttribute('transform', 'rotate(' + vAng.toFixed(2) + ' 100 95)');
      if (needleA) needleA.setAttribute('transform', 'rotate(' + aAng.toFixed(2) + ' 100 95)');
      document.getElementById('vReadout').textContent = fmtV(out.v);
      document.getElementById('aReadout').textContent = fmtI(out.i);
      document.getElementById('cvLed').classList.toggle('active', out.mode==='CV');
      document.getElementById('ccLed').classList.toggle('active', out.mode==='CC');
      document.getElementById('plbCurrentLoad').textContent = loadLabel(state.load);
      var expI = '0 A';
      if (state.load===0) expI = state.iSet.toFixed(2) + ' A (محدود)';
      else if (state.load==='led'){ var need = state.vSet>1.8?(state.vSet-1.8)/330:0; expI = state.ledBurnt?'0 A (محترق)':Math.min(need,state.iSet).toFixed(3)+' A'; }
      else if (state.load!==null) expI = Math.min(state.vSet/state.load, state.iSet).toFixed(3) + ' A';
      document.getElementById('plbExpectedI').textContent = expI;
      document.getElementById('psuPowerBtn').classList.toggle('off', !state.power);
      document.getElementById('psuPowerLed').classList.toggle('on', state.power);

      var msgEl=document.getElementById('psuMessage'); msgEl.className='psu-message';
      if (state.thermalLock){ msgEl.classList.add('error'); msgEl.textContent='🔥 الحماية الحرارية فصلت الخرج — برد الجهاز ثم اضغط «استبدال التالف».'; }
      else if (!state.power){ msgEl.textContent='الخرج مطفأ — اضغط POWER لتشغيل الخرج.'; }
      else if (state.load==='led' && state.ledBurnt){ msgEl.classList.add('error'); msgEl.textContent='💡 احترق الـ LED — التيار تجاوز 20mA. اضغط «استبدال التالف».'; }
      else if (state.load===0){ msgEl.classList.add('error'); msgEl.textContent='⚠ قصر! الجهاز في وضع CC — التيار محدود عند ' + state.iSet.toFixed(2) + ' A والجهد صفر.'; }
      else if (out.mode==='CC'){ msgEl.classList.add('warn'); msgEl.textContent='CC — الحمل يطلب أكثر من حد التيار؛ انخفض الجهد إلى ' + out.v.toFixed(2) + ' V.'; }
      else if (state.load===null){ msgEl.classList.add('info'); msgEl.textContent='دائرة مفتوحة — لا تيار. الجهد = ' + state.vSet.toFixed(2) + ' V.'; }
      else if (state.load==='led'){ msgEl.classList.add('info'); msgEl.textContent='LED — جهد أمامي 1.8V · مقاومة 330Ω · التيار ' + out.i.toFixed(3) + ' A' + (out.i>0.02?' ⚠️ فوق 20mA!':''); }
      else { msgEl.classList.add('info'); msgEl.textContent='CV — تشغيل طبيعي. الحمل ' + state.load + ' Ω يسحب ' + out.i.toFixed(3) + ' A.'; }
    }

    setInterval(function(){
      if (!state.power || state.inspectMode) return;
      var out = calcOutput();
      if (state.load==='led' && !state.ledBurnt && out.i>0.02){ state.ledOver+=0.25; if (state.ledOver>=1.5) state.ledBurnt=true; }
      else if (state.load!=='led'){ state.ledOver=0; }
      if (out.mode==='CC' && state.iSet>=4) state.heat+=0.25; else state.heat=Math.max(0,state.heat-0.15);
      if (state.heat>14 && !state.thermalLock){ state.thermalLock=true; state.power=false; document.getElementById('psuPowerBtn').classList.add('off'); document.getElementById('psuPowerLed').classList.remove('on'); }
      render();
    }, 250);
    render();
  }
/* elite-picker-unify-v1 */
  try {
    var __pickerEl = app && app.querySelector('.sim-device-picker');
    if (__pickerEl) {
      var __items = [
        ['analog-scope', '📈 أوسيلوسكوب'],
        ['victor-88a', '🔎 أفوميتر محمول'],
        ['victor-vc8045ii', '📊 أفوميتر مكتبي'],
        ['lwdqgs-apr3005', '🔋 باور تناظري'],
        ['tp1305ec', '⚡ باور رقمي']
      ];
      var __active = DEVICE_ID;
      if (__active === 'oscilloscope') __active = 'analog-scope';
      if (__active === 'multimeter') __active = 'victor-88a';
      if (__active === 'psu') __active = 'lwdqgs-apr3005';
      __pickerEl.innerHTML = __items.map(function(it){
        return '<a href="sim.html?id=' + it[0] + '"' + (it[0] === __active ? ' class="active"' : '') + '>' + it[1] + '</a>';
      }).join('');
    }
  } catch(e) { console.warn('picker unify failed', e); }
})();

