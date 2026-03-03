/* ═══════════════════════════════════════════════════
   DI LUSSO — 2025 INTERACTION ENGINE
   Custom cursor · Smooth transitions · Magnetic buttons
   Scroll reveal · Tilt cards · Counter · Draggable gallery
   Testimonial carousel · Page routing · FAQ · Form
═══════════════════════════════════════════════════ */

'use strict';

/* ─── UTILITIES ─────────────────────────────────────── */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
const lerp = (a, b, t) => a + (b - a) * t;
const isMobile = () => window.innerWidth <= 768;
const isTouchDevice = () => window.matchMedia('(hover: none)').matches;

/* ─── STATE ─────────────────────────────────────────── */
let currentPage = 'home';
let curX = 0, curY = 0, curRingX = 0, curRingY = 0;
let isHovering = false, isClicking = false;
let testiIdx = 0;
let gsIsDragging = false, gsStartX = 0, gsScrollLeft = 0;
let rafId = null;

/* ─── LOADER ─────────────────────────────────────────── */
(function initLoader() {
  const loader = $('#loader');
  if (!loader) return;
  setTimeout(() => {
    loader.classList.add('hide');
    loader.addEventListener('animationend', () => {
      loader.style.display = 'none';
      initReveal();
    }, { once: true });
  }, 2200);
})();

/* ─── CUSTOM CURSOR ─────────────────────────────────── */
(function initCursor() {
  if (isTouchDevice()) return;
  const dot  = $('#curDot');
  const ring = $('#curRing');
  if (!dot || !ring) return;

  document.addEventListener('mousemove', e => {
    curX = e.clientX;
    curY = e.clientY;
    dot.style.left = curX + 'px';
    dot.style.top  = curY + 'px';
  });

  function animateCursor() {
    curRingX = lerp(curRingX, curX, 0.12);
    curRingY = lerp(curRingY, curY, 0.12);
    ring.style.left = curRingX + 'px';
    ring.style.top  = curRingY + 'px';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  document.addEventListener('mouseenter', () => { dot.style.opacity = '1'; ring.style.opacity = '1'; });
  document.addEventListener('mouseleave', () => { dot.style.opacity = '0'; ring.style.opacity = '0'; });

  // Hover states
  document.addEventListener('mouseover', e => {
    const t = e.target.closest('a, button, [data-magnetic], .bento-card, .testi-card, .rev-card, .team-card');
    if (t) { ring.classList.add('hovered'); isHovering = true; }
  });
  document.addEventListener('mouseout', e => {
    const t = e.target.closest('a, button, [data-magnetic], .bento-card, .testi-card, .rev-card, .team-card');
    if (t) { ring.classList.remove('hovered'); isHovering = false; }
  });
  document.addEventListener('mousedown', () => { ring.classList.add('clicking'); isClicking = true; });
  document.addEventListener('mouseup',   () => { ring.classList.remove('clicking'); isClicking = false; });
})();

/* ─── MAGNETIC BUTTONS ──────────────────────────────── */
function initMagnetic() {
  if (isTouchDevice()) return;
  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('mousemove', e => {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (e.clientX - cx) * 0.28;
      const dy = (e.clientY - cy) * 0.28;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
}

/* ─── NAV ────────────────────────────────────────────── */
const nav    = $('#nav');
const burger = $('#burger');
const mobMenu= $('#mobMenu');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
  // Floating book button
  const fb = $('#floatBook');
  if (fb) fb.classList.toggle('visible', window.scrollY > 500);
}, { passive: true });

if (burger) {
  burger.addEventListener('click', () => {
    const open = mobMenu.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
}

window.closeMob = function() {
  mobMenu.classList.remove('open');
  burger.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
};

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMob();
});

/* ─── PAGE ROUTING ───────────────────────────────────── */
window.goTo = function(pageId) {
  if (pageId === currentPage) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const curtain = $('#curtain');

  // Curtain IN
  curtain.classList.add('in');
  curtain.classList.remove('out');

  setTimeout(() => {
    // Switch page
    $$('.page').forEach(p => p.classList.remove('active'));
    const target = $(`#page-${pageId}`);
    if (target) {
      target.classList.add('active');
      currentPage = pageId;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    closeMob();

    // Reset data-sr in new page
    $$(`.page.active [data-sr]`).forEach(el => el.classList.remove('in-view'));

    // Curtain OUT
    setTimeout(() => {
      curtain.classList.remove('in');
      curtain.classList.add('out');
      curtain.addEventListener('animationend', () => {
        curtain.classList.remove('out');
      }, { once: true });
      initReveal();
      initMagnetic();
      if (pageId === 'home') initCounters();
    }, 80);
  }, 500);
};

/* ─── SCROLL REVEAL ─────────────────────────────────── */
function initReveal() {
  const els = $$(`.page.active [data-sr]:not(.in-view)`);
  if (!els.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => observer.observe(el));
}

/* ─── ANIMATED COUNTERS ─────────────────────────────── */
function initCounters() {
  $$('.count').forEach(el => {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = +el.dataset.target;
    const duration = 1600;
    const start = performance.now();
    const isSmall = target <= 20;

    function step(now) {
      const progress = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = isSmall
        ? (eased * target).toFixed(0)
        : Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

// Trigger counters when stats section enters view
const statsSection = $('.stats-section');
if (statsSection) {
  const counterObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      initCounters();
      counterObs.disconnect();
    }
  }, { threshold: 0.3 });
  counterObs.observe(statsSection);
}

/* ─── 3D CARD TILT ───────────────────────────────────── */
function initTilt() {
  if (isTouchDevice()) return;
  $$('[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - 0.5;
      const y = (e.clientY - rect.top)  / rect.height - 0.5;
      const rotX =  y * -8;
      const rotY =  x *  8;
      card.style.transform = `perspective(1000px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.02,1.02,1.02)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ─── SERVICE TABS ───────────────────────────────────── */
window.switchTab = function(btn, tabId) {
  $$('.stab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  $$('.svc-panel').forEach(p => p.classList.remove('active'));
  const panel = $(`#panel-${tabId}`);
  if (panel) {
    panel.classList.add('active');
    // Animate items in
    $$(`.svc-item`).forEach((item, i) => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(16px)';
      setTimeout(() => {
        item.style.transition = 'opacity 0.4s, transform 0.4s';
        item.style.opacity = '1';
        item.style.transform = '';
      }, i * 30);
    });
  }
  // Scroll sticky tabs into view
  const tabsSticky = $('#svcTabsSticky');
  if (tabsSticky) {
    const top = tabsSticky.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: 'smooth' });
  }
};

/* ─── GALLERY FILTER ─────────────────────────────────── */
window.filterGal = function(cat, btn) {
  $$('.gf-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  $$('.gal-item').forEach((item, i) => {
    const match = cat === 'all' || item.dataset.cat === cat;
    if (match) {
      item.classList.remove('hidden');
      item.style.animation = `fadeScaleIn 0.4s ${i * 40}ms var(--ease-out) forwards`;
    } else {
      item.classList.add('hidden');
    }
  });
};

// Inject fadeScaleIn keyframe
const gStyle = document.createElement('style');
gStyle.textContent = `
@keyframes fadeScaleIn {
  from { opacity: 0; transform: scale(0.95); }
  to   { opacity: 1; transform: scale(1); }
}`;
document.head.appendChild(gStyle);

/* ─── TESTIMONIAL CAROUSEL ───────────────────────────── */
function initTestiCarousel() {
  const track  = $('#testiTrack');
  const prev   = $('#testiPrev');
  const next   = $('#testiNext');
  const dotsWrap = $('#testiDots');
  if (!track || !prev || !next) return;

  const cards = $$('.testi-card');
  const total = cards.length;
  const visible = isMobile() ? 1 : 3;
  const maxIdx = total - visible;

  // Build dots
  dotsWrap.innerHTML = '';
  for (let i = 0; i <= maxIdx; i++) {
    const d = document.createElement('div');
    d.className = 'tn-dot' + (i === 0 ? ' active' : '');
    d.addEventListener('click', () => goTesti(i));
    dotsWrap.appendChild(d);
  }

  function goTesti(idx) {
    testiIdx = clamp(idx, 0, maxIdx);
    const cardW = cards[0].offsetWidth + 20; // gap = 20px
    track.style.transform = `translateX(-${testiIdx * cardW}px)`;
    $$('.tn-dot').forEach((d, i) => d.classList.toggle('active', i === testiIdx));
    prev.style.opacity = testiIdx === 0 ? '0.3' : '1';
    next.style.opacity = testiIdx === maxIdx ? '0.3' : '1';
  }

  prev.addEventListener('click', () => goTesti(testiIdx - 1));
  next.addEventListener('click', () => goTesti(testiIdx + 1));

  // Keyboard
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') goTesti(testiIdx - 1);
    if (e.key === 'ArrowRight') goTesti(testiIdx + 1);
  });

  // Touch swipe
  let touchStartX = 0;
  track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 50) goTesti(dx > 0 ? testiIdx + 1 : testiIdx - 1);
  });

  // Auto-advance
  let autoTimer = setInterval(() => goTesti(testiIdx >= maxIdx ? 0 : testiIdx + 1), 5000);
  track.addEventListener('mouseenter', () => clearInterval(autoTimer));
  track.addEventListener('mouseleave', () => {
    autoTimer = setInterval(() => goTesti(testiIdx >= maxIdx ? 0 : testiIdx + 1), 5000);
  });

  goTesti(0);
}

/* ─── HORIZONTAL GALLERY DRAG ────────────────────────── */
function initGalleryStrip() {
  const wrap = $('.gs-track-wrap');
  const track = $('#gsTrack');
  if (!wrap || !track) return;

  wrap.addEventListener('mousedown', e => {
    gsIsDragging = true;
    gsStartX = e.pageX - wrap.offsetLeft;
    gsScrollLeft = wrap.scrollLeft;
    wrap.style.cursor = 'grabbing';
    wrap.style.userSelect = 'none';
  });

  wrap.addEventListener('mouseleave', () => {
    if (!gsIsDragging) return;
    gsIsDragging = false;
    wrap.style.cursor = 'grab';
  });

  wrap.addEventListener('mouseup', () => {
    gsIsDragging = false;
    wrap.style.cursor = 'grab';
  });

  wrap.addEventListener('mousemove', e => {
    if (!gsIsDragging) return;
    e.preventDefault();
    const x = e.pageX - wrap.offsetLeft;
    const walk = (x - gsStartX) * 1.6;
    wrap.scrollLeft = gsScrollLeft - walk;
  });

  // Touch
  let tsX = 0, tsScroll = 0;
  wrap.addEventListener('touchstart', e => {
    tsX = e.touches[0].pageX;
    tsScroll = wrap.scrollLeft;
  }, { passive: true });
  wrap.addEventListener('touchmove', e => {
    const dx = tsX - e.touches[0].pageX;
    wrap.scrollLeft = tsScroll + dx;
  }, { passive: true });
}

/* ─── FAQ ────────────────────────────────────────────── */
window.toggleFAQ = function(btn) {
  const answer = btn.nextElementSibling;
  const isOpen = btn.classList.contains('open');

  // Close all
  $$('.faq-q.open').forEach(q => {
    q.classList.remove('open');
    q.nextElementSibling.classList.remove('open');
  });

  if (!isOpen) {
    btn.classList.add('open');
    answer.classList.add('open');
  }
};

/* ─── CONTACT FORM ───────────────────────────────────── */
window.submitForm = function(e) {
  e.preventDefault();
  const form = e.target;
  const btn  = form.querySelector('.btn-primary');
  const succ = $('#cfSuccess');
  const origLabel = btn.querySelector('.btn-label').textContent;

  btn.querySelector('.btn-label').textContent = 'Sending...';
  btn.disabled = true;

  setTimeout(() => {
    form.reset();
    btn.querySelector('.btn-label').textContent = origLabel;
    btn.disabled = false;
    succ.style.display = 'block';
    setTimeout(() => { succ.style.display = 'none'; }, 5000);
  }, 1400);
};

/* ─── ROTATING SCROLL TEXT ───────────────────────────── */
function initScrollRotation() {
  const svg = $('.scroll-ring-svg');
  if (!svg || isMobile()) return;
  let deg = 0;
  function rotate() {
    deg += 0.4;
    svg.style.transform = `rotate(${deg}deg)`;
    requestAnimationFrame(rotate);
  }
  rotate();
}

/* ─── PARALLAX ORB ───────────────────────────────────── */
function initParallax() {
  if (isTouchDevice() || isMobile()) return;
  const orbs = $$('.hbg-orb');
  document.addEventListener('mousemove', e => {
    const x = (e.clientX / window.innerWidth  - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;
    orbs.forEach((orb, i) => {
      const factor = (i + 1) * 12;
      orb.style.transform = `translate(${x * factor}px, ${y * factor}px)`;
    });
  });
}

/* ─── MARQUEE PAUSE ─────────────────────────────────── */
function initMarquee() {
  const wrap = $('.marquee-wrap');
  const inner = $('.marquee-inner');
  if (!wrap || !inner) return;
  wrap.addEventListener('mouseenter', () => inner.style.animationPlayState = 'paused');
  wrap.addEventListener('mouseleave', () => inner.style.animationPlayState = 'running');
}

/* ─── BIG QUOTE REVEAL ───────────────────────────────── */
function initQuoteReveal() {
  const lines = $$('.bq-line[data-line]');
  if (!lines.length) return;

  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    lines.forEach((line, i) => {
      line.style.overflow = 'hidden';
      const inner = document.createElement('span');
      inner.style.cssText = `display:block; transform:translateY(100%); animation: lineReveal 0.9s ${i*0.15}s cubic-bezier(0.22,1,0.36,1) forwards;`;
      inner.innerHTML = line.innerHTML;
      line.innerHTML = '';
      line.appendChild(inner);
    });
    observer.disconnect();
  }, { threshold: 0.3 });

  if (lines[0]) observer.observe(lines[0].closest('blockquote') || lines[0]);
}

/* ─── HCS TITLE REVEAL ───────────────────────────────── */
function initHcsTitleReveal() {
  const section = $('.hcs-content');
  if (!section) return;
  const titleEl = section.querySelector('.hcs-title');
  if (!titleEl) return;

  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      titleEl.dataset.sr = '';
      titleEl.classList.add('in-view');
      observer.disconnect();
    }
  }, { threshold: 0.3 });
  observer.observe(section);
}

/* ─── NAV ACTIVE INDICATOR ───────────────────────────── */
function updateNavActive(pageId) {
  $$('.nav-link').forEach(l => l.style.color = '');
  const pages = ['home','services','about','gallery','reviews','contact'];
  const idx = pages.indexOf(pageId);
  const links = $$('.nav-link');
  if (links[idx]) links[idx].style.color = 'var(--gold)';
}

/* ─── SMOOTH SCROLL FOR IN-PAGE ANCHORS ──────────────── */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a) { e.preventDefault(); }
});

/* ─── RESIZE HANDLER ─────────────────────────────────── */
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    initMagnetic();
    if (currentPage === 'home') initTestiCarousel();
  }, 200);
});

/* ─── GSAP-STYLE LENIS SMOOTH SCROLL EMULATION ─────── */
// Lightweight version using CSS scroll + JS overscroll feel
let velocity = 0, targetScroll = window.scrollY, currScroll = window.scrollY;

function smoothScroll() {
  targetScroll = window.scrollY;
  currScroll = lerp(currScroll, targetScroll, 0.1);
  // We let native scroll handle positioning — just smooth the background effects
  requestAnimationFrame(smoothScroll);
}
// Only enable on desktop
if (!isTouchDevice() && !isMobile()) {
  smoothScroll();
}

/* ─── INIT ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Body fade in
  document.body.style.opacity = '0';
  document.body.style.transition = 'opacity 0.5s ease';

  setTimeout(() => {
    document.body.style.opacity = '1';

    // Run all inits
    initReveal();
    initMagnetic();
    initTilt();
    initTestiCarousel();
    initGalleryStrip();
    initScrollRotation();
    initParallax();
    initMarquee();
    initQuoteReveal();

    // Set initial nav state
    updateNavActive('home');
  }, 2300); // After loader
});

// Override goTo to also update nav
const _origGoTo = window.goTo;
window.goTo = function(pageId) {
  _origGoTo(pageId);
  updateNavActive(pageId);
  setTimeout(() => {
    initTilt();
    initTestiCarousel();
    initGalleryStrip();
    initQuoteReveal();
  }, 700);
};
