(() => {
  'use strict';

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  let currentEmail = 'rohith.kumarr411@gmail.com';

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  async function copyToClipboard(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(successMsg);
      } catch {
        showToast('Could not copy email');
      } finally {
        document.body.removeChild(ta);
      }
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderBentoCard(card, isProject) {
    const classes = ['bento-card'];
    if (isProject && card.featured) classes.push('bento-featured');
    else if (!isProject && card.wide) classes.push('bento-wide');

    const pillHtml = card.pill
      ? `<span class="bento-pill${card.pill_red ? ' bento-pill-red' : ''}">${escapeHtml(card.pill)}</span>`
      : '';
    const tagsHtml = (card.tags || [])
      .map((t) => `<span>${escapeHtml(t)}</span>`)
      .join('');
    const actionsHtml =
      isProject && card.actions && card.actions.length
        ? `<div class="project-actions" aria-label="Chat with Resume project dashboards">${card.actions
            .map(
              (a) =>
                `<a class="project-link-btn${a.primary ? ' project-link-primary' : ''}" href="${escapeHtml(a.href)}"${a.testid ? ` data-testid="${escapeHtml(a.testid)}"` : ''}>${escapeHtml(a.label)}</a>`
            )
            .join('')}</div>`
        : '';

    return `
      <article class="${classes.join(' ')}" data-testid="bento-card">
        <div class="bento-top">
          <span class="bento-tag">${escapeHtml(card.tag)}</span>
          ${pillHtml}
        </div>
        <h3>${escapeHtml(card.title)}</h3>
        <p>${card.description || ''}</p>
        <div class="bento-tags">${tagsHtml}</div>
        ${actionsHtml}
      </article>
    `;
  }

  async function hydrateFromProfile() {
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      if (!res.ok) return;
      const p = await res.json();
      if (!p || !p.name) return;

      if (p.email) {
        currentEmail = p.email;
        const emailLabel = document.querySelector('[data-testid="copy-email-btn"] .copy-text');
        if (emailLabel) emailLabel.textContent = p.email;
      }

      const heroBadge = document.querySelector('[data-testid="hero-badge"]');
      if (heroBadge && p.hero_badge) heroBadge.textContent = p.hero_badge;

      const heroName = document.querySelector('[data-testid="hero-name"]');
      if (heroName && p.first_name && p.last_name) {
        heroName.innerHTML = `<span>${escapeHtml(p.first_name)}</span><span>${escapeHtml(p.last_name)}</span>`;
      }

      const heroLead = document.querySelector('.hero-lead');
      if (heroLead && p.hero_lead_html) heroLead.innerHTML = p.hero_lead_html;

      const captionText = document.querySelector('[data-testid="portrait-caption"] span:last-child');
      if (captionText && p.portrait_caption) captionText.textContent = p.portrait_caption;

      const metricsStrip = document.querySelector('[data-testid="metrics-strip"]');
      if (metricsStrip && Array.isArray(p.metrics) && p.metrics.length) {
        metricsStrip.innerHTML = p.metrics
          .map(
            (m) =>
              `<div class="metric-cell"><span class="metric-num">${escapeHtml(m.value)}</span><span class="metric-label">${escapeHtml(m.label)}</span></div>`
          )
          .join('');
      }

      const companyBar = document.querySelector('[data-testid="experience-company"]');
      if (companyBar && p.company) {
        companyBar.innerHTML = `
          <div class="company-primary">
            <span class="company-name">${escapeHtml(p.company)}</span>
            <span class="company-role">${escapeHtml(p.role)}</span>
          </div>
          <div class="company-meta">
            <span>${escapeHtml(p.location_full || p.location)}</span>
            <span class="company-dot" aria-hidden="true">&middot;</span>
            <span>${escapeHtml(p.period)}</span>
          </div>
        `;
      }

      const expGrid = document.querySelector('[data-testid="experience-grid"]');
      if (expGrid && Array.isArray(p.experience_cards) && p.experience_cards.length) {
        expGrid.innerHTML = p.experience_cards.map((c) => renderBentoCard(c, false)).join('');
      }

      const projGrid = document.querySelector('[data-testid="projects-grid"]');
      if (projGrid && Array.isArray(p.projects) && p.projects.length) {
        projGrid.innerHTML = p.projects.map((c) => renderBentoCard(c, true)).join('');
      }

      const skillsGrid = document.querySelector('.skills-bento');
      if (skillsGrid && Array.isArray(p.skill_groups) && p.skill_groups.length) {
        skillsGrid.innerHTML = p.skill_groups
          .map(
            (g) =>
              `<div class="skill-group" data-testid="skill-group"><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.items)}</p></div>`
          )
          .join('');
      }

      const certsList = document.querySelector('[data-testid="certs-bar"] .certs-list');
      if (certsList && p.certifications_html) {
        certsList.innerHTML = p.certifications_html;
      }

      const footerSpan = document.querySelector('.site-footer > span');
      if (footerSpan && p.name && p.location) {
        footerSpan.textContent = `${p.name.toUpperCase()} · ${p.location.toUpperCase()}`;
      }
    } catch {
      // Keep static fallback content if /api/profile is unavailable
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('resume-chat-theme', next);
    } catch {
      // Ignore storage errors
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      copyToClipboard(currentEmail, 'Email copied to clipboard');
    });
  }

  hydrateFromProfile();
})();
