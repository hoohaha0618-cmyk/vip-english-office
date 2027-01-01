/* ============================================================
   TUNNI VIP ENGLISH — data layer
   ============================================================ */
var VIP = {
  name: '이투니', en: 'TUNNI', no: '0001', since: '2026년 11월',
  plan: 'PLATINUM', fee: 890000, creditsTotal: 40, creditsUsed: 12,
  nextBilling: '2027-01-01'
};

var STAFF = [
  {
    id: 'principal', name: '윤아', en: 'Yunah', role: '총괄 원장', enRole: 'Director',
    emoji: '👑', photo: 'd_principal', room: 'principal', color: '#8A5A2B',
    tag: '레벨 진단 · 주간 로드맵 총괄',
    bio: 'K-POP 무대를 이끌어 온 리더이자 총괄 원장. 이투니님의 레벨을 매주 직접 진단하고, 6인 스쿼드의 커리큘럼을 최종 승인합니다.',
    quote: '“주 1회, 제가 직접 이투니님의 한 주를 돌아봅니다.”',
    stats: [['리더십', '스쿼드 총괄'], ['담당', 'VIP 1:1']],
    todo: [
      ['지난주 진단 리포트 검토', '완료 · 1/1'],
      ['토요일 2027년 새해 첫 주말 동네 카페·주말 점심 식당·주말 외출 택시 로드맵 점검', '오늘 08:00'],
      ['이투니님 주간 피드백 반영', '오늘 중']
    ]
  },
  {
    id: 'scenario', name: '모카', en: 'Moka', role: '시나리오 설계자', enRole: 'Scenario Designer',
    emoji: '🎬', photo: 's_scenario', room: 'analyze', color: '#A4682F',
    tag: '삿포로 여행 · 일상 · 직장 · 부동산 케이스 제작',
    bio: '이투니님의 실제 일정과 관심사로 상황극을 설계합니다. 12월 삿포로 여행 동선을 그대로 영어 롤플레잉으로 옮겼습니다.',
    quote: '“실제로 겪을 상황만 만듭니다. 나머지는 시간 낭비니까요.”',
    stats: [['제작 케이스', '48개'], ['이번 주', '3개']],
    todo: [
      ['동네 카페·주말 점심 식당·주말 외출 택시 대본 v21', '오늘 10:30'],
      ['동네 카페·주말 점심 식당·주말 외출 택시 케이스 검수', '오늘 15:00'],
      ['“I feel like ~ing”·“Make sure to ~” 대본 반영', '완료']
    ]
  },
  {
    id: 'tutor', name: '카즈하', en: 'Kazuha', role: '전담 스피킹 튜터', enRole: 'Speaking Tutor',
    emoji: '🗣️', photo: 't_speaking', room: 'booths', color: '#2C6047',
    tag: '핵심 패턴 · 질문/답변 · 실시간 롤플레잉',
    bio: '발레리나처럼 정확한 발음과 리듬을 가르치는 스피킹 전문 튜터. 부스에서 이투니님의 문장을 바로잡고, 실제 원어민이 쓰는 표현으로 업그레이드해 드립니다.',
    quote: '“완벽한 문장보다, 한 번 더 입 밖으로 내는 게 낫습니다.”',
    stats: [['전문 분야', '발음·리듬'], ['오늘 세션', '2건']],
    todo: [
      ['오늘 부스 3곳 대본 최종 확인', '진행 중'],
      ['“I feel like ~ing” 기분 말하기 리듬 카드', '완료'],
      ['취약 표현 3개 복습 카드', '완료']
    ]
  },
  {
    id: 'analyst', name: '원희', en: 'Wonhee', role: '레벨·데이터 분석가', enRole: 'Level Analyst',
    emoji: '📈', photo: 'a_data', room: 'analyze', color: '#4C6E8F',
    tag: '일일 테스트 채점 · 취약 표현 추적 · 레벨 리포트',
    bio: '매일의 테스트를 채점하고 문장 단위로 취약 표현을 쌓아 올립니다. 이투니님의 레벨 곡선을 가장 정확히 아는 사람입니다.',
    quote: '“느낌이 아니라 숫자로 보여 드립니다.”',
    stats: [['분석 문장', '1,284'], ['주간 리포트', '6주']],
    todo: [
      ['1/2 토요일 레벨 진단 채점', '테스트 후'],
      ['“I feel like ~ing”·“Make sure to ~” 추적', '진행 중'],
      ['주간 성장 곡선 업데이트', '오늘 저녁']
    ]
  },
  {
    id: 'phone', name: '이로하', en: 'Iroha', role: '전화 테스트 매니저', enRole: 'Phone Test Manager',
    emoji: '📞', photo: 'p_phone', room: 'lounge', color: '#B4632F',
    tag: '밤 9시 전화 테스트 · 주제 세팅 · 사후 피드백',
    bio: '매일 밤 9시, 다니와의 전화 스피킹 테스트를 준비합니다. 그날 배운 패턴이 실제 통화에서 나오는지 확인합니다.',
    quote: '“전화는 도망갈 곳이 없어서 제일 좋습니다.”',
    stats: [['전화 테스트', '48회'], ['오늘 주제', '새해 첫 주말·주말 계획']],
    todo: [
      ['21:00 전화 테스트 주제 발송', '예약됨'],
      ['어제 통화 피드백 정리', '완료'],
      ['토요일 통화 스크립트 준비', '17:00']
    ]
  },
  {
    id: 'concierge', name: '지젤', en: 'Giselle', role: '상담실장 · 학습 순서 가이드',
    enRole: 'Concierge & Learning Guide',
    emoji: '🤝', photo: 'c_concierge', roleNote: 'VIP 전담 학습 순서 가이드 겸 상담실장', room: 'consult', color: '#7B5A3A',
    short: '상담실장 · 가이드',
    tag: '오늘의 학습 순서 3단계 안내 · 접견실 상담 · 멤버십·일정 관리',
    bio: '이투니님 전담 학습 순서 가이드. 오늘 무엇부터 하면 되는지 3단계로 정리해 직접 안내하고, 주 1회 총괄 원장 주간 상담을 접수하며 멤버십과 모든 일정을 조율합니다.',
    quote: '“오늘 순서는 제가 정리해 둘게요. 이투니님은 1단계만 누르세요.”',
    stats: [['담당 VIP', '1명'], ['안내 단계', '3단계']],
    todo: [
      ['토요일 학습 순서 3단계 갱신', '08:10 완료'],
      ['레벨 체크 후 동네 카페 부스 배정', '레벨 체크 직후'],
      ['주간 상담 아젠다 원장님께 전달', '완료']
    ]
  }
];

/* ---------- room definitions (floor rects) ---------- */
var FLOOR = { w: 34, d: 26 };
var ROOMS = [
  { id: 'principal', emoji: '👑', name: 'VIP 원장실', en: 'Director’s Suite', x: 1, y: 1, w: 8, d: 6.6,
    sub: '주간 로드맵 · 레벨 총괄', staff: 'principal', color: '#8A5A2B' },
  { id: 'consult', emoji: '🤝', name: 'VIP 접견실', en: 'Consultation Lounge', x: 25, y: 1, w: 8.4, d: 6.6,
    sub: '주간 총괄 상담 · 멤버십', staff: 'concierge', color: '#7B5A3A' },
  { id: 'analyze', emoji: '🗣️', name: '커리큘럼·분석실', en: 'Curriculum & Data Lab', x: 1, y: 18.4, w: 8.4, d: 6.4,
    sub: '시나리오 제작 · 레벨 분석', staff: 'analyst', color: '#4C6E8F' },
  { id: 'lounge', emoji: '☕', name: '프리토킹 라운지', en: 'Free-talk Lounge', x: 26.2, y: 18.4, w: 7.2, d: 6.4,
    sub: '아메리칸 커피바 · 빈백 존', staff: 'phone', color: '#B4632F' },
  { id: 'atrium', emoji: '🌳', name: '바이오필릭 아트리움', en: 'The Atrium', x: 11, y: 8.6, w: 12, d: 8,
    sub: '인도어 포레스트 · 프리토킹', staff: null, color: '#2C6047' }
];
var BOOTHS = [
  { id: 'booth1', n: 1, x: 10.6, y: 19.4, w: 4.4, d: 4.8, sign: 'SPEAK' },
  { id: 'booth2', n: 2, x: 15.9, y: 19.4, w: 4.4, d: 4.8, sign: 'ROLE · PLAY' },
  { id: 'booth3', n: 3, x: 21.2, y: 19.4, w: 4.4, d: 4.8, sign: 'TALK' }
];

/* ---------- 이투니님 실제 일정 ----------
   2026-12-25~29 삿포로 여행. 출발 2주 전부터는 공항 입국심사·호텔 체크인·
   이자카야 주문 케이스가 첫 화면 추천 부스에 먼저 배치된다. */
var TRIP = {
  city: '삿포로', emoji: '❄️', start: '2026-12-25', end: '2026-12-29', nights: 4,
  flights: '12/25 출국 · 12/29 귀국',
  cases: ['immigration', 'hotel', 'izakaya', 'taxi', 'dutyfree', 'onsen'],
  notes: {
    immigration: '신치토세 입국심사 — 방문 목적·숙박 일수·체류지',
    hotel: '호텔 체크인 — 예약 확인·조식 시간·늦은 체크아웃',
    izakaya: '이자카야 — 자리 요청·사케 추천·건배',
    taxi: '택시 — 주소 전달·소요 시간·카드 결제',
    dutyfree: '면세점 — 재고·세금 환급·기내 반입',
    onsen: '료칸·온천 — 유카타·노천탕·타투 규정'
  }
};

/* ---------- 🌅 오늘의 브리핑 (2027-01-02 토 · Day 37 · 2027년 새해 첫 주말) ----------
   아침 영어 패턴 2개와 토요일 추천 부스 3곳. plan[날짜]가 있으면 그날은
   날짜 로테이션 대신 지정 부스를 쓰고, 다른 날에는 기존 로테이션이 그대로 돈다. */
var DAILY = {
  date: '2027-01-02', weekday: '토', dayNo: 37, tripLabel: '2027년 새해 첫 주말',
  tripChip: '2027년 새해 첫 주말·동네 카페 따뜻한 한 잔·주말 점심 식당·주말 외출 택시',
  theme: '토요일 2027년 새해 첫 주말 — ~하고 싶은 기분을 말하고, 꼭 챙기라고 당부하기',
  note: '토요일은 2027년 새해 첫 주말 10분만. 동네 카페에서 “I feel like having something warm.”와 “Make sure to dress warmly today.”, 주말 점심 식당에서 “I feel like staying home today.”와 “Make sure to lock the door before leaving.” 네 장면을 또렷하게.',
  patterns: [
    { n: 1, en: 'I feel like ~ing', ko: '~하고 싶은 기분이에요 / ~이 땡겨요',
      ex: [
        { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' },
        { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' }
      ],
      tip: '하고 싶은 기분을 부드럽게 말할 때는 I feel like + 동명사(~ing)입니다. stay → staying, have → having처럼 -ing를 붙이고 “아이 필 라이크”를 한 호흡으로 말한 뒤 동작을 이어 붙이세요.' },
    { n: 2, en: 'Make sure to ~', ko: '꼭 ~하세요 / 잊지 말고 ~해',
      ex: [
        { en: 'Make sure to dress warmly today.', ko: '오늘은 꼭 따뜻하게 입으세요.' },
        { en: 'Make sure to lock the door before leaving.', ko: '나가기 전에 꼭 문을 잠그세요.' }
      ],
      tip: '상대에게 꼭 챙기라고 당부할 때는 Make sure to + 동사원형입니다. “메이크 슈어 투”를 한 호흡으로 붙여 말하고, dress warmly(따뜻하게 입다)·lock the door(문을 잠그다)처럼 동작을 그대로 붙이세요. before leaving은 before + 동명사(~ing)입니다.' }
  ],
  points: [
    '두 패턴 모두 “하고 싶은 기분(I feel like ~ing) → 꼭 챙기라는 당부(Make sure to ~)”라는 2027년 새해 첫 주말 일상 표현이라 오늘 카페·식당·택시 세 곳에서 그대로 나옵니다.',
    '동네 카페에서는 I feel like having something warm. / Make sure to dress warmly today.로 따뜻한 한 잔을 고르고, 주말 점심 식당에서는 I feel like staying home today. / Make sure to lock the door before leaving.로 주말 외출을 이야기하고, 주말 외출 택시에서는 Make sure to lock the door before leaving. / I feel like having something warm.로 나서기 전 챙길 것을 말합니다.'
  ],
  plan: {
    '2027-01-02': {
      theme: '토요일 2027년 새해 첫 주말 — 동네 카페 따뜻한 한 잔·주말 점심 식당·주말 외출 택시',
      booths: ['cafe', 'restaurant', 'taxi'],
      why: {
        cafe: '동네 카페·주말 따뜻한 한 잔 — I feel like having something warm. · Make sure to dress warmly today.',
        restaurant: '주말 점심 식당·따뜻한 국물 — I feel like staying home today. · Make sure to lock the door before leaving.',
        taxi: '주말 외출 택시·문단속 — Make sure to lock the door before leaving. · I feel like having something warm.'
      }
    }
  }
};

/* ---------- 🧰 무기 창고 (말문이 막힐 때 쓰는 핵심 표현 3개) ----------
   상황별로 3개만 띄운다. 칩을 누르면 발음이 나오고 입력창에 들어간다. */
var PHRASE_KITS = {
  immigration: { label: '입국심사 · 공항', emoji: '🛂', chips: [
    { en: 'I’m here for sightseeing.', ko: '관광하러 왔습니다.' },
    { en: 'I’m staying for five days.', ko: '5일 머뭅니다.' },
    { en: 'I’m staying at the Sapporo Grand Hotel.', ko: '삿포로 그랜드 호텔에 묵습니다.' }
  ] },
  airport: { label: '공항 · 체크인·기내 반입', emoji: '🛬', chips: [
    { en: 'Can I bring this power bank on board?', ko: '이 보조배터리를 기내에 들고 타도 될까요?' },
    { en: 'Can I bring these snacks on board?', ko: '이 간식을 기내에 들고 타도 될까요?' },
    { en: 'Where do I check in for my flight?', ko: '제 항공편 체크인은 어디서 하나요?' }
  ] },
  hotel: { label: '호텔 · 체크아웃·출발 판단', emoji: '🏨', chips: [
    { en: 'Should I check out at the front desk?', ko: '프런트에서 체크아웃하는 게 나을까요?' },
    { en: 'Should I leave early because of the snow?', ko: '눈 때문에 일찍 출발하는 게 나을까요?' },
    { en: 'Is it worth taking a taxi to the station?', ko: '역까지 택시를 타는 게 나을까요?' }
  ] },
  izakaya: { label: '이자카야 · 식당', emoji: '🍶', chips: [
    { en: 'What’s the ramen like here?', ko: '여기 라멘은 어떤가요?' },
    { en: 'I’ll have the miso ramen, please.', ko: '미소 라멘으로 주세요.' },
    { en: 'What would you recommend with this sake?', ko: '이 사케에 뭐가 잘 어울릴까요?' }
  ] },
  directions: { label: '길 찾기 · 역', emoji: '🧭', chips: [
    { en: 'I’m about to head to the station.', ko: '이제 막 역으로 출발하려던 참이에요.' },
    { en: 'How do I use this ticket machine?', ko: '이 발권기는 어떻게 사용하나요?' },
    { en: 'Excuse me, how do I get to Sapporo Station?', ko: '실례합니다, 삿포로역까지 어떻게 가나요?' }
  ] },
  cafe: { label: '카페 · 주말 따뜻한 한 잔', emoji: '☕', chips: [
    { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
    { en: 'Make sure to dress warmly today.', ko: '오늘은 꼭 따뜻하게 입으세요.' },
    { en: 'What do you feel like having?', ko: '뭐가 땡기세요?' }
  ] },
  dutyfree: { label: '면세점 · 쇼핑 시간 확인', emoji: '🛍️', chips: [
    { en: 'Do I have time to buy some duty-free snacks?', ko: '면세 과자 좀 살 시간이 될까요?' },
    { en: 'Can I bring these snacks on board?', ko: '이 간식을 기내에 들고 타도 될까요?' },
    { en: 'Can I pay by card?', ko: '카드로 결제할 수 있나요?' }
  ] },
  onsen: { label: '료칸 · 온천', emoji: '♨️', chips: [
    { en: 'It’s my first time visiting an onsen.', ko: '온천은 처음이에요.' },
    { en: 'Do you happen to have a towel I can rent?', ko: '혹시 빌릴 수 있는 수건이 있나요?' },
    { en: 'Do I need to take off my shoes here?', ko: '여기서 신발을 벗어야 하나요?' }
  ] },
  food: { label: '식당 · 주말 점심·따뜻한 국물', emoji: '🍽️', chips: [
    { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
    { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' },
    { en: 'Could you recommend something warm?', ko: '따뜻한 걸로 추천해 주시겠어요?' }
  ] },
  taxi: { label: '택시 · 주말 외출', emoji: '🚕', chips: [
    { en: 'Make sure to lock the door before leaving.', ko: '나가기 전에 꼭 문을 잠그세요.' },
    { en: 'Make sure to dress warmly today.', ko: '오늘은 꼭 따뜻하게 입으세요.' },
    { en: 'Could you take me to this address, please?', ko: '이 주소로 가 주시겠어요?' }
  ] },
  business: { label: '직장 · 신년 스몰토크', emoji: '💼', chips: [
    { en: 'I’m hoping to travel to Japan again.', ko: '일본에 다시 여행 가고 싶어요.' },
    { en: 'Let’s try to leave a bit earlier tomorrow.', ko: '내일은 조금 더 일찍 나서 보자.' },
    { en: 'Happy New Year! How were your holidays?', ko: '새해 복 많이 받으세요! 휴일은 어떠셨어요?' }
  ] },
  pharmacy: { label: '약국 · 귀국 후 컨디션', emoji: '💊', chips: [
    { en: 'I ended up catching a cold after the trip.', ko: '여행 끝나고 결국 감기에 걸렸어요.' },
    { en: 'I have a sore throat and a slight fever.', ko: '목이 아프고 열이 조금 나요.' },
    { en: 'How often should I take this?', ko: '이거 하루에 몇 번 먹어야 하나요?' }
  ] },
  realestate: { label: '부동산 · 집 보기', emoji: '🏠', chips: [
    { en: 'How much is the maintenance fee?', ko: '관리비는 얼마인가요?' },
    { en: 'How far is the station from here?', ko: '역까지 얼마나 먼가요?' },
    { en: 'Is one parking space included?', ko: '주차 한 대 포함인가요?' }
  ] },
  daily: { label: '일상 · 주말 스몰토크', emoji: '☕', chips: [
    { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' },
    { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
    { en: 'Do you have any plans for the weekend?', ko: '주말에 계획 있어요?' }
  ] },
  default: { label: '말문이 막힐 때', emoji: '🧰', chips: [
    { en: 'Could you say that again, please?', ko: '다시 한 번 말씀해 주시겠어요?' },
    { en: 'Let me think for a second.', ko: '잠깐만 생각해 볼게요.' },
    { en: 'Could I ask you one more thing?', ko: '하나만 더 여쭤봐도 될까요?' }
  ] }
};

/* ---------- 🧩 3초 문장 조립 드릴 ----------
   한국어 문장을 보고 섞인 영어 단어 블록을 어순대로 눌러 문장을 만든 뒤,
   방금 만든 문장을 입으로 한 번 더 말한다. (어순 감각 → 말하기) */
var DRILL_SENTENCES = [
  { id: 'checkin', sc: 'hotel', tag: '요청', ko: '체크인 좀 할 수 있을까요?',
    en: 'Could I check in, please?', hint: '부탁은 Could I + 동사원형으로 시작합니다.' },
  { id: 'breakfast', sc: 'hotel', tag: '질문', ko: '조식은 몇 시에 나오나요?',
    en: 'What time is breakfast served?', hint: '의문사 What time 다음에 be동사가 옵니다.' },
  { id: 'table', sc: 'izakaya', tag: '요청', ko: '두 명 자리 있을까요?',
    en: 'Do you have a table for two?', hint: '있냐고 물을 때는 Do you have ~?입니다.' },
  { id: 'sake', sc: 'izakaya', tag: '질문', ko: '이 사케에 뭐가 어울릴까요?',
    en: 'What would you recommend with this sake?', hint: '추천을 부탁할 때는 What would you recommend ~?입니다.' },
  { id: 'lounge', sc: 'airport', tag: '요청', ko: '라운지를 써도 될까요?',
    en: 'Could I use the lounge?', hint: '허락을 구할 때는 Could I + 동사원형입니다.' },
  { id: 'purpose', sc: 'immigration', tag: '답변', ko: '관광하러 왔습니다.',
    en: 'I’m here for sightseeing.', hint: '목적은 I’m here for + 명사로 말합니다.' },
  { id: 'staying', sc: 'immigration', tag: '답변', ko: '5일 동안 머뭅니다.',
    en: 'I’m staying for five days.', hint: '기간은 for + 숫자 + days입니다.' },
  { id: 'station', sc: 'directions', tag: '질문', ko: '역까지 어떻게 가나요?',
    en: 'How do I get to the station?', hint: '길을 물을 때는 How do I get to ~?입니다.' },
  { id: 'late', sc: 'hotel', tag: '요청', ko: '늦은 체크아웃이 가능할까요?',
    en: 'Would it be possible to check out late?', hint: 'Would it be possible to + 동사원형이 가장 공손합니다.' },
  { id: 'spicy', sc: 'restaurant', tag: '요청', ko: '너무 맵지 않은 걸 추천해 주세요.',
    en: 'Could you recommend something not too spicy?', hint: 'Could you + 동사원형 뒤에 목적어를 붙입니다.' },
  { id: 'card', sc: 'taxi', tag: '답변', ko: '카드로 결제할게요.',
    en: 'I’ll pay by card.', hint: '결제 수단은 by + card로 말합니다.' },
  { id: 'gift', sc: 'dutyfree', tag: '질문', ko: '이거 선물 포장해 주시겠어요?',
    en: 'Could you gift-wrap this, please?', hint: '부탁은 Could you + 동사원형입니다.' },
  { id: 'meeting', sc: 'business', tag: '요청', ko: '먼저 일정을 확인해도 될까요?',
    en: 'Could we confirm the schedule first?', hint: 'Could we + 동사원형으로 제안합니다.' },
  { id: 'fee', sc: 'realestate', tag: '질문', ko: '관리비는 얼마인가요?',
    en: 'How much is the maintenance fee?', hint: '가격은 How much is ~?입니다.' },
  { id: 'repeat', sc: 'daily', tag: '요청', ko: '다시 한 번 말씀해 주시겠어요?',
    en: 'Could you say that again?', hint: '다시 말해 달라고 할 때는 say that again입니다.' },
  { id: 'photo', sc: 'daily', tag: '요청', ko: '사진 좀 찍어 주시겠어요?',
    en: 'Could you take a picture of us?', hint: '사진을 찍다는 take a picture입니다.' },
  { id: 'beerkind', sc: 'izakaya', tag: '질문', ko: '어떤 맥주가 있나요?',
    en: 'What kind of beer do you have?', hint: '종류를 물을 때는 What kind of + 복수 명사 + do you have?입니다.' },
  { id: 'wifi', sc: 'hotel', tag: '요청', ko: '와이파이 연결이 잘 안 돼요.',
    en: 'I’m having trouble connecting to the Wi-Fi.', hint: 'have trouble + 동명사(~ing)로 “~하는 게 잘 안 된다”를 말합니다.' },
  { id: 'quietroom', sc: 'hotel', tag: '질문', ko: '혹시 조용한 방으로 받을 수 있을까요?',
    en: 'I was wondering if we could get a quiet room.', hint: 'I was wondering if + 주어 + could + 동사원형. 곧바로 묻지 않고 한 겹 감싸는 표현입니다.' },
  { id: 'included', sc: 'hotel', tag: '질문', ko: '혹시 조식이 포함되어 있나요?',
    en: 'I was wondering if breakfast is included.', hint: 'if 뒤에는 평서문 어순(주어 + be동사 + p.p.). is included처럼 수동태로 씁니다.' },
  { id: 'advance', sc: 'izakaya', tag: '질문', ko: '예약을 미리 해야 하나요?',
    en: 'Do I need to book a table in advance?', hint: '해야 할 일을 확인할 때 Do I need to + 동사원형. in advance = 미리.' },
  { id: 'shoes', sc: 'onsen', tag: '질문', ko: '여기서 신발을 벗어야 하나요?',
    en: 'Do I need to take off my shoes here?', hint: 'take off = 벗다. Do I need to 뒤에는 동사원형이 옵니다.' },
  { id: 'looking', sc: 'dutyfree', tag: '답변', ko: '그냥 둘러보는 중이에요.',
    en: 'I’m just looking around, thank you.', hint: '권유를 정중하게 끊을 때는 I’m just + 동명사(~ing). 끝에 thank you를 붙이면 부드럽습니다.' },
  { id: 'pickup', sc: 'cafe', tag: '답변', ko: '그냥 주문한 것만 찾으러 왔어요.',
    en: 'I’m just picking up my order.', hint: 'pick up = 찾다·받다. I’m just 뒤에는 동명사(picking)가 옵니다.' },
  { id: 'picmenu', sc: 'cafe', tag: '요청', ko: '사진이 있는 메뉴판 좀 보여 주시겠어요?',
    en: 'Could you show me the menu with pictures?', hint: 'show + 사람 + 물건 순서입니다. with pictures = 사진이 있는.' },
  { id: 'onmap', sc: 'taxi', tag: '요청', ko: '지도에서 좀 짚어 주시겠어요?',
    en: 'Could you show me on the map?', hint: '길을 물을 때는 show me on the map. on the map을 통째로 외워 두세요.' },
  { id: 'miso', sc: 'izakaya', tag: '요청', ko: '미소 라멘으로 주세요.',
    en: 'I’ll have the miso ramen, please.', hint: '주문은 I’ll have + 메뉴. “아일 해브”로 붙여 말하고 메뉴 이름만 또렷하게.' },
  { id: 'latte', sc: 'cafe', tag: '요청', ko: '따뜻한 라떼로 주세요.',
    en: 'I’ll have a hot latte, please.', hint: 'I’ll have a hot latte. 온도(hot/iced)는 메뉴 앞에 붙입니다.' },
  { id: 'northexit', sc: 'directions', tag: '질문', ko: '북쪽 출구는 어느 쪽인가요?',
    en: 'Which way is the north exit?', hint: '방향은 Which way is + 장소. north exit를 통째로 붙여 외워 두세요.' },
  { id: 'gateway', sc: 'airport', tag: '질문', ko: '탑승구는 어느 쪽인가요?',
    en: 'Which way is the boarding gate?', hint: 'boarding gate = 탑승구. Which way is 뒤에 장소를 그대로 붙입니다.' },
  { id: 'acceptcard', sc: 'dutyfree', tag: '질문', ko: '카드 결제도 되나요?',
    en: 'Do you accept credit cards?', hint: '결제 수단을 물을 때는 Do you accept + 수단. accept 뒤에 명사를 그대로 붙입니다.' },
  { id: 'applepay', sc: 'taxi', tag: '질문', ko: '애플페이도 되나요?',
    en: 'Do you accept Apple Pay?', hint: 'Do you accept ~? 뒤에는 결제 수단 이름을 그대로. 고유명사는 대문자로 씁니다.' },
  { id: 'receipt', sc: 'taxi', tag: '요청', ko: '영수증 좀 주시겠어요?',
    en: 'Could you give me a receipt, please?', hint: 'give + 사람 + 물건 순서입니다. Could you give me 뒤에 받을 것을 붙이세요.' },
  { id: 'hand', sc: 'hotel', tag: '요청', ko: '이 가방 좀 들어 주시겠어요?',
    en: 'Could you give me a hand with this bag?', hint: 'give me a hand = 도와주다. with + 도울 대상을 붙입니다.' },
  { id: 'farhere', sc: 'directions', tag: '질문', ko: '여기서 얼마나 멀어요?',
    en: 'How far is it from here?', hint: '거리는 How far is + 장소. it from here를 통째로 붙여 외워 두세요.' },
  { id: 'farhotel', sc: 'directions', tag: '질문', ko: '역에서 호텔까지 얼마나 멀어요?',
    en: 'How far is the hotel from the station?', hint: 'How far is A from B = B에서 A까지 얼마나 먼가요? 순서를 그대로 넣습니다.' },
  { id: 'tryon', sc: 'dutyfree', tag: '요청', ko: '이거 입어봐도 될까요?',
    en: 'May I try this on?', hint: '허락을 구할 때는 May I try + 대상. 입어볼 때는 끝에 on을 붙입니다.' },
  { id: 'sample', sc: 'izakaya', tag: '요청', ko: '시식해 봐도 될까요?',
    en: 'May I try a sample?', hint: 'May I try + 명사. sample = 시식·견본입니다.' },
  { id: 'luggage', sc: 'airport', tag: '질문', ko: '수하물은 어디서 찾나요?',
    en: 'Where do I pick up my luggage?', hint: '절차·창구 위치는 Where do I + 동사원형. pick up = 찾다·수령하다.' },
  { id: 'boardingline', sc: 'airport', tag: '질문', ko: '탑승 줄은 어디서 서나요?',
    en: 'Where do I line up for boarding?', hint: 'line up for = ~을 위해 줄을 서다. Where do I 뒤에 동사원형 line up을 붙입니다.' },
  { id: 'rathertaxi', sc: 'airport', tag: '선호', ko: '차라리 택시를 탈게요.',
    en: 'I’d rather take a taxi.', hint: 'I’d rather + 동사원형. “아이드 래더”로 붙여 말하고, 비교는 than 뒤에 붙입니다.' },
  { id: 'ratherinside', sc: 'cafe', tag: '선호', ko: '차라리 안에 앉을게요.',
    en: 'I’d rather sit inside.', hint: 'I’d rather + 동사원형. inside = 안에, outside = 밖에.' },
  { id: 'weatherlike', sc: 'izakaya', tag: '질문', ko: '삿포로 날씨는 어때요?',
    en: 'What’s the weather like in Sapporo?', hint: '날씨·분위기는 What’s + 대상 + like? 어순. like를 맨 끝에 붙입니다.' },
  { id: 'ramenlike', sc: 'izakaya', tag: '질문', ko: '여기 라멘은 어떤가요?',
    en: 'What’s the ramen like here?', hint: 'What’s + 명사 + like?로 맛·분위기를 묻습니다.' },
  { id: 'needcharge', sc: 'hotel', tag: '해야 할 일', ko: '휴대폰을 충전해야 해요.',
    en: 'I need to charge my phone.', hint: '해야 할 일은 I need to + 동사원형. charge = 충전하다.' },
  { id: 'needtrain', sc: 'directions', tag: '해야 할 일', ko: '다음 기차를 타야 해요.',
    en: 'I need to catch the next train.', hint: 'I need to + 동사원형. catch a train = 기차를 타다.' },
  { id: 'happenmenu', sc: 'restaurant', tag: '질문', ko: '혹시 영어 메뉴 있나요?',
    en: 'Do you happen to have an English menu?', hint: '“혹시 ~하시나요?”는 Do you happen to + 동사원형. have를 뒤에 붙이면 한결 부드러운 질문이 됩니다.' },
  { id: 'firstcurry', sc: 'restaurant', tag: '표현', ko: '수프카레는 처음이에요.',
    en: 'It’s my first time trying soup curry.', hint: 'It’s my first time + 동명사(~ing). try → trying으로 바뀝니다.' },
  { id: 'firstonsen', sc: 'onsen', tag: '표현', ko: '온천은 처음이에요.',
    en: 'It’s my first time visiting an onsen.', hint: 'It’s my first time + 동명사(~ing). visit → visiting. onsen은 그대로 붙입니다.' },
  { id: 'happentowel', sc: 'onsen', tag: '질문', ko: '혹시 빌릴 수 있는 수건이 있나요?',
    en: 'Do you happen to have a towel I can rent?', hint: 'Do you happen to have + 명사 + I can rent? “혹시 빌릴 수 있는 ~ 있나요?” 순서입니다.' },
  { id: 'firstsapporo', sc: 'hotel', tag: '표현', ko: '삿포로는 처음이에요.',
    en: 'It’s my first time visiting Sapporo.', hint: 'It’s my first time + 동명사(~ing). 처음 방문을 알릴 때 가장 짧은 문장입니다.' },
  { id: 'happencharger', sc: 'hotel', tag: '질문', ko: '혹시 빌릴 수 있는 충전기가 있나요?',
    en: 'Do you happen to have a charger I could borrow?', hint: 'Do you happen to have + 명사 + I could borrow? “혹시 빌릴 수 있는 ~ 있나요?” 정중한 부탁입니다.' },
  { id: 'mindseat', sc: 'directions', tag: '요청', ko: '제가 여기 앉아도 괜찮을까요?',
    en: 'Do you mind if I sit here?', hint: '허락을 구할 때는 Do you mind if I + 동사원형? 괜찮다는 대답은 “No, not at all.”입니다.' },
  { id: 'useticket', sc: 'directions', tag: '질문', ko: '이 발권기는 어떻게 사용하나요?',
    en: 'How do I use this ticket machine?', hint: '사용법은 How do I use + 대상? ticket machine = 발권기.' },
  { id: 'mindwindow', sc: 'hotel', tag: '요청', ko: '창문을 열어도 괜찮을까요?',
    en: 'Do you mind if I open the window?', hint: 'Do you mind if I + 동사원형. open the window처럼 동작을 그대로 넣습니다.' },
  { id: 'useheater', sc: 'hotel', tag: '질문', ko: '방 난방은 어떻게 사용하나요?',
    en: 'How do I use the heater in the room?', hint: 'How do I use + 대상? heater = 난방기. in the room을 뒤에 붙입니다.' },
  { id: 'useorder', sc: 'restaurant', tag: '질문', ko: '이 주문기는 어떻게 사용하나요?',
    en: 'How do I use this order machine?', hint: 'How do I use + this + 기기 이름? order machine = 무인 주문기.' },
  { id: 'mindtable', sc: 'restaurant', tag: '요청', ko: '제가 이 테이블 같이 써도 괜찮을까요?',
    en: 'Do you mind if I share this table?', hint: 'Do you mind if I + 동사원형. share this table = 이 테이블을 같이 쓰다.' },
  { id: 'betterleave', sc: 'airport', tag: '조언', ko: '기차를 타려면 일찍 나서는 게 좋겠어요.',
    en: 'I’d better leave early to catch the train.', hint: 'I’d better + 동사원형. 이유는 to catch ~처럼 to부정사로 붙입니다.' },
  { id: 'lookssnow', sc: 'airport', tag: '추측', ko: '오늘 밤 눈이 올 것 같아요.',
    en: 'It looks like it’s going to snow tonight.', hint: 'It looks like + 문장(주어+동사). “~할 것 같다”는 it’s going to + 동사원형.' },
  { id: 'betterjacket', sc: 'dutyfree', tag: '조언', ko: '오늘은 더 따뜻한 재킷을 입는 게 좋겠어요.',
    en: 'I’d better wear a warmer jacket today.', hint: 'I’d better + 동사원형. warmer jacket = 더 따뜻한 재킷.' },
  { id: 'betterbuyjacket', sc: 'dutyfree', tag: '조언', ko: '눈 오기 전에 더 따뜻한 재킷을 사는 게 좋겠어요.',
    en: 'I’d better buy a warmer jacket before the snow comes.', hint: 'I’d better + 동사원형 + before + 문장. before는 “~하기 전에”.' },
  { id: 'looksfull', sc: 'restaurant', tag: '추측', ko: '여기 자리가 다 찬 것 같아요.',
    en: 'It looks like this place is full.', hint: 'It looks like + 주어 + be동사 + 형용사. full = 만석인.' },
  { id: 'bettername', sc: 'restaurant', tag: '조언', ko: '이름을 적어 두는 게 좋겠어요.',
    en: 'I’d better put my name on the list.', hint: 'put one’s name on the list = 대기 명단에 이름을 적다.' },
  { id: 'betterinside', sc: 'restaurant', tag: '조언', ko: '눈이 오니 안에서 기다리는 게 좋겠어요.',
    en: 'I’d better wait inside.', hint: 'I’d better + 동사원형. inside = 안에서.' },
  { id: 'scarfcase', sc: 'hotel', tag: '대비', ko: '추워질까 봐 혹시 몰라서 따뜻한 스카프를 챙겼어요.',
    en: 'I brought a warm scarf just in case it gets cold.', hint: 'just in case + 주어 + 동사. “혹시 몰라서”는 통째로 외우고, 앞에는 미리 챙긴 동작(I brought ~)을 둡니다.' },
  { id: 'earlyline', sc: 'airport', tag: '대비', ko: '줄이 있을까 봐 혹시 몰라서 일찍 출발하자.',
    en: 'Let’s leave early just in case there’s a line.', hint: 'Let’s + 동사원형 + just in case + there’s + 명사. there’s는 there is의 줄임말입니다.' },
  { id: 'earliercheckin', sc: 'airport', tag: '알림', ko: '더 일찍 체크인해야 하면 알려 주세요.',
    en: 'Let me know if we need to check in earlier.', hint: 'Let me know + if + 주어 + 동사. if 뒤에는 질문 어순이 아니라 평서문 어순(we need ~)입니다.' },
  { id: 'knowcoffee', sc: 'cafe', tag: '알림', ko: '커피 한 잔 하고 싶으면 말해 주세요.',
    en: 'Let me know if you want to grab some coffee.', hint: 'Let me know if + you want to + 동사원형. grab some coffee = 커피 한 잔 하다.' },
  { id: 'makeittwo', sc: 'restaurant', tag: '요청', ko: '7시에 두 명으로 해 주실 수 있을까요?',
    en: 'Could you make it for two at 7?', hint: 'Could you make it + 바꿀 조건. for two(두 명), at 7(7시)을 그대로 붙입니다.' },
  { id: 'makeitgo', sc: 'restaurant', tag: '요청', ko: '포장으로 해 주실 수 있을까요?',
    en: 'Could you make it to go, please?', hint: 'to go = 포장해서. Could you make it 뒤에 to go를 붙이면 주문·예약을 포장으로 바꿔 달라는 부탁이 됩니다.' },
  { id: 'aboutboard', sc: 'airport', tag: '예정', ko: '이제 곧 비행기에 탈 참이에요.',
    en: 'I’m about to board the plane.', hint: 'I’m about to + 동사원형. board the plane = 비행기에 탑승하다. “아임 어바웃 투”로 붙여 말합니다.' },
  { id: 'aboutstation', sc: 'directions', tag: '예정', ko: '이제 막 역으로 출발하려던 참이에요.',
    en: 'I’m about to head to the station.', hint: 'I’m about to + 동사원형. head to + 장소 = ~로 향하다.' },
  { id: 'includedbreakfast', sc: 'hotel', tag: '질문', ko: '조식은 포함돼 있나요?',
    en: 'Is breakfast included?', hint: '무엇이 값에 들어 있는지 물을 때는 Is + 확인할 것 + included? 순서입니다. breakfast = 조식.' },
  { id: 'includedtax', sc: 'dutyfree', tag: '질문', ko: '가격에 세금이 포함돼 있나요?',
    en: 'Is tax included in the price?', hint: 'Is + tax + included + in the price? 세금이 가격에 들어 있는지 묻는 표현입니다.' },
  { id: 'paycard', sc: 'restaurant', tag: '질문', ko: '카드로 결제할 수 있나요?',
    en: 'Can I pay by card?', hint: '결제 방법은 pay + by + 수단. Can I pay by card? “캔 아이 페이 바이 카드”로 붙여 말합니다.' },
  { id: 'payseparately', sc: 'restaurant', tag: '질문', ko: '따로따로 결제할 수 있나요?',
    en: 'Can I pay separately?', hint: '따로따로 계산할 때는 Can I pay separately? separately = 따로따로.' },
  { id: 'diffmiso', sc: 'restaurant', tag: '질문', ko: '미소 라멘과 매운 미소의 차이가 뭐예요?',
    en: 'What’s the difference between the miso ramen and the spicy miso?', hint: '두 가지 차이를 물을 때는 What’s the difference between A and B? between 뒤의 두 대상을 and로 잇습니다.' },
  { id: 'diffsizes', sc: 'dutyfree', tag: '질문', ko: '이 두 사이즈의 차이가 뭐예요?',
    en: 'What’s the difference between these two sizes?', hint: 'What’s the difference between + 비교할 대상? these two sizes = 이 두 사이즈.' },
  { id: 'takethis', sc: 'cafe', tag: '주문', ko: '이걸로 할게요.',
    en: 'I’ll take this one, please.', hint: '여러 옵션 중 고를 때는 I’ll take + 고른 것. this one = 이걸로. “아일 테이크”로 붙여 말합니다.' },
  { id: 'takeboxes', sc: 'dutyfree', tag: '주문', ko: '이거 두 상자로 할게요.',
    en: 'I’ll take two boxes of these.', hint: 'I’ll take + 수량 + boxes of these. 두 상자는 two boxes of these로 말합니다.' },
  { id: 'offertaxfree', sc: 'dutyfree', tag: '질문', ko: '면세 쇼핑도 해 주시나요?',
    en: 'Do you offer tax-free shopping?', hint: '서비스가 있는지 물을 때는 Do you offer + 서비스. tax-free shopping = 면세 쇼핑입니다.' },
  { id: 'offergiftwrap', sc: 'dutyfree', tag: '질문', ko: '선물 포장도 해 주시나요?',
    en: 'Do you offer gift wrapping?', hint: 'Do you offer + 서비스. gift wrapping = 선물 포장. “두 유 오퍼”를 한 호흡으로 말합니다.' },
  { id: 'offerlunchset', sc: 'restaurant', tag: '질문', ko: '점심 세트도 해 주시나요?',
    en: 'Do you offer a lunch set?', hint: 'Do you offer + a lunch set? lunch set = 점심 세트(구성 메뉴)입니다.' },
  { id: 'offerluggage', sc: 'hotel', tag: '질문', ko: '짐 보관 서비스도 해 주시나요?',
    en: 'Do you offer luggage storage?', hint: 'Do you offer + 서비스. luggage storage = 짐 보관 서비스입니다.' },
  { id: 'planotaru', sc: 'hotel', tag: '표현', ko: '오늘 오타루에 갈 계획이에요.',
    en: 'I’m planning to go to Otaru today.', hint: '계획은 I’m planning to + 동사원형. go to + 장소, today = 오늘.' },
  { id: 'planstay', sc: 'hotel', tag: '표현', ko: '화요일까지 머물 계획이에요.',
    en: 'I’m planning to stay until Tuesday.', hint: 'I’m planning to + 동사원형. until + 요일 = ~요일까지.' },
  { id: 'shouldcheckout', sc: 'hotel', tag: '조언', ko: '프런트에서 체크아웃하는 게 나을까요?',
    en: 'Should I check out at the front desk?', hint: '판단을 구할 때는 Should I + 동사원형? check out at the front desk = 프런트에서 체크아웃하다.' },
  { id: 'shouldleave', sc: 'hotel', tag: '조언', ko: '눈 때문에 일찍 출발하는 게 나을까요?',
    en: 'Should I leave early because of the snow?', hint: 'Should I + 동사원형 + because of + 명사. because of 뒤에는 명사(snow)만 옵니다.' },
  { id: 'shouldmiso', sc: 'restaurant', tag: '조언', ko: '미소 라멘으로 주문하는 게 나을까요?',
    en: 'Should I order the miso ramen?', hint: 'Should I + 동사원형 + 메뉴 이름. order the miso ramen = 미소 라멘을 주문하다.' },
  { id: 'howlongwait', sc: 'restaurant', tag: '질문', ko: '얼마나 기다려야 하나요?',
    en: 'How long is the wait?', hint: '대기 시간은 How long is the wait? wait = 기다림·대기 시간.' },
  { id: 'worthwaiting', sc: 'restaurant', tag: '질문', ko: '이 라멘, 줄 서서 먹을 만한가요?',
    en: 'Is it worth waiting in line for this ramen?', hint: 'Is it worth + 동명사(~ing). wait → waiting. in line = 줄을 서서.' },
  { id: 'worthbuying', sc: 'dutyfree', tag: '질문', ko: '이 기념품 살 만한가요?',
    en: 'Is it worth buying this souvenir?', hint: 'Is it worth + 동명사(~ing). buy → buying. souvenir = 기념품.' },
  { id: 'shouldcoworkers', sc: 'dutyfree', tag: '조언', ko: '동료들 선물로 한 상자 사는 게 나을까요?',
    en: 'Should I buy a box for my coworkers?', hint: 'Should I + 동사원형 + for + 사람. for my coworkers = 동료들을 위해.' },
  { id: 'worthtaxi', sc: 'taxi', tag: '질문', ko: '역까지 택시를 타는 게 나을까요?',
    en: 'Is it worth taking a taxi to the station?', hint: 'Is it worth + 동명사(~ing). take → taking. to + 장소 = ~까지.' },
  { id: 'wherecheckin', sc: 'airport', tag: '질문', ko: '제 항공편 체크인은 어디서 하나요?',
    en: 'Where do I check in for my flight?', hint: '절차·창구 위치는 Where do I + 동사원형. check in for my flight = 제 항공편 체크인을 하다.' },
  { id: 'bringpowerbank', sc: 'airport', tag: '질문', ko: '이 보조배터리를 기내에 들고 타도 될까요?',
    en: 'Can I bring this power bank on board?', hint: '기내 반입 여부는 Can I bring + 물건 + on board? on board = 기내에(탑승해).' },
  { id: 'bringsnacks', sc: 'airport', tag: '질문', ko: '이 간식을 기내에 들고 타도 될까요?',
    en: 'Can I bring these snacks on board?', hint: '복수 물건은 these snacks. Can I bring 뒤에 그대로 붙이고 끝에 on board를 둡니다.' },
  { id: 'timecoffee', sc: 'cafe', tag: '질문', ko: '탑승 전에 커피 한 잔 할 시간이 될까요?',
    en: 'Do I have time to grab a coffee before boarding?', hint: '시간 여유는 Do I have time to + 동사원형. grab a coffee = 커피 한 잔 하다. before boarding = 탑승 전에.' },
  { id: 'bringcoffee', sc: 'cafe', tag: '질문', ko: '이 커피 기내에 들고 타도 될까요?',
    en: 'Can I bring this coffee on board?', hint: 'Can I bring + this + 물건 + on board? 기내 반입 가능 여부를 묻습니다.' },
  { id: 'timesnacks', sc: 'dutyfree', tag: '질문', ko: '면세 과자 좀 살 시간이 될까요?',
    en: 'Do I have time to buy some duty-free snacks?', hint: 'Do I have time to + 동사원형 + some + 명사. duty-free snacks = 면세 과자.' },
  { id: 'endedtaxi', sc: 'cafe', tag: '결과', ko: '결국 택시를 타고 집에 왔어요.',
    en: 'I ended up taking a taxi home.', hint: 'I ended up + 동명사(~ing). take → taking. home = 집에.' },
  { id: 'gladcoat', sc: 'cafe', tag: '표현', ko: '따뜻한 코트를 챙기길 잘했어요.',
    en: 'I’m glad I brought a warm coat.', hint: 'I’m glad + I + 과거동사. bring → brought. warm coat = 따뜻한 코트.' },
  { id: 'endedstaying', sc: 'business', tag: '결과', ko: '우리는 결국 조금 더 머물게 됐어요.',
    en: 'We ended up staying a bit longer.', hint: 'end up + 동명사(~ing). stay → staying. a bit longer = 조금 더 길게.' },
  { id: 'gladrest', sc: 'business', tag: '표현', ko: '어젯밤 푹 쉬길 잘했어요.',
    en: 'I’m glad I got some rest last night.', hint: 'I’m glad + I + 과거동사. get → got. some rest = 좀 쉬다.' },
  { id: 'endedcold', sc: 'pharmacy', tag: '결과', ko: '여행 끝나고 결국 감기에 걸렸어요.',
    en: 'I ended up catching a cold after the trip.', hint: 'catch a cold = 감기에 걸리다. end up + 동명사(~ing) → catching.' },
  { id: 'sorethroat', sc: 'pharmacy', tag: '답변', ko: '목이 아프고 열이 조금 나요.',
    en: 'I have a sore throat and a slight fever.', hint: '증상은 I have + a sore throat(목 통증) + and + a slight fever(미열).' },
  { id: 'turnsoutreserve', sc: 'restaurant', tag: '결과', ko: '알고 보니 예약을 안 해도 된대요.',
    en: 'It turns out we don’t need a reservation.', hint: 'It turns out + 주어 + 동사. “알고 보니 ~였대요” 뒤에는 평서문이 그대로 옵니다. don’t need a reservation = 예약이 필요 없다.' },
  { id: 'believelastyear', sc: 'restaurant', tag: '감탄', ko: '벌써 한 해의 마지막 날이라니 믿기지 않아요.',
    en: 'I can’t believe it’s already the last day of the year.', hint: 'I can’t believe + 문장. already(이미)를 넣어 “벌써”를 살리고, the last day of the year = 한 해의 마지막 날.' },
  { id: 'turnsoutcafe', sc: 'cafe', tag: '결과', ko: '알고 보니 카페가 오늘 문을 닫았어요.',
    en: 'It turns out the café is closed today.', hint: 'It turns out + 주어 + be동사. is closed = 닫혀 있다. “이츠 턴즈 아웃”을 한 호흡으로 말하세요.' },
  { id: 'believecold', sc: 'cafe', tag: '감탄', ko: '오늘 이렇게 춥다니 믿기지 않아요.',
    en: 'I can’t believe how cold it is today.', hint: 'I can’t believe how + 형용사 + 주어 + 동사. how cold it is = 얼마나 추운지.' },
  { id: 'turnsoutlasttrain', sc: 'taxi', tag: '결과', ko: '알고 보니 막차가 이미 끊겼어요.',
    en: 'It turns out the last train has already gone.', hint: 'It turns out + 주어 + 현재완료(has already gone). 막차는 the last train, 이미 끊겼다 = has already gone.' },
  { id: 'believecrowded', sc: 'taxi', tag: '감탄', ko: '오늘 밤 이렇게 붐빌 줄이라니 믿기지 않아요.',
    en: 'I can’t believe how crowded it is tonight.', hint: 'I can’t believe how + 형용사 + 주어 + be동사. crowded = 붐비는, tonight = 오늘 밤.' },
  { id: 'hopingrest', sc: 'cafe', tag: '희망', ko: '올해는 좀 더 푹 쉬고 싶어요.',
    en: 'I’m hoping to get more rest this year.', hint: '올해 바라는 일은 I’m hoping to + 동사원형. get more rest = 더 푹 쉬다, this year = 올해.' },
  { id: 'trymeetmonth', sc: 'cafe', tag: '제안', ko: '한 달에 한 번은 만나 보자.',
    en: 'Let’s try to meet once a month.', hint: '함께 해 보자는 제안은 Let’s try to + 동사원형. once a month = 한 달에 한 번.' },
  { id: 'hopingtravel', sc: 'business', tag: '희망', ko: '일본에 다시 여행 가고 싶어요.',
    en: 'I’m hoping to travel to Japan again.', hint: 'I’m hoping to + 동사원형. travel to + 장소 = ~로 여행 가다, again = 다시.' },
  { id: 'tryearlier', sc: 'business', tag: '제안', ko: '내일은 조금 더 일찍 나서 보자.',
    en: 'Let’s try to leave a bit earlier tomorrow.', hint: 'Let’s try to + 동사원형. a bit earlier = 조금 더 일찍, tomorrow = 내일.' },
  { id: 'tryhealthier', sc: 'restaurant', tag: '제안', ko: '올해는 더 건강하게 먹어 보자.',
    en: 'Let’s try to eat healthier this year.', hint: 'Let’s try to + 동사원형. eat healthier = 더 건강하게 먹다 — 비교급 healthier를 씁니다.' },
  { id: 'hopingveggies', sc: 'restaurant', tag: '희망', ko: '올해는 채소를 더 많이 먹고 싶어요.',
    en: 'I’m hoping to eat more vegetables this year.', hint: 'I’m hoping to + 동사원형. more vegetables = 더 많은 채소(복수). this year = 올해.' },
  { id: 'feelwarm', sc: 'cafe', tag: '기분', ko: '따뜻한 게 땡겨요.',
    en: 'I feel like having something warm.', hint: '하고 싶은 기분은 I feel like + 동명사(~ing). have → having. something warm = 따뜻한 것.' },
  { id: 'makesurewarm', sc: 'cafe', tag: '당부', ko: '오늘은 꼭 따뜻하게 입으세요.',
    en: 'Make sure to dress warmly today.', hint: '꼭 챙기라는 당부는 Make sure to + 동사원형. dress warmly = 따뜻하게 입다, today = 오늘.' },
  { id: 'feelhome', sc: 'restaurant', tag: '기분', ko: '오늘은 집에 있고 싶은 기분이에요.',
    en: 'I feel like staying home today.', hint: 'I feel like + 동명사(~ing). stay → staying. home = 집에.' },
  { id: 'makesuretext', sc: 'restaurant', tag: '당부', ko: '도착하면 꼭 문자해.',
    en: 'Make sure to text me when you get home.', hint: 'Make sure to + 동사원형. text me = 내게 문자하다. when you get home = 집에 도착하면.' },
  { id: 'makesurelock', sc: 'taxi', tag: '당부', ko: '나가기 전에 꼭 문을 잠그세요.',
    en: 'Make sure to lock the door before leaving.', hint: 'Make sure to + 동사원형. lock the door = 문을 잠그다. before leaving = 나가기 전에(before + 동명사).' },
  { id: 'feelwalk', sc: 'taxi', tag: '기분', ko: '점심 먹고 산책하고 싶은 기분이에요.',
    en: 'I feel like taking a walk after lunch.', hint: 'I feel like + 동명사(~ing). take → taking. after lunch = 점심 후에.' }
];

/* ---------- scenario pool : 4 days x 3 ---------- */
var SCENARIOS = [
  {
    id: 'airport', emoji: '🛬', ko: '신치토세 체크인·보조배터리 기내 반입 확인', en: 'New Chitose Check-in & Power Bank', tag: 'travel', group: 'sapporo',
    level: 'B1', minutes: 7,
    blurb: '여행 5일차·귀국일. 신치토세 공항 체크인 카운터. 보조배터리와 간식을 기내에 들고 탈 수 있는지 묻고, 탑승 전에 커피를 살 시간이 있는지 확인하는 상황.',
    patterns: [
      { en: 'Can I bring this power bank on board?', ko: '이 보조배터리를 기내에 들고 타도 될까요?' },
      { en: 'Can I bring these snacks on board?', ko: '이 간식을 기내에 들고 타도 될까요?' },
      { en: 'Do I have time to grab a coffee before boarding?', ko: '탑승 전에 커피 한 잔 할 시간이 될까요?' },
      { en: 'Where do I check in for my flight?', ko: '제 항공편 체크인은 어디서 하나요?' }
    ],
    qa: [
      ['Good morning! Are you checking in for the flight to Seoul?', 'Yes — where do I check in for my flight?'],
      ['Right here. Please put your bag on the scale. Do you have a power bank in your bag?', 'Yes — can I bring this power bank on board?'],
      ['A power bank must be in your carry-on, not in your checked bag. Any snacks?', 'I see. Can I bring these snacks on board?'],
      ['Yes, snacks are fine. Boarding starts in forty minutes at gate 24.', 'Great. Do I have time to grab a coffee before boarding?'],
      ['Sure, the café is right next to the gate.', 'Thank you.']
    ],
    keywords: ['bring', 'power', 'bank', 'on board', 'snacks', 'time', 'coffee', 'boarding', 'check', 'gate'],
    script: [
      { ai: 'Good morning! Are you checking in for the flight to Seoul?', ko: '좋은 아침입니다! 서울행 항공편 체크인하시나요?', k: ['yes', 'check', 'in', 'flight', 'seoul', 'where'] },
      { ai: 'Please put your bag on the scale. Do you have a power bank in your bag?', ko: '가방을 저울 위에 올려 주세요. 가방에 보조배터리 있으세요?', k: ['bring', 'power', 'bank', 'on board', 'yes', 'carry'] },
      { ai: 'A power bank must be in your carry-on. It can’t go in your checked bag.', ko: '보조배터리는 기내용 가방에 넣어야 해요. 위탁 수하물에는 넣을 수 없습니다.', k: ['bring', 'power', 'bank', 'on board', 'understand', 'ok'] },
      { ai: 'Any snacks in your bag? Boarding starts in forty minutes at gate 24.', ko: '가방에 간식 있으신가요? 40분 뒤 24번 탑승구에서 탑승을 시작합니다.', k: ['bring', 'snacks', 'on board', 'time', 'coffee', 'boarding', 'before'] },
      { ai: 'Yes, you can take snacks and a coffee on board. The café is right next to the gate.', ko: '네, 간식과 커피는 기내에 들고 타셔도 됩니다. 카페는 탑승구 바로 옆에 있어요.', k: ['time', 'grab', 'coffee', 'before', 'boarding', 'thank'] }
    ],
    freeTalk: [
      'What do you always check before boarding a plane?',
      'Have you ever been short of time at an airport? What happened?',
      'What snacks do you usually bring on a flight?'
    ]
  },
  {
    id: 'immigration', emoji: '🛂', ko: '입국심사', en: 'Immigration', tag: 'travel', group: 'sapporo',
    level: 'B1', minutes: 6,
    blurb: '신치토세 공항 입국심사. 방문 목적·숙박 일수·체류지를 짧고 분명하게 답하는 12/25 실전 상황.',
    patterns: [
      { en: 'I’m here for sightseeing for five days.', ko: '관광으로 5일 머무릅니다.' },
      { en: 'I’m staying at the Sapporo Grand Hotel near Odori Park.', ko: '오도리 공원 근처 삿포로 그랜드 호텔에 묵습니다.' }
    ],
    qa: [
      ['What is the purpose of your visit?', 'Sightseeing. I’m staying for five days.'],
      ['How long will you stay?', 'Until December twenty-ninth — five nights.'],
      ['Where will you be staying?', 'At the Sapporo Grand Hotel, near Odori Park.'],
      ['Do you have a return ticket?', 'Yes, here it is. I fly back on the twenty-ninth.']
    ],
    keywords: ['sightseeing', 'tourist', 'days', 'five', 'hotel', 'nights', 'return', 'ticket', 'staying'],
    script: [
      { ai: 'Next, please. Passport and arrival card.', ko: '다음 분, 여권과 입국 신고서 주세요.', k: ['here', 'passport', 'sure', 'yes'] },
      { ai: 'Thank you. What is the purpose of your visit?', ko: '감사합니다. 방문 목적이 무엇인가요?', k: ['sightseeing', 'tourist', 'travel', 'visit', 'business'] },
      { ai: 'And how long will you stay in Japan?', ko: '일본에 얼마나 머무르시나요?', k: ['days', 'five', 'until', 'nights', 'week', 'december'] },
      { ai: 'Where will you be staying? The hotel name, please.', ko: '어디에 묵으시나요? 호텔 이름을 말씀해 주세요.', k: ['hotel', 'staying', 'sapporo', 'odori', 'address'] },
      { ai: 'Do you have a return ticket? Last question.', ko: '귀국 항공권 있으신가요? 마지막 질문입니다.', k: ['yes', 'ticket', 'return', 'here', 'twenty'] }
    ],
    freeTalk: [
      'Do you get nervous at immigration? Why?',
      'What do you always do right after you land?',
      'Tell me about a trip that started badly but ended well.'
    ]
  },
  {
    id: 'restaurant', emoji: '🍽️', ko: '주말 점심 식당·따뜻한 국물 한 그릇', en: 'Weekend Lunch & Something Warm', tag: 'food', group: 'food',
    level: 'B1+', minutes: 7,
    blurb: '2027년 새해 첫 주말 토요일 점심. 동네 식당에서 따뜻한 게 땡긴다는 기분(I feel like ~ing)과 나서기 전 꼭 챙겨야 할 것(Make sure to ~)을 이야기하며 메뉴를 고르는 상황.',
    patterns: [
      { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
      { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' },
      { en: 'Make sure to lock the door before leaving.', ko: '나가기 전에 꼭 문을 잠그세요.' },
      { en: 'Could we get a table by the window?', ko: '창가 자리로 앉을 수 있을까요?' }
    ],
    qa: [
      ['Good afternoon! How many in your party?', 'Two, please. Could we get a table by the window?'],
      ['Sure, right this way. What are you in the mood for today?', 'I feel like having something warm.'],
      ['Our hot soup sets are perfect for this cold weather. It’s freezing outside, isn’t it?', 'Yes. Actually, I feel like staying home today, but I’m glad we came out.'],
      ['Haha, I know the feeling. Did you lock the door before leaving home?', 'Yes — make sure to lock the door before leaving. I always check twice.'],
      ['Good habit. I’ll bring your hot soup right away.', 'Thank you.']
    ],
    keywords: ['feel', 'like', 'warm', 'staying', 'home', 'make', 'sure', 'lock', 'door', 'before', 'leaving', 'table', 'window', 'soup'],
    script: [
      { ai: 'Good afternoon! How many in your party?', ko: '안녕하세요! 몇 분이세요?', k: ['table', 'two', 'window', 'please', 'party'] },
      { ai: 'Right this way. What are you in the mood for today?', ko: '이쪽으로 오세요. 오늘은 뭐가 땡기세요?', k: ['feel', 'like', 'warm', 'soup', 'something'] },
      { ai: 'Our hot soup sets are perfect for this cold weather. It’s freezing outside, isn’t it?', ko: '이 추운 날씨에 따뜻한 국물 정식이 딱이에요. 밖이 정말 춥죠?', k: ['feel', 'like', 'staying', 'home', 'today', 'yes'] },
      { ai: 'By the way, did you lock the door before leaving home?', ko: '그런데 집에서 나오기 전에 문 잠그셨어요?', k: ['make', 'sure', 'lock', 'door', 'before', 'leaving', 'yes'] }
    ],
    freeTalk: [
      'What do you feel like eating on a cold Saturday?',
      'What is one thing you always make sure to do before leaving home?',
      'How do you spend the first weekend of the new year?'
    ]
  },
  {
    id: 'hotel', emoji: '🏨', ko: '호텔 체크아웃·눈 오는 날 출발 판단', en: 'Hotel Check-out & Snowy Departure', tag: 'travel', group: 'sapporo',
    level: 'B1+', minutes: 8,
    blurb: '호텔 프런트에서 체크아웃 방법과 눈 때문에 일찍 나서야 할지를 묻고, 역까지 택시가 나을지 판단하는 상황.',
    patterns: [
      { en: 'Should I check out at the front desk?', ko: '프런트에서 체크아웃하는 게 나을까요?' },
      { en: 'Should I leave early because of the snow?', ko: '눈 때문에 일찍 출발하는 게 나을까요?' },
      { en: 'Is it worth taking a taxi to the station?', ko: '역까지 택시를 타는 게 나을까요?' },
      { en: 'Do you offer luggage storage?', ko: '짐 보관 서비스도 해 주시나요?' }
    ],
    qa: [
      ['Good morning! Are you checking out today?', 'Yes — should I check out at the front desk?'],
      ['Yes, please. Just leave your key card here. It’s snowing heavily today.', 'Oh, should I leave early because of the snow?'],
      ['Yes, I’d leave at least an hour earlier. The airport train might be delayed.', 'Then I will. Is it worth taking a taxi to the station?'],
      ['A taxi takes about fifteen minutes in this snow, but it costs about 2,500 yen.', 'I see. I’ll take the subway. Thank you.']
    ],
    keywords: ['should', 'check', 'out', 'front', 'desk', 'leave', 'early', 'snow', 'taxi', 'station'],
    script: [
      { ai: 'Good morning! Are you checking out today?', ko: '좋은 아침입니다! 오늘 체크아웃하시나요?', k: ['should', 'check', 'out', 'front', 'desk', 'yes'] },
      { ai: 'Check-out is at 11 a.m. You can leave your key card at the front desk.', ko: '체크아웃은 오전 11시까지입니다. 키 카드는 프런트에 두고 가시면 됩니다.', k: ['should', 'check', 'out', 'front', 'desk', 'question'] },
      { ai: 'It’s snowing heavily today. The airport train might be delayed.', ko: '오늘 눈이 많이 옵니다. 공항 열차가 지연될 수 있어요.', k: ['should', 'leave', 'early', 'snow', 'because', 'when'] },
      { ai: 'If I were you, I’d leave at least an hour earlier. Anything else I can help with?', ko: '제 생각엔 최소 한 시간 일찍 나서는 게 좋아요. 더 도와드릴 게 있을까요?', k: ['worth', 'taxi', 'station', 'subway', 'luggage', 'thank'] }
    ],
    freeTalk: [
      'How do you decide when to leave for the airport?',
      'What do you usually do on the last day of a trip?',
      'Have you ever had a train or flight delayed by snow?'
    ]
  },
  {
    id: 'cafe', emoji: '☕', ko: '동네 카페·주말 따뜻한 한 잔이 땡기는 날', en: 'Cozy Saturday Café', tag: 'daily', group: 'daily',
    level: 'B1', minutes: 6,
    blurb: '2027년 새해 첫 주말 토요일. 동네 카페에서 친구와 주말 계획을 나누는 상황. 따뜻한 게 땡긴다는 기분(I feel like ~ing)과 추운 날 꼭 챙겨 입으라는 당부(Make sure to ~)를 주고받는다.',
    patterns: [
      { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
      { en: 'Make sure to dress warmly today.', ko: '오늘은 꼭 따뜻하게 입으세요.' },
      { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' },
      { en: 'What do you feel like having?', ko: '뭐가 땡기세요?' }
    ],
    qa: [
      ['Good morning! It’s freezing today. What do you feel like having?', 'I feel like having something warm. A hot latte, please.'],
      ['Coming right up. Are you staying in today?', 'I feel like staying home today. But I promised to go out tonight.'],
      ['I’m going out later, too. My sister says I always forget my scarf.', 'Listen to her — make sure to dress warmly today.'],
      ['Haha, I will. And I always check the door twice before I leave.', 'Good habit. Make sure to lock the door before leaving. Keep it up!'],
      ['Thanks! Here’s your hot latte. Enjoy your Saturday.', 'Thank you!']
    ],
    keywords: ['feel', 'like', 'warm', 'having', 'staying', 'home', 'make', 'sure', 'dress', 'warmly', 'lock', 'door', 'leaving', 'latte', 'weekend'],
    script: [
      { ai: 'Good morning! It’s freezing today. What do you feel like having?', ko: '좋은 아침이에요! 오늘 정말 춥네요. 뭐가 땡기세요?', k: ['feel', 'like', 'warm', 'something', 'latte', 'hot'] },
      { ai: 'Great choice. It’s the perfect day for something hot.', ko: '좋은 선택이에요. 뜨거운 게 딱인 날이죠.', k: ['feel', 'like', 'staying', 'home', 'today', 'yes'] },
      { ai: 'I’m going out later, too. It’s really windy outside.', ko: '나도 이따 나가요. 밖에 바람이 정말 세요.', k: ['make', 'sure', 'dress', 'warmly', 'today', 'scarf'] },
      { ai: 'My mom always says: check the door before you leave.', ko: '엄마가 항상 그러세요. 나가기 전에 문 확인하라고요.', k: ['make', 'sure', 'lock', 'door', 'before', 'leaving'] },
      { ai: 'Here’s your hot latte. Enjoy your weekend!', ko: '따뜻한 라떼 나왔습니다. 주말 잘 보내세요!', k: ['thank', 'you', 'weekend', 'happy', 'same'] }
    ],
    freeTalk: [
      'What do you feel like eating or drinking today?',
      'What is one thing you always make sure to do before leaving home?',
      'What does your perfect cozy Saturday look like?'
    ]
  },
  {
    id: 'directions', emoji: '🚉', ko: '삿포로역 열차·발권기', en: 'Sapporo Station Train', tag: 'daily', group: 'sapporo',
    level: 'B1', minutes: 7,
    blurb: '삿포로역으로 이동하는 날. 이제 막 역으로 출발한다고 알리고, 발권기로 표를 바꾸고, 열차 안에서 자리 양해를 구하는 상황.',
    patterns: [
      { en: 'I’m about to head to the station.', ko: '이제 막 역으로 출발하려던 참이에요.' },
      { en: 'Could you make it for two at 7?', ko: '7시에 두 명으로 해 주실 수 있을까요?' },
      { en: 'How do I use this ticket machine?', ko: '이 발권기는 어떻게 사용하나요?' },
      { en: 'Do you mind if I sit here?', ko: '제가 여기 앉아도 괜찮을까요?' }
    ],
    qa: [
      ['Hello! Are you heading to Sapporo Station now?', 'Yes — I’m about to head to the station.'],
      ['The 6:30 train is full. What time would you like instead?', 'Could you make it for two at 7?'],
      ['The ticket machine is right there. Do you need any help?', 'Yes — how do I use this ticket machine?']
    ],
    keywords: ['about', 'head', 'station', 'two', 'seven', 'make', 'ticket', 'machine', 'train', 'sit'],
    script: [
      { ai: 'Hi, you look like you’re in a hurry. Where are you going?', ko: '안녕하세요, 급하신가 봐요. 어디 가시나요?', k: ['about', 'head', 'station', 'sapporo', 'going', 'yes'] },
      { ai: 'The train to Otaru leaves every thirty minutes. Two tickets, right?', ko: '오타루행 열차는 30분마다 있습니다. 두 장 맞으시죠?', k: ['two', 'seven', 'make', 'could', 'yes', 'ticket'] },
      { ai: 'You can buy tickets at that machine. Do you know how to use it?', ko: '저 발권기에서 표를 살 수 있어요. 사용법 아시나요?', k: ['how', 'use', 'ticket', 'machine', 'no', 'help', 'could'] },
      { ai: 'The train is crowded today. Is this seat taken?', ko: '오늘 열차가 붐비네요. 이 자리 주인 있나요?', k: ['mind', 'sit', 'here', 'yes', 'please', 'no', 'thank'] }
    ],
    freeTalk: [
      'Do you like exploring a new city on foot?',
      'What do you do when your phone dies in a strange city?',
      'Describe the neighborhood you live in.'
    ]
  },
  {
    id: 'realestate', emoji: '🏠', ko: '부동산 상담', en: 'Real Estate Viewing', tag: 'business', group: 'realestate',
    level: 'B2', minutes: 9,
    blurb: '아파트 투어 현장. 관리비·주차·역 거리·계약 조건을 확인하는 실전 상담.',
    patterns: [
      { en: 'How much is the maintenance fee, and what does it include?', ko: '관리비는 얼마이고 어떤 항목이 포함되나요?' },
      { en: 'How far is the subway station from here, on foot?', ko: '여기서 지하철역까지 걸어서 얼마나 걸리나요?' }
    ],
    qa: [
      ['What is your budget?', 'Around 600 million won, but I’m flexible for the right apartment.'],
      ['Are there any parking spaces included?', 'Yes — is one parking space included in the price?'],
      ['When can we move in?', 'We’d like to move in by February, if the contract allows it.']
    ],
    keywords: ['maintenance', 'fee', 'parking', 'station', 'walk', 'contract', 'price', 'square', 'floor'],
    script: [
      { ai: 'Welcome! This is the unit I mentioned — 24 pyeong, south-facing. What do you think?', ko: '어서 오세요. 말씀드린 24평 남향 세대입니다. 어떠세요?', k: ['nice', 'good', 'big', 'bright', 'like'] },
      { ai: 'Great. Do you have any questions about the building or the fees?', ko: '좋습니다. 건물이나 관리비에 대해 궁금한 점 있으세요?', k: ['maintenance', 'fee', 'parking', 'how much'] },
      { ai: 'The maintenance fee is about 180,000 won a month, and it includes heating and security.', ko: '관리비는 월 18만 원 정도이고, 난방과 경비가 포함됩니다.', k: ['ok', 'reasonable', 'understand', 'including', 'thank'] },
      { ai: 'And the station is a seven-minute walk. Would you like to see the parking area before you decide?', ko: '역까지는 걸어서 7분입니다. 결정하시기 전에 주차장도 보시겠어요?', k: ['yes', 'sure', 'parking', 'no', 'thank'] }
    ],
    freeTalk: [
      'What matters most to you when choosing a home?',
      'Would you rather live near work or in a quieter area?',
      'Describe your dream apartment.'
    ]
  },
  {
    id: 'izakaya', emoji: '🍶', ko: '삿포로 이자카야', en: 'Sapporo Izakaya', tag: 'food', group: 'sapporo',
    level: 'B1+', minutes: 8,
    blurb: '삿포로 골목 이자카야. 라멘과 날씨 분위기를 묻고, 사케 안주를 추천받는 상황.',
    patterns: [
      { en: 'What’s the ramen like here?', ko: '여기 라멘은 어떤가요?' },
      { en: 'What’s the weather like in Sapporo?', ko: '삿포로 날씨는 어때요?' },
      { en: 'I’ll have the miso ramen, please.', ko: '미소 라멘으로 주세요.' },
      { en: 'What would you recommend with this sake?', ko: '이 사케에 뭐가 잘 어울릴까요?' }
    ],
    qa: [
      ['Irasshaimase! Have you been to Sapporo before?', 'No, this is my first time. What’s the weather like in Sapporo this week?'],
      ['It’s snowing every day. Do you have any questions about the menu?', 'Yes — what’s the ramen like here?'],
      ['Do you want the course menu or à la carte?', 'À la carte, please. We’d like to try several small dishes.']
    ],
    keywords: ['ramen', 'weather', 'like', 'snow', 'recommend', 'sake', 'beer', 'dish', 'spicy', 'order'],
    script: [
      { ai: 'Irasshaimase! How many in your party tonight?', ko: '어서 오세요! 오늘 몇 분이세요?', k: ['two', 'three', 'people', 'party', 'just'] },
      { ai: 'We have two seats at the counter. Is that okay for you?', ko: '카운터에 두 자리 있습니다. 괜찮으세요?', k: ['yes', 'ok', 'fine', 'sure', 'counter'] },
      { ai: 'It’s snowing again tonight. Would you like to start with drinks? We have Sapporo draft, bottled beer, and hot sake.', ko: '오늘 밤에도 눈이 오네요. 음료부터 시작하시겠어요? 삿포로 생맥주, 병맥주, 따뜻한 사케가 있습니다.', k: ['weather', 'like', 'snow', 'cold', 'beer', 'sake', 'draft', 'please', 'start'] },
      { ai: 'Nice choice. Our miso ramen is famous — what would you like to know about it?', ko: '좋은 선택이에요. 저희 미소 라멘이 유명한데, 어떤 점이 궁금하세요?', k: ['like', 'ramen', 'recommend', 'spicy', 'rich', 'dish', 'anything'] }
    ],
    freeTalk: [
      'What is the best local food you have tried while traveling?',
      'Do you prefer a quiet dinner or a lively one?',
      'How do you usually celebrate a good day?'
    ]
  },
  {
    id: 'dutyfree', emoji: '🛍️', ko: '신치토세 면세점·쇼핑 시간 확인', en: 'Duty-Free Time Check', tag: 'travel', group: 'sapporo',
    level: 'B1', minutes: 6,
    blurb: '여행 5일차·귀국일. 신치토세 공항 면세점. 탑승 전에 면세 과자를 살 시간이 있는지 묻고, 산 간식을 기내에 들고 탈 수 있는지 확인하는 상황.',
    patterns: [
      { en: 'Do I have time to buy some duty-free snacks?', ko: '면세 과자 좀 살 시간이 될까요?' },
      { en: 'Can I bring these snacks on board?', ko: '이 간식을 기내에 들고 타도 될까요?' },
      { en: 'What time does the shop close?', ko: '이 가게는 몇 시에 문을 닫나요?' },
      { en: 'Can I pay by card?', ko: '카드로 결제할 수 있나요?' }
    ],
    qa: [
      ['Welcome! Are you looking for last-minute gifts?', 'Yes — do I have time to buy some duty-free snacks?'],
      ['Of course. Boarding for your flight starts in twenty minutes at gate 24.', 'Then I’ll hurry. Can I bring these snacks on board?'],
      ['Yes, packaged snacks are fine on board. The large box is 2,000 yen.', 'Great, I’ll take one. Can I pay by card?'],
      ['Yes, we accept all major cards.', 'Thank you.']
    ],
    keywords: ['time', 'buy', 'duty-free', 'snacks', 'bring', 'on board', 'close', 'pay', 'card', 'gate'],
    script: [
      { ai: 'Welcome! Are you looking for last-minute gifts?', ko: '어서 오세요! 마지막 선물 찾으시나요?', k: ['time', 'buy', 'duty-free', 'snacks', 'yes', 'looking'] },
      { ai: 'Our snack boxes are very popular. Which one would you like?', ko: '저희 과자 상자가 아주 인기예요. 어떤 걸로 하시겠어요?', k: ['take', 'box', 'this', 'one', 'please', 'how much'] },
      { ai: 'Boarding starts in twenty minutes at gate 24. Do you need a bag?', ko: '20분 뒤 24번 탑승구에서 탑승을 시작합니다. 봉투 필요하세요?', k: ['bring', 'snacks', 'on board', 'time', 'bag', 'yes', 'no'] },
      { ai: 'Yes, you can take these snacks on board. Would you like to pay by card?', ko: '네, 이 간식은 기내에 들고 타셔도 됩니다. 카드로 결제하시겠어요?', k: ['card', 'pay', 'cash', 'yes', 'can', 'please'] }
    ],
    freeTalk: [
      'Do you usually shop at duty-free shops at the airport? Why or why not?',
      'What snacks from Japan would you bring home for your family?',
      'How do you use the last hour before boarding?'
    ]
  },
  {
    id: 'taxi', emoji: '🚕', ko: '주말 외출 택시·나서기 전 문단속', en: 'Weekend Outing Taxi', tag: 'travel', group: 'daily',
    level: 'B1', minutes: 6,
    blurb: '2027년 새해 첫 주말 토요일 저녁. 약속 장소로 가려고 잡아탄 택시 안에서 나서기 전 문단속(Make sure to ~)과 따뜻한 게 땡긴다는 기분(I feel like ~ing)을 기사님과 이야기하는 상황.',
    patterns: [
      { en: 'Make sure to lock the door before leaving.', ko: '나가기 전에 꼭 문을 잠그세요.' },
      { en: 'Make sure to dress warmly today.', ko: '오늘은 꼭 따뜻하게 입으세요.' },
      { en: 'I feel like having something warm.', ko: '따뜻한 게 땡겨요.' },
      { en: 'I feel like staying home today.', ko: '오늘은 집에 있고 싶은 기분이에요.' }
    ],
    qa: [
      ['Good evening! Where would you like to go?', 'Could you take me to this address, please?'],
      ['Sure. It’s really cold tonight. Did you lock the door before leaving?', 'Yes, I checked twice. Make sure to lock the door before leaving — that’s my rule.'],
      ['Good habit. My wife always tells me to dress warmly on days like this.', 'She’s right. Make sure to dress warmly today — I almost forgot my scarf.'],
      ['You’re right — it’s freezing. Have you had dinner yet?', 'Not yet. I feel like having something warm after this.'],
      ['Then the soup place near the station is great. We’re here — 8,000 won.', 'Thank you. Can I pay by card?']
    ],
    keywords: ['make', 'sure', 'lock', 'door', 'before', 'leaving', 'dress', 'warmly', 'today', 'feel', 'like', 'warm', 'staying', 'home', 'address', 'card'],
    script: [
      { ai: 'Good evening! Where would you like to go?', ko: '안녕하세요! 어디로 모실까요?', k: ['address', 'please', 'take', 'go', 'station'] },
      { ai: 'Sure. It’s really cold tonight. Did you lock the door before leaving?', ko: '네. 오늘 밤 정말 춥네요. 나오기 전에 문 잠그셨어요?', k: ['make', 'sure', 'lock', 'door', 'before', 'leaving', 'yes'] },
      { ai: 'My wife always tells me to dress warmly on days like this.', ko: '제 아내는 이런 날엔 꼭 따뜻하게 입으라고 해요.', k: ['make', 'sure', 'dress', 'warmly', 'today', 'scarf'] },
      { ai: 'Have you had dinner yet? There’s a good soup place near the station.', ko: '저녁 드셨어요? 역 근처에 좋은 국물집이 있어요.', k: ['feel', 'like', 'warm', 'something', 'staying', 'home'] },
      { ai: 'Here we are. That’s 8,000 won. Card or cash?', ko: '도착했습니다. 8,000원입니다. 카드인가요, 현금인가요?', k: ['card', 'cash', 'receipt', 'please', 'thank'] }
    ],
    freeTalk: [
      'What do you always make sure to check before leaving home?',
      'Do you prefer staying home or going out on a cold Saturday? Why?',
      'Where do you usually go when you feel like having something warm?'
    ]
  },
  {
    id: 'onsen', emoji: '♨️', ko: '료칸·온천', en: 'Onsen Ryokan', tag: 'travel', group: 'sapporo',
    level: 'B1+', minutes: 8,
    blurb: '삿포로 근교 료칸 첫 방문. 온천이 처음이라고 말하고, 유카타·수건 대여·노천탕 이용법을 묻는 상황.',
    patterns: [
      { en: 'It’s my first time visiting an onsen. Do you happen to have an English guide?', ko: '온천은 처음이에요. 혹시 영어 안내서 있나요?' },
      { en: 'Do you happen to have a towel I can rent?', ko: '혹시 빌릴 수 있는 수건이 있나요?' },
      { en: 'Do I need to take off my shoes here?', ko: '여기서 신발을 벗어야 하나요?' },
      { en: 'What time is the outdoor bath open until?', ko: '노천탕은 몇 시까지 이용할 수 있나요?' }
    ],
    qa: [
      ['Welcome! Is this your first time visiting an onsen?', 'Yes, it’s my first time visiting an onsen. Do you happen to have an English guide?'],
      ['Of course. Do you have any questions about the bath or the yukata?', 'Do you happen to have a towel I can rent? And how do I wear the yukata?'],
      ['The outdoor bath is open until midnight. Is there anything else?', 'Do I need to take off my shoes here?']
    ],
    keywords: ['first', 'time', 'onsen', 'guide', 'towel', 'rent', 'yukata', 'bath', 'shoes', 'tattoo'],
    script: [
      { ai: 'Welcome to our ryokan. Is this your first time visiting an onsen?', ko: '료칸에 오신 것을 환영합니다. 온천은 처음이신가요?', k: ['yes', 'first', 'time', 'no', 'before'] },
      { ai: 'Wonderful. Do you happen to have any questions before you go in?', ko: '좋습니다. 들어가시기 전에 혹시 궁금한 점 있으세요?', k: ['towel', 'yukata', 'tattoo', 'bath', 'shoes', 'where', 'guide'] },
      { ai: 'Towels are free at the front desk, and the outdoor bath is open until midnight.', ko: '수건은 프런트에서 무료로 드리고, 노천탕은 자정까지입니다.', k: ['thank', 'time', 'open', 'outdoor', 'shoes', 'take'] },
      { ai: 'Tattoos are fine in our private bath. Would you like me to reserve it for 9 p.m.?', ko: '저희 개인탕은 타투가 괜찮습니다. 9시로 예약해 드릴까요?', k: ['yes', 'please', 'nine', 'thank', 'reserve'] }
    ],
    freeTalk: [
      'Do you enjoy hot springs? What do you like about them?',
      'What is your perfect way to relax after a long trip?',
      'Tell me about a place that felt very peaceful.'
    ]
  },
  {
    id: 'pharmacy', emoji: '💊', ko: '귀국 후 컨디션·약국', en: 'Post-Trip Pharmacy Visit', tag: 'daily', group: 'daily',
    level: 'B1', minutes: 6,
    blurb: '여행에서 돌아온 다음 날. 목이 칼칼하고 몸이 무거워 약국에 들렀다. 여행 후 컨디션을 설명하고, 예정과 달랐던 일과 잘한 선택을 말하는 상황.',
    patterns: [
      { en: 'I ended up catching a cold after the trip.', ko: '여행 끝나고 결국 감기에 걸렸어요.' },
      { en: 'I’m glad I got some rest last night.', ko: '어젯밤 푹 쉬길 잘했어요.' },
      { en: 'I have a sore throat and a slight fever.', ko: '목이 아프고 열이 조금 나요.' },
      { en: 'How often should I take this?', ko: '이거 하루에 몇 번 먹어야 하나요?' }
    ],
    qa: [
      ['Hello! What can I do for you today?', 'Hi — I ended up catching a cold after my trip. Do you have something for it?'],
      ['Sorry to hear that. What are your symptoms?', 'I have a sore throat and a slight fever.'],
      ['This medicine should help. Did you get enough rest?', 'Not really, but I’m glad I got some rest last night.'],
      ['Take one tablet three times a day after meals.', 'How often should I take this? And can I drink coffee with it?']
    ],
    keywords: ['ended', 'up', 'catching', 'cold', 'trip', 'glad', 'rest', 'sore', 'throat', 'fever', 'take', 'times'],
    script: [
      { ai: 'Hello! How can I help you today?', ko: '안녕하세요! 어떻게 도와드릴까요?', k: ['ended', 'up', 'catching', 'cold', 'trip', 'sore', 'throat', 'fever'] },
      { ai: 'I see. How long have you had these symptoms?', ko: '그렇군요. 증상이 얼마나 지속됐나요?', k: ['yesterday', 'trip', 'since', 'morning', 'night', 'travel'] },
      { ai: 'This should help. Take one tablet three times a day after meals.', ko: '이게 도움이 될 겁니다. 하루 세 번, 식후에 한 알 드세요.', k: ['how', 'often', 'times', 'take', 'meal', 'should'] },
      { ai: 'And try to get some rest. Anything else you need?', ko: '그리고 푹 쉬세요. 더 필요한 게 있으세요?', k: ['glad', 'rest', 'last night', 'thank', 'receipt', 'no'] }
    ],
    freeTalk: [
      'What do you do to recover quickly after a long trip?',
      'Do you usually take medicine right away or wait?',
      'How do you get back into your routine after a holiday?'
    ]
  },
  {
    id: 'business', emoji: '💼', ko: '직장 스몰토크·신년 목표와 새해 인사', en: 'New Year Goals at the Office', tag: 'business', group: 'business',
    level: 'B2', minutes: 8,
    blurb: '2027년 새해 첫 출근. 동료와 새해 인사를 나누고, 올해 바라는 일(I’m hoping to ~)과 함께 해 볼 일(Let’s try to ~)을 말하는 상황.',
    patterns: [
      { en: 'I’m hoping to travel to Japan again.', ko: '일본에 다시 여행 가고 싶어요.' },
      { en: 'Let’s try to leave a bit earlier tomorrow.', ko: '내일은 조금 더 일찍 나서 보자.' },
      { en: 'I’m hoping to get more rest this year.', ko: '올해는 좀 더 푹 쉬고 싶어요.' },
      { en: 'Let’s try to finish the meeting on time.', ko: '회의는 제시간에 끝내 보자.' }
    ],
    qa: [
      ['Good morning! Happy New Year! Did you have a good holiday?', 'Happy New Year! Yes, thanks. I’m hoping to get more rest this year.'],
      ['Same here. I’m hoping to travel to Japan again this year.', 'That sounds great. Let’s try to plan the trip together.'],
      ['The morning meeting starts at nine sharp, by the way.', 'Then let’s try to leave a bit earlier tomorrow.'],
      ['Good plan. Shall we keep meetings shorter this year?', 'Yes — let’s try to finish the meeting on time.'],
      ['Agreed. Let’s start the new year strong.', 'Thanks for making the time today.']
    ],
    keywords: ['hoping', 'rest', 'travel', 'japan', 'again', 'try', 'leave', 'earlier', 'tomorrow', 'finish', 'meeting', 'time'],
    script: [
      { ai: 'Good morning! Happy New Year! Did you have a good holiday?', ko: '좋은 아침입니다! 새해 복 많이 받으세요! 휴일 잘 보내셨어요?', k: ['hoping', 'rest', 'year', 'happy', 'new', 'yes'] },
      { ai: 'That’s great. Do you have any hopes for this year?', ko: '좋네요. 올해 바라는 게 있으세요?', k: ['hoping', 'travel', 'japan', 'again', 'rest', 'year'] },
      { ai: 'I’m planning a trip to Japan, too. Let’s share tips.', ko: '저도 일본 여행을 계획 중이에요. 정보 좀 나눠요.', k: ['try', 'plan', 'trip', 'together', 'let', 'us'] },
      { ai: 'The morning meeting starts at nine sharp from today.', ko: '오늘부터 아침 회의가 9시 정각에 시작합니다.', k: ['try', 'leave', 'earlier', 'tomorrow', 'let', 'us'] },
      { ai: 'And let’s keep our meetings short and on time this year.', ko: '그리고 올해는 회의를 짧고 제시간에 끝내 봅시다.', k: ['try', 'finish', 'meeting', 'time', 'thanks', 'agree'] }
    ],
    freeTalk: [
      'What is one work goal you are hoping to reach this year?',
      'Do you set New Year goals at work? Why or why not?',
      'How can a team try to leave work earlier?'
    ]
  }
];

/* ---------- level test ---------- */
var TEST_QUESTIONS = [
  {
    kind: 'choice', pts: 20,
    q: '빈칸에 가장 자연스러운 표현은?<br><em>“I’m looking ___ the VIP lounge.”</em>',
    opts: ['for', 'at', 'to'], answer: 0,
    why: 'look for = 찾다. look at = 보다, look to = 의지하다. 라운지를 찾는다는 뜻이므로 look for가 맞습니다.'
  },
  {
    kind: 'write', pts: 45,
    q: '호텔 체크인에서 <em>조식 시간</em>을 정중하게 물어보세요. (영어로 한 문장)',
    ph: 'Could you tell me ...',
    keys: [['breakfast'], ['what time', 'when', 'time'], ['served', 'serve', 'start', 'open', 'available', 'begin']],
    model: 'Could you tell me what time breakfast is served?',
    why: 'Could you tell me + 의문사 + 주어 + 동사 어순이 핵심입니다. what time breakfast is served (○) / what time is breakfast served (의문문 어순이지만 구어에서 자주 쓰임).'
  },
  {
    kind: 'choice', pts: 35,
    q: '라운지에서 자리를 물어볼 때 가장 자연스러운 표현은?',
    opts: ['Where is sit?', 'Could I find a seat near the window?', 'I want seat.', 'Seat where?'],
    answer: 1,
    why: 'Could I ~? 로 정중하게 요청하고, near the window처럼 구체적인 조건을 붙이면 원어민이 실제로 쓰는 문장이 됩니다.'
  }
];

/* ---------- 레벨별 실력 테스트 (A1 → C1 단계) ----------
   각 레벨 = 문법·어휘 선택 1문항 + 말하기/영작 1문항.
   응시 결과로 판정 레벨·측정 점수·4축 점수·취약 포인트를 계산한다. */
var LEVEL_TEST = [
  {
    level: 'A1', name: '입문', desc: '기초 단어·현재형·자기소개',
    items: [
      { kind: 'choice', tag: '기초 문법', level: 'A1',
        q: '빈칸에 맞는 것은?<br><em>“I ___ from Korea.”</em>',
        opts: ['am', 'is', 'are'], answer: 0,
        why: 'I 뒤에는 am을 씁니다. (I am / you are / he is)' },
      { kind: 'write', tag: '자기소개', level: 'A1', minWords: 5,
        prompt: '자기소개를 영어로 해 보세요. 이름과 사는 곳을 넣어 두 문장으로.',
        ph: 'Hi, I’m ... I live in ...',
        keys: ["i'm", 'i am', 'my name', 'live', 'from'],
        model: 'Hi, I’m Tuni. I live in Seoul.',
        why: 'be동사 + 이름, live in + 도시 순서로 말하면 됩니다.' }
    ]
  },
  {
    level: 'A2', name: '초급', desc: '의문문·예약·간단한 요청',
    items: [
      { kind: 'choice', tag: '의문문', level: 'A2',
        q: '빈칸에 맞는 것은?<br><em>“___ you have a table for two?”</em>',
        opts: ['Do', 'Does', 'Are'], answer: 0,
        why: '주어가 you이므로 Do you have ~? 입니다. (he/she일 때만 Does)' },
      { kind: 'write', tag: '호텔 예약', level: 'A2', minWords: 8,
        prompt: '호텔 프런트에서 예약했다고 말하고 체크인을 요청하세요. (한두 문장)',
        ph: 'Hello, I have a reservation ...',
        keys: ['reservation', 'have', 'name', 'check', 'booked'],
        model: 'Hello, I have a reservation under the name Lee. I’d like to check in, please.',
        why: 'I have a reservation under the name ~ / I’d like to check in이 기본 틀입니다.' }
    ]
  },
  {
    level: 'B1', name: '중급', desc: '과거 시제·정중한 요청',
    items: [
      { kind: 'choice', tag: '시제', level: 'B1',
        q: '빈칸에 맞는 것은?<br><em>“I ___ to Sapporo last winter.”</em>',
        opts: ['go', 'went', 'am going', 'have gone'], answer: 1,
        why: 'last winter처럼 끝난 과거 시점에는 과거형 went를 씁니다.' },
      { kind: 'write', tag: '정중한 요청', level: 'B1', minWords: 9,
        prompt: '공항 라운지에서 조용한 자리가 있는지 정중하게 물어보세요. (두 문장 이내)',
        ph: 'Is there a quiet ... Could I ...',
        keys: ['quiet', 'seat', 'corner', 'there', 'call', 'where', 'window'],
        model: 'Is there a quiet corner where I can take a quick call?',
        why: 'Is there a quiet corner where I can ~? 가 가장 자연스러운 틀입니다.' }
    ]
  },
  {
    level: 'B2', name: '중상급', desc: '가정법·이유와 양보',
    items: [
      { kind: 'choice', tag: '가정법', level: 'B2',
        q: '빈칸에 맞는 것은?<br><em>“If I ___ more time, I would stay one more night.”</em>',
        opts: ['have', 'had', 'will have', 'would have'], answer: 1,
        why: '가정법 과거는 If + 과거형, 주어 + would + 동사원형입니다.' },
      { kind: 'write', tag: '이유·양보', level: 'B2', minWords: 14,
        prompt: '이 호텔을 고른 이유를 이유(because)와 양보(although)를 넣어 두 문장으로 설명하세요.',
        ph: 'I chose this hotel because ... Although ...',
        keys: ['because', 'although', 'though', 'hotel', 'station', 'breakfast', 'price', 'location', 'room'],
        model: 'I chose this hotel because it’s right next to the station. Although it’s a little expensive, the breakfast and the onsen make it worth it.',
        why: 'because로 이유, although로 양보를 붙이면 B2 수준 문장이 됩니다. although 뒤에는 but을 쓰지 않습니다.' }
    ]
  },
  {
    level: 'C1', name: '실전', desc: '도치·복합 연결·설득',
    items: [
      { kind: 'choice', tag: '도치', level: 'C1',
        q: '빈칸에 맞는 것은?<br><em>“Not only ___ quiet, but it also had a great view.”</em>',
        opts: ['was the room', 'the room was', 'the room is'], answer: 0,
        why: 'Not only가 문장 앞에 오면 주어와 동사가 도치됩니다. (Not only was the room ~)' },
      { kind: 'write', tag: '복합 연결', level: 'C1', minWords: 18,
        prompt: '삿포로 여행 계획을 조건(if)·이유(because)·양보(although)를 넣어 세 문장 이내로 설명하세요.',
        ph: 'If it snows, I’d rather ... because ...',
        keys: ['if', 'unless', 'although', 'even though', 'because', 'would', 'rather', 'snow', 'sapporo'],
        model: 'If it snows heavily, I’d rather take the subway than a taxi, because the roads get icy. Although the trip is short, I’d like to fit in one onsen and one izakaya.',
        why: '조건·이유·양보를 한 흐름으로 연결하면 C1 수준입니다. I’d rather A than B도 함께 써 보세요.' }
    ]
  }
];

var FOCUS_OPTIONS = [
  { id: 'sapporo', emoji: '❄️', label: '삿포로 여행', tag: 'sapporo', boost: 1.7 },
  { id: 'airport', emoji: '🛫', label: '공항·라운지', tag: 'travel', boost: 1.5 },
  { id: 'hotel', emoji: '🏨', label: '호텔·료칸', tag: 'travel', boost: 1.35 },
  { id: 'food', emoji: '🍽️', label: '식당·이자카야', tag: 'food', boost: 1.45 },
  { id: 'realestate', emoji: '🏠', label: '부동산 상담', tag: 'realestate', boost: 1.6 },
  { id: 'daily', emoji: '☕', label: '일상 회화', tag: 'daily', boost: 1.3 },
  { id: 'business', emoji: '💼', label: '비즈니스 미팅', tag: 'business', boost: 1.55 },
  { id: 'phone', emoji: '📞', label: '전화 영어', tag: 'phone', boost: 1.4 }
];

/* ---------- 자율 이동 · 자유 토의 (직원 6인) ---------- */
var STAFF_HOME = {
  principal: [5.2, 4.4],   /* 원장실 책상 앞 */
  scenario: [7.3, 23.0],   /* 분석실 대본 데스크 */
  tutor: [18.8, 16.9],     /* 부스 앞 아트리움 통로 */
  analyst: [3.4, 20.0],    /* 분석실 모니터 앞 */
  phone: [30.8, 22.6],     /* 라운지 빈백 옆 */
  concierge: [29.2, 5.6]   /* 접견실 티테이블 옆 */
};

/* 2~3명이 모여 마주 보고 릴레이로 주고받는 토의 */
var TALK_GROUPS = [
  {
    id: 'sapporo-boost', place: '🌳 바이오필릭 아트리움',
    ids: ['principal', 'scenario'],
    spots: [[14.2, 9.6], [17.4, 10.8]],
    lines: [
      ['principal', '모카 씨, 오늘 토요일 부스는 동네 카페·주말 점심 식당·주말 외출 택시로 갑시다. 2027년 새해 첫 주말이에요!'],
      ['scenario', '네 원장님. 동네 카페 케이스에 “I feel like having something warm.”과 “Make sure to dress warmly today.”를 첫 줄로 넣었습니다 ㅎㅎ'],
      ['principal', '좋아요. 주말 점심 식당에서는 “I feel like staying home today.”과 “Make sure to lock the door before leaving.”로 주말 이야기를 나누게 하죠.'],
      ['scenario', '주말 외출 택시 케이스에는 “Make sure to lock the door before leaving.”와 “I feel like having something warm.”를 넣었어요.'],
      ['principal', '하고 싶은 기분 → 꼭 챙기라는 당부, 흐름이 한 줄로 이어지네요. 오늘 부스 3곳에 그대로 반영하세요.']
    ]
  },
  {
    id: 'phone-nine', place: '☕ 프리토킹 라운지',
    ids: ['tutor', 'phone'],
    spots: [[27.3, 21.5], [30.4, 21.5]],
    lines: [
      ['tutor', '이로하 님, 오늘 밤 전화는 “I feel like ~ing”로 시작해 볼까요?'],
      ['phone', '좋아요! 2027년 새해 첫 주말, 동네 카페·주말 점심 식당·주말 외출 택시 상황으로 10분 맞춰 가시죠!'],
      ['tutor', '중간에 “Make sure to ~”도 한 번 꺼내 보게 해요.'],
      ['phone', 'ㅋㅋ 그거 좋네요. 통화 끝나고 피드백 카드 바로 돌릴게요.'],
      ['tutor', '커피값은 제가 내죠. 대신 대본은 이로하 님이 정리요.']
    ]
  },
  {
    id: 'level-b2', place: '🗣️ 커리큘럼·분석실',
    ids: ['analyst', 'concierge'],
    spots: [[3.2, 23.6], [6.4, 23.6]],
    lines: [
      ['analyst', '실장님, 이투니님 최근 6회 평균 74점까지 올라오셨어요!'],
      ['concierge', '오, 오늘 토요일 로드맵 때 원장님께 바로 말씀드려야겠네요!'],
      ['analyst', '“I feel like having something warm.”처럼 하고 싶은 기분을 말하는 문장도 이제 매끄럽습니다.'],
      ['concierge', '네, 오늘 로드맵 맨 위로 올려 둘게요.']
    ]
  },
  {
    id: 'coffee-smalltalk', place: '☕ 프리토킹 라운지',
    ids: ['scenario', 'tutor', 'phone'],
    spots: [[26.8, 21.9], [30.6, 21.9], [28.7, 24.5]],
    lines: [
      ['phone', '커피 한 잔 하실래요? 토요일이라 주말 한정 원두 바뀌었어요.'],
      ['tutor', '플랫화이트요. 아, 오늘 “I feel like ~ing” 패턴은 동네 카페에서 꼭 나오게 해 주세요.'],
      ['scenario', '저는 아이스 아메리카노. 대본 쓰다 보면 잠이 와서요 ㅋㅋ'],
      ['phone', '그럼 오늘 부스 끝나고 여기서 5분 리뷰하죠.'],
      ['tutor', '좋아요. “Make sure to ~”가 실제 대화에서 나오는지 체크해요.'],
      ['scenario', '제가 실시간으로 받아 적을게요 ㅋㅋ']
    ]
  },
  {
    id: 'booth-check', place: '🌳 아트리움 · 부스 앞',
    ids: ['tutor', 'scenario'],
    spots: [[14.8, 17.3], [17.8, 17.3]],
    lines: [
      ['tutor', '부스 3번 마이크 게인이 좀 낮은 것 같아요.'],
      ['scenario', '주말 점심 식당 케이스 넣으면서 같이 봤는데… 다시 볼까요?'],
      ['tutor', '네, 토요일 오전 세션 전에 한 번만 봐 주세요.'],
      ['scenario', '그리고 주말 외출 택시 대본 3번 줄이 너무 길어서 잘라 뒀어요.']
    ]
  },
  {
    id: 'weekly-agenda', place: '🤝 VIP 접견실',
    ids: ['principal', 'concierge'],
    spots: [[27.3, 5.9], [30.5, 5.9]],
    lines: [
      ['concierge', '원장님, 오늘 토요일 로드맵 아젠다 정리했습니다.'],
      ['principal', '고마워요. “Make sure to ~”로 꼭 챙기라고 당부하는 흐름부터 보고 싶네요.'],
      ['concierge', '첫 항목으로 올리고, 2027년 새해 첫 주말 주말 계획 케이스는 두 번째로 뒀습니다.'],
      ['principal', '좋아요. 새해 첫날부터 꾸준히 이어 가는 게 목표니까요.']
    ]
  },
  {
    id: 'izakaya-v2', place: '🌳 바이오필릭 아트리움',
    ids: ['scenario', 'tutor', 'analyst'],
    spots: [[17.9, 9.2], [21.4, 9.3], [19.4, 12.5]],
    lines: [
      ['scenario', '동네 카페·주말 점심 식당·주말 외출 택시 케이스 다듬었는데, 한번 봐 주실래요?'],
      ['tutor', '네. “I feel like having something warm.” 뒤에 “Make sure to dress warmly today.”까지 붙였네요. 좋아요.'],
      ['analyst', '지난주 테스트에서 하고 싶은 기분·당부하기 같은 표현이 약했어요. 오늘 꼭 반영하죠.'],
      ['scenario', '그럼 오늘 부스 1번 동네 카페에 먼저 넣을게요.'],
      ['tutor', '좋아요, 그리고 “Make sure to lock the door before leaving.”도 주말 점심 식당에 같이요.']
    ]
  },
  {
    id: 'report-curve', place: '👑 VIP 원장실',
    ids: ['principal', 'analyst'],
    spots: [[4.2, 5.6], [7.0, 5.6]],
    lines: [
      ['principal', '원희 씨, 이번 주 곡선 한번 보여 줄래요?'],
      ['analyst', '네, 최근 6회 평균 74점이고 상승폭은 +9점입니다.'],
      ['principal', 'B2-까지 1점이네요. 토요일 부스 난이도를 조금 올립시다.'],
      ['analyst', '동네 카페는 B1, 주말 점심 식당은 B1+, 주말 외출 택시는 B1로 맞춰 뒀습니다.']
    ]
  }
];

/* 혼자 자리에서 일어나 오피스 곳곳을 도는 동선 */
var SOLO_TRIPS = [
  { id: 'principal', spot: [8.3, 4.7], place: '👑 원장실 화이트보드', dur: 10, say: '2027년 새해 첫 주말. 토요일은 두 패턴만 확실히 가져가자.' },
  { id: 'scenario', spot: [5.2, 13.6], place: '📚 미니 라이브러리', dur: 11, say: '동네 카페, “I feel like having something warm.”로 바꿨어.' },
  { id: 'tutor', spot: [23.0, 18.55], place: '🎙️ 부스 3번 앞', dur: 9, say: '마이크 게인 확인하고 올게요.' },
  { id: 'analyst', spot: [6.6, 23.6], place: '📈 분석 스크린', dur: 12, say: '하고 싶은 기분·당부하기 같은 표현이 또 걸렸네. 오늘 부스에서 잡자.' },
  { id: 'phone', spot: [28.2, 11.95], place: '☎️ 콰이엇 포드', dur: 10, say: '오늘 밤 통화, 2027년 새해 첫 주말 동네 카페부터. 또박또박 열 번.' },
  { id: 'concierge', spot: [15.4, 3.4], place: '🛎️ 입구 로비', dur: 9, say: '이투니님 오시면 오늘 부스 3곳부터 안내해야지.' }
];

/* ---------- 이투니님(VIP 아바타) 자율 산책 동선 ----------
   아트리움 · 아메리칸 커피바 · 부스 앞 · 접견실 · 원장실 주변을 A* 경로로 걸으며
   도착할 때마다 가벼운 VIP 혼잣말을 한 번 띄운다. */
var VIP_STROLL = [
  { place: '🌳 아트리움', spot: [13.6, 9.6], say: '오늘 부스는 뭐부터 들어가 볼까?' },
  { place: '☕ 아메리칸 커피바', spot: [29.4, 21.9], say: '커피 한 잔 마시고 시작하자.' },
  { place: '🎙️ 부스 1 앞', spot: [12.8, 18.75], say: '동네 카페는 “I feel like having something warm.”로. 짧게, 또렷하게.' },
  { place: '🤝 VIP 접견실', spot: [31.4, 5.4], say: '지젤 실장님께 오늘 순서 물어볼까.' },
  { place: '🌳 아트리움 북측', spot: [17.0, 9.2], say: '잠깐 서서 표현 하나만 외워 보자.' },
  { place: '🎙️ 부스 2 앞', spot: [18.1, 18.75], say: '여기서 “Make sure to lock the door before leaving.” 한 번만 더.' },
  { place: '👑 VIP 원장실', spot: [7.4, 4.6], say: '원장님 말대로 반복이 답이지.' },
  { place: '🎙️ 부스 3 앞', spot: [23.4, 18.75], say: '3번 부스 마이크 게인은 괜찮나.' },
  { place: '🛋️ 라운지 빈백', spot: [31.2, 23.9], say: '여기 앉아서 한 문장만 더 다듬을까.' },
  { place: '🛎️ 입구 로비', spot: [16.2, 3.6], say: '자, 오늘도 한 번 크게 말해 보자.' }
];

/* ---------- 이투니님 자율 합류 대화 (전담 직원 6인) ----------
   이투니님 아바타가 아트리움·아메리칸 커피바·프리토킹 라운지에서 직원과
   마주 보고 커피를 마시며 스몰토크를 주고받는 장면.
   ※ 실제 영어 부스 학습·레벨 테스트 진행은 여기서 건드리지 않는다(연출만).
   lines: ['vip', 대사] 또는 [직원 id, 대사] */
var VIP_SOCIAL = [
  {
    id: 'kazuha-coffee', place: '☕ 아메리칸 커피바', coffee: true, partner: 'tutor',
    vipSpot: [29.2, 23.4], staffSpot: [29.2, 21.7],
    lines: [
      ['vip', 'Kazuha, 커피 한 잔 하고 오늘 부스 가죠!'],
      ['tutor', 'Perfect! 오늘은 “I feel like ~ing”부터 시작해요.'],
      ['vip', '좋아요. 동네 카페에서 “I feel like having something warm.”으로 바로 말할게요.'],
      ['tutor', 'That’s the spirit. 동네 카페·주말 점심 식당·주말 외출 택시에서 그대로 써 먹으면 됩니다.'],
      ['vip', '커피값은 제가 낼게요 ㅎㅎ'],
      ['tutor', 'Deal. 오늘 패턴 두 개만 확실히 가져가요.']
    ]
  },
  {
    id: 'giselle-atrium', place: '🌳 바이오필릭 아트리움', coffee: false, partner: 'concierge',
    vipSpot: [14.6, 10.0], staffSpot: [16.2, 10.0],
    lines: [
      ['vip', '지젤 실장님, 오늘 추천 부스 뭐예요?'],
      ['concierge', '오늘은 ① 레벨 체크 다음에 부스 1번 동네 카페예요. 2027년 새해 첫 주말이라 주말 계획 회화로 골랐어요.'],
      ['vip', '주말에 뭐가 땡긴다거나, 나가기 전에 문 잘 잠그라는 이야기하는 거죠? 주말에 딱이네요.'],
      ['concierge', '네, 주말 점심 식당과 주말 외출 택시 케이스까지 이어집니다.'],
      ['vip', '토요일인데 10분씩만 해도 되죠?'],
      ['concierge', '1단계만 누르시면 나머지는 제가 옆에서 안내할게요.']
    ]
  },
  {
    id: 'yunah-atrium', place: '🌳 바이오필릭 아트리움', coffee: false, partner: 'principal',
    vipSpot: [19.2, 9.4], staffSpot: [17.6, 10.2],
    lines: [
      ['vip', '원장님, 오늘 로드맵에서 B2- 이야기 해 주세요.'],
      ['principal', '물론이죠. 원희 씨 곡선 보니 1점만 더 오르면 B2-예요.'],
      ['vip', '2027년 새해 첫 주말인데, 그 얘기 들으면 자신감 생길 것 같아요.'],
      ['principal', '그럼 이번 주는 동네 카페·주말 점심 식당·주말 외출 택시 케이스로만 갑시다.'],
      ['vip', '좋아요. 무리하지 않고 매일 10분씩 할게요.'],
      ['principal', '그게 제일 빠른 길입니다.']
    ]
  },
  {
    id: 'moka-atrium', place: '🌳 바이오필릭 아트리움', coffee: false, partner: 'scenario',
    vipSpot: [12.6, 10.6], staffSpot: [13.4, 12.0],
    lines: [
      ['vip', '모카 님, 동네 카페 주말 대본 잘 봤어요.'],
      ['scenario', '감사해요! “I feel like having something warm.”을 첫 줄로 넣었어요.'],
      ['vip', '2027년 새해 첫 주말이라 진짜 써먹을 것 같아요 ㅎㅎ'],
      ['scenario', '주말 점심 식당, 주말 외출 택시까지 같은 난이도로 맞춰 뒀습니다.'],
      ['vip', '좋아요, 욕심내지 말고 하루 한 케이스만요.'],
      ['scenario', '그게 제일 오래 남더라고요.']
    ]
  },
  {
    id: 'wonhee-coffee', place: '☕ 아메리칸 커피바', coffee: true, partner: 'analyst',
    vipSpot: [30.4, 22.8], staffSpot: [30.4, 21.2],
    lines: [
      ['vip', '원희 님, 요즘 제 레벨 곡선 어때요?'],
      ['analyst', '최근 6회 평균 74점, 상승폭 +9점입니다. B2-까지 1점이에요.'],
      ['vip', '오, 토요일 주말 첫 커피 맛이 좋아서 그런가요 ㅋㅋ'],
      ['analyst', 'ㅋㅋ 그럼 오늘도 한 잔 더 하시죠. 저는 숫자로 증명할게요.'],
      ['vip', '하고 싶은 기분·당부하기 같은 표현만 매끄러워지면 되죠?'],
      ['analyst', '네, “I feel like ~ing”와 “Make sure to ~”만 잡으면 바로 올라갑니다.']
    ]
  },
  {
    id: 'iroha-coffee', place: '☕ 프리토킹 라운지', coffee: true, partner: 'phone',
    vipSpot: [28.4, 23.4], staffSpot: [28.4, 21.8],
    lines: [
      ['vip', '이로하 님, 오늘 밤 전화 테스트 준비됐죠?'],
      ['phone', '네! 오늘 주제는 2027년 새해 첫 주말 동네 카페·주말 점심 식당·주말 외출 택시예요. 천천히 또박또박 10분이면 돼요.'],
      ['vip', '못 알아들으면 한국어로 풀어 달라고 해도 되죠?'],
      ['phone', '물론이죠. 그 한마디가 오히려 실전에 도움이 돼요.'],
      ['vip', '좋아요. 커피 한 잔 하고 저녁에 통화해요.'],
      ['phone', '9시에 딱 걸게요!']
    ]
  }
];

/* ---------- 지젤 실장의 '오늘의 학습 순서' 3단계 ---------- */
var GUIDE_STEPS = [
  { id: 'test', n: 1, emoji: '📊', title: '오늘의 레벨 체크', short: '레벨 체크', sub: '일일 레벨 테스트 · 3문제 약 3분' },
  { id: 'booth', n: 2, emoji: '🎙️', title: '오늘의 추천 부스 1곳', short: '추천 부스', sub: '워딩 또는 음성 롤플레잉 1회 · 토요일 동네 카페' },
  { id: 'extend', n: 3, emoji: '🗣️', title: '실전 확장', short: '실전 확장', sub: '라운지·직장 스몰토크 케이스 또는 프리토킹 전화' }
];

/* 지젤 실장이 이투니님 옆에서 띄우는 가이드 말풍선 */
var GUIDE_NUDGES = [
  '이투니님, 오늘은 “I feel like having something warm.”부터 가실까요?',
  '오늘 순서는 ① 레벨 체크 ② 동네 카페 부스 1곳이에요. 제가 옆에 있을게요.',
  '부스 들어가실 때 저 불러 주세요. 주말 점심 식당·주말 외출 택시 장면까지 세팅해 둘게요.',
  '2027년 새해 첫 주말이에요. 오늘 패턴 두 개만 입에 붙이면 됩니다.'
];
