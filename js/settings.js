document.addEventListener('DOMContentLoaded', () => {
  // 1. إضافة زر الإعدادات إلى الشريط العلوي
  const header = document.querySelector('.site-header');
  if (header && !document.getElementById('settingsBtn')) {
    const btn = document.createElement('button');
    btn.id = 'settingsBtn';
    btn.innerHTML = '⚙️';
    btn.className = 'settings-btn';
    btn.title = 'إعدادات المستخدم';
    header.appendChild(btn);

    // 2. بناء نافذة الإعدادات (Modal)
    const modal = document.createElement('div');
    modal.id = 'settingsModal';
    modal.className = 'settings-modal';
    modal.innerHTML = `
      <div class="settings-content">
        <h2>تخصيص الواجهة</h2>
        
        <div class="setting-group">
          <label>نوع الخط</label>
          <select id="prefFont">
            <option value="rubik">Rubik (افتراضي)</option>
            <option value="tajawal">Tajawal</option>
            <option value="cairo">Cairo</option>
            <option value="almarai">Almarai</option>
          </select>
        </div>

        <div class="setting-group">
          <label>حجم الخط</label>
          <select id="prefSize">
            <option value="14px">صغير</option>
            <option value="16px">متوسط (افتراضي)</option>
            <option value="18px">كبير</option>
            <option value="20px">ضخم</option>
          </select>
        </div>

        <div class="setting-group">
          <label>لوحة الألوان</label>
          <select id="prefPalette">
            <optgroup label="🎨 الكلاسيكية">
              <option value="neon">النيون الوردي (افتراضي)</option>
              <option value="purple">البنفسجي الملكي</option>
              <option value="vintage">الفينتاج الصناعي</option>
              <option value="light">الوضع النهاري</option>
            </optgroup>
            <optgroup label="✨ هادئة وفاخرة">
              <option value="royal-slate">👑 Royal Slate — كحلي ملكي هادئ</option>
              <option value="emerald-noir">🌿 Emerald Noir — زمردي داكن فاخر</option>
              <option value="warm-espresso">☕ Warm Espresso — قهوي نحاسي دافئ</option>
              <option value="porcelain-light">🏛️ Porcelain Light — بورسلين نهاري مريح</option>
            </optgroup>
          </select>
        </div>

        <button id="closeSettings" class="admin-btn primary" style="width:100%; margin-top:20px;">حفظ وإغلاق</button>
      </div>
    `;
    document.body.appendChild(modal);

    // 3. منطق التطبيق
    const prefFont = document.getElementById('prefFont');
    const prefSize = document.getElementById('prefSize');
    const prefPalette = document.getElementById('prefPalette');
    const modalEl = document.getElementById('settingsModal');

    // تحميل الإعدادات المحفوظة
    const savedFont = localStorage.getItem('ui-font') || 'rubik';
    const savedSize = localStorage.getItem('ui-size') || '16px';
    const savedPalette = localStorage.getItem('ui-palette') || 'neon';

    prefFont.value = savedFont;
    prefSize.value = savedSize;
    prefPalette.value = savedPalette;

    function applySettings() {
      document.documentElement.setAttribute('data-font', prefFont.value);
      document.documentElement.style.fontSize = prefSize.value;
      document.documentElement.setAttribute('data-palette', prefPalette.value);
    }

    applySettings();

    // فتح وإغلاق
    btn.onclick = () => modalEl.classList.add('show');
    document.getElementById('closeSettings').onclick = () => {
      modalEl.classList.remove('show');
      localStorage.setItem('ui-font', prefFont.value);
      localStorage.setItem('ui-size', prefSize.value);
      localStorage.setItem('ui-palette', prefPalette.value);
      applySettings();
    };

    // التطبيق المباشر عند التغيير
    prefFont.onchange = applySettings;
    prefSize.onchange = applySettings;
    prefPalette.onchange = applySettings;
  }
});
