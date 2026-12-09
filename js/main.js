/* ── THEME SWITCH ─────────────────────────────────────────
   Light is the default; dark is the original design. The <head> sets
   data-theme before first paint; this adds the switch to the header and
   the phone menu and remembers the choice in localStorage 'ca-theme'. */
(function () {
  var root = document.documentElement;
  if (!root.hasAttribute('data-theme')) root.setAttribute('data-theme', 'light');
  function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function paint(btn) {
    var next = current() === 'dark' ? 'light' : 'dark';
    btn.setAttribute('aria-label', 'Switch to ' + next + ' mode');
    btn.setAttribute('title', 'Switch to ' + next + ' mode');
    var l = btn.querySelector('.tt-label');
    if (l) l.textContent = next === 'dark' ? 'Dark' : 'Light';
  }
  function make(cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-toggle ' + cls;
    b.innerHTML = '<span class="tt-icon" aria-hidden="true"></span><span class="tt-label"></span>';
    b.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('ca-theme', next); } catch (e) {}
      document.querySelectorAll('.theme-toggle').forEach(paint);
    });
    paint(b);
    return b;
  }
  var links = document.querySelector('nav[aria-label="Main navigation"] .nav-links');
  if (links) {
    var cta = links.querySelector('.nav-cta-yellow');
    var b1 = make('tt-nav');
    if (cta) links.insertBefore(b1, cta); else links.appendChild(b1);
  }
  var mm = document.getElementById('mobileMenu');
  if (mm) {
    var b2 = make('tt-mobile');
    mm.insertBefore(b2, mm.firstChild);
  }
})();

/* ── NAV SCROLL BLUR ─────────────────────────────────────── */
const nav = document.querySelector('nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ── MOBILE MENU (with ARIA) ─────────────────────────────── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
if (hamburger && mobileMenu) {
  const toggleMenu = (open) => {
    mobileMenu.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    if (open) {
      mobileMenu.removeAttribute('hidden');
      const firstLink = mobileMenu.querySelector('a');
      if (firstLink) firstLink.focus();
    } else {
      setTimeout(() => { if (!mobileMenu.classList.contains('open')) mobileMenu.setAttribute('hidden', ''); }, 200);
    }
  };

  hamburger.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.contains('open');
    toggleMenu(!isOpen);
  });

  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target)) {
      toggleMenu(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      toggleMenu(false);
      hamburger.focus();
    }
  });
}

/* ── REDUCED MOTION CHECK ────────────────────────────────── */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Pause the hero Sankey's SMIL flow under reduced motion (CSS can't stop SMIL) */
if (prefersReducedMotion) {
  const skSvg = document.querySelector('.hero-sankey__svg');
  if (skSvg && skSvg.pauseAnimations) skSvg.pauseAnimations();
}

/* ── PAGE ENTER ANIMATION ────────────────────────────────── */
if (!prefersReducedMotion) {
  document.body.classList.add('page-entering');
  setTimeout(() => document.body.classList.remove('page-entering'), 220);
}

/* ── PAGE EXIT TRANSITIONS ───────────────────────────────── */
if (!prefersReducedMotion) {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('http') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    document.body.style.animation = 'page-exit-anim 180ms ease forwards';
    setTimeout(() => { window.location.href = href; }, 180);
  });
}

/* Reset the exit animation on back/forward (bfcache) restore, otherwise the
   restored page stays stuck at the animation's faded-out end state. */
window.addEventListener('pageshow', () => {
  document.body.style.animation = '';
});

/* ── HERO TYPEWRITER (type → erase → replace) ────────────── */
/* Both headline lines live in the static HTML (SEO + no-JS safe;
   no-JS shows them stacked). JS overlays them in one grid cell,
   types line 1, backspaces it away, then types line 2 in its
   place at full size. Screen readers get the sentence once via
   aria-label. */
const heroTyped = document.querySelector('.hero-typed');
if (heroTyped) {
  const lines = Array.from(heroTyped.querySelectorAll('.ht-line'));
  heroTyped.setAttribute('aria-label', heroTyped.textContent.replace(/\s+/g, ' ').trim());
  lines.forEach(l => l.setAttribute('aria-hidden', 'true'));

  if (prefersReducedMotion || !lines.length) {
    heroTyped.classList.add('ht-final', 'ht-done');
  } else {
    // Two lines = type line 1, erase it, type line 2 in its place.
    // One line = just type it once and let it stand.
    const swap = lines.length >= 2;
    if (swap) heroTyped.classList.add('ht-swap');
    const wrapChars = line => {
      const out = [];
      (function wrap(node) {
        Array.from(node.childNodes).forEach(n => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            for (const ch of n.textContent) {
              const s = document.createElement('span');
              s.className = 'htc';
              s.textContent = ch;
              frag.appendChild(s);
              out.push(s);
            }
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1 && !n.classList.contains('blink-dot')) {
            wrap(n);
          }
        });
      })(line);
      return out;
    };
    const l1 = swap ? wrapChars(lines[0]) : [];
    const l2 = wrapChars(swap ? lines[1] : lines[0]);
    const finalLine = swap ? lines[1] : lines[0];

    const heroDot = heroTyped.querySelector('.blink-dot');
    if (heroDot) heroDot.style.visibility = 'hidden';
    const caret = document.createElement('span');
    caret.className = 'ht-caret';
    caret.setAttribute('aria-hidden', 'true');
    lines[0].insertBefore(caret, lines[0].firstChild);

    function finishHero() {
      // Line 1 keeps its (invisible) space so the hero never shifts height.
      l1.forEach(c => c.classList.remove('on'));
      l2.forEach(c => c.classList.add('on'));
      caret.remove();
      if (heroDot) heroDot.style.visibility = '';
      heroTyped.classList.add('ht-done');
    }

    let phase = swap ? 'type1' : 'type2', i = 0;
    function typeHero() {
      // Hidden tab = throttled timers and no audience — show the finished headline.
      if (document.hidden) { finishHero(); return; }
      let delay;
      if (phase === 'type1') {
        if (i < l1.length) {
          l1[i].classList.add('on');
          l1[i].parentNode.insertBefore(caret, l1[i].nextSibling);
          i++;
          delay = 34 + Math.random() * 38;
        } else {
          phase = 'erase'; i = l1.length - 1;
          delay = 950;
        }
      } else if (phase === 'erase') {
        if (i >= 0) {
          l1[i].classList.remove('on');
          l1[i].parentNode.insertBefore(caret, l1[i]);
          i--;
          delay = 18 + Math.random() * 16;
        } else {
          phase = 'type2'; i = 0;
          finalLine.insertBefore(caret, finalLine.firstChild);
          delay = 280;
        }
      } else {
        if (i < l2.length) {
          l2[i].classList.add('on');
          l2[i].parentNode.insertBefore(caret, l2[i].nextSibling);
          i++;
          delay = 34 + Math.random() * 38;
        } else {
          finishHero();
          return;
        }
      }
      setTimeout(typeHero, delay);
    }
    setTimeout(typeHero, 450);
  }
}

/* ── PHOTO BANDS: parallax + progressive reveal ───────────
   The frame opens as it enters view and the image drifts against
   the scroll, so the full composition only resolves once you move.
   Transform-only, rAF-throttled, and skipped entirely for anyone
   who asked for reduced motion (they get the finished frame). */
(function initPhotoBands() {
  const bands = Array.from(document.querySelectorAll('.photo-band'));
  if (!bands.length) return;
  if (prefersReducedMotion) {
    bands.forEach(b => b.classList.add('pb-open'));
    return;
  }
  bands.forEach(b => b.classList.add('pb-armed'));

  const opener = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('pb-open'); opener.unobserve(e.target); }
    });
  }, { threshold: 0.2 });
  bands.forEach(b => opener.observe(b));

  let ticking = false;
  function drift() {
    ticking = false;
    const vh = window.innerHeight;
    for (const b of bands) {
      const r = b.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      const media = b.querySelector('.pb-media');
      if (!media) continue;
      // -1 (entering from below) .. 1 (leaving at top)
      const p = ((r.top + r.height / 2) - vh / 2) / ((vh + r.height) / 2);
      media.style.transform = 'translate3d(0,' + (p * 5).toFixed(2) + '%,0)';
    }
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(drift); }
  }, { passive: true });
  window.addEventListener('resize', drift, { passive: true });
  drift();
})();

/* ── LUXURY LAYER ─────────────────────────────────────────
   Micro-details: card spotlight, magnetic CTA, hover prefetch,
   label decode, live ticker. All rAF-throttled / passive, all
   skipped under prefers-reduced-motion where motion applies. */

/* Card spotlight — one delegated listener feeds --mx/--my */
if (!prefersReducedMotion && window.matchMedia('(hover: hover)').matches) {
  document.addEventListener('pointermove', e => {
    const card = e.target.closest && e.target.closest('.card,.pillar-card,.au-card,.buyer-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  /* Magnetic primary CTA — a 3px lean toward the pointer */
  document.addEventListener('pointermove', e => {
    const btn = e.target.closest && e.target.closest('.btn-primary');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    btn.style.transform = 'translate(' + (dx * 3).toFixed(1) + 'px,' + (dy * 3).toFixed(1) + 'px)';
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const btn = e.target.closest && e.target.closest('.btn-primary');
    if (btn) btn.style.transform = '';
  }, { passive: true });
}

/* Hover prefetch — internal pages start loading before the click */
(function initPrefetch() {
  const done = new Set();
  const prefetch = href => {
    if (done.has(href)) return;
    done.add(href);
    const l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = href;
    document.head.appendChild(l);
  };
  ['pointerover', 'touchstart', 'focusin'].forEach(evt =>
    document.addEventListener(evt, e => {
      const a = e.target.closest && e.target.closest('a[href^="/"]');
      if (!a) return;
      const href = a.getAttribute('href').split('#')[0];
      if (href && href !== location.pathname) prefetch(href);
    }, { passive: true }));
})();

/* Section-label decode — mono labels resolve like a terminal, once */
if (!prefersReducedMotion) {
  const GLYPHS = '01<>/\\|=+*#$%&';
  const decode = el => {
    const final = el.textContent;
    if (!final || final.length > 60 || el.dataset.decoded) return;
    el.dataset.decoded = '1';
    let frame = 0;
    const total = Math.min(18, final.length + 6);
    const timer = setInterval(() => {
      frame++;
      const solved = Math.floor(final.length * frame / total);
      let out = final.slice(0, solved);
      for (let i = solved; i < final.length; i++) {
        out += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (frame >= total) { clearInterval(timer); el.textContent = final; }
    }, 34);
  };
  const labelObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { decode(en.target); labelObs.unobserve(en.target); }
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.section-label .label-signal').forEach(l => labelObs.observe(l));
}

/* Live agent ticker — a clock that actually ticks */
(function initTicker() {
  const t = document.querySelector('.hero-ticker time');
  if (!t) return;
  const pad = n => String(n).padStart(2, '0');
  const set = () => {
    const d = new Date();
    t.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  };
  set();
  setInterval(set, 1000);
})();

/* ── SCROLL REVEAL ───────────────────────────────────────── */
if (prefersReducedMotion) {
  document.querySelectorAll('.reveal, .reveal-left').forEach(el => el.classList.add('is-visible'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal, .reveal-left').forEach(el => revealObserver.observe(el));
}

/* ── COUNTER ANIMATION (restarts on every re-entry) ─────── */
function animateCounter(el) {
  if (el.dataset.noCount !== undefined) return; // opt-out for ranges like "2–4 wk"
  const raw = el.dataset.original || el.textContent.trim();
  el.dataset.original = raw; // cache so we always re-read the true value
  const prefix = raw.match(/^[^\d]*/)?.[0] ?? '';
  const suffix = raw.match(/[^\d.]*$/)?.[0] ?? '';
  const num = parseFloat(raw.replace(/[^\d.]/g, ''));
  // Ranges/ratios ("2–4", "24/7") would count to a mashed number — leave them static.
  if (isNaN(num) || /\d\s*[–—\/]\s*\d/.test(raw) || prefersReducedMotion) return;

  const duration = 1200;
  const start = performance.now();
  const isDecimal = String(num).includes('.');
  el.setAttribute('aria-label', raw);

  const tick = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = num * ease;
    el.textContent = prefix + (isDecimal ? current.toFixed(1) : Math.floor(current)) + suffix;
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = raw;
  };
  requestAnimationFrame(tick);
}

/* Counter observer fires every entry — no unobserve so it restarts on re-entry */
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.metric-n, .result-n').forEach(animateCounter);
    }
  });
}, { threshold: 0.5 });

document.querySelectorAll('.hero-metrics, .result-card').forEach(el => counterObserver.observe(el));

/* ── TERMINAL TYPING (screen-reader safe) ────────────────── */
function initTerminalTyping(terminal) {
  if (prefersReducedMotion) return;

  const lines = Array.from(terminal.querySelectorAll('[data-type]'));
  if (!lines.length) return;

  lines.forEach(l => {
    l.dataset.full = l.textContent;
    l.setAttribute('aria-hidden', 'true');
    l.style.visibility = 'hidden';
    l.style.height = '0';
    l.style.overflow = 'hidden';
    l.style.margin = '0';
    l.style.padding = '0';
  });

  const liveRegion = document.createElement('div');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'false');
  liveRegion.className = 'sr-only';
  terminal.appendChild(liveRegion);

  let lineIndex = 0;
  let charIndex = 0;

  function typeLine() {
    if (lineIndex >= lines.length) return;
    const line = lines[lineIndex];
    const full = line.dataset.full;

    if (charIndex === 0) {
      line.style.visibility = '';
      line.style.height = '';
      line.style.overflow = '';
      line.style.margin = '';
      line.style.padding = '';
    }

    if (charIndex < full.length) {
      line.textContent = full.slice(0, charIndex + 1);
      charIndex++;
      setTimeout(typeLine, 18 + Math.random() * 20);
    } else {
      liveRegion.textContent = full;
      lineIndex++;
      charIndex = 0;
      setTimeout(typeLine, 180);
    }
  }

  const termObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      termObserver.disconnect();
      setTimeout(typeLine, 600);
    }
  }, { threshold: 0.3 });
  termObserver.observe(terminal);
}

document.querySelectorAll('.terminal[data-animate]').forEach(initTerminalTyping);

/* ── TIER COPY ───────────────────────────────────────────── */
const TIER_COPY = {
  siloed: {
    name: 'Siloed',
    heroSub: 'Break business data and intelligence silos — build connections faster and remove organizational barriers with expert consulting, training, and hands-on project management.',
    heroCta: 'Break the Silos Holding You Back →',
    heroCtaHref: '/tools/readiness-score?ref=audit',
    chipTagline: 'Your data silos are the constraint',
    sprintInsert: 'Disconnected data and fragmented teams are your binding constraint. Start with the Campaign Automation Audit to map exactly where the barriers are — before you build anything.',
  },
  emerging: {
    name: 'Emerging',
    heroSub: 'You have the foundation — now systematize it. Connect your campaign data, eliminate manual handoffs, and build automation that compounds across every channel.',
    heroCta: 'Build on Your Foundation →',
    heroCtaHref: '/automations',
    chipTagline: 'Ready to systematize',
    sprintInsert: 'Foundation sprints are available for your score. The Audit will confirm which workflow delivers the fastest ROI and prevent you from building on a shaky base.',
  },
  operational: {
    name: 'Operational',
    heroSub: 'You\'re running well. The next layer is optimization — close the gaps between your tools, reduce manual overhead, and compound your automation advantages across every campaign.',
    heroCta: 'Unlock the Next Level →',
    heroCtaHref: '/automations',
    chipTagline: 'Optimize for compounding leverage',
    sprintInsert: 'All sprints are unlocked for your score. Recommended options are highlighted based on your industry profile.',
  },
  agentic: {
    name: 'Agentic',
    heroSub: 'You\'re ahead of the curve. The next layer is intelligence — agentic systems that plan, adjust, and report without manual intervention. Let\'s build the infrastructure.',
    heroCta: 'Go Fully Agentic →',
    heroCtaHref: '/platform',
    chipTagline: 'Build agentic intelligence',
    sprintInsert: 'Full sprint catalogue available. The Campaign Strategy Portal gives you ongoing AI-generated intelligence that runs ahead of your campaigns — not behind them.',
  },
};

function getTierKey(score) {
  return score >= 85 ? 'agentic' : score >= 70 ? 'operational' : score >= 50 ? 'emerging' : 'siloed';
}

function clearReadinessScore() {
  RSCORE.clear();
  try { localStorage.removeItem('ca_funnel'); } catch(e) {}
  // NOTE: ca_plan (proposal cart) is intentionally preserved — it's an
  // independent shopping action, not part of the score/funnel state.
  window.location.reload();
}

/* ── READINESS SCORE PERSISTENCE + CHIP ─────────────── */
const RSCORE = {
  KEY: 'ca_readiness',
  save(data) { try { localStorage.setItem(this.KEY, JSON.stringify({...data, savedAt: Date.now()})); } catch(e){} },
  load() { try { const d = localStorage.getItem(this.KEY); return d ? JSON.parse(d) : null; } catch(e){ return null; } },
  clear() { try { localStorage.removeItem(this.KEY); } catch(e){} }
};

/* ── FUNNEL TRACKER ──────────────────────────────────── */
const FUNNEL = {
  KEY: 'ca_funnel',
  load()  { try { return JSON.parse(localStorage.getItem(this.KEY) || 'null') || {visited:[]}; } catch(e){ return {visited:[]}; } },
  save(d) { try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch(e){} },
  track(slug) {
    const d = this.load();
    if (!d.visited.includes(slug)) { d.visited.push(slug); this.save(d); }
  },
  setFlag(flag, val=true) { const d=this.load(); d[flag]=val; this.save(d); },
  /* Determine stage name based on score + visit history */
  stage() {
    const score = RSCORE.load();
    const d = this.load();
    const v = d.visited || [];
    if (!score || score.score === undefined) return 'audit';
    const tier = getTierKey(score.score);
    if (d.proposalSubmitted)                              return 'contractor';
    if (v.includes('request-proposals')||d.sprintsSelected) return 'proposals';
    if (v.includes('automations'))                 return 'proposals';
    if (v.includes('sprint-prep')||v.includes('training')) return 'sprints';
    if (tier==='siloed')                                  return 'training';
    return 'prep';
  },
  /* CTA config per stage, optionally influenced by score tier */
  cta(stg, tier) {
    const map = {
      audit:       { label:'Get your free score →',     href:'/tools/readiness-score',        next:null },
      training:    { label:'Explore Training →',         href:'/training',                     next:'training' },
      prep:        { label:'Build Sprint Foundation →',  href:'/resources/sprint-prep',        next:'sprint-prep' },
      sprints:     { label:'Browse Automations →',           href:'/automations', next:'automations' },
      proposals:   { label:'Get Proposals →',            href:'/request-proposals',            next:'request-proposals' },
      contractor:  { label:'Track Proposals →',          href:'/request-proposals',            next:null },
    };
    // Siloed tier gets training before sprint-prep
    if (stg==='prep' && tier==='siloed') return map.training;
    // Agentic/Operational can skip straight to proposals
    if (stg==='training' && (tier==='agentic'||tier==='operational')) return map.prep;
    return map[stg] || map.audit;
  }
};

/* Track current page slug on load */
(function trackCurrentPage(){
  const slug = window.location.pathname.replace(/^\/|\/$/g,'').split('/').pop() || 'home';
  FUNNEL.track(slug);
})();

/* Floating score chip — injects on every page if score exists */
(function injectScoreChip() {
  const data = RSCORE.load();
  if (!data || data.score === undefined) return;
  const tk = getTierKey(data.score);
  const copy = TIER_COPY[tk];

  const chip = document.createElement('a');
  chip.href = '/tools/readiness-score';
  chip.className = 'score-chip';
  chip.setAttribute('aria-label', `Your readiness score: ${data.score} out of 100, ${copy.name}. Click to view results.`);
  chip.innerHTML = `
    <div style="display:flex;align-items:baseline;gap:2px">
      <span class="score-chip-num">${data.score}</span>
      <span class="score-chip-denom">/100</span>
    </div>
    <div class="score-chip-meta">
      <span class="score-chip-tier">${copy.name}</span>
      <span class="score-chip-label">${copy.chipTagline}</span>
    </div>
    <span class="score-chip-retake">View results →</span>
  `;
  document.body.appendChild(chip);
})();

/* Nav — score badge + funnel-aware CTA + next-step highlight */
(function updateNavFunnel() {
  const scoreData = RSCORE.load();
  const hasScore  = scoreData && scoreData.score !== undefined;
  const tier      = hasScore ? getTierKey(scoreData.score) : 'siloed';
  const stg       = FUNNEL.stage();
  const ctaCfg    = FUNNEL.cta(stg, tier);

  /* 1 — Single, state-aware nav CTA:
         no score  → "Get your free score →"  (Readiness Score — the free hook)
         has score → the funnel stage's next action (FUNNEL.cta drives label+href,
                     so post-score visitors advance: prep → sprints → proposals) */
  /* One persistent front door site-wide (Oct 2026 growth plan): the header
     button is always "Book your Audit" — funnel personalization now applies
     only to in-page CTAs, never the header. */
  const navCta = { href: '/solutions/campaign-audit#request', text: 'Book your Audit →' };

  document.querySelectorAll('a.nav-cta, a.nav-cta-yellow').forEach(el => {
    el.href = navCta.href;
    el.textContent = navCta.text;
    el.className = 'nav-cta-yellow';
    el.removeAttribute('role');
  });
  // Remove any second button injected by the previous two-CTA model (idempotent)
  document.querySelectorAll('a.nav-cta-audit').forEach(el => el.remove());

  /* 2 — Mobile CTA mirrors desktop (single button) */
  const mobileCtaText = 'Book your Audit →';
  document.querySelectorAll('a.mobile-cta').forEach(el => {
    if (el.classList.contains('mobile-cta-audit')) return; // legacy injected — removed below
    el.href = navCta.href;
    el.textContent = mobileCtaText;
    el.classList.add('mobile-cta-yellow');
  });
  document.querySelectorAll('a.mobile-cta-audit').forEach(el => el.remove());

  /* 3 — (removed) Legacy tier-based Solutions-dropdown personalization: every page
         now uses the fixed mega menu (Offerings + Who-we-help), which this block
         explicitly skipped — it could never execute. */

  /* 4 — Highlight recommended next nav link */
  if (ctaCfg.next) {
    document.querySelectorAll('nav[aria-label="Main navigation"] a, nav.mobile-menu a').forEach(a => {
      const path = (a.getAttribute('href') || '').replace(/^\/|\/$/g,'');
      if (path === ctaCfg.next || path.endsWith('/'+ctaCfg.next)) {
        a.classList.add('nav-next-step');
      }
    });
  }
})();

/* (Removed legacy score-gating + lock-overlay/hero-insert code that targeted the
   old [data-min-score] / #sprint-hero-insert-target sprint cards. The current
   unified catalog uses application filters instead — no markup uses those hooks.) */

/* Swap hero language based on tier — runs on any page with .hero-sub */
(function injectTierLanguage() {
  const data = RSCORE.load();
  if (!data || data.score === undefined) return;
  const copy = TIER_COPY[getTierKey(data.score)];

  // Homepage / landing hero subtext
  const heroSub = document.querySelector('.hero-sub');
  if (heroSub) {
    heroSub.textContent = copy.heroSub;
    heroSub.setAttribute('data-tier-personalized', 'true');
  }

  // Primary hero CTA button — only swap if it still points to default destinations
  const defaultHrefs = ['/solutions/campaign-audit', '/get-started', '/tools/readiness-score'];
  const heroCta = document.querySelector('.hero-actions .btn-primary');
  if (heroCta && defaultHrefs.some(h => heroCta.getAttribute('href') === h)) {
    heroCta.textContent = copy.heroCta;
    heroCta.href = copy.heroCtaHref;
  }
})();

/* Sprints catalog — personalised readiness banner at the top of the page.
   If the visitor has a saved Readiness Score, show their result and focus
   them on what to fix first (their binding constraint) before they browse. */
(function injectSprintsResultsBanner(){
  const path = window.location.pathname.replace(/\/+$/, '');
  if (!/\/solutions\/automation-sprints$/.test(path)) return;

  const anchor = document.querySelector('.cat-filter-wrap');
  if (!anchor || document.querySelector('.rs-sprints-banner')) return;

  const data = RSCORE.load();
  const hasScore = data && data.score !== undefined;

  const tierKey  = hasScore ? getTierKey(data.score) : null;
  const copy     = hasScore ? (TIER_COPY[tierKey] || {}) : {};
  const tierName = copy.name || (data && data.tier) || '';

  // Binding constraint = the weakest of the five scored dimensions
  const CONSTRAINT = {
    demo:    { title: 'Data access is your ceiling',                          focus: 'Get every channel owner self-serve access to campaign data before you scale automation.', sprint: 'Data Access & Dashboards', anchor: 'sprint-data-access' },
    instr:   { title: 'Measurement gaps are blocking automation quality',     focus: 'Fix conversion tracking first, so automation optimises against clean signals.', sprint: 'Measurement Repair', anchor: 'sprint-measurement' },
    std:     { title: 'Inconsistent structure limits what automation can touch', focus: 'Lock down naming and launch process so automation can reliably act.', sprint: 'Campaign Structure & Naming', anchor: 'sprint-structure' },
    gov:     { title: 'No clear ownership means automation drifts',            focus: 'Name a single automation owner before you add more rules.', sprint: 'Automation Governance', anchor: 'sprint-governance' },
    tooling: { title: 'Tooling gaps cap your automation ceiling',             focus: 'Integrate your data sources so automation has a complete signal to act on.', sprint: 'Data Pipeline & Integration', anchor: 'sprint-data-pipeline' }
  };
  let cKey = null, cPct = Infinity;
  const dims = (hasScore && data.dims) || {};
  for (const k of Object.keys(CONSTRAINT)) {
    const d = dims[k];
    if (d && d.max) { const p = d.raw / d.max; if (p < cPct) { cPct = p; cKey = k; } }
  }
  const con = cKey ? CONSTRAINT[cKey] : null;

  if (!document.getElementById('rsb-css')) {
    const st = document.createElement('style');
    st.id = 'rsb-css';
    st.textContent =
      '.rs-sprints-banner{border:1px solid rgba(var(--signal-rgb),.28);border-left:3px solid var(--signal);background:linear-gradient(180deg,rgba(var(--signal-rgb),.05),rgba(var(--signal-rgb),0));border-radius:6px;padding:22px 26px;margin:8px 0 36px}' +
      '.rsb-head{display:flex;align-items:center;gap:20px;flex-wrap:wrap}' +
      '.rsb-score{display:flex;align-items:baseline;font-family:var(--f-display);line-height:1}' +
      '.rsb-num{font-size:42px;font-weight:800;color:var(--signal)}' +
      '.rsb-denom{font-size:17px;color:var(--mist);margin-left:2px}' +
      '.rsb-meta{flex:1;min-width:150px}' +
      '.rsb-eyebrow{font-family:var(--f-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mist);margin-bottom:5px}' +
      '.rsb-tier{font-size:16px;font-weight:600;color:var(--bone)}' +
      '.rsb-link{font-family:var(--f-mono);font-size:12px;color:var(--signal);text-decoration:none;letter-spacing:.04em;white-space:nowrap}' +
      '.rsb-link:hover{text-decoration:underline}' +
      '.rsb-body{margin-top:18px;padding-top:18px;border-top:1px solid var(--border)}' +
      '.rsb-constraint{font-size:15px;color:var(--mist2);line-height:1.6;margin:0 0 10px}' +
      '.rsb-constraint strong{color:var(--bone)}' +
      '.rsb-focus-label{display:inline-block;font-family:var(--f-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--signal);margin-right:10px;border:1px solid rgba(var(--signal-rgb),.3);border-radius:999px;padding:3px 9px;vertical-align:middle}' +
      '.rsb-insert{font-size:14px;color:var(--mist);line-height:1.6;margin:0}' +
      '.rsb-score-pending .rsb-num{color:var(--mist)}' +
      '.rsb-cta-btn{display:inline-block;background:var(--signal);color:var(--on-signal);font-family:var(--f-mono);font-size:12px;font-weight:600;letter-spacing:.04em;padding:11px 18px;border-radius:4px;text-decoration:none;white-space:nowrap;transition:opacity .15s}' +
      '.rsb-cta-btn:hover{opacity:.85}' +
      '.rsb-rec{font-size:14px;color:var(--mist2);margin:10px 0 0}' +
      '.rsb-rec-link{color:var(--signal);text-decoration:none;font-weight:600}' +
      '.rsb-rec-link:hover{text-decoration:underline}' +
      '@media(max-width:560px){.rsb-num{font-size:34px}.rsb-link,.rsb-cta-btn{width:100%;text-align:center}}';
    document.head.appendChild(st);
  }

  // Scored state and pending state share one layout
  const scoreHtml = hasScore
    ? '<div class="rsb-score"><span class="rsb-num">' + data.score + '</span><span class="rsb-denom">/100</span></div>'
    : '<div class="rsb-score rsb-score-pending"><span class="rsb-num">—</span><span class="rsb-denom">/100</span></div>';

  const tierLine = hasScore
    ? (tierName + ' tier' + (copy.chipTagline ? ' · ' + copy.chipTagline : ''))
    : 'Not scored yet';

  const headRight = hasScore
    ? '<a class="rsb-link" href="/tools/readiness-score">View full results →</a>'
    : '<a class="rsb-cta-btn" href="/tools/readiness-score">Get your free score →</a>';

  const bodyHtml = hasScore
    ? ((con ? '<p class="rsb-constraint"><span class="rsb-focus-label">Focus first</span><strong>' + con.title + '.</strong> ' + con.focus + '</p>' : '') +
       (con && con.sprint ? '<p class="rsb-rec">Recommended first sprint: <a class="rsb-rec-link" href="#' + con.anchor + '">' + con.sprint + ' →</a></p>' : '') +
       (copy.sprintInsert ? '<p class="rsb-insert">' + copy.sprintInsert + '</p>' : ''))
    : ('<p class="rsb-constraint"><span class="rsb-focus-label">Focus first</span><strong>Pending.</strong> Take the free Readiness Score to unlock your binding constraint, the one thing to fix first, and a prioritised sprint plan.</p>' +
       '<p class="rsb-insert">It takes about four minutes. You\'ll know your tier, your focus area, and which sprints to run first, so you browse this catalog with a plan instead of a guess.</p>');

  const banner = document.createElement('div');
  banner.className = 'rs-sprints-banner' + (hasScore ? '' : ' is-pending');
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', 'Your readiness results and where to focus');
  banner.innerHTML =
    '<div class="rsb-head">' + scoreHtml +
      '<div class="rsb-meta">' +
        '<div class="rsb-eyebrow">Your readiness results</div>' +
        '<div class="rsb-tier">' + tierLine + '</div>' +
      '</div>' +
      headRight +
    '</div>' +
    '<div class="rsb-body">' + bodyHtml + '</div>';

  anchor.parentNode.insertBefore(banner, anchor);
})();

/* (Removed legacy .sprint-card proposal multi-select + stage-filter IIFEs and
   their SPRINT_META map. The unified catalog at /automations
   ships its own inline application filter and ca_plan proposal tray.) */

/* ── PARALLAX — hero only, desktop only ──────────────────── */
const heroSection = document.querySelector('.hero');
if (heroSection && !prefersReducedMotion) {
  const limeOrb = heroSection.querySelector('.orb-lime');
  const boneOrb = heroSection.querySelector('.orb-bone');
  const heroMetrics = heroSection.querySelector('.hero-metrics');

  const onParallaxScroll = () => {
    if (window.innerWidth < 900) return;
    const scrollY = window.scrollY;
    if (scrollY > window.innerHeight) return;
    if (limeOrb) limeOrb.style.transform = `translate(0,${scrollY * 0.06}px)`;
    if (boneOrb) boneOrb.style.transform = `translate(0,${scrollY * 0.04}px)`;
    if (heroMetrics) heroMetrics.style.transform = `translateY(${scrollY * 0.03}px)`;
  };

  window.addEventListener('scroll', onParallaxScroll, { passive: true });
}

/* ── SCROLL SNAP ARMING ──────────────────────────────────────
   CSS scopes scroll-snap behind html.snap-on. Arming only after the full
   load event stops the browser from snapping the viewport to a mid-page
   section while fonts/SVG/100vh layouts are still settling — which used to
   land first-time visitors halfway down the page. If the viewport drifted
   during load on a fresh visit (no hash, no user scroll), restore the top. */
(function armScrollSnap() {
  let userScrolled = false;
  const noteScroll = () => { userScrolled = true; };
  ['wheel', 'touchstart', 'keydown'].forEach(e =>
    window.addEventListener(e, noteScroll, { passive: true, once: true }));

  const arm = () => {
    const navEntry = performance.getEntriesByType('navigation')[0];
    const navType = navEntry ? navEntry.type : 'navigate';
    // Fresh navigation only — reload/back-forward keep the browser's restored position.
    if (navType === 'navigate' && !location.hash && !userScrolled && window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
    document.documentElement.classList.add('snap-on');
  };
  if (document.readyState === 'complete') setTimeout(arm, 60);
  else window.addEventListener('load', () => setTimeout(arm, 60), { once: true });
})();

/* ── SCROLL SNAP INDICATOR ───────────────────────────────── */
if (window.innerWidth >= 900) {
  const snapSections = document.querySelectorAll('.snap-sec');
  if (snapSections.length > 1) {
    const indicator = document.createElement('nav');
    indicator.className = 'snap-indicator';
    indicator.setAttribute('aria-label', 'Page sections');

    snapSections.forEach((section, i) => {
      const dot = document.createElement('button');
      dot.className = 'snap-dot';
      dot.setAttribute('aria-label', `Go to section ${i + 1}`);
      dot.addEventListener('click', () => section.scrollIntoView({ behavior: 'smooth' }));
      indicator.appendChild(dot);
    });

    document.body.appendChild(indicator);

    const dots = Array.from(indicator.querySelectorAll('.snap-dot'));
    const dotObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = Array.from(snapSections).indexOf(entry.target);
          dots.forEach((d, i) => d.classList.toggle('active', i === idx));
        }
      });
    }, { threshold: 0.5 });

    snapSections.forEach(s => dotObserver.observe(s));
    if (dots[0]) dots[0].classList.add('active');
  }
}

/* ── PILLAR NAV ACTIVE STATE ─────────────────────────────── */
const pillarLinks = document.querySelectorAll('.pillar-nav a[href^="#"]');
if (pillarLinks.length) {
  pillarLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      pillarLinks.forEach(l => { l.classList.remove('active'); l.removeAttribute('aria-current'); });
      this.classList.add('active');
      this.setAttribute('aria-current', 'location');
      const target = document.querySelector(this.getAttribute('href'));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        pillarLinks.forEach(l => {
          const match = l.getAttribute('href') === '#' + id;
          l.classList.toggle('active', match);
          if (match) l.setAttribute('aria-current', 'location');
          else l.removeAttribute('aria-current');
        });
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });

  document.querySelectorAll('.article-section[id]').forEach(s => observer.observe(s));
}

/* ── STAGGER GRID CHILDREN ───────────────────────────────── */
if (!prefersReducedMotion) {
  document.querySelectorAll('.grid-3[data-stagger], .grid-4[data-stagger], .buyer-router[data-stagger]').forEach(grid => {
    const children = Array.from(grid.children);
    children.forEach((child, i) => {
      child.classList.add('reveal');
      child.classList.add(`reveal-delay-${Math.min(i + 1, 5)}`);
    });
    children.forEach(child => {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) { entry.target.classList.add('is-visible'); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.08 });
      obs.observe(child);
    });
  });
}
