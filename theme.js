(function () {
  'use strict';
  const getEl = (id) => document.getElementById(id);

  // --- Theme Logic ---
  const SUN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;

  const MOON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

  function renderThemeBtnContent(btn, isDark) {
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.innerHTML = `
      <span class="theme-toggle-icon">${isDark ? SUN_SVG : MOON_SVG}</span>
      <span class="theme-toggle-label">${isDark ? 'Light' : 'Dark'}</span>
    `;
  }

  function initTheme() {
    const savedTheme = localStorage.getItem('caffequino_theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark-mode');
    }

    const isStaffPortal = document.getElementById('login-view') || document.getElementById('dashboard-view');

    // Keep navigation hrefs functional

    // Add theme toggle to nav or bar-right across all pages
    const containers = document.querySelectorAll('nav, .bar-right');
    containers.forEach(container => {
      if (!container.querySelector('.theme-toggle-btn')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'theme-toggle-btn';
        const isDark = document.body.classList.contains('dark-mode');
        renderThemeBtnContent(btn, isDark);

        btn.addEventListener('click', () => {
          document.body.classList.toggle('dark-mode');
          const darkActive = document.body.classList.contains('dark-mode');
          localStorage.setItem('caffequino_theme', darkActive ? 'dark' : 'light');
          document.querySelectorAll('.theme-toggle-btn').forEach(b => renderThemeBtnContent(b, darkActive));
        });
        container.appendChild(btn);
      }
    });
  }

  // --- Mobile Navigation (burger) ---
  // On phones the nav links wrap under the brand; a burger collapses them
  // behind one button that works with touch and keyboard and closes on tap.
  function initMobileNav() {
    const nav = document.querySelector('header nav');
    const headerContent = document.querySelector('header .header-content');
    if (!nav || !headerContent || getEl('nav-burger')) return;

    const burger = document.createElement('button');
    burger.type = 'button';
    burger.id = 'nav-burger';
    burger.className = 'nav-burger';
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-controls', 'site-nav');
    burger.setAttribute('aria-label', 'Open menu');
    burger.innerHTML = '<span class="nav-burger-line"></span><span class="nav-burger-line"></span><span class="nav-burger-line"></span>';
    headerContent.appendChild(burger);
    nav.id = 'site-nav';

    const setOpen = (open) => {
      headerContent.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    burger.addEventListener('click', () => {
      setOpen(!headerContent.classList.contains('nav-open'));
    });

    // Close after a link is tapped (delegate so it also covers theme toggle? no — links only)
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    // Close on Escape, return focus to burger
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && headerContent.classList.contains('nav-open')) {
        setOpen(false);
        burger.focus();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMobileNav();
  });
})();
