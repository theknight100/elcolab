/* ============================================================
   simulator.js — Realistic Virtual Oscilloscope (Part A)
   ============================================================ */
(function(){
  'use strict';

  const DEVICE_ID = new URLSearchParams(location.search).get('id') || 'oscilloscope';
  const app = document.getElementById('simApp');
  if (!app) return;

  if (DEVICE_ID === 'multimeter' || DEVICE_ID === 'victor-88a' || DEVICE_ID === 'victor-vc8045ii')
    initMultimeter();
  else if (DEVICE_ID === 'psu' || DEVICE_ID === 'lwdqgs-apr3005' || DEVICE_ID === 'tp1305ec')
    initPsu();
  else
    initOscilloscope();

  // ============================================================
  //  OSCILLOSCOPE
  // ============================================================
  function initOscilloscope(){
    const state = {
      power: true,
      signal: { waveform: 'sine', frequency: 1000, amplitude: 5 },
      ch1: { voltsDiv: 2, position: 0, coupling: 'DC' },
      horizontal: { timeDiv: 0.5 },
      trigger: { level: 0, slope: 'rising' }
    };

    const VOLTS_STEPS = [0.5, 1, 2, 5, 10];
    const TIME_STEPS  = [0.1, 0.2, 0.5, 1, 2, 5];
    const POS_STEPS   = [-3, -2, -1, 0, 1, 2, 3];
    const TRIG_STEPS  = [-3, -2, -1, 0, 1, 2, 3];

    const fmtV = v => v >= 1 ? v + ' V' : (v * 1000) + ' mV';
    const fmtT = t => t >= 1 ? t + ' ms' : (t * 1000) + ' µs';

    app.innerHTML = `
      <div class="sim-header">
        <h1>🧪 مختبر الأوسيلوسكوب الافتراضي</h1>
        <p>اضبط المقابض وشاهد الموجة تتغير لحظياً كما في الجهاز الحقيقي</p>
      </div>
      <div class="sim-device-picker">
        <a href="sim.html?id=oscilloscope" class="${(DEVICE_ID==='oscilloscope'||DEVICE_ID==='analog-scope')?'active':''}">📈 أوسيلوسكوب</a>
        <a href="sim.html?id=multimeter" class="${(DEVICE_ID==='multimeter'||DEVICE_ID.includes('victor'))?'active':''}">🔎 مولتيميتر</a>
        <a href="sim.html?id=psu" class="${(DEVICE_ID==='psu'||DEVICE_ID.includes('apr')||DEVICE_ID.includes('tp'))?'active':''}">🔋 مصدر قدرة</a>
      </div>

      <div class="sim-layout">
        <div class="real-scope">
          <div class="scope-top-bar">
            <div class="scope-brand">GWINSTEK</div>
            <div class="scope-model">GOS-620 · 20 MHz OSCILLOSCOPE</div>
          </div>

          <div class="scope-face">
            <div class="scope-screen-wrap">
              <div class="scope-screen" id="scopeScreen">
                <canvas id="scopeCanvas" width="1000" height="750"></canvas>
                <div class="scope-readout">
                  <span id="rFreq">1.00 kHz</span>
                  <span id="rAmp">5.00 Vpp</span>
                  <span id="rDiv">0.5 ms · 2 V</span>
                </div>
              </div>
            </div>

            <div class="scope-panel">
              <div class="scope-section">
                <div class="section-title">TRIGGER</div>
                <div class="knobs-row" id="triggerKnobs"></div>
              </div>
              <div class="scope-section">
                <div class="section-title">HORIZONTAL</div>
                <div class="knobs-row" id="horizKnobs"></div>
              </div>
              <div class="scope-section">
                <div class="section-title">VERTICAL</div>
                <div class="channel-block">
                  <div class="channel-label">CH 1</div>
                  <div class="knobs-row" id="ch1Knobs"></div>
                </div>
                <div class="channel-block dimmed">
                  <div class="channel-label">CH 2 (غير مُفعّل)</div>
                  <div class="knobs-row" id="ch2Knobs"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="scope-bottom">
            <button class="power-switch" id="powerBtn">
              <span class="power-icon">⏻</span>
              <span>POWER</span>
            </button>
            <div class="bnc-cluster">
              <div class="bnc-unit" data-bnc="ch1" title="CH1 BNC — الإشارة الأولى">
                <div class="bnc-connector"></div>
                <div class="bnc-label">CH 1</div>
              </div>
              <div class="bnc-unit" data-bnc="ch2" title="CH2 BNC — الإشارة الثانية">
                <div class="bnc-connector"></div>
                <div class="bnc-label">CH 2</div>
              </div>
              <div class="bnc-unit" data-bnc="ext" title="EXT — مصدر التزامن الخارجي">
                <div class="bnc-connector"></div>
                <div class="bnc-label">EXT</div>
              </div>
            </div>
          </div>
        </div>

        <div class="signal-source">
          <div class="ss-title">🔌 مصدر الإشارة المُدخلة (اختبار)</div>
          <div class="ss-controls">
            <div class="ss-group">
              <label>الشكل</label>
              <div class="ss-wave-btns">
                <button class="ss-wave-btn active" data-w="sine">∿</button>
                <button class="ss-wave-btn" data-w="square">⊓</button>
                <button class="ss-wave-btn" data-w="triangle">△</button>
              </div>
            </div>
            <div class="ss-group">
              <label>التردد</label>
              <input type="range" id="ssFreq" min="100" max="5000" step="100" value="1000">
              <span id="ssFreqVal">1.00 kHz</span>
            </div>
            <div class="ss-group">
              <label>السعة</label>
              <input type="range" id="ssAmp" min="0.5" max="10" step="0.5" value="5">
              <span id="ssAmpVal">5.0 Vpp</span>
            </div>
          </div>
        </div>

        <button class="info-fab" id="infoFab">📖 معلومات مهمة إضافية</button>
      </div>
    `;

    // --- Knob builder ---
    function buildKnob(container, cfg){
      const { name, steps, format, initial, onChange } = cfg;
      let idx = initial;
      const wrap = document.createElement('div');
      wrap.className = 'knob-wrap';
      wrap.innerHTML = `
        <div class="knob" tabindex="0" role="slider" aria-label="${name}">
          <div class="knob-grip"></div>
          <div class="knob-pointer"></div>
          <div class="knob-center"></div>
        </div>
        <div class="knob-label">${name}</div>
        <div class="knob-value"></div>
      `;
      container.appendChild(wrap);
      const knob = wrap.querySelector('.knob');
      const valEl = wrap.querySelector('.knob-value');

      function updateVisual(){
        const pct = steps.length > 1 ? idx / (steps.length - 1) : 0;
        const angle = -135 + pct * 270;
        knob.style.transform = 'rotate(' + angle + 'deg)';
        valEl.textContent = format(steps[idx]);
      }
      function setIdx(i, silent){
        idx = Math.max(0, Math.min(steps.length - 1, i));
        updateVisual();
        if (!silent) onChange(steps[idx]);
      }
      knob.addEventListener('click', () => {
        if (knob._dragged) return;
        setIdx((idx + 1) % steps.length);
      });
      let startY = 0, startIdx = 0, dragging = false;
      knob.addEventListener('pointerdown', (e) => {
        dragging = true; knob._dragged = false;
        startY = e.clientY; startIdx = idx;
        knob.setPointerCapture(e.pointerId);
        knob.classList.add('grabbing');
        e.preventDefault();
      });
      knob.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dy = startY - e.clientY;
        if (Math.abs(dy) > 6) knob._dragged = true;
        const stepDelta = Math.round(dy / 28);
        const newIdx = Math.max(0, Math.min(steps.length - 1, startIdx + stepDelta));
        if (newIdx !== idx) setIdx(newIdx);
      });
      knob.addEventListener('pointerup', () => {
        dragging = false; knob.classList.remove('grabbing');
        setTimeout(() => { knob._dragged = false; }, 15);
      });
      knob.addEventListener('pointercancel', () => { dragging = false; knob.classList.remove('grabbing'); });
      knob.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight'){ setIdx(idx + 1); e.preventDefault(); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft'){ setIdx(idx - 1); e.preventDefault(); }
      });
      updateVisual();
      return { setIdx, getIdx: () => idx };
    }

    // --- Build TRIGGER ---
    const triggerContainer = document.getElementById('triggerKnobs');
    buildKnob(triggerContainer, {
      name: 'LEVEL', steps: TRIG_STEPS,
      format: v => v === 0 ? '0' : (v > 0 ? '+' : '') + v + ' div',
      initial: 3,
      onChange: v => { state.trigger.level = v; render(); }
    });
    const slopeWrap = document.createElement('div');
    slopeWrap.className = 'knob-wrap';
    slopeWrap.innerHTML = '<button class="switch-btn active" id="slopeBtn" style="min-width:60px;height:36px">↗ صاعد</button><div class="knob-label">SLOPE</div><div class="knob-value" style="visibility:hidden">—</div>';
    triggerContainer.appendChild(slopeWrap);
    const slopeBtn = slopeWrap.querySelector('#slopeBtn');
    slopeBtn.addEventListener('click', () => {
      state.trigger.slope = state.trigger.slope === 'rising' ? 'falling' : 'rising';
      slopeBtn.textContent = state.trigger.slope === 'rising' ? '↗ صاعد' : '↘ هابط';
      render();
    });

    // --- Build HORIZONTAL ---
    buildKnob(document.getElementById('horizKnobs'), {
      name: 'TIME/DIV', steps: TIME_STEPS, format: fmtT,
      initial: 2, onChange: v => { state.horizontal.timeDiv = v; render(); }
    });

    // --- Build CH1 ---
    const ch1Container = document.getElementById('ch1Knobs');
    buildKnob(ch1Container, {
      name: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV,
      initial: 2, onChange: v => { state.ch1.voltsDiv = v; render(); }
    });
    buildKnob(ch1Container, {
      name: 'POSITION', steps: POS_STEPS,
      format: v => v === 0 ? '0' : (v > 0 ? '+' : '') + v,
      initial: 3, onChange: v => { state.ch1.position = v; render(); }
    });
    const coupWrap = document.createElement('div');
    coupWrap.className = 'knob-wrap';
    coupWrap.innerHTML = '<button class="switch-btn active" id="coupBtn" style="min-width:60px;height:36px">DC</button><div class="knob-label">COUPLING</div><div class="knob-value" style="visibility:hidden">—</div>';
    ch1Container.appendChild(coupWrap);
    const coupBtn = coupWrap.querySelector('#coupBtn');
    coupBtn.addEventListener('click', () => {
      const order = ['DC', 'AC', 'GND'];
      const next = order[(order.indexOf(state.ch1.coupling) + 1) % order.length];
      state.ch1.coupling = next;
      coupBtn.textContent = next;
      render();
    });

    // --- Build CH2 (disabled) ---
    const ch2Container = document.getElementById('ch2Knobs');
    buildKnob(ch2Container, {
      name: 'VOLTS/DIV', steps: VOLTS_STEPS, format: fmtV,
      initial: 2, onChange: () => {}
    });
    buildKnob(ch2Container, {
      name: 'POSITION', steps: POS_STEPS,
      format: v => v === 0 ? '0' : (v > 0 ? '+' : '') + v,
      initial: 3, onChange: () => {}
    });

    // --- Signal source handlers ---
    document.querySelectorAll('.ss-wave-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ss-wave-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.signal.waveform = btn.dataset.w;
        render();
      });
    });
    document.getElementById('ssFreq').addEventListener('input', e => {
      state.signal.frequency = parseInt(e.target.value, 10);
      document.getElementById('ssFreqVal').textContent =
        state.signal.frequency >= 1000
          ? (state.signal.frequency / 1000).toFixed(2) + ' kHz'
          : state.signal.frequency + ' Hz';
      render();
    });
    document.getElementById('ssAmp').addEventListener('input', e => {
      state.signal.amplitude = parseFloat(e.target.value);
      document.getElementById('ssAmpVal').textContent = state.signal.amplitude.toFixed(1) + ' Vpp';
      render();
    });

    // --- Power button ---
    document.getElementById('powerBtn').addEventListener('click', (e) => {
      state.power = !state.power;
      e.currentTarget.classList.toggle('off', !state.power);
      render();
    });

    // --- Placeholder for Part B ---
    // (Canvas + rendering + info panel defined in Part B)
    window.__scopeState = state;
  }
