(function(){
  'use strict';
  var DEVICE_ID = new URLSearchParams(location.search).get('id') || 'oscilloscope';
  var app = document.getElementById('simApp');
  if (!app) { console.error('simApp not found'); return; }

  if (DEVICE_ID === 'multimeter' || DEVICE_ID === 'victor-88a' || DEVICE_ID === 'victor-vc8045ii') initMultimeter();
  else if (DEVICE_ID === 'psu' || DEVICE_ID === 'lwdqgs-apr3005' || DEVICE_ID === 'tp1305ec') initPsu();
  else initOscilloscope();

  function initOscilloscope(){
    var state = {
      power: true,
      signal: { waveform: 'sine', frequency: 1000, amplitude: 5 },
      ch1: { voltsDiv: 2, position: 0, coupling: 'DC' },
      horizontal: { timeDiv: 0.5 },
      trigger: { level: 0, slope: 'rising' }
    };
    var VOLTS_STEPS = [0.5, 1, 2, 5, 10];
    var TIME_STEPS  = [0.1, 0.2, 0.5, 1, 2, 5];
    var POS_STEPS   = [-3, -2, -1, 0, 1, 2, 3];
    var TRIG_STEPS  = [-3, -2, -1, 0, 1, 2, 3];
    function fmtV(v){ return v >= 1 ? v + ' V' : (v * 1000) + ' mV'; }
    function fmtT(t){ return t >= 1 ? t + ' ms' : (t * 1000) + ' µs'; }

    app.innerHTML =
      '<div class="sim-header">' +
        '<h1>🧪 مختبر الأوسيلوسكوب الافتراضي</h1>' +
        '<p>اضبط المقابض وشاهد الموجة تتغير لحظياً كما في الجهاز الحقيقي</p>' +
      '</div>' +
      '<div class="sim-device-picker">' +
        '<a href="sim.html?id=oscilloscope" class="' + ((DEVICE_ID==='oscilloscope'||DEVICE_ID==='analog-scope')?'active':'') + '">📈 أوسيلوسكوب</a>' +
        '<a href="sim.html?id=multimeter" class="' + ((DEVICE_ID==='multimeter'||DEVICE_ID.indexOf('victor')!==-1)?'active':'') + '">🔎 مولتيميتر</a>' +
        '<a href="sim.html?id=psu" class="' + ((DEVICE_ID==='psu'||DEVICE_ID.indexOf('apr')!==-1||DEVICE_ID.indexOf('tp')!==-1)?'active':'') + '">🔋 مصدر قدرة</a>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<div class="real-scope">' +
          '<div class="scope-top-bar"><div class="scope-brand">GWINSTEK</div><div class="scope-model">GOS-620 · 20 MHz OSCILLOSCOPE</div></div>' +
          '<div class="scope-face">' +
            '<div class="scope-screen-wrap">' +
              '<div class="scope-screen" id="scopeScreen">' +
                '<canvas id="scopeCanvas" width="1000" height="750"></canvas>' +
                '<div class="scope-readout"><span id="rFreq">1.00 kHz</span><span id="rAmp">5.00 Vpp</span><span id="rDiv">0.5 ms · 2 V</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="scope-panel">' +
              '<div class="scope-section"><div class="section-title">TRIGGER</div><div class="knobs-row" id="triggerKnobs"></div></div>' +
              '<div class="scope-section"><div class="section-title">HORIZONTAL</div><div class="knobs-row" id="horizKnobs"></div></div>' +
              '<div class="scope-section"><div class="section-title">VERTICAL</div>' +
                '<div class="channel-block"><div class="channel-label">CH 1</div><div class="knobs-row" id="ch1Knobs"></div></div>' +
                '<div class="channel-block dimmed"><div class="channel-label">CH 2 (غير مُفعّل)</div><div class="knobs-row" id="ch2Knobs"></div></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="scope-bottom">' +
            '<button class="power-switch" id="powerBtn"><span class="power-icon">⏻</span><span>POWER</span></button>' +
            '<div class="bnc-cluster">' +
              '<div class="bnc-unit" data-bnc="ch1" title="CH1 BNC"><div class="bnc-connector"></div><div class="bnc-label">CH 1</div></div>' +
              '<div class="bnc-unit" data-bnc="ch2" title="CH2 BNC"><div class="bnc-connector"></div><div class="bnc-label">CH 2</div></div>' +
              '<div class="bnc-unit" data-bnc="ext" title="EXT BNC"><div class="bnc-connector"></div><div class="bnc-label">EXT</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="signal-source">' +
          '<div class="ss-title">🔌 مصدر الإشارة المُدخلة (اختبار)</div>' +
          '<div class="ss-controls">' +
            '<div class="ss-group"><label>الشكل</label><div class="ss-wave-btns">' +
              '<button class="ss-wave-btn active" data-w="sine">∿</button>' +
              '<button class="ss-wave-btn" data-w="square">⊓</button>' +
              '<button class="ss-wave-btn" data-w="triangle">△</button>' +
            '</div></div>' +
            '<div class="ss-group"><label>التردد</label><input type="range" id="ssFreq" min="100" max="5000" step="100" value="1000"><span id="ssFreqVal">1.00 kHz</span></div>' +
            '<div class="ss-group"><label>السعة</label><input type="range" id="ssAmp" min="0.5" max="10" step="0.5" value="5"><span id="ssAmpVal">5.0 Vpp</span></div>' +
          '</div>' +
        '</div>' +
        '<button class="info-fab" id="infoFab">📖 معلومات مهمة إضافية</button>' +
      '</div>';

    // Realism DOM enhancements
    (function(){
      var sc = app.querySelector('.real-scope');
      if (!sc) return;
      sc.insertAdjacentHTML('afterbegin', '<div class="scope-vents"></div><div class="scope-screw tl"></div><div class="scope-screw tr"></div><div class="scope-screw bl"></div><div class="scope-screw br"></div>');
      sc.insertAdjacentHTML('beforeend', '<div class="scope-feet"><span></span><span></span></div>');
    })();

    function buildKnob(container, cfg){
      var name = cfg.name, steps = cfg.steps, format = cfg.format, initial = cfg.initial, onChange = cfg.onChange;
      var idx = initial;
      var wrap = document.createElement('div');
      wrap.className = 'knob-wrap';
      wrap.innerHTML = '<div class="knob" tabindex="0" role="slider" aria-label="' + name + '"><div class="knob-grip"></div><div class="knob-pointer"></div><div class="knob-center"></div></div><div class="knob-label">' + name + '</div><div class="knob-value"></div>';
      container.appendChild(wrap);
      var knob = wrap.querySelector('.knob');
      var valEl = wrap.querySelector('.knob-value');
      function updateVisual(){
        var pct = steps.length > 1 ? idx / (steps.length - 1) : 0;
        var angle = -135 + pct * 270;
        knob.style.transform = 'rotate(' + angle + 'deg)';
        valEl.textContent = format(steps[idx]);
      }
      function setIdx(i, silent){
        idx = Math.max(0, Math.min(steps.length - 1, i));
        updateVisual();
        if (!silent) onChange(steps[idx]);
      }
      knob.addEventListener('click', function(){ if (knob._dragged) return; setIdx((idx + 1) % steps.length); });
      var startY = 0, startIdx = 0, dragging = false;
      knob.addEventListener('pointerdown', function(e){ dragging = true; knob._dragged = false; startY = e.clientY; startIdx = idx; knob.setPointerCapture(e.pointerId); knob.classList.add('grabbing'); e.preventDefault(); });
      knob.addEventListener('pointermove', function(e){ if (!dragging) return; var dy = startY - e.clientY; if (Math.abs(dy) > 6) knob._dragged = true; var stepDelta = Math.round(dy / 28); var newIdx = Math.max(0, Math.min(steps.length - 1, startIdx + stepDelta)); if (newIdx !== idx) setIdx(newIdx); });
      knob.addEventListener('pointerup', function(){ dragging = false; knob.classList.remove('grabbing'); setTimeout(function(){ knob._dragged = false; }, 15); });
      knob.addEventListener('pointercancel', function(){ dragging = false; knob.classList.remove('grabbing'); });
      knob.addEventListener('keydown', function(e){ if (e.key === 'ArrowUp' || e.key === 'ArrowRight'){ setIdx(idx + 1); e.preventDefault(); } if (e.key === 'ArrowDown' || e.key === 'ArrowLeft'){ setIdx(idx - 1); e.preventDefault(); } });
      updateVisual();
      return { setIdx: setIdx, getIdx: function(){ return idx; } };
    }

    var triggerContainer = document.getElementById('triggerKnobs');
    buildKnob(triggerContainer, { name: 'LEVEL', steps: TRIG_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v + ' div'; }, initial: 3, onChange: function(v){ state.trigger.level = v; render(); } });
    var slopeWrap = document.createElement('div');
    slopeWrap.className = 'knob-wrap';
    slopeWrap.innerHTML = '<button class="switch-btn active" id="slopeBtn" style="min-width:60px;height:36px">↗ صاعد</button><div class="knob-label">SLOPE</div><div class="knob-value" style="visibility:hidden">—</div>';
    triggerContainer.appendChild(slopeWrap);
    var slopeBtn = slopeWrap.querySelector('#slopeBtn');
    slopeBtn.addEventListener('click', function(){ state.trigger.slope = state.trigger.slope === 'rising' ? 'falling' : 'rising'; slopeBtn.textContent = state.trigger.slope === 'rising' ? '↗ صاعد' : '↘ هابط'; render(); });

    buildKnob(document.getElementById('horizKnobs'), { name: 'TIME/DIV', steps: TIME_STEPS, format: fmtT, initial: 2, onChange: function(v){ state.horizontal.timeDiv = v; render(); } });

    var ch1Container = document.getElementById('ch1Knobs');
    buildKnob(ch1Container, { name: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 2, onChange: function(v){ state.ch1.voltsDiv = v; render(); } });
    buildKnob(ch1Container, { name: 'POSITION', steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 3, onChange: function(v){ state.ch1.position = v; render(); } });
    var coupWrap = document.createElement('div');
    coupWrap.className = 'knob-wrap';
    coupWrap.innerHTML = '<button class="switch-btn active" id="coupBtn" style="min-width:60px;height:36px">DC</button><div class="knob-label">COUPLING</div><div class="knob-value" style="visibility:hidden">—</div>';
    ch1Container.appendChild(coupWrap);
    var coupBtn = coupWrap.querySelector('#coupBtn');
    coupBtn.addEventListener('click', function(){ var order = ['DC', 'AC', 'GND']; var next = order[(order.indexOf(state.ch1.coupling) + 1) % order.length]; state.ch1.coupling = next; coupBtn.textContent = next; render(); });

    var ch2Container = document.getElementById('ch2Knobs');
    buildKnob(ch2Container, { name: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV, initial: 2, onChange: function(){} });
    buildKnob(ch2Container, { name: 'POSITION', steps: POS_STEPS, format: function(v){ return v === 0 ? '0' : (v > 0 ? '+' : '') + v; }, initial: 3, onChange: function(){} });

    document.querySelectorAll('.ss-wave-btn').forEach(function(btn){ btn.addEventListener('click', function(){ document.querySelectorAll('.ss-wave-btn').forEach(function(b){ b.classList.remove('active'); }); btn.classList.add('active'); state.signal.waveform = btn.dataset.w; render(); }); });
    document.getElementById('ssFreq').addEventListener('input', function(e){ state.signal.frequency = parseInt(e.target.value, 10); document.getElementById('ssFreqVal').textContent = state.signal.frequency >= 1000 ? (state.signal.frequency / 1000).toFixed(2) + ' kHz' : state.signal.frequency + ' Hz'; render(); });
    document.getElementById('ssAmp').addEventListener('input', function(e){ state.signal.amplitude = parseFloat(e.target.value); document.getElementById('ssAmpVal').textContent = state.signal.amplitude.toFixed(1) + ' Vpp'; render(); });

    document.getElementById('powerBtn').addEventListener('click', function(e){ state.power = !state.power; e.currentTarget.classList.toggle('off', !state.power); render(); });

    var canvas = document.getElementById('scopeCanvas');
    var ctx = canvas.getContext('2d');
    var screenEl = document.getElementById('scopeScreen');

    function drawScope(){
      var W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      if (!state.power){ ctx.fillStyle = '#020805'; ctx.fillRect(0, 0, W, H); return; }
      var bg = ctx.createRadialGradient(W/2, H/2, 50, W/2, H/2, W * 0.75);
      bg.addColorStop(0, '#0b2016'); bg.addColorStop(1, '#040c08');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var DIV_X = 10, DIV_Y = 8, pxDivX = W / DIV_X, pxDivY = H / DIV_Y;
      ctx.strokeStyle = 'rgba(0,255,136,0.14)'; ctx.lineWidth = 1;
      for (var i = 1; i < DIV_X; i++){ ctx.beginPath(); ctx.moveTo(i * pxDivX, 0); ctx.lineTo(i * pxDivX, H); ctx.stroke(); }
      for (var j = 1; j < DIV_Y; j++){ ctx.beginPath(); ctx.moveTo(0, j * pxDivY); ctx.lineTo(W, j * pxDivY); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(0,255,136,0.35)'; ctx.setLineDash([6,6]); ctx.beginPath(); ctx.moveTo(W/2,0); ctx.lineTo(W/2,H); ctx.moveTo(0,H/2); ctx.lineTo(W,H/2); ctx.stroke(); ctx.setLineDash([]);
      var trigPxPerDiv = pxDivY / state.ch1.voltsDiv;
      var trigY = H/2 - state.trigger.level * trigPxPerDiv;
      ctx.strokeStyle = 'rgba(242,212,146,0.55)'; ctx.setLineDash([4,4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, trigY); ctx.lineTo(W, trigY); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#f2d492'; ctx.beginPath(); ctx.moveTo(W-8, trigY); ctx.lineTo(W, trigY-5); ctx.lineTo(W, trigY+5); ctx.closePath(); ctx.fill();
      // Channel marker CH1 (left side)
      var chMarkerY = H/2 - (state.ch1.position || 0) * pxDivY;
      ctx.fillStyle = '#00ff88';
      ctx.beginPath();
      ctx.moveTo(5, chMarkerY - 7);
      ctx.lineTo(19, chMarkerY);
      ctx.lineTo(5, chMarkerY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 12px Courier New';
      ctx.fillText('1', 24, chMarkerY - 10);

      if (state.ch1.coupling !== 'GND'){
        var totalTimeMs = state.horizontal.timeDiv * DIV_X;
        var totalTimeSec = totalTimeMs / 1000;
        var periodSec = 1 / state.signal.frequency;
        var cyclesVisible = totalTimeSec / periodSec;
        var pxPerCycle = W / cyclesVisible;
        var pxPerVolt = pxDivY / state.ch1.voltsDiv;
        var peak = state.signal.amplitude / 2;
        var offsetPx = state.ch1.position * pxDivY;
        ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 3; ctx.shadowColor = '#00ff88'; ctx.shadowBlur = 14; ctx.beginPath();
        for (var px = 0; px <= W; px++){
          var phase = (px / pxPerCycle) * 2 * Math.PI;
          var v;
          if (state.signal.waveform === 'sine') v = Math.sin(phase);
          else if (state.signal.waveform === 'square') v = Math.sin(phase) >= 0 ? 1 : -1;
          else { var t = (phase / (2 * Math.PI)) % 1; v = t < 0.25 ? t * 4 : t < 0.75 ? 2 - t * 4 : t * 4 - 4; }
          var signalV = v * peak;
          var y = H/2 - offsetPx - signalV * pxPerVolt;
          if (px === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
        }
        ctx.stroke(); ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = 'rgba(0,255,136,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); var y = H/2 - state.ch1.position * pxDivY; ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }
    function updateReadouts(){
      var fTxt = state.signal.frequency >= 1000 ? (state.signal.frequency / 1000).toFixed(2) + ' kHz' : state.signal.frequency + ' Hz';
      document.getElementById('rFreq').textContent = fTxt;
      document.getElementById('rAmp').textContent = state.signal.amplitude.toFixed(2) + ' Vpp';
      document.getElementById('rDiv').textContent = fmtT(state.horizontal.timeDiv) + ' · ' + fmtV(state.ch1.voltsDiv);
    }
    function render(){ screenEl.classList.toggle('off', !state.power); drawScope(); updateReadouts(); }

    function showBncTip(title, text){
      var tip = document.getElementById('bncTip');
      if (!tip){ tip = document.createElement('div'); tip.id = 'bncTip'; tip.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(120%);padding:16px 22px;background:linear-gradient(135deg,#1a1a28,#0e0e1a);border:1px solid #f29559;border-radius:12px;color:#f8f9fa;max-width:400px;box-shadow:0 20px 50px rgba(0,0,0,0.9);z-index:500;transition:transform 0.4s cubic-bezier(0.16,1,0.3,1);font-size:13px;line-height:1.6'; document.body.appendChild(tip); }
      tip.innerHTML = '<b style="color:#f29559">' + title + '</b><br>' + text;
      tip.style.transform = 'translateX(-50%) translateY(0)';
      clearTimeout(tip._t);
      tip._t = setTimeout(function(){ tip.style.transform = 'translateX(-50%) translateY(120%)'; }, 3500);
    }
    document.querySelectorAll('.bnc-unit').forEach(function(u){ u.addEventListener('click', function(){ var which = u.dataset.bnc; var map = { ch1: { title: 'مدخل CH1', text: 'هنا توصل المجس الأول. أحمر في CH1، والأرضي (التمساح) في مرجع الدائرة (GND).' }, ch2: { title: 'مدخل CH2', text: 'للمقارنة بين إشارتين. نفس طريقة CH1 — استخدم مجساً ثانياً.' }, ext: { title: 'مدخل EXT', text: 'لتزامن خارجي من مصدر آخر. لا تستخدمه في التجارب الأساسية.' } }; var info = map[which]; if (info) showBncTip(info.title, info.text); }); });

    function openInfoPanel(){
      var cards = [
        { icon: '📺', title: 'الشاشة CRT', func: 'تعرض الموجة الكهربائية بصرياً. المحور الأفقي زمن، والعمودي جهد.', when: 'لتحليل أي إشارة: شكلها، ترددها، سعتها، والتشويه فيها.', how: 'راقب الشكل واستخدم شبكة التقسيمات لحساب السعة والتردد بدقة.', connect: 'لا تحتاج توصيل — هي عرض فقط.' },
        { icon: '🎛️', title: 'مقبض VOLTS/DIV', func: 'يحدد حجم الجهد الذي يمثله كل قسم رأسي على الشاشة.', when: 'لضبط حجم الموجة بحيث تكون واضحة على الشاشة (لا صغيرة جداً ولا مقطوعة).', how: 'أدر المقبض وشاهد الموجة تكبر أو تصغر. اقرأ القيمة أعلى المقبض.', connect: 'يعمل تلقائياً — لا يحتاج توصيل.' },
        { icon: '🎛️', title: 'مقبض TIME/DIV', func: 'يحدد سرعة المسح الأفقي — أي مقدار الزمن لكل قسم.', when: 'لضبط عدد الدورات المعروضة. لرؤية موجة واحدة كاملة، اختر زمناً يطابق دور الإشارة.', how: 'أدر المقبض: زيادة = دورات أقل (تمدد)، تقليل = دورات أكثر (انضغاط).', connect: 'يعمل تلقائياً.' },
        { icon: '🎯', title: 'TRIGGER LEVEL + SLOPE', func: 'LEVEL يحدد قيمة الجهد التي تبدأ عندها الموجة بالرسم. SLOPE يحدد اتجاه العبور (صاعد أو هابط).', when: 'عندما تبدو الموجة «تتزحلق» أفقياً — اضبط LEVEL حتى تستقر الصورة.', how: 'حرّك LEVEL حتى يتقاطع مع الإشارة، واختر SLOPE حسب أول عبور.', connect: 'يعمل تلقائياً.' },
        { icon: '🔌', title: 'مدخل CH1 / CH2 (BNC)', func: 'توصيل المجس للإشارة. CH1 للإشارة الأولى، CH2 للمقارنة.', when: 'لقياس إشارة واحدة (CH1) أو مقارنة إشارتين في الطور والسعة (CH1 + CH2).', how: 'أدخل رأس BNC في المدخل حتى يثبت بصوت «كليك».', connect: 'المجس: أحمر → CH1، التمساح الأسود → مرجع الدائرة (GND).' },
        { icon: '⚡', title: 'مفتاح AC / DC / GND (COUPLING)', func: 'DC يمرر الجهد الكامل (مستمر + متردد). AC يحجب المركّب المستمر. GND يفصل الإشارة ويصل الأرضي.', when: 'DC لفحص الجهد الكامل. AC لإزالة الإزاحة ورؤية التموج. GND للتحقق من خط الصفر.', how: 'اضغط الزر لتتنقل بين الأوضاع الثلاثة.', connect: 'لا يحتاج توصيل.' },
        { icon: '⏻', title: 'زر POWER', func: 'يشغّل/يفصل الجهاز.', when: 'قبل كل استخدام — وأطفئه بعد الانتهاء من التجربة.', how: 'اضغط الزر مرة للتشغيل، مرة للإطفاء. أعطِه ثوانٍ ليسخن الفتيل.', connect: 'لا يحتاج توصيل.' },
        { icon: '🔌', title: 'مصدر الإشارة (اختياري)', func: 'لتغذية الجهاز بإشارة اختبار محددة (شكل + تردد + سعة).', when: 'عندما لا يوجد مصدر خارجي، أو لتعلّم العلاقة بين إعدادات الجهاز والإشارة.', how: 'اختر الشكل، اضبط التردد والسعة — ثم راقب كيف تتغير الشاشة.', connect: 'تلقائي — إشارة مُدخلة افتراضياً إلى CH1.' }
      ];
      var panel = document.getElementById('infoPanel');
      if (!panel){
        panel = document.createElement('div');
        panel.id = 'infoPanel';
        panel.className = 'info-panel';
        panel.innerHTML =
          '<div class="info-panel-inner">' +
            '<div class="info-header"><h2>📖 دليل الاستخدام التفصيلي</h2><button class="info-close" aria-label="إغلاق">✕</button></div>' +
            '<div class="info-grid" id="infoGrid"></div>' +
            '<div class="info-connect"><h3>🔌 دليل الربط الصحيح — كيف توصّل المجس؟</h3><div class="info-connect-steps">' +
              '<div class="info-connect-step"><b>1) توصيل CH1</b> أدخل رأس BNC للمجس في مدخل CH1 حتى تسمع «كليك».</div>' +
              '<div class="info-connect-step"><b>2) توصيل الأرضي</b> التمساح الأسود (GND) يوضع على مرجع الدائرة (نقطة الأرضي).</div>' +
              '<div class="info-connect-step"><b>3) طرف القياس</b> الطرف الأحمر (الرأس) يوضع على النقطة المراد قياس جهدها.</div>' +
              '<div class="info-connect-step"><b>4) قبل التشغيل</b> تحقق من أن المجس مصنّف للجهد المقاس.</div>' +
            '</div></div>' +
          '</div>';
        document.body.appendChild(panel);
        panel.querySelector('.info-close').onclick = closeInfoPanel;
        panel.addEventListener('click', function(e){ if (e.target === panel) closeInfoPanel(); });
        document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeInfoPanel(); });
        var grid = panel.querySelector('#infoGrid');
        cards.forEach(function(c){ var el = document.createElement('div'); el.className = 'info-card'; el.innerHTML = '<span class="info-card-icon">' + c.icon + '</span><div class="info-card-title">' + c.title + '</div><div class="info-card-section"><div class="info-card-section-label">🎯 الوظيفة</div><div class="info-card-section-text">' + c.func + '</div></div><div class="info-card-section"><div class="info-card-section-label">⏱ متى نستخدمه</div><div class="info-card-section-text">' + c.when + '</div></div><div class="info-card-section"><div class="info-card-section-label">🛠 كيف</div><div class="info-card-section-text">' + c.how + '</div></div><div class="info-card-section"><div class="info-card-section-label">🔗 الربط</div><div class="info-card-section-text">' + c.connect + '</div></div>'; grid.appendChild(el); });
      }
      panel.classList.add('show'); document.body.style.overflow = 'hidden';
    }
    function closeInfoPanel(){ var p = document.getElementById('infoPanel'); if (p) p.classList.remove('show'); document.body.style.overflow = ''; }
    document.getElementById('infoFab').addEventListener('click', openInfoPanel);
    render();
  }

  function initMultimeter(){
    app.innerHTML = '<div class="sim-header"><h1>🧪 مختبر المولتيميتر</h1><p>قريباً — قياسات حقيقية مع مقابض تفاعلية</p></div><div class="sim-device-picker"><a href="sim.html?id=oscilloscope">📈 أوسيلوسكوب</a><a href="sim.html?id=multimeter" class="active">🔎 مولتيميتر</a><a href="sim.html?id=psu">🔋 مصدر قدرة</a></div><div class="sim-layout"><div class="real-scope" style="padding:60px 30px;text-align:center"><div style="font-size:48px;margin-bottom:16px">🔎</div><h3 style="color:#f2d492;font-size:18px;margin-bottom:10px">🚧 قيد التطوير</h3><p style="color:#b8b08d;font-size:14px;line-height:1.8;max-width:400px;margin:0 auto">المولتيميتر الافتراضي سيتيح لك: اختيار نوع القياس (V / A / Ω)، توصيل المجسّين، ورؤية القراءة على شاشة رقمية.</p></div></div>';
  }
  function initPsu(){
    app.innerHTML = '<div class="sim-header"><h1>🧪 مختبر مصدر القدرة</h1><p>قريباً — جهد وتيار وشاشة LED وحمل افتراضي</p></div><div class="sim-device-picker"><a href="sim.html?id=oscilloscope">📈 أوسيلوسكوب</a><a href="sim.html?id=multimeter">🔎 مولتيميتر</a><a href="sim.html?id=psu" class="active">🔋 مصدر قدرة</a></div><div class="sim-layout"><div class="real-scope" style="padding:60px 30px;text-align:center"><div style="font-size:48px;margin-bottom:16px">🔋</div><h3 style="color:#f2d492;font-size:18px;margin-bottom:10px">🚧 قيد التطوير</h3><p style="color:#b8b08d;font-size:14px;line-height:1.8;max-width:400px;margin:0 auto">مصدر القدرة الافتراضي سيتيح لك: ضبط الجهد (0-30V) والتيار (0-5A)، شاشة LED حقيقية، ورؤية التحذيرات عند القصر.</p></div></div>';
  }
})();
