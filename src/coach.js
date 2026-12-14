/* ============================================================
   TUNNI VIP ENGLISH — TCOACH
   초보자도 매일 입을 떼게 만드는 4가지 학습 UX의 두뇌
     ① 사후 리캡(스피킹 교정 리포트) — 대화를 끊지 않고 끝나고 한 번에
     ② 무기 창고(상황별 핵심 표현 3개)
     ③ 3초 문장 조립 드릴(어순 → 말하기) + 망각곡선 약점 저장
     ④ 연속 학습 스트릭 · 오늘의 3분 미션
   서버 없음 · 이 기기에만 저장(localStorage)
   ============================================================ */
var TCOACH = (function () {
  var KEY = 'tve_coach_v1';

  function dstr(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function today() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function dayNo(d) { return Math.round(d.getTime() / 86400000); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  var SPAN = [1, 3, 7, 16, 30];

  /* ---------------- 저장 ---------------- */
  function blank() {
    return {
      v: 1, streak: 0, best: 0, lastDay: null, days: {},
      mission: { date: null, steps: { assemble: 0, roleplay: 0, recap: 0 }, done: false, celebrated: false },
      weak: {}, follow: { ok: 0, tries: 0 }, drills: 0, seen: {}
    };
  }
  var D = null;
  try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { D = null; }
  if (!D || !D.mission) D = blank();
  if (!D.weak) D.weak = {};
  if (!D.follow) D.follow = { ok: 0, tries: 0 };
  if (!D.days) D.days = {};
  if (!D.seen) D.seen = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }

  /* 첫 실행 — 지금까지의 출석 기록(프로필)을 이어받아 오늘 미션으로 연장한다 */
  if (!D.lastDay) {
    var S0 = {};
    try { S0 = (typeof TVS !== 'undefined' && TVS.S) || {}; } catch (e) { S0 = {}; }
    D.streak = Math.max(0, S0.streak || 0);
    D.best = Math.max(D.best, D.streak);
    D.lastDay = dstr(addDays(today(), -1));
    save();
  }

  function syncProfile() {
    try {
      if (typeof TVS !== 'undefined' && TVS.S) { TVS.S.streak = D.streak; TVS.save(); }
    } catch (e) { }
  }
  syncProfile();

  /* ---------------- ④ 스트릭 · 오늘의 3분 미션 ---------------- */
  function missionToday() {
    var t = dstr(today());
    if (!D.mission || D.mission.date !== t) {
      D.mission = { date: t, steps: { assemble: 0, roleplay: 0, recap: 0 }, done: false, celebrated: false };
    }
    if (!D.mission.steps) D.mission.steps = { assemble: 0, roleplay: 0, recap: 0 };
    return D.mission;
  }
  function mission() {
    var m = missionToday(), s = m.steps;
    var steps = [
      { id: 'assemble', emoji: '🧩', label: '문장 조립 3문제', n: Math.min(3, s.assemble || 0), goal: 3, done: (s.assemble || 0) >= 3 },
      { id: 'roleplay', emoji: '🎙️', label: '롤플레잉 1판', n: Math.min(1, s.roleplay || 0), goal: 1, done: (s.roleplay || 0) >= 1 },
      { id: 'recap', emoji: '🗣️', label: '리캡 따라 말하기', n: Math.min(1, s.recap || 0), goal: 1, done: (s.recap || 0) >= 1 }
    ];
    var doneCount = 0;
    steps.forEach(function (x) { if (x.done) doneCount++; });
    return {
      date: m.date, steps: steps, doneCount: doneCount, total: 3,
      achieved: steps[0].done || steps[1].done,
      celebrated: !!m.celebrated, streak: D.streak, best: D.best
    };
  }
  function touchStreak() {
    var t = dstr(today()), y = dstr(addDays(today(), -1));
    if (D.lastDay === t) return D.streak;
    D.streak = (D.lastDay === y) ? (D.streak || 0) + 1 : 1;
    D.lastDay = t;
    D.days[t] = (D.days[t] || 0) + 1;
    D.best = Math.max(D.best || 0, D.streak);
    save();
    syncProfile();
    return D.streak;
  }
  /* 미션 한 칸 채우기. 처음 달성한 순간 justAchieved=true → 축하 이펙트 */
  function addStep(step, amount) {
    var m = missionToday();
    var before = mission();
    var n = amount == null ? 1 : amount;
    m.steps[step] = (m.steps[step] || 0) + n;
    var after = mission();
    var justAchieved = false, justStreak = false;
    if (after.achieved && !m.celebrated) {
      m.celebrated = true;
      justAchieved = true;
      var prev = D.streak;
      touchStreak();
      justStreak = D.streak !== prev;
    }
    m.done = after.achieved;
    save();
    return {
      step: step, mission: mission(), justAchieved: justAchieved, justStreak: justStreak,
      streak: D.streak, beforeDone: before.doneCount
    };
  }
  function streak() { return D.streak || 0; }
  function weekDots() {
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = dstr(addDays(today(), -i));
      out.push({ d: d, done: !!D.days[d] || (i === 0 && mission().achieved), today: i === 0 });
    }
    return out;
  }

  /* ---------------- ③ 망각곡선 약점 저장 ---------------- */
  function weakAdd(id, label) {
    if (!id) return null;
    var w = D.weak[id] || (D.weak[id] = { n: 0, ok: 0, lvl: 0, first: dstr(today()), due: dstr(today()), label: label || id });
    w.n = (w.n || 0) + 1;
    w.lvl = Math.min(4, (w.lvl || 0) + 1);
    w.due = dstr(addDays(today(), SPAN[Math.min(4, w.lvl)]));
    w.last = dstr(today());
    if (label) w.label = label;
    save();
    return w;
  }
  function weakHit(id) {
    var w = D.weak[id];
    if (!w) return null;
    w.ok = (w.ok || 0) + 1;
    w.lvl = Math.max(0, (w.lvl || 0) - 1);
    if (w.lvl === 0 && w.ok >= 2) { delete D.weak[id]; save(); return null; }
    w.due = dstr(addDays(today(), SPAN[Math.min(4, w.lvl)]));
    save();
    return w;
  }
  function weakList() {
    var t = dstr(today());
    return Object.keys(D.weak).map(function (id) {
      var w = D.weak[id];
      return { id: id, label: w.label || id, n: w.n || 0, ok: w.ok || 0, lvl: w.lvl || 0, due: w.due, overdue: (w.due || '') <= t };
    }).sort(function (a, b) { return (b.n - a.n) || String(a.due).localeCompare(String(b.due)); });
  }
  function weakDue() { return weakList().filter(function (w) { return w.overdue; }); }

  /* ---------------- ① 사후 리캡 ---------------- */
  function normWords(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  }
  var FILLER = { 'please': 1, 'uh': 1, 'um': 1, 'er': 1, 'hmm': 1, 'well': 1, 'just': 1, 'really': 1, 'very': 1 };
  function coreWords(s) { return normWords(s).filter(function (w) { return !FILLER[w]; }); }
  /* 따라 말하기 채점 — 단어 겹침 비율(0~1). 짧은 문장도 공정하게 본다. */
  function similarity(a, b) {
    var A = coreWords(a), B = coreWords(b);
    if (!A.length || !B.length) return 0;
    var set = {};
    B.forEach(function (w) { set[w] = 1; });
    var hit = 0;
    A.forEach(function (w) { if (set[w]) hit++; });
    return hit / Math.max(A.length, B.length);
  }
  function cap(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (!s) return s;
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (!/[.!?]$/.test(s)) s += '.';
    return s;
  }
  /* 초보 문장을 원어민이 쓰는 결로 다듬는 규칙 (채점 교정 위에 한 겹 더) */
  var WANT_VERBS = 'check|go|book|eat|see|buy|ask|stay|try|order|pay|take|get|make|meet|visit|rent|move|drink|sleep|walk|call|use|have|know|change|cancel|leave|come|sit|start|finish|talk|speak|find';
  var POLISH = [
    [new RegExp('\\bi want\\s+((?:' + WANT_VERBS + ')\\b)', 'gi'), 'I’d like to $1'],
    [/\bi want to\b/gi, 'I’d like to'],
    [/\bgive me\b/gi, 'Could I get'],
    [/\bcan you\b/gi, 'Could you'],
    [/\bvery good\b/gi, 'really nice'],
    [/\bvery delicious\b/gi, 'delicious'],
    [/\bi am agree\b/gi, 'I agree'],
    [/\bhow much is it cost\b/gi, 'how much does it cost'],
    [/\bi will go to\b/gi, 'I’m going to'],
    [/\ba lot of\b/gi, 'plenty of']
  ];
  function polish(text) {
    var s = String(text == null ? '' : text).trim();
    if (!s) return '';
    POLISH.forEach(function (r) { s = s.replace(r[0], r[1]); });
    return cap(s);
  }
  /* turn = { raw, corrected, model, score, issue, ask } */
  function recapItem(turn, i) {
    turn = turn || {};
    var raw = String(turn.raw || '').trim();
    var natural = polish(turn.corrected || raw);
    var fromModel = false;
    /* 문장이 아직 짧거나 점수가 낮으면, 그 질문에 원어민이 실제로 쓰는 문장을 목표로 준다.
       (자유 대화처럼 물어본 질문이 없는 경우엔 내 문장을 다듬은 표현을 쓴다) */
    var score = (typeof turn.score === 'number') ? turn.score : null;
    var useModel = !!(turn.model && String(turn.model).trim() && turn.ask &&
      (score == null || score < 78 || coreWords(raw).length <= 4));
    if (useModel) {
      natural = cap(turn.model);
      fromModel = true;
    }
    var point = turn.issue || '';
    if (!point) {
      point = (turn.score != null && turn.score >= 78)
        ? '교정할 곳이 없었어요. 이 표현 그대로 써도 좋습니다.'
        : '문법은 통했습니다. 이유나 구체적인 정보를 한 가지 더 붙이면 원어민처럼 들립니다.';
    }
    return { n: (i || 0) + 1, raw: raw, natural: natural, point: point, score: turn.score, fromModel: fromModel, ask: turn.ask || '' };
  }
  function recap(turns, opts) {
    opts = opts || {};
    var list = (turns || []).filter(function (t) { return t && String(t.raw || '').trim(); });
    var items = list.map(recapItem);
    var sum = 0, n = 0, best = null;
    list.forEach(function (t, i) {
      if (typeof t.score === 'number') { sum += t.score; n++; if (!best || t.score > best.score) best = items[i]; }
    });
    var avg = n ? Math.round(sum / n) : 0;
    /* 가장 자주 걸린 교정 포인트 3개 */
    var seen = {}, points = [];
    list.forEach(function (t) {
      var p = (t.issue || '').split('·')[0].trim();
      if (!p || seen[p]) return;
      seen[p] = 1; points.push(p);
    });
    return { items: items, n: items.length, avg: avg, best: best, points: points.slice(0, 3), title: opts.title || '오늘의 스피킹 리캡' };
  }
  function follow(ok) {
    D.follow.tries = (D.follow.tries || 0) + 1;
    if (ok) D.follow.ok = (D.follow.ok || 0) + 1;
    save();
    return D.follow;
  }

  /* ---------------- ② 무기 창고 ---------------- */
  function kitKey(sc) {
    if (!sc) return 'default';
    if (typeof PHRASE_KITS === 'undefined') return 'default';
    if (PHRASE_KITS[sc.id]) return sc.id;
    if (PHRASE_KITS[sc.group]) return sc.group;
    if (PHRASE_KITS[sc.tag]) return sc.tag;
    return 'default';
  }
  function kit(sc) {
    if (typeof PHRASE_KITS === 'undefined') return { key: 'default', label: '말문이 막힐 때', emoji: '🧰', chips: [] };
    var k = kitKey(sc), kt = PHRASE_KITS[k] || PHRASE_KITS.default;
    return { key: k, label: kt.label, emoji: kt.emoji || '🧰', chips: kt.chips || [] };
  }

  /* ---------------- ③ 문장 조립 드릴 ---------------- */
  function rngOf(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul ? Math.imul(t ^ (t >>> 15), t | 1) : (t ^ (t >>> 15)) * (t | 1);
      t ^= t + (Math.imul ? Math.imul(t ^ (t >>> 7), t | 61) : (t ^ (t >>> 7)) * (t | 61));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619); } return Math.abs(h); }
  function tokens(en) { return String(en || '').trim().split(/\s+/).filter(Boolean); }
  function clean(w) { return String(w || '').toLowerCase().replace(/[^a-z0-9']+/g, ''); }

  /* 현재 상황과 가까운 문장부터 3문제 */
  function drillQueue(sc, n) {
    var all = (typeof DRILL_SENTENCES !== 'undefined') ? DRILL_SENTENCES.slice() : [];
    var want = n || 3;
    var near = [], far = [];
    var g = sc ? (sc.group || sc.tag || '') : '';
    all.forEach(function (d) {
      if (sc && (d.sc === sc.id || (g && d.sc === g))) near.push(d);
      else far.push(d);
    });
    var r = rngOf(hash((sc && sc.id) || 'mix') + (D.drills || 0) * 7919);
    function shuf(a) {
      a = a.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    var q = shuf(near).concat(shuf(far));
    var seen = {}, out = [];
    q.forEach(function (d) { if (!seen[d.id]) { seen[d.id] = 1; out.push(d); } });
    return out.slice(0, want);
  }
  /* 드릴 한 문제의 블록(섞인 단어) */
  function blocks(drill, round) {
    var ws = tokens(drill && drill.en);
    var idx = ws.map(function (w, i) { return { w: w, i: i }; });
    var r = rngOf(hash(drill.id) + (round || 0) * 104729 + 17);
    for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    /* 섞었는데 우연히 정답 순서면 한 번 더 섞는다 */
    var ordered = idx.every(function (b, k) { return b.i === k; });
    if (ordered && idx.length > 1) { var f = idx.shift(); idx.push(f); }
    return idx;
  }
  function expected(drill, placed) {
    var ws = tokens(drill && drill.en);
    return ws[placed.length] || null;
  }
  function checkWord(drill, placed, token) {
    var exp = expected(drill, placed || []);
    if (!exp) return { ok: false, expected: null, done: false };
    var ok = clean(exp) === clean(token && token.w);
    var ws = tokens(drill.en);
    return { ok: ok, expected: exp, done: ok && placed.length + 1 >= ws.length };
  }
  function countDrill() { D.drills = (D.drills || 0) + 1; save(); return D.drills; }

  /* ---------------- 요약 ---------------- */
  function summary() {
    var m = mission();
    return {
      streak: D.streak || 0, best: D.best || 0, mission: m,
      weakDue: weakDue().length, weakAll: weakList().length,
      follow: D.follow || { ok: 0, tries: 0 }, drills: D.drills || 0
    };
  }
  function reset() { D = blank(); D.lastDay = dstr(addDays(today(), -1)); save(); }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { } D = blank(); }

  return {
    dstr: dstr, today: today, dayNo: dayNo, mission: mission, addStep: addStep, streak: streak,
    weekDots: weekDots, weakAdd: weakAdd, weakHit: weakHit, weakList: weakList, weakDue: weakDue,
    similarity: similarity, polish: polish, recap: recap, recapItem: recapItem, follow: follow,
    kit: kit, kitKey: kitKey, drillQueue: drillQueue, blocks: blocks, expected: expected,
    checkWord: checkWord, tokens: tokens, countDrill: countDrill, summary: summary, reset: reset,
    clear: clear, syncProfile: syncProfile
  };
})();
