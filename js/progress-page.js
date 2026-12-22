(function(){
  'use strict';
  var app=document.getElementById('progressApp'); if(!app) return;
  var A=window.LabAchievements; if(!A){ app.innerHTML='<p style="text-align:center;padding:40px">تحميل...</p>'; return; }
  var BADGES=A.BADGES, unlocked=A.getAch(), totalXP=A.getTotalXP(), streak=A.getStreak(), visited=A.getVisited();
  var unlockedCount=0;
  BADGES.forEach(function(b){ if(unlocked[b.id]) unlockedCount++; });
  var totalBadges=BADGES.length, pct=Math.round(unlockedCount/totalBadges*100);
  var level=Math.floor(totalXP/100)+1, xpInLevel=totalXP%100;
  var hwDone=false; try{ hwDone=parseInt(localStorage.getItem('lab-hw-xp')||'0',10)>=100; }catch(e){}
  var expCount=(hwDone?1:0)+(!!unlocked['full-wave']?1:0)+(!!unlocked['bridge']?1:0);
  var soundOn=window.LabSound&&window.LabSound.isEnabled();

  app.innerHTML=
    '<div class="progress-wrap">'+
      '<div class="pg-hero">'+
        '<div class="pg-hero-icon">🏆</div>'+
        '<h1>ملف الإنجاز</h1>'+
        '<p>رحلتك في مختبر الإلكترونيك — من أول سلك إلى بطل المختبر</p>'+
        '<div class="pg-level-row">'+
          '<div class="pg-level-badge"><div class="pg-level-num">'+level+'</div><div class="pg-level-lbl">المستوى</div></div>'+
          '<div class="pg-level-progress">'+
            '<div class="pg-xp-text"><b>'+totalXP+' XP</b><span>'+xpInLevel+'/100 للمستوى '+(level+1)+'</span></div>'+
            '<div class="pg-progress-bar"><div class="pg-progress-fill" style="width:'+xpInLevel+'%"></div></div>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="pg-stats">'+
        '<div class="pg-stat"><div class="pg-stat-icon">🔥</div><div class="pg-stat-val">'+streak+'</div><div class="pg-stat-lbl">أيام متتالية</div></div>'+
        '<div class="pg-stat"><div class="pg-stat-icon">🧪</div><div class="pg-stat-val">'+expCount+'/3</div><div class="pg-stat-lbl">تجارب مكتملة</div></div>'+
        '<div class="pg-stat"><div class="pg-stat-icon">🔍</div><div class="pg-stat-val">'+visited.length+'/5</div><div class="pg-stat-lbl">أجهزة مستكشفة</div></div>'+
        '<div class="pg-stat"><div class="pg-stat-icon">🏅</div><div class="pg-stat-val">'+unlockedCount+'/'+totalBadges+'</div><div class="pg-stat-lbl">إنجازات</div></div>'+
      '</div>'+
      '<div class="pg-progress-section">'+
        '<h2>التقدم العام</h2>'+
        '<div class="pg-progress-bar pg-progress-bar-lg"><div class="pg-progress-fill pg-progress-fill-gold" style="width:'+pct+'%"></div></div>'+
        '<div class="pg-progress-text">'+pct+'% من الإنجازات مفتوحة</div>'+
      '</div>'+
      '<div class="pg-badges">'+
        '<h2>🏆 الإنجازات</h2>'+
        '<div class="pg-badges-grid">'+
          BADGES.map(function(b){
            var isU=!!unlocked[b.id];
            return '<div class="pg-badge '+(isU?'unlocked':'locked')+'" style="--badge-color:'+b.color+'">'+
              '<div class="pg-badge-icon">'+(isU?b.icon:'🔒')+'</div>'+
              '<div class="pg-badge-title">'+b.title+'</div>'+
              '<div class="pg-badge-desc">'+b.desc+'</div>'+
              (isU?'<div class="pg-badge-date">✓ '+new Date(unlocked[b.id]).toLocaleDateString('ar')+'</div>':'')+
            '</div>';
          }).join('')+
        '</div>'+
      '</div>'+
      '<div class="pg-actions">'+
        '<button class="pg-btn" id="soundToggle">'+(soundOn?'🔊 الأصوات مفعّلة':'🔇 الأصوات مكتومة')+'</button>'+
        '<button class="pg-btn" id="resetProgress">🗑️ إعادة تعيين التقدم</button>'+
      '</div>'+
    '</div>';

  var st=document.getElementById('soundToggle');
  if(st) st.onclick=function(){ var on=window.LabSound.toggle(); this.textContent=on?'🔊 الأصوات مفعّلة':'🔇 الأصوات مكتومة'; if(on) window.LabSound.click(); };
  var rs=document.getElementById('resetProgress');
  if(rs) rs.onclick=function(){
    if(!confirm('هل تريد حقاً إعادة تعيين كل تقدمك؟ لا يمكن التراجع.')) return;
    try{ ['lab-achievements','lab-streak','lab-xp','lab-hw-xp','lab-devices-visited'].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}
    location.reload();
  };
})();
