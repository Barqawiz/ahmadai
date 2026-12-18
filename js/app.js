// Minimalist Founder Portfolio Engine (Client-Side Markdown + JSON Loader)
// Designed for GitHub Pages (zero build server required).
// Reads ./content/site.json and ./content/<section>/*.md via fetch(), with automatic
// fallback to window.__CONTENT_FALLBACK__ if opened locally via file://.

(function () {
  'use strict';

  const CACHE_VER = '20261218o';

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
    // Convert ==highlighted phrase== into accented span while animating every word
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

  function renderAdvisorySection(sectionEl, containerEl, doc) {
    const { meta, body } = doc;
    if (meta.enabled === false) return;
    sectionEl.hidden = false;

    const formattedTitle = (meta.title || '').replace(/==(.+?)==/g, '<span class="hl">$1</span>');

    const pluginsHtml = (meta.plugins || []).map(row => {
      const parts = row.split('|').map(s => s.trim());
      const [title, store, iconPath, url] = parts;
      return `
        <a class="plugin-pill" href="${url || '#'}" target="_blank" rel="noopener">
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
            <a class="btn-primary-cta" href="${meta.ctaUrl || '#'}">${meta.ctaLabel || 'Work With Me →'}</a>
            <a class="btn-llms" href="./llms.txt" target="_blank" rel="noopener">llms.txt ↗</a>
          </div>
        </div>

        <div class="mcp-visual" aria-label="SEO to AI Agent MCP Architecture">
          <div class="mcp-origin">
            <strong>${meta.sourceNodeTitle || 'Your Site'}</strong>
            <code>${meta.sourceNodeSub || 'MCP + llms.txt'}</code>
          </div>
          <svg class="mcp-wires" viewBox="0 0 54 96" aria-hidden="true">
            <path class="wire-path" d="M 2 48 C 24 48, 24 22, 52 22" />
            <path class="wire-path" d="M 2 48 C 24 48, 24 74, 52 74" />
            <circle cx="4" cy="48" r="3" fill="#1E436E" />
            <circle cx="50" cy="22" r="3" fill="#1E436E" />
            <circle cx="50" cy="74" r="3" fill="#C2410C" />
          </svg>
          <div class="mcp-mobile-arrow" aria-hidden="true">↓ MCP · llms.txt ↓</div>
          <div class="plugins-stack">${pluginsHtml}</div>
        </div>
      </div>`;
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

    return `
      <div class="acc-item spotlight-card reveal-el${isOpen ? ' open' : ''}" style="transition-delay:${index * 75}ms">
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

    return `
      <div>
        <span class="kept-kicker" style="margin-bottom:4px;">${appsData.eyebrow || ''}</span>
        <strong style="font-family:var(--heading); font-size:18px; display:block;">${appsData.title || ''}</strong>
        <span style="font-size:13.5px; color:var(--ink-soft);">${appsData.subtitle || ''}</span>
      </div>
      <div class="dock-icons" id="dock-icons">${iconsHtml}</div>
      <a class="ext-link" href="${appsData.catalogLinkUrl}" target="_blank" rel="noopener">${appsData.catalogLinkLabel}</a>`;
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

    // Progressive enhancement with Kit's inline embed script (ported from docs KitSubscribe.js)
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

  /* ---------- 4. Interactive Motion & UI Controllers ---------- */
  function initScrollAndNavAnimations() {
    const progressEl = document.getElementById('scroll-progress');
    const navItems = Array.from(document.querySelectorAll('.pill-nav a.nav-item'));
    const glider = document.getElementById('nav-glider');
    const sections = navItems.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

    function moveGliderTo(linkEl) {
      if (!linkEl || !glider) return;
      glider.style.opacity = '1';
      glider.style.width = linkEl.offsetWidth + 'px';
      glider.style.transform = `translateX(${linkEl.offsetLeft}px)`;
      navItems.forEach(item => item.classList.toggle('active', item === linkEl));
      // Keep active tab scrolled into view inside horizontal mobile strip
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

      // Scroll-spy active section (including bottom-of-page snap for final section)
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

    // KPI Animated Counters
    const countIO = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        countIO.unobserve(el);
        const target = parseInt(el.dataset.target, 10) || 0;
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        const duration = 1050;
        const t0 = performance.now();

        function tick(now) {
          const p = Math.min((now - t0) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = prefix + Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.25 });

    document.querySelectorAll('.metric-num').forEach(el => countIO.observe(el));
  }

  function initSpotlightsAndDock() {
    // Cursor radial sheen on cards
    document.querySelectorAll('.spotlight-card, .metric-box').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    // macOS-style spring magnification on iOS App Dock (desktop pointer devices only)
    const dock = document.getElementById('dock-icons');
    if (dock && window.matchMedia('(hover: hover)').matches) {
      const apps = Array.from(dock.querySelectorAll('.dock-app'));
      apps.forEach((app, idx) => {
        app.addEventListener('mouseenter', () => {
          apps.forEach((other, j) => {
            const dist = Math.abs(idx - j);
            if (dist === 0) other.style.transform = 'translateY(-7px) scale(1.18)';
            else if (dist === 1) other.style.transform = 'translateY(-3px) scale(1.07)';
            else other.style.transform = 'translateY(0) scale(1)';
          });
        });
      });
      dock.addEventListener('mouseleave', () => {
        apps.forEach(other => { other.style.transform = ''; });
      });
    }
  }

  function initHeroGraphCanvas() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('hero-canvas');
    const hero = document.getElementById('hero-section');
    if (!canvas || !hero) return;

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let mouse = { x: -999, y: -999 };
    let visible = true;

    const nodes = Array.from({ length: 32 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00032,
      vy: (Math.random() - 0.5) * 0.00032,
      r: 2.0 + Math.random() * 1.4
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('mouseleave', () => { mouse.x = -999; mouse.y = -999; });
    window.addEventListener('resize', resize);
    resize();

    const obs = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
    });
    obs.observe(hero);

    function draw() {
      if (visible && width > 0) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
          if (n.y < 0.05 || n.y > 0.95) n.vy *= -1;

          const px = n.x * width;
          const py = n.y * height;

          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const qx = m.x * width;
            const qy = m.y * height;
            const d = Math.hypot(px - qx, py - qy);
            if (d < 185) {
              const alpha = (1 - d / 185) * 0.19;
              ctx.strokeStyle = `rgba(30, 67, 110, ${alpha.toFixed(3)})`;
              ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(qx, qy);
              ctx.stroke();
            }
          }

          const md = Math.hypot(px - mouse.x, py - mouse.y);
          if (md < 195) {
            const mAlpha = (1 - md / 195) * 0.30;
            ctx.strokeStyle = `rgba(194, 65, 12, ${mAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }

          ctx.fillStyle = 'rgba(30, 67, 110, 0.36)';
          ctx.beginPath();
          ctx.arc(px, py, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- 5. Bootstrap Portfolio from ./content/ ---------- */
  async function bootstrap() {
    const site = await loadJSON('./content/site.json');
    document.title = site.meta.pageTitle || site.meta.name;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && site.meta.description) descMeta.setAttribute('content', site.meta.description);

    // Navigation & Copy Email
    document.getElementById('nav-brand').textContent = site.meta.name;
    const navTrack = document.getElementById('nav-links-track');
    (site.navigation || []).forEach(item => {
      const a = document.createElement('a');
      a.href = '#' + item.id;
      a.className = 'nav-item';
      a.textContent = item.label;
      navTrack.appendChild(a);
    });

    let toastTimer = null;
    document.getElementById('btn-copy-email').addEventListener('click', () => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(site.meta.email).catch(() => {});
      }
      const toast = document.getElementById('toast');
      toast.textContent = 'Copied ' + site.meta.email;
      toast.classList.add('visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('visible'), 4000);
    });

    // Hero Markdown
    const heroDoc = parseMarkdownDoc(await loadText('./content/hero.md'));
    document.getElementById('hero-eyebrow').textContent = heroDoc.meta.eyebrow || '';
    renderKineticHeadline(document.getElementById('hero-headline'), heroDoc.meta.headline || '');
    const heroSub = document.getElementById('hero-sub');
    heroSub.style.animationDelay = '0.32s';
    // Screens under 800px show the shorter intro (shortIntro in hero.md) when there is one.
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
          <img src="${heroDoc.meta.photo}" alt="${heroDoc.meta.photoAlt || site.meta.name}" />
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

    // KPI Metrics
    document.getElementById('metrics-strip').innerHTML = (site.metrics || []).map(m => `
      <div class="metric-box">
        <div class="metric-num" data-target="${m.target}" data-prefix="${m.prefix || ''}" data-suffix="${m.suffix || ''}">0</div>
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
    document.getElementById('footer-tagline').textContent = site.meta.footerTagline || '';

    // Activate Animations & Interactive Physics
    initScrollAndNavAnimations();
    initRevealAndCounters();
    initSpotlightsAndDock();
    initHeroGraphCanvas();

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
