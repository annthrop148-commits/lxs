/* Progressive enhancements only: all navigation, galleries, certificates, and content work without JavaScript. */
(() => {
  'use strict';

  // Observe small modules only. Default HTML stays visible without JS or observer support.
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !motionPreference.matches) {
    const items = [...document.querySelectorAll(
      '.section-heading, .family-card, .about-image, .about-copy, .advantage-item, ' +
      '.industry-item, .history-card, .strategy-card, .principle-card, ' +
      '.engineering-card, .product-card, .parts-grid figure, .inquiry-box, .application-card'
    )];
    let observer;
    const revealAll = () => {
      document.documentElement.classList.remove('motion-ready');
      items.forEach((item) => item.classList.add('is-visible'));
      observer?.disconnect();
    };
    try {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
      items.forEach((item) => {
        item.classList.add('reveal');
        const siblings = [...item.parentElement.children];
        item.style.setProperty('--reveal-delay', `${Math.min((siblings.indexOf(item) % 4) * 55, 165)}ms`);
        observer.observe(item);
      });
      document.documentElement.classList.add('motion-ready');
      motionPreference.addEventListener('change', (event) => { if (event.matches) revealAll(); });
      window.addEventListener('pageshow', (event) => { if (event.persisted) revealAll(); });
    } catch {
      revealAll();
    }
  }

  // Mobile navigation toggle with Escape close and focus management.
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-site-nav]');
  if (toggle && nav) {
    const labelOpen = toggle.dataset.labelOpen || 'Open navigation menu';
    const labelClose = toggle.dataset.labelClose || 'Close navigation menu';
    const setMenu = (open, returnFocus = false) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? labelClose : labelOpen);
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      if (returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (event) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (event.key === 'Escape') { setMenu(false, true); return; }
      if (event.key === 'Tab') {
        const links = [...nav.querySelectorAll('a[href]')];
        const last = links[links.length - 1];
        if (event.shiftKey && document.activeElement === toggle) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); toggle.focus(); }
      }
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('.site-header')) setMenu(false);
    });
    window.matchMedia('(min-width: 801px)').addEventListener('change', (event) => { if (event.matches) setMenu(false); });
  }

  // Product catalog filter with shareable URL hash.
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('[data-product-category]')];
  const count = document.querySelector('[data-product-count]');
  if (filters.length && cards.length) {
    const categories = new Set(filters.map((button) => button.dataset.filter));
    const countTpl = count?.dataset.countTpl || '{n}';
    const applyFilter = (value) => {
      const category = categories.has(value) ? value : 'all';
      filters.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
      let visible = 0;
      cards.forEach((card) => {
        const show = category === 'all' || card.dataset.productCategory === category;
        card.hidden = !show;
        if (show) visible += 1;
      });
      if (count) count.textContent = countTpl.replace('{n}', String(visible));
    };
    const fromHash = () => applyFilter(window.location.hash.slice(1));
    filters.forEach((button) => button.addEventListener('click', () => {
      const category = button.dataset.filter;
      if (window.location.hash === `#${category}`) applyFilter(category);
      else window.location.hash = category;
    }));
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  // Manual product image gallery (no autoplay; prev/next, thumbnails, and ArrowLeft/ArrowRight).
  document.querySelectorAll('[data-gallery]').forEach((gallery) => {
    const stage = gallery.querySelector('[data-gallery-stage]');
    const mainImg = gallery.querySelector('[data-gallery-main]');
    const captionEl = gallery.querySelector('[data-gallery-caption]');
    const statusEl = gallery.querySelector('[data-gallery-status]');
    const prevBtn = gallery.querySelector('[data-gallery-prev]');
    const nextBtn = gallery.querySelector('[data-gallery-next]');
    const thumbs = [...gallery.querySelectorAll('[data-gallery-thumb]')];
    if (!mainImg || !thumbs.length) return;

    let index = 0;
    const select = (nextIndex) => {
      index = (nextIndex + thumbs.length) % thumbs.length;
      const item = thumbs[index];
      mainImg.src = item.dataset.src || item.getAttribute('href') || mainImg.src;
      mainImg.alt = item.dataset.alt || '';
      if (captionEl) captionEl.textContent = item.dataset.caption || '';
      if (statusEl) statusEl.textContent = `${index + 1} / ${thumbs.length}`;
      if (stage) stage.classList.toggle('detail-image--landscape', item.dataset.landscape === 'true');
      thumbs.forEach((t, i) => {
        if (i === index) t.setAttribute('aria-current', 'true');
        else t.removeAttribute('aria-current');
      });
    };

    prevBtn?.addEventListener('click', () => select(index - 1));
    nextBtn?.addEventListener('click', () => select(index + 1));
    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', (event) => {
        event.preventDefault();
        select(i);
      });
    });
    gallery.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); select(index - 1); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); select(index + 1); }
    });
  });

  // Certificate showcase: continuous GPU-composited translate3d auto-scroll
  // with category filter and side Prev/Next buttons.
  document.querySelectorAll('[data-cert-showcase]').forEach((showcase) => {
    const stage = showcase.querySelector('[data-cert-stage]');
    const track = showcase.querySelector('[data-cert-grid]');
    const certFilters = [...showcase.querySelectorAll('[data-cert-filter]')];
    const certCards = [...showcase.querySelectorAll('[data-cert-card]')];
    const prevBtn = showcase.querySelector('[data-cert-prev]');
    const nextBtn = showcase.querySelector('[data-cert-next]');
    const progressFill = showcase.querySelector('[data-cert-progress]');
    if (!stage || !track || !certCards.length) return;

    let rafId = null;
    let lastTime = 0;
    let offset = 0;
    let targetOffset = null;
    let maxOffset = 0;
    let stageWidth = 0;
    let trackWidth = 0;

    const applyTransform = () => {
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
      if (progressFill) {
        const ratio = trackWidth > 0 ? Math.min(1, Math.max(0.12, (offset + stageWidth) / trackWidth)) : 1;
        progressFill.style.transform = `scaleX(${ratio})`;
      }
    };

    const measure = () => {
      stageWidth = stage.clientWidth;
      trackWidth = track.scrollWidth;
      maxOffset = Math.max(0, trackWidth - stageWidth);
      if (offset > maxOffset) offset = maxOffset;
      applyTransform();
    };

    const tick = (now) => {
      const dt = lastTime ? Math.min(48, now - lastTime) : 16.67;
      lastTime = now;

      if (maxOffset > 2) {
        if (targetOffset !== null) {
          const diff = targetOffset - offset;
          if (Math.abs(diff) < 0.8 || motionPreference.matches) {
            offset = targetOffset;
            targetOffset = null;
          } else {
            offset += diff * Math.min(1, dt * 0.014);
          }
          applyTransform();
        } else if (!motionPreference.matches) {
          offset += dt * 0.036;
          if (offset >= maxOffset) offset = 0;
          applyTransform();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    certFilters.forEach((button) => {
      button.addEventListener('click', () => {
        const type = button.dataset.certFilter || 'all';
        certFilters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        certCards.forEach((card) => {
          card.hidden = !(type === 'all' || card.dataset.certType === type);
        });
        offset = 0;
        targetOffset = null;
        measure();
      });
    });

    const stepBy = (dir) => {
      const sample = certCards.find((c) => !c.hidden);
      const step = ((sample?.offsetWidth || 262) + 18) * 2;
      const base = targetOffset !== null ? targetOffset : offset;
      let next = base + dir * step;
      if (next < 0) next = base <= 2 ? maxOffset : 0;
      else if (next > maxOffset) next = base >= maxOffset - 2 ? 0 : maxOffset;
      targetOffset = next;
      if (motionPreference.matches) {
        offset = next;
        targetOffset = null;
        applyTransform();
      }
    };

    prevBtn?.addEventListener('click', () => stepBy(-1));
    nextBtn?.addEventListener('click', () => stepBy(1));

    window.addEventListener('resize', measure, { passive: true });
    motionPreference.addEventListener('change', (event) => {
      if (event.matches) stopLoop();
      else startLoop();
    });

    measure();
    if (!motionPreference.matches) startLoop();
  });

  // Accessible certificate lightbox.
  const lightbox = document.querySelector('[data-cert-lightbox]');
  const triggers = [...document.querySelectorAll('[data-lightbox-trigger]')];
  if (lightbox && triggers.length) {
    const imgEl = lightbox.querySelector('[data-lightbox-img]');
    const titleEl = lightbox.querySelector('[data-lightbox-heading]');
    const numEl = lightbox.querySelector('[data-lightbox-number]');
    const holderEl = lightbox.querySelector('[data-lightbox-holder]');
    const badgeEl = lightbox.querySelector('[data-lightbox-badge]');
    const closeBtns = [...lightbox.querySelectorAll('[data-lightbox-close]')];
    const prevBtn = lightbox.querySelector('[data-lightbox-prev]');
    const nextBtn = lightbox.querySelector('[data-lightbox-next]');
    let activeList = [];
    let currentIndex = 0;
    let lastTrigger = null;

    const render = () => {
      const t = activeList[currentIndex];
      if (!t) return;
      if (imgEl) {
        imgEl.src = t.dataset.lightboxSrc || t.getAttribute('href') || '';
        imgEl.alt = t.dataset.lightboxTitle || '';
      }
      if (titleEl) titleEl.textContent = t.dataset.lightboxTitle || '';
      if (numEl) numEl.textContent = t.dataset.lightboxNumber || '';
      if (holderEl) holderEl.textContent = t.dataset.lightboxHolder || '';
      if (badgeEl) {
        badgeEl.textContent = t.dataset.lightboxType || '';
        const card = t.closest('[data-cert-card]');
        const isPatent = card?.dataset.certType === 'patent';
        badgeEl.className = `cert-badge ${isPatent ? 'cert-badge--patent' : 'cert-badge--software'}`;
      }
    };

    const open = (trigger) => {
      lastTrigger = trigger;
      activeList = triggers.filter((t) => !t.closest('[data-cert-card]')?.hidden);
      currentIndex = Math.max(0, activeList.indexOf(trigger));
      render();
      lightbox.hidden = false;
      document.body.classList.add('menu-open');
      lightbox.querySelector('.cert-lightbox-close')?.focus();
    };

    const close = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove('menu-open');
      lastTrigger?.focus();
    };

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        open(trigger);
      });
    });

    closeBtns.forEach((btn) => btn.addEventListener('click', close));
    prevBtn?.addEventListener('click', () => {
      if (!activeList.length) return;
      currentIndex = (currentIndex - 1 + activeList.length) % activeList.length;
      render();
    });
    nextBtn?.addEventListener('click', () => {
      if (!activeList.length) return;
      currentIndex = (currentIndex + 1) % activeList.length;
      render();
    });

    document.addEventListener('keydown', (event) => {
      if (lightbox.hidden) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); prevBtn?.click(); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); nextBtn?.click(); }
    });
  }

  // Back to top button.
  const backTop = document.querySelector('[data-back-top]');
  if (backTop) {
    const update = () => { backTop.hidden = window.scrollY < 500; };
    window.addEventListener('scroll', update, { passive: true });
    backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      document.querySelector('.brand')?.focus({ preventScroll: true });
    });
    update();
  }

  // Copy company address with graceful fallback.
  const copyButton = document.querySelector('[data-copy-address]');
  const copyStatus = document.querySelector('[data-copy-status]');
  if (copyButton && copyStatus) {
    const successMsg = copyButton.dataset.copySuccess || 'Address copied';
    const fallbackPrefix = copyButton.dataset.copyFallback || 'Please select and copy the address:';
    copyButton.addEventListener('click', async () => {
      const address = copyButton.dataset.copyAddress;
      if (!address) return;
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(address);
        copyStatus.textContent = successMsg;
      } catch {
        copyStatus.textContent = `${fallbackPrefix} ${address}`;
      }
    });
  }
})();
