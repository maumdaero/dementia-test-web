/**
 * 마음기억 — 앱 상태 관리, 렌더링, 채점, 음성 안내(TTS), 기록 저장
 */

(function () {
  const STORAGE_KEY = 'maeum_memory_history_v1';
  const FONT_KEY = 'maeum_memory_font_v1';

  const state = {
    currentView: 'home',
    ttsEnabled: false,
    lastResultMode: null,

    // 인지기능 테스트 상태
    cogQuestions: [],
    cogIndex: 0,
    cogAnswers: {},

    // 문진표 상태
    chkIndex: 0,
    chkAnswers: {}
  };

  // DOM 캐시
  const views = {
    home: document.getElementById('view-home'),
    cognitive: document.getElementById('view-cognitive'),
    checklist: document.getElementById('view-checklist'),
    result: document.getElementById('view-result')
  };

  const els = {
    btnHomeLogo: document.getElementById('btn-home-logo'),
    fontBtns: document.querySelectorAll('.font-btn'),
    btnTtsToggle: document.getElementById('btn-tts-toggle'),

    btnStartCog: document.getElementById('btn-start-cognitive'),
    btnStartChk: document.getElementById('btn-start-checklist'),
    historyList: document.getElementById('history-list'),
    btnClearHistory: document.getElementById('btn-clear-history'),

    // 인지 테스트
    btnCogExit: document.getElementById('btn-cog-exit'),
    cogDomainBadge: document.getElementById('cog-domain-badge'),
    cogStepCounter: document.getElementById('cog-step-counter'),
    cogProgressBar: document.getElementById('cog-progress-bar'),
    cogProgressFill: document.getElementById('cog-progress-fill'),
    cogContainer: document.getElementById('cog-question-container'),
    btnCogSpeak: document.getElementById('btn-cog-speak'),
    btnCogPrev: document.getElementById('btn-cog-prev'),
    btnCogNext: document.getElementById('btn-cog-next'),

    // 문진표
    btnChkExit: document.getElementById('btn-chk-exit'),
    chkStepCounter: document.getElementById('chk-step-counter'),
    chkProgressBar: document.getElementById('chk-progress-bar'),
    chkProgressFill: document.getElementById('chk-progress-fill'),
    chkContainer: document.getElementById('chk-question-container'),
    btnChkSpeak: document.getElementById('btn-chk-speak'),
    btnChkPrev: document.getElementById('btn-chk-prev'),
    btnChkNext: document.getElementById('btn-chk-next'),

    // 결과
    resultTypeBadge: document.getElementById('result-type-badge'),
    resultHeading: document.getElementById('result-heading'),
    resultScoreRing: document.getElementById('result-score-ring'),
    resultScoreValue: document.getElementById('result-score-value'),
    resultScoreTotal: document.getElementById('result-score-total'),
    resultStatusPill: document.getElementById('result-status-pill'),
    resultHeadline: document.getElementById('result-headline'),
    resultDescription: document.getElementById('result-description'),
    resultDate: document.getElementById('result-date'),
    resultBreakdownTitle: document.getElementById('result-breakdown-title'),
    resultBreakdownList: document.getElementById('result-breakdown-list'),
    btnPrintResult: document.getElementById('btn-print-result'),
    btnRetryOther: document.getElementById('btn-retry-other'),
    btnBackHome: document.getElementById('btn-back-home')
  };

  /* ---------------- 유틸리티 ---------------- */
  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakText(text) {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ko-KR';
    utter.rate = 0.92; // 어르신이 듣기 편한 약간 느린 속도
    window.speechSynthesis.speak(utter);
  }

  function formatKoreanDate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    const hh = String(dateObj.getHours()).padStart(2, '0');
    const mm = String(dateObj.getMinutes()).padStart(2, '0');
    return `${y}.${m}.${d} ${hh}:${mm}`;
  }

  function switchView(name) {
    stopSpeech();
    state.currentView = name;
    Object.keys(views).forEach((key) => {
      const isActive = key === name;
      views[key].hidden = !isActive;
      views[key].classList.toggle('active', isActive);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------- 글자 크기 & 음성 토글 ---------------- */
  function applyFontSize(size) {
    document.body.setAttribute('data-font-size', size);
    els.fontBtns.forEach((btn) => {
      const active = btn.dataset.size === size;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    try {
      localStorage.setItem(FONT_KEY, size);
    } catch (_) {}
  }

  function initAccessibilityControls() {
    let savedSize = 'normal';
    try {
      savedSize = localStorage.getItem(FONT_KEY) || 'normal';
    } catch (_) {}
    applyFontSize(savedSize);

    els.fontBtns.forEach((btn) => {
      btn.addEventListener('click', () => applyFontSize(btn.dataset.size));
    });

    els.btnTtsToggle.addEventListener('click', () => {
      state.ttsEnabled = !state.ttsEnabled;
      els.btnTtsToggle.setAttribute('aria-pressed', String(state.ttsEnabled));
      els.btnTtsToggle.querySelector('.tts-label').textContent = state.ttsEnabled
        ? '음성 안내 켜짐'
        : '음성 안내 꺼짐';
      if (!state.ttsEnabled) {
        stopSpeech();
      } else {
        speakText('음성 안내가 켜졌습니다.');
      }
    });
  }

  /* ---------------- 기록 저장/조회 ---------------- */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistoryItem(entry) {
    const list = loadHistory();
    list.unshift(entry);
    const trimmed = list.slice(0, 15);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (_) {}
    renderHistory();
  }

  function renderHistory() {
    const list = loadHistory();
    if (!list.length) {
      els.historyList.innerHTML =
        '<p class="empty-history">아직 저장된 검사 기록이 없습니다. 테스트를 완료하면 이곳에 날짜별로 기록됩니다.</p>';
      els.btnClearHistory.hidden = true;
      return;
    }

    els.btnClearHistory.hidden = false;
    els.historyList.innerHTML = list
      .map((item) => {
        const pillClass =
          item.level === 'ok' ? 'status-ok' : item.level === 'warn' ? 'status-warn' : 'status-alert';
        return `
          <div class="history-item">
            <div class="history-meta">
              <span class="history-title">${item.modeLabel}</span>
              <span class="history-date">${item.dateStr}</span>
            </div>
            <div class="history-score-wrap">
              <span class="history-score">${item.scoreText}</span>
              <span class="status-pill ${pillClass}" style="margin-bottom:0; font-size:0.84rem;">${item.statusLabel}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /* ---------------- 인지기능 직접 테스트 ---------------- */
  function startCognitiveTest() {
    state.cogQuestions = generateCognitiveSession();
    state.cogIndex = 0;
    state.cogAnswers = {};
    switchView('cognitive');
    renderCognitiveStep();
  }

  function getCogCurrentSpeechText(q) {
    if (q.type === 'memorize') {
      const wordsStr = q.words.map((w) => w.word).join(', ');
      return `${q.title}. 기억하실 단어는 ${wordsStr} 입니다. ${q.hint}`;
    }
    return `${q.title}. ${q.hint || ''}`;
  }

  function renderCognitiveStep() {
    const q = state.cogQuestions[state.cogIndex];
    const total = state.cogQuestions.length;
    const pct = Math.round(((state.cogIndex + 1) / total) * 100);

    els.cogDomainBadge.textContent = q.domainLabel;
    els.cogStepCounter.textContent = `${state.cogIndex + 1} / ${total}`;
    els.cogProgressBar.setAttribute('aria-valuenow', String(pct));
    els.cogProgressFill.style.width = `${pct}%`;

    els.btnCogPrev.hidden = state.cogIndex === 0;
    els.btnCogNext.textContent = state.cogIndex === total - 1 ? '결과 보기' : '다음으로';

    let html = `<h2 class="question-title">${q.title}</h2>`;
    if (q.hint) {
      html += `<p class="question-hint">${q.hint}</p>`;
    }

    const saved = state.cogAnswers[q.id];

    if (q.type === 'memorize') {
      html += `
        <div class="memory-words-box">
          ${q.words
            .map(
              (w) => `
            <div class="memory-word-card">
              <span class="memory-word-emoji" aria-hidden="true">${w.emoji}</span>
              <span class="memory-word-text">${w.word}</span>
            </div>
          `
            )
            .join('')}
        </div>
        <div class="memory-tip">
          💡 세 단어를 마음속으로 천천히 되뇌어 보신 뒤, 아래 <strong>‘다음으로’</strong> 버튼을 눌러 주세요.
        </div>
      `;
      els.cogContainer.innerHTML = html;
      els.btnCogNext.disabled = false;
    } else if (q.type === 'single' || q.type === 'sequence' || q.type === 'visual_single') {
      if (q.type === 'sequence') {
        html += `
          <div class="visual-stimulus">
            <div class="sequence-display">
              ${q.sequence.map((d) => `<span class="seq-digit">${d}</span>`).join('')}
            </div>
          </div>
        `;
      } else if (q.type === 'visual_single') {
        html += `<div class="visual-stimulus">${q.visualHtml}</div>`;
      }

      const gridClass = q.layout === 'single-col' ? 'options-grid single-col' : 'options-grid';
      html += `
        <div class="${gridClass}" role="radiogroup" aria-label="${q.title}">
          ${q.options
            .map((opt) => {
              const isSelected = saved === opt;
              return `
                <button type="button" class="option-btn ${isSelected ? 'selected' : ''}" data-val="${opt}" role="radio" aria-checked="${isSelected}">
                  <span>${opt}</span>
                  <span class="option-check" aria-hidden="true">✓</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
      els.cogContainer.innerHTML = html;
      els.btnCogNext.disabled = saved === undefined;

      els.cogContainer.querySelectorAll('.option-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cogAnswers[q.id] = btn.dataset.val;
          renderCognitiveStep();
        });
      });
    } else if (q.type === 'visual_choices') {
      html += `<div class="visual-stimulus">${q.visualHtml}</div>`;
      html += `
        <div class="options-grid" role="radiogroup" aria-label="${q.title}">
          ${q.choices
            .map((ch) => {
              const isSelected = saved === ch.id;
              return `
                <button type="button" class="option-btn shape-option-btn ${isSelected ? 'selected' : ''}" data-val="${ch.id}" role="radio" aria-checked="${isSelected}">
                  ${ch.svg}
                  <span>${ch.label}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
      els.cogContainer.innerHTML = html;
      els.btnCogNext.disabled = saved === undefined;

      els.cogContainer.querySelectorAll('.option-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.cogAnswers[q.id] = btn.dataset.val;
          renderCognitiveStep();
        });
      });
    } else if (q.type === 'recall') {
      const selectedArr = Array.isArray(saved) ? saved : [];
      html += `<span class="recall-counter">선택한 단어: ${selectedArr.length} / 3개</span>`;
      html += `
        <div class="options-grid three-col">
          ${q.options
            .map((word) => {
              const isSelected = selectedArr.includes(word);
              return `
                <button type="button" class="option-btn ${isSelected ? 'selected' : ''}" data-val="${word}" aria-pressed="${isSelected}">
                  <span>${word}</span>
                  <span class="option-check" aria-hidden="true">✓</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
      els.cogContainer.innerHTML = html;
      els.btnCogNext.disabled = selectedArr.length !== 3;

      els.cogContainer.querySelectorAll('.option-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.val;
          let nextArr = Array.isArray(state.cogAnswers[q.id]) ? [...state.cogAnswers[q.id]] : [];
          if (nextArr.includes(val)) {
            nextArr = nextArr.filter((w) => w !== val);
          } else if (nextArr.length < 3) {
            nextArr.push(val);
          }
          state.cogAnswers[q.id] = nextArr;
          renderCognitiveStep();
        });
      });
    }

    if (state.ttsEnabled) {
      speakText(getCogCurrentSpeechText(q));
    }
  }

  function finishCognitiveTest() {
    const domainScores = {
      orientation: 0,
      attention: 0,
      visuospatial: 0,
      language: 0,
      memory: 0
    };

    state.cogQuestions.forEach((q) => {
      if (q.type === 'memorize') return;
      const userAns = state.cogAnswers[q.id];

      if (q.type === 'recall') {
        const selected = Array.isArray(userAns) ? userAns : [];
        const hits = selected.filter((w) => q.targets.includes(w)).length;
        const recallMap = { 0: 0, 1: 7, 2: 14, 3: 20 };
        domainScores.memory += recallMap[hits] || 0;
      } else if (userAns === q.answer) {
        domainScores[q.domain] += q.points;
      }
    });

    const totalScore = Object.values(domainScores).reduce((a, b) => a + b, 0);

    let level = 'ok';
    let statusLabel = '양호 (정상 범위)';
    let headline = '전반적인 인지기능이 안정적인 편입니다.';
    let description =
      '날짜 인지, 계산, 시공간, 기억력 등 주요 영역에서 좋은 결과를 보이셨습니다. 지금처럼 규칙적인 운동과 두뇌 활동을 꾸준히 이어가 주세요.';

    if (totalScore < 65) {
      level = 'alert';
      statusLabel = '전문 상담 권장';
      headline = '일부 인지 영역에서 세심한 확인이 필요합니다.';
      description =
        '컨디션이나 피로에 따라 점수가 낮게 나올 수도 있지만, 정확한 확인을 위해 가까운 보건소 치매안심센터(무료 선별검사)나 신경과 진료를 받아보시길 권해 드립니다.';
    } else if (totalScore < 85) {
      level = 'warn';
      statusLabel = '관심 필요 (주의 단계)';
      headline = '가벼운 인지 저하 신호가 일부 관찰되었습니다.';
      description =
        '부족했던 영역을 중심으로 평소 생활 습관을 점검해 보시고, 3~6개월 뒤 다시 검사하거나 치매안심센터에서 무료 정밀 선별검사를 받아보시면 좋습니다.';
    }

    const breakdown = Object.keys(DOMAIN_META).map((key) => ({
      label: DOMAIN_META[key].label,
      score: domainScores[key],
      max: DOMAIN_META[key].max
    }));

    const dateStr = formatKoreanDate(new Date());

    saveHistoryItem({
      mode: 'cognitive',
      modeLabel: '인지기능 직접 테스트',
      scoreText: `${totalScore} / 100점`,
      statusLabel,
      level,
      dateStr
    });

    showResultView({
      mode: 'cognitive',
      typeBadge: '인지기능 직접 테스트 결과',
      scoreValue: totalScore,
      scoreTotalText: '/ 100점',
      level,
      statusLabel,
      headline,
      description,
      dateStr,
      breakdownTitle: '5대 인지 영역별 세부 점수',
      breakdown
    });
  }

  /* ---------------- 일상생활 치매 선별 문진표 ---------------- */
  function startChecklist() {
    state.chkIndex = 0;
    state.chkAnswers = {};
    switchView('checklist');
    renderChecklistStep();
  }

  function renderChecklistStep() {
    const q = CHECKLIST_QUESTIONS[state.chkIndex];
    const total = CHECKLIST_QUESTIONS.length;
    const pct = Math.round(((state.chkIndex + 1) / total) * 100);

    els.chkStepCounter.textContent = `${state.chkIndex + 1} / ${total}`;
    els.chkProgressBar.setAttribute('aria-valuenow', String(pct));
    els.chkProgressFill.style.width = `${pct}%`;

    els.btnChkPrev.hidden = state.chkIndex === 0;
    els.btnChkNext.textContent = state.chkIndex === total - 1 ? '결과 보기' : '다음으로';

    const saved = state.chkAnswers[q.id];
    const choices = [
      { value: 0, label: '아니오 (그렇지 않다)' },
      { value: 1, label: '가끔 그렇다 (이전보다 조금 늘었다)' },
      { value: 2, label: '자주 그렇다 (뚜렷하게 늘었다)' }
    ];

    els.chkContainer.innerHTML = `
      <p class="question-hint" style="margin-bottom:8px; font-weight:700; color:var(--secondary);">[${q.category}] 최근 1년간의 변화를 기준으로 선택해 주세요</p>
      <h2 class="question-title">${state.chkIndex + 1}. ${q.text}</h2>
      <div class="options-grid single-col" role="radiogroup" aria-label="${q.text}">
        ${choices
          .map((ch) => {
            const isSelected = saved === ch.value;
            return `
              <button type="button" class="option-btn ${isSelected ? 'selected' : ''}" data-val="${ch.value}" role="radio" aria-checked="${isSelected}">
                <span>${ch.label}</span>
                <span class="option-check" aria-hidden="true">✓</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    els.btnChkNext.disabled = saved === undefined;

    els.chkContainer.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chkAnswers[q.id] = Number(btn.dataset.val);
        renderChecklistStep();
      });
    });

    if (state.ttsEnabled) {
      speakText(`${state.chkIndex + 1}번 문항. ${q.text}`);
    }
  }

  function finishChecklist() {
    let totalScore = 0;
    const catTotals = {};
    const catMax = {};

    CHECKLIST_QUESTIONS.forEach((q) => {
      const val = state.chkAnswers[q.id] || 0;
      totalScore += val;
      catTotals[q.category] = (catTotals[q.category] || 0) + val;
      catMax[q.category] = (catMax[q.category] || 0) + 2;
    });

    let level = 'ok';
    let statusLabel = '양호 (낮은 위험)';
    let headline = '일상생활에서 보고된 인지 변화가 크지 않습니다.';
    let description =
      '현재까지 일상생활 수행에 뚜렷한 어려움은 보이지 않습니다. 평소 건강한 생활 습관을 유지하시며 6개월~1년마다 가볍게 점검해 보세요.';

    if (totalScore >= 10) {
      level = 'alert';
      statusLabel = '전문 상담 권장';
      headline = '일상생활에서 여러 인지 저하 신호가 확인되었습니다.';
      description =
        '기억력이나 일상 수행 능력의 변화가 반복되고 있어 전문적인 평가가 도움이 됩니다. 가까운 보건소 치매안심센터 또는 신경과 방문을 권장합니다.';
    } else if (totalScore >= 6) {
      level = 'warn';
      statusLabel = '관심 필요 (주의 단계)';
      headline = '가벼운 인지 변화가 관찰되고 있습니다.';
      description =
        '조기에 확인하고 관리할수록 좋습니다. 가까운 치매안심센터에서 무료 선별검사를 받아보시거나, 가족과 함께 변화 추이를 살펴보시기 바랍니다.';
    }

    // 문진표는 점수가 낮을수록 양호하므로 바 표시 시 위험도 안내
    const breakdown = Object.keys(catTotals).map((cat) => ({
      label: cat,
      score: catTotals[cat],
      max: catMax[cat],
      inverse: true
    }));

    const dateStr = formatKoreanDate(new Date());

    saveHistoryItem({
      mode: 'checklist',
      modeLabel: '일상생활 치매 선별 문진표',
      scoreText: `${totalScore} / 20점`,
      statusLabel,
      level,
      dateStr
    });

    showResultView({
      mode: 'checklist',
      typeBadge: '일상생활 선별 문진표 결과',
      scoreValue: totalScore,
      scoreTotalText: '/ 20점 (낮을수록 양호)',
      level,
      statusLabel,
      headline,
      description,
      dateStr,
      breakdownTitle: '항목별 체크 점수 (점수가 높을수록 불편감 큼)',
      breakdown
    });
  }

  /* ---------------- 결과 화면 렌더링 ---------------- */
  function showResultView(res) {
    state.lastResultMode = res.mode;
    els.resultTypeBadge.textContent = res.typeBadge;
    els.resultScoreValue.textContent = String(res.scoreValue);
    els.resultScoreTotal.textContent = res.scoreTotalText;

    els.resultScoreRing.className = 'score-ring';
    els.resultStatusPill.className = 'status-pill';

    if (res.level === 'ok') {
      els.resultStatusPill.classList.add('status-ok');
    } else if (res.level === 'warn') {
      els.resultScoreRing.classList.add('status-warn');
      els.resultStatusPill.classList.add('status-warn');
    } else {
      els.resultScoreRing.classList.add('status-alert');
      els.resultStatusPill.classList.add('status-alert');
    }

    els.resultStatusPill.textContent = res.statusLabel;
    els.resultHeadline.textContent = res.headline;
    els.resultDescription.textContent = res.description;
    els.resultDate.textContent = `검사 일시: ${res.dateStr}`;
    els.resultBreakdownTitle.textContent = res.breakdownTitle;

    els.resultBreakdownList.innerHTML = res.breakdown
      .map((item) => {
        const pct = item.max > 0 ? Math.round((item.score / item.max) * 100) : 0;
        let fillClass = '';
        if (item.inverse) {
          if (pct >= 60) fillClass = 'low';
          else if (pct >= 30) fillClass = 'mid';
        } else {
          if (pct < 50) fillClass = 'low';
          else if (pct < 80) fillClass = 'mid';
        }
        return `
          <div class="breakdown-row">
            <div class="breakdown-top">
              <span>${item.label}</span>
              <span>${item.score} / ${item.max}점</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill ${fillClass}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    els.btnRetryOther.textContent =
      res.mode === 'cognitive' ? '일상생활 문진표도 해보기' : '인지기능 테스트도 해보기';

    switchView('result');

    if (state.ttsEnabled) {
      speakText(`검사가 완료되었습니다. 결과는 ${res.statusLabel}입니다. ${res.headline}`);
    }
  }

  /* ---------------- 이벤트 바인딩 ---------------- */
  function bindEvents() {
    els.btnHomeLogo.addEventListener('click', () => switchView('home'));
    els.btnStartCog.addEventListener('click', startCognitiveTest);
    els.btnStartChk.addEventListener('click', startChecklist);

    els.btnClearHistory.addEventListener('click', () => {
      if (window.confirm('저장된 검사 기록을 모두 삭제할까요?')) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (_) {}
        renderHistory();
      }
    });

    // 인지 테스트 네비게이션
    els.btnCogExit.addEventListener('click', () => switchView('home'));
    els.btnCogSpeak.addEventListener('click', () => {
      const q = state.cogQuestions[state.cogIndex];
      if (q) speakText(getCogCurrentSpeechText(q));
    });
    els.btnCogPrev.addEventListener('click', () => {
      if (state.cogIndex > 0) {
        state.cogIndex -= 1;
        renderCognitiveStep();
      }
    });
    els.btnCogNext.addEventListener('click', () => {
      if (state.cogIndex < state.cogQuestions.length - 1) {
        state.cogIndex += 1;
        renderCognitiveStep();
      } else {
        finishCognitiveTest();
      }
    });

    // 문진표 네비게이션
    els.btnChkExit.addEventListener('click', () => switchView('home'));
    els.btnChkSpeak.addEventListener('click', () => {
      const q = CHECKLIST_QUESTIONS[state.chkIndex];
      if (q) speakText(`${state.chkIndex + 1}번 문항. ${q.text}`);
    });
    els.btnChkPrev.addEventListener('click', () => {
      if (state.chkIndex > 0) {
        state.chkIndex -= 1;
        renderChecklistStep();
      }
    });
    els.btnChkNext.addEventListener('click', () => {
      if (state.chkIndex < CHECKLIST_QUESTIONS.length - 1) {
        state.chkIndex += 1;
        renderChecklistStep();
      } else {
        finishChecklist();
      }
    });

    // 결과 화면 액션
    els.btnPrintResult.addEventListener('click', () => window.print());
    els.btnRetryOther.addEventListener('click', () => {
      if (state.lastResultMode === 'cognitive') {
        startChecklist();
      } else {
        startCognitiveTest();
      }
    });
    els.btnBackHome.addEventListener('click', () => switchView('home'));
  }

  /* ---------------- 초기화 ---------------- */
  initAccessibilityControls();
  bindEvents();
  renderHistory();
})();
