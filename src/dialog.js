/* ============================================================
   TUNNI VIP ENGLISH — dynamic dialogue engine
   같은 첫 질문이 반복되지 않도록, 세션마다 다른 변주(variant)로
   질문 순서를 짜고, 사용자 답변의 내용(긍정/부정/질문/숫자/키워드)에
   따라 후속 질문을 다르게 만듭니다.
   ============================================================ */
var TDLG = (function () {
  var VKEY = 'tve_dlg_v1';
  var V = {};
  try { V = JSON.parse(localStorage.getItem(VKEY) || '{}') || {}; } catch (e) { V = {}; }
  function saveV() { try { localStorage.setItem(VKEY, JSON.stringify(V)); } catch (e) { } }

  function nextVariant(scId) { V[scId] = (V[scId] || 0) + 1; saveV(); return V[scId]; }
  function variantOf(scId) { return V[scId] || 0; }

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619); } return Math.abs(h); }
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
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var GROUP_GREET = {
    travel: 'Hello! Welcome — how can I help you today?',
    food: 'Good evening! Thanks for coming in.',
    daily: 'Hi! What can I do for you?',
    business: 'Good morning. Thanks for making the time today.',
    realestate: 'Hello! Thanks for coming out to see the place.',
    phone: 'Hello? Kazuha speaking.'
  };

  var ACK = {
    yes: ['Great.', 'Perfect.', 'Wonderful.', 'Got it.'],
    no: ['No problem.', 'That’s fine.', 'I understand.'],
    question: ['Good question.', 'Sure, let me explain.', 'Of course.'],
    number: ['Thanks, I noted that.', 'Okay, got it.', 'Perfect.'],
    thanks: ['You’re welcome.', 'My pleasure.', 'Anytime.'],
    ko: ['Good try in Korean — now let’s say it in English.', 'Let’s try that in English.'],
    other: ['I see.', 'Right.', 'Okay.', 'Understood.']
  };
  var WRAP = [
    'Before we finish — is there anything else you’d like to ask?',
    'That’s everything on my side. Anything you want to check again?',
    'Last question from me: is there anything that still worries you?',
    'Okay, one more thing before you go. What will you do first when you arrive?'
  ];
  var PROBES = [
    'You mentioned “{w}” — could you tell me a little more about that?',
    'Why is “{w}” important for you?',
    'How often do you think about “{w}” when you travel?',
    'Interesting. What made you think of “{w}”?',
    'If “{w}” were not possible, what would you do instead?',
    'Could you say a bit more about “{w}” in one more sentence?'
  ];
  var FREE_EXTRA = [
    'What has been the best part of your day so far?',
    'Tell me about something you are looking forward to this month.',
    'If you had one free afternoon, how would you spend it?',
    'What is something small that made you happy recently?',
    'How do you usually relax after a long day?',
    'Do you prefer mornings or evenings? Why?',
    'What is one thing you would like to get better at this year?',
    'Tell me about a person who taught you something important.',
    'What would your perfect weekend look like?',
    'Is there a place you want to visit next year? Why there?',
    'What do you usually talk about with your friends?',
    'How has this year been different from last year?'
  ];
  var FREE_BY_GROUP = {
    travel: ['What do you always pack first when you travel?', 'Do you plan every hour of a trip, or go with the flow?', 'What is the first thing you do after checking into a hotel?'],
    food: ['What is a dish you could eat every week?', 'Do you cook at home often? What do you make?', 'How do you choose a restaurant in a city you don’t know?'],
    daily: ['Walk me through your usual morning.', 'What do you do when you have thirty minutes of free time?', 'What is your favorite way to spend a quiet evening?'],
    business: ['What part of your work do you enjoy most?', 'How do you prepare for an important meeting?', 'What makes a coworker easy to work with?'],
    realestate: ['What matters most to you in a home?', 'Would you rather live near work or in a quiet area?', 'What would you change about your current home?'],
    sapporo: ['What do you want to eat first in Sapporo?', 'Are you a snow person or a sun person?', 'What would you do on a free day in Hokkaido?'],
    phone: ['What did you do today?', 'How was your week?']
  };

  function stopWords() {
    return ('i you he she it we they me my your his her its our their this that these those a an the and or but so to of in on at for with from is am are was were be been being do does did have has had will would can could should may might must not no yes ok okay just very really about like as if then than there here what who when where why how all some any more most much many one two three go going get got want wanted would\'d it\'s i\'m don\'t doesn\'t did\'t can\'t let\'s thank thanks please yes yeah well oh').split(' ');
  }
  function contentWord(text) {
    var sw = stopWords();
    var words = String(text || '').toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
    var best = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w.length < 3 || sw.indexOf(w) >= 0) continue;
      if (w.length > best.length) best = w;
    }
    return best;
  }

  function intent(text) {
    var t = String(text || '').toLowerCase();
    if (/[가-힣]/.test(t)) return 'ko';
    if (/\b(thank|thanks)\b/.test(t)) return 'thanks';
    if (/\?\s*$/.test(t) || /^(what|where|when|why|how|who|can|could|do|does|is|are|would|may|should|will)\b/.test(t)) return 'question';
    if (/\b(no|not|never|don't|doesn't|can't|won't|nothing|none)\b/.test(t)) return 'no';
    if (/\b(yes|yeah|yep|sure|okay|ok|certainly|of course|please)\b/.test(t)) return 'yes';
    if (/\d|minute|hour|o'clock|won|yen|dollar/.test(t)) return 'number';
    return 'other';
  }
  function ackFor(text, rng) {
    var k = intent(text);
    var arr = ACK[k] || ACK.other;
    var r = rng ? rng() : Math.random();
    return arr[Math.floor(r * arr.length) % arr.length];
  }
  function probeFor(text, rng) {
    var w = contentWord(text);
    if (!w) return null;
    var t = PROBES[Math.floor((rng ? rng() : Math.random()) * PROBES.length) % PROBES.length];
    return t.replace(/\{w\}/g, w);
  }

  /* ---------- 롤플레잉 경로 ---------- */
  function uniqByQ(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) {
      if (!x || !x.ai) return;
      var k = x.ai.toLowerCase().replace(/\s+/g, ' ').trim();
      if (seen[k]) return;
      seen[k] = 1; out.push(x);
    });
    return out;
  }
  function buildPath(sc, variant) {
    var st = sc.script || [];
    var qa = sc.qa || [];
    var v = Math.abs(variant || 0);
    var rng = rngOf(hash(sc.id) + v * 7919);

    var openers = [];
    if (st[0]) openers.push({ ai: st[0].ai, ko: st[0].ko, kind: 'script' });
    if (qa[0]) openers.push({ ai: qa[0][0], ko: '', kind: 'qa' });
    if (GROUP_GREET[sc.group] || GROUP_GREET[sc.tag]) {
      openers.push({ ai: (GROUP_GREET[sc.group] || GROUP_GREET[sc.tag]), ko: '', kind: 'greet' });
    }
    openers = uniqByQ(openers);
    var path = [openers[v % openers.length]];

    var rest = [];
    for (var i = 1; i < st.length; i++) rest.push({ ai: st[i].ai, ko: st[i].ko, kind: 'script' });
    qa.forEach(function (q) { rest.push({ ai: q[0], ko: '', kind: 'qa' }); });
    rest = uniqByQ(rest).filter(function (x) { return x.ai !== path[0].ai; });

    /* 대화 흐름은 살리되, 변주에 따라 중간 질문을 다른 것으로 바꿉니다 */
    var spine = rest.filter(function (x) { return x.kind === 'script'; });
    var extras = shuffle(rest.filter(function (x) { return x.kind !== 'script'; }), rng);

    var picked = [];
    if (v % 3 === 0 && extras.length) { picked.push(extras.shift()); }
    spine.forEach(function (x) { picked.push(x); });
    while (picked.length < 4 && extras.length) picked.push(extras.shift());
    if (picked.length > 4) picked = picked.slice(0, 4);
    /* 마지막 단계는 변주에 따라 다른 질문 */
    if (v % 2 === 1 && extras.length) picked[picked.length - 1] = extras[0];

    return path.concat(picked).slice(0, 4);
  }

  function newSession(mode, sc, opts) {
    opts = opts || {};
    var variant = opts.variant != null ? opts.variant : nextVariant(sc.id);
    var rng = rngOf(hash(sc.id) + variant * 104729 + 17);
    var pool = null;
    if (mode === 'free') {
      pool = (sc.freeTalk || []).slice();
      var g = FREE_BY_GROUP[sc.group] || FREE_BY_GROUP[sc.tag] || [];
      pool = pool.concat(g, FREE_EXTRA);
      pool = shuffle(pool, rng);
    }
    return {
      mode: mode, sc: sc, variant: variant, rng: rng,
      turn: mode === 'free' ? 0 : 1, /* 첫 질문(path[0])은 이미 전달됨 */
      count: 0, probes: 0, usedProbe: false, wrapSent: false, done: false,
      path: mode === 'free' ? [] : buildPath(sc, variant),
      pool: pool || [], asked: {}, ids: [], scores: []
    };
  }

  function popStage(s) {
    if (s.turn >= s.path.length) return null;
    var st = s.path[s.turn];
    s.turn++;
    return st;
  }
  function popFree(s) {
    while (s.pool.length) {
      var q = s.pool.shift();
      if (!s.asked[q]) { s.asked[q] = 1; return q; }
    }
    return FREE_EXTRA[Math.floor(s.rng() * FREE_EXTRA.length) % FREE_EXTRA.length];
  }

  /* 사용자 답변 후 튜터의 다음 말. {ai, ko, kind, done} */
  function respond(s, userText) {
    s.count++;
    var ack = ackFor(userText, s.rng);

    if (s.mode === 'free') {
      var useProbe = (s.count % 3 === 2) && !s.usedProbe;
      var probe = useProbe ? probeFor(userText, s.rng) : null;
      if (probe) { s.usedProbe = true; return { ai: ack + ' ' + probe, ko: '방금 하신 말에서 이어서 물어봤어요.', kind: 'probe', done: false }; }
      s.usedProbe = false;
      var q = popFree(s);
      return { ai: ack + ' ' + q, ko: '', kind: 'free', done: false };
    }

    /* 롤플레잉: 홀수 턴마다 응답 기반 후속 질문을 끼워 넣어 매번 흐름이 달라집니다 (세션당 2회까지) */
    var wantProbe = (s.count % 2 === 0) && !s.usedProbe && s.probes < 2 && s.turn >= 1 && s.turn < s.path.length + 1;
    if (wantProbe) {
      var p2 = probeFor(userText, s.rng);
      if (p2) { s.usedProbe = true; s.probes++; return { ai: ack + ' ' + p2, ko: '답변하신 내용에 대해 한 번 더 물어봤어요.', kind: 'probe', done: false }; }
    }
    s.usedProbe = false;
    var st = popStage(s);
    if (!st) {
      if (s.wrapSent) { s.done = true; return { ai: '', done: true }; }
      s.wrapSent = true;
      return { ai: ack + ' ' + WRAP[Math.floor(s.rng() * WRAP.length) % WRAP.length], ko: '마지막 질문입니다. 답하면 통화를 정리할게요.', kind: 'wrap', done: false };
    }
    return { ai: ack + ' ' + st.ai, ko: st.ko || '', kind: st.kind, done: false, stage: s.turn };
  }

  /* 통화 마무리 인사 */
  function closing(sc, avg) {
    if (avg >= 85) return 'That was really smooth. You sounded natural today — see you next time.';
    if (avg >= 70) return 'Nice work today. A little more practice and it will feel easy. See you next time.';
    return 'Good job today. Let’s try the same situation again tomorrow — you’re getting there.';
  }

  return {
    newSession: newSession, respond: respond, closing: closing,
    variantOf: variantOf, nextVariant: nextVariant, buildPath: buildPath,
    ackFor: ackFor, probeFor: probeFor, intent: intent, contentWord: contentWord
  };
})();
