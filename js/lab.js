/* ═══════════════════════════════════════════════════════
 * Lab — Interactive Circuit Lab
 * Version: 5 (post major-fix)
 *
 * Architecture:
 * - state: current experiment state + device state
 * - TERMS: registry of all terminals (id, x, y, role, hint)
 * - EXPERIMENTS: 3 lab experiments with step-by-step instructions
 * - draw*(): SVG builders for each device
 * - simulate(): time-domain rectifier simulator
 * - updateScopeWave(): renders Vin/Vout traces on CRT
 * - drawMeters(): updates all displays (FG, PSU, DMM, Bench)
 * - bindBoardEvents(): terminal clicks, knob drags, button presses
 * ═══════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var app = document.getElementById('labApp');
  if (!app) return;
  var expId = new URLSearchParams(location.search).get('id') || 'half-wave';
  var IS_TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;


  // ═══════════════════════════════════════════════════════
  // Mobile UX helpers
  // ═══════════════════════════════════════════════════════
  function haptic(pattern) {
    if (!IS_TOUCH || !navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch(e) {}
  }

  function scrollToStep(smooth) {
    if (!IS_TOUCH) return;
    var step = state.exp && state.exp.steps[state.stepIndex];
    if (!step) return;
    var t1 = TERMS[step.from], t2 = TERMS[step.to];
    if (!t1 || !t2) return;
    var wrap = document.querySelector('.lab-board-wrap');
    var svg = document.getElementById('boardSvg');
    if (!wrap || !svg) return;
    requestAnimationFrame(function() {
      var svgRect = svg.getBoundingClientRect();
      if (svgRect.width === 0) return;
      var viewScale = svgRect.width / 1800;
      var cx = (t1.x + t2.x) / 2;
      var cy = (t1.y + t2.y) / 2;
      var targetX = cx * viewScale - wrap.clientWidth / 2;
      var targetY = cy * viewScale - wrap.clientHeight / 2;
      var maxX = Math.max(0, svgRect.width - wrap.clientWidth);
      var maxY = Math.max(0, svgRect.height - wrap.clientHeight);
      targetX = Math.max(0, Math.min(maxX, targetX));
      targetY = Math.max(0, Math.min(maxY, targetY));
      try {
        wrap.scrollTo({ left: targetX, top: targetY, behavior: smooth === false ? 'auto' : 'smooth' });
      } catch(e) {
        wrap.scrollLeft = targetX;
        wrap.scrollTop = targetY;
      }
    });
  }

  function resetBoardView() {
    if (!IS_TOUCH) return;
    var wrap = document.querySelector('.lab-board-wrap');
    if (wrap) {
      try { wrap.scrollTo({ left: 0, top: 0, behavior: 'smooth' }); }
      catch(e) { wrap.scrollLeft = 0; wrap.scrollTop = 0; }
    }
  }

  var state = { wires:[], pending:null, f:1000, vp:5, hasCap:false, c:100e-6, rLoad:1000,
    exp:null, stepIndex:0, xp:0, samples:null, metrics:null, zoom:1,
    sc: { vdiv: 8, tdiv: 9, pos: 0, trig: 0, power: true, inten: 85, focus: 90 },
    fg: { wave:'sine', run:true, att20:false, att40:false, fineFreq:false, fineAmp:false },
    psu: [{on:true,vSet:12,iSet:2},{on:true,vSet:12,iSet:2}],
    dmmDial: [0,1,2,3],
    benchDial: 0,
    mainSwitch: false
  };
  var VDIV_STEPS = [5e-3, 1e-2, 2e-2, 5e-2, 0.1, 0.2, 0.5, 1, 2, 5];
  var TDIV_STEPS = [0.5, 0.2, 0.1, 50e-3, 20e-3, 10e-3, 5e-3, 2e-3, 1e-3, 0.5e-3, 0.2e-3, 0.1e-3, 50e-6, 20e-6, 10e-6, 5e-6, 2e-6, 1e-6];
  function fmtV(v){ return v < 1 ? (v*1000).toFixed(0)+'mV' : v+'V'; }
  function fmtT(t){ return t >= 1e-3 ? (t*1000).toFixed(t<0.01?2:1)+'ms' : (t*1e6).toFixed(1)+'µs'; }
  var TERMS = {};
  function reg(id, x, y, opts){
    opts = opts || {};
    TERMS[id] = {
      id:id, x:x, y:y,
      kind: opts.kind || 'panel',
      label: opts.label || id,
      role: opts.role || 'طرف توصيل',
      hint: opts.hint || ''
    };
  }
  function loadXP(){ try { state.xp = parseInt(localStorage.getItem('lab-xp')||'0',10)||0; } catch(e){} }
  function saveXP(){ try { localStorage.setItem('lab-xp', String(state.xp)); } catch(e){} }

  /* ═══════ EXPERIMENTS with rich step explanations ═══════ */
  var EXPERIMENTS = {
    'half-wave': {
      title:'مقوّم نصف موجة', en:'Half-Wave', vdrop:0.7,
      desc:'دايود واحد يمرّر النصف الموجب فقط. النصف السالب يقطع. الانخفاض 0.7V.',
      steps: [
        {
          from:'FG_OUT', to:'D1_A',
          desc:'خرج المولّد → أنود الدايود D1',
          why:'الدايود يمرّر التيار في اتجاه واحد فقط: من الأنود (A) إلى الكاثود (K). لتقويم الإشارة، يجب إدخالها من الأنود.',
          benefit:'لو وصّلتَ بالمقلوب (من الكاثود)، الدايود سيحجب الإشارة بالكامل — سترى خطاً مستقيماً عند صفر.',
          formula:'V_A − V_K ≥ 0.7V → الدايود في حالة توصيل'
        },
        {
          from:'D1_K', to:'R1_1',
          desc:'كاثود D1 → طرف المقاومة R1k',
          why:'المقاومة R1k هي الحمل. بدونها الدائرة مفتوحة ولا تيار — لا يوجد جهد يُقاس على الخرج.',
          benefit:'الجهد على الحمل Vout هو ما ستقيسه الأوسيلوسكوب والأفوميتر.',
          formula:'Vout = V_in − 0.7V (في النصف الموجب)'
        },
        {
          from:'R1_2', to:'GND',
          desc:'الطرف الآخر للمقاومة → الأرضي GND',
          why:'كل دائرة تحتاج مسار عودة. الأرضي هو النقطة المرجعية (0V) لكل الأجهزة.',
          benefit:'بدون مسار العودة، التيار لا يكتمل — لا قراءة ولا موجة.',
          formula:'GND = 0V (مرجع القياس)'
        },
        {
          from:'FG_GND', to:'GND',
          desc:'أرضي المولّد → الأرضي المشترك',
          why:'ربط أرضي المولّد بأرضي الحمل يضمن أن كلا الطرفين يشيران إلى نفس 0V.',
          benefit:'بدون هذا الربط، ستظهر قراءة معكوسة أو غير مستقرة.',
          formula:'V(FG_GND) = V(GND) = 0V'
        },
        {
          from:'SC_P', to:'D1_K',
          desc:'مدخل CH1+ للأوسيلوسكوب → خرج الدايود',
          why:'مدخل CH1+ يقيس الجهد اللحظي. نوصله عند خرج الدايود لرؤية الموجة بعد التقويم.',
          benefit:'سترى على شاشة الأوسيلوسكوب النصف الموجب فقط — النصف السالب مُزال.',
          formula:'V_measured(t) = Vout(t)'
        },
        {
          from:'SC_G', to:'GND',
          desc:'أرضي CH1 → الأرضي',
          why:'أرضي الأوسيلوسكوب يوفر المرجع (0V) لقياس CH1.',
          benefit:'بدون الأرضي، الإشارة المعروضة ستكون متذبذبة بلا معنى.',
          formula:'V_CH1 = V(SC_P) − V(SC_G)'
        }
      ]
    },
    'full-wave': {
      title:'موجة كاملة (CT)', en:'Full-Wave', vdrop:0.7,
      desc:'دايودان يتناوبان — كل واحد يمرّر نصف موجة. يحتاج محوّلاً بنقطة وسطية CT.',
      steps: [
        {
          from:'FG_OUT', to:'D1_A',
          desc:'طرف المحوّل A → أنود D1',
          why:'المحوّل يعطي طرفين A و B بجهد متماثل حول النقطة الوسطى CT. D1 يستقبل إشارة الطرف A.',
          benefit:'خلال النصف الموجب للطرف A، D1 يوصل ويمرّر التيار إلى الحمل.',
          formula:'V_A = +Vp·sin(ωt)'
        },
        {
          from:'FG_CT', to:'D2_A',
          desc:'نقطة الوسط CT → أنود D2',
          why:'D2 يُغذّى من الطرف B عبر نقطة الوسط CT (وهو مرجع متماثل).',
          benefit:'خلال النصف الموجب للطرف B (أي السالب للطرف A)، D2 يوصل بدلاً من D1.',
          formula:'V_B = −Vp·sin(ωt)'
        },
        {
          from:'D1_K', to:'R1_1',
          desc:'كاثود D1 → طرف الحمل',
          why:'كاثود D1 هو خرج التقويم للنصف الموجب — نوصله بطرف الحمل.',
          benefit:'D1 يمرّر النصف الموجب إلى الحمل.',
          formula:'Vout(D1) = max(0, V_A − 0.7V)'
        },
        {
          from:'D2_K', to:'R1_1',
          desc:'كاثود D2 → نفس طرف الحمل',
          why:'كاثود D2 يوصل بنفس طرف الحمل — الدايودان يعملان بالتوازي على الحمل نفسه.',
          benefit:'النتيجة: موجتان متتاليتان في نفس الاتجاه — موجة كاملة مقوّمة.',
          formula:'Vout = max(Vout(D1), Vout(D2))'
        },
        {
          from:'FG_GND', to:'R1_2',
          desc:'طرف المحوّل B → الطرف الآخر للحمل',
          why:'الطرف الآخر للحمل يعود إلى الطرف B من المحوّل لإكمال المسار.',
          benefit:'بهذا يكتمل مسار العودة في كلا النصفين.',
          formula:'Return path: load → B → CT → load'
        },
        {
          from:'SC_P', to:'R1_1',
          desc:'CH1+ → خرج الحمل (DC+)',
          why:'نقيس عند الحمل مباشرة — هذه هي الموجة الكاملة المقوّمة.',
          benefit:'سترى تردداً مضاعفاً (2×f) — نصفا الموجة في نفس الاتجاه.',
          formula:'f_out = 2 × f_in'
        },
        {
          from:'SC_G', to:'R1_2',
          desc:'أرضي CH1 → الطرف الآخر للحمل',
          why:'مرجع القياس هو الطرف الآخر للحمل (DC−) — نفس نقطة مرجع الحمل.',
          benefit:'القراءة تعكس الجهد الفعلي على الحمل.',
          formula:'V_CH1 = V(load)'
        }
      ]
    },
    'bridge': {
      title:'قنطرة مقوّمة', en:'Bridge', vdrop:1.4,
      desc:'4 دايودات — انخفاض 1.4V ولا يحتاج نقطة وسطية.',
      steps: [
        {
          from:'FG_OUT', to:'D1_A',
          desc:'طرف A → أنود D1 (AC+)',
          why:'D1 يبدأ مسار التيار في النصف الموجب: من A عبر D1 إلى الحمل.',
          benefit:'لو عكستَ (أنود D4 مثلاً)، يختل التوجيه وقد لا تحصل على تقويم.',
          formula:'AC+ → D1_anode'
        },
        {
          from:'FG_OUT', to:'D2_K',
          desc:'طرف A → كاثود D2',
          why:'D2 يعمل في الاتجاه المعاكس (من B). كاثوده يتصل بطرف A لأن التيار سيخرج منه إلى الحمل.',
          benefit:'عندما يكون A موجباً، D2 مقطوع — لكنه سيعمل في النصف المعاكس.',
          formula:'AC+ → D2_cathode'
        },
        {
          from:'FG_GND', to:'D3_A',
          desc:'طرف B → أنود D3 (AC−)',
          why:'D3 يبدأ مسار التيار في النصف الذي يكون فيه B موجباً (أي A سالباً).',
          benefit:'يعمل بالتوازي مع D4 ليكمل القنطرة.',
          formula:'AC− → D3_anode'
        },
        {
          from:'FG_GND', to:'D4_K',
          desc:'طرف B → كاثود D4',
          why:'D4 يعمل في النصف المعاكس (من A). كاثوده على B لأن التيار سيخرج منه إلى الحمل.',
          benefit:'يكمل زوجي الدايودات في القنطرة.',
          formula:'AC− → D4_cathode'
        },
        {
          from:'D1_K', to:'R1_1',
          desc:'كاثود D1 → طرف الحمل (DC+)',
          why:'كاثود D1 هو أحد مخارج القنطرة الموجبة (النصف الموجب).',
          benefit:'D1 و D3 يتناوبان في تغذية الطرف الموجب للحمل.',
          formula:'DC+ = max(D1_K, D3_K) − drop'
        },
        {
          from:'D3_K', to:'R1_1',
          desc:'كاثود D3 → نفس طرف الحمل (DC+)',
          why:'كاثود D3 يوصل بنفس طرف الحمل — القنطرة تُنتج خرجاً موحّداً من كلا النصفين.',
          benefit:'النتيجة: جهد موجب مستمر على الحمل.',
          formula:'DC+ = V_bridge_out'
        },
        {
          from:'D2_A', to:'R1_2',
          desc:'أنود D2 → الطرف الآخر للحمل (DC−)',
          why:'D2 يعمل مع D4 لإعادة التيار من الحمل. أنوده يوصل بطرف DC−.',
          benefit:'هذا هو مسار العودة للنصف الموجب.',
          formula:'DC− = min(D2_A, D4_A)'
        },
        {
          from:'D4_A', to:'R1_2',
          desc:'أنود D4 → نفس الطرف الآخر (DC−)',
          why:'D4 يكمل مسار العودة في النصف المعاكس.',
          benefit:'كل نصف موجة له مسار عودة عبر D2 أو D4.',
          formula:'DC− = V_bridge_return'
        },
        {
          from:'SC_P', to:'R1_1',
          desc:'CH1+ → خرج الحمل (DC+)',
          why:'نقيس عند الحمل مباشرة — الجهد بعد التقويم الكامل.',
          benefit:'سترى موجة كاملة مقوّمة — تردد مضاعف 2×f.',
          formula:'Vout = |V_in| − 1.4V'
        },
        {
          from:'SC_G', to:'R1_2',
          desc:'أرضي CH1 → الطرف الآخر للحمل (DC−)',
          why:'مرجع القياس هو طرف العودة للحمل.',
          benefit:'قراءة صحيحة للجهد على الحمل.',
          formula:'V_CH1 = V(DC+) − V(DC−)'
        }
      ]
    },
    'transformer-ct': {
      title: 'موجة كاملة — محوّل CT',
      en: 'Full-Wave · Transformer',
      vdrop: 0.7,
      desc: 'محوّل 6-0-6V بمأخذ وسطي (CT) + دايودان. كل نصف موجة يمرّ عبر دايود مختلف. CT هو المرجع.',
      steps: [
        { from:'TR_A', to:'D1_A', desc:'طرف المحوّل A → أنود الدايود D1', why:'المحوّل يعطي طرفين A و B بجهد متماثل حول CT. D1 يستقبل إشارة الطرف A.', benefit:'خلال النصف الموجب لـ A، D1 يوصل ويمرّر التيار للحمل.', formula:'V_A = +Vp·sin(ωt)' },
        { from:'TR_B', to:'D2_A', desc:'طرف المحوّل B → أنود D2', why:'D2 يستقبل إشارة الطرف B من الجهة الأخرى من المحوّل.', benefit:'خلال النصف الموجب لـ B، D2 يوصل بدلاً من D1.', formula:'V_B = −Vp·sin(ωt)' },
        { from:'D1_K', to:'R1_1', desc:'كاثود D1 → طرف الحمل R1k', why:'كاثود D1 هو خرج التقويم للنصف الموجب.', benefit:'D1 يمرّر النصف الموجب إلى الحمل.', formula:'Vout(D1) = max(0, V_A − 0.7V)' },
        { from:'D2_K', to:'R1_1', desc:'كاثود D2 → نفس طرف الحمل', why:'كاثود D2 يوصل بنفس طرف الحمل — الدايودان يعملان بالتوازي.', benefit:'النتيجة: موجتان متتاليتان في نفس الاتجاه.', formula:'Vout = max(Vout(D1), Vout(D2))' },
        { from:'R1_2', to:'TR_CT', desc:'الطرف الآخر للحمل → نقطة الوسط CT', why:'الطرف الآخر للحمل يعود إلى النقطة الوسطى CT من المحوّل.', benefit:'يكتمل مسار العودة في كلا النصفين — CT هو المرجع المتماثل.', formula:'Return: load → CT → A or B → load' },
        { from:'SC_P', to:'R1_1', desc:'CH1+ → خرج الحمل (DC+)', why:'نقيس عند الحمل مباشرة — الموجة الكاملة المقوّمة.', benefit:'سترى تردداً مضاعفاً (2×f).', formula:'f_out = 2 × f_in' },
        { from:'SC_G', to:'TR_CT', desc:'أرضي CH1 → نقطة الوسط CT', why:'مرجع القياس هو نقطة الوسط CT.', benefit:'قراءة صحيحة للجهد على الحمل.', formula:'V_CH1 = V(load)' }
      ]
    }
  };

  /* ═══════ Physics — with current + power ═══════ */
  function simulate(type, f, vp, hasCap, c, rL){
    var spc=200, cyc=4, total=spc*cyc, dt=1/(f*spc), RC = hasCap ? (rL*c) : 1e9;
    var vdrop = (type==='bridge') ? 1.4 : 0.7, vout=0, sm=[];
    var fg = state.fg;
    var atten = (fg.att20?0.1:1)*(fg.att40?0.01:1);
    for(var i=0;i<total;i++){
      var t=i*dt;
      var ph = (f*t) % 1; if(ph<0) ph+=1;
      var w=0;
      if(fg.wave==='sine') w=Math.sin(2*Math.PI*ph);
      else if(fg.wave==='square') w=ph<0.5?1:-1;
      else w = ph<0.25?ph*4:(ph<0.75?2-ph*4:ph*4-4);
      var vin = fg.run ? (vp*atten*w) : 0;
      var rect;
      if(type==='half-wave'){ rect = vin>vdrop ? vin-vdrop : 0; }
      else { var a=Math.abs(vin); rect = a>vdrop ? a-vdrop : 0; }
      if(hasCap){ if(rect>vout) vout=rect; else vout*=Math.exp(-dt/RC); }
      else vout=rect;
      var iout = vout / rL;
      sm.push({ t:t, vin:vin, vout:vout, iout:iout });
    }
    var disp = sm.slice(sm.length-spc*2);
    var inMax=0, outMax=0, outMin=Infinity, sum=0, sum2=0, iSum=0, iMax=0, pSum=0, pMax=0;
    disp.forEach(function(s){
      if(Math.abs(s.vin)>inMax) inMax=Math.abs(s.vin);
      if(s.vout>outMax) outMax=s.vout;
      if(s.vout<outMin) outMin=s.vout;
      sum += s.vout; sum2 += s.vout*s.vout;
      iSum += s.iout; if(s.iout>iMax) iMax=s.iout;
      var p = s.vout*s.iout; pSum += p; if(p>pMax) pMax=p;
    });
    var n=disp.length;
    return { samples:disp, metrics:{ vpIn:inMax, vpOut:outMax, vrms:Math.sqrt(sum2/n), vdc:sum/n, ripple:outMax-outMin, ipPeak:iMax, idc:iSum/n, pAvg:pSum/n, pPeak:pMax } };
  }

  /* ═══════ SVG helpers (kept from v2) ═══════ */
  
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function syncFreqUI(){
    var el=document.getElementById('labFreq'); if(el) el.value=state.f;
    var d=document.getElementById('labFreqVal'); if(d) d.textContent=(state.f/1000).toFixed(2)+' kHz';
    var fgd=document.getElementById('fgFreqDisp'); if(fgd) fgd.textContent=(state.f/1000).toFixed(2);
  }
  function syncAmpUI(){
    var el=document.getElementById('labAmp'); if(el) el.value=state.vp;
    var d=document.getElementById('labAmpVal'); if(d) d.textContent=state.vp.toFixed(1)+' Vp';
    var fgd=document.getElementById('fgAmpDisp'); if(fgd) fgd.textContent=state.vp.toFixed(1);
  }
  var KNOB_DEFS = {
    'fg-freq': {
      get: function(){ return state.f; },
      set: function(v){ state.f = clamp(v,100,2000); syncFreqUI(); },
      step: function(){ return state.fg.fineFreq ? 10 : 100; },
      angle: function(v){ return -135 + ((v-100)/1900)*270; }
    },
    'fg-amp': {
      get: function(){ return state.vp; },
      set: function(v){ state.vp = clamp(v,1,10); syncAmpUI(); },
      step: function(){ return state.fg.fineAmp ? 0.1 : 0.5; },
      angle: function(v){ return -135 + ((v-1)/9)*270; }
    },
    'vdiv': {
      get: function(){ return state.sc.vdiv; },
      set: function(v){ state.sc.vdiv = clamp(Math.round(v),0,VDIV_STEPS.length-1); },
      step: function(){ return 1; },
      angle: function(v){ return -135 + (v/(VDIV_STEPS.length-1))*270; }
    },
    'tdiv': {
      get: function(){ return state.sc.tdiv; },
      set: function(v){ state.sc.tdiv = clamp(Math.round(v),0,TDIV_STEPS.length-1); },
      step: function(){ return 1; },
      angle: function(v){ return -135 + (v/(TDIV_STEPS.length-1))*270; }
    },
    'pos': {
      get: function(){ return state.sc.pos; },
      set: function(v){ state.sc.pos = clamp(v,-2.5,2.5); },
      step: function(){ return 0.5; },
      angle: function(v){ return -135 + ((v+2.5)/5)*270; }
    },
    'trig': {
      get: function(){ return state.sc.trig; },
      set: function(v){ state.sc.trig = clamp(v,-2.5,2.5); },
      step: function(){ return 0.5; },
      angle: function(v){ return -135 + ((v+2.5)/5)*270; }
    },
    'inten': {
      get: function(){ return state.sc.inten; },
      set: function(v){ state.sc.inten = clamp(v,10,100); },
      step: function(){ return 10; },
      angle: function(v){ return -135 + ((v-10)/90)*270; }
    },
    'focus': {
      get: function(){ return state.sc.focus; },
      set: function(v){ state.sc.focus = clamp(v,10,100); },
      step: function(){ return 10; },
      angle: function(v){ return -135 + ((v-10)/90)*270; }
    },
    'dmm-0': { get: function(){return state.dmmDial[0];}, set: function(v){state.dmmDial[0]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-1': { get: function(){return state.dmmDial[1];}, set: function(v){state.dmmDial[1]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-2': { get: function(){return state.dmmDial[2];}, set: function(v){state.dmmDial[2]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-3': { get: function(){return state.dmmDial[3];}, set: function(v){state.dmmDial[3]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'bench-dial': { get: function(){return state.benchDial;}, set: function(v){state.benchDial=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'psu-0-v': { get: function(){return state.psu[0].vSet;}, set: function(v){state.psu[0].vSet=clamp(v,0,30);}, step: function(){return 1;}, angle: function(v){return -135+(v/30)*270;} },
    'psu-0-i': { get: function(){return state.psu[0].iSet;}, set: function(v){state.psu[0].iSet=clamp(v,0,5);}, step: function(){return 0.2;}, angle: function(v){return -135+(v/5)*270;} },
    'psu-1-v': { get: function(){return state.psu[1].vSet;}, set: function(v){state.psu[1].vSet=clamp(v,0,30);}, step: function(){return 1;}, angle: function(v){return -135+(v/30)*270;} },
    'psu-1-i': { get: function(){return state.psu[1].iSet;}, set: function(v){state.psu[1].iSet=clamp(v,0,5);}, step: function(){return 0.2;}, angle: function(v){return -135+(v/5)*270;} }
  };
  var BTN_DEFS = {
    'fg-wave': function(){ var order=['sine','square','triangle']; state.fg.wave = order[(order.indexOf(state.fg.wave)+1)%3]; refreshBoard(); recalc(); },
    'fg-run': function(){ state.fg.run = !state.fg.run; refreshBoard(); recalc(); },
    'fg-att20': function(){ state.fg.att20 = !state.fg.att20; refreshBoard(); recalc(); },
    'fg-att40': function(){ state.fg.att40 = !state.fg.att40; refreshBoard(); recalc(); },
    'fg-finefreq': function(){ state.fg.fineFreq = !state.fg.fineFreq; refreshBoard(); },
    'fg-fineamp': function(){ state.fg.fineAmp = !state.fg.fineAmp; refreshBoard(); },
    'osc-power': function(){ state.sc.power = !state.sc.power; refreshBoard(); recalc(); },
    'psu-0-on': function(){ state.psu[0].on = !state.psu[0].on; refreshBoard(); recalc(); },
    'psu-1-on': function(){ state.psu[1].on = !state.psu[1].on; refreshBoard(); recalc(); },
    'main-switch': function(){ state.mainSwitch = !state.mainSwitch; refreshBoard(); recalc(); }
  };
  function drawBtn(bx,by,w,h,label,active,btnId){
    return '<g class="lab-btn" data-btn="'+btnId+'">' +
      '<rect x="'+bx+'" y="'+by+'" width="'+w+'" height="'+h+'" rx="4" fill="'+(active?'#f59e0b':'url(#btnCream)')+'" stroke="#8a7a4a"/>' +
      '<text x="'+(bx+w/2)+'" y="'+(by+h/2+3)+'" font-size="8.5" font-weight="800" fill="'+(active?'#1a1206':'#3a2a1a')+'" text-anchor="middle">'+label+'</text>' +
      '</g>';
  }


  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function syncFreqUI(){
    var el=document.getElementById('labFreq'); if(el) el.value=state.f;
    var d=document.getElementById('labFreqVal'); if(d) d.textContent=(state.f/1000).toFixed(2)+' kHz';
    var fgd=document.getElementById('fgFreqDisp'); if(fgd) fgd.textContent=(state.f/1000).toFixed(2);
  }
  function syncAmpUI(){
    var el=document.getElementById('labAmp'); if(el) el.value=state.vp;
    var d=document.getElementById('labAmpVal'); if(d) d.textContent=state.vp.toFixed(1)+' Vp';
    var fgd=document.getElementById('fgAmpDisp'); if(fgd) fgd.textContent=state.vp.toFixed(1);
  }
  var KNOB_DEFS = {
    'fg-freq': {
      get: function(){ return state.f; },
      set: function(v){ state.f = clamp(v,100,2000); syncFreqUI(); },
      step: function(){ return state.fg.fineFreq ? 10 : 100; },
      angle: function(v){ return -135 + ((v-100)/1900)*270; }
    },
    'fg-amp': {
      get: function(){ return state.vp; },
      set: function(v){ state.vp = clamp(v,1,10); syncAmpUI(); },
      step: function(){ return state.fg.fineAmp ? 0.1 : 0.5; },
      angle: function(v){ return -135 + ((v-1)/9)*270; }
    },
    'vdiv': {
      get: function(){ return state.sc.vdiv; },
      set: function(v){ state.sc.vdiv = clamp(Math.round(v),0,VDIV_STEPS.length-1); },
      step: function(){ return 1; },
      angle: function(v){ return -135 + (v/(VDIV_STEPS.length-1))*270; }
    },
    'tdiv': {
      get: function(){ return state.sc.tdiv; },
      set: function(v){ state.sc.tdiv = clamp(Math.round(v),0,TDIV_STEPS.length-1); },
      step: function(){ return 1; },
      angle: function(v){ return -135 + (v/(TDIV_STEPS.length-1))*270; }
    },
    'pos': {
      get: function(){ return state.sc.pos; },
      set: function(v){ state.sc.pos = clamp(v,-2.5,2.5); },
      step: function(){ return 0.5; },
      angle: function(v){ return -135 + ((v+2.5)/5)*270; }
    },
    'trig': {
      get: function(){ return state.sc.trig; },
      set: function(v){ state.sc.trig = clamp(v,-2.5,2.5); },
      step: function(){ return 0.5; },
      angle: function(v){ return -135 + ((v+2.5)/5)*270; }
    },
    'inten': {
      get: function(){ return state.sc.inten; },
      set: function(v){ state.sc.inten = clamp(v,10,100); },
      step: function(){ return 10; },
      angle: function(v){ return -135 + ((v-10)/90)*270; }
    },
    'focus': {
      get: function(){ return state.sc.focus; },
      set: function(v){ state.sc.focus = clamp(v,10,100); },
      step: function(){ return 10; },
      angle: function(v){ return -135 + ((v-10)/90)*270; }
    },
    'dmm-0': { get: function(){return state.dmmDial[0];}, set: function(v){state.dmmDial[0]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-1': { get: function(){return state.dmmDial[1];}, set: function(v){state.dmmDial[1]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-2': { get: function(){return state.dmmDial[2];}, set: function(v){state.dmmDial[2]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'dmm-3': { get: function(){return state.dmmDial[3];}, set: function(v){state.dmmDial[3]=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'bench-dial': { get: function(){return state.benchDial;}, set: function(v){state.benchDial=clamp(Math.round(v),0,7);}, step: function(){return 1;}, angle: function(v){return -135+(v/7)*270;} },
    'psu-0-v': { get: function(){return state.psu[0].vSet;}, set: function(v){state.psu[0].vSet=clamp(v,0,30);}, step: function(){return 1;}, angle: function(v){return -135+(v/30)*270;} },
    'psu-0-i': { get: function(){return state.psu[0].iSet;}, set: function(v){state.psu[0].iSet=clamp(v,0,5);}, step: function(){return 0.2;}, angle: function(v){return -135+(v/5)*270;} },
    'psu-1-v': { get: function(){return state.psu[1].vSet;}, set: function(v){state.psu[1].vSet=clamp(v,0,30);}, step: function(){return 1;}, angle: function(v){return -135+(v/30)*270;} },
    'psu-1-i': { get: function(){return state.psu[1].iSet;}, set: function(v){state.psu[1].iSet=clamp(v,0,5);}, step: function(){return 0.2;}, angle: function(v){return -135+(v/5)*270;} }
  };
  var BTN_DEFS = {
    'fg-wave': function(){ var order=['sine','square','triangle']; state.fg.wave = order[(order.indexOf(state.fg.wave)+1)%3]; refreshBoard(); recalc(); },
    'fg-run': function(){ state.fg.run = !state.fg.run; refreshBoard(); recalc(); },
    'fg-att20': function(){ state.fg.att20 = !state.fg.att20; refreshBoard(); recalc(); },
    'fg-att40': function(){ state.fg.att40 = !state.fg.att40; refreshBoard(); recalc(); },
    'fg-finefreq': function(){ state.fg.fineFreq = !state.fg.fineFreq; refreshBoard(); },
    'fg-fineamp': function(){ state.fg.fineAmp = !state.fg.fineAmp; refreshBoard(); },
    'osc-power': function(){ state.sc.power = !state.sc.power; refreshBoard(); recalc(); },
    'psu-0-on': function(){ state.psu[0].on = !state.psu[0].on; refreshBoard(); recalc(); },
    'psu-1-on': function(){ state.psu[1].on = !state.psu[1].on; refreshBoard(); recalc(); },
    'main-switch': function(){ state.mainSwitch = !state.mainSwitch; refreshBoard(); recalc(); }
  };
  function drawBtn(bx,by,w,h,label,active,btnId){
    return '<g class="lab-btn" data-btn="'+btnId+'">' +
      '<rect x="'+bx+'" y="'+by+'" width="'+w+'" height="'+h+'" rx="4" fill="'+(active?'#f59e0b':'url(#btnCream)')+'" stroke="#8a7a4a"/>' +
      '<text x="'+(bx+w/2)+'" y="'+(by+h/2+3)+'" font-size="8.5" font-weight="800" fill="'+(active?'#1a1206':'#3a2a1a')+'" text-anchor="middle">'+label+'</text>' +
      '</g>';
  }

function screw(x,y){
    return '<g><circle cx="'+x+'" cy="'+y+'" r="5" fill="url(#metallic)" stroke="#1a1a1a" stroke-width="1"/>'+
      '<line x1="'+(x-3)+'" y1="'+(y-3)+'" x2="'+(x+3)+'" y2="'+(y+3)+'" stroke="#111" stroke-width="1.4"/>'+
      '<line x1="'+(x-3)+'" y1="'+(y+3)+'" x2="'+(x+3)+'" y2="'+(y-3)+'" stroke="#111" stroke-width="1.4"/></g>';
  }
  function knob(cx, cy, r, angleDeg, label, lblY, knobId){
    var idAttr = knobId ? ' data-knob="'+knobId+'"' : '';
    var s = '<g class="lab-knob"'+idAttr+'>';
    s += '<circle cx="'+cx+'" cy="'+cy+'" r="'+(r+1.5)+'" fill="rgba(0,0,0,0.5)"/>';
    s += '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="url(#knobDark)" stroke="#0f1319" stroke-width="1.8"/>';
    for(var i=0;i<12;i++){
      var t=i*Math.PI/6;
      s+='<line x1="'+(cx+Math.cos(t)*r*0.72)+'" y1="'+(cy+Math.sin(t)*r*0.72)+'" x2="'+(cx+Math.cos(t)*r*0.96)+'" y2="'+(cy+Math.sin(t)*r*0.96)+'" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>';
    }
    s += '<g class="knob-rot" data-cx="'+cx+'" data-cy="'+cy+'" transform="rotate('+angleDeg+' '+cx+' '+cy+')">';
    s += '<line x1="'+cx+'" y1="'+cy+'" x2="'+cx+'" y2="'+(cy-r*0.68)+'" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>';
    s += '</g>';
    s += '<circle cx="'+cx+'" cy="'+cy+'" r="'+(r*0.2)+'" fill="#0a0d12" stroke="#666"/>';
    s += '</g>';
    if(label) s+='<text x="'+cx+'" y="'+(lblY||(cy+r+15))+'" font-size="10" font-weight="800" fill="#cbd5e1" text-anchor="middle" letter-spacing="0.5">'+label+'</text>';
    return s;
  }
  function bananaJack(x, y, color, label){
    var rim = color==='red'?'#dc2626':color==='black'?'#1f2937':'#16a34a';
    return '<circle cx="'+x+'" cy="'+y+'" r="12" fill="url(#metallic)" stroke="#1a1a1a" stroke-width="1.2"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="8" fill="'+rim+'" stroke="#000" stroke-width="1"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="3.2" fill="#0a0a0a"/>'+
      (label?'<text x="'+x+'" y="'+(y+24)+'" font-size="9" font-weight="800" fill="#e2e8f0" text-anchor="middle">'+label+'</text>':'');
  }
  function diodeSym(cx, cy, w, h){
    return '<line x1="'+(cx-w/2-18)+'" y1="'+cy+'" x2="'+(cx-w/2)+'" y2="'+cy+'" stroke="#64748b" stroke-width="2.5"/>'+
      '<polygon points="'+(cx-w/2)+','+(cy-h/2)+' '+(cx+w/2)+','+cy+' '+(cx-w/2)+','+(cy+h/2)+'" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>'+
      '<line x1="'+(cx+w/2)+'" y1="'+(cy-h/2)+'" x2="'+(cx+w/2)+'" y2="'+(cy+h/2)+'" stroke="#e2e8f0" stroke-width="4"/>'+
      '<line x1="'+(cx+w/2)+'" y1="'+cy+'" x2="'+(cx+w/2+18)+'" y2="'+cy+'" stroke="#64748b" stroke-width="2.5"/>';
  }
  function resSym(x1, x2, y){
    var mx=(x1+x2)/2, w=x2-x1;
    var d='M '+x1+' '+y+' L '+(x1+w*0.2)+' '+y;
    for(var i=0;i<6;i++){ var px=x1+w*0.2+(i+1)*(w*0.6/6), sg=i%2===0?-1:1; d+=' L '+px+' '+(y+sg*14); }
    d += ' L '+(x2-w*0.2)+' '+y+' L '+x2+' '+y;
    return '<path d="'+d+'" fill="none" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>'+
      '<rect x="'+(mx-22)+'" y="'+(y+18)+'" width="44" height="16" rx="3" fill="#1e293b" stroke="#475569"/>'+
      '<text x="'+mx+'" y="'+(y+30)+'" font-size="10" font-weight="800" fill="#fbbf24" text-anchor="middle">1kΩ</text>';
  }
  function capSym(cx, cy){
    return '<line x1="'+(cx-10)+'" y1="'+(cy-26)+'" x2="'+(cx+10)+'" y2="'+(cy-26)+'" stroke="#4ade80" stroke-width="3"/>'+
      '<line x1="'+(cx-10)+'" y1="'+(cy-18)+'" x2="'+(cx+10)+'" y2="'+(cy-18)+'" stroke="#4ade80" stroke-width="2"/>'+
      '<line x1="'+(cx-10)+'" y1="'+(cy+18)+'" x2="'+(cx+10)+'" y2="'+(cy+18)+'" stroke="#4ade80" stroke-width="2"/>'+
      '<line x1="'+(cx-10)+'" y1="'+(cy+26)+'" x2="'+(cx+10)+'" y2="'+(cy+26)+'" stroke="#4ade80" stroke-width="3"/>'+
      '<line x1="'+cx+'" y1="'+(cy-40)+'" x2="'+cx+'" y2="'+(cy-26)+'" stroke="#94a3b8" stroke-width="2"/>'+
      '<line x1="'+cx+'" y1="'+(cy+26)+'" x2="'+cx+'" y2="'+(cy+40)+'" stroke="#94a3b8" stroke-width="2"/>'+
      '<text x="'+(cx+18)+'" y="'+(cy-22)+'" font-size="11" font-weight="800" fill="#4ade80">+</text>'+
      '<text x="'+(cx+26)+'" y="'+(cy+10)+'" font-size="10" font-weight="700" fill="#16a34a">100µF</text>';
  }
  function gndSym(cx, cy){
    return '<line x1="'+cx+'" y1="'+(cy-18)+'" x2="'+cx+'" y2="'+(cy+6)+'" stroke="#94a3b8" stroke-width="2.5"/>'+
      '<line x1="'+(cx-24)+'" y1="'+(cy+6)+'" x2="'+(cx+24)+'" y2="'+(cy+6)+'" stroke="#cbd5e1" stroke-width="3"/>'+
      '<line x1="'+(cx-15)+'" y1="'+(cy+15)+'" x2="'+(cx+15)+'" y2="'+(cy+15)+'" stroke="#cbd5e1" stroke-width="3"/>'+
      '<line x1="'+(cx-6)+'" y1="'+(cy+24)+'" x2="'+(cx+6)+'" y2="'+(cy+24)+'" stroke="#cbd5e1" stroke-width="3"/>';
  }
  
  function updateStickyStep() {
    var exp = state.exp; if (!exp) return;
    var numEl = document.getElementById('stickyStepNum');
    var textEl = document.getElementById('stickyStepText');
    var actionEl = document.getElementById('stickyActionBtn');
    var barEl = document.getElementById('stickyStep');
    if (!numEl || !textEl || !actionEl) return;
    if (state.stepIndex >= exp.steps.length) {
      numEl.textContent = '✅';
      textEl.textContent = 'الدائرة مكتملة — شاهد الموجة على الأوسيلوسكوب';
      actionEl.textContent = '📺';
      actionEl.onclick = function() { scrollToTerminal('SC_P', true); };
      if (barEl) barEl.classList.add('done');
      return;
    }
    var step = exp.steps[state.stepIndex];
    numEl.textContent = (state.stepIndex + 1) + '/' + exp.steps.length;
    textEl.textContent = step.desc;
    actionEl.textContent = '👆';
    actionEl.onclick = function() {
      var sp = state.exp.steps[state.stepIndex];
      if (sp) scrollToTerminal(sp.to, true);
    };
    if (barEl) barEl.classList.remove('done');
  }

  function scrollToTerminal(tid, smooth) {
    if (!IS_TOUCH) return;
    var term = TERMS[tid]; if (!term) return;
    var wrap = document.querySelector('.lab-board-wrap');
    var svg = document.getElementById('boardSvg');
    if (!wrap || !svg) return;
    requestAnimationFrame(function() {
      var svgRect = svg.getBoundingClientRect();
      if (svgRect.width === 0) return;
      var viewScale = svgRect.width / 1800;
      var targetX = term.x * viewScale - wrap.clientWidth / 2;
      var targetY = term.y * viewScale - wrap.clientHeight / 2;
      var maxX = Math.max(0, svgRect.width - wrap.clientWidth);
      var maxY = Math.max(0, svgRect.height - wrap.clientHeight);
      targetX = Math.max(0, Math.min(maxX, targetX));
      targetY = Math.max(0, Math.min(maxY, targetY));
      try { wrap.scrollTo({ left: targetX, top: targetY, behavior: smooth === false ? 'auto' : 'smooth' }); }
      catch(e) { wrap.scrollLeft = targetX; wrap.scrollTop = targetY; }
    });
  }

  function showCompletionBanner() {
    var m = state.metrics; if (!m) return;
    var existing = document.getElementById('completionBanner'); if (existing) existing.remove();
    var banner = document.createElement('div');
    banner.id = 'completionBanner';
    banner.className = 'completion-banner';
    banner.innerHTML =
      '<div class="cb-icon">🎉</div>' +
      '<div class="cb-content">' +
        '<div class="cb-title">اكتملت الدائرة!</div>' +
        '<div class="cb-detail">Vp(out) = ' + m.vpOut.toFixed(2) + 'V · Vdc = ' + m.vdc.toFixed(2) + 'V</div>' +
      '</div>' +
      '<div class="cb-actions">' +
        '<button class="cb-btn" id="cbViewWave">📺 الموجة</button>' +
        '<button class="cb-btn" id="cbDismiss">✕</button>' +
      '</div>';
    document.body.appendChild(banner);
    requestAnimationFrame(function() { banner.classList.add('show'); });
    setTimeout(function() {
      var v = document.getElementById('cbViewWave');
      if (v) v.onclick = function() {
        scrollToTerminal('SC_P', true);
        setTimeout(function() { banner.classList.remove('show'); setTimeout(function(){ banner.remove(); }, 350); }, 1600);
      };
      var d = document.getElementById('cbDismiss');
      if (d) d.onclick = function() {
        banner.classList.remove('show');
        setTimeout(function(){ banner.remove(); }, 350);
      };
    }, 50);
  }

  function hideCompletionBanner() {
    var e = document.getElementById('completionBanner');
    if (e) { e.classList.remove('show'); setTimeout(function(){ e.remove(); }, 350); }
  }

  
  function handleTermConnection(from, to) {
    if (!from || !to || from === to) return;
    var dup = state.wires.find(function(w) {
      return (w.from === from && w.to === to) || (w.from === to && w.to === from);
    });
    if (dup) {
      updateHint('⚠️ هذا التوصيل موجود بالفعل');
      if (window.LabSound) window.LabSound.error();
      if (IS_TOUCH && typeof haptic === 'function') haptic(50);
      return;
    }
    var exp = state.exp, step = exp.steps[state.stepIndex];
    var match = step && ((step.from === from && step.to === to) || (step.from === to && step.to === from));
    state.wires.push({ from: from, to: to, valid: !!match });
    state.pending = null;
    if (match) {
      state.stepIndex++;
      updateHint('✅ توصيل صحيح!');
      if (window.LabSound) window.LabSound.connect();
      if (window.LabAchievements) window.LabAchievements.unlock('first-wire');
      if (IS_TOUCH && typeof haptic === 'function') haptic([30, 20, 30]);
      if (typeof showFloatingXP === 'function') showFloatingXP(to);
      if (state.stepIndex === exp.steps.length) {
        state.xp += 100; saveXP();
        if (window.LabSound) window.LabSound.success();
        if (window.LabAchievements) {
          if (expId === 'half-wave') window.LabAchievements.unlock('half-wave');
          else if (expId === 'full-wave') window.LabAchievements.unlock('full-wave');
          else if (expId === 'bridge') window.LabAchievements.unlock('bridge');
          window.LabAchievements.checkAll();
        }
        if (IS_TOUCH && typeof haptic === 'function') haptic([50, 30, 50, 30, 50]);
        setTimeout(function() { toast('🎉 اكتملت الدائرة! +100 XP'); }, 300);
      } else {
        state.xp += 10; saveXP();
      }
    } else {
      updateHint('❌ توصيل خاطئ — قد يسبب قصراً');
      if (window.LabSound) window.LabSound.error();
      if (IS_TOUCH && typeof haptic === 'function') haptic(100);
    }
    refreshWires(); refreshTerms();
    if (typeof updateStepsUI === 'function') updateStepsUI();
    if (typeof updateLivePanel === 'function') updateLivePanel();
    if (typeof updateStepExplain === 'function') updateStepExplain();
    if (typeof updateXP === 'function') updateXP();
    if (typeof recalc === 'function') recalc();
  }

  function drawPreviewWire() {
    var layer = document.getElementById('previewLayer');
    if (!layer) return;
    var fromId = null;
    if (state._drag && state._drag.moved) fromId = state._drag.from;
    else if (state.pending) fromId = state.pending;
    if (!fromId) { layer.innerHTML = ''; return; }
    var fromTerm = TERMS[fromId];
    if (!fromTerm) { layer.innerHTML = ''; return; }
    var toX, toY, hasTarget = false;
    if (state._drag && state._drag.moved) {
      toX = state._drag.x; toY = state._drag.y; hasTarget = true;
    } else if (state._hoverTerm) {
      var ht = TERMS[state._hoverTerm];
      if (ht) { toX = ht.x; toY = ht.y; hasTarget = true; }
    }
    if (!hasTarget) { layer.innerHTML = ''; return; }
    var exp = state.exp;
    var step = exp && exp.steps[state.stepIndex];
    var isCorrect = false;
    if (step && state._hoverTerm) {
      if ((step.from === fromId && step.to === state._hoverTerm) ||
          (step.from === state._hoverTerm && step.to === fromId)) isCorrect = true;
    }
    var color = state._hoverTerm ? (isCorrect ? '#4ade80' : '#f87171') : '#fbbf24';
    var mx = (fromTerm.x + toX) / 2;
    var my = Math.min(fromTerm.y, toY) - 30;
    var dPath = 'M ' + fromTerm.x + ' ' + fromTerm.y + ' Q ' + mx + ' ' + my + ' ' + toX + ' ' + toY;
    layer.innerHTML =
      '<path d="' + dPath + '" fill="none" stroke="' + color + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="10 8" opacity="0.85"/>' +
      '<path d="' + dPath + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" opacity="0.95"/>';
  }

  function showFloatingXP(tid) {
    var t = TERMS[tid]; if (!t) return;
    var svg = document.getElementById('boardSvg'); if (!svg) return;
    var pt = svg.createSVGPoint();
    pt.x = t.x; pt.y = t.y;
    var sp = pt.matrixTransform(svg.getScreenCTM());
    var el = document.createElement('div');
    el.className = 'floating-xp';
    el.textContent = '+10 XP';
    el.style.left = sp.x + 'px';
    el.style.top = sp.y + 'px';
    document.body.appendChild(el);
    setTimeout(function() { el.remove(); }, 1500);
  }

function drawFG(){
    var x=20,y=60,w=330,h=260,s='';
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="url(#creamMetal)" stroke="#6b5e3a" stroke-width="2"/></g>';
    s+=screw(x+12,y+12)+screw(x+w-12,y+12)+screw(x+12,y+h-12)+screw(x+w-12,y+h-12);
    s+='<rect x="'+(x+26)+'" y="'+(y+10)+'" width="76" height="20" rx="3" fill="#c4141c"/>';
    s+='<text x="'+(x+64)+'" y="'+(y+24)+'" font-size="12" font-weight="900" fill="#fff" text-anchor="middle">VICTOR</text>';
    s+='<text x="'+(x+w-26)+'" y="'+(y+24)+'" font-size="9" font-weight="700" font-style="italic" fill="#4a3a1a" text-anchor="end">VC2002 FUNCTION GEN</text>';
    s+='<rect x="'+(x+18)+'" y="'+(y+38)+'" width="140" height="66" rx="3" fill="#08101c" stroke="#334155" stroke-width="1.5"/>';
    s+='<rect x="'+(x+168)+'" y="'+(y+38)+'" width="144" height="66" rx="3" fill="#08101c" stroke="#334155" stroke-width="1.5"/>';
    s+='<text x="'+(x+26)+'" y="'+(y+52)+'" font-size="8" fill="#64748b">FREQ kHz</text>';
    s+='<text x="'+(x+176)+'" y="'+(y+52)+'" font-size="8" fill="#64748b">AMPLITUDE Vp</text>';
    s+='<text x="'+(x+88)+'" y="'+(y+90)+'" font-size="24" font-family="monospace" font-weight="700" fill="#4ade80" text-anchor="middle" id="fgFreqDisp">'+(state.f/1000).toFixed(2)+'</text>';
    s+='<text x="'+(x+240)+'" y="'+(y+90)+'" font-size="24" font-family="monospace" font-weight="700" fill="#4ade80" text-anchor="middle" id="fgAmpDisp">'+state.vp.toFixed(1)+'</text>';
    // Buttons row
    var by = y+114;
    s += drawBtn(x+18, by, 40, 24, '20dB', state.fg.att20, 'fg-att20');
    s += drawBtn(x+62, by, 40, 24, '40dB', state.fg.att40, 'fg-att40');
    s += drawBtn(x+106, by, 44, 24, 'WAVE', false, 'fg-wave');
    s += drawBtn(x+154, by, 36, 24, 'RNG', false, 'fg-rng');
    s += drawBtn(x+194, by, 42, 24, 'FADJ', state.fg.fineFreq, 'fg-finefreq');
    s += drawBtn(x+240, by, 42, 24, 'AADJ', state.fg.fineAmp, 'fg-fineamp');
    s += drawBtn(x+286, by, 36, 24, state.fg.run?'RUN':'STOP', state.fg.run, 'fg-run');
    // Knobs
    var fAngle = -135 + ((state.f-100)/1900)*270;
    var aAngle = -135 + ((state.vp-1)/9)*270;
    s+=knob(x+85, y+185, 24, fAngle, 'FREQ', null, 'fg-freq');
    s+=knob(x+245, y+185, 24, aAngle, 'AMP', null, 'fg-amp');
    // Terminals
    reg('FG_CT',  x+55,  y+h-14, {kind:'panel', label:'CT', role:'نقطة وسط المحوّل', hint:'مرجع متماثل بين A و B'});
    reg('FG_OUT', x+165, y+h-14, {kind:'red',   label:'OUT', role:'خرج الإشارة A', hint:'الطرف الموجب للمولّد'});
    reg('FG_GND', x+275, y+h-14, {kind:'black', label:'GND', role:'أرضي المولّد', hint:'مرجع 0V — طرف العودة'});
    return s;
  }

    function drawPanel(){
    var x=380,y=55,w=820,h=530,s='';
    // Wood frame
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="url(#wood)" stroke="#2a1810" stroke-width="2.5"/></g>';
    // White interior
    s+='<rect x="'+(x+14)+'" y="'+(y+14)+'" width="'+(w-28)+'" height="'+(h-28)+'" rx="6" fill="#f7f5f0" stroke="#b9a58c" stroke-width="1.5"/>';
    // Corner mounting holes
    [[x+28,y+28],[x+w-28,y+28],[x+28,y+h-28],[x+w-28,y+h-28]].forEach(function(pp){
      s+='<circle cx="'+pp[0]+'" cy="'+pp[1]+'" r="4" fill="#d6cfc2" stroke="#9a8f7a"/>';
    });
    // Board 4 tab
    s+='<rect x="'+(x+w/2-60)+'" y="'+(y-12)+'" width="120" height="24" rx="4" fill="#1f6fd0" stroke="#0f3f80"/>';
    s+='<text x="'+(x+w/2)+'" y="'+(y+5)+'" font-size="14" font-weight="900" fill="#fff" text-anchor="middle">Board 4</text>';
    
    // ═══ DECORATIVE PCB (subtle gray silkscreen) ═══
    var dk = '#64748b', dkf = '#cbd5e1';
    
    if (expId !== 'transformer-ct') {
// Small transformer icon (top-center)
    var tx = x+460, ty = y+40;
    s+='<path d="M'+(tx-20)+' '+ty+' H'+(tx-5)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    for(var tti=0;tti<3;tti++) s+='<path d="M'+(tx-5)+' '+(ty+tti*12)+' a5 6 0 0 1 0 12" fill="none" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+(tx+2)+'" y1="'+(ty-2)+'" x2="'+(tx+2)+'" y2="'+(ty+42)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+(tx+6)+'" y1="'+(ty-2)+'" x2="'+(tx+6)+'" y2="'+(ty+42)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    for(var tti2=0;tti2<3;tti2++) s+='<path d="M'+(tx+12)+' '+(ty+tti2*12)+' a5 6 0 0 0 0 12" fill="none" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<text x="'+(tx-15)+'" y="'+(ty+22)+'" font-size="7" fill="'+dk+'" font-weight="700" transform="rotate(-90 '+(tx-15)+' '+(ty+22)+')">220V</text>';
    s+='<text x="'+(tx+30)+'" y="'+(ty+22)+'" font-size="7" fill="'+dk+'" font-weight="700">6-0-6V</text>';
    }
    if (expId === 'transformer-ct') {
      var trX = x+270, trY = y+120, trW = 150, trH = 70;
      s += '<rect x="'+trX+'" y="'+trY+'" width="'+trW+'" height="'+trH+'" rx="8" fill="#1a2535" stroke="#4ade80" stroke-width="2"/>';
      s += '<text x="'+(trX+trW/2)+'" y="'+(trY+22)+'" font-size="11" font-weight="900" fill="#4ade80" text-anchor="middle">TRANSFORMER</text>';
      s += '<text x="'+(trX+trW/2)+'" y="'+(trY+40)+'" font-size="9" font-weight="700" fill="#e2e8f0" text-anchor="middle">6-0-6V · CT</text>';
      s += '<text x="'+(trX+trW/2)+'" y="'+(trY+56)+'" font-size="7.5" fill="#94a3b8" text-anchor="middle">220V AC → 6V · 0V · 6V</text>';
      reg('TR_A', x+290, y+215, {kind:'panel', label:'A', role:'طرف المحوّل A (6V)', hint:'نصف الملف الثانوي الأول'});
      reg('TR_CT', x+345, y+215, {kind:'panel', label:'CT', role:'نقطة الوسط CT (0V)', hint:'المرجع الأوسط'});
      reg('TR_B', x+400, y+215, {kind:'panel', label:'B', role:'طرف المحوّل B (6V)', hint:'نصف الملف الثانوي الثاني'});
    }
    
    // Bridge rectifier diamond (top-right)
    var bx = x+700, by = y+85;
    s+='<path d="M'+bx+' '+(by-20)+' L'+(bx+22)+' '+by+' L'+bx+' '+(by+20)+' L'+(bx-22)+' '+by+' Z" fill="none" stroke="'+dk+'" stroke-width="2"/>';
    s+='<circle cx="'+bx+'" cy="'+(by-14)+'" r="4" fill="'+dkf+'" stroke="'+dk+'"/>';
    s+='<circle cx="'+(bx+15)+'" cy="'+by+'" r="4" fill="'+dkf+'" stroke="'+dk+'"/>';
    s+='<circle cx="'+bx+'" cy="'+(by+14)+'" r="4" fill="'+dkf+'" stroke="'+dk+'"/>';
    s+='<circle cx="'+(bx-15)+'" cy="'+by+'" r="4" fill="'+dkf+'" stroke="'+dk+'"/>';
    s+='<text x="'+bx+'" y="'+(by+40)+'" font-size="7" fill="'+dk+'" font-weight="700" text-anchor="middle">Bridge</text>';
    
    // Connection strip dots (top-right, next to bridge)
    for(var si=0;si<3;si++) for(var sj=0;sj<3;sj++)
      s+='<circle cx="'+(x+770+si*18)+'" cy="'+(y+70+sj*18)+'" r="2.8" fill="'+dkf+'" stroke="'+dk+'" stroke-width="0.7"/>';
    
    // Resistor bank (right column, 6 resistors with values)
    var rbY = [y+180, y+225, y+270, y+315, y+360, y+405];
    var rbVals = ['10Ω','47Ω','100Ω','220Ω','470Ω','1kΩ'];
    for(var ri=0;ri<6;ri++){
      var ry = rbY[ri];
      s+='<line x1="'+(x+620)+'" y1="'+ry+'" x2="'+(x+645)+'" y2="'+ry+'" stroke="'+dk+'" stroke-width="1.5"/>';
      s+='<rect x="'+(x+645)+'" y="'+(ry-5)+'" width="30" height="10" rx="2" fill="'+dkf+'" stroke="'+dk+'" stroke-width="0.8"/>';
      s+='<line x1="'+(x+675)+'" y1="'+ry+'" x2="'+(x+700)+'" y2="'+ry+'" stroke="'+dk+'" stroke-width="1.5"/>';
      s+='<text x="'+(x+706)+'" y="'+(ry+3)+'" font-size="7" fill="'+dk+'" font-weight="700">'+rbVals[ri]+'</text>';
    }
    
    // Cap bank (bottom-right, 3 caps)
    var cbY = y+450;
    var cbX = [x+650, x+700, x+750];
    var cbVals = ['10µF','47µF','100µF'];
    for(var ci=0;ci<3;ci++){
      var cxx = cbX[ci];
      s+='<line x1="'+cxx+'" y1="'+cbY+'" x2="'+cxx+'" y2="'+(cbY+12)+'" stroke="'+dk+'" stroke-width="1.5"/>';
      s+='<line x1="'+(cxx-7)+'" y1="'+(cbY+12)+'" x2="'+(cxx+7)+'" y2="'+(cbY+12)+'" stroke="'+dk+'" stroke-width="1.8"/>';
      s+='<line x1="'+(cxx-7)+'" y1="'+(cbY+18)+'" x2="'+(cxx+7)+'" y2="'+(cbY+18)+'" stroke="'+dk+'" stroke-width="1.8"/>';
      s+='<line x1="'+cxx+'" y1="'+(cbY+18)+'" x2="'+cxx+'" y2="'+(cbY+30)+'" stroke="'+dk+'" stroke-width="1.5"/>';
      s+='<text x="'+cxx+'" y="'+(cbY+44)+'" font-size="7" fill="'+dk+'" font-weight="700" text-anchor="middle">'+cbVals[ci]+'</text>';
    }
    
    // 2 transistors (bottom-left, below D4)
    var q1x = x+110, q1y = y+495;
    s+='<circle cx="'+q1x+'" cy="'+q1y+'" r="14" fill="none" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+(q1x-7)+'" y1="'+q1y+'" x2="'+q1x+'" y2="'+q1y+'" stroke="'+dk+'" stroke-width="2"/>';
    s+='<line x1="'+q1x+'" y1="'+(q1y-5)+'" x2="'+(q1x+9)+'" y2="'+(q1y-10)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+q1x+'" y1="'+(q1y+5)+'" x2="'+(q1x+9)+'" y2="'+(q1y+10)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<text x="'+q1x+'" y="'+(q1y+27)+'" font-size="7" fill="'+dk+'" font-weight="700" text-anchor="middle">NPN</text>';
    var q2x = x+180, q2y = y+495;
    s+='<circle cx="'+q2x+'" cy="'+q2y+'" r="14" fill="none" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+(q2x-7)+'" y1="'+q2y+'" x2="'+q2x+'" y2="'+q2y+'" stroke="'+dk+'" stroke-width="2"/>';
    s+='<line x1="'+q2x+'" y1="'+(q2y-5)+'" x2="'+(q2x+9)+'" y2="'+(q2y-10)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<line x1="'+q2x+'" y1="'+(q2y+5)+'" x2="'+(q2x+9)+'" y2="'+(q2y+10)+'" stroke="'+dk+'" stroke-width="1.5"/>';
    s+='<text x="'+q2x+'" y="'+(q2y+27)+'" font-size="7" fill="'+dk+'" font-weight="700" text-anchor="middle">PNP</text>';
    
    // Dashed decorative trace
    s+='<path d="M'+(x+640)+' 180 H'+(x+700)+' V250 H'+(x+640)+'" fill="none" stroke="#d6cfc2" stroke-width="2" stroke-dasharray="3 3"/>';
    
    // ═══ INTERACTIVE COMPONENTS (prominent) ═══
    // Diodes D1-D4
    var cyArr=[115,215,315,415];
    for(var i=0;i<4;i++){
      var cy=cyArr[i], dx=x+90, cx=dx+75;
      s+=diodeSym(cx, cy, 50, 46);
      s+='<text x="'+cx+'" y="'+(cy-36)+'" font-size="14" font-weight="900" fill="#374151" text-anchor="middle">D'+(i+1)+'</text>';
      reg('D'+(i+1)+'_A', dx, cy, {kind:'panel', label:'A', role:'أنود الدايود D'+(i+1), hint:'مدخل التيار — الدايود يسمح بالمرور هنا فقط'});
      reg('D'+(i+1)+'_K', dx+150, cy, {kind:'panel', label:'K', role:'كاثود الدايود D'+(i+1), hint:'مخرج التيار — للديود اتجاه واحد'});
    }
    // Resistor R1
    s+=resSym(x+330, x+620, 115);
    reg('R1_1', x+330, 115, {kind:'panel', label:'1', role:'طرف الحمل الأول', hint:'أحد طرفي المقاومة R1k'});
    reg('R1_2', x+620, 115, {kind:'panel', label:'2', role:'طرف الحمل الثاني', hint:'الطرف الآخر للمقاومة R1k'});
    // Cap C1
    s+=capSym(x+475, 290);
    reg('C1_1', x+475, 260, {kind:'panel', label:'+', role:'القطب الموجب للمكثف', hint:'توازي مع الحمل — يقلّل التموّج'});
    reg('C1_2', x+475, 320, {kind:'panel', label:'−', role:'القطب السالب للمكثف', hint:'عادةً للأرضي'});
    // GND
    s+=gndSym(x+475, 425);
    s+='<text x="'+(x+475)+'" y="'+(y+h-50)+'" font-size="13" font-weight="800" fill="#475569" text-anchor="middle">GND</text>';
    reg('GND', x+475, 425, {kind:'panel', label:'GND', role:'الأرضي المشترك', hint:'مرجع 0V لكل الدائرة — مسار العودة'});
    // Red silkscreen
    s+='<text x="'+(x+w/2)+'" y="'+(y+h-10)+'" font-size="13" font-weight="800" fill="#c4141c" text-anchor="middle" direction="rtl">لوحة تجارب أساسيات الإلكترونيك — Board 4</text>';
    return s;
  }
  function drawDMM(idx, x, y){
    var w=150,h=270,s='';
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="18" fill="url(#holsterYellow)" stroke="#7a4900" stroke-width="2"/></g>';
    s+='<rect x="'+(x+9)+'" y="'+(y+9)+'" width="'+(w-18)+'" height="'+(h-18)+'" rx="12" fill="url(#darkPlastic)" stroke="#111" stroke-width="1.5"/>';
    s+='<text x="'+(x+w/2)+'" y="'+(y+28)+'" font-size="12" font-weight="900" font-style="italic" fill="#e33b2e" text-anchor="middle">VICTOR</text>';
    s+='<text x="'+(x+w/2)+'" y="'+(y+42)+'" font-size="8" font-weight="700" fill="#c9c4b4" text-anchor="middle">88A · DIGITAL MULTIMETER</text>';
    s+='<rect x="'+(x+14)+'" y="'+(y+50)+'" width="'+(w-28)+'" height="52" rx="4" fill="url(#lcdGreen)" stroke="#0a0f08" stroke-width="2"/>';
    s+='<text x="'+(x+w-22)+'" y="'+(y+86)+'" font-size="26" font-family="monospace" font-weight="900" fill="#0e180a" text-anchor="end" id="dmm'+idx+'">---</text>';
    s+='<text x="'+(x+22)+'" y="'+(y+64)+'" font-size="8" font-weight="800" fill="#2b3a20" id="dmm'+idx+'u">V⎓</text>';
    var dialAngle = -135 + (state.dmmDial[idx]/7)*270;
    s+=knob(x+w/2, y+160, 44, dialAngle, null, null, 'dmm-'+idx);
    var jx=[x+32, x+62, x+92, x+122];
    var jl=['10A','mA','COM','VΩ'];
    var jc=['red','red','black','red'];
    for(var i=0;i<4;i++) s+=bananaJack(jx[i], y+h-34, jc[i], jl[i]);
    return s;
  }

  function drawOscilloscope(){
    var x=1220,y=60,w=560,h=320,s='';
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="url(#scopeGrey)" stroke="#475047" stroke-width="2"/></g>';
    s+=screw(x+14,y+14)+screw(x+w-14,y+14)+screw(x+14,y+h-14)+screw(x+w-14,y+h-14);
    s+='<text x="'+(x+30)+'" y="'+(y+28)+'" font-size="12" font-weight="900" fill="#1b4f9a">Ahl Al-Kawther · AOS-2020CH · 20MHz</text>';
    s+='<rect x="'+(x+22)+'" y="'+(y+42)+'" width="350" height="240" rx="8" fill="#050d08" stroke="#1e241f" stroke-width="3"/>';
    s+='<rect x="'+(x+26)+'" y="'+(y+46)+'" width="342" height="232" rx="4" fill="url(#crtBg)"/>';
    for(var i=1;i<10;i++) s+='<line x1="'+(x+26+i*34.2)+'" y1="'+(y+46)+'" x2="'+(x+26+i*34.2)+'" y2="'+(y+278)+'" stroke="#1c3a28" stroke-width="0.8"/>';
    for(var j=1;j<8;j++) s+='<line x1="'+(x+26)+'" y1="'+(y+46+j*29)+'" x2="'+(x+368)+'" y2="'+(y+46+j*29)+'" stroke="#1c3a28" stroke-width="0.8"/>';
    s+='<line x1="'+(x+197)+'" y1="'+(y+46)+'" x2="'+(x+197)+'" y2="'+(y+278)+'" stroke="#2c5a3c" stroke-width="1"/>';
    s+='<line x1="'+(x+26)+'" y1="'+(y+162)+'" x2="'+(x+368)+'" y2="'+(y+162)+'" stroke="#2c5a3c" stroke-width="1"/>';
    s+='<path id="scopeWaveIn" d="" fill="none" stroke="#f2a03d" stroke-width="2" stroke-dasharray="6 4" opacity="0.85"/>';
    s+='<path id="scopeWave" d="" fill="none" stroke="#4ade80" stroke-width="3" filter="url(#glow)"/>';
    var vAngle = -135 + (state.sc.vdiv/(VDIV_STEPS.length-1))*270;
    var tAngle = -135 + (state.sc.tdiv/(TDIV_STEPS.length-1))*270;
    var pAngle = -135 + ((state.sc.pos+2.5)/5)*270;
    var trAngle = -135 + ((state.sc.trig+2.5)/5)*270;
    s+=knob(x+420, y+95, 22, vAngle, 'V/DIV', null, 'vdiv');
    s+=knob(x+500, y+95, 22, tAngle, 'T/DIV', null, 'tdiv');
    s+=knob(x+420, y+195, 16, pAngle, 'POS', null, 'pos');
    s+=knob(x+500, y+195, 16, trAngle, 'TRIG', null, 'trig');
    // INTEN + FOCUS small knobs
    var iAngle = -135 + ((state.sc.inten-10)/90)*270;
    var fAngle = -135 + ((state.sc.focus-10)/90)*270;
    s+=knob(x+80, y+250, 11, iAngle, 'INTEN', null, 'inten');
    s+=knob(x+140, y+250, 11, fAngle, 'FOCUS', null, 'focus');
    // Power button
    s += drawBtn(x+40, y+h-55, 80, 24, 'POWER', state.sc.power, 'osc-power');
    // Power LED
    s += '<circle cx="'+(x+130)+'" cy="'+(y+h-43)+'" r="5" fill="'+(state.sc.power?'#4ade80':'#3a3a2a')+'" stroke="#0a0a0a" stroke-width="1"/>';
    // Terminals
    reg('SC_P', x+410, y+h-28, {kind:'red',   label:'CH1', role:'مدخل CH1+ للأوسيلوسكوب', hint:'نقيس الجهد اللحظي هنا'});
    reg('SC_G', x+480, y+h-28, {kind:'black', label:'GND', role:'أرضي الأوسيلوسكوب', hint:'مرجع القياس (0V)'});
    s+='<text x="'+(x+445)+'" y="'+(y+h-54)+'" font-size="9" font-weight="800" fill="#1e241f" text-anchor="middle">CH1 INPUT</text>';
    s+='<text x="'+(x+34)+'" y="'+(y+64)+'" font-size="11" font-weight="800" fill="#4ade80" id="scTxtVdiv">V/DIV 2V</text>';
    s+='<text x="'+(x+34)+'" y="'+(y+80)+'" font-size="11" font-weight="800" fill="#4ade80" id="scTxtTdiv">T/DIV 0.5ms</text>';
    s+='<circle cx="'+(x+360)+'" cy="'+(y+66)+'" r="5" fill="'+(state.sc.power?'#fbbf24':'#3a3a2a')+'" stroke="#0a0a0a" stroke-width="1" id="scTrigLed"/>';
    s+='<text x="'+(x+360)+'" y="'+(y+84)+'" font-size="8" font-weight="800" fill="#94a3b8" text-anchor="middle">TRIG\'D</text>';
    return s;
  }

  function drawPSU(idx, x, y){
    var w=310,h=390,s='';
    var psu = state.psu[idx];
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="url(#psuSilver)" stroke="#4b5563" stroke-width="2"/></g>';
    s+=screw(x+12,y+12)+screw(x+w-12,y+12)+screw(x+12,y+h-12)+screw(x+w-12,y+h-12);
    s+='<rect x="'+(x+24)+'" y="'+(y+12)+'" width="140" height="20" rx="3" fill="#1e3a5f"/>';
    s+='<text x="'+(x+94)+'" y="'+(y+26)+'" font-size="10" font-weight="900" fill="#fff" text-anchor="middle">Ahl Al Kawther</text>';
    s+='<text x="'+(x+w-24)+'" y="'+(y+26)+'" font-size="12" font-weight="800" fill="#1c2228" text-anchor="end">TP-1305EC</text>';
    s+='<rect x="'+(x+20)+'" y="'+(y+44)+'" width="126" height="90" rx="4" fill="#050808" stroke="#1e293b" stroke-width="2"/>';
    s+='<rect x="'+(x+164)+'" y="'+(y+44)+'" width="126" height="90" rx="4" fill="#050808" stroke="#1e293b" stroke-width="2"/>';
    s+='<text x="'+(x+30)+'" y="'+(y+62)+'" font-size="9" fill="#64748b">VOLTS</text>';
    s+='<text x="'+(x+174)+'" y="'+(y+62)+'" font-size="9" fill="#64748b">AMPS</text>';
    s+='<text x="'+(x+83)+'" y="'+(y+114)+'" font-size="28" font-family="monospace" font-weight="900" fill="#4ade80" text-anchor="middle" id="psu'+idx+'V">'+(psu.on?psu.vSet.toFixed(1):'0.0')+'</text>';
    s+='<text x="'+(x+227)+'" y="'+(y+114)+'" font-size="28" font-family="monospace" font-weight="900" fill="#fb5a5a" text-anchor="middle" id="psu'+idx+'A">'+(psu.on?psu.iSet.toFixed(2):'0.00')+'</text>';
    var vAngle = -135 + (psu.vSet/30)*270;
    var iAngle = -135 + (psu.iSet/5)*270;
    s+=knob(x+88, y+205, 30, vAngle, 'VOLTAGE', null, 'psu-'+idx+'-v');
    s+=knob(x+222, y+205, 30, iAngle, 'CURRENT', null, 'psu-'+idx+'-i');
    s+='<circle cx="'+(x+65)+'" cy="'+(y+290)+'" r="10" fill="'+(psu.on?'#16a34a':'#4a1414')+'" stroke="#0a3a1c" stroke-width="2" '+(psu.on?'filter="url(#glow)"':'')+'/>';
    s+='<text x="'+(x+85)+'" y="'+(y+295)+'" font-size="12" font-weight="800" fill="#16a34a">C.V.</text>';
    s+='<circle cx="'+(x+195)+'" cy="'+(y+290)+'" r="10" fill="#4a1414" stroke="#1a0a0a" stroke-width="2"/>';
    s+='<text x="'+(x+215)+'" y="'+(y+295)+'" font-size="12" font-weight="800" fill="#dc2626">C.C.</text>';
    s += drawBtn(x+24, y+318, 130, 30, 'POWER', psu.on, 'psu-'+idx+'-on');
    reg('PS'+idx+'_P', x+255, y+h-28, {kind:'red',   label:'+', role:'خرج موجب للباور سبلاي '+idx, hint:'جهد DC ثابت'});
    reg('PS'+idx+'_N', x+165, y+h-28, {kind:'black', label:'−', role:'خرج سالب', hint:'مرجع الإرجاع'});
    return s;
  }

  function drawBench(){
    var x=350,y=660,w=470,h=420,s='';
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="url(#creamMetal)" stroke="#5c4a2a" stroke-width="2.5"/></g>';
    s+=screw(x+14,y+14)+screw(x+w-14,y+14)+screw(x+14,y+h-14)+screw(x+w-14,y+h-14);
    s+='<text x="'+(x+34)+'" y="'+(y+32)+'" font-size="15" font-weight="900" fill="#4a3a1a">VICTOR</text>';
    s+='<text x="'+(x+w-34)+'" y="'+(y+32)+'" font-size="11" font-weight="700" font-style="italic" fill="#4a3a1a" text-anchor="end">VC8045-II · 19999 COUNTS</text>';
    s+='<rect x="'+(x+26)+'" y="'+(y+48)+'" width="290" height="150" rx="6" fill="url(#lcdBench)" stroke="#2a3324" stroke-width="3"/>';
    s+='<text x="'+(x+42)+'" y="'+(y+74)+'" font-size="11" font-weight="800" fill="#2b3a20">DC V</text>';
    s+='<text x="'+(x+298)+'" y="'+(y+168)+'" font-size="52" font-family="monospace" font-weight="900" fill="#0e180a" text-anchor="end" id="benchDisp">---</text>';
    var bAngle = -135 + (state.benchDial/7)*270;
    s+=knob(x+385, y+122, 55, bAngle, null, null, 'bench-dial');
    var bl=['HOLD','REL','MAX/MIN','RATE'];
    for(var i=0;i<4;i++){
      var bx=x+26+i*108;
      s += drawBtn(bx, y+216, 90, 32, bl[i], false, 'bench-'+i);
    }
    reg('BM_VO',  x+370, y+h-38, {kind:'red',   label:'VΩHz', role:'مدخل القياس', hint:'جهد/مقاومة/تردد'});
    reg('BM_COM', x+270, y+h-38, {kind:'black', label:'COM', role:'الأرضي', hint:'مرجع القياس'});
    return s;
  }

  function drawSwitch(){
    var x=1550,y=440,w=230,h=270,s='';
    s+='<g filter="url(#dropShadow)"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="url(#darkPlastic)" stroke="#334155" stroke-width="2"/></g>';
    s+='<text x="'+(x+w/2)+'" y="'+(y+26)+'" font-size="12" font-weight="900" fill="#cbd5e1" text-anchor="middle">MAIN SWITCH</text>';
    s+='<circle cx="'+(x+70)+'" cy="'+(y+85)+'" r="24" fill="'+(state.mainSwitch?'#22c55e':'#7a1414')+'" stroke="#1a1a1a" stroke-width="2.5" '+(state.mainSwitch?'filter="url(#glow)"':'')+'/>';
    s+='<circle cx="'+(x+70)+'" cy="'+(y+85)+'" r="10" fill="'+(state.mainSwitch?'#fef08a':'#ff2a1a')+'" opacity="0.6"/>';
    s+='<text x="'+(x+70)+'" y="'+(y+126)+'" font-size="11" font-weight="700" fill="#94a3b8" text-anchor="middle">C10</text>';
    s += drawBtn(x+140, y+50, 60, 60, 'POWER', state.mainSwitch, 'main-switch');
    s+='<text x="'+(x+170)+'" y="'+(y+132)+'" font-size="10" font-weight="700" fill="#cbd5e1" text-anchor="middle">POWER</text>';
    s+='<text x="'+(x+w/2)+'" y="'+(y+h-20)+'" font-size="10" fill="#94a3b8" text-anchor="middle" direction="rtl">مفتاح المحوّلة</text>';
    return s;
  }

  

  /* ═══════ Wires & terminals ═══════ */
  function drawWiresInner(){
    var s = '';
    var complete = state.stepIndex === (state.exp ? state.exp.steps.length : 0);
    state.wires.forEach(function(w, idx){
      var f = TERMS[w.from], t = TERMS[w.to];
      if (!f || !t) return;
      var dx = Math.abs(f.x - t.x), dy = Math.abs(f.y - t.y);
      var mx = (f.x + t.x) / 2;
      var my = Math.min(f.y, t.y) - Math.min(110, Math.max(30, dx * 0.18));
      var d = 'M ' + f.x + ' ' + f.y + ' Q ' + mx + ' ' + my + ' ' + t.x + ' ' + t.y;
      var col = w.valid ? '#4ade80' : '#f87171';
      s += '<g class="lab-wire ' + (w.valid ? 'wire-valid' : 'wire-invalid') + '" data-wire-idx="' + idx + '">';
      s += '<path d="' + d + '" fill="none" stroke="rgba(0,0,0,0.55)" stroke-width="9" stroke-linecap="round"/>';
      s += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="5.5" stroke-linecap="round" class="wire-main"/>';
      s += '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>';
      if (complete && w.valid) {
        s += '<path d="' + d + '" fill="none" stroke="#fef08a" stroke-width="2.5" stroke-dasharray="10 14" class="wire-flow"/>';
      }
      s += '</g>';
    });
    return s;
  }
  function drawTermsInner(){
    var s = '', exp = state.exp;
    var next = exp && exp.steps[state.stepIndex];
    var targets = next ? [next.from, next.to] : [];
    var sourceTid = null;
    if (state._drag && state._drag.moved) sourceTid = state._drag.from;
    else if (state.pending) sourceTid = state.pending;
    Object.keys(TERMS).forEach(function(id){
      var t = TERMS[id];
      var isSource = sourceTid === id;
      var isHover = state._hoverTerm === id;
      var isTarget = targets.indexOf(id) !== -1;
      var isConn = state.wires.some(function(w) { return w.from === id || w.to === id; });
      var hoverCorrect = false;
      if (isHover && sourceTid && next) {
        hoverCorrect = (next.from === sourceTid && next.to === id) || (next.from === id && next.to === sourceTid);
      }
      var fill, stroke, sw, r, cls = '';
      if (isHover) {
        fill = hoverCorrect ? '#4ade80' : '#f87171';
        stroke = hoverCorrect ? '#052e16' : '#450a0a';
        sw = 3.5; r = IS_TOUCH ? 28 : 18;
        cls = ' hover-' + (hoverCorrect ? 'ok' : 'bad');
      } else if (isSource) {
        fill = '#fbbf24'; stroke = '#fff'; sw = 3.5; r = IS_TOUCH ? 28 : 18;
      } else if (isTarget && !state._drag && !state.pending) {
        fill = '#fcd34d'; stroke = '#f59e0b'; sw = 3; r = IS_TOUCH ? 25 : 15;
      } else if (isConn) {
        fill = '#4ade80'; stroke = '#052e16'; sw = 2.5; r = IS_TOUCH ? 20 : 12;
      } else {
        fill = '#94a3b8'; stroke = '#1e293b'; sw = 2; r = IS_TOUCH ? 18 : 10;
      }
      if (isSource || (isTarget && !state._drag && !state.pending)) {
        s += '<circle cx="' + t.x + '" cy="' + t.y + '" r="' + (r + 10) + '" fill="' + fill + '" opacity="0.3" class="pulse"/>';
      }
      s += '<circle class="lab-term' + cls + '" data-tid="' + id + '" cx="' + t.x + '" cy="' + t.y + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" style="cursor:grab"/>';
      if (t.label && t.label !== id) {
        var isOuter = id.indexOf('FG_') === 0 || id.indexOf('SC_') === 0 || id.indexOf('PS') === 0 || id.indexOf('BM_') === 0;
        if (isOuter) {
          s += '<text x="' + t.x + '" y="' + (t.y + r + 16) + '" font-size="11" font-weight="800" fill="#e2e8f0" text-anchor="middle" pointer-events="none">' + t.label + '</text>';
        } else {
          s += '<text x="' + t.x + '" y="' + (t.y - r - 7) + '" font-size="11" font-weight="800" fill="#cbd5e1" text-anchor="middle" pointer-events="none">' + t.label + '</text>';
        }
      }
    });
    return s;
  }

  function buildBoard(){
    var s='<svg id="boardSvg" viewBox="0 0 1800 1120" preserveAspectRatio="xMidYMid meet">';
    s+='<defs>'+
      '<pattern id="scanlines" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.2" fill="#000" opacity="0.3"/></pattern>'+
      '<filter id="heavyGlow"><feGaussianBlur stdDeviation="3"/></filter>'+
      '<filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
      '<filter id="dropShadow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity="0.65"/></filter>'+
      '<linearGradient id="creamMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f1ead4"/><stop offset="50%" stop-color="#ddd3b8"/><stop offset="100%" stop-color="#bfb393"/></linearGradient>'+
      '<linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6b4423"/><stop offset="50%" stop-color="#4e3018"/><stop offset="100%" stop-color="#3a220f"/></linearGradient>'+
      '<linearGradient id="holsterYellow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>'+
      '<linearGradient id="darkPlastic" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#343a40"/><stop offset="60%" stop-color="#1f2327"/><stop offset="100%" stop-color="#111417"/></linearGradient>'+
      '<linearGradient id="lcdGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c5d3aa"/><stop offset="100%" stop-color="#a3b488"/></linearGradient>'+
      '<linearGradient id="lcdBench" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b4c7a2"/><stop offset="100%" stop-color="#93a882"/></linearGradient>'+
      '<linearGradient id="scopeGrey" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cfd5cc"/><stop offset="50%" stop-color="#b2bab0"/><stop offset="100%" stop-color="#949c92"/></linearGradient>'+
      '<radialGradient id="crtBg" cx="50%" cy="50%" r="70%"><stop offset="0%" stop-color="#0d291a"/><stop offset="100%" stop-color="#030a06"/></radialGradient>'+
      '<linearGradient id="psuSilver" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e5e9ee"/><stop offset="50%" stop-color="#cdd3da"/><stop offset="100%" stop-color="#9fa8b2"/></linearGradient>'+
      '<linearGradient id="metallic" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#475569"/></linearGradient>'+
      '<linearGradient id="btnCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5efdc"/><stop offset="100%" stop-color="#c9be9e"/></linearGradient>'+
      '<linearGradient id="orangeSwitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#c2410c"/></linearGradient>'+
      '<radialGradient id="knobDark" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#525a64"/><stop offset="60%" stop-color="#262b31"/><stop offset="100%" stop-color="#0d1014"/></radialGradient>'+
      '<radialGradient id="knobTop" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#6b7480"/><stop offset="100%" stop-color="#1e2329"/></radialGradient>'+
      '</defs>';
    s+='<rect width="1800" height="1120" fill="#0b1220"/>';
    // Workbench mat
    s+='<rect x="12" y="12" width="1776" height="1096" rx="18" fill="#0e1a2b" stroke="#1e3a5f" stroke-width="2"/>';
    s+='<rect x="22" y="22" width="1756" height="1076" rx="14" fill="#0f1c2e" stroke="#1e3a5f" stroke-width="1" stroke-dasharray="8 4"/>';
    for(var gx=40;gx<1800;gx+=40) s+='<line x1="'+gx+'" y1="40" x2="'+gx+'" y2="980" stroke="#152a40" stroke-width="0.6"/>';
    for(var gy=40;gy<1120;gy+=40) s+='<line x1="40" y1="'+gy+'" x2="1760" y2="'+gy+'" stroke="#152a40" stroke-width="0.6"/>';

    s+=drawFG();
    s+=drawPanel();
    s+=drawOscilloscope();
    s+=drawDMM(0, 20, 370);
    s+=drawDMM(1, 190, 370);
    s+=drawDMM(2, 1220, 430);
    s+=drawDMM(3, 1390, 430);
    s+=drawPSU(0, 20, 680);
    s+=drawBench();
    s+=drawPSU(1, 850, 680);
    s+=drawSwitch();
    s+='<g id="wiresLayer">'+drawWiresInner()+'</g>';
    s+='<g id="termsLayer">'+drawTermsInner()+'</g>';
    s+='</svg>';
    return s;
  }

  /* ═══════ UI ═══════ */
    function initBoardState(){
    // Ensure all state fields exist even after reloads/migrations
    state.sc = state.sc || {};
    if(typeof state.sc.vdiv !== 'number') state.sc.vdiv = 8;
    if(typeof state.sc.tdiv !== 'number') state.sc.tdiv = 9;
    if(typeof state.sc.pos !== 'number') state.sc.pos = 0;
    if(typeof state.sc.trig !== 'number') state.sc.trig = 0;
    if(typeof state.sc.power !== 'boolean') state.sc.power = true;
    if(typeof state.sc.inten !== 'number') state.sc.inten = 85;
    if(typeof state.sc.focus !== 'number') state.sc.focus = 90;
    state.fg = state.fg || {};
    if(!state.fg.wave) state.fg.wave = 'sine';
    if(typeof state.fg.run !== 'boolean') state.fg.run = true;
    if(typeof state.fg.att20 !== 'boolean') state.fg.att20 = false;
    if(typeof state.fg.att40 !== 'boolean') state.fg.att40 = false;
    if(typeof state.fg.fineFreq !== 'boolean') state.fg.fineFreq = false;
    if(typeof state.fg.fineAmp !== 'boolean') state.fg.fineAmp = false;
    state.psu = state.psu || [{on:true,vSet:12,iSet:2},{on:true,vSet:12,iSet:2}];
    if(!state.psu[0]) state.psu[0] = {on:true,vSet:12,iSet:2};
    if(!state.psu[1]) state.psu[1] = {on:true,vSet:12,iSet:2};
    if(!Array.isArray(state.dmmDial)) state.dmmDial = [0,1,2,3];
    if(typeof state.benchDial !== 'number') state.benchDial = 0;
    if(typeof state.mainSwitch !== 'boolean') state.mainSwitch = false;
  }

  function render(){
    var exp=state.exp, total=exp.steps.length;
    var tabs = Object.keys(EXPERIMENTS).map(function(id){
      var e=EXPERIMENTS[id];
      return '<a href="lab.html?id='+id+'" class="lab-tab'+(id===expId?' active':'')+'"><b>'+e.title+'</b><small>'+e.en+'</small></a>';
    }).join('');

    app.innerHTML =
      '<div class="lab-wrap">'+
        '<div class="lab-tabs">'+tabs+'</div>'+
        '<div class="lab-header">'+
          '<h1>🔬 '+exp.title+' <span class="lab-badge">'+exp.en+'</span></h1>'+
          '<p>'+exp.desc+'</p>'+
          '<div class="lab-stats">'+
            '<div class="lab-stat"><span>🏆 XP</span><b id="labXP">'+state.xp+'</b></div>'+
            '<div class="lab-stat"><span>📋 الخطوات</span><b id="labSteps">'+state.stepIndex+'/'+total+'</b></div>'+
            '<div class="lab-stat"><span>💡 انخفاض</span><b>'+exp.vdrop+' V</b></div>'+
          '</div>'+
        '</div>'+
        '<div class="lab-sticky-step" id="stickyStep">'+'<span class="step-num" id="stickyStepNum">1/'+total+'</span>'+'<span class="step-text" id="stickyStepText"></span>'+'<button class="step-action-btn" id="stickyActionBtn" type="button">👆</button>'+'</div>'+
              '<div class="lab-container">'+
          '<div class="lab-board-area">'+
            '<div class="lab-toolbar">'+
              '<button id="zoomInBtn">🔍+</button>'+
              '<button id="zoomOutBtn">🔍−</button>'+
              '<button id="zoomResetBtn">⤢ ملء</button>'+
              '<button id="viewResetBtn" title="إعادة منظر اللوحة">🔍 عودة</button>'+
              '<button id="labUndoBtn" style="margin-right:auto">↶ تراجع</button>'+
              '<button id="labResetBtn">↺ إعادة</button>'+
            '</div>'+
            '<div class="lab-board-wrap" id="boardArea">'+buildBoard()+'</div>'+
            '<div class="lab-board-hint" id="labHint">👆 اضغط طرفاً · ⚙️ اضغط مقابض الأوسيلوسكوب لتغيير V/DIV · T/DIV · POS · TRIG</div>'+
          '</div>'+
          '<button class="lab-guide-toggle" id="guideToggle">'+
              '<span>📋 الخطوات</span>'+
              '<span class="badge" id="guideToggleBadge">'+state.stepIndex+'/'+total+'</span>'+
            '</button>'+
            '<div class="lab-guide-backdrop" id="guideBackdrop"></div>'+
            '<aside class="lab-guide">'+
            '<button class="lab-guide-close" id="guideClose" aria-label="إغلاق">✕</button>'+
            '<h3>📋 خطوات التوصيل</h3>'+
            '<div class="device-legend">'+
              '<h4>🔎 الأجهزة في اللوحة</h4>'+
              '<div class="legend-list">'+
                '<span class="legend-item"><i>⚡</i> مولّد الإشارة</span>'+
                '<span class="legend-item"><i>📺</i> أوسيلوسكوب</span>'+
                '<span class="legend-item"><i>🔍</i> أفوميتر محمول</span>'+
                '<span class="legend-item"><i>📊</i> أفوميتر مكتبي</span>'+
                '<span class="legend-item"><i>🔋</i> باور سبلاي</span>'+
                '<span class="legend-item"><i>🔌</i> لوحة العناصر</span>'+
              '</div>'+
            '</div>'+
            '<div class="lab-welcome" id="labWelcome">'+
              '<span>🧪 مرحباً بك في المختبر — اتبع الخطوات، وصّل الأسلاك، وشاهد النتيجة.</span>'+
              '<button id="closeWelcome">✕</button>'+
            '</div>'+
            '<ol class="lab-steps-list" id="labStepList">'+
              exp.steps.map(function(st,i){
                var cls = i<state.stepIndex?'done':(i===state.stepIndex?'current':'');
                return '<li class="'+cls+'" data-step="'+i+'"><b>'+(i+1)+'.</b> '+st.desc+'<span class="step-check">'+(i<state.stepIndex?'✓':'')+'</span></li>';
              }).join('')+
            '</ol>'+
            '<div class="step-explain" id="stepExplain"></div>'+
            '<button class="next-step-btn" id="nextStepBtn">👆 أظهر الطرف التالي</button>'+
            '<div class="lab-readouts">'+
              '<h4>📊 القراءات الحيّة</h4>'+
              '<div class="lab-meters">'+
                '<div class="lab-meter"><small>Vp(in)</small><b id="mIn">—</b></div>'+
                '<div class="lab-meter"><small>Vp(out)</small><b id="mOut">—</b></div>'+
                '<div class="lab-meter"><small>Vrms</small><b id="mRms">—</b></div>'+
                '<div class="lab-meter"><small>Vdc</small><b id="mDc">—</b></div>'+
                '<div class="lab-meter"><small>Ripple</small><b id="mRip">—</b></div>'+
                '<div class="lab-meter"><small>I_peak</small><b id="mIp">—</b></div>'+
                '<div class="lab-meter"><small>I_dc</small><b id="mIdc">—</b></div>'+
                '<div class="lab-meter"><small>P (avg)</small><b id="mP">—</b></div>'+
                '<div class="lab-meter"><small>P (peak)</small><b id="mPp">—</b></div>'+
                '<div class="lab-meter"><small>Vf (diode)</small><b id="mVf">—</b></div>'+
              '</div>'+
            '</div>'+
            '<div class="lab-controls">'+
              '<h4>⚡ إعدادات المولّد</h4>'+
              '<label>التردد <input type="range" id="labFreq" min="100" max="2000" step="100" value="'+state.f+'"> <span id="labFreqVal">'+(state.f/1000).toFixed(2)+' kHz</span></label>'+
              '<label>السعة <input type="range" id="labAmp" min="1" max="10" step="0.5" value="'+state.vp+'"> <span id="labAmpVal">'+state.vp.toFixed(1)+' Vp</span></label>'+
              '<button class="lab-toggle" id="labCapBtn">⚪ مكثف 100µF مفصول</button>'+
            '</div>'+
          '</aside>'+
        '</div>'+
      '</div>';

    var tooltip = document.createElement('div');
    tooltip.id = 'labTooltip';
    tooltip.className = 'lab-tooltip';
    document.body.appendChild(tooltip);

    bindEvents();
    updateLivePanel();
    updateStepExplain();
    recalc();
  }

  function bindBoardEvents(){
    var boardArea = document.getElementById('boardArea');
    if (!boardArea) return;
    if (boardArea._labBound) return;
    boardArea._labBound = true;

    var knobDrag = null;

    boardArea.addEventListener('pointerdown', function(e){
      var knobEl = e.target.closest('.lab-knob');
      if (knobEl) {
        e.preventDefault();
        var id = knobEl.dataset.knob;
        var def = (typeof KNOB_DEFS !== 'undefined') ? KNOB_DEFS[id] : null;
        if (!def) return;
        knobDrag = { id: id, startY: e.clientY, startVal: def.get(), moved: false, def: def, el: knobEl };
        try { knobEl.setPointerCapture(e.pointerId); } catch(_){}
        return;
      }
      var term = e.target.closest('.lab-term');
      if (term) {
        e.preventDefault();
        var tid = term.dataset.tid;
        var t = TERMS[tid];
        if (!t) return;
        state._drag = { from: tid, x: t.x, y: t.y, startX: e.clientX, startY: e.clientY, moved: false };
        try { boardArea.setPointerCapture(e.pointerId); } catch(_){}
        if (window.LabSound) window.LabSound.click();
        if (IS_TOUCH && typeof haptic === 'function') haptic(15);
        refreshTerms();
      }
    });

    boardArea.addEventListener('pointermove', function(e){
      if (knobDrag) {
        var dy = knobDrag.startY - e.clientY;
        if (Math.abs(dy) > 4) knobDrag.moved = true;
        var step = knobDrag.def.step ? knobDrag.def.step() : 1;
        var deltaSteps = Math.round(dy / 20);
        var newVal = knobDrag.startVal + deltaSteps * step;
        knobDrag.def.set(newVal);
        var angle = knobDrag.def.angle ? knobDrag.def.angle(knobDrag.def.get()) : 0;
        var rot = knobDrag.el.querySelector('.knob-rot');
        if (rot) {
          var cx = rot.getAttribute('data-cx'), cy = rot.getAttribute('data-cy');
          rot.setAttribute('transform', 'rotate(' + angle + ' ' + cx + ' ' + cy + ')');
        }
        if (typeof updateScopeWave === 'function') updateScopeWave();
        if (typeof drawMeters === 'function') drawMeters();
        return;
      }
      if (state._drag) {
        var drag = state._drag;
        var ddx = e.clientX - drag.startX, ddy = e.clientY - drag.startY;
        if (Math.sqrt(ddx*ddx + ddy*ddy) > 10) drag.moved = true;
        if (drag.moved) {
          var svg = document.getElementById('boardSvg');
          if (!svg) return;
          var pt = svg.createSVGPoint();
          pt.x = e.clientX; pt.y = e.clientY;
          var sp = pt.matrixTransform(svg.getScreenCTM().inverse());
          drag.x = sp.x; drag.y = sp.y;
          var best = null, bestDist = 100;
          for (var id in TERMS) {
            if (id === drag.from) continue;
            var tt = TERMS[id];
            var xdd = tt.x - sp.x, ydd = tt.y - sp.y;
            var d = Math.sqrt(xdd*xdd + ydd*ydd);
            if (d < bestDist) { bestDist = d; best = id; }
          }
          if (best !== state._hoverTerm) {
            state._hoverTerm = best;
            if (best && IS_TOUCH && typeof haptic === 'function') haptic(5);
            refreshTerms();
          }
          if (typeof drawPreviewWire === 'function') drawPreviewWire();
        }
        return;
      }
      if (state.pending) {
        var hoverT = e.target.closest('.lab-term');
        if (hoverT && hoverT.dataset.tid !== state.pending) {
          if (state._hoverTerm !== hoverT.dataset.tid) {
            state._hoverTerm = hoverT.dataset.tid;
            refreshTerms();
            if (typeof drawPreviewWire === 'function') drawPreviewWire();
          }
        } else if (state._hoverTerm) {
          state._hoverTerm = null;
          refreshTerms();
          if (typeof drawPreviewWire === 'function') drawPreviewWire();
        }
      } else {
        var tt2 = document.getElementById('labTooltip');
        var hoverTerm = e.target.closest('.lab-term');
        if (hoverTerm && tt2) {
          var t2 = TERMS[hoverTerm.dataset.tid];
          if (t2) {
            tt2.innerHTML = '<b>' + t2.label + '</b>' +
              '<div class="tt-role">' + t2.role + '</div>' +
              (t2.hint ? '<div class="tt-hint">' + t2.hint + '</div>' : '');
            var xx = e.clientX + 14, yy = e.clientY + 14;
            if (xx + 250 > window.innerWidth) xx = e.clientX - 260;
            if (yy + 100 > window.innerHeight) yy = e.clientY - 120;
            tt2.style.left = xx + 'px'; tt2.style.top = yy + 'px';
            tt2.classList.add('show');
          }
        } else if (tt2) tt2.classList.remove('show');
      }
    });

    boardArea.addEventListener('pointerup', function(e){
      if (knobDrag) {
        var wasMoved = knobDrag.moved;
        var def = knobDrag.def;
        knobDrag = null;
        if (!wasMoved) {
          var step = def.step ? def.step() : 1;
          def.set(def.get() + step);
        }
        if (typeof refreshBoard === 'function') refreshBoard();
        return;
      }
      if (state._drag) {
        var drag = state._drag;
        state._drag = null;
        if (drag.moved && state._hoverTerm && state._hoverTerm !== drag.from) {
          var from = drag.from, to = state._hoverTerm;
          state._hoverTerm = null;
          if (typeof drawPreviewWire === 'function') drawPreviewWire();
          refreshTerms();
          if (typeof handleTermConnection === 'function') handleTermConnection(from, to);
        } else if (!drag.moved) {
          state._hoverTerm = null;
          if (typeof drawPreviewWire === 'function') drawPreviewWire();
          refreshTerms();
          if (state.pending === drag.from) {
            state.pending = null;
            updateHint('أُلغي التحديد');
            refreshTerms();
          } else if (state.pending) {
            if (typeof handleTermConnection === 'function') handleTermConnection(state.pending, drag.from);
          } else {
            state.pending = drag.from;
            if (window.LabSound) window.LabSound.click();
            if (IS_TOUCH && typeof haptic === 'function') haptic(15);
            var _t = TERMS[drag.from];
            updateHint('✓ ' + (_t ? (_t.label + ' — ' + _t.role) : drag.from) + ' · اختر الطرف الثاني');
            refreshTerms();
          }
        } else {
          state._hoverTerm = null;
          if (typeof drawPreviewWire === 'function') drawPreviewWire();
          refreshTerms();
        }
      }
    });

    boardArea.addEventListener('pointercancel', function(e){
      knobDrag = null;
      state._drag = null;
      state._hoverTerm = null;
      if (typeof drawPreviewWire === 'function') drawPreviewWire();
      refreshTerms();
    });

    boardArea.addEventListener('click', function(e){
      var btn = e.target.closest('.lab-btn');
      if (btn) {
        e.stopPropagation();
        var id = btn.dataset.btn;
        if (typeof BTN_DEFS !== 'undefined' && BTN_DEFS[id]) BTN_DEFS[id]();
        return;
      }
      var wire = e.target.closest('.lab-wire.wire-invalid');
      if (wire) {
        e.stopPropagation();
        var idx = parseInt(wire.dataset.wireIdx, 10);
        if (!isNaN(idx) && state.wires[idx]) {
          state.wires.splice(idx, 1);
          if (window.LabSound) window.LabSound.click();
          if (IS_TOUCH && typeof haptic === 'function') haptic(20);
          refreshWires(); refreshTerms();
          if (typeof recalc === 'function') recalc();
          updateHint('🗑️ تم حذف السلك الخاطئ');
        }
        return;
      }
      if (state.pending && !e.target.closest('.lab-term') && !e.target.closest('.lab-knob')) {
        state.pending = null;
        updateHint('أُلغي التحديد');
        if (typeof drawPreviewWire === 'function') drawPreviewWire();
        refreshTerms();
      }
    });

    boardArea.addEventListener('mouseleave', function(){
      var tt = document.getElementById('labTooltip');
      if (tt) tt.classList.remove('show');
      if (state._hoverTerm && !state._drag) {
        state._hoverTerm = null;
        refreshTerms();
        if (typeof drawPreviewWire === 'function') drawPreviewWire();
      }
    });
  }

  function bindEvents(){
    bindBoardEvents();
    // Touch gestures: pinch-zoom on the board (mobile only)
    var _boardArea = document.getElementById('boardArea');
    if(_boardArea && IS_TOUCH){
      var _pointers = new Map();
      var _pinch = null;
      var _boardZoom = 1;
      function _applyZoom(z){
        _boardZoom = Math.max(0.6, Math.min(3.5, z));
        var svg = document.getElementById('boardSvg');
        if(svg){
          svg.style.width = (_boardZoom * 100) + '%';
          svg.style.minWidth = '0';
        }
      }
      _boardArea.addEventListener('pointerdown', function(e){
        if(e.pointerType === 'mouse') return;
        if(e.target.closest('.lab-knob')) return;
        if(e.target.closest('.lab-btn')) return;
        if(e.target.closest('.lab-term')) return;
        _pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
        if(_pointers.size === 2){
          var pts = Array.from(_pointers.values());
          _pinch = { dist: Math.hypot(pts[1].x-pts[0].x, pts[1].y-pts[0].y), zoom: _boardZoom };
        }
      });
      _boardArea.addEventListener('pointermove', function(e){
        if(!_pointers.has(e.pointerId)) return;
        _pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
        if(_pointers.size === 2 && _pinch){
          var pts = Array.from(_pointers.values());
          var dist = Math.hypot(pts[1].x-pts[0].x, pts[1].y-pts[0].y);
          _applyZoom(_pinch.zoom * (dist / _pinch.dist));
        }
      });
      function _endP(e){
        _pointers.delete(e.pointerId);
        if(_pointers.size < 2) _pinch = null;
      }
      _boardArea.addEventListener('pointerup', _endP);
      _boardArea.addEventListener('pointercancel', _endP);
    }
    var freq=document.getElementById('labFreq');
    if(freq) freq.addEventListener('input', function(){
      state.f=parseInt(this.value,10);
      document.getElementById('labFreqVal').textContent=(state.f/1000).toFixed(2)+' kHz';
      var el=document.getElementById('fgFreqDisp'); if(el) el.textContent=(state.f/1000).toFixed(2);
      recalc();
    });
    var amp=document.getElementById('labAmp');
    if(amp) amp.addEventListener('input', function(){
      state.vp=parseFloat(this.value);
      document.getElementById('labAmpVal').textContent=state.vp.toFixed(1)+' Vp';
      var el=document.getElementById('fgAmpDisp'); if(el) el.textContent=state.vp.toFixed(1);
      recalc();
    });
    var cap=document.getElementById('labCapBtn');
    if(cap) cap.addEventListener('click', function(){
      state.hasCap=!state.hasCap;
      this.classList.toggle('active', state.hasCap);
      this.textContent = state.hasCap ? '🟢 مكثف 100µF متصل' : '⚪ مكثف 100µF مفصول';
      recalc();
    });
    var closeWelcome=document.getElementById('closeWelcome');
    if(closeWelcome) closeWelcome.onclick=function(){
      var w=document.getElementById('labWelcome'); if(w) w.style.display='none';
    };
    // Mobile drawer controls
    var guideToggle=document.getElementById('guideToggle');
    var guideClose=document.getElementById('guideClose');
    var guideBackdrop=document.getElementById('guideBackdrop');
    var guideEl=document.querySelector('.lab-guide');
    function openGuide(){ if(guideEl){ guideEl.classList.add('mobile-open'); guideEl.scrollTop = 0; } if(guideBackdrop) guideBackdrop.classList.add('show'); document.body.classList.add('drawer-open'); }
    function closeGuide(){ if(guideEl) guideEl.classList.remove('mobile-open'); if(guideBackdrop) guideBackdrop.classList.remove('show'); document.body.classList.remove('drawer-open'); }
    if(guideToggle) guideToggle.onclick=openGuide;
    if(guideClose) guideClose.onclick=closeGuide;
    if(guideBackdrop) guideBackdrop.onclick=closeGuide;
    var nextStepBtn=document.getElementById('nextStepBtn');
    if(nextStepBtn) nextStepBtn.onclick=function(){
      var exp=state.exp;
      if(state.stepIndex>=exp.steps.length){ toast('✅ الدائرة مكتملة!'); return; }
      var step=exp.steps[state.stepIndex];
      // pulse target terminals
      document.querySelectorAll('.lab-term').forEach(function(el){
        if(el.dataset.tid===step.from || el.dataset.tid===step.to){
          el.classList.add('target-pulse');
          setTimeout(function(){ el.classList.remove('target-pulse'); }, 2500);
        }
      });
      updateHint('👆 الطرفان المطلوبان يضيئان الآن: '+step.from+' ← '+step.to);
    };
    var vr=document.getElementById('viewResetBtn');
    if(vr) vr.onclick=function(){ resetBoardView(); haptic(10); };
    var zi=document.getElementById('zoomInBtn'), zo=document.getElementById('zoomOutBtn'), zr=document.getElementById('zoomResetBtn');
    if(zi) zi.onclick=function(){ state.zoom=Math.min(1.8, state.zoom+0.15); applyZoom(); };
    if(zo) zo.onclick=function(){ state.zoom=Math.max(0.8, state.zoom-0.15); applyZoom(); };
    if(zr) zr.onclick=function(){ state.zoom=1; applyZoom(); };
    var undo=document.getElementById('labUndoBtn');
    if(undo) undo.onclick=function(){
      if(state.wires.length){
        state.wires.pop();
        if(state.stepIndex>0) state.stepIndex--;
        state.pending=null;
        refreshWires(); refreshTerms(); updateStepsUI(); updateLivePanel(); updateStepExplain(); recalc();
      }
    };
    var reset=document.getElementById('labResetBtn');
    if(reset) reset.onclick=function(){
      hideCompletionBanner();
      resetBoardView();
      state.wires=[]; state.pending=null; state.stepIndex=0;
      resetAllDevices();
      refreshWires(); refreshTerms(); updateStepsUI(); updateLivePanel(); updateStepExplain(); recalc();
    };
  }
  function applyZoom(){
    var svg=document.getElementById('boardSvg');
    if(svg) svg.style.transform='scale('+state.zoom+')';
    var area=document.getElementById('boardArea');
    if(area) area.style.overflow = state.zoom>1 ? 'auto' : 'hidden';
  }
  
  function resetAllDevices(){
    state.f = 1000;
    state.vp = 5;
    state.hasCap = false;
    state.sc = { vdiv:8, tdiv:9, pos:0, trig:0, power:true, inten:85, focus:90 };
    state.fg = { wave:'sine', run:true, att20:false, att40:false, fineFreq:false, fineAmp:false };
    state.psu = [{on:true,vSet:12,iSet:2},{on:true,vSet:12,iSet:2}];
    state.dmmDial = [0,1,2,3];
    state.benchDial = 0;
    state.mainSwitch = false;
    syncFreqUI(); syncAmpUI();
    refreshBoard();
    recalc();
    if(window.LabSound) window.LabSound.click();
  }
function refreshBoard(){
    var area=document.getElementById('boardArea');
    if(!area) return;
    area.innerHTML = buildBoard();
    bindBoardEvents();
    updateScopeWave();
  }

  function handleTermClick(tid){
    hideCompletionBanner();
    if(!state.pending){
      state.pending=tid;
      if(window.LabSound)
      if(IS_TOUCH){ var _sp = state.exp && state.exp.steps && state.exp.steps[state.stepIndex]; if(_sp && (_sp.from===tid || _sp.to===tid)){ var _other = _sp.from === tid ? _sp.to : _sp.from; setTimeout(function(){ scrollToTerminal(_other, true); }, 250); } } window.LabSound.click();
      var _t = TERMS[tid]; updateHint('✓ ' + (_t ? (_t.label + ' — ' + _t.role) : tid) + ' · اختر الطرف الثاني');
      haptic(15);
      refreshTerms(); return;
    }
    if(state.pending===tid){
      state.pending=null;
      updateHint('أُلغي التحديد'); refreshTerms(); return;
    }
    var exp=state.exp, step=exp.steps[state.stepIndex];
    var from=state.pending, to=tid;
    var match = step && ((step.from===from&&step.to===to)||(step.from===to&&step.to===from));
    state.wires.push({ from:from, to:to, valid:!!match });
    state.pending=null;
    if(match){
      state.stepIndex++;
      updateHint('✅ توصيل صحيح! اضغط على الخطوة التالية في القائمة');
      if(window.LabSound) window.LabSound.connect();
      if(window.LabAchievements) window.LabAchievements.unlock('first-wire');
      if(state.stepIndex===exp.steps.length){
        state.xp+=100; saveXP();
        haptic([50, 30, 50, 30, 50]);
        setTimeout(function(){ toast('🎉 اكتملت الدائرة! +100 XP — شاهد الموجة على CRT'); showCompletionBanner(); }, 300);
        if(window.LabSound) window.LabSound.success();
        if(window.LabAchievements){
          if(expId==='half-wave') window.LabAchievements.unlock('half-wave');
          else if(expId==='full-wave') window.LabAchievements.unlock('full-wave');
          else if(expId==='bridge') window.LabAchievements.unlock('bridge');
          window.LabAchievements.checkAll();
        }
      } else {
        state.xp+=10; saveXP();
      }
    } else {
      updateHint('❌ توصيل خاطئ — قد يسبب قصراً');
      haptic(100);
      if(window.LabSound) window.LabSound.error();
    }
    refreshWires(); refreshTerms(); updateStepsUI(); updateLivePanel(); updateStepExplain(); updateXP();
    recalc();
  }

  function refreshWires(){
    var layer=document.getElementById('wiresLayer');
    if(layer) layer.innerHTML=drawWiresInner();
  }
  function refreshTerms(){
    var layer=document.getElementById('termsLayer');
    if(layer) layer.innerHTML=drawTermsInner();
  }
  function updateHint(msg){ var h=document.getElementById('labHint'); if(h) h.textContent=msg; }
  function updateXP(){ var e=document.getElementById('labXP'); if(e) e.textContent=state.xp; }
  function updateStepsUI(){
    if (typeof updateStudioUI === 'function') updateStudioUI();

    var e=document.getElementById('labSteps');
    if(e) e.textContent=state.stepIndex+'/'+state.exp.steps.length;
    var badge=document.getElementById('guideToggleBadge');
    if(badge) badge.textContent=state.stepIndex+'/'+state.exp.steps.length;
    document.querySelectorAll('#labStepList li').forEach(function(li){
      var i=parseInt(li.dataset.step,10);
      li.classList.toggle('done', i<state.stepIndex);
      li.classList.toggle('current', i===state.stepIndex);
      var c=li.querySelector('.step-check'); if(c) c.textContent = i<state.stepIndex ? '✓' : '';
    });
  }
  function updateStepExplain(){
    var el = document.getElementById('stepExplain');
    if(!el) return;
    var exp = state.exp;
    if(state.stepIndex >= exp.steps.length){
      var m = state.metrics;
      el.innerHTML =
        '<div class="se-done">' +
          '<div class="se-title">🎉 الدائرة مكتملة!</div>' +
          '<div class="se-why">التيار يتدفق الآن عبر الدائرة. راقب الموجة على الأوسيلوسكوب والقراءات على الأفوميترات.</div>' +
          '<div class="se-benefit"><b>💡 الاكتشاف:</b> قارن بين Vp(in) و Vp(out) — الفرق هو انخفاض الدايود (' + exp.vdrop + 'V × عدد الدايودات في المسار).</div>' +
        '</div>';
      return;
    }
    var step = exp.steps[state.stepIndex];
    if(!step){ el.innerHTML=''; return; }
    el.innerHTML =
      '<div class="se-head"><span class="se-badge">الخطوة '+(state.stepIndex+1)+'</span><span class="se-arrow">→</span></div>' +
      '<div class="se-desc">'+step.desc+'</div>' +
      '<div class="se-section"><div class="se-title">🧠 لماذا؟</div><div class="se-why">'+step.why+'</div></div>' +
      '<div class="se-section"><div class="se-title">💡 الفائدة</div><div class="se-benefit">'+step.benefit+'</div></div>' +
      (step.formula ? '<div class="se-formula"><code>'+step.formula+'</code></div>' : '');
  }
  function updateLivePanel(){
    var exp=state.exp;
    var complete = state.stepIndex===exp.steps.length;
    var ls=document.getElementById('liveStatus'), lst=document.getElementById('liveStep'), lc=document.getElementById('liveCurrent');
    if(ls){
      if(complete){ ls.textContent='✅ الدائرة مكتملة — التيار يتدفق!'; ls.setAttribute('fill','#4ade80'); }
      else { ls.textContent='⏳ غير مكتملة ('+state.stepIndex+'/'+exp.steps.length+')'; ls.setAttribute('fill','#fbbf24'); }
    }
    if(lst){
      if(complete) lst.textContent='راقب: '+exp.vdrop+'V انخفاض · تردد خرج '+(expId==='half-wave'?'1×':'2×')+' الدخل';
      else lst.textContent='الخطوة '+(state.stepIndex+1)+': '+exp.steps[state.stepIndex].desc;
    }
    if(lc){
      if(state.metrics){
        lc.textContent='التيار: '+(state.metrics.idc*1000).toFixed(2)+' mA · القدرة: '+(state.metrics.pAvg*1000).toFixed(1)+' mW';
      } else {
        lc.textContent='التيار: — · القدرة: —';
      }
    }
  }

  function recalc(){
    var exp=state.exp;
    if(state.stepIndex===exp.steps.length){
      var res=simulate(expId, state.f, state.vp, state.hasCap, state.c, state.rLoad);
      state.samples=res.samples; state.metrics=res.metrics;
      updateScopeWave(); drawMeters();
    } else {
      state.samples=null; state.metrics=null;
      updateScopeWave(); drawMeters();
    }
    updateLivePanel();
      updateStickyStep();
  }

  function updateScopeWave(){
    var path=document.getElementById('scopeWave');
    var pathIn=document.getElementById('scopeWaveIn');
    var txtV=document.getElementById('scTxtVdiv');
    var txtT=document.getElementById('scTxtTdiv');
    if(!path) return;

    var exp=state.exp;
    var complete = state.stepIndex === exp.steps.length;

    // Always update DIV text overlays
    if(txtV) txtV.textContent = 'V/DIV ' + fmtV(VDIV_STEPS[state.sc.vdiv]);
    if(txtT) txtT.textContent = 'T/DIV ' + fmtT(TDIV_STEPS[state.sc.tdiv]);

    if(!complete || !state.samples || !state.sc.power){
      path.setAttribute('d','');
      if(pathIn) pathIn.setAttribute('d','');
      var trigLed=document.getElementById('scTrigLed');
      if(trigLed) trigLed.setAttribute('fill','#3a3a2a');
      return;
    }

    var trigLed=document.getElementById('scTrigLed');
    if(trigLed){ var _tv=state.sc.trig*VDIV_STEPS[state.sc.vdiv]; var _pk=state.metrics?state.metrics.vpIn:0; var _trigged=Math.abs(_tv)<_pk*0.95; trigLed.setAttribute('fill', _trigged?'#fbbf24':'#3a3a2a'); }

    var sx=1246, sy=106, sw=342, sh=232;
    var vdiv = VDIV_STEPS[state.sc.vdiv];
    var tdiv = TDIV_STEPS[state.sc.tdiv];
    var totalT = tdiv * 10;
    var yScale = (sh / 8) / vdiv;
    var centerY = sy + sh/2 + state.sc.pos * (sh/8);

    var f = state.f, vp = state.vp, vdrop = exp.vdrop;

    var voutAt;
    if(state.hasCap && state.samples){
      var samplesRef = state.samples;
      var spanT = 2 / f;
      voutAt = function(t){
        var tMod = t % spanT;
        if (tMod < 0) tMod += spanT;
        var idx = (tMod / spanT) * samplesRef.length;
        idx = Math.max(0, Math.min(samplesRef.length-1, idx));
        var i0 = Math.floor(idx);
        var i1 = Math.min(i0+1, samplesRef.length-1);
        var frac = idx - i0;
        return samplesRef[i0].vout + (samplesRef[i1].vout - samplesRef[i0].vout) * frac;
      };
    } else {
      voutAt = function(t){
        var vin = vp * Math.sin(2*Math.PI*f*t);
        if(expId==='half-wave') return Math.max(0, vin - vdrop);
        return Math.max(0, Math.abs(vin) - vdrop);
      };
    }

    var d='', d2='';
    for(var i=0; i<=sw; i+=2){
      var t = (i/sw) * totalT;
      var x = sx + i;
      var yOut = centerY - voutAt(t) * yScale;
      var yIn  = centerY - (vp * Math.sin(2*Math.PI*f*t)) * yScale;
      d  += (i===0?'M ':'L ')+x.toFixed(1)+' '+yOut.toFixed(1)+' ';
      d2 += (i===0?'M ':'L ')+x.toFixed(1)+' '+yIn.toFixed(1)+' ';
    }
    path.setAttribute('d', d);
    path.setAttribute('stroke-opacity', (state.sc.inten/100).toFixed(2));
    var trail=document.getElementById('scopeWaveTrail'); if(trail) trail.setAttribute('d', d);
    if(pathIn){ pathIn.setAttribute('d', d2); pathIn.setAttribute('stroke-opacity', (0.6 + 0.4*state.sc.inten/100).toFixed(2)); }
  }

  function drawMeters(){
    // FG displays
    var fgF=document.getElementById('fgFreqDisp'); if(fgF) fgF.textContent=(state.f/1000).toFixed(2);
    var fgA=document.getElementById('fgAmpDisp'); if(fgA) fgA.textContent=state.vp.toFixed(1);
    // PSU displays
    for(var pi=0; pi<2; pi++){
      var psu = state.psu[pi];
      var elV=document.getElementById('psu'+pi+'V'); if(elV) elV.textContent = psu.on ? psu.vSet.toFixed(1) : '0.0';
      var elA=document.getElementById('psu'+pi+'A'); if(elA) elA.textContent = psu.on ? psu.iSet.toFixed(2) : '0.00';
    }
    // DMMs
    var m = state.metrics;
    var DMM_METRICS=['vpIn','vpOut','vdc','vrms','ipPeak','idc','pAvg','pPeak'];
    var DMM_UNITS=['V','V','V','V','mA','mA','mW','mW'];
    var DMM_SCALE=[1,1,1,1,1000,1000,1000,1000];
    for(var di=0; di<4; di++){
      var idx = state.dmmDial[di]||0;
      var el=document.getElementById('dmm'+di);
      var uel=document.getElementById('dmm'+di+'u');
      if(!m){
        if(el) el.textContent='---';
        if(uel) uel.textContent=DMM_UNITS[idx];
      } else {
        var key=DMM_METRICS[idx];
        var val=m[key]*DMM_SCALE[idx];
        if(el) el.textContent = val.toFixed(2);
        if(uel) uel.textContent = DMM_UNITS[idx];
      }
    }
    // Bench
    var bidx = state.benchDial||0;
    var bd = document.getElementById('benchDisp');
    if(bd){
      if(!m) bd.textContent='---';
      else bd.textContent = (m[DMM_METRICS[bidx]]*DMM_SCALE[bidx]).toFixed(3);
    }
    // Metrics panel
    if(!m){
      ['mIn','mOut','mRms','mDc','mRip','mIp','mIdc','mP','mPp'].forEach(function(id){ var e=document.getElementById(id); if(e) e.textContent='—'; });
    } else {
      document.getElementById('mIn').textContent=m.vpIn.toFixed(2)+' V';
      document.getElementById('mOut').textContent=m.vpOut.toFixed(2)+' V';
      document.getElementById('mRms').textContent=m.vrms.toFixed(2)+' V';
      document.getElementById('mDc').textContent=m.vdc.toFixed(2)+' V';
      document.getElementById('mRip').textContent = state.hasCap ? m.ripple.toFixed(3)+' V' : '—';
      document.getElementById('mIp').textContent=(m.ipPeak*1000).toFixed(2)+' mA';
      document.getElementById('mIdc').textContent=(m.idc*1000).toFixed(2)+' mA';
      document.getElementById('mP').textContent=(m.pAvg*1000).toFixed(1)+' mW';
      document.getElementById('mPp').textContent=(m.pPeak*1000).toFixed(1)+' mW';
    }
    // Bench meter's display already updated above; also main switch led etc.
  }

  function toast(msg){
    var t=document.createElement('div'); t.className='lab-toast'; t.textContent=msg;
    document.body.appendChild(t);
    requestAnimationFrame(function(){ t.classList.add('show'); });
    setTimeout(function(){ t.classList.remove('show'); setTimeout(function(){ t.remove(); }, 300); }, 3200);
  }

  loadXP();
  state.exp = EXPERIMENTS[expId] || EXPERIMENTS['half-wave'];
  initBoardState();
  render();
  updateStickyStep();
  setTimeout(function() { scrollToStep(false); }, 400);


  // ═════════════════════════════════════════════════════════════════
  // STUDIO MODE + MOBILE TABS + ROTATE PROMPT
  // ═════════════════════════════════════════════════════════════════
  
  var _ROTATE_KEY = 'lab-rotate-dismissed';
  var _ROTATE_EXPIRY = 24 * 60 * 60 * 1000;
  var _studioPanel = null;
  var _studioInitialized = false;

  function isMobileViewport() {
    return window.matchMedia('(max-width: 900px)').matches;
  }
  function isLandscapeViewport() {
    return window.matchMedia('(orientation: landscape)').matches;
  }
  function isRotateDismissed() {
    try {
      var v = localStorage.getItem(_ROTATE_KEY);
      if (!v) return false;
      return (Date.now() - parseInt(v, 10)) < _ROTATE_EXPIRY;
    } catch(e) { return false; }
  }

  
  function tryAutoRotate() {
    return new Promise(function(resolve) {
      var docEl = document.documentElement;
      var fsPromise;
      try {
        if (docEl.requestFullscreen) {
          fsPromise = docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
          fsPromise = Promise.resolve();
        } else {
          resolve(false); return;
        }
      } catch(e) { resolve(false); return; }
      fsPromise.then(function() {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape')
            .then(function() { resolve(true); })
            .catch(function() { resolve(false); });
        } else { resolve(false); }
      }).catch(function() { resolve(false); });
    });
  }

  function setRotateState(state) {
    var el = document.getElementById('rotatePrompt');
    if (el) el.setAttribute('data-state', state);
  }

function setupMobileStudio() {
    if (_studioInitialized) return;
    _studioInitialized = true;

    // Always rebuild prompt (idempotent)
    var oldRP = document.getElementById('rotatePrompt');
    if (oldRP) oldRP.remove();
    document.body.insertAdjacentHTML('beforeend',
      '<div class="rotate-prompt" id="rotatePrompt" data-state="ask">' +
        '<div class="rotate-prompt-inner">' +
          '<div class="rotate-state rotate-state-ask">' +
            '<div class="rotate-icon">📱</div>' +
            '<div class="rotate-arrow">⟳</div>' +
            '<h2>أدر هاتفك أفقياً</h2>' +
            '<p>للحصول على أفضل تجربة — مساحة أكبر ورؤية أوضح للبورد</p>' +
            '<div class="rotate-actions">' +
              '<button class="rotate-btn rotate-btn-primary" id="rotateOk">حاول الإدارة التلقائية</button>' +
              '<button class="rotate-btn rotate-btn-secondary" id="rotateSkip">متابعة عمودياً</button>' +
            '</div>' +
          '</div>' +
          '<div class="rotate-state rotate-state-waiting">' +
            '<div class="rotate-waiting-icon">📱</div>' +
            '<h2>أدر هاتفك الآن</h2>' +
            '<p>قم بإدارة هاتفك يدوياً إلى الوضع الأفقي<br>— سنكتشف ذلك تلقائياً</p>' +
            '<div class="rotate-waiting-pulse"></div>' +
            '<button class="rotate-btn rotate-btn-secondary" id="rotateCancel">رجوع</button>' +
          '</div>' +
          '<div class="rotate-state rotate-state-detected">' +
            '<div class="rotate-detected-icon">✓</div>' +
            '<h2>ممتاز! 🎉</h2>' +
            '<p>جارٍ تجهيز المساحة...</p>' +
          '</div>' +
        '</div>' +
      '</div>'
    );

    if (!document.getElementById('studioTop')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="lab-studio-top" id="studioTop">' +
          '<button class="studio-btn" id="studioExit" aria-label="إغلاق">✕</button>' +
          '<div class="studio-info">' +
            '<span class="studio-step-num" id="studioStepNum">1/6</span>' +
            '<span class="studio-step-text" id="studioStepText"></span>' +
          '</div>' +
          '<button class="studio-btn" id="studioAction" aria-label="أظهر الطرف التالي">👆</button>' +
          '<button class="studio-btn" id="studioFullscreen" aria-label="ملء الشاشة">⛶</button>' +
        '</div>' +
        '<div class="lab-studio-tabs" id="studioTabs">' +
          '<button class="studio-tab" data-panel="steps" aria-label="الخطوات">📋</button>' +
          '<button class="studio-tab" data-panel="data" aria-label="القراءات">📊</button>' +
          '<button class="studio-tab" data-panel="controls" aria-label="التحكم">⚙️</button>' +
        '</div>'
      );
    }

    if (!document.getElementById('mobileTabs')) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="lab-mobile-tabs" id="mobileTabs">' +
          '<button class="mobile-tab active" data-tab="board"><span>📺</span><small>البورد</small></button>' +
          '<button class="mobile-tab" data-tab="steps"><span>📋</span><small>الخطوات</small></button>' +
          '<button class="mobile-tab" data-tab="data"><span>📊</span><small>القراءات</small></button>' +
          '<button class="mobile-tab" data-tab="controls"><span>⚙️</span><small>التحكم</small></button>' +
        '</div>'
      );
    }

    if (!document.body.dataset.mobileTab) {
      document.body.dataset.mobileTab = 'board';
    }

    bindMobileStudioEvents();
    applyOrientationState();

    window.addEventListener('orientationchange', function() {
      setTimeout(applyOrientationState, 250);
    });
    if (window.matchMedia) {
      var mq = window.matchMedia('(orientation: landscape)');
      var h = function() { setTimeout(applyOrientationState, 100); };
      if (mq.addEventListener) mq.addEventListener('change', h);
      else if (mq.addListener) mq.addListener(h);
    }
    window.addEventListener('resize', function() {
      clearTimeout(window._labResizeT);
      window._labResizeT = setTimeout(applyOrientationState, 200);
    });
  }

  function bindMobileStudioEvents() {
    var byId = function(id) { return document.getElementById(id); };

    var rotateOk = byId('rotateOk');
    var rotateSkip = byId('rotateSkip');
    var rotateCancel = byId('rotateCancel');
    if (rotateOk) rotateOk.onclick = function() {
      if (window.LabSound) { try { window.LabSound.click(); } catch(e){} }
      tryAutoRotate().then(function() {
        setRotateState('waiting');
      });
    };
    if (rotateSkip) rotateSkip.onclick = function() {
      hideRotatePrompt();
      try { localStorage.setItem(_ROTATE_KEY, String(Date.now())); } catch(e){}
    };
    if (rotateCancel) rotateCancel.onclick = function() {
      setRotateState('ask');
    };

    var studioExit = byId('studioExit');
    if (studioExit) studioExit.onclick = function() {
      exitStudio();
      try { localStorage.setItem(_ROTATE_KEY, String(Date.now())); } catch(e){}
    };

    var studioFullscreen = byId('studioFullscreen');
    if (studioFullscreen) studioFullscreen.onclick = function() {
      try {
        if (!document.fullscreenElement) {
          if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){});
        } else {
          if (document.exitFullscreen) document.exitFullscreen().catch(function(){});
        }
      } catch(e){}
    };

    var studioAction = byId('studioAction');
    if (studioAction) studioAction.onclick = function() {
      var exp = state.exp;
      if (!exp || state.stepIndex >= exp.steps.length) return;
      var sp = exp.steps[state.stepIndex];
      if (sp && typeof scrollToTerminal === 'function') {
        scrollToTerminal(sp.to, true);
        if (typeof haptic === 'function') haptic(15);
      }
    };

    document.querySelectorAll('.studio-tab').forEach(function(btn) {
      btn.onclick = function() {
        var panel = btn.dataset.panel;
        if (document.body.classList.contains('panel-open') && _studioPanel === panel) {
          closeStudioPanel();
        } else {
          openStudioPanel(panel);
        }
        if (typeof haptic === 'function') haptic(10);
      };
    });

    document.querySelectorAll('.mobile-tab').forEach(function(btn) {
      btn.onclick = function() {
        document.body.dataset.mobileTab = btn.dataset.tab;
        document.querySelectorAll('.mobile-tab').forEach(function(b) {
          b.classList.toggle('active', b === btn);
        });
        if (typeof haptic === 'function') haptic(10);
      };
    });
    // Swipe down on panel header to close
    var _guideEl = document.querySelector('.lab-guide');
    if (_guideEl) {
      var _panelStartY = 0, _panelStarted = false;
      _guideEl.addEventListener('touchstart', function(e) {
        if (!document.body.classList.contains('panel-open')) return;
        if (e.target.closest('.sp-header')) {
          _panelStartY = e.touches[0].clientY; _panelStarted = true;
        }
      }, {passive: true});
      _guideEl.addEventListener('touchmove', function(e) {
        if (!_panelStarted || !_panelStartY) return;
        var dy = e.touches[0].clientY - _panelStartY;
        if (dy > 50) { closeStudioPanel(); _panelStartY = 0; _panelStarted = false; }
      }, {passive: true});
      _guideEl.addEventListener('touchend', function() { _panelStartY = 0; _panelStarted = false; }, {passive: true});
    }

  }

  function applyOrientationState() {
    if (!isMobileViewport()) {
      document.body.classList.remove('studio-mode', 'panel-open');
      document.body.removeAttribute('data-studio-panel');
      return;
    }
    if (isLandscapeViewport()) {
      var rp = document.getElementById('rotatePrompt');
      var wasWaiting = rp && rp.classList.contains('show') && rp.getAttribute('data-state') === 'waiting';
      if (wasWaiting) {
        setRotateState('detected');
        if (window.LabSound && window.LabSound.achievement) {
          try { window.LabSound.achievement(); } catch(e) {}
        }
        setTimeout(function() { hideRotatePrompt(); }, 700);
      } else {
        hideRotatePrompt();
      }
      if (!document.body.classList.contains('studio-mode')) enterStudio();
    } else {
      exitStudio();
      if (!isRotateDismissed()) {
        var rp2 = document.getElementById('rotatePrompt');
        if (!rp2 || !rp2.classList.contains('show')) {
          showRotatePrompt();
        }
      }
    }
  }

  function showRotatePrompt() {
    var el = document.getElementById('rotatePrompt');
    if (el) {
      el.setAttribute('data-state', 'ask');
      el.classList.add('show');
    }
  }
  function hideRotatePrompt() {
    var el = document.getElementById('rotatePrompt');
    if (el) el.classList.remove('show');
  }

  function enterStudio() {
    document.body.classList.add('studio-mode');
    updateStudioUI();
    if (state.exp && state.stepIndex < state.exp.steps.length) {
      var sp = state.exp.steps[state.stepIndex];
      setTimeout(function() {
        if (typeof scrollToTerminal === 'function') scrollToTerminal(sp.to, true);
      }, 450);
    }
    if (typeof haptic === 'function') haptic([25, 30, 25]);
  }

  function exitStudio() {
    document.body.classList.remove('studio-mode', 'panel-open');
    document.body.removeAttribute('data-studio-panel');
    _studioPanel = null;
    var guide = document.querySelector('.lab-guide');
    if (guide) {
      var h = guide.querySelector('.sp-header');
      if (h) h.remove();
    }
    document.querySelectorAll('.studio-tab').forEach(function(b) { b.classList.remove('active'); });
  }

  function updateStudioUI() {
    var exp = state.exp;
    if (!exp) return;
    var numEl = document.getElementById('studioStepNum');
    var textEl = document.getElementById('studioStepText');
    if (!numEl) return;
    if (state.stepIndex >= exp.steps.length) {
      numEl.textContent = '✓';
      if (textEl) textEl.textContent = 'الدائرة مكتملة — شاهد الموجة';
    } else {
      var step = exp.steps[state.stepIndex];
      numEl.textContent = (state.stepIndex + 1) + '/' + exp.steps.length;
      if (textEl) textEl.textContent = step ? step.desc : '';
    }
  }

  function openStudioPanel(panel) {
    _studioPanel = panel;
    document.body.classList.add('panel-open');
    document.body.dataset.studioPanel = panel;
    var guide = document.querySelector('.lab-guide');
    if (guide) {
      var existing = guide.querySelector('.sp-header');
      if (existing) existing.remove();
      var titles = { steps: '📋 الخطوات', data: '📊 القراءات', controls: '⚙️ التحكم' };
      var h = document.createElement('div');
      h.className = 'sp-header';
      h.innerHTML = '<span>' + (titles[panel] || '') + '</span>';
      var closeBtn = document.createElement('button');
      closeBtn.className = 'sp-close';
      closeBtn.setAttribute('aria-label', 'إغلاق');
      closeBtn.textContent = '✕';
      closeBtn.onclick = closeStudioPanel;
      h.appendChild(closeBtn);
      guide.insertBefore(h, guide.firstChild);
    }
    document.querySelectorAll('.studio-tab').forEach(function(b) {
      b.classList.toggle('active', b.dataset.panel === panel);
    });
  }

  function closeStudioPanel() {
    _studioPanel = null;
    document.body.classList.remove('panel-open');
    document.body.removeAttribute('data-studio-panel');
    var guide = document.querySelector('.lab-guide');
    if (guide) {
      var h = guide.querySelector('.sp-header');
      if (h) h.remove();
    }
    document.querySelectorAll('.studio-tab').forEach(function(b) { b.classList.remove('active'); });
  }

  
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && document.body.classList.contains('studio-mode')) {
      exitStudio();
    }
  });

  setTimeout(setupMobileStudio, 100);

})();
