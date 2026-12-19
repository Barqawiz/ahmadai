// Minimalist Founder Portfolio Engine (Client-Side Markdown + JSON Loader)
// Experimental Interactive Data Science & Multi-Agent Research Edition
// Reads ./content/site.json and ./content/<section>/*.md via fetch(), with automatic
// fallback to window.__CONTENT_FALLBACK__ if opened locally via file://.

(function () {
  'use strict';

  const CACHE_VER = '20261219r';
  const STORAGE_SURFACE_KEY = 'ahmadai_surface';
  const STORAGE_SIM_MODE_KEY = 'ahmadai_sim_mode';

  function readPref(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writePref(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {}
  }

  // Shared controller hooks for Command-K and cross-component triggers
  const labController = {
    setSimMode: null,
    openTeachModal: null,
    triggerHeroPulse: null,
    toggleSurface: null,
    copyEmail: null
  };

  /* ---------- 1. Resource Loader (HTTP fetch + file:// fallback) ---------- */
  async function loadText(path) {
    try {
      const sep = path.includes('?') ? '&' : '?';
      const res = await fetch(`${path}${sep}v=${CACHE_VER}`);
      if (res.ok) return await res.text();
    } catch (_) {}
    if (window.__CONTENT_FALLBACK__ && window.__CONTENT_FALLBACK__[path]) {
      return window.__CONTENT_FALLBACK__[path];
    }
    throw new Error('Could not load resource: ' + path);
  }

  async function loadJSON(path) {
    const raw = await loadText(path);
    return JSON.parse(raw);
  }

  /* ---------- 2. Lightweight Frontmatter + Markdown Parser ---------- */
  function parseMarkdownDoc(raw) {
    const meta = {};
    let body = raw.trim();

    if (body.startsWith('---')) {
      const endIdx = body.indexOf('\n---', 3);
      if (endIdx !== -1) {
        const fmLines = body.slice(3, endIdx).trim().split(/\r?\n/);
        body = body.slice(endIdx + 4).trim();
        let currentListKey = null;

        fmLines.forEach(line => {
          if (/^\s*-\s+/.test(line) && currentListKey) {
            meta[currentListKey].push(line.replace(/^\s*-\s+/, '').trim());
          } else {
            const colon = line.indexOf(':');
            if (colon !== -1) {
              const key = line.slice(0, colon).trim();
              let val = line.slice(colon + 1).trim();
              if (!val) {
                meta[key] = [];
                currentListKey = key;
              } else {
                currentListKey = null;
                val = val.replace(/^"(.*)"$/, '$1').replace(/\\"/g, '"');
                if (val === 'true') meta[key] = true;
                else if (val === 'false') meta[key] = false;
                else meta[key] = val;
              }
            }
          }
        });
      }
    }

    return { meta, body };
  }

  function formatInlineMarkdown(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a class="ext-link" href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function renderLinks(linksArray, extraStyle) {
    if (!Array.isArray(linksArray) || !linksArray.length) return '';
    const items = linksArray.map(entry => {
      const parts = entry.split('|').map(s => s.trim());
      const label = parts[0];
      const url = parts[1] || '#';
      const lang = parts[2] || '';
      if (lang === 'ar') {
        const cleanAr = label.replace(/\s*↗$/, '');
        return `<a class="ext-link" href="${url}" target="_blank" rel="noopener"><span lang="ar" dir="rtl" style="font-family:var(--arabic);">${cleanAr}</span> ↗</a>`;
      }
      return `<a class="ext-link" href="${url}" target="_blank" rel="noopener">${label}</a>`;
    }).join('');
    return `<div class="inline-links"${extraStyle ? ` style="${extraStyle}"` : ''}>${items}</div>`;
  }

  /* ---------- 3. Section Renderers ---------- */
  function renderKineticHeadline(container, rawHeadline) {
    const tokens = [];
    const regex = /==(.+?)==|(\S+)/g;
    let m;
    while ((m = regex.exec(rawHeadline)) !== null) {
      if (m[1]) {
        m[1].split(/\s+/).forEach(w => tokens.push({ word: w, highlight: true }));
      } else if (m[2]) {
        tokens.push({ word: m[2], highlight: false });
      }
    }
    container.innerHTML = tokens.map((t, idx) => {
      const delay = (0.06 + idx * 0.042).toFixed(3);
      const cls = t.highlight ? 'word-inner hl' : 'word-inner';
      return `<span class="word-mask"><span class="${cls}" style="animation-delay:${delay}s">${t.word}</span></span>`;
    }).join(' ');
  }

  function renderMetricVizSvg(idx) {
    if (idx === 0) {
      // 80% time reclaimed: positive upward-sweeping 80% efficiency gauge arc + checkmark
      // Semicircle r=19 -> arc length = pi * 19 = 59.69; 80% filled -> dashoffset = 11.94
      return `
        <svg class="metric-viz" viewBox="0 0 82 28" aria-hidden="true">
          <path class="viz-area" d="M 37 24 A 19 19 0 0 1 75 24 Z" />
          <path class="viz-track" d="M 37 24 A 19 19 0 0 1 75 24" stroke-width="3.2" stroke-linecap="round" />
          <path class="viz-primary metric-gauge-arc" d="M 37 24 A 19 19 0 0 1 75 24" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="59.69" stroke-dashoffset="59.69" />
          <polyline class="viz-primary metric-gauge-check" points="50.5,19.2 54.3,22.8 61.8,14.8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="opacity:0; transition:opacity 0.35s ease;" />
        </svg>`;
    }
    if (idx === 1) {
      // 153K+ cumulative package adoption curve
      return `
        <svg class="metric-viz" viewBox="0 0 82 28" aria-hidden="true">
          <path class="viz-area" d="M 4 25 C 22 24, 34 21, 48 14 C 60 8, 68 5, 77 4 L 77 26 L 4 26 Z" />
          <path class="viz-primary metric-spark-path" d="M 4 25 C 22 24, 34 21, 48 14 C 60 8, 68 5, 77 4" stroke-width="2" stroke-linecap="round" stroke-dasharray="90" stroke-dashoffset="90" />
          <circle class="viz-dot lit-accent" cx="77" cy="4" r="2.8" />
        </svg>`;
    }
    // 12 Live hospital sites constellation (6x2 matrix)
    let dots = '';
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        const cx = 10 + c * 12.8;
        const cy = 8 + r * 12;
        dots += `<circle class="viz-dot hosp-dot" cx="${cx.toFixed(1)}" cy="${cy}" r="2.8" />`;
      }
    }
    return `<svg class="metric-viz" viewBox="0 0 82 28" aria-hidden="true">${dots}</svg>`;
  }

  function renderAdvisorySection(sectionEl, containerEl, doc) {
    const { meta, body } = doc;
    if (meta.enabled === false) return;
    sectionEl.hidden = false;

    const formattedTitle = (meta.title || '').replace(/==(.+?)==/g, '<span class="hl">$1</span>');

    const pluginsHtml = (meta.plugins || []).map((row, idx) => {
      const parts = row.split('|').map(s => s.trim());
      const [title, store, iconPath, url] = parts;
      return `
        <a class="plugin-pill" data-wire-idx="${idx}" href="${url || '#'}" target="_blank" rel="noopener">
          <div class="plugin-brand">
            <img src="${iconPath || ''}" alt="${store || title || ''}" loading="lazy" />
            <div class="plugin-text">
              <strong>${title || ''}</strong>
              <span>${store || ''}</span>
            </div>
          </div>
          <span class="plugin-live">Live ↗</span>
        </a>`;
    }).join('');

    containerEl.innerHTML = `
      <div class="advisory-shell spotlight-card reveal-el">
        <div class="adv-copy">
          <span class="kept-kicker" style="margin-bottom:6px;">${meta.eyebrow || ''}</span>
          <h2>${formattedTitle}</h2>
          <p>${formatInlineMarkdown(body)}</p>
          <div class="adv-cta-actions">
            <a class="btn-primary-cta magnetic-el" href="${meta.ctaUrl || '#'}">${meta.ctaLabel || 'Work With Me →'}</a>
            <a class="btn-llms" href="./llms.txt" target="_blank" rel="noopener">llms.txt ↗</a>
          </div>
        </div>

        <div class="mcp-visual" aria-label="SEO to AI Agent MCP Architecture">
          <div class="mcp-origin">
            <strong>${meta.sourceNodeTitle || 'Your Site'}</strong>
            <code>${meta.sourceNodeSub || 'MCP + llms.txt'}</code>
          </div>
          <svg class="mcp-wires" viewBox="0 0 62 96" aria-hidden="true">
            <path id="mcp-wire-0" class="wire-path" d="M 4 48 C 28 48, 30 22, 58 22" />
            <path id="mcp-wire-1" class="wire-path" d="M 4 48 C 28 48, 30 74, 58 74" />
            <circle class="wire-packet-navy" r="2.7">
              <animateMotion dur="2.1s" repeatCount="indefinite" path="M 4 48 C 28 48, 30 22, 58 22" />
            </circle>
            <circle class="wire-packet-terra" r="2.7">
              <animateMotion dur="2.4s" begin="0.85s" repeatCount="indefinite" path="M 4 48 C 28 48, 30 74, 58 74" />
            </circle>
            <circle cx="4" cy="48" r="3.2" fill="var(--accent-primary)" />
            <circle cx="58" cy="22" r="3.2" fill="var(--accent-primary)" />
            <circle cx="58" cy="74" r="3.2" fill="var(--accent-terra)" />
          </svg>
          <div class="mcp-mobile-arrow" aria-hidden="true">↓ MCP · llms.txt ↓</div>
          <div class="plugins-stack">${pluginsHtml}</div>
        </div>
      </div>`;

    containerEl.querySelectorAll('.plugin-pill').forEach(pill => {
      const idx = pill.dataset.wireIdx;
      const wire = containerEl.querySelector(`#mcp-wire-${idx}`);
      if (!wire) return;
      pill.addEventListener('mouseenter', () => wire.classList.add('active-wire'));
      pill.addEventListener('mouseleave', () => wire.classList.remove('active-wire'));
    });
  }

  function renderExperienceItem(doc, index) {
    const { meta, body } = doc;
    const isOpen = Boolean(meta.open);
    const bullets = body
      .split(/\r?\n/)
      .filter(l => l.trim().startsWith('- '))
      .map((l, idx) => `<li style="transition-delay:${idx * 55}ms">${formatInlineMarkdown(l.replace(/^- /, '').trim())}</li>`)
      .join('');

    const hasImage = Boolean(meta.image);
    const contentClass = hasImage ? 'acc-content' : 'acc-content single-col';
    const stationNum = String(index + 1).padStart(2, '0');

    return `
      <div class="acc-item spotlight-card reveal-el${isOpen ? ' open' : ''}" style="transition-delay:${index * 75}ms">
        <span class="acc-node" aria-hidden="true">${stationNum}</span>
        <button type="button" class="acc-trigger" aria-expanded="${isOpen}">
          <div class="acc-role">
            <strong>${meta.company || ''}</strong>
            <span>${meta.role || ''}</span>
          </div>
          <div class="acc-summary">${meta.summary || ''}</div>
          <div class="acc-right">
            <span class="badge-pill">${meta.badge || ''}</span>
            <span class="plus-icon" aria-hidden="true">+</span>
          </div>
        </button>
        <div class="acc-body">
          <div class="acc-inner">
            <div class="${contentClass}">
              <div>
                <ul class="detail-points">${bullets}</ul>
                ${renderLinks(meta.links)}
              </div>
              ${hasImage ? `<img class="acc-photo" src="${meta.image}" alt="${meta.imageAlt || meta.company || ''}" loading="lazy" />` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderProjectCard(doc, index) {
    const { meta, body } = doc;
    const arBadge = meta.arabicBadge
      ? `<div class="arabic-badge" lang="ar" dir="rtl">${meta.arabicBadge}</div>`
      : '';
    return `
      <article class="proj-card spotlight-card reveal-el" style="transition-delay:${index * 85}ms">
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          ${arBadge}
          <p>${formatInlineMarkdown(body)}</p>
        </div>
        ${renderLinks(meta.links, 'margin-top:0;')}
      </article>`;
  }

  function renderAppDock(appsData) {
    const iconsHtml = (appsData.apps || []).map(app => {
      const arClass = app.lang === 'ar' ? ' ar' : '';
      const dirAttr = app.lang === 'ar' ? ' lang="ar" dir="rtl"' : '';
      return `
        <a class="dock-app" href="${app.url}" target="_blank" rel="noopener" aria-label="${app.name}">
          <span class="dock-tooltip${arClass}"${dirAttr}>${app.name}</span>
          <img src="${app.icon}" alt="${app.name}" loading="lazy" />
        </a>`;
    }).join('');

    const catIconHtml = appsData.catalogLinkIcon
      ? `<img class="dock-cat-icon" width="14" height="14" src="${appsData.catalogLinkIcon}?v=${CACHE_VER}" alt="" aria-hidden="true" />`
      : '';

    return `
      <div>
        <span class="kept-kicker" style="margin-bottom:4px;">${appsData.eyebrow || ''}</span>
        <strong style="font-family:var(--heading); font-size:18px; display:block;">${appsData.title || ''}</strong>
        <span style="font-size:13.5px; color:var(--ink-soft);">${appsData.subtitle || ''}</span>
      </div>
      <div class="dock-icons" id="dock-icons">${iconsHtml}</div>
      <a class="ext-link dock-catalog-link" href="${appsData.catalogLinkUrl}" target="_blank" rel="noopener">${catIconHtml}<span>${appsData.catalogLinkLabel}</span></a>`;
  }

  function renderAcademicCard(doc, index) {
    const { meta, body } = doc;
    const mediaHtml = meta.mediaUrl
      ? `<a class="yt-mini" href="${meta.mediaUrl}" target="_blank" rel="noopener">
           <img src="${meta.mediaThumb}" alt="${meta.mediaTitle || ''}" loading="lazy" />
           <div>
             <strong style="font-size:13.5px; display:block;">${meta.mediaTitle || ''}</strong>
             <span style="font-family:var(--mono); font-size:11px; color:var(--accent-primary);">${meta.mediaSubtitle || ''}</span>
           </div>
         </a>`
      : '';
    const bodyHtml = body ? `<p>${formatInlineMarkdown(body)}</p>` : '';

    return `
      <article class="kept-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms">
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          ${bodyHtml}
          ${mediaHtml}
        </div>
        ${renderLinks(meta.links, 'margin-top:0;')}
      </article>`;
  }

  function renderCredentialCard(doc) {
    const { meta, body } = doc;
    return `
      <article class="kept-card spotlight-card reveal-el" style="transition-delay:140ms">
        <div>
          <span class="kept-kicker">${meta.eyebrow || ''}</span>
          <h3>${meta.title || ''}</h3>
          <p>${formatInlineMarkdown(body)}</p>
          <video class="cert-video" controls preload="none" poster="${meta.poster || ''}" playsinline>
            <source src="${meta.video || ''}" type="video/mp4" />
          </video>
        </div>
        <span class="kept-footer">${meta.footerText || ''}</span>
      </article>`;
  }

  function renderNewsCard(doc, index) {
    const { meta, body } = doc;
    const inner = `
      <div>
        <div class="news-logo-bar">
          <img src="${meta.logo}" alt="${meta.logoAlt || ''}" style="height:${meta.logoHeight || '22px'}; width:auto; max-width:${meta.logoMaxWidth || '185px'};" />
          <span class="news-date">${meta.date || ''}</span>
        </div>
        <h3>${meta.title || ''}</h3>
        <p>${formatInlineMarkdown(body)}</p>
      </div>
      ${renderLinks(meta.links, 'margin-top:0; gap:10px;')}`;

    if (meta.cardUrl && (!meta.links || meta.links.length <= 1)) {
      const singleLabel = (meta.links && meta.links[0]) ? meta.links[0].split('|')[0].trim() : 'Read Article ↗';
      return `
        <a class="news-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms" href="${meta.cardUrl}" target="_blank" rel="noopener">
          <div>
            <div class="news-logo-bar">
              <img src="${meta.logo}" alt="${meta.logoAlt || ''}" style="height:${meta.logoHeight || '22px'}; width:auto; max-width:${meta.logoMaxWidth || '185px'};" />
              <span class="news-date">${meta.date || ''}</span>
            </div>
            <h3>${meta.title || ''}</h3>
            <p>${formatInlineMarkdown(body)}</p>
          </div>
          <span class="ext-link" style="width:fit-content;">${singleLabel}</span>
        </a>`;
    }

    return `<div class="news-card spotlight-card reveal-el" style="transition-delay:${index * 90}ms">${inner}</div>`;
  }

  function sendSignUpEvent(placement) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'sign_up', {
        method: 'newsletter',
        placement: placement || 'portfolio_card',
        offer: 'agent_guide',
        page_path: window.location.pathname,
        transport_type: 'beacon'
      });
    }
  }

  function renderAndMountNewsletter(sectionEl, cardEl, doc) {
    const { meta, body } = doc;
    if (meta.enabled === false) return;

    sectionEl.hidden = false;
    const placeholder = meta.placeholder || 'you@company.com';
    const buttonText = meta.buttonText || 'Subscribe';
    const formAction = meta.formAction || '';

    cardEl.innerHTML = `
      <div class="nl-copy">
        <span class="kept-kicker">${meta.eyebrow || 'Newsletter'}</span>
        <h2>${meta.title || ''}</h2>
        <p>${formatInlineMarkdown(body)}</p>
      </div>
      <div class="nl-form-col">
        <div class="nl-form-host">
          <div id="kit-embed-mount"></div>
          <form id="kit-fallback-form" class="nl-fallback" action="${formAction}" method="post">
            <label for="nl-email-input" class="sr-only">Email address</label>
            <div class="formkit-fields">
              <div class="formkit-field">
                <input
                  id="nl-email-input"
                  class="formkit-input"
                  type="email"
                  name="email_address"
                  placeholder="${placeholder}"
                  autocomplete="email"
                  autocapitalize="none"
                  spellcheck="false"
                  required
                />
              </div>
              <button type="submit" class="formkit-submit">${buttonText}</button>
            </div>
          </form>
        </div>
        ${meta.note ? `<p class="nl-note">${meta.note}</p>` : ''}
      </div>`;

    const fallback = document.getElementById('kit-fallback-form');
    const mount = document.getElementById('kit-embed-mount');
    if (fallback) {
      fallback.addEventListener('submit', () => sendSignUpEvent('portfolio_card'));
    }

    if (mount && meta.kitScriptSrc && window.location.protocol !== 'file:') {
      const tracked = new WeakSet();
      const observer = new MutationObserver(() => {
        const form = mount.querySelector('form.formkit-form');
        if (!form) return;
        const input = form.querySelector('.formkit-input[name="email_address"]');
        if (input && input.placeholder !== placeholder) {
          input.placeholder = placeholder;
          input.setAttribute('aria-label', 'Email address');
          input.setAttribute('autocomplete', 'email');
          input.setAttribute('inputmode', 'email');
          input.setAttribute('autocapitalize', 'none');
          input.setAttribute('spellcheck', 'false');
        }
        if (input && fallback && !fallback.hidden) {
          const typed = fallback.elements.email_address;
          if (typed && typed.value && !input.value) input.value = typed.value;
          if (document.activeElement === typed) input.focus({ preventScroll: true });
          fallback.hidden = true;
        }
        form.querySelectorAll('[data-group="alert"]').forEach(a => a.setAttribute('aria-live', 'polite'));
        const label = form.querySelector('.formkit-submit > span');
        if (label && label.textContent !== buttonText) label.textContent = buttonText;
        if (!tracked.has(form)) {
          tracked.add(form);
          form.addEventListener('submit', () => sendSignUpEvent('portfolio_card'));
        }
      });
      observer.observe(mount, { childList: true, subtree: true });

      const script = document.createElement('script');
      script.src = meta.kitScriptSrc;
      script.async = true;
      if (meta.kitUid) script.setAttribute('data-uid', meta.kitUid);
      mount.appendChild(script);
    }
  }

  /* ---------- 4. Dual-Surface Circular Iris Toggle (Paper / Graphite Lab) ---------- */
  function initSurfaceIrisToggle() {
    const btn = document.getElementById('btn-surface');
    if (!btn) return;

    const savedSurface = readPref(STORAGE_SURFACE_KEY);
    if (savedSurface === 'lab') {
      document.documentElement.dataset.surface = 'lab';
    } else if (savedSurface === 'paper') {
      delete document.documentElement.dataset.surface;
    }

    function performToggle(originEvent) {
      const isLab = document.documentElement.dataset.surface === 'lab';
      const apply = () => {
        if (isLab) {
          delete document.documentElement.dataset.surface;
          writePref(STORAGE_SURFACE_KEY, 'paper');
        } else {
          document.documentElement.dataset.surface = 'lab';
          writePref(STORAGE_SURFACE_KEY, 'lab');
        }
      };

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || reduced) {
        apply();
        return;
      }

      const rect = btn.getBoundingClientRect();
      const cx = originEvent && originEvent.clientX ? originEvent.clientX : rect.left + rect.width / 2;
      const cy = originEvent && originEvent.clientY ? originEvent.clientY : rect.top + rect.height / 2;
      const maxR = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy)
      );

      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${Math.ceil(maxR)}px at ${cx}px ${cy}px)`
            ]
          },
          {
            duration: 540,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(() => {});
    }

    btn.addEventListener('click', e => performToggle(e));
    labController.toggleSurface = () => performToggle(null);
  }

  /* ---------- 5. Scroll, Nav Glider & Experience DAG Spine ---------- */
  function initScrollAndNavAnimations() {
    const progressEl = document.getElementById('scroll-progress');
    const navItems = Array.from(document.querySelectorAll('.pill-nav a.nav-item'));
    const glider = document.getElementById('nav-glider');
    const sections = navItems.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const expList = document.getElementById('experience-list');

    function moveGliderTo(linkEl) {
      if (!linkEl || !glider) return;
      glider.style.opacity = '1';
      glider.style.width = linkEl.offsetWidth + 'px';
      glider.style.transform = `translateX(${linkEl.offsetLeft}px)`;
      navItems.forEach(item => item.classList.toggle('active', item === linkEl));
      const track = linkEl.parentElement;
      if (track && track.scrollWidth > track.clientWidth) {
        const targetLeft = linkEl.offsetLeft - (track.clientWidth - linkEl.offsetWidth) / 2;
        track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }

    function onScroll() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (progressEl) progressEl.style.transform = `scaleX(${ratio})`;

      if (expList) {
        const rect = expList.getBoundingClientRect();
        const span = Math.max(1, rect.height);
        const passed = window.innerHeight * 0.62 - rect.top;
        const p = Math.min(1, Math.max(0.18, passed / span));
        expList.style.setProperty('--exp-progress', p.toFixed(3));
      }

      const atBottom = window.scrollY > 40 && (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24);
      const probeY = window.scrollY + window.innerHeight * 0.32;
      let activeIdx = -1;
      if (atBottom && sections.length > 0) {
        activeIdx = sections.length - 1;
      } else {
        sections.forEach((sec, idx) => {
          if (sec.offsetTop <= probeY) activeIdx = idx;
        });
      }
      if (activeIdx >= 0) {
        moveGliderTo(navItems[activeIdx]);
      } else if (glider) {
        glider.style.opacity = '0';
        navItems.forEach(i => i.classList.remove('active'));
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------- 6. Reveal, KPI Counters & Data-Viz Micro-Animations ---------- */
  function initRevealAndCounters() {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal-el').forEach(el => revealIO.observe(el));

    const countIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        countIO.unobserve(el);
        const box = el.closest('.metric-box');
        const target = parseInt(el.dataset.target, 10) || 0;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const duration = 1100;
        const t0 = performance.now();

        const gaugeArc = box ? box.querySelector('.metric-gauge-arc') : null;
        const gaugeCheck = box ? box.querySelector('.metric-gauge-check') : null;
        const sparkPath = box ? box.querySelector('.metric-spark-path') : null;
        const hospDots = box ? Array.from(box.querySelectorAll('.hosp-dot')) : [];

        function tick(now) {
          const p = Math.min((now - t0) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = prefix + Math.round(target * eased) + suffix;

          if (gaugeArc) {
            const swept = 59.69 * 0.80 * eased;
            gaugeArc.style.strokeDashoffset = (59.69 - swept).toFixed(2);
          }
          if (gaugeCheck && eased > 0.55) {
            gaugeCheck.style.opacity = '1';
          }
          if (sparkPath) {
            sparkPath.style.strokeDashoffset = String((90 * (1 - eased)).toFixed(1));
          }
          if (hospDots.length) {
            const litCount = Math.round(hospDots.length * eased);
            hospDots.forEach((d, idx) => {
              if (idx < litCount) {
                d.classList.add(idx === hospDots.length - 1 ? 'lit-accent' : 'lit');
              }
            });
          }

          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.25 });

    document.querySelectorAll('.metric-num').forEach(el => countIO.observe(el));
  }

  /* ---------- 7. Spotlights, Continuous Gaussian iOS Dock, Portrait Tilt & Cursor Pill ---------- */
  function initTactilePhysics() {
    document.querySelectorAll('.spotlight-card, .metric-box').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Continuous Gaussian bell-curve magnification on 7 iOS App Icons
    const dock = document.getElementById('dock-icons');
    if (dock && finePointer) {
      const apps = Array.from(dock.querySelectorAll('.dock-app'));
      const curScale = apps.map(() => 1);
      const curLift = apps.map(() => 0);
      let pointerX = null;
      let dockRaf = null;

      function stepDock() {
        let moving = false;
        apps.forEach((app, i) => {
          let targetS = 1;
          let targetY = 0;
          if (pointerX !== null) {
            const r = app.getBoundingClientRect();
            const center = r.left + r.width / 2;
            const dx = pointerX - center;
            const g = Math.exp(-(dx * dx) / (2 * 56 * 56));
            targetS = 1 + 0.34 * g;
            targetY = -10 * g;
          }
          curScale[i] += (targetS - curScale[i]) * 0.24;
          curLift[i] += (targetY - curLift[i]) * 0.24;
          if (Math.abs(targetS - curScale[i]) > 0.002 || Math.abs(targetY - curLift[i]) > 0.02) {
            moving = true;
          }
          app.style.transform = `translateY(${curLift[i].toFixed(2)}px) scale(${curScale[i].toFixed(3)})`;
        });
        if (moving || pointerX !== null) {
          dockRaf = requestAnimationFrame(stepDock);
        } else {
          apps.forEach(app => { app.style.transform = ''; });
          dockRaf = null;
        }
      }

      dock.addEventListener('mousemove', e => {
        pointerX = e.clientX;
        if (!dockRaf) dockRaf = requestAnimationFrame(stepDock);
      });
      dock.addEventListener('mouseleave', () => {
        pointerX = null;
        if (!dockRaf) dockRaf = requestAnimationFrame(stepDock);
      });
    }

    // Physical Studio Print Tilt & Elastic Drag on Portrait Card
    const portrait = document.getElementById('hero-portrait-card');
    if (portrait && finePointer) {
      let targetRX = 0, targetRY = 0, curRX = 0, curRY = 0;
      let targetDX = 0, targetDY = 0, curDX = 0, curDY = 0;
      let dragging = false, dragOriginX = 0, dragOriginY = 0;
      let pRaf = null;

      function stepPortrait() {
        curRX += (targetRX - curRX) * 0.16;
        curRY += (targetRY - curRY) * 0.16;
        curDX += (targetDX - curDX) * 0.18;
        curDY += (targetDY - curDY) * 0.18;

        portrait.style.transform =
          `perspective(860px) translate3d(${curDX.toFixed(2)}px, ${curDY.toFixed(2)}px, 0) ` +
          `rotateX(${curRX.toFixed(2)}deg) rotateY(${curRY.toFixed(2)}deg)`;

        const settled =
          Math.abs(targetRX - curRX) < 0.02 &&
          Math.abs(targetRY - curRY) < 0.02 &&
          Math.abs(targetDX - curDX) < 0.05 &&
          Math.abs(targetDY - curDY) < 0.05;

        if (!settled || dragging) {
          pRaf = requestAnimationFrame(stepPortrait);
        } else {
          pRaf = null;
          if (targetRX === 0 && targetRY === 0 && targetDX === 0 && targetDY === 0) {
            portrait.style.transform = '';
          }
        }
      }

      function kickPortrait() {
        if (!pRaf) pRaf = requestAnimationFrame(stepPortrait);
      }

      portrait.addEventListener('mousemove', e => {
        const r = portrait.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        portrait.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
        portrait.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
        targetRY = (nx - 0.5) * 9;
        targetRX = (0.5 - ny) * 8;
        if (dragging) {
          targetDX = Math.max(-18, Math.min(18, (e.clientX - dragOriginX) * 0.35));
          targetDY = Math.max(-18, Math.min(18, (e.clientY - dragOriginY) * 0.35));
        }
        kickPortrait();
      });

      portrait.addEventListener('mousedown', e => {
        dragging = true;
        dragOriginX = e.clientX;
        dragOriginY = e.clientY;
        kickPortrait();
      });

      window.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        targetDX = 0;
        targetDY = 0;
        kickPortrait();
      });

      portrait.addEventListener('mouseleave', () => {
        if (!dragging) {
          targetRX = 0;
          targetRY = 0;
          targetDX = 0;
          targetDY = 0;
          kickPortrait();
        }
      });
    }

    // Contextual Editorial Micro-Cursor Pill (keeps native OS cursor intact)
    const pill = document.getElementById('cursor-pill');
    const pillText = document.getElementById('cursor-pill-text');
    if (pill && pillText && finePointer) {
      let tx = -120, ty = -120, cx = -120, cy = -120;
      let activeLabel = '';
      let cRaf = null;

      function stepCursor() {
        cx += (tx - cx) * 0.28;
        cy += (ty - cy) * 0.28;
        pill.style.transform = `translate3d(${(cx + 14).toFixed(1)}px, ${(cy + 14).toFixed(1)}px, 0) scale(${activeLabel ? 1 : 0.84})`;
        if (activeLabel || Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
          cRaf = requestAnimationFrame(stepCursor);
        } else {
          cRaf = null;
        }
      }

      document.addEventListener('mousemove', e => {
        tx = e.clientX;
        ty = e.clientY;
        const t = e.target;
        let nextLabel = '';
        if (t && t.closest) {
          const accBtn = t.closest('.acc-trigger');
          if (accBtn) {
            const item = accBtn.closest('.acc-item');
            nextLabel = item && item.classList.contains('open') ? 'Close -' : 'Expand +';
          } else if (t.closest('a.news-card')) {
            nextLabel = 'Read ↗';
          } else if (t.closest('.cert-video')) {
            nextLabel = 'Watch ▶';
          } else if (t.closest('.plugin-pill')) {
            nextLabel = 'Plugin ↗';
          }
        }
        if (nextLabel !== activeLabel) {
          activeLabel = nextLabel;
          if (activeLabel) {
            pillText.textContent = activeLabel;
            pill.classList.add('active');
          } else {
            pill.classList.remove('active');
          }
        }
        if (activeLabel && !cRaf) {
          cRaf = requestAnimationFrame(stepCursor);
        }
      }, { passive: true });
    }
  }

  /* ---------- 8. Interactive 3-Mode Data Science & Multi-Agent Hero Simulation ---------- */
  function initHeroDataScienceLab() {
    const canvas = document.getElementById('hero-canvas');
    const hero = document.getElementById('hero-section');
    const tunerEl = document.getElementById('sim-tuner');
    const triggerBtn = document.getElementById('sim-trigger');
    const activeCodeEl = document.getElementById('sim-active-code');
    const slipEl = document.getElementById('sim-slip');
    const simOpts = Array.from(document.querySelectorAll('.sim-opt'));
    if (!canvas || !hero) return;

    const ctx = canvas.getContext('2d');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const VALID_MODES = ['manifold', 'dag', 'ensemble'];
    const savedMode = readPref(STORAGE_SIM_MODE_KEY);
    const hasSavedMode = VALID_MODES.includes(savedMode);

    let width = 0;
    let height = 0;
    let visible = true;
    let mode = hasSavedMode ? savedMode : 'manifold'; // Default: 01 Loss Manifold
    let contourMix = mode === 'manifold' ? 1.0 : 0.35;

    function syncSimUI(activeMode) {
      simOpts.forEach(btn => {
        const active = btn.dataset.mode === activeMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
        if (active) {
          if (activeCodeEl) activeCodeEl.textContent = btn.dataset.code || '01';
          if (slipEl) slipEl.textContent = '· ' + (btn.dataset.label || '');
        }
      });
    }

    syncSimUI(mode);

    const mouse = { x: -999, y: -999, inside: false };
    const smoothMouse = { u: 0.72, v: 0.44, strength: 0 };
    const textBox = { x1: 40, y1: 40, x2: 680, y2: 380 };

    function closeTuner() {
      if (!tunerEl || !triggerBtn) return;
      tunerEl.classList.remove('open');
      triggerBtn.setAttribute('aria-expanded', 'false');
    }

    // One-time gentle slip-out peek for first-time visitors (skip if they already chose a mode)
    let peekTimerA = null;
    let peekTimerB = null;
    if (tunerEl && !reducedMotion && !hasSavedMode) {
      peekTimerA = setTimeout(() => {
        if (!tunerEl.classList.contains('open')) {
          tunerEl.classList.add('peeking');
          peekTimerB = setTimeout(() => tunerEl.classList.remove('peeking'), 2800);
        }
      }, 950);
    }

    if (triggerBtn && tunerEl) {
      triggerBtn.addEventListener('click', e => {
        e.stopPropagation();
        clearTimeout(peekTimerA);
        clearTimeout(peekTimerB);
        tunerEl.classList.remove('peeking');
        const nextOpen = !tunerEl.classList.contains('open');
        tunerEl.classList.toggle('open', nextOpen);
        triggerBtn.setAttribute('aria-expanded', String(nextOpen));
      });

      document.addEventListener('click', e => {
        if (tunerEl.classList.contains('open') && !tunerEl.contains(e.target)) {
          closeTuner();
        }
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && tunerEl.classList.contains('open')) {
          closeTuner();
        }
      });
    }

    // 18 calm unified particles/agents shared across all 3 mathematical topologies
    const STAGE_COUNTS = [3, 4, 5, 4, 2]; // sum = 18
    const nodes = [];
    let idxCounter = 0;

    for (let s = 0; s < STAGE_COUNTS.length; s++) {
      const count = STAGE_COUNTS[s];
      for (let k = 0; k < count; k++) {
        const dagX = 0.08 + (s / (STAGE_COUNTS.length - 1)) * 0.84 + (Math.random() - 0.5) * 0.02;
        const dagY = 0.16 + ((k + 0.5) / count) * 0.68 + (Math.random() - 0.5) * 0.025;
        nodes.push({
          id: idxCounter,
          stage: s,
          slot: k,
          x: dagX,
          y: dagY,
          vx: 0,
          vy: 0,
          dagX,
          dagY,
          ensX: dagX,
          ensY: dagY,
          r: idxCounter < 7 ? 2.6 : 1.9,
          energy: Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
          trail: []
        });
        idxCounter++;
      }
    }

    function computeEnsembleTargets(timeSec) {
      const cx = width > 860 ? 0.64 : 0.50;
      const cy = 0.45;
      const aspect = height > 0 ? width / height : 1.8;
      const r1Y = 0.23;
      const r1X = r1Y / Math.max(1.05, aspect * 0.62);

      nodes[0].ensX = cx;
      nodes[0].ensY = cy;

      for (let h = 1; h <= 6; h++) {
        const ang = ((h - 1) / 6) * Math.PI * 2 + timeSec * 0.045;
        nodes[h].ensX = cx + Math.cos(ang) * r1X;
        nodes[h].ensY = cy + Math.sin(ang) * r1Y;
      }

      for (let m = 7; m < nodes.length; m++) {
        const hubIdx = 1 + ((m - 7) % 6);
        const subSlot = Math.floor((m - 7) / 6);
        const subAng = subSlot * Math.PI - timeSec * 0.09 + hubIdx;
        nodes[m].ensX = nodes[hubIdx].ensX + Math.cos(subAng) * (r1X * 0.38);
        nodes[m].ensY = nodes[hubIdx].ensY + Math.sin(subAng) * (r1Y * 0.38);
      }
    }

    const dagEdges = [];
    for (let s = 0; s < STAGE_COUNTS.length - 1; s++) {
      const fromNodes = nodes.filter(n => n.stage === s);
      const toNodes = nodes.filter(n => n.stage === s + 1);
      fromNodes.forEach(fn => {
        const sorted = toNodes
          .slice()
          .sort((a, b) => Math.abs(a.dagY - fn.dagY) - Math.abs(b.dagY - fn.dagY))
          .slice(0, 2);
        sorted.forEach(tn => dagEdges.push({ from: fn.id, to: tn.id }));
      });
    }

    const ensEdges = [];
    for (let h = 1; h <= 6; h++) {
      ensEdges.push({ from: h, to: 0 });
      ensEdges.push({ from: h, to: h === 6 ? 1 : h + 1 });
    }
    for (let m = 7; m < nodes.length; m++) {
      const hubIdx = 1 + ((m - 7) % 6);
      ensEdges.push({ from: m, to: hubIdx });
    }

    // 10 smooth, clearly visible signal packets
    const initialEdges = mode === 'ensemble' ? ensEdges : dagEdges;
    const packets = Array.from({ length: 10 }, (_, i) => ({
      edgeIdx: i % initialEdges.length,
      t: Math.random(),
      speed: 0.0040 + Math.random() * 0.0022,
      warm: i % 3 === 0
    }));

    const ripples = [];

    function spawnRipple(px, py) {
      ripples.push({ x: px, y: py, r: 4, maxR: Math.max(width, height) * 0.46, alpha: 0.38 });
      nodes.forEach(n => {
        const d = Math.hypot(n.x * width - px, n.y * height - py);
        if (d < 240) n.energy = 0.9;
        if (mode === 'manifold') {
          const ang = Math.atan2(n.y * height - py, n.x * width - px);
          const push = Math.max(0, 1 - d / 300) * 0.0045;
          n.vx += Math.cos(ang) * push;
          n.vy += Math.sin(ang) * push;
        }
      });
    }

    // Balanced 2D Gaussian-mixture loss field L(u, v): clearly visible motion without frenzy
    const wells = [
      { u: 0.60, v: 0.42, amp: 1.08, sig2: 0.044, sp: 0.115, ph: 0.3 },
      { u: 0.32, v: 0.66, amp: 0.78, sig2: 0.052, sp: -0.095, ph: 2.1 },
      { u: 0.76, v: 0.74, amp: 0.72, sig2: 0.038, sp: 0.088, ph: 3.7 },
      { u: 0.22, v: 0.24, amp: 0.62, sig2: 0.042, sp: 0.102, ph: 5.0 }
    ];

    function evalBasinDepth(u, v, timeSec) {
      let val = 0;
      for (let i = 0; i < wells.length; i++) {
        const w = wells[i];
        const wu = w.u + Math.cos(timeSec * w.sp + w.ph) * 0.062;
        const wv = w.v + Math.sin(timeSec * w.sp * 1.12 + w.ph) * 0.062;
        const du = u - wu;
        const dv = v - wv;
        val += w.amp * Math.exp(-(du * du + dv * dv) / (2 * w.sig2));
      }
      if (smoothMouse.strength > 0.01) {
        const du = u - smoothMouse.u;
        const dv = v - smoothMouse.v;
        val += 0.96 * smoothMouse.strength * Math.exp(-(du * du + dv * dv) / (2 * 0.028));
      }
      return val;
    }

    const GRID_W = 50;
    const GRID_H = 28;
    const fieldGrid = new Float32Array((GRID_W + 1) * (GRID_H + 1));

    function textEnvelopeFactor(px, py) {
      const pad = 28;
      if (px < textBox.x1 - pad || px > textBox.x2 + pad || py < textBox.y1 - pad || py > textBox.y2 + pad) {
        return 1;
      }
      const dx = Math.max(0, textBox.x1 - px, px - textBox.x2);
      const dy = Math.max(0, textBox.y1 - py, py - textBox.y2);
      const dist = Math.hypot(dx, dy);
      const t = Math.min(1, dist / pad);
      // Soften gently to 44% directly behind text so contours stay visible yet readable
      return 0.44 + 0.56 * t;
    }

    function drawMarchingContours(timeSec, alphaScale, primaryRGB, terraRGB, lineRGB) {
      for (let j = 0; j <= GRID_H; j++) {
        const v = j / GRID_H;
        const rowOff = j * (GRID_W + 1);
        for (let i = 0; i <= GRID_W; i++) {
          fieldGrid[rowOff + i] = evalBasinDepth(i / GRID_W, v, timeSec);
        }
      }

      const levels = mode === 'manifold'
        ? [0.24, 0.40, 0.57, 0.75, 0.95, 1.16]
        : [0.42, 0.78];

      const cellW = width / GRID_W;
      const cellH = height / GRID_H;

      for (let li = 0; li < levels.length; li++) {
        const iso = levels[li];
        const isInner = li >= levels.length - 2;
        const isMid = li >= levels.length - 4 && !isInner;
        const rgb = isInner ? terraRGB : (isMid ? primaryRGB : lineRGB);
        const peakAlpha = (isInner ? 0.33 : (isMid ? 0.25 : 0.18)) * alphaScale;
        if (peakAlpha < 0.015) continue;

        ctx.lineWidth = isInner ? 1.35 : 1.08;

        for (let j = 0; j < GRID_H; j++) {
          const r0 = j * (GRID_W + 1);
          const r1 = (j + 1) * (GRID_W + 1);
          const y0 = j * cellH;
          const y1 = y0 + cellH;
          const midY = (y0 + y1) * 0.5;

          for (let i = 0; i < GRID_W; i++) {
            const v0 = fieldGrid[r0 + i];
            const v1 = fieldGrid[r0 + i + 1];
            const v2 = fieldGrid[r1 + i + 1];
            const v3 = fieldGrid[r1 + i];

            let mask = 0;
            if (v0 >= iso) mask |= 1;
            if (v1 >= iso) mask |= 2;
            if (v2 >= iso) mask |= 4;
            if (v3 >= iso) mask |= 8;
            if (mask === 0 || mask === 15) continue;

            const x0 = i * cellW;
            const x1 = x0 + cellW;
            const env = textEnvelopeFactor((x0 + x1) * 0.5, midY);
            const segAlpha = peakAlpha * env;
            if (segAlpha < 0.008) continue;

            const topX = x0 + ((iso - v0) / (v1 - v0 || 1e-5)) * cellW;
            const rightY = y0 + ((iso - v1) / (v2 - v1 || 1e-5)) * cellH;
            const botX = x0 + ((iso - v3) / (v2 - v3 || 1e-5)) * cellW;
            const leftY = y0 + ((iso - v0) / (v3 - v0 || 1e-5)) * cellH;

            ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${segAlpha.toFixed(3)})`;
            ctx.beginPath();
            switch (mask) {
              case 1:
              case 14:
                ctx.moveTo(x0, leftY); ctx.lineTo(topX, y0); break;
              case 2:
              case 13:
                ctx.moveTo(topX, y0); ctx.lineTo(x1, rightY); break;
              case 3:
              case 12:
                ctx.moveTo(x0, leftY); ctx.lineTo(x1, rightY); break;
              case 4:
              case 11:
                ctx.moveTo(x1, rightY); ctx.lineTo(botX, y1); break;
              case 5:
                ctx.moveTo(x0, leftY); ctx.lineTo(topX, y0);
                ctx.moveTo(x1, rightY); ctx.lineTo(botX, y1); break;
              case 6:
              case 9:
                ctx.moveTo(topX, y0); ctx.lineTo(botX, y1); break;
              case 7:
              case 8:
                ctx.moveTo(x0, leftY); ctx.lineTo(botX, y1); break;
              case 10:
                ctx.moveTo(topX, y0); ctx.lineTo(x1, rightY);
                ctx.moveTo(x0, leftY); ctx.lineTo(botX, y1); break;
            }
            ctx.stroke();
          }
        }
      }
    }

    function measureHeroBounds() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const heroRect = hero.getBoundingClientRect();
      const h1 = document.getElementById('hero-headline');
      const sub = document.getElementById('hero-sub');
      if (h1 && sub && heroRect.width > 0) {
        const r1 = h1.getBoundingClientRect();
        const r2 = sub.getBoundingClientRect();
        // Tightly bound only the H1 + intro text (not the entire width or quick-links)
        textBox.x1 = Math.min(r1.left, r2.left) - heroRect.left;
        textBox.y1 = r1.top - heroRect.top;
        textBox.x2 = Math.min(heroRect.width * 0.58, Math.max(r1.right, r2.right) - heroRect.left);
        textBox.y2 = r2.bottom - heroRect.top;
      }
    }

    function setMode(nextMode) {
      if (!VALID_MODES.includes(nextMode)) return;
      mode = nextMode;
      writePref(STORAGE_SIM_MODE_KEY, nextMode);
      syncSimUI(nextMode);
      // Collapse menu immediately after selection
      closeTuner();

      packets.forEach((p, idx) => {
        const edgePool = nextMode === 'ensemble' ? ensEdges : dagEdges;
        p.edgeIdx = idx % edgePool.length;
      });
      if (nextMode === 'manifold') {
        nodes.forEach(n => { n.trail = []; n.vx = 0; n.vy = 0; });
      }
    }

    simOpts.forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        setMode(btn.dataset.mode);
      });
    });

    // Teach Me Modal Controller
    const teachBtn = document.getElementById('btn-teach-me');
    const teachBackdrop = document.getElementById('teach-backdrop');
    const teachClose = document.getElementById('teach-close');

    function openTeachModal() {
      closeTuner();
      if (!teachBackdrop) return;
      teachBackdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      if (teachClose) requestAnimationFrame(() => teachClose.focus());
    }

    function closeTeachModal() {
      if (!teachBackdrop || teachBackdrop.hidden) return;
      teachBackdrop.hidden = true;
      document.body.style.overflow = '';
    }

    if (teachBtn) {
      teachBtn.addEventListener('click', e => {
        e.stopPropagation();
        openTeachModal();
      });
    }
    if (teachClose) {
      teachClose.addEventListener('click', closeTeachModal);
    }
    if (teachBackdrop) {
      teachBackdrop.addEventListener('click', e => {
        if (e.target === teachBackdrop) closeTeachModal();
      });
      teachBackdrop.querySelectorAll('[data-try-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
          closeTeachModal();
          setMode(btn.dataset.tryMode);
        });
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && teachBackdrop && !teachBackdrop.hidden) {
        e.preventDefault();
        closeTeachModal();
      }
    });

    labController.openTeachModal = openTeachModal;

    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.inside = true;
    }, { passive: true });

    hero.addEventListener('mouseleave', () => {
      mouse.inside = false;
    });

    hero.addEventListener('click', e => {
      if (e.target && e.target.closest && e.target.closest('a, button, input, video, .hero-portrait-card')) {
        return;
      }
      const r = hero.getBoundingClientRect();
      spawnRipple(e.clientX - r.left, e.clientY - r.top);
    });

    window.addEventListener('resize', measureHeroBounds);
    measureHeroBounds();

    labController.setSimMode = setMode;
    labController.triggerHeroPulse = () => spawnRipple(width * 0.62, height * 0.45);

    const obs = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
    });
    obs.observe(hero);

    function renderFrame(nowMs) {
      const timeSec = nowMs * 0.001;

      if (visible && width > 0 && height > 0) {
        // Responsive yet smooth cursor attraction on the manifold
        if (mouse.inside) {
          smoothMouse.u += (mouse.x / width - smoothMouse.u) * 0.075;
          smoothMouse.v += (mouse.y / height - smoothMouse.v) * 0.075;
          smoothMouse.strength += (1 - smoothMouse.strength) * 0.065;
        } else {
          smoothMouse.strength += (0 - smoothMouse.strength) * 0.04;
        }

        const isLab = document.documentElement.dataset.surface === 'lab';
        const primaryRGB = isLab ? [124, 168, 216] : [30, 67, 110];
        const terraRGB = isLab ? [232, 114, 70] : [194, 65, 12];
        const lineRGB = isLab ? [118, 122, 132] : [132, 126, 114];

        ctx.clearRect(0, 0, width, height);

        const targetContour = mode === 'manifold' ? 1.0 : 0.35;
        contourMix += (targetContour - contourMix) * 0.06;
        drawMarchingContours(timeSec, contourMix, primaryRGB, terraRGB, lineRGB);

        if (mode === 'ensemble') {
          computeEnsembleTargets(timeSec);
        }

        if (mode === 'manifold') {
          // 14 smooth SGD optimizer particles gliding visibly down the contour valleys
          const activeCount = 14;
          const epsP = 0.01;
          for (let i = 0; i < activeCount; i++) {
            const n = nodes[i];
            const du = (evalBasinDepth(n.x + epsP, n.y, timeSec) - evalBasinDepth(n.x - epsP, n.y, timeSec)) / (2 * epsP);
            const dv = (evalBasinDepth(n.x, n.y + epsP, timeSec) - evalBasinDepth(n.x, n.y - epsP, timeSec)) / (2 * epsP);

            n.vx = n.vx * 0.915 + du * 0.00024 + Math.cos(timeSec * 0.65 + n.phase) * 0.00003;
            n.vy = n.vy * 0.915 + dv * 0.00024 + Math.sin(timeSec * 0.65 + n.phase) * 0.00003;
            n.x += n.vx;
            n.y += n.vy;

            const speed = Math.hypot(n.vx, n.vy);
            if (speed < 0.00010 || n.x < 0.03 || n.x > 0.97 || n.y < 0.05 || n.y > 0.95) {
              if (Math.random() < 0.022 || n.x < 0.01 || n.x > 0.99 || n.y < 0.02 || n.y > 0.98) {
                const edgeAngle = Math.random() * Math.PI * 2;
                n.x = 0.54 + Math.cos(edgeAngle) * (0.30 + Math.random() * 0.14);
                n.y = 0.48 + Math.sin(edgeAngle) * (0.30 + Math.random() * 0.12);
                n.vx = 0;
                n.vy = 0;
                n.trail = [];
              }
            }

            n.trail.push({ x: n.x * width, y: n.y * height });
            if (n.trail.length > 16) n.trail.shift();
            n.energy *= 0.96;
          }

          // Draw clearly visible, silky SGD momentum trails
          for (let i = 0; i < activeCount; i++) {
            const n = nodes[i];
            if (n.trail.length < 2) continue;
            const rgb = i % 3 === 0 ? terraRGB : primaryRGB;
            for (let k = 1; k < n.trail.length; k++) {
              const p0 = n.trail[k - 1];
              const p1 = n.trail[k];
              const frac = k / n.trail.length;
              const env = textEnvelopeFactor(p1.x, p1.y);
              ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(frac * 0.38 * env).toFixed(3)})`;
              ctx.lineWidth = 1.0 + frac * 1.1;
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();
            }
            const head = n.trail[n.trail.length - 1];
            const envH = textEnvelopeFactor(head.x, head.y);
            ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.58 * envH).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(head.x, head.y, 2.35, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Spring-tethered graph physics for DAG and 6-Agent Ring
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const baseTX = mode === 'dag' ? n.dagX : n.ensX;
            const baseTY = mode === 'dag' ? n.dagY : n.ensY;
            const breatheX = Math.cos(timeSec * 0.72 + n.phase) * 0.0055;
            const breatheY = Math.sin(timeSec * 0.65 + n.phase) * 0.0065;
            let tx = baseTX + breatheX;
            let ty = baseTY + breatheY;

            if (mouse.inside) {
              const dx = mouse.x - n.x * width;
              const dy = mouse.y - n.y * height;
              const d = Math.hypot(dx, dy);
              if (d < 200 && d > 1) {
                const pull = (1 - d / 200) * 0.024;
                tx += (dx / width) * pull;
                ty += (dy / height) * pull;
              }
            }

            n.vx = (n.vx + (tx - n.x) * 0.075) * 0.77;
            n.vy = (n.vy + (ty - n.y) * 0.075) * 0.77;
            n.x += n.vx;
            n.y += n.vy;
            n.energy *= 0.95;
          }

          const activeEdges = mode === 'ensemble' ? ensEdges : dagEdges;

          if (mode === 'ensemble') {
            const cx = nodes[0].x * width;
            const cy = nodes[0].y * height;
            const rx = Math.hypot(nodes[1].x * width - cx, nodes[1].y * height - cy);
            ctx.save();
            ctx.strokeStyle = `rgba(${primaryRGB[0]}, ${primaryRGB[1]}, ${primaryRGB[2]}, 0.16)`;
            ctx.setLineDash([4, 5]);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(cx, cy, rx, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          for (let e = 0; e < activeEdges.length; e++) {
            const ed = activeEdges[e];
            const a = nodes[ed.from];
            const b = nodes[ed.to];
            const ax = a.x * width, ay = a.y * height;
            const bx = b.x * width, by = b.y * height;
            const env = textEnvelopeFactor((ax + bx) * 0.5, (ay + by) * 0.5);
            const alpha = (0.175 + Math.max(a.energy, b.energy) * 0.18) * env;

            ctx.strokeStyle = `rgba(${primaryRGB[0]}, ${primaryRGB[1]}, ${primaryRGB[2]}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            if (mode === 'dag') {
              const midX = (ax + bx) * 0.5;
              ctx.moveTo(ax, ay);
              ctx.bezierCurveTo(midX, ay, midX, by, bx, by);
            } else {
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
            }
            ctx.stroke();
          }

          if (!reducedMotion) {
            for (let p = 0; p < packets.length; p++) {
              const pkt = packets[p];
              const ed = activeEdges[pkt.edgeIdx % activeEdges.length];
              pkt.t += pkt.speed;
              if (pkt.t >= 1) {
                pkt.t = 0;
                nodes[ed.to].energy = 0.85;
                const nextCandidates = [];
                for (let k = 0; k < activeEdges.length; k++) {
                  if (activeEdges[k].from === ed.to) nextCandidates.push(k);
                }
                pkt.edgeIdx = nextCandidates.length
                  ? nextCandidates[Math.floor(Math.random() * nextCandidates.length)]
                  : Math.floor(Math.random() * activeEdges.length);
              }

              const curEd = activeEdges[pkt.edgeIdx % activeEdges.length];
              const a = nodes[curEd.from];
              const b = nodes[curEd.to];
              const ax = a.x * width, ay = a.y * height;
              const bx = b.x * width, by = b.y * height;
              const t = pkt.t;
              let px, py;

              if (mode === 'dag') {
                const mx = (ax + bx) * 0.5;
                const mt = 1 - t;
                px = mt * mt * mt * ax + 3 * mt * mt * t * mx + 3 * mt * t * t * mx + t * t * t * bx;
                py = mt * mt * mt * ay + 3 * mt * mt * t * ay + 3 * mt * t * t * by + t * t * t * by;
              } else {
                px = ax + (bx - ax) * t;
                py = ay + (by - ay) * t;
              }

              const env = textEnvelopeFactor(px, py);
              const rgb = pkt.warm ? terraRGB : primaryRGB;
              ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.72 * env).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(px, py, 2.45, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            const px = n.x * width;
            const py = n.y * height;
            const env = textEnvelopeFactor(px, py);
            const rgb = (i === 0 || n.energy > 0.45) ? terraRGB : primaryRGB;
            const nodeAlpha = Math.min(0.75, (0.40 + n.energy * 0.35) * env);

            if (n.energy > 0.18) {
              ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(n.energy * 0.28 * env).toFixed(3)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.arc(px, py, n.r + 2.5 + (1 - n.energy) * 4, 0, Math.PI * 2);
              ctx.stroke();
            }

            ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${nodeAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, n.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp Interactive Click Ripples
        for (let r = ripples.length - 1; r >= 0; r--) {
          const rp = ripples[r];
          rp.r += 3.8;
          rp.alpha *= 0.96;
          if (rp.alpha < 0.012 || rp.r > rp.maxR) {
            ripples.splice(r, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(${terraRGB[0]}, ${terraRGB[1]}, ${terraRGB[2]}, ${rp.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!reducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    }

    requestAnimationFrame(renderFrame);
  }

  /* ---------- 9. Instant Command-K Palette (Built 100% from Loaded Portfolio Data) ---------- */
  function initCommandPalette(entries) {
    const backdrop = document.getElementById('cmdk-backdrop');
    const input = document.getElementById('cmdk-input');
    const listEl = document.getElementById('cmdk-list');
    const openBtn = document.getElementById('btn-cmdk');
    const footerTipBtn = document.getElementById('footer-cmdk-tip');
    const footerKeyEl = document.getElementById('footer-cmdk-key');
    const closeBtn = document.getElementById('cmdk-close');
    if (!backdrop || !input || !listEl) return;

    if (footerKeyEl) {
      const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
      footerKeyEl.textContent = isMac ? '⌘K' : 'Ctrl K';
    }

    let filtered = entries.slice();
    let selIdx = 0;

    function renderList() {
      if (!filtered.length) {
        listEl.innerHTML = `<div style="padding:14px 12px; font-size:13px; color:var(--ink-muted);">No matching items</div>`;
        return;
      }
      listEl.innerHTML = filtered.map((item, idx) => {
        const cls = idx === selIdx ? 'cmdk-item selected' : 'cmdk-item';
        const titleCls = item.ar ? 'cmdk-item-title ar' : 'cmdk-item-title';
        const dirAttr = item.ar ? ' lang="ar" dir="rtl"' : '';
        return `
          <button type="button" class="${cls}" role="option" data-idx="${idx}">
            <span class="${titleCls}"${dirAttr}>${item.title}</span>
            <span class="cmdk-item-kind">${item.kind}</span>
          </button>`;
      }).join('');

      listEl.querySelectorAll('.cmdk-item').forEach(btn => {
        btn.addEventListener('click', () => {
          const chosen = filtered[Number(btn.dataset.idx)];
          if (chosen) executeItem(chosen);
        });
      });

      const activeEl = listEl.querySelector('.cmdk-item.selected');
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    }

    function openPalette() {
      backdrop.hidden = false;
      input.value = '';
      filtered = entries.slice();
      selIdx = 0;
      renderList();
      requestAnimationFrame(() => input.focus());
    }

    function closePalette() {
      backdrop.hidden = true;
    }

    function executeItem(item) {
      closePalette();
      item.run();
    }

    if (openBtn) openBtn.addEventListener('click', openPalette);
    if (footerTipBtn) footerTipBtn.addEventListener('click', openPalette);
    if (closeBtn) closeBtn.addEventListener('click', closePalette);
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closePalette();
    });

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? entries.filter(it => (it.title + ' ' + it.kind + ' ' + (it.keywords || '')).toLowerCase().includes(q))
        : entries.slice();
      selIdx = 0;
      renderList();
    });

    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (backdrop.hidden) openPalette();
        else closePalette();
        return;
      }
      if (backdrop.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length) {
          selIdx = (selIdx + 1) % filtered.length;
          renderList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length) {
          selIdx = (selIdx - 1 + filtered.length) % filtered.length;
          renderList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[selIdx]) executeItem(filtered[selIdx]);
      }
    });
  }

  /* ---------- 10. Bootstrap Portfolio from ./content/ ---------- */
  async function bootstrap() {
    const site = await loadJSON('./content/site.json');
    document.title = site.meta.pageTitle || site.meta.name;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && site.meta.description) descMeta.setAttribute('content', site.meta.description);

    document.getElementById('nav-brand').textContent = site.meta.name;
    const fw = document.getElementById('footer-wordmark');
    if (fw) fw.textContent = (site.meta.name || 'Ahmad Albarqawi').toUpperCase();

    const navTrack = document.getElementById('nav-links-track');
    (site.navigation || []).forEach(item => {
      const a = document.createElement('a');
      a.href = '#' + item.id;
      a.className = 'nav-item';
      a.textContent = item.label;
      navTrack.appendChild(a);
    });

    let toastTimer = null;
    function copyEmailWithToast() {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(site.meta.email).catch(() => {});
      }
      const toast = document.getElementById('toast');
      toast.textContent = 'Copied ' + site.meta.email;
      toast.classList.add('visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('visible'), 4000);
    }
    document.getElementById('btn-copy-email').addEventListener('click', copyEmailWithToast);
    labController.copyEmail = copyEmailWithToast;

    // Hero Markdown
    const heroDoc = parseMarkdownDoc(await loadText('./content/hero.md'));
    document.getElementById('hero-eyebrow').textContent = heroDoc.meta.eyebrow || '';
    renderKineticHeadline(document.getElementById('hero-headline'), heroDoc.meta.headline || '');
    const heroSub = document.getElementById('hero-sub');
    heroSub.style.animationDelay = '0.32s';
    heroSub.innerHTML = heroDoc.meta.shortIntro
      ? `<span class="hero-sub-full">${formatInlineMarkdown(heroDoc.body)}</span>` +
        `<span class="hero-sub-short">${formatInlineMarkdown(heroDoc.meta.shortIntro)}</span>`
      : formatInlineMarkdown(heroDoc.body);

    if (heroDoc.meta.photo) {
      const splitEl = document.getElementById('hero-split');
      const portraitEl = document.getElementById('hero-portrait-card');
      splitEl.classList.add('has-photo');
      portraitEl.hidden = false;
      portraitEl.style.animationDelay = '0.28s';
      portraitEl.innerHTML = `
        <div class="portrait-stage">
          <div class="portrait-glare" aria-hidden="true"></div>
          <img src="${heroDoc.meta.photo}" alt="${heroDoc.meta.photoAlt || site.meta.name}" draggable="false" />
          ${heroDoc.meta.photoCaption ? `<p class="portrait-overlay-caption">${heroDoc.meta.photoCaption}</p>` : ''}
        </div>`;
    }

    // Quick Links
    document.getElementById('quick-links').innerHTML = (site.quickLinks || []).map((q, idx) => {
      const delay = (0.36 + idx * 0.04).toFixed(2);
      const iconHtml = q.icon ? `<img class="chip-icon" width="15" height="15" src="${q.icon}?v=${CACHE_VER}" alt="" aria-hidden="true" />` : '';
      const codeHtml = q.badge
        ? ` <code${q.badgeId ? ` id="${q.badgeId}"` : ''}>${q.badge}</code>`
        : '';
      const cls = q.variant === 'dark' ? 'q-chip q-chip-dark' : 'q-chip';
      return `<a class="${cls}" style="animation-delay:${delay}s" href="${q.url}" target="_blank" rel="noopener">${iconHtml}<span>${q.label}</span>${codeHtml}</a>`;
    }).join('');

    // KPI Metrics with Data-Science Inline Visualizations
    document.getElementById('metrics-strip').innerHTML = (site.metrics || []).map((m, idx) => `
      <div class="metric-box">
        <div class="metric-head">
          <div class="metric-num" data-target="${m.target}" data-prefix="${m.prefix || ''}" data-suffix="${m.suffix || ''}">0</div>
          ${renderMetricVizSvg(idx)}
        </div>
        <div class="metric-lbl">${m.label}</div>
      </div>`).join('');

    // Flagship AI-First & MCP Advisory Section
    if (site.sections.advisory && site.sections.advisory.file) {
      const advDoc = parseMarkdownDoc(await loadText(site.sections.advisory.file));
      renderAdvisorySection(
        document.getElementById('ai-first'),
        document.getElementById('advisory-container'),
        advDoc
      );
    }

    // Experience Section
    const expCfg = site.sections.experience;
    document.getElementById('exp-title').textContent = expCfg.title;
    document.getElementById('exp-hint').textContent = expCfg.hint;
    const expDocs = await Promise.all(expCfg.files.map(async f => parseMarkdownDoc(await loadText(f))));
    const expContainer = document.getElementById('experience-list');
    expContainer.innerHTML = expDocs.map(renderExperienceItem).join('');
    expContainer.querySelectorAll('.acc-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.acc-item');
        const open = item.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
    });

    // Projects & iOS Apps
    const projCfg = site.sections.projects;
    document.getElementById('proj-title').textContent = projCfg.title;
    document.getElementById('proj-hint').textContent = projCfg.hint;
    const projDocs = await Promise.all(projCfg.files.map(async f => parseMarkdownDoc(await loadText(f))));
    document.getElementById('projects-grid').innerHTML = projDocs.map(renderProjectCard).join('');
    const appsData = await loadJSON(projCfg.appsConfig);
    document.getElementById('app-dock').innerHTML = renderAppDock(appsData);

    // Academic & Credential Video
    const acadCfg = site.sections.academic;
    document.getElementById('acad-title').textContent = acadCfg.title;
    document.getElementById('acad-hint').textContent = acadCfg.hint;
    const acadDocs = await Promise.all(acadCfg.files.map(async f => parseMarkdownDoc(await loadText(f))));
    document.getElementById('academic-list').innerHTML = acadDocs.map(renderAcademicCard).join('');
    const credDoc = parseMarkdownDoc(await loadText(acadCfg.credentialFile));
    document.getElementById('credential-slot').innerHTML = renderCredentialCard(credDoc);

    // In the News
    const newsCfg = site.sections.news;
    document.getElementById('news-eyebrow').textContent = newsCfg.eyebrow;
    document.getElementById('news-title').textContent = newsCfg.title;
    document.getElementById('news-hint').textContent = newsCfg.hint;
    const newsDocs = await Promise.all(newsCfg.files.map(async f => parseMarkdownDoc(await loadText(f))));
    document.getElementById('news-grid').innerHTML = newsDocs.map(renderNewsCard).join('');

    // Newsletter (Kit Subscribe)
    if (site.sections.newsletter && site.sections.newsletter.file) {
      const nlDoc = parseMarkdownDoc(await loadText(site.sections.newsletter.file));
      renderAndMountNewsletter(
        document.getElementById('newsletter'),
        document.getElementById('newsletter-card'),
        nlDoc
      );
    }

    // Footer
    document.getElementById('footer-identity').textContent = `${site.meta.name} · ${site.meta.location} · ${site.meta.email}`;
    const footerTagEl = document.getElementById('footer-tagline');
    const footerTagline = site.meta.footerTagline || '';
    if (site.meta.footerTaglineUrl && site.meta.footerTaglineLink && footerTagline.includes(site.meta.footerTaglineLink)) {
      const safeLink = `<a class="footer-link" href="${site.meta.footerTaglineUrl}" target="_blank" rel="noopener">${site.meta.footerTaglineLink}</a>`;
      footerTagEl.innerHTML = footerTagline.replace(site.meta.footerTaglineLink, safeLink);
    } else {
      footerTagEl.textContent = footerTagline;
    }

    // Activate Interactive Controllers & Simulation Engine
    initSurfaceIrisToggle();
    initScrollAndNavAnimations();
    initRevealAndCounters();
    initTactilePhysics();
    initHeroDataScienceLab();

    // Build Command-K Index strictly from loaded content + simulation controls
    const cmdEntries = [
      {
        title: 'Teach Me: How the Hero Simulations Work',
        kind: 'Guide',
        keywords: 'teach me explain loss manifold dag ieee ring guide',
        run: () => { if (labController.openTeachModal) labController.openTeachModal(); }
      },
      {
        title: '01 · Loss Manifold L(θ)',
        kind: 'Simulation',
        keywords: 'data science gradient descent loss contour manifold sgd',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('manifold');
        }
      },
      {
        title: '02 · Multi-Agent DAG Topology',
        kind: 'Simulation',
        keywords: 'graph dag agents pydata intellinode',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('dag');
        }
      },
      {
        title: '03 · 6-Agent Consensus Ring',
        kind: 'Simulation',
        keywords: 'ieee governance ensemble ring consensus',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (labController.setSimMode) labController.setSimMode('ensemble');
        }
      },
      {
        title: 'Switch Surface: Warm Paper / Graphite Lab',
        kind: 'Theme',
        keywords: 'dark light mode theme lab paper iris',
        run: () => { if (labController.toggleSurface) labController.toggleSurface(); }
      },
      {
        title: 'Copy Email (' + site.meta.email + ')',
        kind: 'Contact',
        keywords: 'email contact consultation mcp',
        run: () => { if (labController.copyEmail) labController.copyEmail(); }
      }
    ];

    (site.navigation || []).forEach(nav => {
      cmdEntries.push({
        title: nav.label,
        kind: 'Section',
        keywords: nav.id,
        run: () => {
          const el = document.getElementById(nav.id);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    expDocs.forEach((d, idx) => {
      cmdEntries.push({
        title: `${d.meta.company} · ${d.meta.role}`,
        kind: 'Experience',
        keywords: d.meta.summary || '',
        run: () => {
          const items = document.querySelectorAll('#experience-list .acc-item');
          const target = items[idx];
          if (target) {
            target.classList.add('open');
            const btn = target.querySelector('.acc-trigger');
            if (btn) btn.setAttribute('aria-expanded', 'true');
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    });

    projDocs.forEach(d => {
      const firstUrl = (d.meta.links && d.meta.links[0]) ? (d.meta.links[0].split('|')[1] || '').trim() : '';
      cmdEntries.push({
        title: d.meta.title,
        kind: 'Open Source',
        keywords: d.meta.eyebrow || '',
        run: () => {
          if (firstUrl) window.open(firstUrl, '_blank', 'noopener');
          else document.getElementById('projects').scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    (appsData.apps || []).forEach(app => {
      cmdEntries.push({
        title: app.name,
        kind: 'iOS App',
        ar: app.lang === 'ar',
        keywords: 'ios app store apple',
        run: () => window.open(app.url, '_blank', 'noopener')
      });
    });

    cmdEntries.push({
      title: 'Inspect llms.txt Agent Discovery Index',
      kind: 'MCP / AI',
      keywords: 'llms.txt agent mcp openai claude',
      run: () => window.open('./llms.txt', '_blank', 'noopener')
    });

    initCommandPalette(cmdEntries);

    // Optional Live npm Telemetry Refresh
    if (site.telemetry && site.telemetry.npmPackage) {
      try {
        const r = await fetch(`https://api.npmjs.org/downloads/range/2020-01-01:2027-12-31/${site.telemetry.npmPackage}`);
        if (r.ok) {
          const d = await r.json();
          const sum = (d.downloads || []).reduce((a, x) => a + x.downloads, 0);
          const badgeEl = document.getElementById(site.telemetry.npmTargetId);
          if (sum > 20500 && badgeEl) {
            badgeEl.textContent = Math.floor(sum / 1000) + 'K+';
          }
        }
      } catch (_) {}
    }
  }

  bootstrap().catch(err => console.error('Portfolio init error:', err));
})();
