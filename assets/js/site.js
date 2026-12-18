/**
 * St. Antony the Abbot Church, Elamthottam
 * Site interactivity: navigation, focus trapping, full bilingual EN/ML engine,
 * liturgy filters, dynamic feast dates, vicar search, video & gallery modals, TOC scroll-spy.
 */
(function () {
  'use strict';

  const ML_DICT = window.ELAMTHOTTAM_I18N_ML || {};
  const ORIG_TEXT = new WeakMap();
  const ORIG_HTML = new WeakMap();
  const ORIG_PLACEHOLDER = new WeakMap();
  let origPageTitle = document.title;

  function getLang() {
    return document.documentElement.getAttribute('lang') === 'ml' ? 'ml' : 'en';
  }

  function safeStorageGet(storeName, key) {
    try {
      return window[storeName].getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(storeName, key, val) {
    try {
      window[storeName].setItem(key, val);
    } catch {
      /* Ignore storage quota or privacy-mode errors */
    }
  }

  function safeStorageRemove(storeName, key) {
    try {
      window[storeName].removeItem(key);
    } catch {
      /* Ignore storage access errors */
    }
  }

  function padDay(n) {
    return String(n).padStart(2, '0');
  }

  function getLastSundayOfMonth(year, monthIndex) {
    const lastDay = new Date(year, monthIndex + 1, 0);
    return lastDay.getDate() - lastDay.getDay();
  }

  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  }

  function trapTabKey(e, container) {
    if (e.key !== 'Tab') return;
    const focusables = getFocusableElements(container);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function initHeaderAndScrollTop() {
    const header = document.getElementById('site-header');
    const backToTop = document.getElementById('back-to-top');
    let progressBar = document.querySelector('.scroll-progress');
    if (!progressBar && document.body) {
      progressBar = document.createElement('span');
      progressBar.className = 'scroll-progress';
      progressBar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progressBar);
    }

    function onScroll() {
      const y = window.scrollY || window.pageYOffset;
      if (header && !header.classList.contains('always-solid')) {
        header.classList.toggle('scrolled', y > 40);
      }
      if (backToTop) {
        backToTop.classList.toggle('visible', y > 420);
      }
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;
      document.documentElement.style.setProperty('--scroll-progress', progress.toFixed(4));
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  function initMobileDrawer() {
    const toggleBtn = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const closeBtn = document.getElementById('mobile-close');

    if (!toggleBtn || !drawer) return;

    function setOpen(open, restoreFocus = true) {
      drawer.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      toggleBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      if (open && closeBtn) {
        closeBtn.focus();
      } else if (!open && restoreFocus) {
        toggleBtn.focus();
      }
    }

    toggleBtn.addEventListener('click', () => setOpen(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));

    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) setOpen(false);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false, false));
    });

    document.addEventListener('keydown', (e) => {
      if (!drawer.classList.contains('open')) return;
      if (e.key === 'Escape') {
        setOpen(false);
      } else {
        trapTabKey(e, drawer);
      }
    });
  }

  function initDynamicDates() {
    const year = new Date().getFullYear();

    document.querySelectorAll('.current-year').forEach((el) => {
      el.textContent = String(year);
    });

    const sebastianEl = document.getElementById('sebastian-date');
    if (sebastianEl) {
      sebastianEl.textContent = padDay(getLastSundayOfMonth(year, 0));
    }

    const antonyEl = document.getElementById('antony-date');
    if (antonyEl) {
      antonyEl.textContent = padDay(getLastSundayOfMonth(year, 10));
    }
  }

  function updateTodayBadgeText(lang) {
    document.querySelectorAll('.today-badge').forEach((badge) => {
      badge.textContent = lang === 'ml' ? '\u0d07\u0d28\u0d4d\u0d28\u0d4d' : 'Today';
    });
  }

  function initTodayScheduleHighlight() {
    const cards = document.querySelectorAll('[data-schedule-day]');
    if (!cards.length) return;

    const dayIndex = new Date().getDay();
    let todayKey = 'weekday';
    if (dayIndex === 0) todayKey = 'sunday';
    else if (dayIndex === 3) todayKey = 'wednesday';
    else if (dayIndex === 4) todayKey = 'thursday';

    cards.forEach((card) => {
      if (card.getAttribute('data-schedule-day') === todayKey) {
        card.classList.add('is-today');
        const head = card.querySelector('.schedule-card-head > div');
        if (head && !head.querySelector('.today-badge')) {
          const badge = document.createElement('span');
          badge.className = 'today-badge';
          badge.textContent = getLang() === 'ml' ? '\u0d07\u0d28\u0d4d\u0d28\u0d4d' : 'Today';
          head.appendChild(badge);
        }
      }
    });
  }

  function initScheduleFilters() {
    const filterButtons = document.querySelectorAll('[data-schedule-filter]');
    const scheduleCards = document.querySelectorAll('[data-schedule-day]');
    if (!filterButtons.length || !scheduleCards.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-schedule-filter');

        filterButtons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });

        let visibleIdx = 0;
        scheduleCards.forEach((card) => {
          const day = card.getAttribute('data-schedule-day');
          const visible = filter === 'all' || day === filter;
          card.classList.toggle('hidden', !visible);
          card.classList.remove('is-filter-entering');
          if (visible) {
            void card.offsetWidth;
            card.style.setProperty('--stagger-delay', Math.min(visibleIdx * 55, 280) + 'ms');
            card.classList.add('is-filter-entering');
            visibleIdx += 1;
          }
        });
      });
    });
  }

  let refreshVicarCount = null;
  let refreshNewsFeed = null;
  let refreshNewsComposer = null;

  function pickNewsText(val, lang) {
    if (!val) return '';
    if (typeof val === 'string') return val;
    return val[lang] || val.en || val.ml || '';
  }

  function formatNewsDate(item, lang) {
    if (item.date) {
      const m = String(item.date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        const yr = Number(m[1]);
        const mo = Number(m[2]);
        const dy = Number(m[3]);
        const parsed = new Date(yr, mo - 1, dy);
        if (
          !Number.isNaN(parsed.getTime()) &&
          parsed.getFullYear() === yr &&
          parsed.getMonth() === mo - 1 &&
          parsed.getDate() === dy
        ) {
          return new Intl.DateTimeFormat(lang === 'ml' ? 'ml-IN' : 'en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }).format(parsed);
        }
      }
      return String(item.date);
    }
    return pickNewsText(item.dateLabel, lang);
  }

  function isSafeNewsUrl(url) {
    return (
      typeof url === 'string' &&
      /^(https?:\/\/|mailto:|tel:|#|\/?[a-zA-Z0-9_./-]+\.html(?:[?#].*)?$)/.test(url.trim())
    );
  }

  function normalizeNewsImageUrl(rawUrl) {
    const firstEntry = String(rawUrl || '')
      .split(/\s*[\r\n]+\s*|\s*,\s*(?=https?:\/\/|\/)/)[0]
      .trim();
    if (!firstEntry) return '';

    const driveMatch =
      firstEntry.match(/^https?:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
      firstEntry.match(/^https?:\/\/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i);
    if (driveMatch && driveMatch[1]) {
      return 'https://lh3.googleusercontent.com/d/' + driveMatch[1];
    }

    if (
      /^https?:\/\/\S+$/i.test(firstEntry) ||
      /^\/?[a-zA-Z0-9_./-]+\.(?:png|jpe?g|webp|gif|avif|svg)(?:\?\S*)?$/i.test(firstEntry)
    ) {
      return firstEntry;
    }
    return '';
  }

  let newsPhotoModalTrigger = null;

  function openNewsPhotoModal(src, titleText, triggerEl) {
    let modal = document.getElementById('news-photo-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'news-photo-modal';
      modal.className = 'modal-backdrop';
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'news-photo-modal-title');

      const box = document.createElement('div');
      box.className = 'modal-box';

      const head = document.createElement('div');
      head.className = 'modal-head';

      const titleH3 = document.createElement('h3');
      titleH3.id = 'news-photo-modal-title';
      head.appendChild(titleH3);

      const closeBtn = document.createElement('button');
      closeBtn.id = 'news-photo-modal-close';
      closeBtn.className = 'modal-close';
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', 'Close photo preview');
      const closeIcon = document.createElement('i');
      closeIcon.className = 'bi bi-x-lg';
      closeBtn.appendChild(closeIcon);
      head.appendChild(closeBtn);

      const body = document.createElement('div');
      body.className = 'news-lightbox-body';
      const fullImg = document.createElement('img');
      fullImg.id = 'news-photo-modal-img';
      fullImg.alt = '';
      body.appendChild(fullImg);

      box.appendChild(head);
      box.appendChild(body);
      modal.appendChild(box);
      document.body.appendChild(modal);

      function closeModal() {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        fullImg.src = '';
        document.body.style.overflow = '';
        if (newsPhotoModalTrigger && typeof newsPhotoModalTrigger.focus === 'function') {
          newsPhotoModalTrigger.focus();
        }
      }

      closeBtn.addEventListener('click', closeModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
      document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('open')) return;
        if (e.key === 'Escape') closeModal();
        else trapTabKey(e, modal);
      });
    }

    newsPhotoModalTrigger = triggerEl || null;
    const modalImg = document.getElementById('news-photo-modal-img');
    const modalTitle = document.getElementById('news-photo-modal-title');
    const modalClose = document.getElementById('news-photo-modal-close');
    if (modalTitle) modalTitle.textContent = titleText || 'Parish Announcement Photo';
    if (modalImg) {
      modalImg.src = src;
      modalImg.alt = titleText || 'Parish Announcement Photo';
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
  }

  function createNewsMediaElement(rawImageUrl, titleText, className) {
    const imgSrc = normalizeNewsImageUrl(rawImageUrl);
    if (!imgSrc) return null;

    const wrap = document.createElement('div');
    wrap.className = className;

    const bgImg = document.createElement('img');
    bgImg.className = 'news-media-backdrop';
    bgImg.src = imgSrc;
    bgImg.alt = '';
    bgImg.setAttribute('aria-hidden', 'true');
    bgImg.loading = 'lazy';
    bgImg.decoding = 'async';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'news-media-trigger';
    btn.setAttribute('aria-label', 'View full photo: ' + (titleText || 'Announcement'));

    const img = document.createElement('img');
    img.className = 'news-media-fg';
    img.src = imgSrc;
    img.alt = titleText || 'Parish announcement photo';
    img.loading = 'lazy';
    img.decoding = 'async';

    const zoomBadge = document.createElement('span');
    zoomBadge.className = 'news-zoom-hint';
    zoomBadge.setAttribute('aria-hidden', 'true');
    const zoomIcon = document.createElement('i');
    zoomIcon.className = 'bi bi-arrows-fullscreen';
    zoomBadge.appendChild(zoomIcon);

    let triedThumbnailFallback = false;
    const driveMatch = imgSrc.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);

    img.addEventListener('error', () => {
      if (driveMatch && driveMatch[1] && !triedThumbnailFallback) {
        triedThumbnailFallback = true;
        const thumbUrl = 'https://drive.google.com/thumbnail?id=' + driveMatch[1] + '&sz=w1600';
        img.src = thumbUrl;
        bgImg.src = thumbUrl;
        return;
      }
      if (wrap.parentNode) wrap.remove();
    });

    btn.addEventListener('click', () => {
      openNewsPhotoModal(img.currentSrc || img.src, titleText, btn);
    });

    btn.appendChild(img);
    wrap.appendChild(bgImg);
    wrap.appendChild(btn);
    wrap.appendChild(zoomBadge);
    return wrap;
  }

  function buildNewsCardElement(item, lang, isMl) {
    const card = document.createElement('article');
    card.className = 'news-card' + (item.pinned ? ' is-pinned' : '');
    if (item.categoryKey) {
      card.setAttribute('data-news-category', item.categoryKey);
    }

    const layout = document.createElement('div');
    layout.className = 'news-card-layout';

    const cardMedia = createNewsMediaElement(
      item.image || item.imageUrl || '',
      pickNewsText(item.title, lang),
      'news-card-media'
    );
    if (cardMedia) {
      layout.appendChild(cardMedia);
    }

    const content = document.createElement('div');
    content.className = 'news-card-content';

    const meta = document.createElement('div');
    meta.className = 'news-card-meta';

    const catTag = document.createElement('span');
    catTag.className = 'feast-tag';
    catTag.textContent = pickNewsText(item.category, lang);
    meta.appendChild(catTag);

    const dateGroup = document.createElement('div');
    dateGroup.className = 'news-date-group';

    if (item.pinned) {
      const pinBadge = document.createElement('span');
      pinBadge.className = 'news-pin-badge';
      pinBadge.textContent = isMl ? '\u0d2a\u0d4d\u0d30\u0d27\u0d3e\u0d28\u0d02' : 'Pinned';
      dateGroup.appendChild(pinBadge);
    }

    const dateText = formatNewsDate(item, lang);
    if (dateText) {
      const dateEl = document.createElement('span');
      dateEl.className = 'news-date';
      dateEl.textContent = dateText;
      dateGroup.appendChild(dateEl);
    }

    meta.appendChild(dateGroup);
    content.appendChild(meta);

    const titleEl = document.createElement('h3');
    titleEl.textContent = pickNewsText(item.title, lang);
    content.appendChild(titleEl);

    const summaryEl = document.createElement('p');
    summaryEl.textContent = pickNewsText(item.summary, lang);
    content.appendChild(summaryEl);

    if (item.link && isSafeNewsUrl(item.link)) {
      const trimmedUrl = item.link.trim();
      const isExternal = /^https?:\/\//i.test(trimmedUrl);
      const footer = document.createElement('div');
      footer.className = 'news-card-footer';

      const link = document.createElement('a');
      link.className = 'news-link';
      link.href = trimmedUrl;
      if (isExternal) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }

      const labelSpan = document.createElement('span');
      labelSpan.textContent =
        pickNewsText(item.linkLabel, lang) ||
        (isMl
          ? '\u0d15\u0d42\u0d1f\u0d41\u0d24\u0d7d \u0d35\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15'
          : 'Read More');
      link.appendChild(labelSpan);

      const icon = document.createElement('i');
      icon.className = isExternal ? 'bi bi-box-arrow-up-right' : 'bi bi-arrow-right';
      link.appendChild(icon);

      footer.appendChild(link);
      content.appendChild(footer);
    }

    layout.appendChild(content);
    card.appendChild(layout);

    return card;
  }

  function initVicarSearch() {
    const input = document.getElementById('vicar-search');
    const items = document.querySelectorAll('.vicar-timeline-item');
    const countEl = document.getElementById('vicar-count');
    const emptyEl = document.getElementById('vicar-empty-state');
    const clearBtn = document.getElementById('vicar-clear-search');
    if (!input || !items.length) return;

    items.forEach((item) => {
      if (!item.hasAttribute('data-en-search')) {
        item.setAttribute('data-en-search', item.textContent.toLowerCase());
      }
    });

    function updateFilter() {
      const q = input.value.trim().toLowerCase();
      let shown = 0;

      items.forEach((item) => {
        const currentText = item.textContent.toLowerCase();
        const enText = item.getAttribute('data-en-search') || '';
        const match = !q || currentText.includes(q) || enText.includes(q);
        item.classList.toggle('hidden', !match);
        if (match) shown += 1;
      });

      if (emptyEl) {
        emptyEl.hidden = shown > 0;
      }

      if (countEl) {
        countEl.textContent =
          getLang() === 'ml'
            ? `${items.length} \u0d2e\u0d41\u0d7b \u0d35\u0d3f\u0d15\u0d3e\u0d30\u0d3f\u0d2e\u0d3e\u0d30\u0d3f\u0d7d ${shown} \u0d2a\u0d47\u0d7c`
            : `${shown} of ${items.length} former vicars`;
      }
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        updateFilter();
        input.focus();
      });
    }

    refreshVicarCount = updateFilter;
    input.addEventListener('input', updateFilter);
    updateFilter();
  }

  function initLanguageToggle() {
    const buttons = document.querySelectorAll('[data-lang-toggle]');
    if (!buttons.length) return;

    origPageTitle = document.title;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      ORIG_TEXT.set(el, el.textContent);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      ORIG_HTML.set(el, el.innerHTML);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      ORIG_PLACEHOLDER.set(el, el.getAttribute('placeholder') || '');
    });

    function applyLang(lang) {
      const isMl = lang === 'ml';
      document.documentElement.setAttribute('lang', lang);

      const titleKey = document.documentElement.getAttribute('data-page-title-key');
      if (isMl && titleKey && ML_DICT[titleKey]) {
        document.title = ML_DICT[titleKey];
      } else {
        document.title = origPageTitle;
      }

      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        if (isMl && ML_DICT[key]) {
          el.textContent = ML_DICT[key];
        } else if (ORIG_TEXT.has(el)) {
          el.textContent = ORIG_TEXT.get(el);
        }
      });

      document.querySelectorAll('[data-i18n-html]').forEach((el) => {
        const key = el.getAttribute('data-i18n-html');
        if (isMl && ML_DICT[key]) {
          el.innerHTML = ML_DICT[key];
        } else if (ORIG_HTML.has(el)) {
          el.innerHTML = ORIG_HTML.get(el);
        }
      });

      document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (isMl && ML_DICT[key]) {
          el.setAttribute('placeholder', ML_DICT[key]);
        } else if (ORIG_PLACEHOLDER.has(el)) {
          el.setAttribute('placeholder', ORIG_PLACEHOLDER.get(el));
        }
      });

      buttons.forEach((btn) => {
        btn.textContent = isMl ? 'EN' : '\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02';
        btn.setAttribute(
          'aria-label',
          isMl ? 'Switch language to English' : 'Switch language to Malayalam'
        );
        btn.setAttribute('aria-pressed', String(isMl));
      });

      initDynamicDates();
      updateTodayBadgeText(lang);
      if (typeof refreshVicarCount === 'function') {
        refreshVicarCount();
      }
      if (typeof refreshNewsFeed === 'function') {
        refreshNewsFeed();
      }
      if (typeof refreshNewsComposer === 'function') {
        refreshNewsComposer();
      }
    }

    const saved = safeStorageGet('localStorage', 'elamthottam_lang') || 'en';
    applyLang(saved);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = getLang() === 'ml' ? 'en' : 'ml';
        safeStorageSet('localStorage', 'elamthottam_lang', next);
        applyLang(next);
      });
    });
  }

  function initVideoModal() {
    const modal = document.getElementById('video-modal');
    const frame = document.getElementById('video-modal-frame');
    const titleEl = document.getElementById('video-modal-title');
    const closeBtn = document.getElementById('video-modal-close');
    const triggers = document.querySelectorAll('[data-video-embed]');

    if (!modal || !frame || !triggers.length) return;
    let lastTrigger = null;

    function openModal(btn) {
      lastTrigger = btn || null;
      const url = btn.getAttribute('data-video-embed');
      const key = btn.getAttribute('data-i18n-video-title');
      const fallback = btn.getAttribute('data-video-title') || 'Parish Video';
      if (titleEl) {
        titleEl.textContent = getLang() === 'ml' && key && ML_DICT[key] ? ML_DICT[key] : fallback;
      }
      frame.src = url;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      frame.src = '';
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    triggers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') {
        closeModal();
      } else {
        trapTabKey(e, modal);
      }
    });
  }

  function initGalleryModal() {
    const modal = document.getElementById('gallery-modal');
    const imgEl = document.getElementById('gallery-modal-img');
    const titleEl = document.getElementById('gallery-modal-title');
    const captionEl = document.getElementById('gallery-modal-caption');
    const closeBtn = document.getElementById('gallery-modal-close');
    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');
    const items = Array.from(document.querySelectorAll('[data-gallery-src]'));

    if (!modal || !imgEl || !items.length) return;
    let currentIndex = 0;
    let lastTrigger = null;

    function renderItem(idx) {
      currentIndex = (idx + items.length) % items.length;
      const item = items[currentIndex];
      const isMl = getLang() === 'ml';
      const tKey = item.getAttribute('data-i18n-gallery-title');
      const cKey = item.getAttribute('data-i18n-gallery-caption');
      const titleText = isMl && tKey && ML_DICT[tKey] ? ML_DICT[tKey] : item.getAttribute('data-gallery-title') || '';
      const capText = isMl && cKey && ML_DICT[cKey] ? ML_DICT[cKey] : item.getAttribute('data-gallery-caption') || '';

      imgEl.src = item.getAttribute('data-gallery-src');
      imgEl.alt = titleText;
      if (titleEl) titleEl.textContent = titleText || 'Parish Gallery';
      if (captionEl) captionEl.textContent = capText;
    }

    function openGallery(idx, triggerEl) {
      lastTrigger = triggerEl || null;
      renderItem(idx);
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeGallery() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      imgEl.src = '';
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    items.forEach((btn, idx) => {
      btn.addEventListener('click', () => openGallery(idx, btn));
    });

    if (prevBtn) prevBtn.addEventListener('click', () => renderItem(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => renderItem(currentIndex + 1));
    if (closeBtn) closeBtn.addEventListener('click', closeGallery);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeGallery();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeGallery();
      else if (e.key === 'ArrowLeft') renderItem(currentIndex - 1);
      else if (e.key === 'ArrowRight') renderItem(currentIndex + 1);
      else trapTabKey(e, modal);
    });
  }

  function initNewsFeed() {
    const grid = document.getElementById('news-grid');
    const filterButtons = document.querySelectorAll('[data-news-filter]');
    if (!grid) return;

    let activeFilter = 'all';
    let loadedItems = null;
    let popupItems = [];
    let popupIndex = 0;

    const popupEl = document.getElementById('news-popup');
    const popupLauncher = document.getElementById('news-popup-launcher');
    const popupLauncherCount = document.getElementById('news-popup-launcher-count');
    const popupBodyEl = document.getElementById('news-popup-body');
    const popupFootEl = document.getElementById('news-popup-foot');
    const popupPrevBtn = document.getElementById('news-popup-prev');
    const popupNextBtn = document.getElementById('news-popup-next');
    const popupCountEl = document.getElementById('news-popup-count');
    const popupCloseBtn = document.getElementById('news-popup-close');

    function renderNewsPopup() {
      if (!popupEl || !popupBodyEl || !popupItems.length) return;
      const lang = getLang();
      const isMl = lang === 'ml';
      popupIndex = ((popupIndex % popupItems.length) + popupItems.length) % popupItems.length;
      const item = popupItems[popupIndex];

      popupBodyEl.textContent = '';
      const popupMedia = createNewsMediaElement(
        item.image || item.imageUrl || '',
        pickNewsText(item.title, lang),
        'news-popup-media'
      );
      if (popupMedia) {
        popupBodyEl.appendChild(popupMedia);
      }

      const textWrap = document.createElement('div');
      textWrap.className = 'news-popup-text';

      const dateStr = formatNewsDate(item, lang);
      const catStr = pickNewsText(item.category, lang);
      const metaStr = [catStr, dateStr].filter(Boolean).join(' \u2022 ');
      if (metaStr) {
        const metaEl = document.createElement('div');
        metaEl.className = 'news-popup-meta';
        metaEl.textContent = metaStr;
        textWrap.appendChild(metaEl);
      }

      const h4 = document.createElement('h4');
      h4.className = 'news-popup-title';
      h4.textContent = pickNewsText(item.title, lang);
      textWrap.appendChild(h4);

      const p = document.createElement('p');
      p.className = 'news-popup-desc';
      p.textContent = pickNewsText(item.summary, lang);
      textWrap.appendChild(p);

      popupBodyEl.appendChild(textWrap);

      if (popupFootEl) {
        popupFootEl.textContent = '';
        const leftUrl = item.link && isSafeNewsUrl(item.link) ? item.link.trim() : '#news';
        const isExt = /^https?:\/\//i.test(leftUrl);
        const primaryA = document.createElement('a');
        primaryA.href = leftUrl;
        if (isExt) {
          primaryA.target = '_blank';
          primaryA.rel = 'noopener noreferrer';
        }
        const primarySpan = document.createElement('span');
        primarySpan.textContent =
          (item.link && isSafeNewsUrl(item.link) && pickNewsText(item.linkLabel, lang)) ||
          (isMl ? '\u0d15\u0d42\u0d1f\u0d41\u0d24\u0d7d \u0d15\u0d3e\u0d23\u0d41\u0d15' : 'Read Update');
        primaryA.appendChild(primarySpan);
        const primaryIcon = document.createElement('i');
        primaryIcon.className = isExt ? 'bi bi-box-arrow-up-right' : 'bi bi-arrow-right-short';
        primaryA.appendChild(primaryIcon);
        popupFootEl.appendChild(primaryA);

        const allA = document.createElement('a');
        allA.href = 'news.html';
        const allSpan = document.createElement('span');
        allSpan.textContent = isMl ? '\u0d0e\u0d32\u0d4d\u0d32\u0d3e \u0d35\u0d3e\u0d7c\u0d24\u0d4d\u0d24\u0d15\u0d33\u0d41\u0d02' : 'All News';
        allA.appendChild(allSpan);
        const allIcon = document.createElement('i');
        allIcon.className = 'bi bi-arrow-right-short';
        allA.appendChild(allIcon);
        popupFootEl.appendChild(allA);
      }

      const showPager = popupItems.length > 1;
      if (popupPrevBtn) popupPrevBtn.hidden = !showPager;
      if (popupNextBtn) popupNextBtn.hidden = !showPager;
      if (popupCountEl) {
        popupCountEl.hidden = !showPager;
        popupCountEl.textContent = popupIndex + 1 + '/' + popupItems.length;
      }
    }

    function setNewsPopupExpanded(expanded, restoreFocus) {
      if (!popupEl) return;
      popupEl.classList.toggle('visible', expanded);
      popupEl.setAttribute('aria-hidden', String(!expanded));
      if (popupLauncher) {
        popupLauncher.setAttribute('aria-expanded', String(expanded));
        popupLauncher.classList.toggle('visible', !expanded && popupItems.length > 0);
      }
      if (expanded && popupCloseBtn) {
        popupCloseBtn.focus();
      } else if (!expanded && restoreFocus && popupLauncher && !popupLauncher.hidden) {
        popupLauncher.focus();
      }
    }

    function revealNewsPopup() {
      if (!popupEl || !popupItems.length) return;
      if (popupLauncherCount) {
        popupLauncherCount.textContent = String(popupItems.length);
        popupLauncherCount.hidden = popupItems.length < 1;
      }
      if (popupLauncher) {
        popupLauncher.hidden = false;
        if (!popupEl.classList.contains('visible')) {
          setTimeout(() => {
            if (!popupEl.classList.contains('visible')) {
              popupLauncher.classList.add('visible');
            }
          }, 350);
        }
      }
    }

    if (popupEl) {
      if (popupLauncher) {
        popupLauncher.addEventListener('click', () => {
          renderNewsPopup();
          setNewsPopupExpanded(true, false);
        });
      }
      if (popupCloseBtn) {
        popupCloseBtn.addEventListener('click', () => {
          setNewsPopupExpanded(false, true);
        });
      }
      if (popupPrevBtn) {
        popupPrevBtn.addEventListener('click', () => {
          popupIndex -= 1;
          renderNewsPopup();
        });
      }
      if (popupNextBtn) {
        popupNextBtn.addEventListener('click', () => {
          popupIndex += 1;
          renderNewsPopup();
        });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && popupEl.classList.contains('visible')) {
          setNewsPopupExpanded(false, true);
        }
      });
    }

    function renderNewsCards() {
      const lang = getLang();
      const isMl = lang === 'ml';

      if (loadedItems === null) {
        const fallbackCards = grid.querySelectorAll('.news-card');
        let visibleCount = 0;
        fallbackCards.forEach((card) => {
          const cat = card.getAttribute('data-news-category') || '';
          const visible = activeFilter === 'all' || cat === activeFilter;
          card.classList.toggle('hidden', !visible);
          if (visible) visibleCount += 1;
        });

        let emptyEl = grid.querySelector('.news-empty');
        if (visibleCount === 0) {
          if (!emptyEl) {
            emptyEl = document.createElement('div');
            emptyEl.className = 'news-empty';
            grid.appendChild(emptyEl);
          }
          emptyEl.textContent = isMl
            ? '\u0d08 \u0d35\u0d3f\u0d2d\u0d3e\u0d17\u0d24\u0d4d\u0d24\u0d3f\u0d7d \u0d28\u0d3f\u0d32\u0d35\u0d3f\u0d7d \u0d05\u0d31\u0d3f\u0d2f\u0d3f\u0d2a\u0d4d\u0d2a\u0d41\u0d15\u0d33\u0d4a\u0d28\u0d4d\u0d28\u0d41\u0d2e\u0d3f\u0d32\u0d4d\u0d32.'
            : 'No announcements in this category right now.';
        } else if (emptyEl) {
          emptyEl.remove();
        }
        return;
      }

      grid.textContent = '';
      const filtered = loadedItems.filter(
        (item) => activeFilter === 'all' || item.categoryKey === activeFilter
      );

      if (!filtered.length) {
        const emptyEl = document.createElement('div');
        emptyEl.className = 'news-empty';
        emptyEl.textContent = isMl
          ? '\u0d08 \u0d35\u0d3f\u0d2d\u0d3e\u0d17\u0d24\u0d4d\u0d24\u0d3f\u0d7d \u0d28\u0d3f\u0d32\u0d35\u0d3f\u0d7d \u0d05\u0d31\u0d3f\u0d2f\u0d3f\u0d2a\u0d4d\u0d2a\u0d41\u0d15\u0d33\u0d4a\u0d28\u0d4d\u0d28\u0d41\u0d2e\u0d3f\u0d32\u0d4d\u0d32.'
          : 'No announcements in this category right now.';
        grid.appendChild(emptyEl);
        return;
      }

      filtered.forEach((item, idx) => {
        const cardEl = buildNewsCardElement(item, lang, isMl);
        cardEl.style.setProperty('--stagger-delay', Math.min(idx * 65, 390) + 'ms');
        cardEl.classList.add('is-filter-entering');
        grid.appendChild(cardEl);
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-news-filter') || 'all';
        filterButtons.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderNewsCards();
      });
    });

    refreshNewsFeed = () => {
      renderNewsCards();
      renderNewsPopup();
    };

    function normalizeCategoryKey(raw) {
      const val = String(raw || '').trim().toLowerCase();
      if (val.includes('feast') || val === 'events' || val.includes('\u0d24\u0d3f\u0d30\u0d41\u0d28\u0d3e\u0d33\u0d41')) return 'feasts';
      if (val.includes('media') || val.includes('bulletin') || val.includes('\u0d2e\u0d40\u0d21\u0d3f\u0d2f') || val.includes('\u0d2a\u0d4d\u0d30\u0d38\u0d3f\u0d26\u0d4d\u0d27\u0d40\u0d15\u0d30\u0d23\u0d02')) return 'media';
      return 'liturgy';
    }

    function normalizeExternalRow(row) {
      if (!row || typeof row !== 'object') return null;
      const catDefaults = {
        liturgy: { en: 'Liturgy & Devotions', ml: '\u0d06\u0d30\u0d3e\u0d27\u0d28\u0d2f\u0d41\u0d02 \u0d28\u0d4a\u0d35\u0d47\u0d28\u0d2f\u0d41\u0d02' },
        feasts: { en: 'Feasts & Devotions', ml: '\u0d24\u0d3f\u0d30\u0d41\u0d28\u0d3e\u0d33\u0d41\u0d15\u0d33\u0d41\u0d02 \u0d2d\u0d15\u0d4d\u0d24\u0d3f\u0d2f\u0d41\u0d02' },
        media: { en: 'Parish Media', ml: '\u0d07\u0d1f\u0d35\u0d15 \u0d2e\u0d40\u0d21\u0d3f\u0d2f' }
      };

      const titleObj =
        row.title && typeof row.title === 'object'
          ? row.title
          : {
              en: String(row.titleEn || row.title_en || row['Title (English)'] || row.Title || row.title || '').trim(),
              ml: String(row.titleMl || row.title_ml || row['Title (Malayalam)'] || '').trim()
            };
      if (!titleObj.en && !titleObj.ml) return null;

      const catKey = normalizeCategoryKey(row.categoryKey || row.category || row.Category || row.categoryEn);
      const defCat = catDefaults[catKey] || catDefaults.liturgy;
      const catObj =
        row.category && typeof row.category === 'object'
          ? row.category
          : {
              en: String(row.categoryEn || row.category_en || defCat.en).trim(),
              ml: String(row.categoryMl || row.category_ml || defCat.ml).trim()
            };

      const summaryObj =
        row.summary && typeof row.summary === 'object'
          ? row.summary
          : {
              en: String(row.summaryEn || row.summary_en || row['Summary (English)'] || row.Summary || row.summary || '').trim(),
              ml: String(row.summaryMl || row.summary_ml || row['Summary (Malayalam)'] || '').trim()
            };

      let rawDate = String(row.date || row.Date || row['Date or Schedule Label'] || '').trim();
      const gvizDateMatch = rawDate.match(/^Date\((\d{4}),(\d+),(\d+)/);
      if (gvizDateMatch) {
        rawDate = gvizDateMatch[1] + '-' + padDay(Number(gvizDateMatch[2]) + 1) + '-' + padDay(Number(gvizDateMatch[3]));
      }
      const hasIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);
      const dateLabelObj =
        row.dateLabel && typeof row.dateLabel === 'object'
          ? row.dateLabel
          : {
              en: String(row.dateLabelEn || row.date_label_en || row.dateLabel || (!hasIsoDate ? rawDate : '')).trim(),
              ml: String(row.dateLabelMl || row.date_label_ml || '').trim()
            };

      const linkLabelObj =
        row.linkLabel && typeof row.linkLabel === 'object'
          ? row.linkLabel
          : {
              en: String(row.linkLabelEn || row.link_label_en || row.linkLabel || 'Read More').trim(),
              ml: String(row.linkLabelMl || row.link_label_ml || '\u0d15\u0d42\u0d1f\u0d41\u0d24\u0d7d \u0d35\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15').trim()
            };

      const pinStr = String(row.pinned !== undefined ? row.pinned : row.Pinned || '').trim().toLowerCase();
      const pinned = row.pinned === true || pinStr === 'true' || pinStr === 'yes' || pinStr === '1' || pinStr.startsWith('pin');

      return {
        id: row.id || '',
        timestamp: row.Timestamp || row.timestamp || '',
        categoryKey: catKey,
        category: catObj,
        pinned,
        date: hasIsoDate ? rawDate : null,
        dateLabel: hasIsoDate ? null : dateLabelObj,
        image: normalizeNewsImageUrl(
          row.image ||
            row.Image ||
            row.imageUrl ||
            row.image_url ||
            row['Image URL'] ||
            row['Upload Photo'] ||
            row['Upload Image'] ||
            row.Photo ||
            row.photo ||
            row.poster ||
            ''
        ),
        title: titleObj,
        summary: summaryObj,
        link: String(row.link || row.Link || row['Related Link'] || '').trim(),
        linkLabel: linkLabelObj
      };
    }

    function parseCsvRows(csvText) {
      const rows = [];
      let row = [];
      let cell = '';
      let inQuotes = false;

      for (let i = 0; i < csvText.length; i += 1) {
        const ch = csvText[i];
        const next = csvText[i + 1];
        if (inQuotes) {
          if (ch === '"' && next === '"') {
            cell += '"';
            i += 1;
          } else if (ch === '"') {
            inQuotes = false;
          } else {
            cell += ch;
          }
        } else if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell);
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          i += 1;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
      if (cell.length > 0 || row.length > 0) {
        row.push(cell);
        rows.push(row);
      }
      if (rows.length < 2) return [];
      const headers = rows[0].map((h) => String(h || '').trim());
      return rows.slice(1).map((r) => {
        const obj = {};
        headers.forEach((h, idx) => {
          if (h) obj[h] = String(r[idx] || '').trim();
        });
        return obj;
      });
    }

    function parseExternalResponse(rawText) {
      const trimmed = String(rawText || '').trim();
      if (!trimmed) return [];

      // Support Google Visualization API JSONP-wrapped response
      if (trimmed.includes('google.visualization.Query.setResponse(')) {
        const start = trimmed.indexOf('(') + 1;
        const end = trimmed.lastIndexOf(')');
        if (end > start) {
          const gviz = JSON.parse(trimmed.slice(start, end));
          const rawCols = gviz.table && gviz.table.cols ? gviz.table.cols : [];
          let cols = rawCols.map((c) => String(c.label || '').trim());
          let gvizRows = gviz.table && gviz.table.rows ? gviz.table.rows : [];
          function cellText(cell) {
            if (!cell) return '';
            if (cell.f != null) return String(cell.f).trim();
            if (cell.v != null) return String(cell.v).trim();
            return '';
          }
          if (cols.every((c) => !c) && gvizRows.length >= 2) {
            cols = (gvizRows[0].c || []).map(cellText);
            gvizRows = gvizRows.slice(1);
          } else {
            cols = rawCols.map((c, idx) => String(c.label || c.id || 'col' + idx).trim());
          }
          return gvizRows.map((r) => {
            const obj = {};
            (r.c || []).forEach((cell, idx) => {
              const key = cols[idx];
              if (key) obj[key] = cellText(cell);
            });
            return obj;
          });
        }
      }

      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const json = JSON.parse(trimmed);
        return Array.isArray(json) ? json : Array.isArray(json.items) ? json.items : [];
      }

      return parseCsvRows(trimmed);
    }

    function sortAndSlice(items, limit) {
      const pinned = items.filter((it) => it && it.pinned);
      const regular = items.filter((it) => it && !it.pinned);
      return [...pinned, ...regular].slice(0, limit);
    }

    fetch('assets/data/news.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const gridLimit = Number(grid.getAttribute('data-news-limit'));
        const maxItems = Math.min(Math.max(Number(data.maxItems) || 10, 1), 10);
        const limit = gridLimit > 0 ? Math.min(gridLimit, maxItems) : maxItems;

        const extUrl = typeof data.externalFeedUrl === 'string' ? data.externalFeedUrl.trim() : '';
        const hasExternalFeed = /^https:\/\//i.test(extUrl);

        if (Array.isArray(data.items) && data.items.length) {
          loadedItems = sortAndSlice(data.items, limit);
          renderNewsCards();
          if (!hasExternalFeed) {
            popupItems = sortAndSlice(data.items, 5);
            renderNewsPopup();
            revealNewsPopup();
          }
        }

        function parseFormTimestamp(ts) {
          const s = String(ts || '').trim();
          if (!s) return 0;
          const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
          if (us) {
            return Date.UTC(Number(us[3]), Number(us[1]) - 1, Number(us[2]), Number(us[4] || 0), Number(us[5] || 0), Number(us[6] || 0));
          }
          const parsed = Date.parse(s);
          return Number.isNaN(parsed) ? 0 : parsed;
        }

        function applyExternalText(raw) {
          const rows = parseExternalResponse(raw);
          let normalized = rows.map(normalizeExternalRow).filter(Boolean);
          if (normalized.some((it) => it.timestamp)) {
            normalized = [...normalized].sort(
              (a, b) => parseFormTimestamp(b.timestamp) - parseFormTimestamp(a.timestamp)
            );
          }
          if (normalized.length) {
            loadedItems = sortAndSlice(normalized, limit);
            popupItems = sortAndSlice(normalized, 5);
            popupIndex = 0;
            renderNewsCards();
            renderNewsPopup();
            revealNewsPopup();
            return true;
          }
          return false;
        }

        if (hasExternalFeed) {
          fetch(extUrl)
            .then((r) => (r.ok ? r.text() : ''))
            .then((raw) => {
              if (applyExternalText(raw)) return;
              if (/\/gviz\/tq/i.test(extUrl) && !/[?&](?:sheet|gid)=/i.test(extUrl)) {
                const sep = extUrl.includes('?') ? '&' : '?';
                return fetch(extUrl + sep + 'sheet=' + encodeURIComponent('Form Responses 1'))
                  .then((r2) => (r2.ok ? r2.text() : ''))
                  .then((raw2) => applyExternalText(raw2));
              }
            })
            .catch(() => {
              /* Retain local news.json items if external feed is unreachable */
            });
        }
      })
      .catch(() => {
        /* Keep static fallback cards when opened offline or via file:// */
      });
  }

  function initNewsComposer() {
    const form = document.getElementById('news-composer-form');
    const previewSlot = document.getElementById('composer-preview-slot');
    if (!form || !previewSlot) return;

    const titleEnEl = document.getElementById('na-title-en');
    const summaryEnEl = document.getElementById('na-summary-en');
    const categoryEl = document.getElementById('na-category');
    const dateEl = document.getElementById('na-date');
    const imageEl = document.getElementById('na-image');
    const linkEl = document.getElementById('na-link');
    const pinnedEl = document.getElementById('na-pinned');
    const titleMlEl = document.getElementById('na-title-ml');
    const summaryMlEl = document.getElementById('na-summary-ml');
    const scriptUrlEl = document.getElementById('na-script-url');
    const scriptSecretEl = document.getElementById('na-script-secret');
    const copyHeadersBtn = document.getElementById('copy-sheet-headers');
    const copyRowBtn = document.getElementById('btn-copy-row');
    const clearComposerBtn = document.getElementById('btn-clear-composer');
    const sendSheetBtn = document.getElementById('btn-send-sheet');
    const openIssueBtn = document.getElementById('btn-open-issue');
    const statusEl = document.getElementById('composer-status');

    const HEADER_COLS = ['titleEn', 'summaryEn', 'category', 'date', 'image', 'link', 'pinned', 'titleMl', 'summaryMl'];
    const CAT_LABELS = {
      liturgy: { en: 'Liturgy & Devotions', ml: '\u0d06\u0d30\u0d3e\u0d27\u0d28\u0d2f\u0d41\u0d02 \u0d28\u0d4a\u0d35\u0d47\u0d28\u0d2f\u0d41\u0d02' },
      feasts: { en: 'Feasts & Devotions', ml: '\u0d24\u0d3f\u0d30\u0d41\u0d28\u0d3e\u0d33\u0d41\u0d15\u0d33\u0d41\u0d02 \u0d2d\u0d15\u0d4d\u0d24\u0d3f\u0d2f\u0d41\u0d02' },
      media: { en: 'Parish Media', ml: '\u0d07\u0d1f\u0d35\u0d15 \u0d2e\u0d40\u0d21\u0d3f\u0d2f' }
    };

    if (dateEl && !dateEl.value) {
      dateEl.value = new Date().toISOString().slice(0, 10);
    }
    if (scriptUrlEl) {
      scriptUrlEl.value = safeStorageGet('localStorage', 'elamthottam_news_script_url') || '';
      scriptUrlEl.addEventListener('input', () => {
        safeStorageSet('localStorage', 'elamthottam_news_script_url', scriptUrlEl.value.trim());
      });
    }
    if (scriptSecretEl) {
      // Migrate/clear any legacy persistent secret from localStorage
      safeStorageRemove('localStorage', 'elamthottam_news_script_secret');
      scriptSecretEl.value = safeStorageGet('sessionStorage', 'elamthottam_news_script_secret') || '';
      scriptSecretEl.addEventListener('input', () => {
        if (scriptSecretEl.value) {
          safeStorageSet('sessionStorage', 'elamthottam_news_script_secret', scriptSecretEl.value);
        } else {
          safeStorageRemove('sessionStorage', 'elamthottam_news_script_secret');
        }
      });
    }

    function showStatus(msg, type) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.classList.remove('is-success', 'is-error');
      if (type) statusEl.classList.add(type === 'error' ? 'is-error' : 'is-success');
    }

    function readDraft() {
      const cat = (categoryEl && categoryEl.value) || 'liturgy';
      const rawDate = String((dateEl && dateEl.value) || '').trim();
      const rawImage = String((imageEl && imageEl.value) || '').trim();
      return {
        titleEn: String((titleEnEl && titleEnEl.value) || '').trim(),
        summaryEn: String((summaryEnEl && summaryEnEl.value) || '').trim(),
        category: cat,
        date: rawDate,
        image: normalizeNewsImageUrl(rawImage),
        link: String((linkEl && linkEl.value) || '').trim(),
        pinned: Boolean(pinnedEl && pinnedEl.checked),
        titleMl: String((titleMlEl && titleMlEl.value) || '').trim(),
        summaryMl: String((summaryMlEl && summaryMlEl.value) || '').trim()
      };
    }

    function renderComposerPreview() {
      const lang = getLang();
      const isMl = lang === 'ml';
      const d = readDraft();
      const hasIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(d.date);
      const previewItem = {
        categoryKey: d.category,
        category: CAT_LABELS[d.category] || CAT_LABELS.liturgy,
        pinned: d.pinned,
        date: hasIsoDate ? d.date : null,
        dateLabel: hasIsoDate ? null : { en: d.date || 'Today', ml: d.date || 'ഇന്ന്' },
        image: d.image,
        title: {
          en: d.titleEn || 'Sample Announcement Title',
          ml: d.titleMl || d.titleEn || 'അറിയിപ്പിന്റെ തലക്കെട്ട് ഇവിടെ കാണാം'
        },
        summary: {
          en: d.summaryEn || 'As you type your announcement on the left, this live preview shows how it will look on the parish website.',
          ml: d.summaryMl || d.summaryEn || 'ഇടതുവശത്ത് വിവരങ്ങൾ ടൈപ്പ് ചെയ്യുമ്പോൾ വെബ്സൈറ്റിൽ കാർഡ് കാണുന്ന രീതി ഇവിടെ തത്സമയം കാണാം.'
        },
        link: d.link,
        linkLabel: { en: 'Read More', ml: '\u0d15\u0d42\u0d1f\u0d41\u0d24\u0d7d \u0d35\u0d3e\u0d2f\u0d3f\u0d15\u0d4d\u0d15\u0d41\u0d15' }
      };

      previewSlot.textContent = '';
      previewSlot.appendChild(buildNewsCardElement(previewItem, lang, isMl));

      if (openIssueBtn) {
        const params = new URLSearchParams({
          template: 'news_update.yml',
          title: '[News]: ' + (d.titleEn || ''),
          title_en: d.titleEn,
          title_ml: d.titleMl,
          category: d.category,
          date_value: d.date,
          summary_en: d.summaryEn,
          summary_ml: d.summaryMl,
          image: d.image,
          link: d.link
        });
        openIssueBtn.href = 'https://github.com/ElamthottamChurch/newSite/issues/new?' + params.toString();
      }
    }

    function cleanCell(v) {
      return String(v || '').replace(/[\t\r\n]+/g, ' ').trim();
    }

    form.querySelectorAll('input, textarea, select').forEach((el) => {
      el.addEventListener('input', renderComposerPreview);
      el.addEventListener('change', renderComposerPreview);
    });

    function legacyCopy(text) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    }

    function copyTextWithFallback(text, successMsg, fallbackMsg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => showStatus(successMsg, 'success'),
          () => {
            if (legacyCopy(text)) showStatus(successMsg, 'success');
            else showStatus(fallbackMsg, 'error');
          }
        );
        return;
      }
      if (legacyCopy(text)) showStatus(successMsg, 'success');
      else showStatus(fallbackMsg, 'error');
    }

    function validateDraftUrls(d) {
      const rawImg = String((imageEl && imageEl.value) || '').trim();
      if (rawImg && !normalizeNewsImageUrl(rawImg)) {
        showStatus('Invalid Image URL — use an https:// image link or Google Drive share link.', 'error');
        if (imageEl) imageEl.focus();
        return false;
      }
      if (d.link && !isSafeNewsUrl(d.link)) {
        showStatus('Invalid Related Link — use https://, http://, mailto:, tel:, or a relative .html link.', 'error');
        if (linkEl) linkEl.focus();
        return false;
      }
      return true;
    }

    if (copyHeadersBtn) {
      copyHeadersBtn.addEventListener('click', () => {
        const tsv = HEADER_COLS.join('\t');
        copyTextWithFallback(
          tsv,
          'Copied Row 1 headers (A1:I1). Paste into cell A1 of your Google Sheet.',
          'Clipboard copy blocked — headers: ' + HEADER_COLS.join(', ')
        );
      });
    }

    if (copyRowBtn) {
      copyRowBtn.addEventListener('click', () => {
        const d = readDraft();
        if (!d.titleEn || !d.summaryEn) {
          showStatus('Please enter Title (English) and Summary (English) first.', 'error');
          if (!d.titleEn && titleEnEl) titleEnEl.focus();
          else if (summaryEnEl) summaryEnEl.focus();
          return;
        }
        if (!validateDraftUrls(d)) return;
        const rowTsv = [
          cleanCell(d.titleEn),
          cleanCell(d.summaryEn),
          cleanCell(d.category),
          cleanCell(d.date),
          cleanCell(d.image),
          cleanCell(d.link),
          d.pinned ? 'true' : 'false',
          cleanCell(d.titleMl),
          cleanCell(d.summaryMl)
        ].join('\t');
        copyTextWithFallback(
          rowTsv,
          'Copied row! Open Google Sheet and paste into the first empty cell in Column A.',
          'Could not copy automatically — please allow clipboard access or use Google Form.'
        );
      });
    }

    if (clearComposerBtn) {
      clearComposerBtn.addEventListener('click', () => {
        [titleEnEl, summaryEnEl, imageEl, linkEl, titleMlEl, summaryMlEl].forEach((el) => {
          if (el) el.value = '';
        });
        if (categoryEl) categoryEl.value = 'liturgy';
        if (dateEl) dateEl.value = new Date().toISOString().slice(0, 10);
        if (pinnedEl) pinnedEl.checked = false;
        renderComposerPreview();
        showStatus('Form cleared.', 'success');
        if (titleEnEl) titleEnEl.focus();
      });
    }

    if (sendSheetBtn) {
      sendSheetBtn.addEventListener('click', () => {
        const d = readDraft();
        if (!d.titleEn || !d.summaryEn) {
          showStatus('Please enter Title (English) and Summary (English) first.', 'error');
          return;
        }
        if (!validateDraftUrls(d)) return;
        const scriptUrl = String((scriptUrlEl && scriptUrlEl.value) || '').trim();
        if (!/^https:\/\/script\.google\.com\//i.test(scriptUrl)) {
          showStatus('Paste your Google Apps Script Web App URL under "Direct Publish Settings" first (or use "Copy Row for Sheet").', 'error');
          return;
        }
        const secret = String((scriptSecretEl && scriptSecretEl.value) || '');
        sendSheetBtn.disabled = true;
        showStatus('Sending update to Google Sheet...', '');

        fetch(scriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ ...d, secret })
        })
          .then((res) => res.json())
          .then((resp) => {
            if (resp && resp.ok) {
              showStatus('Added directly to Google Sheet Row 2! Reload the News page to see it live.', 'success');
            } else {
              showStatus('Google Sheet rejected update: ' + ((resp && resp.error) || 'Unknown error'), 'error');
            }
          })
          .catch((err) => {
            showStatus('Could not reach Apps Script Web App: ' + String(err), 'error');
          })
          .finally(() => {
            sendSheetBtn.disabled = false;
          });
      });
    }

    refreshNewsComposer = renderComposerPreview;
    renderComposerPreview();
  }

  function initTocScrollSpy() {
    const tocLinks = document.querySelectorAll('.toc-list a[href^="#"]');
    if (!tocLinks.length) return;

    const sections = Array.from(tocLinks)
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            tocLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-22% 0px -65% 0px' }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  function initScrollAnimations() {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    document.documentElement.classList.add('js-anim');

    const targets = [];
    const seen = new Set();

    function register(el, delayMs, direction) {
      if (!el || seen.has(el)) return;
      seen.add(el);
      el.classList.add('reveal-item');
      if (delayMs > 0) {
        el.style.setProperty('--reveal-delay', delayMs + 'ms');
      }
      if (direction) {
        el.setAttribute('data-reveal', direction);
      }
      targets.push(el);
    }

    document
      .querySelectorAll('.section-header, .quote-box, .visit-card, .composer-card, .map-frame, .vicar-feature')
      .forEach((el) => register(el, 0));

    document.querySelectorAll('.split-grid, .patron-grid').forEach((grid) => {
      const children = Array.from(grid.children);
      children.forEach((child, idx) => {
        const dir = window.innerWidth > 900 ? (idx % 2 === 0 ? 'left' : 'right') : '';
        register(child, idx * 90, dir);
      });
    });

    const staggerContainers = [
      '.stats-grid',
      '.mission-grid',
      '.schedule-grid',
      '.feast-grid',
      '.patron-pillars',
      '.ministries-grid',
      '.institutions-grid',
      '.resources-grid',
      '.gallery-grid',
      '.priests-grid',
      '.vicar-timeline-grid',
      '.vicar-stack',
      '.milestones-grid',
      '.news-grid'
    ];

    staggerContainers.forEach((selector) => {
      document.querySelectorAll(selector).forEach((container) => {
        Array.from(container.children).forEach((child, idx) => {
          register(child, Math.min(idx * 75, 420), selector === '.stats-grid' ? 'scale' : '');
        });
      });
    });

    document.querySelectorAll('.milestone-card').forEach((card, idx) => {
      register(card, Math.min(idx * 70, 350));
    });

    function markRevealed(el) {
      if (el.classList.contains('is-revealed')) return;
      el.classList.add('is-revealed');
      const delay = parseInt(el.style.getPropertyValue('--reveal-delay') || '0', 10) || 0;
      setTimeout(() => {
        el.classList.add('reveal-done');
      }, 720 + delay);
    }

    if (!('IntersectionObserver' in window)) {
      targets.forEach(markRevealed);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            markRevealed(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' }
    );

    const viewH = window.innerHeight || document.documentElement.clientHeight;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewH * 0.94) {
        markRevealed(el);
      } else {
        observer.observe(el);
      }
    });
  }

  function initCountUpStats() {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) return;

    const strip = document.querySelector('.stats-strip');
    if (!strip) return;

    const statValues = Array.from(strip.querySelectorAll('.stat-value'));
    if (!statValues.length) return;

    let started = false;
    let animating = false;

    function animateValue(el) {
      const firstNode = el.firstChild;
      if (!firstNode || firstNode.nodeType !== Node.TEXT_NODE) return;
      const original = firstNode.nodeValue || '';
      const match = original.match(/^(\d+)(.*)$/);
      if (!match) return;

      const target = parseInt(match[1], 10);
      const suffix = match[2] || '';
      if (!Number.isFinite(target) || target <= 1) return;

      const startVal = target >= 1000 ? Math.max(target - 72, 0) : 0;
      const duration = 1050;
      const startTime = performance.now();

      function tick(now) {
        if (el.dataset.langChanged === '1') return;
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = Math.round(startVal + (target - startVal) * eased);
        firstNode.nodeValue = String(current) + suffix;
        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          firstNode.nodeValue = original;
          animating = false;
        }
      }

      requestAnimationFrame(tick);
    }

    document.querySelectorAll('[data-lang-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!animating) return;
        statValues.forEach((el) => {
          el.dataset.langChanged = '1';
        });
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (started) return;
        if (entries.some((e) => e.isIntersecting)) {
          started = true;
          animating = true;
          statValues.forEach(animateValue);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(strip);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeaderAndScrollTop();
    initMobileDrawer();
    initDynamicDates();
    initScheduleFilters();
    initTodayScheduleHighlight();
    initNewsFeed();
    initNewsComposer();
    initVicarSearch();
    initLanguageToggle();
    initVideoModal();
    initGalleryModal();
    initTocScrollSpy();
    initScrollAnimations();
    initCountUpStats();
  });
})();
