/* ============================================================
   TUNNI VIP ENGLISH — 🎬 영상 쉐도잉 시어터 (30분 코스) 데이터
   ------------------------------------------------------------
   · 매일 08:15 자동 업데이트가 이 파일만 고치면 영상·표현을 교체/추가할 수 있다.
   · 영상은 모두 "공식 채널"의 YouTube 영상이며, 아래 세 가지로 검증했다.
       1) oEmbed 200 (제목·채널 확인)
       2) YouTube 임베드 페이지 previewPlayabilityStatus.status === "OK"
          · playableInEmbed === true (프로덕션 origin Referer 기준)
       3) 브라우저에서 YouTube IFrame API onReady + 영상 길이(duration) 확인
   · ★ 정직성 규칙 ★
     이 환경에서는 YouTube 원문 자막(captionTracks)을 내려받을 수 없었다(서버 IP 봇 차단).
     그래서 각 영상의 lines 는 원문 자막을 그대로 옮긴 것이 아니라
     공식 제목·설명(description)을 근거로 이 장면에 어울리는 표현을 교육용으로 정리한
     "핵심 따라 말하기 표현 · 학습 스크립트" 이다.
       - transcript.basis: 'curated'   → 원문 자막 아님(큐레이션 학습 스크립트)
       - transcript.basis: 'verified-description' → 공식 영상 설명에 실제로 수록된 대사(인용)
     각 line 의 t(초)는 원문 자막의 정확한 타임스탬프가 아니라,
     영상에서 그 표현을 연습할 "이동 위치(큐)" 이다. UI에도 ≈ 로 표시한다.
   ------------------------------------------------------------
   스키마:
   VIDEO_THEATER = {
     version, updatedAt, courseTitle,
     steps: [{ n, id, title, short, minutes, subMode('none'|'en'|'both'|'ko'), emoji, desc }],
     videos: [{
       id, slot('입문'|'초급~중급'|'실전 확장'), level('A1–A2'...), emoji,
       title(짧은 제목), titleFull(공식 제목), channel, channelUrl,
       youtubeId, url, durationSec, durationLabel, theme, blurb,
       gradeLevel('A1'|'A2'|'B1'), minWords,
       embed: { oembed: 200, playableInEmbed: true, checkedAt: 'YYYY-MM-DD' },
       transcript: { basis: 'curated', label, note },
       notice: '카드/플레이어에 띄우는 영상별 안내(선택)',
       lines: [{ t(초), en, ko, tip, key(핵심 표현), keys:[채점 키워드], d(구간 길이 초, 선택), src('desc'=공식 설명 인용, 선택) }]
     }]
   }
   ============================================================ */
var VIDEO_THEATER = {
  version: 'v1.1',
  updatedAt: '2026-12-31',
  courseTitle: '30분 코스',
  steps: [
    { n: 1, id: 'watch',  title: '무자막 보기',               short: '무자막',    minutes: 5,  subMode: 'none', emoji: '👀', desc: 'YouTube 자막을 끄고 귀로만 — 표정과 상황으로 전체 흐름을 먼저 잡습니다.' },
    { n: 2, id: 'en',     title: '영어 자막 + 핵심 표현 체크', short: '영어 자막', minutes: 10, subMode: 'en',   emoji: '🔤', desc: 'YouTube 영어 CC(실시간 자막)를 켜고, 아래 연습 카드(⭐)로 핵심 표현을 짚으며 봅니다.' },
    { n: 3, id: 'both',   title: '영+한 이중 자막 확인',      short: '영+한',     minutes: 5,  subMode: 'both', emoji: '🀄', desc: 'YouTube 영어 CC를 보며, 플레이어 아래 연습 큐 바에서 한국어 뜻을 함께 확인합니다.' },
    { n: 4, id: 'shadow', title: '따라 말하기 / 쉐도잉',      short: '쉐도잉',    minutes: 10, subMode: 'both', emoji: '🎤', desc: '연습 카드를 눌러 구간 반복 → 따라 말하고 채점·무기 창고 저장.' }
  ],
  videos: [
    /* ---------- 1. 입문 · Peppa Pig (공식) ---------- */
    {
      id: 'peppa-swim',
      slot: '입문',
      level: 'A1–A2',
      emoji: '🐷',
      title: 'Swimming with Peppa and George',
      titleFull: 'Peppa Pig Minisodes | Swimming with Peppa and George Family Kids Cartoon',
      channel: 'Peppa Pig - Official Channel',
      channelUrl: 'https://www.youtube.com/@PeppaPigOfficial',
      youtubeId: 'hWdLhB2okqA',
      url: 'https://www.youtube.com/watch?v=hWdLhB2okqA',
      durationSec: 313,
      durationLabel: '5:13',
      theme: '수영장 · 물놀이',
      blurb: '짧고 또박또박한 문장. 물놀이 상황에서 매일 쓰는 말을 귀로 익히기 좋아요.',
      gradeLevel: 'A1',
      minWords: 3,
      embed: { oembed: 200, playableInEmbed: true, checkedAt: '2026-12-30' },
      transcript: {
        basis: 'curated',
        label: '핵심 따라 말하기 표현 · 연습 카드 (원문 자막 아님)',
        note: '공식 영상 설명 “Peppa and George have fun swimming together!”와 제목을 바탕으로, 이 물놀이 장면에 어울리는 A1 표현을 교육용으로 정리했습니다. 원문 자막을 그대로 옮긴 것이 아니며, 타임코드(≈)는 연습할 이동 위치입니다. 화면 속 실시간 자막은 YouTube 자체 CC가 맡습니다.'
      },
      notice: '',
      lines: [
        { t: 6,   en: "Let's go swimming!",        ko: '수영하러 가자!',              tip: "Let's + 동사원형 = ~하자",              key: 'go swimming',  keys: ['swimming'],             d: 4.5 },
        { t: 28,  en: 'Look at me!',               ko: '나 좀 봐!',                   tip: 'look at + 사람/사물 = ~를 보다',        key: 'look at',      keys: ['look'],                 d: 3.5 },
        { t: 52,  en: 'I can swim!',               ko: '나 수영할 수 있어!',            tip: 'can + 동사원형 = ~할 수 있다',          key: 'can swim',     keys: ['swim'],                 d: 3.5 },
        { t: 78,  en: 'The water is cold!',        ko: '물이 차가워!',                 tip: '주어 + is + 형용사 = ~은 ~하다',        key: 'cold water',   keys: ['water', 'cold'],        d: 4.5 },
        { t: 104, en: "It's your turn, George.",   ko: '조지, 이제 네 차례야.',          tip: "It's your turn = 네 차례야",           key: 'your turn',    keys: ['turn'],                 d: 4.5 },
        { t: 132, en: 'Are you ready?',            ko: '준비됐어?',                   tip: 'Are you ~? 로 상태 묻기',              key: 'be ready',     keys: ['ready'],                d: 3.5 },
        { t: 160, en: 'Well done!',                ko: '잘했어!',                     tip: '칭찬할 때 쓰는 한마디',                 key: 'well done',    keys: ['well', 'done'],         d: 3.5 },
        { t: 188, en: "Don't splash me!",          ko: '물 튀기지 마!',                tip: "Don't + 동사원형 = ~하지 마",           key: 'splash',       keys: ['splash'],               d: 4.5 },
        { t: 218, en: "Let's do it again!",        ko: '한 번 더 하자!',               tip: 'again = 다시, 한 번 더',               key: 'do it again',  keys: ['again'],                d: 4.5 },
        { t: 256, en: 'That was fun!',             ko: '정말 재미있었어!',              tip: 'That was + 형용사 = 정말 ~했어',        key: 'That was fun', keys: ['fun'],                  d: 4.5 }
      ]
    },

    /* ---------- 2. 초급~중급 · Friends (공식 채널) ---------- */
    {
      id: 'friends-central-perk',
      slot: '초급~중급',
      level: 'B1',
      emoji: '☕',
      title: 'Rachel Quits Central Perk',
      titleFull: 'Rachel Quits Central Perk | Friends',
      channel: 'Friends',
      channelUrl: 'https://www.youtube.com/@Friends',
      youtubeId: '2GMtOEET7Ek',
      url: 'https://www.youtube.com/watch?v=2GMtOEET7Ek',
      durationSec: 130,
      durationLabel: '2:10',
      theme: '카페 알바 · 그만두기 · 근황',
      blurb: '프렌즈 공식 채널의 2분 클립. 카페에서 일을 그만두는 상황의 자연스러운 반말·정중 표현.',
      gradeLevel: 'B1',
      minWords: 5,
      embed: { oembed: 200, playableInEmbed: true, checkedAt: '2026-12-30' },
      transcript: {
        basis: 'curated',
        label: '핵심 따라 말하기 표현 · 연습 카드 (원문 자막 아님)',
        note: '공식 Friends 채널 영상 설명에 실제로 인용된 대사 “I just don’t want to be thirty and still work here.”(시즌 3화 10 ‘The One Where Rachel Quits’)를 포함해, 이 장면에 어울리는 표현을 교육용으로 정리했습니다. 그 밖의 문장은 원문 자막이 아닌 큐레이션 표현이며, 타임코드(≈)는 연습할 이동 위치입니다. 화면 속 실시간 자막은 YouTube 자체 CC가 맡습니다.'
      },
      notice: '',
      lines: [
        { t: 4,   en: "I just don't want to be thirty and still work here.", ko: '서른이 돼서도 여기서 계속 일하고 싶진 않아.', tip: "don't want to + 동사원형",           key: 'still work here',         keys: ['thirty', 'work'],         d: 6,   src: 'desc' },
        { t: 17,  en: "I'm quitting.",             ko: '나 그만둘 거야.',                   tip: "be + -ing 로 가까운 결심 말하기",         key: 'be quitting',             keys: ['quitting'],               d: 3.5 },
        { t: 27,  en: "I've decided to quit.",     ko: '그만두기로 했어.',                  tip: 'decide to + 동사원형 = ~하기로 정하다',    key: 'decide to quit',          keys: ['decided', 'quit'],        d: 4 },
        { t: 40,  en: 'Could I get a coffee, please?', ko: '커피 한 잔 주시겠어요?',        tip: 'Could I get ~? = 정중한 주문',           key: 'Could I get ~?',          keys: ['coffee'],                 d: 4.5 },
        { t: 54,  en: "What's going on?",          ko: '무슨 일이야?',                      tip: "What's going on? = 무슨 일이야?",        key: "What's going on?",        keys: ['going', 'on'],            d: 3.5 },
        { t: 66,  en: 'I need a fresh start.',     ko: '새로운 시작이 필요해.',              tip: 'a fresh start = 새로운 출발',             key: 'a fresh start',           keys: ['fresh', 'start'],         d: 4 },
        { t: 80,  en: 'Are you serious?',          ko: '진심이야?',                        tip: 'Are you serious? = 진심이야?',           key: 'Are you serious?',        keys: ['serious'],                d: 3.5 },
        { t: 93,  en: "It's been great working with you.", ko: '함께 일해서 정말 좋았어.',      tip: "It's been great + -ing = ~해서 좋았어",   key: "It's been great working", keys: ['great', 'working'],       d: 5 },
        { t: 109, en: 'Good luck with your new job.', ko: '새 일자리 행운을 빌어.',         tip: 'Good luck with + 명사 = ~에 행운을',      key: 'Good luck with',          keys: ['luck', 'job'],            d: 5 },
        { t: 121, en: "I'll see you around.",      ko: '또 보자.',                         tip: "I'll see you around = 또 보자",          key: 'see you around',          keys: ['see', 'around'],          d: 4 }
      ]
    },

    /* ---------- 3. 실전 확장 · Easy English (실제 거리 인터뷰) ---------- */
    {
      id: 'easy-english-today',
      slot: '실전 확장',
      level: 'A2–B1',
      emoji: '🎧',
      title: 'What are you doing today?',
      titleFull: 'Easy English 8 - What are you doing today?',
      channel: 'Easy Languages',
      channelUrl: 'https://www.youtube.com/@easylanguages',
      youtubeId: 'G2xWg2ckKHI',
      url: 'https://www.youtube.com/watch?v=G2xWg2ckKHI',
      durationSec: 214,
      durationLabel: '3:34',
      theme: '길거리 인터뷰 · 오늘의 계획',
      blurb: '영국 요크 거리에서 실제 사람들에게 “오늘 뭐 해요?”를 묻는 진짜 회화. 억양·속도를 귀로 익힙니다.',
      gradeLevel: 'A2',
      minWords: 4,
      embed: { oembed: 200, playableInEmbed: true, checkedAt: '2026-12-30' },
      transcript: {
        basis: 'curated',
        label: '핵심 따라 말하기 표현 · 연습 카드 (원문 자막 아님)',
        note: '공식 영상 설명 “Ben and students of Friedensschule Münster find out what people in York are about to do today!”를 바탕으로, 길거리 인터뷰에서 가장 자주 나오는 ‘오늘의 계획’ 표현을 교육용으로 정리했습니다. 원문 자막이 아닌 큐레이션 표현이며, 타임코드(≈)는 연습할 이동 위치입니다. 화면 속 실시간 자막은 YouTube 자체 CC가 맡습니다.'
      },
      notice: 'ℹ️ 이 영상은 원본에 영어·현지어 자막이 영상 안에 들어 있어요(YouTube CC와 별개). 무자막 단계에서도 원본 자막이 보일 수 있습니다.',
      lines: [
        { t: 5,   en: 'What are you doing today?',              ko: '오늘 뭐 해요?',                  tip: 'be + -ing 로 오늘의 계획 묻기',            key: 'What are you doing today?', keys: ['doing', 'today'],        d: 4.5 },
        { t: 20,  en: "I'm going to work.",                     ko: '일하러 가요.',                    tip: 'be going to + 장소/동사',                key: "I'm going to",             keys: ['going', 'work'],         d: 4 },
        { t: 34,  en: "I'm meeting some friends.",              ko: '친구들을 만나요.',                 tip: 'meet friends = 친구를 만나다',            key: 'meet friends',             keys: ['meeting', 'friends'],    d: 4.5 },
        { t: 50,  en: "I'm going shopping.",                    ko: '쇼핑하러 가요.',                   tip: 'go + -ing (go shopping)',                key: 'go shopping',              keys: ['shopping'],              d: 4 },
        { t: 66,  en: 'Nothing much, just relaxing.',           ko: '별거 없어요, 그냥 쉬어요.',           tip: 'Nothing much = 별거 없어요',              key: 'Nothing much',             keys: ['nothing', 'relaxing'],   d: 4.5 },
        { t: 84,  en: "I'm not sure yet.",                      ko: '아직 잘 모르겠어요.',               tip: 'not ~ yet = 아직 ~하지 않다',             key: 'not sure yet',             keys: ['sure', 'yet'],           d: 4 },
        { t: 100, en: 'What about you?',                        ko: '당신은요?',                       tip: 'What about you? = 너는?',                key: 'What about you?',          keys: ['about', 'you'],          d: 3.5 },
        { t: 118, en: 'That sounds fun!',                       ko: '재밌겠네요!',                     tip: 'That sounds + 형용사 = ~인 것 같아',       key: 'That sounds fun',          keys: ['sounds', 'fun'],         d: 4 },
        { t: 140, en: "I'm going to have lunch with my family.", ko: '가족과 점심을 먹을 거예요.',         tip: 'have lunch with + 사람',                  key: 'have lunch with',          keys: ['lunch', 'family'],       d: 5 },
        { t: 172, en: 'Have a nice day!',                       ko: '좋은 하루 보내세요!',              tip: 'Have a nice day! = 좋은 하루 보내',       key: 'Have a nice day',          keys: ['nice', 'day'],           d: 4 }
      ]
    }
  ]
};
