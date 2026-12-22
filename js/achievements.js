(function(){
  'use strict';
  var ACH_KEY='lab-achievements', STREAK_KEY='lab-streak', VISIT_KEY='lab-devices-visited', SOUND_KEY='lab-sound';

  /* ── Sound via Web Audio ── */
  var audioCtx=null;
  function getCtx(){
    if(!audioCtx){ try{ audioCtx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } }
    if(audioCtx.state==='suspended') audioCtx.resume();
    return audioCtx;
  }
  function beep(freq,dur,type,vol){
    if(localStorage.getItem(SOUND_KEY)==='off') return;
    var c=getCtx(); if(!c) return;
    try{
      var osc=c.createOscillator(), g=c.createGain();
      osc.type=type||'sine'; osc.frequency.value=freq;
      g.gain.setValueAtTime(0,c.currentTime);
      g.gain.linearRampToValueAtTime(vol||0.12,c.currentTime+0.01);
      g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+(dur||0.1));
      osc.connect(g); g.connect(c.destination);
      osc.start(); osc.stop(c.currentTime+(dur||0.1)+0.02);
    }catch(e){}
  }
  var Sound={
    connect:function(){ beep(880,0.08,'sine',0.10); },
    error:function(){ beep(160,0.16,'square',0.08); },
    click:function(){ beep(1100,0.03,'sine',0.05); },
    success:function(){ beep(660,0.08,'sine',0.12); setTimeout(function(){ beep(880,0.15,'sine',0.12); },80); },
    achievement:function(){
      beep(523,0.10,'sine',0.14);
      setTimeout(function(){ beep(659,0.10,'sine',0.14); },100);
      setTimeout(function(){ beep(784,0.20,'sine',0.14); },200);
    },
    toggle:function(){ var cur=localStorage.getItem(SOUND_KEY)==='off'?'on':'off'; localStorage.setItem(SOUND_KEY,cur); return cur==='on'; },
    isEnabled:function(){ return localStorage.getItem(SOUND_KEY)!=='off'; }
  };

  /* ── Badges ── */
  var BADGES=[
    {id:'first-wire',icon:'⚡',title:'أول خطوة',desc:'وصّلت أول سلك في المختبر',color:'#fbbf24'},
    {id:'half-wave',icon:'🔌',title:'متمكّن من التوصيل',desc:'أكملت تجربة نصف الموجة',color:'#4ade80'},
    {id:'full-wave',icon:'🌊',title:'مدير الموجة',desc:'أكملت تجربة موجة كاملة',color:'#38bdf8'},
    {id:'bridge',icon:'🌉',title:'مهندس القنطرة',desc:'أكملت تجربة القنطرة',color:'#a78bfa'},
    {id:'all-experiments',icon:'🏆',title:'مختبر متكامل',desc:'أكملت التجارب الثلاث',color:'#f472b6'},
    {id:'explorer',icon:'🎯',title:'مستكشف الأجهزة',desc:'زرت 5 أجهزة مختلفة',color:'#fb923c'},
    {id:'quiz-master',icon:'🧪',title:'فهم عميق',desc:'نتيجة 100% في اختبار جهاز',color:'#22c55e'},
    {id:'safety-aware',icon:'🛡️',title:'واعي بالسلامة',desc:'أكملت سيناريو سلامة',color:'#0ea5e9'},
    {id:'streak-3',icon:'🔥',title:'طالب مثابر',desc:'3 أيام متتالية',color:'#ef4444'},
    {id:'streak-7',icon:'📅',title:'أسبوع كامل',desc:'7 أيام متتالية',color:'#f59e0b'},
    {id:'xp-500',icon:'⚡',title:'مهندس',desc:'500 نقطة خبرة',color:'#facc15'},
    {id:'xp-1000',icon:'⭐',title:'عبقري',desc:'1000 نقطة خبرة',color:'#fde047'},
    {id:'lab-champion',icon:'🏅',title:'بطل المختبر',desc:'جميع الإنجازات الأخرى',color:'#fbbf24'}
  ];
  function getAch(){ try{ return JSON.parse(localStorage.getItem(ACH_KEY)||'{}'); }catch(e){ return {}; } }
  function saveAch(a){ try{ localStorage.setItem(ACH_KEY,JSON.stringify(a)); }catch(e){} }
  function unlock(id){
    var a=getAch();
    if(a[id]) return false;
    a[id]=Date.now(); saveAch(a);
    Sound.achievement();
    return true;
  }
  function isUnlocked(id){ return !!getAch()[id]; }
  function getTotalXP(){
    var xp=0;
    try{ xp+=(parseInt(localStorage.getItem('lab-xp')||'0',10)||0)+(parseInt(localStorage.getItem('lab-hw-xp')||'0',10)||0); }catch(e){}
    return xp;
  }
  function checkAll(){
    var xp=getTotalXP();
    if(xp>=500) unlock('xp-500');
    if(xp>=1000) unlock('xp-1000');
    var a=getAch(), total=BADGES.length-1, done=0;
    BADGES.forEach(function(b){ if(b.id!=='lab-champion'&&a[b.id]) done++; });
    if(done>=total) unlock('lab-champion');
  }
  function updateStreak(){
    var today=new Date().toISOString().slice(0,10);
    try{
      var s=JSON.parse(localStorage.getItem(STREAK_KEY)||'{"count":0,"last":""}');
      if(s.last===today) return s.count;
      var yest=new Date(Date.now()-86400000).toISOString().slice(0,10);
      if(s.last===yest) s.count++; else s.count=1;
      s.last=today; localStorage.setItem(STREAK_KEY,JSON.stringify(s));
      if(s.count>=3) unlock('streak-3');
      if(s.count>=7) unlock('streak-7');
      return s.count;
    }catch(e){ return 1; }
  }
  function getStreak(){ try{ return JSON.parse(localStorage.getItem(STREAK_KEY)||'{"count":0}').count||0; }catch(e){ return 0; } }
  function markDeviceVisited(id){
    try{
      var v=JSON.parse(localStorage.getItem(VISIT_KEY)||'[]');
      if(v.indexOf(id)===-1){ v.push(id); localStorage.setItem(VISIT_KEY,JSON.stringify(v)); }
      if(v.length>=5) unlock('explorer');
      return v;
    }catch(e){ return []; }
  }
  function getVisited(){ try{ return JSON.parse(localStorage.getItem(VISIT_KEY)||'[]'); }catch(e){ return []; } }

  window.LabSound=Sound;
  window.LabAchievements={
    BADGES:BADGES, unlock:unlock, checkAll:checkAll, isUnlocked:isUnlocked,
    getAch:getAch, getTotalXP:getTotalXP, updateStreak:updateStreak, getStreak:getStreak,
    markDeviceVisited:markDeviceVisited, getVisited:getVisited
  };

  function init(){ updateStreak(); checkAll(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
