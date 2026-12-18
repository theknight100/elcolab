document.addEventListener('DOMContentLoaded', async () => {
  if (document.body.dataset.page !== 'home') return;

  const stage = document.getElementById('carouselStage');
  const flashcardSection = document.getElementById('flashcardSection');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  let devices = [];
  try {
    const res = await fetch('data/devices.json');
    devices = await res.json();
  } catch (e) {
    stage.innerHTML = '<div style="color:#fff;text-align:center">خطأ في تحميل البيانات</div>';
    return;
  }

  let currentIndex = 0;
  let cards = [];

  function initCarousel() {
    stage.innerHTML = '';
    cards = [];

    devices.forEach((d, i) => {
      const card = document.createElement('div');
      card.className = 'carousel-card hidden';
      const img = d.image ? `<img src="${d.image}" alt="${d.name}" loading="lazy">` : `<div style="font-size:40px">${d.icon||'🔧'}</div>`;
      card.innerHTML = `${img}<h3>${d.name}</h3>`;
      
      card.onclick = () => {
        if (i !== currentIndex) { updateIndex(i); return; }
        const id = devices[i].id;
        if (typeof window.openDevice === 'function') window.openDevice(id);
        else location.href = 'device.html?id=' + encodeURIComponent(id);
      };

      stage.appendChild(card);
      cards.push(card);
    });

    prevBtn.onclick = () => updateIndex((currentIndex - 1 + devices.length) % devices.length);
    nextBtn.onclick = () => updateIndex((currentIndex + 1) % devices.length);

    // دعم اللمس
    let touchStartX = 0;
    stage.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; }, {passive: true});
    stage.addEventListener('touchend', e => {
      const touchEndX = e.changedTouches[0].screenX;
      if (touchStartX - touchEndX > 50) updateIndex((currentIndex + 1) % devices.length);
      else if (touchEndX - touchStartX > 50) updateIndex((currentIndex - 1 + devices.length) % devices.length);
    }, {passive: true});

    // دعم الماوس 3D (فقط للبطاقة النشطة)
    stage.addEventListener('mousemove', e => {
      const activeCard = cards[currentIndex];
      if (!activeCard) return;
      
      const rect = activeCard.getBoundingClientRect();
      const x = e.clientX - rect.left; 
      const y = e.clientY - rect.top;
      
      // حساب زاوية الميل (بحد أقصى 15 درجة)
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -15; 
      const rotateY = ((x - centerX) / centerX) * 15;

      activeCard.style.transform = `translate3d(0, 0, 0) scale(1.15) perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    stage.addEventListener('mouseleave', () => {
      const activeCard = cards[currentIndex];
      if (activeCard) {
        activeCard.style.transform = `translate3d(0, 0, 0) scale(1.15)`;
      }
    });

    updateIndex(0);
  }

  function updateIndex(newIndex) {
    currentIndex = newIndex;
    const len = devices.length;

    cards.forEach((card, i) => {
      card.className = 'carousel-card';
      card.style.transform = ''; // إعادة تعيين تأثير 3D السابق

      if (i === currentIndex) card.classList.add('active');
      else if (i === (currentIndex - 1 + len) % len) card.classList.add('prev');
      else if (i === (currentIndex + 1) % len) card.classList.add('next');
      else card.classList.add('hidden');
    });

    renderFlashcards(devices[currentIndex]);
    const __btn = document.getElementById("testDeviceBtn");
    if (__btn) {
      __btn.href = "sim.html?id=" + devices[currentIndex].id;
      const __nameEl = document.getElementById("tdbDeviceName");
      if (__nameEl) __nameEl.textContent = devices[currentIndex].name;
    }
  }

  function renderFlashcards(device) {
    const faqs = [
      { q: "🤔 ما هو هذا الجهاز وما فائدته؟", a: device.why || "جهاز يستخدم في المختبر لقياس وتحليل الدوائر الكهربائية بدقة." },
      { q: "📍 أين يُستخدم؟", a: (device.where||[]).join(' <br>• ') || "في التجارب العملية واختبار الدوائر." },
      { q: "⚙️ كيف نستخدمه؟", a: (device.how||[]).map((h, i) => `${i+1}. ${h}`).join('<br>') || "يتم توصيله بمصدر الطاقة وضبط إعداداته حسب الحاجة." },
      { q: "🎓 كيف يفيدك كمهندس؟", a: device.engineer || "يمنحك القدرة على التشخيص الدقيق ويفرق بين العمل العشوائي والاحترافي." },
      { q: "⚠️ تحذيرات السلامة", a: device.safety || "يجب اتباع قواعد السلامة العامة وفصل الكهرباء قبل إجراء أي تعديل." }
    ];

    const modelInfo = device.variants && device.variants.length > 0 
      ? `الموديل: <b>${device.model}</b> (رقم الأصل: ${device.asset})`
      : `الموديل: <b>${device.model||'غير محدد'}</b>`;

    flashcardSection.innerHTML = `
      <div style="text-align:center; margin-bottom: 10px;">
        <p style="color:#BBD8B3; font-size:14px">${modelInfo}</p>
      </div>
      ${faqs.map(f => `
        <div class="flashcard" onclick="this.classList.toggle('open')">
          <div class="flashcard-header">
            <span>${f.q}</span>
            <span class="toggle-icon">+</span>
          </div>
          <div class="flashcard-content">${f.a}</div>
        </div>
      `).join('')}
    `;
  }

  initCarousel();
});
