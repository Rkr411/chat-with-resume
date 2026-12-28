(() => {
  'use strict';

  const API_BASE = window.location.pathname.startsWith('/chat/resume/deepeval')
    ? '/chat/resume/deepeval/api'
    : '/api';

  const targetSelect = document.getElementById('targetSelect');
  const judgeProviderSelect = document.getElementById('judgeProviderSelect');
  const judgeModelSelect = document.getElementById('judgeModelSelect');

  const chatbotDot = document.getElementById('chatbotDot');
  const chatbotUrl = document.getElementById('chatbotUrl');
  const ragDot = document.getElementById('ragDot');
  const ragUrl = document.getElementById('ragUrl');
  const judgeDot = document.getElementById('judgeDot');
  const judgeSubtitle = document.getElementById('judgeSubtitle');

  const passCount = document.getElementById('passCount');
  const failCount = document.getElementById('failCount');
  const pendingCount = document.getElementById('pendingCount');

  const alertBanner = document.getElementById('alertBanner');
  const alertMessage = document.getElementById('alertMessage');
  const alertCloseBtn = document.getElementById('alertCloseBtn');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  const categoryPills = document.getElementById('categoryPills');
  const runAllBtn = document.getElementById('runAllBtn');
  const resetRunsBtn = document.getElementById('resetRunsBtn');
  const metricsGrid = document.getElementById('metricsGrid');

  const detailsModal = document.getElementById('detailsModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalTitle = document.getElementById('modalTitle');
  const mId = document.getElementById('mId');
  const mScore = document.getElementById('mScore');
  const mThreshold = document.getElementById('mThreshold');
  const mPassed = document.getElementById('mPassed');
  const mJudge = document.getElementById('mJudge');
  const mElapsed = document.getElementById('mElapsed');
  const mInput = document.getElementById('mInput');
  const mOutput = document.getElementById('mOutput');
  const mReasoning = document.getElementById('mReasoning');
  const mExtra = document.getElementById('mExtra');

  let activeCategory = 'All';
  let activeTarget = 'All';
  let providersMap = {};
  let currentMetrics = [];

  function showAlert(msg) {
    alertMessage.textContent = msg;
    alertBanner.hidden = false;
  }

  function hideAlert() {
    alertBanner.hidden = true;
  }

  function populateModels(provider) {
    const models = providersMap[provider] || [];
    judgeModelSelect.innerHTML = '<option value="auto">auto</option>';
    models.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      judgeModelSelect.appendChild(opt);
    });
  }

  async function refreshHealth() {
    const provider = judgeProviderSelect.value;
    try {
      const resp = await fetch(`${API_BASE}/health?provider=${encodeURIComponent(provider)}`);
      const data = await resp.json();
      providersMap = data.providers || {};

      if (judgeModelSelect.options.length <= 1) {
        populateModels(provider);
      }

      chatbotDot.className = `status-dot ${data.chatbot.online ? 'online' : 'offline'}`;
      chatbotUrl.textContent = data.chatbot.url;

      ragDot.className = `status-dot ${data.rag.online ? 'online' : 'offline'}`;
      ragUrl.textContent = `${data.rag.url}/chat`;

      const selectedModel =
        judgeModelSelect.value === 'auto'
          ? (providersMap[provider] && providersMap[provider][0]) || 'auto'
          : judgeModelSelect.value;
      judgeDot.className = `status-dot ${data.judge.configured ? 'online' : 'warn'}`;
      judgeSubtitle.textContent = `${provider} · ${selectedModel}`;
    } catch {
      chatbotDot.className = 'status-dot offline';
      ragDot.className = 'status-dot offline';
      judgeDot.className = 'status-dot offline';
    }
  }

  function renderMetrics(data) {
    currentMetrics = data.metrics || [];
    passCount.textContent = data.summary.passed;
    failCount.textContent = data.summary.failed;
    pendingCount.textContent = data.summary.pending;

    metricsGrid.innerHTML = '';
    currentMetrics.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'metric-card';
      card.setAttribute('data-testid', 'de-metric-card');

      const catClass = `cat-${m.category.toLowerCase().replace(/[^a-z-]/g, '')}`;
      const run = m.run;
      const boxClass = run ? (run.passed ? 'status-box is-pass' : 'status-box is-fail') : 'status-box';

      let statusHtml = `
        <div class="status-pill-row">
          <span class="state-pill">PENDING</span>
        </div>
        <div class="status-sub">Click Run to evaluate</div>
      `;
      if (run) {
        statusHtml = `
          <div class="status-pill-row">
            <span class="state-pill">${run.status}</span>
            <span class="score-val">${Number(run.score).toFixed(3)}</span>
          </div>
          <div class="status-sub">${escapeHtml(run.reasoning)}</div>
          <div class="status-meta">${run.elapsed_ms} ms · ${escapeHtml(run.judge)}</div>
        `;
      }

      card.innerHTML = `
        <div class="card-top">
          <div class="card-badges">
            <span class="cat-badge ${catClass}">${escapeHtml(m.category)}</span>
            <span class="target-badge">${escapeHtml(m.target)}</span>
          </div>
          <span class="threshold-text">${m.operator} ${Number(m.threshold).toFixed(2)}</span>
        </div>
        <h3 class="metric-title">${escapeHtml(m.name)}</h3>
        <p class="metric-desc">${escapeHtml(m.description)}</p>
        <div class="${boxClass}">${statusHtml}</div>
        <div class="card-actions">
          <button type="button" class="btn-run" data-run-id="${m.id}">&#9654; Run</button>
          <button type="button" class="btn-details" data-details-id="${m.id}">Details</button>
        </div>
      `;

      metricsGrid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function loadMetrics() {
    const params = new URLSearchParams({
      category: activeCategory,
      target: activeTarget,
    });
    const resp = await fetch(`${API_BASE}/metrics?${params.toString()}`);
    const data = await resp.json();
    renderMetrics(data);
  }

  async function runSingleMetric(metricId, btnEl) {
    hideAlert();
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Running…';
    }
    try {
      const resp = await fetch(`${API_BASE}/metrics/${encodeURIComponent(metricId)}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: judgeProviderSelect.value,
          model: judgeModelSelect.value,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showAlert(data.detail || 'Evaluation failed.');
        return;
      }
      await loadMetrics();
    } catch (err) {
      showAlert(`Request failed: ${err.message}`);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = '&#9654; Run';
      }
    }
  }

  async function openDetailsModal(metricId) {
    const resp = await fetch(`${API_BASE}/metrics/${encodeURIComponent(metricId)}`);
    const data = await resp.json();
    const run = data.run;

    modalTitle.textContent = data.name;
    mId.textContent = data.id;
    mThreshold.textContent = `${data.operator} ${data.threshold}`;

    if (run) {
      mScore.textContent = Number(run.score).toFixed(2);
      mPassed.textContent = String(run.passed);
      mJudge.textContent = run.judge;
      mElapsed.textContent = `${run.elapsed_ms} ms`;
      mInput.textContent = run.input;
      mOutput.textContent = run.actual_output;
      mReasoning.textContent = run.reasoning;
      mExtra.textContent = JSON.stringify(run.extra || {}, null, 2);
    } else {
      mScore.textContent = 'PENDING';
      mPassed.textContent = 'null';
      mJudge.textContent = `${judgeProviderSelect.value}/${judgeModelSelect.value}`;
      mElapsed.textContent = '—';
      mInput.textContent = 'Not yet executed. Click Run on this metric card to evaluate against the live target.';
      mOutput.textContent = '—';
      mReasoning.textContent = '—';
      mExtra.textContent = JSON.stringify({ status: 'PENDING', target: data.target, category: data.category }, null, 2);
    }

    detailsModal.hidden = false;
  }

  // Event bindings
  targetSelect.addEventListener('change', () => {
    activeTarget = targetSelect.value;
    loadMetrics();
  });

  judgeProviderSelect.addEventListener('change', () => {
    populateModels(judgeProviderSelect.value);
    refreshHealth();
  });

  judgeModelSelect.addEventListener('change', refreshHealth);

  categoryPills.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-pill');
    if (!btn) return;
    categoryPills.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.getAttribute('data-category');
    loadMetrics();
  });

  metricsGrid.addEventListener('click', (e) => {
    const runBtn = e.target.closest('[data-run-id]');
    if (runBtn) {
      runSingleMetric(runBtn.getAttribute('data-run-id'), runBtn);
      return;
    }
    const detailsBtn = e.target.closest('[data-details-id]');
    if (detailsBtn) {
      openDetailsModal(detailsBtn.getAttribute('data-details-id'));
    }
  });

  runAllBtn.addEventListener('click', async () => {
    hideAlert();
    runAllBtn.disabled = true;
    runAllBtn.textContent = 'Running…';
    try {
      const resp = await fetch(`${API_BASE}/metrics/run-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: judgeProviderSelect.value,
          model: judgeModelSelect.value,
          target: activeTarget,
          category: activeCategory,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showAlert(data.detail || 'Run All failed.');
        return;
      }
      await loadMetrics();
    } catch (err) {
      showAlert(`Run All failed: ${err.message}`);
    } finally {
      runAllBtn.disabled = false;
      runAllBtn.innerHTML = '&#9654; Run All';
    }
  });

  resetRunsBtn.addEventListener('click', async () => {
    await fetch(`${API_BASE}/runs/reset`, { method: 'POST' });
    hideAlert();
    await loadMetrics();
  });

  alertCloseBtn.addEventListener('click', hideAlert);
  modalCloseBtn.addEventListener('click', () => {
    detailsModal.hidden = true;
  });
  detailsModal.addEventListener('click', (e) => {
    if (e.target === detailsModal) detailsModal.hidden = true;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !detailsModal.hidden) detailsModal.hidden = true;
  });

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('resume-chat-theme', next);
      } catch {
        // Ignore storage errors
      }
    });
  }

  // Init
  refreshHealth().then(loadMetrics);
})();
