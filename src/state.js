/* ============================================================
   TUNNI VIP ENGLISH — state, rotation, tutor engine
   ============================================================ */
var TVS = (function () {
  var KEY = 'tve_state_v2';
  var EPOCH = new Date(2026, 10, 30); /* 2026-11-30 = Day 1 */

  function dstr(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function seed() {
    return {
      v: 2,
      plan: 'PLATINUM',
      creditsUsed: 12, creditsTotal: 40,
      streak: 6, lastActive: '2026-11-29',
      cefr: 'B1+', score: 72,
      tests: [
        { d: '2026-11-24', score: 64, tag: 'daily' },
        { d: '2026-11-25', score: 66, tag: 'food' },
        { d: '2026-11-26', score: 69, tag: 'travel' },
        { d: '2026-11-27', score: 67, tag: 'realestate' },
        { d: '2026-11-28', score: 73, tag: 'sapporo' },
        { d: '2026-11-29', score: 72, tag: 'travel' }
      ],
      weak: ['전치사 for / at 구분', 'Could I ~? 정중한 요청', '숫자·시간 말하기'],
      weights: { sapporo: 1.2, food: 1.05 },
      feedback: [
        {
          d: '2026-11-27',
          focus: ['sapporo', 'food'],
          note: '12월 삿포로 여행 전에 식당·호텔 상황을 집중하고 싶어요.',
          reaction: '삿포로 여행 · 식당 비중 상향 반영 완료 (+20%p)',
          booths: ['airport', 'restaurant', 'hotel']
        }
      ],
      dayShift: 0,
      sessions: 41, msgCount: 268, xp: 1840,
      lastBoothDay: null,
      completedTestDate: null,
      /* 오늘의 학습 순서(지젤 가이드) 3단계 완료 기록 — 날짜만 저장 */
      practice: { word: null, call: null, free: null, phone: null },
      curriculum: { version: 'v1.0', applied: [], updatedAt: '2026-11-26' },
      pendingProposal: null,
      placement: null,
      allHands: null,
      /* 🎬 영상 쉐도잉 시어터 — 선택 영상·코스 단계·자막모드·속도·반복·무기 창고 저장·오늘 진행 */
      theater: {
        videoId: null, step: 0, subMode: 'both', rate: 1, loop: false,
        saved: [], progress: null
      },
      lastReaction: { text: '삿포로 여행 · 식당 비중 상향 반영 완료 (+20%p)', at: '2026-11-27', by: '윤아 원장' }
    };
  }

  var S;
  try {
    var raw = localStorage.getItem(KEY);
    S = raw ? JSON.parse(raw) : seed();
  } catch (e) { S = seed(); }
  if (!S || !S.tests) S = seed();
  if (!S.curriculum) S.curriculum = { version: 'v1.0', applied: [], updatedAt: '2026-11-26' };
  if (S.pendingProposal === undefined) S.pendingProposal = null;
  if (!S.practice) S.practice = { word: null, call: null, free: null, phone: null };
  /* 🎬 시어터 상태 마이그레이션 (기존 사용자 localStorage에도 자동 추가) */
  /* 기본 자막 모드는 'both'(영+한) — 열자마자 자막이 보이게. 저장값이 이상하면 'both' 로 보정하고,
     'none'(무자막)은 사용자가 직접 고른 세션 안에서만 유효하다(여는 순간엔 openTheater 가 다시 'both' 로 켠다). */
  if (!S.theater) S.theater = { videoId: null, step: 0, subMode: 'both', rate: 1, loop: false, saved: [], progress: null };
  if (!S.theater.saved) S.theater.saved = [];
  if (S.theater.progress === undefined) S.theater.progress = null;
  if (typeof S.theater.step !== 'number') S.theater.step = 0;
  if (['none', 'en', 'both', 'ko'].indexOf(S.theater.subMode) < 0) S.theater.subMode = 'both';
  if (!S.theater.rate) S.theater.rate = 1;
  if (typeof S.theater.loop !== 'boolean') S.theater.loop = false;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  }
  save();

  /* ---------------- date & rotation ---------------- */
  function today() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function activeDate() {
    var d = today();
    d.setDate(d.getDate() + (S.dayShift || 0));
    return d;
  }
  function dayNo() {
    return Math.round((activeDate() - EPOCH) / 86400000);
  }
  function weightOf(sc) {
    var w = S.weights || {};
    return Math.max(w[sc.group] || 0, w[sc.tag] || 0, 1);
  }
  function topFocus() {
    var w = S.weights || {}, best = null, bv = 1;
    Object.keys(w).forEach(function (k) { if (w[k] > bv) { bv = w[k]; best = k; } });
    return best;
  }
  function focusMeta(id) {
    for (var i = 0; i < FOCUS_OPTIONS.length; i++) if (FOCUS_OPTIONS[i].id === id) return FOCUS_OPTIONS[i];
    return null;
  }

  function pickFor(day) {
    var n = SCENARIOS.length, start = ((day * 3) % n + n) % n;
    return [SCENARIOS[start], SCENARIOS[(start + 1) % n], SCENARIOS[(start + 2) % n]];
  }

  /* ---------------- 삿포로 여행 실전 모드 ----------------
     2026-12-25~29 여행. 출발 2주 전(12/11)부터는 첫 화면 추천 부스에
     입국심사·호텔·이자카야 같은 현지 실전 케이스를 최소 2곳 배치한다. */
  function tripInfo() {
    var t = today();
    function parse(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    var s = parse(TRIP_START), e = parse(TRIP_END);
    var toStart = Math.round((s - t) / 86400000);
    var toEnd = Math.round((e - t) / 86400000);
    return {
      start: TRIP_START, end: TRIP_END, toStart: toStart, toEnd: toEnd,
      active: toStart <= 14 && toEnd >= 0,
      label: toStart > 0 ? 'D-' + toStart : toStart === 0 ? 'D-DAY' : (toEnd >= 0 ? '여행 중' : '여행 완료'),
      city: (typeof TRIP !== 'undefined' && TRIP.city) || '삿포로',
      cases: (typeof TRIP !== 'undefined' && TRIP.cases) || ['immigration', 'hotel', 'izakaya']
    };
  }
  var TRIP_START = '2026-12-25', TRIP_END = '2026-12-29';

  /* 오늘 날짜에 지정 부스가 있으면(DAILY.plan) 그 3곳을 쓴다. 없으면 날짜 로테이션. */
  function plannedBooths() {
    var d = dstr(activeDate());
    if (typeof DAILY === 'undefined' || !DAILY.plan) return null;
    var p = DAILY.plan[d];
    if (!p || !p.booths) return null;
    var out = [];
    p.booths.forEach(function (id) {
      var s = scenarioById(id);
      if (s && out.indexOf(s) < 0) out.push(s);
    });
    return out.length ? out : null;
  }

  /* returns [{ booth, scenario, rec, trip }] */
  function getBooths() {
    var day = dayNo();
    var planned = plannedBooths();
    var picks = (planned || pickFor(day)).slice();
    while (picks.length < BOOTHS.length) picks.push(pickFor(day)[picks.length]);
    var tag = topFocus();
    var recId = null;
    if (tag) {
      var inPicks = picks.filter(function (p) { return p.group === tag || p.tag === tag; });
      if (inPicks.length) {
        recId = inPicks[0].id;
      } else if (!planned) {
        /* swap the lowest-weight pick with a focused scenario */
        var cand = null;
        for (var i = 0; i < SCENARIOS.length; i++) {
          var s = SCENARIOS[i];
          if ((s.group === tag || s.tag === tag) && picks.indexOf(s) < 0) { cand = s; break; }
        }
        if (cand) {
          var li = 0, lw = 9;
          picks.forEach(function (p, idx) { var w = weightOf(p); if (w < lw) { lw = w; li = idx; } });
          picks[li] = cand; recId = cand.id;
        }
      }
    }
    /* 오늘 지정 부스(DAILY.plan)가 있으면 그 3곳을 그대로 두고, 관심 가중치가 하나도 안 맞으면 첫 부스를 원장 추천으로 */
    if (planned && !recId) recId = picks[0].id;

    /* 여행 전 2주: 현지 실전 케이스 최소 2곳 보장 + 여행 케이스에 배지 */
    var trip = tripInfo(), tripIds = {};
    if (trip.active) {
      var order = [], k = Math.abs(day) % trip.cases.length;
      for (var ci = 0; ci < trip.cases.length; ci++) order.push(trip.cases[(k + ci) % trip.cases.length]);
      var have = picks.filter(function (p) { return p.group === 'sapporo'; }).length;
      for (var oi = 0; oi < order.length && have < 2; oi++) {
        var c2 = scenarioById(order[oi]);
        if (!c2 || picks.indexOf(c2) >= 0) continue;
        var li2 = -1, lw2 = 99;
        picks.forEach(function (p, idx) {
          if (p.group === 'sapporo') return;
          var w2 = weightOf(p);
          if (w2 < lw2) { lw2 = w2; li2 = idx; }
        });
        if (li2 < 0) break;
        picks[li2] = c2; have++;
      }
      picks.forEach(function (p) { if (p.group === 'sapporo') tripIds[p.id] = 1; });
      /* 원장 추천이 교체로 사라졌으면 여행 케이스를 추천으로 */
      if (recId && !picks.some(function (p) { return p.id === recId; })) recId = null;
      if (!recId) {
        var firstTrip = picks.filter(function (p) { return tripIds[p.id]; })[0];
        if (firstTrip) recId = firstTrip.id;
      }
    }

    return BOOTHS.map(function (b, i) {
      return { booth: b, scenario: picks[i], rec: picks[i].id === recId, day: day, trip: !!tripIds[picks[i].id] };
    });
  }

  function scenarioById(id) {
    for (var i = 0; i < SCENARIOS.length; i++) if (SCENARIOS[i].id === id) return SCENARIOS[i];
    return null;
  }
  function dateLabel(d) {
    var dd = d || activeDate();
    var w = ['일', '월', '화', '수', '목', '금', '토'][dd.getDay()];
    return (dd.getMonth() + 1) + '월 ' + dd.getDate() + '일 (' + w + ')';
  }

  /* ---------------- level ---------------- */
  function cefrOf(score) {
    if (score >= 90) return 'B2+';
    if (score >= 82) return 'B2';
    if (score >= 74) return 'B1+';
    if (score >= 62) return 'B1';
    if (score >= 50) return 'A2+';
    return 'A2';
  }
  function latestTest() { return S.tests.length ? S.tests[S.tests.length - 1] : null; }

  function addTest(score, tag) {
    var d = dstr(today());
    var ex = null;
    S.tests.forEach(function (t) { if (t.d === d) ex = t; });
    if (ex) { ex.score = score; ex.tag = tag || ex.tag; }
    else S.tests.push({ d: d, score: score, tag: tag || 'travel' });
    S.score = score; S.cefr = cefrOf(score);
    S.completedTestDate = d;
    S.xp += 40;
    touch();
    save();
  }

  /* ---------------- weekly summary ---------------- */
  function weekSummary() {
    var tests = S.tests.slice(-6);
    var days = {}, sum = 0, byTag = {};
    tests.forEach(function (t) {
      days[t.d] = 1; sum += t.score;
      byTag[t.tag] = byTag[t.tag] || { n: 0, s: 0 };
      byTag[t.tag].n++; byTag[t.tag].s += t.score;
    });
    var avg = tests.length ? Math.round(sum / tests.length) : 0;
    var tagNames = { sapporo: '삿포로 여행', travel: '여행·공항', food: '식당·카페', daily: '일상 회화', realestate: '부동산', business: '비즈니스' };
    var ordered = Object.keys(byTag).map(function (k) { return { k: k, a: byTag[k].s / byTag[k].n }; }).sort(function (a, b) { return b.a - a.a; });
    var strong = ordered.slice(0, 2).map(function (o) { return tagNames[o.k] || o.k; });
    var weak = ordered.slice(-1).map(function (o) { return tagNames[o.k] || o.k; });
    return {
      days: Object.keys(days).length,
      avg: avg,
      delta: tests.length > 1 ? (tests[tests.length - 1].score - tests[0].score) : 0,
      strong: strong,
      weak: weak.length ? weak : ['비즈니스 표현'],
      weakPoints: S.weak.slice(0, 3),
      totalSessions: S.sessions,
      cefr: S.cefr
    };
  }

  /* ---------------- weekly feedback ---------------- */
  function saveFeedback(focusIds, note) {
    var w = {};
    var names = [];
    focusIds.forEach(function (id) {
      var f = focusMeta(id); if (!f) return;
      w[f.tag] = Math.max(w[f.tag] || 1, f.boost);
      names.push(f.label);
    });
    if (!Object.keys(w).length) return null;
    S.weights = w;
    var pct = Math.round((Math.max.apply(null, Object.keys(w).map(function (k) { return w[k]; })) - 1) * 100);
    var reaction = names.slice(0, 2).join(' · ') + ' 비중 상향 반영 완료 (+' + pct + '%p)';
    var entry = { d: dstr(today()), focus: focusIds.slice(), note: note || '', reaction: reaction, booths: getBooths().map(function (b) { return b.scenario.id; }) };
    S.feedback.push(entry);
    S.lastReaction = { text: reaction, at: dstr(today()), by: '윤아 원장' };
    S.consultBooked = true;
    touch(); save();
    return entry;
  }

  /* ---------------- 커리큘럼 업그레이드 제안 (수시 · 원장실 결재) ---------------- */
  var TAG_NAMES = { sapporo: '삿포로 여행', travel: '여행·공항', food: '식당·카페', daily: '일상 회화', realestate: '부동산', business: '비즈니스', phone: '전화 영어' };
  function curVersion() { return (S.curriculum && S.curriculum.version) || 'v1.0'; }
  function bumpVersion(v) {
    var m = /^v(\d+)\.(\d+)$/.exec(v || 'v1.0');
    return 'v' + (m ? m[1] : 1) + '.' + ((m ? +m[2] : 0) + 1);
  }
  function makeProposal(reason) {
    var w = weekSummary();
    var latest = latestTest();
    var weak0 = (S.weak && S.weak[0]) || '전치사 구분';
    var latestTag = latest ? (TAG_NAMES[latest.tag] || latest.tag) : '여행';
    var ver = bumpVersion(curVersion());
    var summary = '오늘은 2027년 새해 첫 주말 토요일입니다. ' + weak0 + '은 좋아졌고, 이제 하고 싶은 기분을 말하는 표현(I feel like ~ing)과 꼭 챙기라고 당부하는 표현(Make sure to ~)이 남았습니다. 지난 테스트(' + latestTag + ') 흐름과 이투니님 관심사(여행·부동산)를 함께 반영했습니다.';
    var discussion = [
      ['analyst', '최근 6회 평균 ' + w.avg + '점, 상승폭 ' + (w.delta >= 0 ? '+' : '') + w.delta + '점입니다. ' + weak0 + ' 쪽이 확실히 좋아졌어요.'],
      ['tutor', '오늘 아침 패턴 두 개 — 하고 싶은 기분(I feel like ~ing)과 꼭 챙기라는 당부(Make sure to ~) — 를 오늘 부스에서 바로 확인하죠.'],
      ['scenario', '동네 카페·주말 점심 식당·주말 외출 택시 케이스를 오늘 부스에 넣었습니다. 2027년 새해 첫 주말이라 주말 일상 회화로 골랐어요.'],
      ['concierge', '토요일 아침은 15분이 한계니, 부스 1곳과 전화 1회로 묶어 제가 안내하겠습니다.'],
      ['principal', '두 안으로 정리해 이투니님께 올립니다. 선택과 결재는 이투니님이 하십니다.']
    ];
    var options = [
      { id: 'A', emoji: '🎯', name: '주말 일상·기분 표현 집중 업그레이드', short: '주말 일상 회화 집중',
        desc: '2027년 새해 첫 주말. 동네 카페·주말 점심 식당·주말 외출 택시 케이스를 부스에 배치하고, 하고 싶은 기분(I feel like ~ing)·꼭 챙기라는 당부(Make sure to ~) 표현을 계속 꺼내 씁니다.',
        weights: { daily: 1.9, food: 1.6, travel: 1.45 },
        focus: ['☕ 일상 회화', '🍽️ 식당·이자카야', '🛫 공항·라운지'],
        effect: '부스 추천이 주말 일상·식당·이동 중심으로 바뀝니다 (가중치 1.9)' },
      { id: 'B', emoji: '💼', name: '비즈니스·부동산 심화 업그레이드', short: '비즈니스·부동산 심화',
        desc: '미팅 스몰토크와 부동산 상담(B2) 케이스로 난이도를 끌어올려 B2 진입을 앞당깁니다.',
        weights: { business: 1.75, realestate: 1.7, daily: 1.25 },
        focus: ['💼 비즈니스 미팅', '🏠 부동산 상담'],
        effect: '부스 추천이 비즈니스·부동산 중심으로 바뀝니다 (가중치 1.75)' }
    ];
    return { id: 'p' + new Date().getTime(), ver: ver, from: curVersion(), at: dstr(today()), reason: reason || 'office',
      summary: summary, discussion: discussion, options: options, avg: w.avg, delta: w.delta, weak: weak0 };
  }
  function queueProposal(reason) {
    if (S.pendingProposal) return S.pendingProposal;
    S.pendingProposal = makeProposal(reason);
    save();
    return S.pendingProposal;
  }
  function applyProposal(optionId) {
    var p = S.pendingProposal; if (!p) return null;
    var opt = null;
    for (var i = 0; i < p.options.length; i++) if (p.options[i].id === optionId) opt = p.options[i];
    if (!opt) return null;
    var w = {};
    Object.keys(opt.weights).forEach(function (k) { w[k] = opt.weights[k]; });
    S.weights = w;
    S.curriculum.version = p.ver;
    S.curriculum.updatedAt = dstr(today());
    S.curriculum.applied = (S.curriculum.applied || []).concat([{ ver: p.ver, option: opt.id, name: opt.name, at: dstr(today()), reason: p.reason }]);
    S.lastReaction = { text: '커리큘럼 ' + p.ver + ' 적용 · ' + opt.short, at: dstr(today()), by: '윤아 원장' };
    S.pendingProposal = null;
    touch(); save();
    return { ver: p.ver, option: opt, from: p.from };
  }

  function touch() {
    var d = dstr(today());
    if (S.lastActive !== d) {
      var prev = new Date(S.lastActive);
      var diff = Math.round((today() - prev) / 86400000);
      S.streak = diff === 1 ? (S.streak || 0) + 1 : 1;
      S.lastActive = d;
    }
  }

  /* ============================================================
     엄격 채점 엔진 (문법 · 어휘 · 문맥 · 유창성 4축)
     - 무의미한 단답 · 동문서답 · 문법 오류 → 20~55점대
     - 틀리지 않은 평범한 문장            → 60~75점대
     - 문법·어휘·맥락이 모두 좋은 문장    → 85~95점대
     감점 사유와 교정 문장을 함께 돌려준다.
     ============================================================ */
  var STOPW = {};
  ('a an the i you he she it we they me my your his her its our their this that these those and or but so to of in on at for with from ' +
    'is am are was were be been being do does did have has had will would can could should may might must not no yes ok okay ' +
    'just very really about like as if then than there here what who when where why how all some any more most much many ' +
    'one two three please well oh um uh er hmm').split(' ').forEach(function (w) { STOPW[w] = 1; });

  var BASE_VERBS = ('go come eat see meet buy take visit arrive leave start finish have do get make say tell think feel find know ' +
    'give send book check stay fly drink sleep pay watch play work wait call ask look want need try study walk talk help ' +
    'open change rent move show bring catch forget enjoy speak agree cost live').split(' ');
  var PAST = { go: 'went', come: 'came', eat: 'ate', see: 'saw', meet: 'met', buy: 'bought', take: 'took', visit: 'visited',
    arrive: 'arrived', leave: 'left', start: 'started', finish: 'finished', have: 'had', do: 'did', get: 'got', make: 'made',
    say: 'said', tell: 'told', think: 'thought', feel: 'felt', find: 'found', know: 'knew', give: 'gave', send: 'sent',
    book: 'booked', check: 'checked', stay: 'stayed', fly: 'flew', drink: 'drank', sleep: 'slept', pay: 'paid',
    watch: 'watched', play: 'played', work: 'worked', wait: 'waited', call: 'called', ask: 'asked', look: 'looked',
    want: 'wanted', need: 'needed', try: 'tried', study: 'studied', walk: 'walked', talk: 'talked', help: 'helped',
    open: 'opened', change: 'changed', rent: 'rented', move: 'moved', show: 'showed', bring: 'brought', catch: 'caught',
    forget: 'forgot', enjoy: 'enjoyed', speak: 'spoke', agree: 'agreed', cost: 'cost', live: 'lived' };
  var BASE_OF = {};
  Object.keys(PAST).forEach(function (k) { BASE_OF[PAST[k]] = k; });
  var VB = BASE_VERBS.join('|');
  var PASTV = Object.keys(BASE_OF).join('|');
  var TENSE_W = '(?:yesterday|last\\s+(?:night|week|month|year|summer|winter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|' +
    'this\\s+(?:morning|afternoon|evening)|\\d+\\s+(?:days?|hours?|weeks?)\\s+ago|a\\s+(?:day|week|month|year)\\s+ago)';
  var MODALS = "did|does|do|didn't|doesn't|don't|can|could|will|would|should|must|may";

  function pastOf(v) { var l = String(v).toLowerCase(); return PAST[l] || (l + 'ed'); }
  function thirdOf(v) {
    var l = String(v).toLowerCase();
    if (l === 'have') return 'has';
    if (l === 'do') return 'does';
    if (l === 'go') return 'goes';
    if (/(s|sh|ch|x|o)$/.test(l)) return l + 'es';
    if (/[^aeiou]y$/.test(l)) return l.slice(0, -1) + 'ies';
    return l + 's';
  }

  /* 각 규칙: tag(감점 항목) kind(문법/표현/표기) w(감점 폭) re(판별) msg(이유) fix(교정) */
  var GRAMMAR = [
    { tag: '시제(과거형)', kind: '문법', w: 16,
      re: new RegExp('\\b(i|we|you|they|he|she)\\s+(' + VB + ')\\s+(' + TENSE_W + ')\\b', 'gi'),
      msg: '과거 시점 표현(yesterday 등)이 있는데 동사가 현재형입니다. go → went처럼 과거형을 써야 합니다.',
      fix: function (s, re) { return s.replace(re, function (all, subj, v, tm) { return subj + ' ' + pastOf(v) + ' ' + tm; }); } },
    { tag: '시제(과거형)', kind: '문법', w: 16,
      re: new RegExp('\\b(' + TENSE_W + ')\\s*,?\\s*(i|we|you|they|he|she)\\s+(' + VB + ')\\b', 'gi'),
      msg: '과거 시점 다음의 동사가 현재형입니다. 과거형으로 바꿔야 문장이 맞습니다.',
      fix: function (s, re) { return s.replace(re, function (all, tm, subj, v) { return tm + ', ' + subj + ' ' + pastOf(v); }); } },
    { tag: '주어-동사 일치', kind: '문법', w: 14,
      re: /\b(he|she|it)\s+(go|come|have|do|say|like|want|need|take|make|get|think|know|eat|live|work|look|feel|watch|study|play|try)\b/gi,
      msg: '3인칭 단수 주어(he/she/it) 뒤에는 동사에 -s/-es를 붙입니다. (he goes, she has)',
      fix: function (s, re) { return s.replace(re, function (all, subj, v) { return subj + ' ' + thirdOf(v); }); } },
    { tag: 'be동사 + 동사원형', kind: '문법', w: 14,
      re: new RegExp('\\b(i|we|you|they|he|she)\\s+(am|is|are)\\s+(' + VB + ')\\b', 'gi'),
      msg: 'be동사 뒤에는 동사원형을 쓰지 않습니다. I am go ✗ → I am going / I go ○',
      fix: function (s, re) { return s.replace(re, function (all, subj, be, v) { return subj + ' ' + v; }); } },
    { tag: '주어-동사 일치', kind: '문법', w: 14,
      re: /\b(i)\s+(are|is)\b|\b(you|we|they)\s+(is|am)\b|\b(he|she|it)\s+(are|am)\b/gi,
      msg: '주어와 be동사가 맞지 않습니다. I am / you are / he is 로 맞춰 주세요.',
      fix: function (s, re) {
        return s.replace(re, function (all, i1, b1, s2, b2, s3, b3) {
          if (i1) return i1 + ' am';
          if (s2) return s2 + ' are';
          return s3 + ' is';
        });
      } },
    { tag: '조동사 뒤 동사형', kind: '문법', w: 14,
      re: new RegExp('\\b(' + MODALS + ')\\s+(' + PASTV + ')\\b', 'gi'),
      msg: '조동사(did/can/will 등) 뒤에는 동사원형이 옵니다. did went ✗ → did go ○',
      fix: function (s, re) { return s.replace(re, function (all, m, v) { return m + ' ' + (BASE_OF[v.toLowerCase()] || v); }); } },
    { tag: '조동사 중복', kind: '문법', w: 12,
      re: /\b(can|could|will|would|should|must|may)\s+(can|could|will|would|should|must|may)\b/gi,
      msg: '조동사를 두 번 쓰지 않습니다. can will ✗ → will ○',
      fix: function (s, re) { return s.replace(re, function (all, a, b) { return b; }); } },
    { tag: '의문문 어순', kind: '문법', w: 14,
      re: /\bhow much (is|are) (it|this|that) cost\b/gi,
      msg: '가격을 물을 때는 how much does it cost가 맞습니다. (is/are + cost ✗)',
      fix: function (s, re) { return s.replace(re, 'how much does it cost'); } },
    { tag: '의문문 어순', kind: '문법', w: 14,
      re: /^(what|where|when|why|how)\s+(i|we|you|they|he|she)\s+(can|could|should|will|would|do|does|is|are)\b/i,
      msg: '의문문은 의문사 + 조동사 + 주어 순서입니다. Where I can ✗ → Where can I ○',
      fix: function (s, re) {
        return s.replace(re, function (all, wh, subj, aux) { return wh + ' ' + aux + ' ' + subj; });
      } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\b(go|goes|went|going)\s+((?:yesterday|today|tomorrow|last\s+\w+|this\s+\w+))\s+(school|work|hospital|station|airport|hotel|store|market|office)\b/gi,
      msg: '장소 앞에는 to가 필요합니다. go school ✗ → go to school ○',
      fix: function (s, re) { return s.replace(re, '$1 to $3 $2'); } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\bgo (school|hospital|market|store|airport|hotel|station|office)\b/gi,
      msg: '장소로 “가다”는 go to + 장소입니다. go school ✗ → go to school ○',
      fix: function (s, re) { return s.replace(re, 'go to $1'); } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\bgo to (there|here|home)\b/gi,
      msg: 'there/here/home 앞에는 to를 쓰지 않습니다. go to there ✗ → go there ○',
      fix: function (s, re) { return s.replace(re, 'go $1'); } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\barrive to\b/gi, msg: 'arrive는 arrive at(장소) / arrive in(도시)로 씁니다.',
      fix: function (s, re) { return s.replace(re, 'arrive at'); } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\bin (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
      msg: '요일 앞에는 on을 씁니다. in Monday ✗ → on Monday ○',
      fix: function (s, re) { return s.replace(re, 'on $1'); } },
    { tag: '전치사', kind: '문법', w: 12,
      re: /\bat (the )?(morning|afternoon|evening)\b/gi,
      msg: '아침·오후·저녁은 in the morning / in the afternoon입니다.',
      fix: function (s, re) { return s.replace(re, 'in the $2'); } },
    { tag: '전치사', kind: '문법', w: 10,
      re: /\blisten (music|the radio)\b/gi, msg: 'listen 뒤에는 to가 필요합니다. listen to music ○',
      fix: function (s, re) { return s.replace(re, 'listen to $1'); } },
    { tag: '전치사', kind: '문법', w: 10,
      re: /\bwait (me|a minute|a moment)\b/gi, msg: 'wait는 wait for + 사람/시간입니다.',
      fix: function (s, re) { return s.replace(re, 'wait for $1'); } },
    { tag: '전치사', kind: '문법', w: 10,
      re: /\bdepends? of\b/gi, msg: 'depend는 depend on입니다.',
      fix: function (s, re) { return s.replace(re, 'depend on'); } },
    { tag: '부정문', kind: '문법', w: 14,
      re: /\b(i|we|you|they|he|she)\s+no\s+(like|want|need|have|know|go|think|understand|speak|eat|drink)\b/gi,
      msg: '동사 부정은 do/does + not입니다. I no like ✗ → I don’t like ○',
      fix: function (s, re) {
        return s.replace(re, function (all, subj, v) {
          var aux = (subj.toLowerCase() === 'he' || subj.toLowerCase() === 'she') ? 'doesn’t' : 'don’t';
          return subj + ' ' + aux + ' ' + v;
        });
      } },
    { tag: '관사', kind: '문법', w: 10,
      re: /\b(i want|i need|i’d like|i'd like|i would like|can i get|could i get|give me)\s+(book|table|room|ticket|seat|menu|taxi|key|bag|card|phone)\b/gi,
      msg: '셀 수 있는 단수 명사 앞에는 a/an/the가 필요합니다. I want book ✗ → I want a book ○',
      fix: function (s, re) { return s.replace(re, '$1 a $2'); } },
    { tag: '복수형', kind: '문법', w: 10,
      re: /\b(informations|advices|furnitures|luggages|equipments|staffs)\b/gi,
      msg: 'information/advice/furniture/luggage는 셀 수 없는 명사라 -s를 붙이지 않습니다.',
      fix: function (s, re) { return s.replace(re, function (all, w) { return w.slice(0, -1); }); } },
    { tag: '비교급', kind: '문법', w: 10,
      re: /\b(more|most)\s+(better|worse|bigger|easier|faster|cheaper|higher)\b/gi,
      msg: '이미 비교급·최상급인 형용사에 more/most를 겹쳐 쓰지 않습니다. more better ✗ → better ○',
      fix: function (s, re) { return s.replace(re, '$2'); } },
    { tag: '동사 용법', kind: '문법', w: 10,
      re: /\bdiscuss about\b/gi, msg: 'discuss는 타동사라 about이 필요 없습니다.',
      fix: function (s, re) { return s.replace(re, 'discuss'); } },
    { tag: '동사 용법', kind: '문법', w: 10,
      re: /\bexplain me\b/gi, msg: 'explain은 explain something to someone 형태입니다.',
      fix: function (s, re) { return s.replace(re, 'explain to me'); } },
    { tag: '동사 용법', kind: '문법', w: 10,
      re: /\bi have went\b/gi, msg: '현재완료는 have + p.p.입니다. have went ✗ → have gone ○',
      fix: function (s, re) { return s.replace(re, 'I have gone'); } },
    { tag: '동사 용법', kind: '문법', w: 10,
      re: /\bpeople is\b/gi, msg: 'people은 복수 취급합니다. people is ✗ → people are ○',
      fix: function (s, re) { return s.replace(re, 'people are'); } },
    { tag: '어순', kind: '문법', w: 10,
      re: /\bi very (like|want|need|enjoy)\b/gi, msg: 'very는 동사를 꾸미지 못합니다. I very like ✗ → I really like ○',
      fix: function (s, re) { return s.replace(re, 'I really $1'); } },
    { tag: '철자', kind: '표기', w: 5,
      re: /\b(yesterdy|yestarday|tommorow|tomorow|brekfast|resevation|recomend|pleese|thnaks|wich|becuase|alot|recieve|adress|resturant)\b/gi,
      msg: '철자가 틀렸습니다. (yesterday, tomorrow, breakfast, reservation, recommend …)',
      fix: function (s, re) {
        var map = { yesterdy: 'yesterday', yestarday: 'yesterday', tommorow: 'tomorrow', tomorow: 'tomorrow', brekfast: 'breakfast',
          resevation: 'reservation', recomend: 'recommend', pleese: 'please', thnaks: 'thanks', wich: 'which',
          becuase: 'because', alot: 'a lot', recieve: 'receive', adress: 'address', resturant: 'restaurant' };
        return s.replace(re, function (all, w) { return map[w.toLowerCase()] || w; });
      } },
    /* 문장 끝 마침표·구두점은 채점하지 않는다 (음성·모바일 입력은 마침표 없이 들어옴) */
    { tag: '대문자', kind: '표기', w: 2,
      re: /^[a-z]/, msg: '문장은 대문자로 시작합니다.', fix: function (s) { return s; } }
  ];

  var FIXES = [
    { re: /\bi want to\b/gi, to: "I’d like to", why: 'I want to는 직역투예요. 공항·호텔·식당에서는 I’d like to가 훨씬 부드럽습니다.', kind: '정중함' },
    { re: /\bgive me\b/gi, to: 'Could I get', why: 'give me는 명령처럼 들립니다. Could I get ~?으로 바꿔 보세요.', kind: '정중함' },
    { re: /\bhow much (is|are) (it|this|that) cost\b/gi, to: 'how much does it cost', why: '의문문에서 조동사 does가 필요합니다. how much does it cost (○)', kind: '문법' },
    { re: /\bI am agree\b/gi, to: 'I agree', why: 'agree는 동사라서 be동사와 함께 쓰지 않습니다.', kind: '문법' },
    { re: /\bdiscuss about\b/gi, to: 'discuss', why: 'discuss는 타동사라 about이 필요 없습니다.', kind: '문법' },
    { re: /\bexplain me\b/gi, to: 'explain to me', why: 'explain은 explain something to someone 형태입니다.', kind: '문법' },
    { re: /\bvery delicious\b/gi, to: 'delicious', why: 'delicious는 이미 강한 형용사라 very를 붙이지 않는 편입니다.', kind: '자연스러움' },
    { re: /\bmore better\b/gi, to: 'better', why: 'better는 이미 비교급입니다.', kind: '문법' },
    { re: /\bHe don't\b/gi, to: 'He doesn’t', why: '3인칭 단수는 doesn’t입니다.', kind: '문법' },
    { re: /\bpeople is\b/gi, to: 'people are', why: 'people은 복수 취급합니다.', kind: '문법' },
    { re: /\bI have went\b/gi, to: 'I have gone', why: '현재완료는 have + p.p. (gone)입니다.', kind: '문법' },
    { re: /\bCan you\b/g, to: 'Could you', why: 'Can you도 맞지만, 낯선 사람에게는 Could you가 더 공손합니다.', kind: '정중함' }
  ];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function wordsOf(s) { return String(s || '').replace(/[^A-Za-z' ]+/g, ' ').split(/\s+/).filter(Boolean); }
  function ucFirst(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function uniqCount(arr) {
    var seen = {}, n = 0;
    arr.forEach(function (x) { var l = x.toLowerCase(); if (!seen[l]) { seen[l] = 1; n++; } });
    return n;
  }

  function bandOf(score) {
    if (score >= 85) return { key: 'excellent', label: '우수', note: '문법·어휘·맥락이 모두 갖춰진 문장입니다.' };
    if (score >= 70) return { key: 'good', label: '양호', note: '의미는 통합니다. 표현을 조금만 다듬으면 85점대입니다.' };
    if (score >= 56) return { key: 'fair', label: '보통', note: '틀리지는 않았지만 짧고 평범합니다. 이유나 구체적인 정보를 한 가지 더 붙여 보세요.' };
    if (score >= 40) return { key: 'weak', label: '기초 부족', note: '빈약하거나 틀린 부분이 있습니다. 교정 문장을 그대로 한 번 말해 보세요.' };
    return { key: 'poor', label: '미달', note: '답이 거의 없거나 질문과 무관합니다. 최소 한 문장으로 다시 답해 보세요.' };
  }

  var LEVEL_MIN_WORDS = { A1: 4, A2: 6, B1: 8, B2: 11, C1: 14 };

  /* 문장 하나를 4축으로 채점한다. opt = {keys, level, minWords, mode, intent} */
  function grade(text, opt) {
    opt = opt || {};
    var raw = String(text == null ? '' : text).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
    var level = opt.level || 'B1';
    var minW = opt.minWords || LEVEL_MIN_WORDS[level] || 6;
    var issues = [];
    if (!raw) {
      return { score: 0, band: bandOf(0), areas: { grammar: 0, vocabulary: 0, context: 0, fluency: 0 },
        issues: [{ kind: '응답', tag: '무응.', w: 0, msg: '답변이 없습니다. 한 문장이라도 말해 보세요.', fix: '' }],
        corrected: '', model: '', upgrade: '', empty: true, korean: false, offTopic: false, words: 0, level: level };
    }
    var words = wordsOf(raw);
    var w = words.length;
    var korean = /[가-힣]/.test(raw);
    var hasEn = /[A-Za-z]{2,}/.test(raw);
    var low = raw.toLowerCase();
    var corrected = raw;

    if (korean) issues.push({ kind: '언어', tag: '한국어', w: 40, msg: '영어로 말해 주세요. 지금은 한국어가 섞여 있어 실력을 측정할 수 없습니다.', fix: '' });

    /* 1) 문법·표기 규칙 */
    GRAMMAR.forEach(function (r) {
      r.re.lastIndex = 0;
      if (!r.re.test(corrected)) { r.re.lastIndex = 0; return; }
      r.re.lastIndex = 0;
      corrected = r.fix(corrected, r.re);
      r.re.lastIndex = 0;
      issues.push({ kind: r.kind, tag: r.tag, w: r.w, msg: r.msg, fix: '' });
    });

    /* 2) 정중함·자연스러움 (감점은 작게) */
    FIXES.forEach(function (f) {
      f.re.lastIndex = 0;
      if (!f.re.test(corrected)) { f.re.lastIndex = 0; return; }
      f.re.lastIndex = 0;
      corrected = corrected.replace(f.re, f.to);
      issues.push({ kind: f.kind === '문법' ? '문법' : '표현', tag: f.kind, w: f.kind === '문법' ? 8 : 4, msg: f.why, fix: f.to });
      f.re.lastIndex = 0;
    });

    /* 3) 무의미한 단답 / 회피 */
    var FILLER = /^(uh+|um+|er+|hmm+|ah+|oh+|eh+|yes|yeah|yep|no|nope|ok|okay|sure|fine|maybe|what|hello|hi|thanks|thank you|good|well|right|alright|please)[\s.!?,]*$/i;
    var fillerOnly = FILLER.test(raw);
    if (!fillerOnly && w <= 2 && words.every(function (x) { return /^(yes|yeah|yep|no|nope|ok|okay|sure|fine|what|hello|hi|thanks|uh|um|er|hmm)$/i.test(x); })) fillerOnly = true;
    var dodge = /\b(i (don’t|don't|do not) know|dunno|no idea|not sure|i can’t|i can't)\b/i.test(raw) && w <= 6;
    if (fillerOnly && !korean) issues.push({ kind: '어휘', tag: '단답', w: 30, msg: '한 단어짜리 대답은 실력을 보여 주지 못합니다. 주어 + 동사가 있는 한 문장으로 답해 보세요.', fix: '' });
    if (dodge) issues.push({ kind: '문맥', tag: '회피', w: 22, msg: '모르겠다고만 하면 채점할 수 없습니다. 아는 만큼이라도 한 문장으로 답해 보세요.', fix: '' });

    /* 4) 문맥(질문 의도 충족) */
    var keys = opt.keys || null;
    var hits = 0, matched = [];
    if (keys && keys.length) {
      keys.forEach(function (k) {
        if (!k) return;
        if (low.indexOf(String(k).toLowerCase()) >= 0) { hits++; matched.push(k); }
      });
    }
    var offTopic = !!(keys && keys.length && !hits && w >= 3 && !korean);
    if (offTopic) issues.push({ kind: '문맥', tag: '질문 의도', w: 24, msg: '질문이 묻는 내용과 다른 이야기입니다' + (opt.intent ? ' (“' + String(opt.intent).slice(0, 70) + '…”)' : '') + '. 질문의 핵심 단어를 넣어 다시 답해 보세요.', fix: '' });
    if (w < minW && !fillerOnly && !korean) {
      issues.push({ kind: '유창성', tag: '문장 길이', w: 14, msg: '조금 더 길게 답해야 실력이 드러납니다. 목표 ' + minW + '단어 이상, 이유나 구체적인 정보를 붙여 보세요.', fix: '' });
    }
    if (/\b(uh|um|er|hmm)\b/i.test(raw)) issues.push({ kind: '유창성', tag: '머뭇거림', w: 8, msg: 'uh/um 같은 머뭇거림은 감점됩니다. 잠깐 멈춘 뒤 또박또박 말해 보세요.', fix: '' });

    /* 5) 4축 점수 */
    var grammar = 100, gramErr = 0;
    issues.forEach(function (i) { if (i.kind === '문법') { grammar -= i.w; gramErr++; } else if (i.kind === '표기') grammar -= i.w; });
    grammar = clamp(grammar, 0, 100);

    var uniq = uniqCount(words);
    var content = words.filter(function (x) { return !STOPW[x.toLowerCase()] && x.length > 2; });
    var advanced = content.filter(function (x) { return x.length >= 8; }).length;
    var vBase = w <= 1 ? 8 : w <= 2 ? 18 : w <= 3 ? 28 : w <= 4 ? 40 : w <= 6 ? 50 : w <= 8 ? 60 : w <= 12 ? 72 : 82;
    var div = w ? uniq / w : 0;
    var vBonus = (div >= 0.82 ? 6 : div >= 0.66 ? 3 : 0) + Math.min(9, advanced * 3) + Math.min(12, hits * 4);
    if (/\b(because|although|however|so that|if|unless|while|actually|instead|besides|such as)\b/i.test(raw)) vBonus += 4;
    if (w >= 5 && uniq < w * 0.5) vBonus -= 8;
    if (/(\b\w+\b)\s+\1/i.test(raw)) vBonus -= 3;
    var vocabulary = clamp(Math.round(vBase + vBonus), 0, 100);

    var context;
    if (keys && keys.length) {
      if (!hits) context = w <= 2 ? 22 : 12;
      else context = clamp(Math.round(45 + (hits / Math.min(3, keys.length)) * 50), 0, 100);
    } else {
      context = clamp(45 + Math.min(45, content.length * 9), 0, 100);
    }

    var sents = (raw.match(/[.!?]+/g) || []).length || 1;
    var fBase = w <= 1 ? 6 : w <= 2 ? 14 : w <= 4 ? 34 : w <= 6 ? 50 : w <= 8 ? 64 : w <= 12 ? 76 : w <= 18 ? 85 : 90;
    var fBonus = (sents >= 2 ? 6 : 0) + (/\b(because|although|however|so|but|and then|when|if|actually|also)\b/i.test(raw) ? 6 : 0);
    fBonus -= ((raw.match(/\b(uh|um|er|hmm)\b/gi) || []).length) * 9;
    if (/(\b\w+\b)\s+\1/i.test(raw)) fBonus -= 4;
    var fluency = clamp(fBase + fBonus, 0, 100);

    var total = Math.round(grammar * 0.32 + vocabulary * 0.22 + context * 0.26 + fluency * 0.20);

    /* 6) 상한선 — 엄격 채점의 핵심 */
    if (!hasEn) total = 0;
    if (korean) total = Math.min(total, 32);
    if (fillerOnly) total = Math.min(total, 26);
    if (dodge) total = Math.min(total, 38);
    if (w <= 1) total = Math.min(total, 24);
    else if (w <= 2) total = Math.min(total, 40);
    else if (w <= 4) total = Math.min(total, 60);
    if (gramErr >= 3) total = Math.min(total, 52);
    else if (gramErr >= 2) total = Math.min(total, 55);
    if (offTopic) total = Math.min(total, 48);
    if (w < minW) total = Math.min(total, 68);
    /* 목표 길이에 못 미치면 85점대 진입을 막는다 (짧은 문장은 높은 점수를 받을 수 없음) */
    if (w < minW + 2 && total > 80) total = 80;
    /* 어휘·유창성이 받쳐 주지 않으면 ‘평범한 문장’을 넘지 못한다 */
    if (vocabulary < 80 && total > 76) total = 76;
    if (fluency < 65 && total > 72) total = 72;
    total = clamp(total, 0, 98);

    /* 7) 교정 문장 */
    corrected = corrected.replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
    corrected = ucFirst(corrected);
    if (!/[.!?]$/.test(corrected)) corrected += '.';

    return {
      score: total, band: bandOf(total), raw: raw,
      areas: { grammar: grammar, vocabulary: vocabulary, context: context, fluency: fluency },
      issues: issues.sort(function (a, b) { return (b.w || 0) - (a.w || 0); }),
      corrected: corrected, model: '', upgrade: '', empty: false, korean: korean,
      offTopic: offTopic, hits: hits, matched: matched, words: w, level: level, gramErrors: gramErr
    };
  }

  /* 롤플레잉·프리토킹·전화 채점 (기존 analyze 호환) */
  function analyze(text, sc, turn, ctx) {
    ctx = ctx || {};
    var ask = ctx.ask || null;
    var keys = ctx.keys || (ask && ask.k) || null;
    var ti = (typeof turn === 'number' && isFinite(turn)) ? turn : 0;
    var res = grade(text, {
      keys: keys, level: ctx.level || (sc && sc.level) || 'B1', minWords: ctx.minWords,
      mode: ctx.mode, intent: ask ? ask.ai : ''
    });
    var qa = (sc && sc.qa && sc.qa.length) ? sc.qa[ti % sc.qa.length] : null;
    var model = qa ? qa[1] : (sc && sc.patterns && sc.patterns[0] ? sc.patterns[0].en : '');
    /* 지금 물어본 질문과 가장 비슷한 모범답안을 고른다 */
    if (ask && ask.ai && sc && sc.qa && sc.qa.length) {
      var qWords = String(ask.ai).toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 3; });
      var best = null, bestScore = 0;
      sc.qa.forEach(function (pair) {
        var q = String(pair[0]).toLowerCase(), n = 0;
        qWords.forEach(function (w) { if (q.indexOf(w) >= 0) n++; });
        if (n > bestScore) { bestScore = n; best = pair; }
      });
      if (best && bestScore > 0) model = best[1];
      /* 물어본 질문과 맞는 모범답안이 없으면 엉뚱한 문장을 보여 주지 않는다 */
      else model = '';
    }
    res.model = model;
    res.upgrade = (sc && sc.patterns && sc.patterns.length) ? sc.patterns[ti % sc.patterns.length].en : '';
    return res;
  }

  /* 레벨별 테스트 한 문항 채점 */
  function gradeLevelItem(item, text) {
    var res = grade(text, { keys: item.keys || null, level: item.level, minWords: item.minWords, mode: 'test', intent: item.prompt || item.q || '' });
    res.model = item.model || '';
    return res;
  }

  function isRelevant(text, turnObj) {
    if (!turnObj || !turnObj.k) return true;
    var t = (text || '').toLowerCase();
    for (var i = 0; i < turnObj.k.length; i++) if (t.indexOf(turnObj.k[i].toLowerCase()) >= 0) return true;
    return false;
  }

  function stars(score) {
    if (score >= 95) return 5;
    if (score >= 84) return 4;
    if (score >= 70) return 3;
    if (score >= 58) return 2;
    return 1;
  }

  /* ---------------- session bookkeeping ---------------- */
  function sessionDone(mode, sc, msgs) {
    S.sessions++; S.msgCount += (msgs || 0); S.xp += 25 + Math.min(25, (msgs || 0) * 2);
    S.creditsUsed = Math.min(S.creditsTotal, S.creditsUsed + 1);
    /* 오늘의 학습 순서 — 워딩/음성 롤플레잉은 2단계, 프리토킹은 3단계 완료로 기록 */
    if (mode === 'word' || mode === 'call' || mode === 'free') {
      if (!S.practice) S.practice = { word: null, call: null, free: null, phone: null };
      S.practice[mode] = dstr(today());
    }
    touch(); save();
  }

  /* 밤 9시 전화 테스트(pickle 통화 링크) 시작도 3단계 완료로 기록 */
  function markPhoneTest() {
    if (!S.practice) S.practice = { word: null, call: null, free: null, phone: null };
    S.practice.phone = dstr(today());
    save();
  }
  function practiceToday() {
    var t = dstr(today()), p = S.practice || {};
    return { word: p.word === t, call: p.call === t, free: p.free === t, phone: p.phone === t };
  }
  /* 지젤 가이드 3단계 — 실제 완료 상태(localStorage)에서 계산 */
  function guideSteps() {
    var p = practiceToday();
    var done = { test: S.completedTestDate === dstr(today()), booth: p.word || p.call, extend: p.free || p.phone };
    return GUIDE_STEPS.map(function (g) {
      return { id: g.id, n: g.n, emoji: g.emoji, title: g.title, short: g.short, sub: g.sub, done: !!done[g.id] };
    });
  }

  /* ============================================================
     레벨별 실력 테스트 (A1~C1) 결과 저장
     ============================================================ */
  function placement() { return S.placement || null; }
  function savePlacement(p) {
    var d = dstr(today());
    S.placement = {
      at: d, level: p.level, score: p.score, areas: p.areas, weak: p.weak || [],
      stages: p.stages || [], passed: p.passed || []
    };
    S.cefr = p.level;
    S.score = p.score;
    if (p.weak && p.weak.length) S.weak = p.weak.slice(0, 3).concat(S.weak.filter(function (x) { return p.weak.indexOf(x) < 0; })).slice(0, 3);
    var ex = null;
    S.tests.forEach(function (t) { if (t.d === d && t.tag === 'placement') ex = t; });
    if (ex) ex.score = p.score;
    else S.tests.push({ d: d, score: p.score, tag: 'placement' });
    S.completedTestDate = d;
    S.xp += 60;
    touch(); save();
    return S.placement;
  }

  /* ============================================================
     전체회의 (6인 스쿼드) — 안건·의견·A/B안·집중 포인트 생성
     실제 학습 데이터(레벨 테스트·테스트 점수·누적 문법 패턴)를 근거로 만든다.
     ============================================================ */
  /* 받침에 따라 조사를 고른다: josa('가정법','을','를') → '을' */
  function josa(word, withBatchim, without) {
    var s = String(word == null ? '' : word).trim();
    if (!s) return without;
    var ch = s.charCodeAt(s.length - 1);
    if (ch < 0xAC00 || ch > 0xD7A3) return without;
    return ((ch - 0xAC00) % 28) ? withBatchim : without;
  }
  function allHandsPlan() {
    var w = weekSummary();
    var pl = S.placement || null;
    var lv = pl ? pl.level : (S.cefr || 'B1');
    var sc = pl ? pl.score : (S.score || 0);
    var areas = pl ? pl.areas : {
      grammar: clamp((S.score || 60) - 6, 0, 100), vocabulary: clamp((S.score || 60) + 3, 0, 100),
      fluency: clamp((S.score || 60) + 1, 0, 100), context: clamp((S.score || 60) + 7, 0, 100)
    };
    var pats = (typeof TPAT !== 'undefined') ? TPAT.stats() : { patterns: 0, avg: 0, due: 0, today: 0, todayNew: 0 };
    var weakPats = (typeof TPAT !== 'undefined')
      ? TPAT.list().filter(function (x) { return x.n > 0; }).sort(function (a, b) { return a.mastery - b.mastery; }).slice(0, 2)
      : [];
    var weak = (pl && pl.weak && pl.weak.length) ? pl.weak.slice(0, 3) : (S.weak || []).slice(0, 3);
    if (!weak.length) weak = ['시제(과거형)', '전치사', '문장 길이'];
    /* 문장에 넣을 때는 괄호 설명을 덜어 낸다: “가정법 (선택 문항)” → “가정법” */
    var weakClean = weak.map(function (x) { return String(x).replace(/\s*\([^)]*\)/g, '').trim(); }).filter(Boolean);
    if (!weakClean.length) weakClean = ['시제'];
    var w0 = weakClean[0];
    var delta = w.delta >= 0 ? '+' + w.delta : String(w.delta);

    var options = [
      { id: 'A', emoji: '🧱', name: '문법 바닥 다지기 — 시제·전치사 2주 집중', short: '문법 기초 보강',
        desc: w0 + '·전치사 교정을 매일 5문장 드릴로 돌리고, 역할극 답변마다 교정 문장을 한 번씩 다시 말합니다.',
        weights: { daily: 1.45, food: 1.35, travel: 1.3 },
        focus: ['☕ 일상 회화', '🍽️ 식당·이자카야'],
        effect: '부스 추천이 일상·식당 중심으로 바뀌고, 피드백 카드에 시제 교정이 먼저 나옵니다.' },
      { id: 'B', emoji: '🌟', name: '주말 몰입 — 1/2 2027년 새해 첫 주말 1일 스퍼트', short: '주말 몰입',
        desc: '동네 카페·주말 점심 식당·주말 외출 택시 케이스를 부스에 배치하고, 하고 싶은 기분(I feel like ~ing)과 꼭 챙기라는 당부(Make sure to ~)를 상황 안에서 바로 연습합니다.',
        weights: { daily: 2.0, food: 1.7, travel: 1.5 },
        focus: ['☕ 일상 회화', '🍽️ 식당·이자카야'],
        effect: '부스 추천이 주말 일상·식당·이동 중심으로 바뀝니다 (가중치 2.0).' }
    ];

    var opinions = [
      { id: 'analyst', line: '최근 6회 평균 ' + w.avg + '점, 상승폭 ' + delta + '점입니다. 4축은 문법 ' + areas.grammar + ' · 어휘 ' + areas.vocabulary + ' · 유창성 ' + areas.fluency + ' · 맥락 ' + areas.context + '. 감점은 주로 ' + w0 + '에서 나왔습니다.' },
      { id: 'tutor', line: '채점을 엄격하게 바꾼 뒤로 대충 답하면 50점 아래로 내려갑니다. 이제 실제 약점이 보여요. ' + (weakPats[0] ? '‘' + weakPats[0].label + '’ 숙달도 ' + weakPats[0].mastery + '%부터 잡겠습니다.' : '기본 요청 패턴부터 다시 잡겠습니다.') },
      { id: 'scenario', line: '동네 카페·주말 점심 식당·주말 외출 택시 케이스에 ‘' + w0 + '’' + josa(w0, '을', '를') + ' 넣어 대본을 다시 씁니다. 주말 일상 회화에서 세 번 반복하면 몸에 붙습니다.' },
      { id: 'phone', line: '밤 9시 통화 첫 3분은 과거형 문장 5개로 워밍업하고, 마지막에 같은 질문을 다시 물어 향상폭을 확인하겠습니다.' },
      { id: 'concierge', line: '오늘 순서는 ①레벨 테스트 ②동네 카페 부스 ③전화 테스트입니다. 토요일 아침은 15분씩만 잡아 뒀습니다.' },
      { id: 'principal', line: '결론은 두 갈래입니다. A안 ' + options[0].short + ', B안 ' + options[1].short + '. 고르시면 오늘 부스부터 바로 반영합니다.' }
    ];

    var focus3 = [
      w0 + ' 교정 문장 5개를 매일 소리 내어 말하기',
      '역할극 답변에 because로 이유를 붙여 두 문장으로 답하기',
      '밤 9시 전화에서 오늘 배운 표현 1개 이상 쓰기'
    ];

    var agenda = [
      { k: '레벨 판정', v: lv + ' · 측정 ' + sc + '점' + (pl ? ' (' + pl.at + ')' : ' · 아직 레벨 테스트 전') },
      { k: '최근 6회 평균', v: w.avg + '점 · 상승폭 ' + delta + '점' },
      { k: '4축 진단', v: '문법 ' + areas.grammar + ' · 어휘 ' + areas.vocabulary + ' · 유창성 ' + areas.fluency + ' · 맥락 ' + areas.context },
      { k: '누적 문법 패턴', v: pats.patterns + '개 분석 · 평균 숙달 ' + pats.avg + '% · 복습 대상 ' + pats.due + '개' },
      { k: '취약 포인트', v: weak.join(' · ') },
      { k: '다음 일정', v: '12/25~29 삿포로 여행 종료 (12/29 귀국) · 1/2 2027년 새해 첫 주말 · 매일 아침 패턴 · 밤 9시 전화 테스트' }
    ];

    var lines = [
      ['principal', '전원 모였습니다. 오늘 안건은 이투니님 판정 레벨 ' + lv + '와 4축 진단입니다.'],
      ['analyst', '평균 ' + w.avg + '점, 상승폭 ' + delta + '. 문법 ' + areas.grammar + ' · 어휘 ' + areas.vocabulary + ' · 유창성 ' + areas.fluency + ' · 맥락 ' + areas.context + '입니다.'],
      ['tutor', '엄격 채점으로 바뀌어서 대충 답하면 50점 아래로 내려갑니다. ' + w0 + '가 제일 자주 걸립니다.'],
      ['scenario', '주말 케이스 대본에 ‘' + w0 + '’' + josa(w0, '을', '를') + ' 넣어 다시 쓰겠습니다.'],
      ['phone', '밤 9시 통화 첫 3분은 과거형 문장으로 워밍업하겠습니다.'],
      ['concierge', '오늘 순서는 레벨 테스트 → 동네 카페 부스 → 전화. 토요일이라 15분씩만 잡았습니다.'],
      ['analyst', 'A안은 문법 보강, B안은 주말 몰입으로 정리했습니다.'],
      ['tutor', 'A안이면 드릴 5문장, B안이면 상황극 3판으로 진행합니다.'],
      ['principal', '정리했습니다. 두 안 모두 오늘 부스에 반영합니다. 선택은 이투니님이 하십니다.']
    ];

    return {
      at: dstr(today()), level: lv, score: sc, areas: areas, weak: weak, avg: w.avg, delta: w.delta,
      patterns: pats, agenda: agenda, opinions: opinions, options: options, focus: focus3, lines: lines,
      pick: (S.allHands && S.allHands.pick) ? S.allHands.pick : null
    };
  }

  function applyAllHands(pickId) {
    var ah = S.allHands; if (!ah) return null;
    var opt = null;
    (ah.options || []).forEach(function (o) { if (o.id === pickId) opt = o; });
    if (!opt) return null;
    S.weights = {};
    Object.keys(opt.weights).forEach(function (k) { S.weights[k] = opt.weights[k]; });
    var ver = bumpVersion(curVersion());
    S.curriculum.version = ver;
    S.curriculum.updatedAt = dstr(today());
    S.curriculum.applied = (S.curriculum.applied || []).concat([{ ver: ver, option: opt.id, name: opt.name, at: dstr(today()), reason: 'all-hands' }]);
    ah.pick = opt.id; ah.pickedAt = dstr(today()); ah.pickVer = ver;
    S.lastReaction = { text: '전체회의 결재 · ' + opt.short + ' (' + ver + ')', at: dstr(today()), by: '윤아 원장' };
    touch(); save();
    return { option: opt, ver: ver };
  }

  function allHandsText(p) {
    p = p || allHandsPlan();
    var st = staffMap();
    var L = [];
    L.push('🏛️ TUNNI VIP ENGLISH — 전체회의 결과 리포트');
    L.push('이투니님 · ' + p.at + ' · 전담 스쿼드 6인');
    L.push('');
    L.push('[안건]');
    p.agenda.forEach(function (a) { L.push('· ' + a.k + ': ' + a.v); });
    L.push('');
    L.push('[팀원별 핵심 의견]');
    p.opinions.forEach(function (o) {
      var s = st[o.id] || {};
      L.push('· ' + (s.name || o.id) + ' ' + (s.role || '') + ': ' + o.line);
    });
    L.push('');
    L.push('[맞춤형 커리큘럼 A/B안]');
    p.options.forEach(function (o) { L.push(o.id + '안 · ' + o.name + ' — ' + o.desc); });
    L.push(p.pick ? ('→ 결재: ' + p.pick + '안') : '→ 결재 대기 (이투니님이 선택)');
    L.push('');
    L.push('[다음 집중 훈련 포인트]');
    p.focus.forEach(function (f, i) { L.push((i + 1) + '. ' + f); });
    L.push('');
    L.push('— TUNNI VIP ENGLISH · 1호 VIP 이투니님 전용 오피스');
    return L.join('\n');
  }

  function levelTestText(p) {
    p = p || S.placement;
    if (!p) return '';
    var L = [];
    L.push('🧪 TUNNI VIP ENGLISH — 레벨별 실력 테스트 결과');
    L.push('이투니님 · ' + p.at + ' · 판정 ' + p.level + ' (' + p.score + '점)');
    L.push('');
    L.push('[영역별 점수] 문법 ' + p.areas.grammar + ' · 어휘 ' + p.areas.vocabulary + ' · 유창성 ' + p.areas.fluency + ' · 맥락 ' + p.areas.context);
    L.push('');
    L.push('[단계별 결과]');
    (p.stages || []).forEach(function (s) {
      L.push('· ' + s.level + ' — ' + s.score + '점 · ' + (s.passed ? '통과' : '미달'));
    });
    L.push('');
    L.push('[취약 포인트] ' + ((p.weak && p.weak.length) ? p.weak.join(' · ') : '없음'));
    L.push('');
    L.push('— 원희 레벨·데이터 분석가');
    return L.join('\n');
  }

  /* ---------------- 🎬 영상 쉐도잉 시어터 저장소 ---------------- */
  function theaterState() { return S.theater; }
  function theaterSaved() { return S.theater.saved || []; }
  function theaterIsSaved(id) {
    var a = S.theater.saved || [];
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return true;
    return false;
  }
  /* 저장 → 이미 있으면 해제. 반환: true(저장됨) / false(해제됨) */
  function theaterBookmark(b) {
    if (!b) return false;
    var id = String(b.id || '');
    var a = S.theater.saved || (S.theater.saved = []);
    for (var i = 0; i < a.length; i++) {
      if (a[i].id === id) { a.splice(i, 1); save(); return false; }
    }
    a.unshift({ id: id, videoId: b.videoId || '', videoTitle: b.videoTitle || '', en: b.en || '', ko: b.ko || '', t: b.t || 0, tip: b.tip || '', addedAt: dstr(today()) });
    if (a.length > 60) a.length = 60;
    save(); return true;
  }
  /* 오늘의 시어터 진행(단계 완료·누적 초) — 날짜가 바뀌면 새로 시작 */
  function theaterProgress(dateStr) {
    var d = dateStr || dstr(today());
    var p = S.theater.progress;
    if (!p || p.date !== d) {
      p = S.theater.progress = { date: d, steps: [false, false, false, false], sec: 0 };
    }
    if (!p.steps || p.steps.length !== 4) p.steps = [false, false, false, false];
    if (typeof p.sec !== 'number') p.sec = 0;
    return p;
  }
  function theaterSaveProgress(p) { S.theater.progress = p; save(); }

  function staffMap() {
    var m = {};
    if (typeof STAFF !== 'undefined') STAFF.forEach(function (s) { m[s.id] = s; });
    return m;
  }

  return {
    S: S, save: save, dstr: dstr, today: today, activeDate: activeDate, dateLabel: dateLabel,
    dayNo: dayNo, getBooths: getBooths, scenarioById: scenarioById, topFocus: topFocus, weightOf: weightOf,
    tripInfo: tripInfo,
    cefrOf: cefrOf, latestTest: latestTest, addTest: addTest, weekSummary: weekSummary,
    saveFeedback: saveFeedback, focusMeta: focusMeta, analyze: analyze, isRelevant: isRelevant,
    grade: grade, gradeLevelItem: gradeLevelItem, bandOf: bandOf, LEVEL_MIN_WORDS: LEVEL_MIN_WORDS,
    stars: stars, sessionDone: sessionDone, touch: touch,
    practiceToday: practiceToday, guideSteps: guideSteps, markPhoneTest: markPhoneTest,
    curVersion: curVersion, queueProposal: queueProposal, applyProposal: applyProposal, makeProposal: makeProposal,
    placement: placement, savePlacement: savePlacement, allHandsPlan: allHandsPlan, applyAllHands: applyAllHands,
    allHandsText: allHandsText, levelTestText: levelTestText,
    theaterState: theaterState, theaterSaved: theaterSaved, theaterIsSaved: theaterIsSaved,
    theaterBookmark: theaterBookmark, theaterProgress: theaterProgress, theaterSaveProgress: theaterSaveProgress
  };
})();
