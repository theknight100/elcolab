document.addEventListener('DOMContentLoaded', () => {
  // 1. Dropdown Menu
  const header = document.querySelector('.site-header');
  if (header) {
    const oldNav = header.querySelector('.nav-links');
    if (oldNav) oldNav.remove();

    const dropdownWrap = document.createElement('div');
    dropdownWrap.className = 'nav-dropdown-wrap';
    
    const path = window.location.pathname;
    const isHome = path.endsWith('index.html') || path.endsWith('/') || path === '';
    const isGuide = path.includes('guide');
    const isSafety = path.includes('safety');
  const isLab = path.includes('lab');
  const isProgress = path.includes('progress');
    const isProgress = path.includes('progress');
    const isAdmin = path.includes('admin');

    dropdownWrap.innerHTML = `
      <button class="menu-btn" id="menuBtn" aria-label="القائمة">☰</button>
      <div class="dropdown-menu" id="dropdownMenu">
        <a href="index.html" class="${isHome ? 'active' : ''}">🏠 الأجهزة</a>
        <a href="guide.html" class="${isGuide ? 'active' : ''}">📖 الدليل السريع</a>
        <a href="safety.html" class="${isSafety ? 'active' : ''}">🛡️ السلامة</a>
        <a href="lab.html" class="${isLab ? 'active' : ''}">🔬 تجارب المختبر</a>
        <a href="progress.html" class="${isProgress ? 'active' : ''}">🏆 إنجازاتي</a>
        <a href="admin.html" class="${isAdmin ? 'active' : ''}">⚙️ الإدارة</a>
      </div>
    `;
    header.appendChild(dropdownWrap);
    // Theme toggle button (dark/light)
    var __themeBtn = document.createElement('button');
    __themeBtn.id = 'themeToggleBtn';
    __themeBtn.className = 'theme-toggle-btn';
    __themeBtn.type = 'button';
    __themeBtn.setAttribute('aria-label', 'تبديل الثيم');
    header.appendChild(__themeBtn);

    function __getPalette(){ return document.documentElement.getAttribute('data-palette') || localStorage.getItem('ui-palette') || 'neon'; }
    function __updateThemeBtn(){
      var b = document.getElementById('themeToggleBtn');
      if (!b) return;
      var light = __getPalette() === 'light';
      b.textContent = light ? '🌙' : '☀️';
      b.title = light ? 'الوضع الليلي' : 'الوضع النهاري';
    }
    function __setPalette(pal){
      document.documentElement.setAttribute('data-palette', pal);
      localStorage.setItem('ui-palette', pal);
      __updateThemeBtn();
      var sel = document.getElementById('prefPalette');
      if (sel) sel.value = pal;
    }
    __themeBtn.addEventListener('click', function(){
      var cur = __getPalette();
      __setPalette(cur === 'light' ? 'neon' : 'light');
    });
    __updateThemeBtn();
    try {
      new MutationObserver(function(){ __updateThemeBtn(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette'] });
    } catch(e){}


    const menuBtn = document.getElementById('menuBtn');
    const dropdownMenu = document.getElementById('dropdownMenu');
    menuBtn.onclick = (e) => {
      e.stopPropagation();
      dropdownMenu.classList.toggle('show');
    };
    
    document.addEventListener('click', (e) => {
      if (!dropdownWrap.contains(e.target)) {
        dropdownMenu.classList.remove('show');
      }
    });
  }

  // 2. Bottom Navigation
  const bottomNav = document.createElement('nav');
  bottomNav.className = 'bottom-nav';
  
  const path = window.location.pathname;
  const isHome = path.endsWith('index.html') || path.endsWith('/') || path === '';
  const isGuide = path.includes('guide');
  const isSafety = path.includes('safety');
  const isLab = path.includes('lab');
  const isProgress = path.includes('progress');
  
  bottomNav.innerHTML = `
    <a href="index.html" class="${isHome ? 'active' : ''}">
      <span class="icon">🏠</span>
      <span class="text">الرئيسية</span>
    </a>
    <a href="guide.html" class="${isGuide ? 'active' : ''}">
      <span class="icon">📖</span>
      <span class="text">الدليل</span>
    </a>
    <a href="safety.html" class="${isSafety ? 'active' : ''}">
      <span class="icon">🛡️</span>
      <span class="text">السلامة</span>
    </a>
    <a href="lab.html" class="${isLab ? 'active' : ''}">
      <span class="icon">🔬</span>
      <span class="text">تجارب</span>
    </a>
    <a href="progress.html" class="${isProgress ? 'active' : ''}">
      <span class="icon">🏆</span>
      <span class="text">إنجازاتي</span>
    </a>
  `;
  document.body.appendChild(bottomNav);

  // 3. Footer
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="footer-content">
      <span>من قبل المهندس مصطفى طارق</span>
      <a href="https://www.instagram.com/_m9a3_/" target="_blank" rel="noopener" class="insta-link">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.917 3.917 0 0 0-1.417.923A3.927 3.927 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.916 3.916 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.926 3.926 0 0 0-.923-1.417A3.911 3.911 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0h.003zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.204.166 1.486.275.373.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.47 2.47 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.478 2.478 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233 0-2.136.008-2.388.046-3.231.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045v.002zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92zm-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217zm0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334z"/>
        </svg>
        _m9a3_
      </a>
    </div>
  `;
  document.body.appendChild(footer);
});
