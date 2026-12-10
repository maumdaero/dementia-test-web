/**
 * 마음기억 — 문항 데이터 및 동적 생성 유틸리티
 */

const MEMORY_SETS = [
  {
    targets: [
      { word: '비행기', emoji: '✈️' },
      { word: '연필', emoji: '✏️' },
      { word: '소나무', emoji: '🌲' }
    ],
    distractors: ['기차', '우산', '사과', '시계', '모자', '바다']
  },
  {
    targets: [
      { word: '자동차', emoji: '🚗' },
      { word: '시계', emoji: '⏰' },
      { word: '사과', emoji: '🍎' }
    ],
    distractors: ['자전거', '안경', '배추', '전화기', '구름', '구두']
  },
  {
    targets: [
      { word: '우산', emoji: '☂️' },
      { word: '호랑이', emoji: '🐯' },
      { word: '장미', emoji: '🌹' }
    ],
    distractors: ['모자', '토끼', '국화', '가방', '신발', '달력']
  }
];

const CLOCK_TASKS = [
  { hour: 3, minute: 10, answer: '3시 10분', options: ['2시 10분', '3시 10분', '3시 50분', '10시 15분'] },
  { hour: 11, minute: 10, answer: '11시 10분', options: ['11시 10분', '10시 11분', '2시 55분', '11시 50분'] },
  { hour: 4, minute: 30, answer: '4시 30분', options: ['4시 30분', '6시 20분', '3시 30분', '5시 30분'] }
];

const CHECKLIST_QUESTIONS = [
  {
    id: 'chk1',
    category: '기억력',
    text: '오늘이 몇 월 며칠인지, 무슨 요일인지 잘 모를 때가 있다.'
  },
  {
    id: 'chk2',
    category: '기억력',
    text: '자기가 놔둔 물건(열쇠, 지갑, 안경 등)을 자주 찾지 못한다.'
  },
  {
    id: 'chk3',
    category: '기억력',
    text: '같은 질문을 반복해서 물어보거나 했던 이야기를 또 한다.'
  },
  {
    id: 'chk4',
    category: '기억력',
    text: '약속을 하고서 잊어버리는 일이 이전보다 잦아졌다.'
  },
  {
    id: 'chk5',
    category: '언어·표현',
    text: '이야기 도중 알맞은 단어가 떠오르지 않아 “그것, 저것”으로 말하는 경우가 늘었다.'
  },
  {
    id: 'chk6',
    category: '시공간·길찾기',
    text: '평소 잘 다니던 동네나 익숙한 장소에서 길을 잠시 헤맨 적이 있다.'
  },
  {
    id: 'chk7',
    category: '계산·금전',
    text: '물건을 사고 거스름돈을 계산하거나 공과금을 관리하는 것이 전보다 어렵다.'
  },
  {
    id: 'chk8',
    category: '기구 사용',
    text: '전에는 잘 다루던 가전제품(세탁기, 리모컨, 전화기 등) 사용이 서툴러졌다.'
  },
  {
    id: 'chk9',
    category: '일상 판단',
    text: '가스불이나 전깃불을 끄는 것을 깜빡 잊는 일이 잦아졌다.'
  },
  {
    id: 'chk10',
    category: '성격·의욕',
    text: '예전에 즐기던 취미나 모임에 관심이 줄고, 사소한 일에 짜증이나 걱정이 늘었다.'
  }
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 아날로그 시계 SVG 생성
 */
function buildClockSvg(hour, minute) {
  const minuteAngle = minute * 6;
  const hourAngle = (hour % 12) * 30 + minute * 0.5;

  let ticks = '';
  let numbers = '';
  for (let i = 1; i <= 12; i++) {
    const deg = i * 30;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x1 = 100 + 82 * Math.cos(rad);
    const y1 = 100 + 82 * Math.sin(rad);
    const x2 = 100 + 90 * Math.cos(rad);
    const y2 = 100 + 90 * Math.sin(rad);
    ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#334155" stroke-width="2.5" stroke-linecap="round"/>`;

    const nx = 100 + 68 * Math.cos(rad);
    const ny = 100 + 68 * Math.sin(rad) + 6;
    numbers += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="16" font-weight="700" fill="#1E293B">${i}</text>`;
  }

  return `
    <svg width="200" height="200" viewBox="0 0 200 200" role="img" aria-label="아날로그 시계 그림">
      <circle cx="100" cy="100" r="94" fill="#FFFFFF" stroke="#1E5F54" stroke-width="5"/>
      ${ticks}
      ${numbers}
      <!-- 시침 (짧고 굵은 바늘) -->
      <line x1="100" y1="100" x2="100" y2="54" stroke="#1E293B" stroke-width="6.5" stroke-linecap="round" transform="rotate(${hourAngle} 100 100)"/>
      <!-- 분침 (길고 가는 바늘) -->
      <line x1="100" y1="100" x2="100" y2="30" stroke="#1E5F54" stroke-width="4" stroke-linecap="round" transform="rotate(${minuteAngle} 100 100)"/>
      <circle cx="100" cy="100" r="6" fill="#D97706"/>
    </svg>
  `;
}

/**
 * 도형 패턴 SVG 생성 (시공간 일치 찾기)
 */
function buildPatternSvg(variant) {
  const configs = {
    target: { topColor: '#1E5F54', circlePos: 'right', triangleRotate: 0 },
    d1: { topColor: '#D97706', circlePos: 'right', triangleRotate: 0 },
    d2: { topColor: '#1E5F54', circlePos: 'left', triangleRotate: 0 },
    d3: { topColor: '#1E5F54', circlePos: 'right', triangleRotate: 180 }
  };
  const cfg = configs[variant];
  const circleCx = cfg.circlePos === 'right' ? 78 : 32;
  const triTransform = cfg.triangleRotate ? 'transform="rotate(180 55 78)"' : '';

  return `
    <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
      <rect x="6" y="6" width="98" height="98" rx="12" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
      <rect x="18" y="18" width="74" height="22" rx="6" fill="${cfg.topColor}"/>
      <circle cx="${circleCx}" cy="64" r="12" fill="#D97706"/>
      <polygon points="55,64 41,90 69,90" fill="#334155" ${triTransform}/>
    </svg>
  `;
}

/**
 * 인지기능 직접 테스트 문항 동적 생성 (총 100점 만점, 5개 채점 영역 각 20점)
 */
function generateCognitiveSession() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const dayNames = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const currentDayName = dayNames[now.getDay()];

  // 연도 보기 생성
  const yearOptions = shuffleArray([
    `${currentYear - 2}년`,
    `${currentYear - 1}년`,
    `${currentYear}년`,
    `${currentYear + 1}년`
  ]);

  // 월 보기 생성
  const monthSet = new Set([currentMonth]);
  const offsets = [-3, -1, 1, 2, 4, -2];
  for (const off of offsets) {
    if (monthSet.size >= 4) break;
    let m = ((currentMonth - 1 + off) % 12 + 12) % 12 + 1;
    monthSet.add(m);
  }
  const monthOptions = shuffleArray([...monthSet]).map((m) => `${m}월`);

  // 요일 보기 생성
  const dayIdxSet = new Set([now.getDay()]);
  while (dayIdxSet.size < 4) {
    dayIdxSet.add(Math.floor(Math.random() * 7));
  }
  const dayOptions = shuffleArray([...dayIdxSet]).map((i) => dayNames[i]);

  // 기억 단어 세트 랜덤 선택
  const memSet = MEMORY_SETS[Math.floor(Math.random() * MEMORY_SETS.length)];
  const recallPool = shuffleArray([
    ...memSet.targets.map((t) => t.word),
    ...memSet.distractors
  ]);

  // 시계 문제 랜덤 선택
  const clockTask = CLOCK_TASKS[Math.floor(Math.random() * CLOCK_TASKS.length)];

  // 도형 보기 셔플
  const patternChoices = shuffleArray([
    { id: 'target', label: '보기 1', svg: buildPatternSvg('target') },
    { id: 'd1', label: '보기 2', svg: buildPatternSvg('d1') },
    { id: 'd2', label: '보기 3', svg: buildPatternSvg('d2') },
    { id: 'd3', label: '보기 4', svg: buildPatternSvg('d3') }
  ]).map((item, idx) => ({ ...item, label: `${idx + 1}번 도형` }));

  return [
    // 1. 지남력 (20점: 8 + 6 + 6)
    {
      id: 'ori-year',
      domain: 'orientation',
      domainLabel: '1단계 · 지남력',
      type: 'single',
      points: 8,
      title: '올해는 몇 년도인가요?',
      hint: '오늘 날짜 기준으로 알맞은 연도를 눌러 주세요.',
      options: yearOptions,
      answer: `${currentYear}년`
    },
    {
      id: 'ori-month',
      domain: 'orientation',
      domainLabel: '1단계 · 지남력',
      type: 'single',
      points: 6,
      title: '지금은 몇 월인가요?',
      hint: '현재 달을 선택해 주세요.',
      options: monthOptions,
      answer: `${currentMonth}월`
    },
    {
      id: 'ori-day',
      domain: 'orientation',
      domainLabel: '1단계 · 지남력',
      type: 'single',
      points: 6,
      title: '오늘은 무슨 요일인가요?',
      hint: '오늘에 해당하는 요일을 선택해 주세요.',
      options: dayOptions,
      answer: currentDayName
    },

    // 2. 기억등록 (채점 없음 — 마지막에 회상)
    {
      id: 'mem-register',
      domain: 'memory_info',
      domainLabel: '2단계 · 기억등록',
      type: 'memorize',
      points: 0,
      title: '아래 3가지 단어를 잘 기억해 두세요',
      hint: '잠시 뒤에 다시 여쭤볼 예정입니다. 소리 내어 두 번 읽어 보시면 더 잘 기억됩니다.',
      words: memSet.targets
    },

    // 3. 주의집중 및 계산 (20점: 10 + 10)
    {
      id: 'att-calc',
      domain: 'attention',
      domainLabel: '3단계 · 주의집중과 계산',
      type: 'single',
      points: 10,
      title: '100에서 7을 빼면 얼마인가요?',
      hint: '천천히 암산하신 뒤 알맞은 숫자를 골라 주세요.',
      options: ['91', '93', '94', '97'],
      answer: '93'
    },
    {
      id: 'att-reverse',
      domain: 'attention',
      domainLabel: '3단계 · 주의집중과 계산',
      type: 'sequence',
      points: 10,
      title: '아래 숫자를 거꾸로(뒤에서부터) 나열한 것은 무엇인가요?',
      hint: '오른쪽 끝 숫자부터 차례대로 읽어 보세요.',
      sequence: ['3', '8', '2', '5'],
      options: ['5 - 2 - 8 - 3', '5 - 8 - 2 - 3', '3 - 2 - 8 - 5', '2 - 5 - 8 - 3'],
      answer: '5 - 2 - 8 - 3'
    },

    // 4. 시공간 기능 (20점: 10 + 10)
    {
      id: 'vis-clock',
      domain: 'visuospatial',
      domainLabel: '4단계 · 시공간 기능',
      type: 'visual_single',
      points: 10,
      title: '아래 시계는 몇 시 몇 분을 가리키고 있나요?',
      hint: '짧은 바늘은 시, 긴 바늘은 분을 나타냅니다.',
      visualHtml: buildClockSvg(clockTask.hour, clockTask.minute),
      options: shuffleArray(clockTask.options),
      answer: clockTask.answer
    },
    {
      id: 'vis-pattern',
      domain: 'visuospatial',
      domainLabel: '4단계 · 시공간 기능',
      type: 'visual_choices',
      points: 10,
      title: '위 그림과 완전히 똑같은 도형을 골라 주세요',
      hint: '색깔, 동그라미 위치, 세모 방향을 자세히 비교해 보세요.',
      visualHtml: buildPatternSvg('target'),
      choices: patternChoices,
      answer: 'target'
    },

    // 5. 언어 및 판단력 (20점: 10 + 10)
    {
      id: 'lang-category',
      domain: 'language',
      domainLabel: '5단계 · 언어와 판단력',
      type: 'single',
      points: 10,
      title: '다음 중 나머지 셋과 성격이 다른 하나는 무엇인가요?',
      hint: '같은 종류끼리 묶어 보았을 때 어울리지 않는 단어를 찾아 주세요.',
      options: ['사과', '배', '포도', '숟가락'],
      answer: '숟가락'
    },
    {
      id: 'lang-judgment',
      domain: 'language',
      domainLabel: '5단계 · 언어와 판단력',
      type: 'single',
      points: 10,
      title: '집에 혼자 있는데 부엌에서 가스 냄새가 납니다. 가장 먼저 해야 할 행동은?',
      hint: '안전한 대처 방법을 골라 주세요.',
      layout: 'single-col',
      options: [
        '가스 밸브를 잠그고 창문을 열어 환기한다',
        '불이 켜지는지 가스레인지 점화 스위치를 눌러본다',
        '방문을 닫고 잠시 누워서 쉰다',
        '선풍기나 환풍기 전원을 바로 켠다'
      ],
      answer: '가스 밸브를 잠그고 창문을 열어 환기한다'
    },

    // 6. 지연회상 (20점)
    {
      id: 'mem-recall',
      domain: 'memory',
      domainLabel: '6단계 · 기억력 확인 (지연회상)',
      type: 'recall',
      points: 20,
      title: '아까 2단계에서 외우셨던 3가지 단어를 모두 골라 주세요',
      hint: '기억나는 단어 3개를 눌러 선택해 주세요.',
      options: recallPool,
      targets: memSet.targets.map((t) => t.word)
    }
  ];
}

const DOMAIN_META = {
  orientation: { label: '지남력 (시간·날짜 인지)', max: 20 },
  attention: { label: '주의집중 및 계산', max: 20 },
  visuospatial: { label: '시공간 기능', max: 20 },
  language: { label: '언어 및 판단력', max: 20 },
  memory: { label: '기억력 (지연회상)', max: 20 }
};
