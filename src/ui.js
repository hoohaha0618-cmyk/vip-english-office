/* ============================================================
   TUNNI VIP ENGLISH — UI layer
   ============================================================ */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var sheetRoot = $('sheetRoot'), sheet = $('sheet'), shBody = $('shBody'), shFoot = $('shFoot');
  var shTitle = $('shTitle'), shSub = $('shSub'), shKicker = $('shKicker');
  var S = TVS.S;
  var chat = null, call = null, quiz = null, sheetView = null;
  var staffById = function (id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i]; };

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
  function money(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var toastT = null;
  function toast(msg, icon) {
    var t = $('toast');
    if (!t) return;
    var txt = $('toastTxt');
    if (txt) txt.innerHTML = msg;
    var ic = t.querySelector('.i');
    if (ic) ic.textContent = icon || '✅';
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('on'); }, 3600);
  }

  /* soft UI blips */
  var actx = null, soundOn = true;
  function sfx(kind) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.connect(g); g.connect(actx.destination);
      var f = kind === 'ok' ? 660 : kind === 'err' ? 220 : 520;
      o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.05, actx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.16);
      o.start(); o.stop(actx.currentTime + 0.18);
    } catch (e) { }
  }

  /* ============================================================
     음성 입력 (Speech-to-Text) — 모든 입력창 공통
     ============================================================ */
  var MIC_SR = (window.TVOICE && TVOICE.sttOk()) ? true : null;
  var micHandle = null, micBtnEl = null, micBase = '';
  function micHtml(lang, cls) {
    return '<button type="button" class="micBtn' + (cls ? ' ' + cls : '') + '" data-mic="' + (lang || 'en-US') + '" title="말해서 입력하기" aria-label="음성 입력">🎤</button>';
  }
  function stopMic() {
    if (micHandle) { try { micHandle.stop(); } catch (e) { } }
    micHandle = null;
    if (micBtnEl) { micBtnEl.classList.remove('on'); micBtnEl = null; }
  }
  function startMic(btn, lang) {
    var wrap = btn.parentNode;
    var field = wrap.querySelector('textarea, input');
    if (!field) return;
    if (micBtnEl === btn && micHandle) { stopMic(); return; }
    stopMic();
    if (!TVOICE.sttOk()) {
      toast('이 브라우저는 음성 인식을 지원하지 않아요. 키보드의 🎤 받아쓰기를 써 보세요', '🎤');
      try { field.focus(); } catch (e) { }
      return;
    }
    micBase = field.value && field.value.trim() ? field.value.replace(/\s+$/, '') + ' ' : '';
    micBtnEl = btn; btn.classList.add('on');
    micHandle = TVOICE.listen({
      lang: lang || 'en-US',
      oninterim: function (t) { field.value = micBase + t; },
      onfinal: function (t) {
        field.value = micBase + t;
        try { field.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
      },
      onstate: function (s, d) {
        if (s === 'listening') btn.classList.add('on');
        if (s === 'result') btn.classList.add('ok');
        if (s === 'ended' || s === 'silent' || s === 'error' || s === 'stopped') {
          btn.classList.remove('on');
          if (micBtnEl === btn) { micBtnEl = null; micHandle = null; }
        }
        if (s === 'silent') toast('아무 소리도 들리지 않았어요. 🎤를 다시 눌러 주세요', '🎤');
        if (s === 'error' && d === 'not-allowed') toast('마이크 권한이 꺼져 있습니다. 주소창의 마이크 아이콘에서 허용해 주세요', '🎤');
      },
      onerror: function (err) {
        if (err && err !== 'no-speech' && err !== 'aborted' && err !== 'not-allowed') toast('음성 인식을 시작하지 못했어요. 잠시 후 다시 눌러 주세요', '🎤');
      }
    });
    if (micHandle) sfx('ok');
  }
  function bindMics(root) {
    (root || document).querySelectorAll('[data-mic]').forEach(function (btn) {
      if (btn.__micBound) return;
      btn.__micBound = true;
      btn.onclick = function (e) {
        e.preventDefault();
        startMic(btn, btn.getAttribute('data-mic'));
      };
    });
  }

  /* ---------------- sheet ---------------- */
  function show(o) {
    if (vt && (o.view || null) !== 'theater') vtTeardown();
    sheetView = o.view || null;
    sheet.className = o.cls || '';
    shKicker.textContent = o.kicker || 'VIP OFFICE';
    shTitle.innerHTML = o.title || '';
    shSub.innerHTML = o.sub || '';
    shSub.style.display = o.sub ? 'block' : 'none';
    shBody.className = 'sh-body' + (o.bodyClass ? ' ' + o.bodyClass : '');
    shBody.innerHTML = o.body || '';
    if (o.foot) { shFoot.style.display = 'flex'; shFoot.innerHTML = o.foot; }
    else { shFoot.style.display = 'none'; shFoot.innerHTML = ''; }
    sheetRoot.classList.add('on');
    document.body.style.overflow = 'hidden';
    if (o.after) setTimeout(o.after, 20);
  }
  function close() {
    if (vt) vtTeardown();
    sheetRoot.classList.remove('on');
    sheet.className = '';
    stopSpeak(); stopListen();
    if (callTimer) { clearInterval(callTimer); callTimer = null; }
    chat = null; call = null; drillState = null;
    renderGuide();
  }
  $('shClose').onclick = close;
  $('scrim').onclick = close;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* ============================================================
     🌅 오늘의 아침 패턴 (아침 영어 패턴 → 오피스 부스 연계)
     ============================================================ */
  function dayPatternHtml() {
    if (typeof DAILY === 'undefined' || !DAILY.patterns || !DAILY.patterns.length) return '';
    var html = '<div class="dpTheme">' + esc(DAILY.theme || '') + '</div>';
    html += DAILY.patterns.map(function (p) {
      var ex = (p.ex || []).map(function (e) {
        return '<div class="dpEx"><button class="dpSay" data-say-ai="' + esc(e.en) + '" title="듣기">🔊</button>' +
          '<div class="tx"><div class="en">' + esc(e.en) + '</div><div class="ko">' + esc(e.ko) + '</div></div></div>';
      }).join('');
      return '<div class="dpItem"><div class="dpTop"><span class="n">' + p.n + '</span>' +
        '<div class="hd"><div class="en">' + esc(p.en) + '</div><div class="ko">' + esc(p.ko) + '</div></div></div>' +
        ex + '<div class="dpTip">' + esc(p.tip || '') + '</div></div>';
    }).join('');
    if (DAILY.points && DAILY.points.length) {
      html += '<div class="dpPoints">' + DAILY.points.map(function (t) {
        return '<div class="dpPoint">' + esc(t) + '</div>';
      }).join('') + '</div>';
    }
    return html;
  }
  function openDayPattern() {
    if (typeof DAILY === 'undefined' || !DAILY.patterns) return;
    var b = TVS.getBooths().filter(function (x) { return x.trip; });
    var foot = '<button class="btn" data-dpgo="' + (b[0] ? b[0].scenario.id : 'izakaya') + '">오늘 부스로 바로 가기 ›</button>';
    show({
      kicker: 'MORNING PATTERN',
      title: '🌅 오늘의 아침 패턴 · Day ' + (DAILY.dayNo || ''),
      sub: (DAILY.date || '').slice(5).replace('-', '/') + ' (' + (DAILY.weekday || '') + ')' +
        (DAILY.tripLabel ? ' · 삿포로 ' + DAILY.tripLabel : '') + (DAILY.note ? ' · ' + DAILY.note : ''),
      body: '<div class="dpSheet">' + dayPatternHtml() + '</div>',
      foot: foot
    });
    bindSpeakBtns(shBody);
    var go = shFoot.querySelector('[data-dpgo]');
    if (go) go.onclick = function () { var id = go.getAttribute('data-dpgo'); close(); openBooth(TVS.getBooths().filter(function (x) { return x.scenario.id === id; })[0].booth.id); };
  }

  function renderDailyPattern() {
    var box = $('dayPatList'); if (!box) return;
    var card = $('dayPatCard');
    if (typeof DAILY === 'undefined' || !DAILY.patterns || !DAILY.patterns.length) {
      if (card) card.style.display = 'none';
      return;
    }
    if (card) card.style.display = '';
    if ($('dpDate')) {
      $('dpDate').textContent = (DAILY.date || '').slice(5).replace('-', '/') +
        ' (' + (DAILY.weekday || '') + ')' + (DAILY.tripLabel ? ' · ' + DAILY.tripLabel : '');
    }
    box.innerHTML = dayPatternHtml();
    bindSpeakBtns(box);
  }

  /* ============================================================
     SIDE PANEL
     ============================================================ */
  function renderSide() {
    var w = TVS.weekSummary();
    $('vcLevel').textContent = S.cefr;
    $('vcCredits').innerHTML = S.creditsUsed + '<small>/ ' + S.creditsTotal + '</small>';
    $('vcStreak').innerHTML = (S.streak || 0) + '<small>일</small>';
    $('vcScore').innerHTML = S.score + '<small>점</small>';
    var prog = Math.round((S.creditsUsed / S.creditsTotal) * 100);
    $('vcProg').style.width = prog + '%';
    $('vcProgTxt').textContent = prog + '%';
    $('vcTier').textContent = S.plan;
    $('vcNext').textContent = '다음 결제 ' + (S.plan === 'SILVER' ? '01/01' : '01/01');
    if ($('mLevel')) $('mLevel').textContent = S.cefr;
    if ($('mScore')) $('mScore').textContent = S.score + '점';

    var bl = TVS.getBooths();
    $('boothList').innerHTML = bl.map(function (b, i) {
      return '<div class="boothRow" data-booth="' + b.booth.id + '">' +
        '<div class="em">' + b.scenario.emoji + '</div>' +
        '<div class="tx"><div class="a">부스 ' + b.booth.n + ' · ' + b.scenario.ko + (b.rec ? ' <span class="rec">원장 추천</span>' : '') +
        (b.trip ? ' <span class="tripBadge">여행 실전</span>' : '') + '</div>' +
        '<div class="b">' + b.scenario.en + ' · ' + b.scenario.level + ' · ' + b.scenario.minutes + '분</div></div>' +
        '<div class="go">›</div></div>';
    }).join('');
    $('rotHint').textContent = TVS.dateLabel() + (S.dayShift ? ' (+' + S.dayShift + '일)' : '');

    $('roster').innerHTML = STAFF.map(function (st) {
      return '<div class="staffTile" data-staff="' + st.id + '">' +
        '<img src="' + PORTRAITS[st.photo] + '" alt="' + esc(st.name || st.en) + '">' +
        '<div class="n">' + (st.name || st.en) + '</div><div class="r">' + (st.short || st.role) + '</div></div>';
    }).join('');

    if ($('mQuick')) {
      $('mQuick').innerHTML = '<button class="mqCard guide" data-mguide="1"><span class="e">🧭</span><span>오늘의 학습 순서<span class="s" id="mqGuideSub">지젤 · 1단계 레벨 체크</span></span></button>' +
        '<button class="mqCard daypat" data-mdaypat="1"><span class="e">🌅</span><span>오늘의 아침 패턴<span class="s" id="mqDayPatSub">Day ' + ((typeof DAILY !== 'undefined' && DAILY.dayNo) || '') + ' · 예문·발음</span></span></button>' +
        '<button class="mqCard" data-mtheater="1"><span class="e">🎬</span><span>영상 쉐도잉 시어터<span class="s">30분 코스 · 페파피그·프렌즈</span></span></button>' +
        '<button class="mqCard" data-mroom="principal"><span class="e">👑</span><span>원장실<span class="s">주간 로드맵</span></span></button>' +
        '<button class="mqCard" data-mroom="consult"><span class="e">🤝</span><span>접견실<span class="s">주간 상담</span></span></button>' +
        '<button class="mqCard" data-mroom="analyze"><span class="e">🗣️</span><span>분석실<span class="s">레벨 리포트</span></span></button>' +
        '<button class="mqCard" data-mroom="lounge"><span class="e">☕</span><span>라운지<span class="s">프리토킹</span></span></button>' + bl.map(function (b) {
        return '<button class="mqCard' + (b.rec ? ' rec' : '') + '" data-mbooth="' + b.booth.id + '"><span class="e">' + b.scenario.emoji + '</span>' +
          '<span>부스 ' + b.booth.n + ' · ' + b.scenario.ko + '<span class="s">' + (b.rec ? '👑 원장 추천' : b.scenario.level + ' · ' + b.scenario.minutes + '분') + '</span></span></button>';
      }).join('') + '<button class="mqCard" data-mact="test"><span class="e">🧪</span><span>레벨 테스트<span class="s">A1~C1 단계 판정</span></span></button>' +
        '<button class="mqCard meet" data-mact="allhands"><span class="e">🏛️</span><span>전체회의 소집<span class="s">6인 토론 · 결과 공유</span></span></button>' +
        '<button class="mqCard" data-mact="phone"><span class="e">📞</span><span>프리토킹 전화<span class="s">언제든 통화로 연습</span></span></button>' +
        '<button class="mqCard" data-mact="assemble"><span class="e">🧩</span><span>3초 문장 조립<span class="s">어순 → 바로 말하기</span></span></button>' +
        '<button class="mqCard" data-mact="grammar"><span class="e">📚</span><span>문법 패턴 연습<span class="s">누적 패턴 · 반복 드릴</span></span></button>';
      $('mQuick').querySelectorAll('[data-mbooth]').forEach(function (el) {
        el.onclick = function () { openBooth(el.getAttribute('data-mbooth')); };
      });
      $('mQuick').querySelectorAll('[data-mroom]').forEach(function (el) {
        el.onclick = function () { openRoom(el.getAttribute('data-mroom')); };
      });
      var mg = $('mQuick').querySelector('[data-mguide]');
      if (mg) mg.onclick = openGuide;
      var md = $('mQuick').querySelector('[data-mdaypat]');
      if (md) md.onclick = openDayPattern;
      var mth = $('mQuick').querySelector('[data-mtheater]');
      if (mth) mth.onclick = function () { openTheater(); };
      $('mQuick').querySelectorAll('[data-mact]').forEach(function (mb) {
        mb.onclick = function () {
          var a = mb.getAttribute('data-mact');
          if (a === 'phone') startCall(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id, { mode: 'free' });
          else if (a === 'grammar') openGrammar();
          else if (a === 'assemble') openAssemble(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id);
          else if (a === 'allhands') startAllHands();
          else openTest();
        };
      });
    }
    $('hintTxt').textContent = S.dayShift ? '테스트 날짜 +' + S.dayShift + '일 · 부스가 바뀌었습니다' : '부스는 매일 3곳이 자동 교체됩니다';
    if ($('vcCur')) $('vcCur').textContent = TVS.curVersion();
    renderDailyPattern();
    renderProposalBadge();
    renderHud();
    var todayStr = TVS.dstr(TVS.today());
    var gd = guideData();
    $('questHint').textContent = '오늘 ' + Math.max(0, 3 - gd.done) + '개 남음';
    renderGuide(gd);
    renderDirectorNote();
  }

  function renderDirectorNote() {
    var box = $('directorNote'), r = S.lastReaction;
    if (!r) { box.classList.add('hidden'); return; }
    $('dnBody').innerHTML = '<b>' + esc(r.text) + '</b><br>이번 주 커리큘럼과 부스 추천에 바로 반영했습니다.';
    $('dnFoot').innerHTML = '👑 ' + r.by + ' · ' + r.at;
    box.classList.remove('hidden');
  }
  $('dnClose').onclick = function () { $('directorNote').classList.add('hidden'); };

  /* ============================================================
     🧭 오늘의 학습 순서 · 지젤 실장 가이드 (1-2-3)
     ============================================================ */
  function guideData() {
    var st = TVS.guideSteps();
    var cur = null, done = 0;
    st.forEach(function (s) { if (s.done) done++; else if (!cur) cur = s; });
    return { steps: st, current: cur, done: done };
  }
  function guideStepHtml(s, cur) {
    var isCur = !!(cur && cur.id === s.id);
    return '<div class="gStep ' + (s.done ? 'done' : isCur ? 'now' : 'todo') + '">' +
      '<div class="gN">' + (s.done ? '✓' : s.n) + '</div>' +
      '<div class="gTx"><div class="t">' + s.emoji + ' ' + esc(s.title) + '</div>' +
      '<div class="s">' + esc(s.sub) + '</div></div>' +
      (s.done ? '<span class="gDone">✅ 완료</span>' :
        (isCur ? '<button class="gGo" data-gstep="' + s.id + '">바로 시작 ›</button>' :
          '<span class="gWait">다음</span>')) +
      '</div>';
  }
  function guideStepsHtml(g) {
    return g.steps.map(function (s) { return guideStepHtml(s, g.current); }).join('');
  }
  function renderGuide(g) {
    g = g || guideData();
    var box = $('guideSteps');
    if (box) {
      box.innerHTML = guideStepsHtml(g);
      bindGuide(box);
      if ($('guideMini')) $('guideMini').textContent = g.done + '/3' + (g.current ? ' · ' + g.current.n + '단계 진행' : ' · 완료');
    }
    if ($('mqGuideSub')) {
      $('mqGuideSub').textContent = '지젤 · ' + (g.current ? g.current.n + '단계 ' + (g.current.short || g.current.title) : '3단계 완료 ✅');
    }
  }
  function bindGuide(root) {
    (root || document).querySelectorAll('[data-gstep]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); openGuideStep(b.getAttribute('data-gstep')); };
    });
  }
  function openGuideStep(id) {
    if (id === 'test') { openTest(); return; }
    var bl = TVS.getBooths();
    var pick = null;
    bl.forEach(function (b) { if (!pick && b.rec) pick = b; });
    if (!pick) pick = bl[0];
    if (id === 'booth') {
      currentBoothId = pick.booth.id;
      if (window.TVE && TVE.walkTo) TVE.walkTo(pick.booth.x + pick.booth.w / 2, pick.booth.y - 0.55);
      openBooth(pick.booth.id);
    } else if (id === 'extend') {
      currentBoothId = pick.booth.id;
      startChat('free', pick.scenario.id, pick.booth.id);
    }
  }
  function openGuide() {
    var g = guideData();
    show({
      view: 'guide', kicker: 'TODAY’S LEARNING ORDER',
      title: '🧭 오늘의 학습 순서', sub: '지젤 상담실장 · 학습 순서 가이드 · ' + g.done + '/3 완료',
      body: '<div class="staffHero" style="margin-bottom:10px"><img src="' + PORTRAITS['c_concierge'] + '" alt="지젤">' +
        '<div class="tx"><div class="r">상담실장 · 학습 순서 가이드</div><div class="n">지젤<em>Giselle</em></div>' +
        '<div class="b">' + (g.current ? '오늘은 이 3단계만 하시면 됩니다. 지금은 <b>' + g.current.n + '단계 · ' + esc(g.current.title) + '</b> 차례예요.' : '오늘 3단계를 모두 마쳤습니다. 내일 다시 정리해 둘게요.') + '</div></div></div>' +
        '<div class="gSteps big">' + guideStepsHtml(g) + '</div>' +
        '<div class="note" style="margin-top:10px">2·3단계는 조금 더 해도 좋습니다. 완료 표시는 이 기기의 저장 기록으로 자동으로 바뀝니다.</div>',
      foot: (g.current ? '<button class="btn amber" style="flex:1" data-gstep="' + g.current.id + '">▶ ' + g.current.n + '단계 바로 시작</button>' : '') +
        '<button class="btn ghost" style="flex:1" onclick="document.getElementById(\'shClose\').click()">닫기</button>',
      after: function () { bindGuide(sheet); }
    });
  }

  /* ============================================================
     ROOM
     ============================================================ */
  function openRoom(id) {
    var info = roomInfo(id);
    if (!info) return;
    show({
      view: 'room', kicker: 'OFFICE SPACE', title: info.title, sub: info.sub,
      body: info.body, foot: info.foot,
      after: function () { bindRoomActions(id); }
    });
  }
  function roomInfo(id) {
    if (id === 'consult') return consultRoomView();
    if (id === 'principal') {
      var w = TVS.weekSummary();
      return {
        title: '👑 VIP 원장실', sub: '이투니님의 한 주를 총괄 원장이 직접 봅니다.',
        body: '<div class="placeHero"><div class="em">👑</div><div class="tx"><div class="k">DIRECTOR’S SUITE</div>' +
          '<div class="a">윤아 원장 <em>Yunah</em></div><div class="b">레벨 진단과 주간 로드맵을 총괄합니다. 상담 내용은 즉시 커리큘럼과 부스 추천에 반영됩니다.</div></div></div>' +
          '<div class="kv" style="margin-top:12px">' +
          '<div class="c"><div class="l">이번 주 평균</div><div class="v">' + w.avg + '<small>점</small></div><div class="d">' + (w.delta >= 0 ? '+' : '') + w.delta + '점 상승</div></div>' +
          '<div class="c"><div class="l">현재 레벨</div><div class="v">' + S.cefr + '</div><div class="d">최근 테스트 ' + S.score + '점</div></div></div>' +
          '<div class="miniH">👑 원장님 한마디</div><div class="pat" style="border-radius:14px"><div class="en">' +
          '“주 1회, 제가 직접 이투니님의 한 주를 돌아봅니다. 부탁하고 싶은 게 있으면 접견실에서 남겨 주세요.”</div>' +
          '<div class="ko">커리큘럼 방향·목표는 접견실의 [주간 총괄 상담]에서 접수됩니다.</div></div>' +
        '<div class="miniH" style="margin-top:12px">✨ 커리큘럼 업그레이드</div>' +
        '<div class="todo' + (S.pendingProposal ? '' : ' done') + '"><div class="c">✨</div><div class="tx">' +
        '<div class="t">' + (S.pendingProposal ? '새 커리큘럼 제안 ' + S.pendingProposal.ver + ' 결재 대기' : '현재 커리큘럼 ' + TVS.curVersion()) + '</div>' +
        '<div class="s">' + (S.pendingProposal ? '스쿼드 토론 요약 · A안/B안 중 선택' : '다음 제안은 직원 토론·일일 테스트 후 도착합니다') + '</div></div></div>',
        foot: (S.pendingProposal ? '<button class="btn amber" style="flex:1" data-go="proposal">✨ 제안 결재 (' + S.pendingProposal.ver + ')</button>' : '') +
          '<button class="btn amber" data-go="consult" style="flex:1">🤝 주간 총괄 상담 열기</button>'
      };
    }
    if (id === 'analyze') {
      var sw = TVS.weekSummary();
      return {
        title: '🗣️ 커리큘럼·분석실', sub: '시나리오 설계자와 레벨·데이터 분석가의 작업 공간',
        body: '<div class="placeHero"><div class="em">📈</div><div class="tx"><div class="k">CURRICULUM & DATA LAB</div><div class="a">모카 · 원희</div>' +
          '<div class="b">이투니님의 실제 일정으로 케이스를 만들고, 매일의 테스트를 문장 단위로 분석합니다.</div></div></div>' +
          '<div class="bars">' + [['말하기 유창성', 74], ['표현 정확도', 68], ['여행 어휘', 81], ['비즈니스', 62]].map(function (b) {
            return '<div class="barRow"><div class="lb">' + b[0] + '</div><div class="tr"><div class="fl" style="width:' + b[1] + '%"></div></div><div class="vl">' + b[1] + '</div></div>';
          }).join('') + '</div>' +
          '<div class="twoCol"><div class="swCard"><div class="h">💪 강점</div><ul>' + sw.strong.map(function (x) { return '<li>' + x + ' 표현이 안정적</li>'; }).join('') + '</ul></div>' +
          '<div class="swCard"><div class="h warn">🎯 보완</div><ul>' + sw.weakPoints.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div></div>',
        foot: '<button class="btn" data-go="report" style="flex:1">📈 학습 리포트 보기</button><button class="btn ghost" data-go="test">📊 레벨 진단</button>'
      };
    }
    if (id === 'lounge') {
      return {
        title: '☕ 프리토킹 라운지', sub: '아메리칸 커피 바 · 빈백 존 · 자유 대화',
        body: '<div class="placeHero"><div class="em">☕</div><div class="tx"><div class="k">FREE-TALK LOUNGE</div><div class="a">이로하 전화 테스트 매니저</div>' +
          '<div class="b">정해진 대본 없이 편하게 영어로 이야기하는 공간입니다. 밤 9시 전화 테스트 주제도 여기서 세팅됩니다.</div></div></div>' +
          '<div class="miniH">오늘의 프리토킹 주제<span class="sp"></span><span class="x">자유 주제</span></div>' +
          '<div class="qa">' + TVS.getBooths().map(function (b) {
            return '<div class="row"><div class="av b">💬</div><div class="tx"><div class="e">' + esc(b.scenario.freeTalk[0]) + '</div>' +
              '<div class="k">' + b.scenario.ko + ' 부스와 연결된 주제</div></div></div>';
          }).join('') + '</div>',
        foot: '<button class="btn amber" data-go="freetalk" style="flex:1">🗣️ 프리토킹 시작</button>' +
          '<button class="btn green" data-go="freephone" style="flex:1">📞 전화로 프리토킹</button>'
      };
    }
    if (id === 'atrium') {
      var bl = TVS.getBooths();
      return {
        title: '🌳 바이오필릭 아트리움', sub: '실내 정글 · 채광 돔 · 오늘의 부스 3곳',
        body: '<div class="placeHero"><div class="em">🌳</div><div class="tx"><div class="k">THE ATRIUM</div><div class="a">오늘의 롤플레잉 부스</div>' +
          '<div class="b">' + TVS.dateLabel() + ' · 부스는 매일 3곳이 자동으로 바뀝니다.</div></div></div>' +
          '<div class="qa" style="margin-top:12px">' + bl.map(function (b) {
            return '<div class="row" data-booth="' + b.booth.id + '" style="cursor:pointer"><div class="av a">' + b.scenario.emoji + '</div><div class="tx">' +
              '<div class="e">부스 ' + b.booth.n + ' · ' + b.scenario.ko + (b.rec ? ' <span class="rec">원장 추천</span>' : '') + '</div>' +
              '<div class="k">' + b.scenario.en + ' · ' + b.scenario.blurb + '</div></div></div>';
          }).join('') + '</div>',
        foot: '<button class="btn ghost" data-day="1" style="flex:1">📅 내일 부스 미리보기</button>'
      };
    }
    return null;
  }
  function bindRoomActions(id) {
    shBody.querySelectorAll('[data-booth]').forEach(function (el) {
      el.onclick = function () { openBooth(el.getAttribute('data-booth')); };
    });
    shFoot.querySelectorAll('[data-go]').forEach(function (el) {
      el.onclick = function () {
        var g = el.getAttribute('data-go');
        if (g === 'consult') openConsult();
        else if (g === 'report') openReport();
        else if (g === 'test') openTest();
        else if (g === 'proposal') openProposal();
        else if (g === 'freetalk') startChat('free', TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id);
        else if (g === 'freephone') startCall(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id, { mode: 'free' });
        else if (g === 'grammar') openGrammar();
      };
    });
    var db = shFoot.querySelector('[data-day]');
    if (db) db.onclick = function () { shiftDay(1); close(); };
  }

  /* ============================================================
     BOOTH
     ============================================================ */
  var currentBoothId = 'booth1';
  function openBooth(id) {
    currentBoothId = id;
    var b = null, idx = 0;
    TVS.getBooths().forEach(function (x, i) { if (x.booth.id === id) { b = x; idx = i; } });
    if (!b) return;
    var sc = b.scenario;
    show({
      view: 'booth', cls: 'wide', kicker: 'VIP ROLE-PLAY BOOTH ' + b.booth.n,
      title: '🎙️ 부스 ' + b.booth.n + ' · ' + sc.ko,
      sub: TVS.dateLabel() + ' · ' + sc.en + ' · ' + sc.level + ' · 약 ' + sc.minutes + '분' + (b.rec ? ' · <b style="color:#B5642A">원장 추천</b>' : '') + (b.trip ? ' · ❄️ <b style="color:#3A6B8A">삿포로 여행 실전</b>' : ''),
      body:
        '<div class="placeHero"><div class="em">' + sc.emoji + '</div><div class="tx">' +
        '<div class="k">TODAY’S SCENARIO</div><div class="a">' + sc.ko + ' <em>' + sc.en + '</em></div>' +
        '<div class="b">' + sc.blurb + '</div></div></div>' +
        '<div class="miniH">🎯 핵심 패턴 2개<span class="sp"></span><span class="x">눌러서 입력창에 넣기</span></div>' +
        '<div class="patWrap">' + sc.patterns.map(function (p) {
          return '<div class="pat"><div class="n">CORE PATTERN</div><div class="en">' + esc(p.en) + '</div>' +
            '<div class="ko">' + esc(p.ko) + '</div><div class="say" data-say="' + esc(p.en) + '">＋ 써 보기</div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">💬 주요 질문 / 답변 예시<span class="sp"></span><span class="x">실제 대화 흐름</span></div>' +
        '<div class="qa">' + sc.qa.map(function (q) {
          return '<div class="row"><div class="av a">Q</div><div class="tx"><div class="e">' + esc(q[0]) + '</div>' +
            '<div class="k">A. ' + esc(q[1]) + '</div></div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">🎧 학습 모드 선택<span class="sp"></span><span class="x">바로 실행</span></div>' +
        '<div class="modes">' +
        '<button class="mode p1" data-mode="word"><span class="i">💬</span><span class="a">워딩 롤플레잉</span><span class="b">채팅으로 이어 가고, 리캡에서 교정</span><span class="k">TEXT</span></button>' +
        '<button class="mode p2" data-mode="call"><span class="i">📞</span><span class="a">전화 / 음성 스피킹</span><span class="b">끊지 않고 통화 → 사후 리캡</span><span class="k">VOICE</span></button>' +
        '<button class="mode p3" data-mode="free"><span class="i">🗣️</span><span class="a">프리토킹</span><span class="b">대본 없이 자유 주제로 대화</span><span class="k">FREE</span></button>' +
        '<button class="mode p4" data-mode="freephone"><span class="i">📱</span><span class="a">프리토킹 전화</span><span class="b">전화를 걸어 자유롭게 통화 연습</span><span class="k">CALL</span></button>' +
        '<button class="mode p5" data-mode="assemble"><span class="i">🧩</span><span class="a">3초 문장 조립</span><span class="b">한국어 → 어순 블록 → 바로 말하기</span><span class="k">BUILD</span></button>' +
        '</div>',
      foot: '<div style="display:flex;gap:6px;align-items:center;width:100%">' +
        '<span style="font-size:10px;color:var(--muted)">' + (idx + 1) + ' / 3 · ' + TVS.dateLabel() + '</span>' +
        '<span style="flex:1"></span><button class="btn ghost sm" data-day="1">📅 내일</button></div>',
      after: function () {
        shBody.querySelectorAll('[data-mode]').forEach(function (el) {
          el.onclick = function () {
            var m = el.getAttribute('data-mode');
            if (m === 'word' || m === 'free') startChat(m, sc.id, id);
            else if (m === 'freephone') startCall(sc.id, id, { mode: 'free' });
            else if (m === 'assemble') openAssemble(sc.id, id);
            else startCall(sc.id, id, { mode: 'role' });
          };
        });
        shFoot.querySelectorAll('[data-day]').forEach(function (el) {
          el.onclick = function () { shiftDay(1); openBooth(id); };
        });
      }
    });
  }

  /* ============================================================
     STAFF
     ============================================================ */
  var talkEntries = [];
  function pushTalk(e) {
    if (!e) return;
    talkEntries.push(e);
    if (talkEntries.length > 30) talkEntries.shift();
    var who = $('talkWho'), line = $('talkLine');
    if (who) who.textContent = e.place + ' · ' + e.who;
    if (line) line.textContent = e.text;
    var f = $('talkFeed');
    if (f) { f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop'); }
    if ($('talkWrap') && $('talkWrap').classList.contains('on')) renderTalkLog();
  }
  function renderTalkLog() {
    var box = $('talkLogList'); if (!box) return;
    if (!talkEntries.length) {
      box.innerHTML = '<div class="emp">직원들이 아직 자리로 돌아가는 중입니다…</div>';
      return;
    }
    box.innerHTML = talkEntries.slice(-24).reverse().map(function (e) {
      return '<div class="lg"><span class="p">' + esc((e.place || '').replace(/^[^ ]+\s/, '')) + '</span>' +
        '<span class="n">' + esc(e.who) + '</span><span class="t">' + esc(e.text) + '</span></div>';
    }).join('');
  }

  function openStaff(id) {
    var st = staffById(id); if (!st) return;
    var role = st.role;
    var live = (window.TVE && TVE.staffStatus) ? TVE.staffStatus(id) : null;
    var liveHtml = '<div class="liveNow"><span class="d"></span><span>' +
      (live ? esc(live.text) : '홈 좌석에서 작업 중') + '</span></div>';
    show({
      view: 'staff', kicker: 'VIP SQUAD · ' + (st.enRole || '').toUpperCase(),
      title: st.emoji + ' ' + (st.name || st.en) + (st.name ? ' <em style="font-style:normal;font-size:12px;color:var(--muted)">' + st.en + '</em>' : ''),
      sub: role + ' · ' + st.tag,
      body: '<div class="staffHero"><img src="' + PORTRAITS[st.photo] + '" alt="">' +
        '<div class="tx"><div class="r">' + st.role + '</div><div class="n">' + (st.name || st.en) + '<em>' + st.en + '</em></div>' +
        '<div class="b">' + st.bio + '</div></div></div>' + liveHtml +
        '<div class="kv" style="margin-top:13px">' + st.stats.map(function (s) {
          return '<div class="c"><div class="l">' + s[0] + '</div><div class="v">' + s[1] + '</div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">📌 오늘의 할 일</div>' +
        st.todo.map(function (t, i) {
          return '<div class="todo' + (i === 0 ? ' done' : '') + '"><div class="c">' + (i === 0 ? '✓' : '') + '</div>' +
            '<div class="tx"><div class="t">' + t[0] + '</div><div class="s">' + t[1] + '</div></div></div>';
        }).join('') +
        '<div class="pat" style="margin-top:12px"><div class="en">' + st.quote + '</div></div>',
      foot: staffFoot(st)
    });
    shFoot.querySelectorAll('[data-act]').forEach(function (el) {
      el.onclick = function () { act(el.getAttribute('data-act')); };
    });
  }
  function staffFoot(st) {
    if (st.id === 'principal') return '<button class="btn amber" style="flex:1" data-act="consult">🤝 주간 총괄 상담</button><button class="btn ghost" data-act="report">📈 리포트</button>';
    if (st.id === 'concierge') return '<button class="btn amber" style="flex:1" data-act="consult">🤝 주간 총괄 상담</button><button class="btn ghost" data-act="plan">💎 멤버십</button>';
    if (st.id === 'tutor') return '<button class="btn amber" style="flex:1" data-act="booth">🎙️ 부스 열기</button>';
    if (st.id === 'phone') return '<button class="btn amber" style="flex:1" data-act="callnow">📞 전화 스피킹</button>';
    if (st.id === 'analyst') return '<button class="btn amber" style="flex:1" data-act="test">📊 레벨 진단</button><button class="btn ghost" data-act="report">📈</button>';
    return '<button class="btn amber" style="flex:1" data-act="booth">🎙️ 부스 열기</button>';
  }
  function act(a) {
    if (a === 'consult') openConsult();
    else if (a === 'report') openReport();
    else if (a === 'test') openTest();
    else if (a === 'plan') openPlan();
    else if (a === 'booth') openBooth(currentBoothId);
    else if (a === 'grammar') openGrammar();
    else if (a === 'phone') startCall(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id, { mode: 'free' });
    else if (a === 'callnow') startCall(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id, { mode: 'role' });
  }

  /* ============================================================
     CHAT (word roleplay / free talk) — 동적 질문 흐름
     ============================================================ */
  function chatTopHtml(sc, sess, mode) {
    var tutor = staffById('tutor');
    return '<div class="chatTop"><img src="' + PORTRAITS[tutor.photo] + '" alt="">' +
      '<div class="tx"><div class="a">카즈하 <span class="live">LIVE</span>' +
      '<span class="varChip">변주 ' + ((sess.variant % 9) + 1) + '</span></div>' +
      '<div class="b">' + sc.ko + ' · ' + (mode === 'free' ? '자유 대화' : sc.en) + '</div></div>' +
      '<button class="cbtnMini" id="chatRecap" title="오늘의 스피킹 리캡">📋<b id="chatRecapN" style="font-size:9px;margin-left:1px">0</b></button>' +
      '<button class="cbtnMini call" id="chatCall" title="전화 모드로">📞</button>' +
      '<button class="cbtnMini" id="chatVar" title="다른 상황 변주로 다시">🎲</button>' +
      '<button class="btn ghost sm" id="chatEnd">끝내기</button></div>';
  }

  function startChat(mode, scId, boothId, opts) {
    var sc = TVS.scenarioById(scId);
    if (!sc) return;
    opts = opts || {};
    var sess = TDLG.newSession(mode, sc, opts);
    chat = { mode: mode, sc: sc, id: scId, boothId: boothId || currentBoothId, sess: sess,
      count: 0, scores: [], ids: [], turns: [], ended: false };
    var title = mode === 'free' ? '🗣️ 프리토킹 · ' + sc.ko : '💬 워딩 롤플레잉 · ' + sc.ko;
    show({
      view: 'chat', cls: 'chat', kicker: mode === 'free' ? 'FREE TALK' : 'TEXT ROLE-PLAY',
      title: title, sub: '', bodyClass: 'chatBody',
      body: '<div class="chatShell">' + chatTopHtml(sc, sess, mode) +
        '<div class="msgs" id="msgs"></div><div class="chips" id="chips"></div>' +
        armoryHtml(sc) +
        '<div class="composer"><textarea id="chatInput" rows="1" placeholder="영어로 답해 보세요 (Enter 전송)"></textarea>' +
        micHtml('en-US') + '<button class="sendBtn" id="chatSend">➤</button></div></div>',
      foot: null
    });
    var input = $('chatInput'), msgs = $('msgs');
    bindMics(sheet);
    bindArmory(sc, function () { return $('chatInput'); });
    $('chatSend').onclick = sendChat;
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
    });
    $('chatEnd').onclick = function () { endChat(); };
    $('chatRecap').onclick = function () { openChatRecap(); };
    $('chatCall').onclick = function () {
      startCall(sc.id, chat.boothId, { mode: mode === 'free' ? 'free' : 'role' });
    };
    $('chatVar').onclick = function () {
      startChat(chat.mode, chat.sc.id, chat.boothId, { variant: TDLG.nextVariant(chat.sc.id) });
      toast('다른 상황 변주로 다시 시작했습니다', '🎲');
    };
    setTimeout(function () { try { input.focus(); } catch (e) { } }, 250);

    var first;
    if (mode === 'free') {
      var q = sess.pool.length ? sess.pool.shift() : 'What would you like to talk about today?';
      first = { ai: 'Hi! It’s just us — no script today. ' + q, ko: '자유롭게 이야기해요. 편하게 답해 보세요.' };
    } else {
      first = sess.path[0];
    }
    addAi(first.ai, first.ko, 'open');
    renderChips();
    function renderChips() {
      var c = $('chips'); if (!c) return;
      var list = mode === 'free'
        ? ['Well, I usually...', 'That’s a good question.', 'In my case, ...']
        : [sc.patterns[0].en, sc.patterns[1] ? sc.patterns[1].en : sc.patterns[0].en, 'Could you say that again?'];
      c.innerHTML = list.map(function (t) { return '<button class="sug" data-sug="' + esc(t) + '">' + esc(t.length > 46 ? t.slice(0, 44) + '…' : t) + '</button>'; }).join('');
      c.querySelectorAll('[data-sug]').forEach(function (b) {
        b.onclick = function () { input.value = b.getAttribute('data-sug'); input.focus(); };
      });
    }
    function addAi(en, ko, kind) {
      if (!en) return;
      var tutor = staffById('tutor');
      var el = document.createElement('div');
      el.className = 'msg';
      el.innerHTML = '<div class="av"><img src="' + PORTRAITS[tutor.photo] + '" alt=""></div>' +
        '<div class="bub"><div class="en">' + esc(en) + '</div>' + (ko ? '<div class="ko">' + esc(ko) + '</div>' : '') +
        '<button class="miniSpeak" data-say-ai="' + esc(en) + '" title="듣기">🔊</button></div>';
      msgs.appendChild(el); scrollMsgs();
      bindSpeakBtns(el);
    }
    function addMe(text) {
      var el = document.createElement('div');
      el.className = 'msg me';
      el.innerHTML = '<div class="bub"><div class="en">' + esc(text) + '</div></div>';
      msgs.appendChild(el); scrollMsgs();
    }
    function scrollMsgs() { msgs.scrollTop = msgs.scrollHeight; }

    function sendChat() {
      if (!chat || chat.ended) return;
      var v = input.value.trim();
      if (!v) return;
      input.value = ''; input.style.height = '44px';
      addMe(v);
      sfx('ok');
      chat.count++;
      /* ① 끊지 않는 대화 — 여기서는 채점 창을 띄우지 않는다.
         문법이 틀려도 튜터는 알아듣고 대화를 이어 가고, 교정은 세션 뒤 리캡에서 한 번에. */
      var ask = askOf(chat.sess);
      var res = TVS.analyze(v, chat.sc, chat.sess.turn, { ask: ask });
      var rec = TPAT.record(v, { mode: chat.mode, sc: chat.sc.id, score: res.score });
      chat.scores.push(res.score);
      chat.ids = chat.ids.concat(rec.ids);
      chat.turns.push({ raw: v, corrected: res.corrected, model: res.model, score: res.score,
        issue: res.issues && res.issues[0] ? res.issues[0].msg : '', ask: ask ? ask.ai : '' });
      updateRecapBadge();
      setTimeout(function () {
        if (!chat || chat.ended) return;
        var nx = TDLG.respond(chat.sess, v);
        if (nx.done) { finishChat(); return; }
        addAi(nx.ai, nx.ko, nx.kind);
      }, 720);
    }

    function updateRecapBadge() {
      var b = $('chatRecapN');
      if (b && chat) b.textContent = chat.turns.length;
    }
    function finishChat() {
      chat.ended = true;
      var avg = chat.scores.length ? Math.round(chat.scores.reduce(function (a, b) { return a + b; }, 0) / chat.scores.length) : 0;
      var el = document.createElement('div');
      el.className = 'fbCard';
      el.style.background = 'linear-gradient(150deg,#20302A,#182420)'; el.style.color = '#EAF3EC';
      el.style.borderColor = 'rgba(143,192,164,.35)';
      var ids = chat.ids.filter(function (x) { return x !== 'misc'; });
      var labels = TPAT.describe(ids).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3);
      el.innerHTML = '<div class="hd" style="color:#8FC0A4">SESSION COMPLETE <span class="sp"></span><span class="sc" style="color:#FFD79B">평균 ' + avg + '점</span></div>' +
        '<div class="fix" style="color:#EAF3EC"><span class="k" style="background:rgba(143,192,164,.2);color:#B9E3C7">오늘의 표현</span><span>' + esc(chat.sc.patterns[0].en) + '</span></div>' +
        (labels.length ? '<div class="fix" style="color:#EAF3EC"><span class="k" style="background:rgba(143,192,164,.2);color:#B9E3C7">누적 패턴</span><span>' + esc(labels.join(' · ')) + '</span></div>' : '') +
        '<div class="fix" style="color:#EAF3EC"><span class="k" style="background:rgba(143,192,164,.2);color:#B9E3C7">다음에</span><span>같은 상황에서 ‘' + esc((chat.sc.patterns[1] || chat.sc.patterns[0]).en.slice(0, 40)) + '…’를 써 보세요.</span></div>';
      $('msgs').appendChild(el); scrollMsgs();
      TVS.sessionDone(chat.mode, chat.sc, chat.count);
      missionStep('roleplay');
      renderSide();
      var f = document.createElement('div');
      f.className = 'chips';
      f.style.paddingBottom = '8px';
      f.innerHTML = '<button class="sug" data-recap="1">📋 스피킹 리캡 보기</button>' +
        '<button class="sug" data-again="1">🎲 다른 상황 변주</button>' +
        '<button class="sug" data-same="1">↺ 같은 상황 반복</button>' +
        '<button class="sug" data-call="1">📞 전화 모드로</button>' +
        '<button class="sug" data-gram="1">📚 패턴 연습</button>' +
        '<button class="sug" data-back="1">🎙️ 부스로</button>';
      $('msgs').appendChild(f);
      f.querySelector('[data-recap]').onclick = function () { openChatRecap(); };
      f.querySelector('[data-again]').onclick = function () { startChat(chat.mode, chat.sc.id, chat.boothId, { variant: TDLG.nextVariant(chat.sc.id) }); };
      f.querySelector('[data-same]').onclick = function () { startChat(chat.mode, chat.sc.id, chat.boothId, { variant: chat.sess.variant }); };
      f.querySelector('[data-call]').onclick = function () { startCall(chat.sc.id, chat.boothId, { mode: chat.mode === 'free' ? 'free' : 'role' }); };
      f.querySelector('[data-gram]').onclick = function () { openGrammar(); };
      f.querySelector('[data-back]').onclick = function () { if (chat.mode === 'free') openRoom('lounge'); else openBooth(chat.boothId); };
      /* 세션이 끝나면 사후 교정 리포트를 한 번에 띄운다 */
      setTimeout(function () { openChatRecap(); }, 520);
    }
    function openChatRecap() {
      if (!chat) return;
      var c = chat;
      openRecap({
        sc: c.sc, turns: c.turns, avg: null,
        title: c.mode === 'free' ? '프리토킹 스피킹 리캡' : '롤플레잉 스피킹 리캡',
        back: function () {
          if (c.mode === 'free') openRoom('lounge'); else openBooth(c.boothId);
        },
        again: function () {
          startChat(c.mode, c.sc.id, c.boothId, { variant: TDLG.nextVariant(c.sc.id) });
        }
      });
    }
  }
  function endChat() {
    if (!chat) return;
    if (chat.count) { TVS.sessionDone(chat.mode, chat.sc, chat.count); missionStep('roleplay'); }
    renderSide();
    if (chat.turns.length) { openChatRecapBack(); return; }
    var mode = chat.mode;
    if (mode === 'free') { openRoom('lounge'); return; }
    openBooth(chat.boothId);
  }
  function openChatRecapBack() {
    var c = chat; if (!c) return;
    openRecap({
      sc: c.sc, turns: c.turns,
      title: c.mode === 'free' ? '프리토킹 스피킹 리캡' : '롤플레잉 스피킹 리캡',
      back: function () { if (c.mode === 'free') openRoom('lounge'); else openBooth(c.boothId); },
      again: function () { startChat(c.mode, c.sc.id, c.boothId, { variant: TDLG.nextVariant(c.sc.id) }); }
    });
  }

  /* ============================================================
     CALL / VOICE — 롤플레잉 전화 · 프리토킹 전화
     버튼은 처음부터 모두 살아 있습니다. (음성 미지원 → 텍스트로 계속)
     ============================================================ */
  var callTimer = null, callRateKey = 'tve_rate_v1';
  function isIOS() {
    try {
      return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    } catch (e) { return false; }
  }
  function speakBtns(root) {
    (root || document).querySelectorAll('[data-say-ai]').forEach(function (b) {
      if (b.__sayBound) return;
      b.__sayBound = true;
      b.onclick = function (e) { e.preventDefault(); TVOICE.say(b.getAttribute('data-say-ai')); };
    });
  }
  function bindSpeakBtns(root) { speakBtns(root); }

  function startCall(scId, boothId, opts) {
    opts = opts || {};
    var isFree = opts.mode === 'free';
    var sc = TVS.scenarioById(scId);
    if (!sc) return;
    var sess = TDLG.newSession(isFree ? 'free' : 'role', sc, opts);
    var tutor = staffById('tutor');
    call = { sc: sc, id: scId, boothId: boothId || currentBoothId, free: isFree, sess: sess,
      on: false, sec: 0, count: 0, scores: [], ids: [], turns: [], log: [], handle: null,
      listening: false, speaking: false, lastTutor: '' };
    var subLine = isFree ? '자유 대화 · 대본 없이 편하게' : sc.en + ' · ' + sc.level + ' · ' + sc.minutes + '분';
    var stt = TVOICE.sttOk();
    show({
      view: 'call', cls: 'chat', kicker: isFree ? 'LIVE FREE-TALK CALL' : 'LIVE VOICE ROLE-PLAY',
      title: '📞 ' + (isFree ? '프리토킹 전화' : sc.ko + ' · 전화 스피킹'), sub: '', bodyClass: 'chatBody',
      body: '<div class="chatShell"><div class="callStage">' +
        '<div class="callOrb" id="callOrb"><img src="' + PORTRAITS[tutor.photo] + '" alt=""></div>' +
        '<div class="callWho">카즈하</div>' +
        '<div class="callSub">전담 스피킹 튜터 · ' + subLine + '</div>' +
        '<div class="callTimer" id="callTimer">00:00</div>' +
        '<div class="callLine" id="callLine">📞 <b>통화 시작</b>을 누르면 Kazuha가 먼저 말을 겁니다<span class="k">마이크가 없어도 아래에 영어로 입력하면 통화가 그대로 이어집니다</span></div>' +
        '<div class="callStatus"><span class="pill" id="micPill">🎙️ 마이크 대기</span><span class="pill soft" id="ttsPill">🔊 음성 준비</span><span class="pill soft" id="callRecapPill">📋 리캡 0</span></div>' +
        '<div class="wave" id="wave" style="visibility:hidden"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="callBtns">' +
        '<button class="cbtn green" id="callStart" title="통화 시작">📞</button>' +
        '<button class="cbtn" id="callRepeat" title="질문 다시 듣기">🔁</button>' +
        '<button class="cbtn" id="callMic" title="마이크로 답하기">🎙️</button>' +
        '<button class="cbtn" id="callText" title="키보드로 답하기">⌨️</button>' +
        '<button class="cbtn red" id="callEnd" title="통화 종료">✕</button></div>' +
        '<div class="rateRow" id="rateRow"><span class="rl">속도</span>' +
        '<button class="rb" data-rate="0.72">느리게</button><button class="rb" data-rate="0.92">보통</button><button class="rb" data-rate="1.06">빠르게</button></div>' +
        '<div class="callLog" id="callLog"></div>' +
        '</div>' +
        armoryHtml(sc) +
        '<div class="composer callComposer"><textarea id="callType" rows="1" placeholder="영어로 입력해도 됩니다 (통화 중 언제든)"></textarea>' +
        '<button class="sendBtn" id="callTypeSend">➤</button></div></div>',
      foot: null
    });
    bindArmory(sc, function () { return $('callType'); });
    var micBtn = $('callMic'), startBtn = $('callStart'), endBtn = $('callEnd');
    startBtn.onclick = function () { begin(); };
    micBtn.onclick = function () {
      if (!call) return;
      if (!call.on) { begin(); return; }
      if (call.listening) { stopListening(); setMicPill('idle'); }
      else listenOnce();
    };
    $('callRepeat').onclick = function () {
      if (!call) return;
      if (!call.on) { begin(); return; }
      if (call.lastTutor) { say(call.lastTutor, '', true); }
    };
    $('callText').onclick = function () {
      var t = $('callType');
      if (t) { try { t.focus(); } catch (e) { } t.classList.add('glow'); setTimeout(function () { t.classList.remove('glow'); }, 1400); }
      toast('키보드로 답해도 통화는 그대로 진행됩니다', '⌨️');
    };
    endBtn.onclick = function () { endCall(true); };
    $('callTypeSend').onclick = sendTyped;
    $('callType').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendTyped(); }
    });
    $('rateRow').querySelectorAll('[data-rate]').forEach(function (b) {
      b.onclick = function () {
        var r = parseFloat(b.getAttribute('data-rate'));
        TVOICE.setRate(r);
        try { localStorage.setItem(callRateKey, String(r)); } catch (e) { }
        $('rateRow').querySelectorAll('[data-rate]').forEach(function (x) { x.classList.toggle('on', x === b); });
        if (call && call.on && call.lastTutor) say(call.lastTutor, '', true);
      };
    });
    try {
      var saved = parseFloat(localStorage.getItem(callRateKey) || '');
      if (saved) TVOICE.setRate(saved);
    } catch (e) { }
    $('rateRow').querySelectorAll('[data-rate]').forEach(function (x) {
      x.classList.toggle('on', Math.abs(parseFloat(x.getAttribute('data-rate')) - TVOICE.getRate()) < 0.02);
    });
    if (!stt) {
      setMicPill('limited');
      $('callLine').innerHTML = '음성 인식이 제한된 브라우저입니다. <b>통화 시작</b> 후 아래에 영어로 입력하면 대화가 이어집니다' +
        '<span class="k">' + esc(TVOICE.sttWhy()) + ' · 키보드의 🎤 받아쓰기도 사용할 수 있어요</span>';
    }

    function setMicPill(state, detail) {
      var p = $('micPill'); if (!p) return;
      p.className = 'pill ' + state;
      var map = {
        idle: '🎙️ 마이크 대기', ready: '🎙️ 눌러서 답하기', listening: '🎙️ 듣는 중…',
        hearing: '… ' + (detail ? '“' + detail + '”' : '듣는 중'), got: '✓ 인식 완료', typed: '⌨️ 입력 접수',
        retry: '🔁 무음 — 다시 눌러 주세요', denied: '⚠️ 마이크 권한 필요',
        notext: '⌨️ 아래에 입력해 주세요', limited: '⌨️ 텍스트로 진행', error: '⚠️ 다시 시도해 주세요'
      };
      p.textContent = map[state] || state;
      micBtn.classList.toggle('on', state === 'listening' || state === 'hearing');
    }
    function setTtsPill(state) {
      var p = $('ttsPill'); if (!p) return;
      p.className = 'pill soft ' + state;
      p.textContent = state === 'speaking' ? '🔊 Kazuha 말하는 중' : state === 'mute' ? '🔇 음성 꺼짐' : '🔊 음성 준비';
    }
    function addLog(text, me, ko) {
      var el = document.createElement('div');
      el.className = 'l' + (me ? ' me' : '');
      el.innerHTML = esc(text) + (ko ? '<small>' + esc(ko) + '</small>' : '') +
        (me ? '' : '<button class="miniSpeak" data-say-ai="' + esc(text) + '">🔊</button>');
      $('callLog').appendChild(el);
      $('callLog').scrollTop = $('callLog').scrollHeight;
      speakBtns(el);
    }
    function say(en, ko, repeat) {
      if (!call) return;
      if (en) call.lastTutor = en;
      var token = (call.sayToken = (call.sayToken || 0) + 1);
      $('callLine').innerHTML = esc(en || call.lastTutor) + (ko ? '<span class="k">' + esc(ko) + '</span>' : '');
      if (!repeat) addLog(en, false, ko);
      call.speaking = true;
      $('callOrb').classList.add('speaking');
      setTtsPill('speaking');
      var done = false;
      TVOICE.say(en || call.lastTutor, {
        onend: function () {
          if (done || !call || token !== call.sayToken) return;
          done = true;
          call.speaking = false;
          $('callOrb').classList.remove('speaking');
          setTtsPill(TVOICE.ttsOk() ? 'ready' : 'mute');
          if (!call.on) return;
          if (!TVOICE.sttOk()) { setMicPill('notext'); return; }
          if (isIOS()) {
            setMicPill('ready');
            var cl = $('callLine');
            if (cl && cl.innerHTML.indexOf('마이크를 눌러 답하세요') < 0) {
              cl.innerHTML += '<span class="k">🎙️ 마이크를 눌러 답하세요</span>';
            }
            return;
          }
          setTimeout(function () {
            if (call && call.on && !call.listening && token === call.sayToken) listenOnce();
          }, 420);
        },
        onerror: function () {
          if (done || !call || token !== call.sayToken) return;
          done = true;
          call.speaking = false;
          $('callOrb').classList.remove('speaking');
          setTtsPill(TVOICE.ttsOk() ? 'ready' : 'mute');
          if (call.on) setMicPill(TVOICE.sttOk() ? 'ready' : 'notext');
        }
      });
    }
    function begin() {
      if (!call || call.on) return;
      call.on = true; call.sec = 0;
      TVOICE.unlock();
      startBtn.classList.add('on');
      startBtn.textContent = '●';
      startBtn.classList.add('liveDot');
      $('wave').style.visibility = 'visible';
      $('callOrb').classList.add('live');
      if (callTimer) clearInterval(callTimer);
      callTimer = setInterval(function () {
        if (!call || !call.on) return;
        call.sec++;
        $('callTimer').textContent = ('0' + Math.floor(call.sec / 60)).slice(-2) + ':' + ('0' + (call.sec % 60)).slice(-2);
      }, 1000);
      sfx('ok');
      setMicPill(TVOICE.sttOk() ? 'ready' : 'limited');
      setTtsPill(TVOICE.ttsOk() ? 'ready' : 'mute');
      var first;
      if (isFree) {
        var q = sess.pool.length ? sess.pool.shift() : 'What would you like to talk about today?';
        first = { ai: 'Hi! It’s just you and me today — no script. ' + q, ko: '자유 대화입니다. 편하게 답해 보세요.' };
      } else {
        first = sess.path[0];
      }
      say(first.ai, first.ko, false);
    }
    function sendTyped() {
      var t = $('callType'); if (!t) return;
      var v = t.value.trim(); if (!v) return;
      t.value = '';
      if (!call || !call.on) {
        if (!call) return;
        begin();
        setTimeout(function () { if (call && call.on) handleUser(v, false); }, 300);
        return;
      }
      handleUser(v, false);
    }
    function handleUser(text, viaVoice) {
      if (!call || !call.on) return;
      text = String(text || '').trim();
      if (!text) return;
      call.count++;
      addLog(text, true);
      /* ① 끊지 않는 통화 — 점수·교정 창을 띄우지 않고 Kazuha의 다음 말로 바로 이어 간다 */
      var ask = askOf(call.sess);
      var res = TVS.analyze(text, sc, call.sess.turn, { ask: ask });
      var rec = TPAT.record(text, { mode: isFree ? 'phone' : 'call', sc: sc.id, score: res.score });
      call.scores.push(res.score);
      call.ids = call.ids.concat(rec.ids);
      call.turns.push({ raw: text, corrected: res.corrected, model: res.model, score: res.score,
        issue: res.issues && res.issues[0] ? res.issues[0].msg : '', ask: ask ? ask.ai : '' });
      var rp = $('callRecapPill');
      if (rp) rp.textContent = '📋 리캡 ' + call.turns.length;
      setMicPill(viaVoice ? 'got' : 'typed');
      setTimeout(function () {
        if (!call || !call.on) return;
        var nx = TDLG.respond(call.sess, text);
        if (nx.done) { finish('script'); return; }
        say(nx.ai, nx.ko, false);
      }, 620);
    }
    function listenOnce() {
      if (!call || !call.on) return;
      call.denied = false;
      if (!TVOICE.sttOk()) {
        setMicPill('limited');
        toast('이 브라우저는 음성 인식이 제한됩니다. 아래에 입력하면 통화가 이어집니다', '🎤');
        var t = $('callType'); if (t) try { t.focus(); } catch (e) { }
        return;
      }
      stopListening();
      call.listening = true;
      setMicPill('listening');
      call.handle = TVOICE.listen({
        lang: 'en-US',
        oninterim: function (t) { setMicPill('hearing', t.slice(-24)); },
        onfinal: function (t) {
          call.listening = false;
          setMicPill('got');
          handleUser(t, true);
        },
        onstate: function (s, d) {
          if (!call) return;
          if (s === 'listening') { call.listening = true; setMicPill('listening'); }
          else if (s === 'result') setMicPill('got');
          else if (s === 'silent') { call.listening = false; if (!call.denied) setMicPill('retry'); }
          else if (s === 'ended' || s === 'stopped') {
            call.listening = false;
            if (call.denied) return;
            if ($('micPill').className.indexOf('got') < 0 && $('micPill').className.indexOf('retry') < 0) setMicPill('idle');
          }
          else if (s === 'error') { call.listening = false; }
        },
        onerror: function (err) {
          if (!call) return;
          call.listening = false;
          if (err === 'not-allowed') {
            call.denied = true;
            setMicPill('denied');
            $('callLine').innerHTML = '마이크 권한이 꺼져 있습니다. 주소창의 마이크 아이콘에서 허용해 주세요.' +
              '<span class="k">허용하면 다시 🎙️로 말할 수 있고, 지금은 아래에 입력해도 통화가 이어집니다</span>';
            var t = $('callType'); if (t) try { t.focus(); } catch (e) { }
          } else if (err === 'no-speech') {
            setMicPill('retry');
          } else if (err === 'unsupported') {
            setMicPill('limited');
          } else {
            setMicPill('error');
          }
        }
      });
      if (!call.handle) { call.listening = false; setMicPill('error'); }
    }
    function stopListening() {
      if (call && call.handle) { try { call.handle.stop(); } catch (e) { } call.handle = null; }
      if (call) call.listening = false;
      micBtn.classList.remove('on');
    }
    function finish(reason) {
      if (!call || !call.on) return;
      call.on = false;
      if (callTimer) { clearInterval(callTimer); callTimer = null; }
      stopListening();
      TVOICE.stop();
      $('wave').style.visibility = 'hidden';
      $('callOrb').classList.remove('live', 'speaking');
      var avg = call.scores.length ? Math.round(call.scores.reduce(function (a, b) { return a + b; }, 0) / call.scores.length) : 0;
      var secs = call.sec;
      TVS.sessionDone(isFree ? 'free' : 'call', sc, call.count);
      missionStep('roleplay');
      renderSide();
      sfx('ok');
      toast('📞 통화 종료 · 평균 ' + avg + '점 · 패턴 ' + TPAT.describe(call.ids.filter(function (x) { return x !== 'misc'; })).filter(function (x, i, a) { return a.indexOf(x) === i; }).length + '개 누적', '📞');
      callReport(avg, secs, reason);
    }
    function endCall(manual) {
      if (!call) return;
      if (!manual) return;
      if (!call.on) {
        if (call.count) { TVS.sessionDone(isFree ? 'free' : 'call', sc, call.count); renderSide(); }
        if (isFree) openRoom('lounge'); else openBooth(call.boothId);
        return;
      }
      finish('manual');
    }
    function callReport(avg, secs, reason) {
      var seen = {}, ids = [];
      call.ids.forEach(function (id) { if (id !== 'misc' && !seen[id]) { seen[id] = 1; ids.push(id); } });
      var items = ids.map(function (id) { return TPAT.get(id); }).filter(Boolean);
      var st = TPAT.stats();
      var mm = ('0' + Math.floor(secs / 60)).slice(-2) + ':' + ('0' + (secs % 60)).slice(-2);
      var closing = TDLG.closing(sc, avg);
      var nextTip = items.length
        ? '가장 약한 패턴은 <b>' + esc(items[items.length - 1].label) + '</b>입니다. 패턴 연습에서 한 번 더 돌려 보세요.'
        : '오늘 나온 문장이 아직 적습니다. 한 번 더 통화하면 패턴이 더 쌓입니다.';
      show({
        view: 'call-report', cls: 'narrow', kicker: 'CALL REPORT',
        title: '📞 ' + (isFree ? '프리토킹 전화' : sc.ko) + ' 리포트',
        sub: TVS.dateLabel() + ' · 카즈하 · ' + (reason === 'script' ? '상황 마무리' : '통화 종료'),
        body: '<div class="callRepHero"><div class="em">📞</div><div class="tx"><div class="a">평균 ' + avg + '점</div>' +
          '<div class="b">' + esc(closing) + '</div></div></div>' +
          '<div class="kv" style="margin-top:11px">' +
          '<div class="c"><div class="l">답변 수</div><div class="v">' + call.count + '<small>문장</small></div></div>' +
          '<div class="c"><div class="l">통화 시간</div><div class="v">' + mm + '</div></div>' +
          '<div class="c"><div class="l">누적 패턴</div><div class="v">' + st.patterns + '<small>개</small></div></div>' +
          '<div class="c"><div class="l">오늘 발화</div><div class="v">' + st.today + '<small>문장</small></div></div></div>' +
          callRecapMiniHtml() +
          '<div class="miniH">📚 이번 통화에서 쌓인 패턴<span class="sp"></span><span class="x">' + (items.length ? items.length + '개' : '없음') + '</span></div>' +
          (items.length
            ? '<div class="patList">' + items.map(function (it) {
              return '<div class="patRow"><div class="lb">' + esc(it.label) + '</div><div class="tr"><div class="fl" style="width:' + TPAT.master(it) + '%"></div></div>' +
                '<div class="ct">' + (it.n || 0) + '회</div></div>';
            }).join('') + '</div>'
            : '<div class="note">이번 통화에서는 새 패턴이 잡히지 않았습니다. 조금 더 길게 말해 보면 패턴이 쌓입니다.</div>') +
          '<div class="miniH">💡 오늘의 표현</div>' +
          '<div class="pat" style="border-radius:14px"><div class="en">' + esc(sc.patterns[0].en) + '</div><div class="ko">' + esc(sc.patterns[0].ko || '') + '</div>' +
          '<div class="say" data-say-ai="' + esc(sc.patterns[0].en) + '">🔊 듣기</div></div>' +
          '<div class="miniH">🎯 다음 연습</div><div class="note">' + nextTip + '</div>',
        foot: '<button class="btn ghost" id="crAgain">↺ 다시 걸기</button>' +
          '<button class="btn ghost" id="crBooth">🎙️ 부스</button>' +
          '<button class="btn amber" style="flex:1" id="crPat">📚 패턴 연습</button>',
        after: function () {
          speakBtns(sheet);
          $('crAgain').onclick = function () { startCall(scId, boothId, { mode: isFree ? 'free' : 'role', variant: TDLG.nextVariant(sc.id) }); };
          $('crBooth').onclick = function () { if (isFree) openRoom('lounge'); else openBooth(boothId || currentBoothId); };
          $('crPat').onclick = function () { openGrammar(); };
          var rb = $('crRecapBtn');
          if (rb) rb.onclick = function () {
            openRecap({ sc: sc, turns: call.turns,
              title: isFree ? '프리토킹 전화 스피킹 리캡' : '전화 롤플레잉 스피킹 리캡',
              back: function () { if (isFree) openRoom('lounge'); else openBooth(boothId || currentBoothId); },
              again: function () { startCall(scId, boothId, { mode: isFree ? 'free' : 'role', variant: TDLG.nextVariant(sc.id) }); } });
          };
        }
      });
    }
  }

  /* ============================================================
     🔥 스트릭 · 오늘의 3분 미션 전광판
     ============================================================ */
  function renderHud() {
    var m = TCOACH.mission();
    if ($('skDays')) $('skDays').textContent = String(TCOACH.streak());
    if ($('skMTxt')) $('skMTxt').textContent = m.doneCount + '/3';
    var dots = $('skDots');
    if (dots) {
      var p1 = Math.min(1, (m.steps[0].n || 0) / 3);
      dots.innerHTML = m.steps.map(function (st, i) {
        if (st.done) return '<i class="on"></i>';
        if (i === 0 && p1 > 0) {
          var pc = Math.round(p1 * 100);
          return '<i style="background:linear-gradient(90deg,#E8A34A 0 ' + pc + '%,rgba(120,90,50,.16) ' + pc + '% 100%)"></i>';
        }
        return '<i></i>';
      }).join('');
    }
    var hud = $('streakHud');
    if (hud) hud.classList.toggle('done', m.achieved);
    if ($('skGo')) $('skGo').textContent = m.achieved ? '한 번 더 ›' : '3분 시작 ›';
    var tr = TVS.tripInfo();
    var chip = $('skTrip');
    if (chip) {
      chip.style.display = tr.active ? '' : 'none';
      chip.innerHTML = '❄️ ' + tr.city + ' 여행 ' + tr.label + ' · ' +
        ((typeof DAILY !== 'undefined' && DAILY.tripChip) || '입국심사·호텔·이자카야 실전');
    }
  }
  function confettiBurst() {
    try {
      var old = $('confetti'); if (old && old.parentNode) old.parentNode.removeChild(old);
      var box = document.createElement('div');
      box.id = 'confetti';
      var emo = ['🔥', '❄️', '⭐', '🎉', '✨', '🏆', '🧩', '🎙️'];
      var html = '';
      for (var i = 0; i < 26; i++) {
        var left = Math.round(Math.random() * 96);
        var delay = (Math.random() * 0.7).toFixed(2);
        var dur = (2.0 + Math.random() * 1.4).toFixed(2);
        html += '<span style="left:' + left + '%;animation-duration:' + dur + 's;animation-delay:' + delay + 's">' +
          emo[i % emo.length] + '</span>';
      }
      box.innerHTML = html;
      document.body.appendChild(box);
      setTimeout(function () { try { if (box.parentNode) box.parentNode.removeChild(box); } catch (e) { } }, 4200);
    } catch (e) { }
  }
  function missionStep(step, n) {
    var r;
    try { r = TCOACH.addStep(step, n); } catch (e) { return null; }
    renderHud();
    if (r && r.justAchieved) {
      sfx('ok');
      confettiBurst();
      try { if (window.TVE && TVE.cheer) TVE.cheer(CHEER_LINES); } catch (e) { }
      toast('🔥 오늘의 3분 미션 완료! ' + TCOACH.streak() + '일 연속 학습 중입니다', '🔥');
      try { if (sheetRoot && sheetRoot.classList.contains('on')) showMissionPop(); } catch (e) { }
      try { renderSide(); } catch (e) { }
    }
    return r;
  }
  /* 시트가 열린 채로 미션을 달성했을 때 — 화면 위에 축하 카드를 잠깐 띄운다 */
  function showMissionPop() {
    try {
      var old = $('missionPop'); if (old && old.parentNode) old.parentNode.removeChild(old);
      var m = TCOACH.mission();
      var box = document.createElement('div');
      box.id = 'missionPop';
      box.innerHTML = '<div class="mpEm">🎉</div>' +
        '<div class="mpT">오늘의 3분 미션 완료!</div>' +
        '<div class="mpS"><b>🔥 ' + TCOACH.streak() + '일 연속</b> · 스쿼드 6인이 축하 인사를 보냈어요</div>' +
        '<div class="mpD">' + m.steps.map(function (s) { return '<span class="' + (s.done ? 'on' : '') + '">' + s.emoji + '</span>'; }).join('') + '</div>';
      document.body.appendChild(box);
      setTimeout(function () { try { if (box.parentNode) box.parentNode.removeChild(box); } catch (e) { } }, 2900);
    } catch (e) { }
  }
  var CHEER_LINES = [
    '축하합니다 이투니님! 오늘 미션 완료! 🎉',
    '와! 스트릭 이어 가는 거예요! 🔥',
    '오늘도 해내셨네요. 내일 봬요!',
    '완벽해요. 이대로만 가면 B2- 금방입니다!',
    '박수! 오늘 문장 하나가 진짜 내 것이 됐어요 👏',
    '커피 한 잔의 값보다 큰 성과예요 ☕'
  ];

  /* ============================================================
     🧰 무기 창고 — 말문이 막힐 때 쓰는 상황별 표현 3개
     ============================================================ */
  function armoryHtml(sc) {
    var k = TCOACH.kit(sc);
    var chips = k.chips.map(function (c, i) {
      return '<button class="amChip" data-chip="' + i + '"><span class="en">' + esc(c.en) + '</span>' +
        '<span class="ko">' + esc(c.ko) + '</span><span class="sp2">🔊 눌러서 쓰기</span></button>';
    }).join('');
    return '<div id="armory"><div class="amBar">' +
      '<span class="e">🧰</span><span class="t">무기 창고 <small>' + esc(k.emoji + ' ' + k.label) + ' · ' + k.chips.length + '개</small></span>' +
      '<span class="sp"></span><button class="amToggle" id="amToggle">펼치기 ›</button></div>' +
      '<div class="amChips">' + chips + '</div>' +
      '<div class="amNote"><span><b>말은 계속</b> · 채점은 대화가 끝난 뒤 <b>리캡</b>에서 한 번에</span></div></div>';
  }
  function bindArmory(sc, getInput) {
    var box = $('armory'); if (!box) return;
    var tg = $('amToggle');
    if (tg) tg.onclick = function () {
      box.classList.toggle('on');
      tg.textContent = box.classList.contains('on') ? '접기 ⌄' : '펼치기 ›';
    };
    box.querySelectorAll('[data-chip]').forEach(function (b) {
      b.onclick = function () {
        var k = TCOACH.kit(sc), c = k.chips[+b.getAttribute('data-chip')];
        if (!c) return;
        var input = getInput && getInput();
        if (input) {
          try { input.value = c.en; } catch (e) { }
          try { input.focus(); } catch (e) { }
          try { if (input.dispatchEvent && window.Event) input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
        }
        TVOICE.say(c.en);
        sfx('ok');
        toast('🔊 발음을 들려주고 입력창에 넣었습니다 · 그대로 말해 보세요', '🧰');
      };
    });
  }

  /* ============================================================
     📋 사후 리캡 — 대화를 끊지 않고, 끝난 뒤 한 번에 교정
     ============================================================ */
  var recapState = null;
  function recapItemHtml(it, i) {
    return '<div class="rcTurn' + (it.score != null && it.score >= 85 ? ' best' : '') + '">' +
      '<span class="rcN">' + (i + 1) + '</span>' +
      '<div class="rcRow"><span class="k me">내가 말한</span><span class="t">' + esc(it.raw) + '</span></div>' +
      '<div class="rcRow nat"><span class="k nat">' + (it.fromModel ? '원어민' : '다듬으면') + '</span><span class="t">' + esc(it.natural) + '</span></div>' +
      (it.point ? '<div class="rcPoint"><b>🎯</b><span>' + esc(it.point) + '</span></div>' : '') +
      '<div class="rcFollow">' +
      '<button data-rc-say="' + i + '">🔊 듣기</button>' +
      '<button data-rc-mic="' + i + '">🎤 따라 말하기</button>' +
      '<span class="heard" id="rcHeard' + i + '"></span></div></div>';
  }
  function openRecap(ctx) {
    ctx = ctx || {};
    var r = TCOACH.recap(ctx.turns || [], { title: ctx.title });
    if (!r.n) {
      toast('아직 말한 문장이 없습니다. 한 문장만 말해도 리캡이 만들어집니다', '📋');
      return;
    }
    recapState = { r: r, sc: ctx.sc, back: ctx.back, again: ctx.again };
    var body = '<div class="rcHero"><div class="sc">' + r.avg + '<small>AVG SCORE</small></div><div class="tx">' +
      '<div class="a">' + esc(ctx.title || '오늘의 스피킹 리캡') + '</div>' +
      '<div class="b">말한 문장 ' + r.n + '개' + (ctx.sc ? ' · ' + esc(ctx.sc.ko) : '') +
      ' · 대화를 끊지 않고 끝까지 이어 갔습니다. 아래에서 원어민 표현을 그대로 따라 말해 보세요.</div></div></div>' +
      '<div class="miniH">🗣️ 문장별 리캡<span class="sp"></span><span class="x">' + r.n + '문장</span></div>' +
      '<div class="rcList">' + r.items.map(recapItemHtml).join('') + '</div>' +
      (r.best && r.n > 1 ? '<div class="note" style="margin-top:8px">가장 좋았던 문장: “' + esc(r.best.natural) + '” (' + r.best.score + '점)</div>' : '') +
      (r.points.length ? '<div class="miniH">🎯 이번 세션 교정 포인트</div><div class="focusChips">' +
        r.points.map(function (p) { return '<span class="fchip">🔁 ' + esc(p) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="note" style="margin-top:10px">[🔊 듣기] → [🎤 따라 말하기] 순서로 한 번씩만 해도 입에 붙습니다. 마이크가 없으면 소리 내어 3번 따라 해 보세요.</div>';
    show({
      view: 'recap', cls: 'wide', kicker: 'SPEAKING RECAP', title: '📋 ' + (ctx.title || '오늘의 스피킹 리캡'),
      sub: (ctx.sc ? ctx.sc.ko + ' · ' : '') + TVS.dateLabel() + ' · ' + r.n + '문장 · 평균 ' + r.avg + '점',
      body: body,
      foot: '<button class="btn ghost" id="rcAll">🔊 전체 듣기</button>' +
        '<button class="btn ghost" id="rcBack">‹ 부스로</button>' +
        '<button class="btn amber" style="flex:1" id="rcAgain">↺ 한 번 더</button>',
      after: bindRecap
    });
  }
  function bindRecap() {
    var R = recapState; if (!R) return;
    shBody.querySelectorAll('[data-rc-say]').forEach(function (b) {
      b.onclick = function () {
        var it = R.r.items[+b.getAttribute('data-rc-say')];
        if (it) TVOICE.say(it.natural);
      };
    });
    shBody.querySelectorAll('[data-rc-mic]').forEach(function (b) {
      b.onclick = function () { followAlong(+b.getAttribute('data-rc-mic'), b); };
    });
    if ($('rcAll')) $('rcAll').onclick = playAllRecap;
    if ($('rcBack')) $('rcBack').onclick = function () { if (R.back) R.back(); else close(); };
    if ($('rcAgain')) $('rcAgain').onclick = function () { if (R.again) R.again(); else close(); };
  }
  function followAlong(i, btn) {
    var R = recapState; if (!R) return;
    var it = R.r.items[i]; if (!it) return;
    var out = $('rcHeard' + i);
    if (!TVOICE.sttOk()) {
      TVOICE.say(it.natural);
      if (out) out.innerHTML = '소리 내어 3번 따라 해 보세요<small>이 브라우저는 음성 인식이 제한됩니다</small>';
      return;
    }
    if (btn.__mic) { try { btn.__mic.stop(); } catch (e) { } btn.__mic = null; return; }
    if (out) out.innerHTML = '듣는 중…';
    btn.__mic = TVOICE.listen({
      lang: 'en-US',
      onfinal: function (t) {
        var sim = TCOACH.similarity(t, it.natural);
        var ok = sim >= 0.6;
        TCOACH.follow(ok);
        if (ok) {
          sfx('ok');
          missionStep('recap');
          if (out) out.innerHTML = '✓ 잘 했어요! (' + Math.round(sim * 100) + '%)<small>“' + esc(t) + '”</small>';
        } else {
          sfx('err');
          if (out) { out.className = 'heard bad'; out.innerHTML = '△ 조금 더! (' + Math.round(sim * 100) + '%)<small>“' + esc(t) + '”</small>'; }
        }
      },
      onstate: function (s) {
        if (s === 'listening') { if (out) out.innerHTML = '🎙️ 듣는 중…'; }
        if (s === 'error' || s === 'silent' || s === 'ended' || s === 'stopped') {
          btn.__mic = null;
          if (out && /듣는 중/.test(out.innerHTML)) out.innerHTML = '';
        }
      },
      onerror: function (err) {
        btn.__mic = null;
        if (out) out.innerHTML = err === 'not-allowed' ? '마이크 권한을 허용해 주세요' : '다시 한 번 눌러 주세요';
      }
    });
    sfx('ok');
  }
  function playAllRecap() {
    var R = recapState; if (!R) return;
    var items = R.r.items, i = 0;
    toast('🔊 원어민 표현을 차례로 들려드립니다', '🔊');
    function next() {
      if (i >= items.length) return;
      var it = items[i++];
      TVOICE.say(it.natural, {
        onend: function () { setTimeout(next, 400); },
        onerror: function () { setTimeout(next, 200); }
      });
    }
    next();
  }
  function callRecapMiniHtml() {
    if (!call || !call.turns || !call.turns.length) {
      return '<div class="miniH">📋 오늘의 스피킹 리캡</div><div class="note">통화에서 문장을 말하면, 대화를 끊지 않고 여기에 한 번에 정리해 드립니다.</div>';
    }
    var r = TCOACH.recap(call.turns);
    return '<div class="miniH">📋 오늘의 스피킹 리캡<span class="sp"></span><span class="x">' + r.n + '문장 · 평균 ' + r.avg + '점</span></div>' +
      '<div class="rcList">' + r.items.slice(0, 4).map(function (it, i) {
        return '<div class="rcTurn"><span class="rcN">' + (i + 1) + '</span>' +
          '<div class="rcRow"><span class="k me">내가 말한</span><span class="t">' + esc(it.raw) + '</span></div>' +
          '<div class="rcRow nat"><span class="k nat">' + (it.fromModel ? '원어민' : '다듬으면') + '</span><span class="t">' + esc(it.natural) + '</span></div>' +
          (it.point ? '<div class="rcPoint"><b>🎯</b><span>' + esc(it.point) + '</span></div>' : '') + '</div>';
      }).join('') + '</div>' +
      '<button class="btn ghost sm" id="crRecapBtn" style="margin-top:8px">📋 문장별 리캡 · 따라 말하기</button>';
  }

  /* ============================================================
     🧩 3초 문장 조립 드릴 — 어순 블록 → 바로 소리 내어 말하기
     ============================================================ */
  var asmState = null;
  var WORD_HINT = {
    could: '부탁은 Could로 시작해요.', would: '공손한 요청은 Would로 시작해요.',
    do: '있냐고 물을 때는 Do you have ~?로 시작해요.', is: 'Is there ~? 처럼 be동사로 시작하기도 해요.',
    what: '의문사 What이 먼저 옵니다.', how: '의문사 How가 먼저 옵니다.', where: '의문사 Where가 먼저 옵니다.',
    i: '주어 I가 먼저 옵니다.', im: '주어와 be동사가 먼저 옵니다.', we: '주어 We가 먼저 옵니다.'
  };
  function wordHint(exp) {
    var k = String(exp || '').toLowerCase().replace(/[^a-z’']/g, '');
    return WORD_HINT[k] || (exp ? '이번엔 ‘' + exp + '’ 차례에 가까워요.' : '앞에서 말한 단어 다음에 자연스럽게 이어지는 단어를 골라 보세요.');
  }
  function openAssemble(scId, boothId) {
    var sc = (scId && TVS.scenarioById(scId)) || TVS.getBooths()[0].scenario;
    var q = TCOACH.drillQueue(sc, 3);
    if (!q.length) { toast('조립할 문장을 찾지 못했습니다', '🧩'); return; }
    asmState = { sc: sc, boothId: boothId || currentBoothId, queue: q, i: 0, ok: 0,
      round: TCOACH.countDrill(), placed: [], blocks: [], misses: 0, stage: 'build', counted: {} };
    loadAsm();
  }
  function loadAsm() {
    var a = asmState; if (!a) return;
    if (a.i >= a.queue.length) { asmDone(); return; }
    a.placed = []; a.misses = 0; a.stage = 'build';
    a.blocks = TCOACH.blocks(a.queue[a.i], a.round + a.i);
    var d = a.queue[a.i];
    show({
      view: 'assemble', cls: 'narrow', kicker: '3-SECOND SENTENCE BUILD',
      title: '🧩 3초 문장 조립',
      sub: TVS.dateLabel() + ' · ' + esc(a.sc.ko) + ' · ' + (a.i + 1) + ' / ' + a.queue.length + '문제 · ' + esc(d.tag || '문장'),
      body: asmCardHtml(), foot: asmFootHtml(), after: bindAsm
    });
  }
  function asmCardHtml() {
    var a = asmState, d = a.queue[a.i];
    var slots = a.placed.length ? a.placed.map(function (p, i) {
      return '<span class="slot cur" data-slot="' + i + '">' + esc(p.w) + '</span>';
    }).join('') : '<span class="ph">아래 단어를 어순대로 톡톡 눌러 보세요</span>';
    var used = {};
    a.placed.forEach(function (p) { used[p.i] = 1; });
    var blocks = a.blocks.map(function (b, k) {
      return '<button class="blk' + (used[b.i] ? ' used' : '') + '" data-blk="' + k + '">' + esc(b.w) + '</button>';
    }).join('');
    var prog = a.queue.map(function (_, i) { return '<i class="' + (i <= a.i ? 'on' : '') + '"></i>'; }).join('');
    return '<div class="asmCard">' +
      '<div class="asmTop"><span class="tag">' + esc(d.tag || '문장 조립') + '</span><span class="sp"></span><span class="n">' + (a.i + 1) + ' / ' + a.queue.length + '</span></div>' +
      '<div class="asmKo">' + esc(d.ko) + '</div>' +
      '<div class="asmMeta">영어 단어를 어순대로 톡톡 누르면 문장이 완성됩니다 · 틀려도 괜찮아요, 바로 힌트를 드려요</div>' +
      '<div class="asmSlots" id="asmSlots">' + slots + '</div>' +
      '<div class="asmBlocks" id="asmBlocks">' + blocks + '</div>' +
      '<div class="asmHint hidden" id="asmHint"></div>' +
      '<div class="asmProgress">' + prog + '</div>' +
      '<div id="asmSayBox"></div>' +
      '</div>';
  }
  function asmFootHtml() {
    var a = asmState;
    if (a.stage === 'say') {
      return '<button class="btn ghost" id="asmSkip">다음 문장 ›</button>' +
        '<button class="btn amber" style="flex:1" id="asmCheck">말한 문장 채점</button>';
    }
    return '<button class="btn ghost" id="asmHintBtn">힌트</button>' +
      '<button class="btn ghost" id="asmSkip">건너뛰기</button>' +
      '<span style="flex:1"></span><span style="font-size:10px;color:var(--muted)">단어를 눌러 조립</span>';
  }
  function bindAsm() {
    var a = asmState; if (!a) return;
    bindMics(sheet);
    speakBtns(sheet);
    var skip = $('asmSkip');
    if (skip) skip.onclick = function () { a.i++; loadAsm(); };
    var hb = $('asmHintBtn');
    if (hb) hb.onclick = function () {
      var box = $('asmHint'); if (!box) return;
      box.classList.remove('hidden');
      box.innerHTML = '<b>힌트</b> ' + esc(a.queue[a.i].hint);
    };
    shBody.querySelectorAll('[data-blk]').forEach(function (b) {
      b.onclick = function () { tapBlock(+b.getAttribute('data-blk')); };
    });
    shBody.querySelectorAll('[data-slot]').forEach(function (s) {
      s.onclick = function () { removeSlot(+s.getAttribute('data-slot')); };
    });
    var chk = $('asmCheck');
    if (chk) chk.onclick = checkAsmSay;
    if (a.stage === 'say') enterSay(true);
  }
  function tapBlock(k) {
    var a = asmState; if (!a || a.stage !== 'build') return;
    var b = a.blocks[k]; if (!b) return;
    if (a.placed.some(function (p) { return p.i === b.i; })) return;
    var d = a.queue[a.i];
    var r = TCOACH.checkWord(d, a.placed, b);
    if (!r.ok) {
      a.misses++;
      TCOACH.weakAdd(d.id, d.ko);
      var el = shBody.querySelector('[data-blk="' + k + '"]');
      if (el) { el.classList.add('shake'); setTimeout(function () { el.classList.remove('shake'); }, 360); }
      var box = $('asmHint');
      if (box) {
        box.classList.remove('hidden');
        var msg = a.misses === 1 ? ('순서가 조금 달라요. ' + wordHint(r.expected))
          : a.misses === 2 ? ('한 번 더 — ' + esc(d.hint))
            : ('다음엔 <b>' + esc(r.expected || '') + '</b> 차례예요. 그 단어를 눌러 보세요.');
        box.innerHTML = '<b>🎯 부드러운 힌트</b> ' + msg + ' <span style="color:var(--muted)">(약점은 복습 목록에 저장했어요)</span>';
      }
      sfx('err');
      return;
    }
    a.placed.push(b);
    sfx('ok');
    var slots = $('asmSlots');
    if (slots) {
      if (a.placed.length === 1) slots.innerHTML = '';
      var sp = document.createElement('span');
      sp.className = 'slot cur';
      sp.setAttribute('data-slot', String(a.placed.length - 1));
      sp.textContent = b.w;
      slots.appendChild(sp);
    }
    var bel = shBody.querySelector('[data-blk="' + k + '"]');
    if (bel) bel.classList.add('used');
    var hint = $('asmHint'); if (hint) hint.classList.add('hidden');
    if (r.done) {
      a.stage = 'say';
      enterSay(false);
      toast('문장 완성! 이제 입으로 직접 말해 보세요', '🧩');
    }
  }
  function removeSlot(i) {
    var a = asmState; if (!a || a.stage !== 'build') return;
    if (i == null || i < 0 || i >= a.placed.length) return;
    a.placed.splice(i, 1);
    var slots = $('asmSlots');
    if (slots) {
      slots.innerHTML = a.placed.length ? a.placed.map(function (p, j) {
        return '<span class="slot cur" data-slot="' + j + '">' + esc(p.w) + '</span>';
      }).join('') : '<span class="ph">아래 단어를 어순대로 톡톡 눌러 보세요</span>';
      slots.querySelectorAll('[data-slot]').forEach(function (s) {
        s.onclick = function () { removeSlot(+s.getAttribute('data-slot')); };
      });
    }
    shBody.querySelectorAll('[data-blk]').forEach(function (b) {
      var i2 = +b.getAttribute('data-blk');
      var bb = a.blocks[i2];
      if (!bb) return;
      b.classList.toggle('used', a.placed.some(function (p) { return p.i === bb.i; }));
    });
  }
  function asmSayHtml() {
    var a = asmState; if (!a) return '';
    var d = a.queue[a.i];
    return '<div class="asmSay"><div class="h">🗣️ 방금 만든 문장을 입으로 직접 말해 보세요!</div>' +
      '<div class="s">마이크로 말하거나 아래에 그대로 적어 주세요. 발음이 조금 달라도 괜찮아요.</div>' +
      '<div class="target">“' + esc(d.en) + '”</div>' +
      '<div class="btns"><button data-say-ai="' + esc(d.en) + '">🔊 원어민 발음</button>' +
      '<button data-mic="en-US">🎤 말하기</button></div>' +
      '<div class="ttWrap" style="margin-top:9px"><textarea class="ttInput" id="asmInput" placeholder="말한 문장을 그대로 적어도 됩니다"></textarea></div>' +
      '<div class="res" id="asmRes"></div></div>';
  }
  function enterSay(rebind) {
    var a = asmState; if (!a) return;
    var box = $('asmSayBox'); if (!box) return;
    box.innerHTML = asmSayHtml();
    bindMics(box);
    speakBtns(box);
    shFoot.style.display = 'flex';
    shFoot.innerHTML = asmFootHtml();
    var sk = $('asmSkip'); if (sk) sk.onclick = function () { a.i++; loadAsm(); };
    var ck = $('asmCheck'); if (ck) ck.onclick = checkAsmSay;
    try { box.scrollIntoView({ block: 'nearest' }); } catch (e) { }
  }
  function checkAsmSay() {
    var a = asmState; if (!a) return;
    var d = a.queue[a.i];
    var t = $('asmInput');
    var text = t ? String(t.value || '').trim() : '';
    if (!text) { toast('문장을 말하거나 적어 주세요', '🗣️'); return; }
    var sim = TCOACH.similarity(text, d.en);
    var res = TVS.grade(text, { level: 'A2', minWords: 3, mode: 'drill' });
    var ok = sim >= 0.6 || res.score >= 60;
    var out = $('asmRes');
    if (ok) {
      sfx('ok');
      TCOACH.weakHit(d.id);
      try { TPAT.record(text, { mode: 'drill', sc: a.sc.id, score: res.score }); } catch (e) { }
      if (!a.counted[d.id]) { a.counted[d.id] = 1; a.ok++; }
      missionStep('assemble');
      if (out) out.innerHTML = '✓ 입에 붙었어요! · 일치도 ' + Math.round(sim * 100) + '% · ' + res.score + '점' +
        '<small>“' + esc(text) + '” → “' + esc(d.en) + '”</small>';
    } else {
      sfx('err');
      if (out) out.innerHTML = '△ 거의 다 왔어요 · 일치도 ' + Math.round(sim * 100) + '%' +
        '<small>원어민 발음을 한 번 듣고 다시 말해 보세요 · “' + esc(d.en) + '”</small>';
      TVOICE.say(d.en);
    }
    shFoot.innerHTML = '<button class="btn ghost" id="asmRetry">다시 말하기</button>' +
      '<button class="btn amber" style="flex:1" id="asmNext">' + (a.i + 1 >= a.queue.length ? '조립 마치기 ›' : '다음 문장 ›') + '</button>';
    var rt = $('asmRetry');
    if (rt) rt.onclick = function () { if (out) out.innerHTML = ''; if (t) { t.value = ''; try { t.focus(); } catch (e) { } } };
    var nx = $('asmNext');
    if (nx) nx.onclick = function () { a.i++; loadAsm(); };
  }
  function asmDone() {
    var a = asmState;
    var m = TCOACH.mission();
    var weak = TCOACH.weakList().slice(0, 4);
    show({
      view: 'assemble-done', cls: 'narrow', kicker: 'BUILD COMPLETE', title: '✅ 3초 문장 조립 완료',
      sub: a.ok + ' / ' + a.queue.length + '문장 성공 · ' + TVS.dateLabel(),
      body: '<div class="callRepHero"><div class="em">🧩</div><div class="tx"><div class="a">' + a.ok + ' / ' + a.queue.length + '</div>' +
        '<div class="b">' + (a.ok >= a.queue.length ? '완벽합니다. 어순이 입에 붙었어요.' : '틀린 문장은 약점으로 저장해 두었습니다. 내일 다시 꺼내 드릴게요.') + '</div></div></div>' +
        '<div class="kv" style="margin-top:11px">' +
        '<div class="c"><div class="l">연속 학습</div><div class="v">' + TCOACH.streak() + '<small>일</small></div><div class="d">오늘 미션 ' + m.doneCount + '/3</div></div>' +
        '<div class="c"><div class="l">복습 대기</div><div class="v">' + TCOACH.weakDue().length + '<small>개</small></div><div class="d">망각곡선 기준</div></div></div>' +
        (weak.length ? '<div class="miniH">🎯 저장된 약점<span class="sp"></span><span class="x">다음에 다시</span></div>' +
          '<div class="focusChips">' + weak.map(function (w) { return '<span class="fchip">🔁 ' + esc(w.label) + ' · ' + w.n + '회</span>'; }).join('') + '</div>' : '') +
        '<div class="note" style="margin-top:10px">방금 만든 문장은 부스 롤플레잉에서 그대로 써먹을 수 있습니다. 한 번 더 돌리면 더 오래 남습니다.</div>',
      foot: '<button class="btn ghost" id="asmAgain">↺ 한 번 더</button>' +
        '<button class="btn ghost" id="asmBooth">🎙️ 부스로</button>' +
        '<button class="btn amber" style="flex:1" id="asmGram">📚 패턴 연습</button>',
      after: function () {
        if ($('asmAgain')) $('asmAgain').onclick = function () { openAssemble(a.sc.id, a.boothId); };
        if ($('asmBooth')) $('asmBooth').onclick = function () { openBooth(a.boothId); };
        if ($('asmGram')) $('asmGram').onclick = function () { openGrammar(); };
      }
    });
  }

  /* speech synthesis helpers (다른 화면에서도 사용) */
  function speak(text, opts) { return TVOICE.say(text, opts); }
  function stopSpeak() { TVOICE.stop(); }
  function stopListen() {
    if (call && call.handle) { try { call.handle.stop(); } catch (e) { } call.handle = null; call.listening = false; }
    if (micHandle) { try { micHandle.stop(); } catch (e) { } micHandle = null; }
  }

  /* ============================================================
     WEEKLY CONSULTATION (상담실장 + 총괄 원장)
     ============================================================ */
  function consultRoomView() {
    return {
      title: '🤝 VIP 접견실 · 주간 총괄 상담', sub: '상담실장 지젤 · 주 1회 총괄 원장 피드백',
      body: '<div id="consultBody"></div>',
      foot: '',
      after: function () { renderConsult(); }
    };
  }
  function openConsult() {
    show({
      view: 'consult', cls: 'wide', kicker: 'WEEKLY VIP SESSION',
      title: '🤝 주간 총괄 상담 &amp; 피드백', sub: '상담실장 지젤이 접수하고, 윤아 총괄 원장이 직접 답합니다.',
      body: '<div class="staffHero" style="margin-bottom:6px"><img src="' + PORTRAITS['c_concierge'] + '" alt="">' +
        '<div class="tx"><div class="r">상담실장 · VIP 컨시어지 겸 상담실장</div><div class="n">지젤<em>Giselle</em></div>' +
        '<div class="b">이번 주 기록을 정리해 두었습니다. 집중하고 싶은 상황만 골라 주시면 원장님께 바로 올립니다.</div></div></div>' +
        '<div id="consultBody"></div>',
      foot: '',
      after: function () { renderConsult(); }
    });
  }

  function renderConsult() {
    var box = $('consultBody'); if (!box) return;
    var w = TVS.weekSummary();
    var focus = {}, note = '';
    var logHtml = S.feedback.slice().reverse().map(function (f) {
      var names = (f.focus || []).map(function (id) { var m = TVS.focusMeta(id); return m ? m.label : id; }).join(' · ');
      return '<div class="clog"><div class="d">' + f.d + ' · 주간 상담</div><div class="a">🎯 ' + esc(names || '목표 미지정') + '</div>' +
        (f.note ? '<div class="r">“' + esc(f.note) + '”</div>' : '') +
        '<div class="t">👑 원장 반응 · ' + esc(f.reaction) + '</div></div>';
    }).join('');

    box.innerHTML =
      '<div class="miniH" style="margin-top:2px">📅 이번 주 레벨 진단 요약<span class="sp"></span><span class="x">' + TVS.dateLabel() + ' 기준</span></div>' +
      '<div class="weekSummary">' +
      '<div class="ws"><div class="v">' + w.days + '<small>일</small></div><div class="l">총 학습 일수</div></div>' +
      '<div class="ws"><div class="v">' + w.avg + '<small>점</small></div><div class="l">평균 테스트 점수</div></div>' +
      '<div class="ws"><div class="v">' + (w.delta >= 0 ? '+' : '') + w.delta + '<small>점</small></div><div class="l">주간 상승폭</div></div>' +
      '</div>' +
      '<div class="twoCol">' +
      '<div class="swCard"><div class="h">💪 강점</div><ul>' + w.strong.map(function (s) { return '<li>' + s + ' 상황에서 표현이 안정적</li>'; }).join('') + '</ul></div>' +
      '<div class="swCard"><div class="h warn">🎯 보완 포인트</div><ul>' + w.weakPoints.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul></div>' +
      '</div>' +
      '<div class="miniH">🎯 앞으로 집중하고 싶은 상황<span class="sp"></span><span class="x">복수 선택</span></div>' +
      '<div class="focusChips" id="focusChips">' + FOCUS_OPTIONS.map(function (f) {
        return '<button class="fchip" data-focus="' + f.id + '">' + f.emoji + ' ' + f.label + '</button>';
      }).join('') + '</div>' +
      '<div class="ftextWrap"><textarea class="ftext" id="focusNote" placeholder="예: 12월 삿포로 여행에서 호텔·이자카야 상황을 자신 있게 말하고 싶어요. (선택)"></textarea>' + micHtml('ko-KR', 'micSm') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button class="btn green" id="saveFeedback" style="flex:1">👑 총괄 원장에게 주간 피드백 남기기</button>' +
      '<a class="btn ghost" id="consultCall" href="pickle://call" style="flex:0 0 auto">📞 주간 상담 전화</a></div>' +
      '<div class="note" style="margin-top:7px">* 저장하면 윤아 원장이 커리큘럼과 오늘의 부스 추천 가중치를 즉시 수정합니다.</div>' +
      '<div id="reactionBox"></div>' +
      '<div class="miniH" style="margin-top:16px">🗂 상담 로그<span class="sp"></span><span class="x">' + S.feedback.length + '건</span></div>' +
      '<div class="consultLog">' + logHtml + '</div>';

    bindMics(box);
    box.querySelectorAll('[data-focus]').forEach(function (el) {
      el.onclick = function () {
        var id = el.getAttribute('data-focus');
        if (focus[id]) { delete focus[id]; el.classList.remove('on'); }
        else { focus[id] = 1; el.classList.add('on'); }
      };
    });
    $('saveFeedback').onclick = function () {
      var ids = Object.keys(focus);
      if (!ids.length) { toast('집중하고 싶은 상황을 하나 이상 골라 주세요', '🎯'); return; }
      var entry = TVS.saveFeedback(ids, ($('focusNote').value || '').trim());
      if (!entry) return;
      sfx('ok');
      renderSide();
      TVE.refresh();
      var names = ids.slice(0, 2).map(function (id) { var m = TVS.focusMeta(id); return m ? m.label : id; }).join(' · ');
      $('reactionBox').innerHTML = '<div class="reaction"><div class="em">👑</div><div class="tx">' +
        '<div class="a">총괄 원장 · 윤아</div><div class="b">“' + esc(names) + ' 비중을 상향 반영했습니다. 이번 주 커리큘럼과 오늘의 부스 추천을 바로 수정했어요. 수요일 저녁에 짧게 통화로 확인하시죠.”</div>' +
        '<div class="b" style="color:#8FC0A4;margin-top:5px">✓ ' + esc(entry.reaction) + '</div></div></div>';
      toast('👑 원장님이 커리큘럼·부스 추천을 즉시 수정했습니다', '✅');
      var lg = box.querySelector('.consultLog');
      if (lg) {
        var names2 = ids.map(function (id) { var m = TVS.focusMeta(id); return m ? m.label : id; }).join(' · ');
        lg.insertAdjacentHTML('afterbegin', '<div class="clog"><div class="d">' + entry.d + ' · 주간 상담</div><div class="a">🎯 ' + esc(names2) + '</div>' +
          (entry.note ? '<div class="r">“' + esc(entry.note) + '”</div>' : '') +
          '<div class="t">👑 원장 반응 · ' + esc(entry.reaction) + '</div></div>');
      }
      var cnt = box.querySelector('.miniH .x');
      if (cnt && /건/.test(cnt.textContent)) cnt.textContent = S.feedback.length + '건';
      box.querySelectorAll('[data-focus]').forEach(function (el) { el.classList.remove('on'); });
      $('focusNote').value = '';
      focus = {};
      /* surface the change in the office itself */
      flashDirectorNote(entry);
    };
  }

  function flashDirectorNote(entry) {
    var box = $('directorNote');
    $('dnBody').innerHTML = '<b>' + esc(entry.reaction) + '</b><br>오늘의 부스 추천을 다시 계산했습니다. 원장 추천 부스를 확인해 보세요.';
    $('dnFoot').innerHTML = '👑 윤아 총괄 원장 · 방금';
    box.classList.remove('hidden');
    box.style.transform = 'translateY(6px) scale(.98)';
    setTimeout(function () { box.style.transform = ''; }, 380);
    $('rotHint').textContent = '원장 추천 반영 · ' + TVS.dateLabel();
  }

  /* ============================================================
     CURRICULUM UPGRADE PROPOSAL · 이투니님 결재
     ============================================================ */
  var proposalPick = 'A', lastProposalAt = 0;
  function renderProposalBadge() {
    var b = $('proposalBadge'); if (!b) return;
    var p = S.pendingProposal;
    if (p) { $('pbVer').textContent = p.ver; b.classList.add('on'); }
    else b.classList.remove('on');
  }
  function announceProposal(reason, msg) {
    var p = S.pendingProposal || TVS.queueProposal(reason);
    lastProposalAt = new Date().getTime();
    renderProposalBadge();
    if (msg) toast(msg, '✨');
    return p;
  }
  function openProposal() {
    var p = S.pendingProposal || TVS.queueProposal('manual');
    renderProposalBadge();
    proposalPick = p.options[0].id;
    var w = TVS.weekSummary();
    show({
      view: 'proposal', cls: 'wide', kicker: 'CURRICULUM UPGRADE · 결재 요청',
      title: '✨ 커리큘럼 업그레이드 제안 <em style="font-style:normal;font-size:13px;color:var(--amber)">' + p.ver + '</em>',
      sub: '윤아 원장 · 전담 스쿼드 6인 토론 요약 · 이투니님 결재 대기',
      body:
        '<div class="prSummary"><div class="h">🗒️ 스쿼드 토론 요약</div><div class="b">' + esc(p.summary) + '</div></div>' +
        '<div class="kv" style="margin-top:11px">' +
        '<div class="c"><div class="l">주간 평균</div><div class="v">' + w.avg + '<small>점</small></div><div class="d">최근 6일</div></div>' +
        '<div class="c"><div class="l">상승폭</div><div class="v">' + (w.delta >= 0 ? '+' : '') + w.delta + '<small>점</small></div><div class="d">' + (w.delta >= 0 ? '상승 중' : '조정 필요') + '</div></div>' +
        '<div class="c"><div class="l">보완 포인트</div><div class="v" style="font-size:13px;letter-spacing:-.02em">' + esc(p.weak) + '</div><div class="d">분석실 추적 중</div></div>' +
        '</div>' +
        '<div class="miniH">💬 직원 토론</div>' +
        '<div class="prTalk">' + p.discussion.map(function (d) {
          var st = staffById(d[0]) || { name: d[0], photo: 'd_principal' };
          return '<div class="row"><img src="' + PORTRAITS[st.photo] + '" alt=""><div class="tx"><div class="e">' + esc(st.name || d[0]) + '</div>' +
            '<div class="k">' + esc(d[1]) + '</div></div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">🎛️ 업그레이드 안 2개<span class="sp"></span><span class="x">1개 선택 후 승인</span></div>' +
        '<div class="prOpts">' + p.options.map(function (o) {
          return '<button class="prOpt' + (o.id === proposalPick ? ' on' : '') + '" data-opt="' + o.id + '">' +
            '<div class="hd"><span class="e">' + o.emoji + '</span><span class="n">' + o.id + '안 · ' + esc(o.name) + '</span><span class="rd"></span></div>' +
            '<div class="d">' + esc(o.desc) + '</div>' +
            '<div class="fk">' + o.focus.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div>' +
            '<div class="ef">→ ' + esc(o.effect) + '</div></button>';
        }).join('') + '</div>' +
        '<div class="note" style="margin-top:9px">승인하면 오늘의 부스 추천 가중치와 커리큘럼 버전이 <b>즉시</b> 바뀝니다. 언제든 주간 상담에서 다시 조정할 수 있습니다.</div>',
      foot: '<button class="btn ghost" id="prLater">나중에</button><button class="btn amber" style="flex:1" id="prOk">✓ 선택한 안으로 승인</button>',
      after: function () {
        shBody.querySelectorAll('[data-opt]').forEach(function (el) {
          el.onclick = function () {
            proposalPick = el.getAttribute('data-opt');
            shBody.querySelectorAll('[data-opt]').forEach(function (x) { x.classList.toggle('on', x === el); });
          };
        });
        $('prLater').onclick = function () { close(); };
        $('prOk').onclick = function () { approveProposal(); };
      }
    });
  }
  function approveProposal() {
    var before = TVS.getBooths().map(function (b) { return b.scenario.id; });
    var res = TVS.applyProposal(proposalPick);
    if (!res) { toast('결재할 제안이 없습니다', '✨'); return; }
    sfx('ok');
    renderSide(); renderProposalBadge(); TVE.refresh();
    toast('✨ 커리큘럼 ' + res.ver + ' 적용 완료 · ' + res.option.short, '✨');
    var bl = TVS.getBooths();
    var changed = bl.filter(function (b, i) { return before[i] !== b.scenario.id; }).length;
    show({
      view: 'proposal-done', cls: 'wide', kicker: 'CURRICULUM APPLIED',
      title: '✅ 커리큘럼 ' + res.ver + ' 적용 완료',
      sub: res.from + ' → ' + res.ver + ' · 선택한 안: ' + res.option.name,
      body: '<div class="prSummary ok"><div class="h">👑 윤아 총괄 원장</div><div class="b">“' + esc(res.option.short) + ' 방향으로 바로 반영했습니다. 오늘 부스 추천을 다시 계산했으니, 아래에서 확인해 보세요.”</div></div>' +
        '<div class="miniH" style="margin-top:13px">🎙️ 새로 바뀐 오늘의 부스<span class="sp"></span><span class="x">' + (changed ? changed + '곳 교체' : '구성 유지 · 추천 갱신') + '</span></div>' +
        '<div class="qa">' + bl.map(function (b) {
          return '<div class="row"><div class="av a">' + b.scenario.emoji + '</div><div class="tx"><div class="e">부스 ' + b.booth.n + ' · ' + b.scenario.ko +
            (b.rec ? ' <span class="rec">원장 추천</span>' : '') + '</div><div class="k">' + b.scenario.en + ' · ' + b.scenario.level + ' · ' + b.scenario.minutes + '분</div></div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">🎯 집중 방향</div><div class="focusChips">' + res.option.focus.map(function (f) {
          return '<button class="fchip on">' + esc(f) + '</button>';
        }).join('') + '</div>' +
        '<div class="note" style="margin-top:10px">커리큘럼 버전이 ' + res.ver + '로 갱신되었습니다 · 다음 제안은 직원 토론이나 일일 테스트 이후에 도착합니다.</div>',
      foot: '<button class="btn ghost" id="prClose">닫기</button><button class="btn amber" style="flex:1" id="prBooth">🎙️ 오늘의 부스로 연습</button>',
      after: function () {
        $('prClose').onclick = function () { close(); };
        $('prBooth').onclick = function () { openBooth(bl[0].booth.id); };
      }
    });
  }

  /* ============================================================
     엄격 채점 결과 카드 (롤플레잉 · 전화 · 드릴 공통)
     ============================================================ */
  var BAND_CLS = { excellent: 'b-exc', good: 'b-good', fair: 'b-fair', weak: 'b-weak', poor: 'b-poor' };
  function bandCls(score) {
    var b = TVS.bandOf(score);
    return BAND_CLS[b.key] || 'b-fair';
  }
  function areaBarsHtml(areas) {
    var rows = [['문법', areas.grammar], ['어휘', areas.vocabulary], ['유창성', areas.fluency], ['맥락', areas.context]];
    return '<div class="areaBars">' + rows.map(function (r) {
      return '<div class="ab"><span class="l">' + r[0] + '</span><span class="tr"><span class="fl" style="width:' + Math.max(2, r[1]) + '%"></span></span><span class="v">' + r[1] + '</span></div>';
    }).join('') + '</div>';
  }
  /* 문장 끝 구두점·첫 글자 대소문자만 다른 경우는 ‘교정’으로 보지 않는다.
     음성·모바일 입력은 마침표 없이 들어오므로, 마침표를 붙였는지로 교정 카드를 띄우지 않는다. */
  function sameSentence(a, b) {
    function n(x) {
      return String(x == null ? '' : x).toLowerCase()
        .replace(/[\s.!?。？！…,]+$/, '').replace(/\s+/g, ' ').trim();
    }
    return n(a) === n(b);
  }
  function issuesHtml(res, max) {
    var list = (res.issues || []).filter(function (i) { return i.kind !== '표기' || i.tag === '철자'; });
    if (!list.length) return '';
    return list.slice(0, max || 3).map(function (i) {
      return '<div class="fix"><span class="k ' + (i.kind === '문법' ? 'k-g' : i.kind === '문맥' ? 'k-c' : i.kind === '어휘' ? 'k-v' : 'k-f') + '">' + esc(i.kind) + '</span>' +
        '<span>' + esc(i.msg) + '</span><span class="ded">-' + (i.w || 0) + '</span></div>';
    }).join('');
  }
  function strictCardHtml(res, rec, opts) {
    opts = opts || {};
    var b = res.band || TVS.bandOf(res.score);
    var h = '<div class="hd">' + (opts.title || 'STRICT FEEDBACK') + ' <span class="sp"></span>' +
      '<span class="sc"><span class="scBadge ' + bandCls(res.score) + '">' + res.score + '점</span> ' + b.label + '</span></div>';
    h += areaBarsHtml(res.areas);
    h += issuesHtml(res, opts.maxIssues || 3);
    if (res.corrected && !res.korean && !sameSentence(res.corrected, opts.raw)) {
      h += '<div class="fix"><span class="k">교정</span><span>“' + esc(res.corrected) + '”</span></div>';
    }
    if (res.model && opts.model !== false) h += '<div class="fix"><span class="k">모범</span><span>“' + esc(res.model) + '”</span></div>';
    if (rec && rec.ids && rec.ids.length) {
      var labels = TPAT.describe(rec.ids.filter(function (x) { return x !== 'misc'; })).slice(0, 2);
      if (labels.length) h += '<div class="fix patLine"><span class="k">패턴</span><span>📚 ' + esc(labels.join(' · ')) + ' 누적</span></div>';
    }
    return h;
  }
  /* 지금 물어본 질문(기대 키워드) — 문맥 채점에 사용 */
  function askOf(sess) {
    try {
      if (!sess || sess.mode === 'free' || !sess.path || !sess.path.length) return null;
      var i = Math.min(Math.max(0, (sess.turn || 1) - 1), sess.path.length - 1);
      var st = sess.path[i];
      if (!st) return null;
      return { ai: st.ai, k: st.k && st.k.length ? st.k : null };
    } catch (e) { return null; }
  }

  /* ============================================================
     결과 공유 (복사 · 메일 · 문자 · 공유 카드)
     ============================================================ */
  var SHARE_MAIL = 'hooha0618@naver.com';
  function mailtoUrl(subject, text) {
    return 'mailto:' + SHARE_MAIL + '?subject=' + encodeURIComponent(subject || 'TUNNI VIP ENGLISH 결과') +
      '&body=' + encodeURIComponent(String(text || '').slice(0, 1800));
  }
  function smsUrl(text) {
    return 'sms:?&body=' + encodeURIComponent(String(text || '').slice(0, 900));
  }
  function copyText(text) {
    var done = function () { toast('📋 결과를 클립보드에 복사했습니다', '📋'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { copyFallback(text, done); });
        return true;
      }
    } catch (e) { }
    return copyFallback(text, done);
  }
  function copyFallback(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
      return true;
    } catch (e) {
      toast('복사가 막혔어요. 아래 미리보기에서 길게 눌러 복사해 주세요', '📋');
      return false;
    }
  }
  function goShare(url) {
    try {
      var a = document.createElement('a');
      a.href = url; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { document.body.removeChild(a); } catch (e) { } }, 400);
    } catch (e) { try { window.location.href = url; } catch (e2) { } }
  }
  function shareRowHtml(kind) {
    return '<div class="shareRow" data-share="' + kind + '">' +
      '<button class="btn ghost sm sbtn" data-share-act="copy">📋 결과 복사</button>' +
      '<button class="btn ghost sm sbtn" data-share-act="mail">✉️ 이메일로 보내기</button>' +
      '<button class="btn ghost sm sbtn" data-share-act="sms">💬 문자로 보내기</button>' +
      '<button class="btn amber sm sbtn" data-share-act="card">📤 결과 공유 카드</button></div>';
  }
  function cutText(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
  /* 공유 카드용 압축본 — 카드 한 장에 핵심만 담는다 */
  function allHandsCardText(plan) {
    var L = [];
    L.push('[안건]');
    L.push('· 판정 ' + plan.level + ' ' + plan.score + '점 · 최근 6회 평균 ' + plan.avg + '점 (' + (plan.delta >= 0 ? '+' : '') + plan.delta + ')');
    L.push('· 4축 문법 ' + plan.areas.grammar + ' · 어휘 ' + plan.areas.vocabulary + ' · 유창성 ' + plan.areas.fluency + ' · 맥락 ' + plan.areas.context);
    L.push('· 취약 ' + plan.weak.join(' · '));
    L.push('');
    L.push('[팀 의견]');
    plan.opinions.forEach(function (o) {
      var st = staffById(o.id);
      L.push('· ' + (st ? st.name : o.id) + ': ' + cutText(o.line, 62));
    });
    L.push('');
    L.push('[커리큘럼 결재]');
    plan.options.forEach(function (o) { L.push(o.id + '안 ' + o.short + ' — ' + cutText(o.desc, 50)); });
    L.push('→ ' + (plan.pick ? ('결재 ' + plan.pick + '안') : '결재 대기 (이투니님이 선택)'));
    L.push('');
    L.push('[다음 집중 훈련]');
    plan.focus.forEach(function (f, i) { L.push((i + 1) + '. ' + cutText(f, 54)); });
    return L.join('\n');
  }
  function bindShareRow(root, getText, getSubject, getCard, getBack) {
    (root || shBody).querySelectorAll('[data-share]').forEach(function (row) {
      row.querySelectorAll('[data-share-act]').forEach(function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-share-act');
          var txt = getText();
          var sub = getSubject();
          if (act === 'copy') { copyText(txt); return; }
          if (act === 'mail') { goShare(mailtoUrl(sub, txt)); toast('✉️ 메일 앱으로 결과를 엽니다 · ' + SHARE_MAIL, '✉️'); return; }
          if (act === 'sms') {
            if (navigator.share) {
              try { navigator.share({ title: sub, text: txt.slice(0, 900) }).catch(function () { goShare(smsUrl(txt)); }); return; } catch (e) { }
            }
            goShare(smsUrl(txt));
            toast('💬 문자 앱으로 결과를 엽니다', '💬');
            return;
          }
          if (act === 'card') { openShareCard(sub, getCard ? getCard() : txt, '', getBack); return; }
        };
      });
    });
  }

  /* 공유 카드(이미지) — 1080×1350 PNG로 그려 미리보기·저장 */
  function cardRows(c, text, maxW, font) {
    c.font = font;
    var words = String(text || '').split(/\s+/), line = '', rows = 1;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (c.measureText(test).width > maxW && line) { rows++; line = words[i]; } else line = test;
    }
    return rows;
  }
  function buildShareCard(subject, text, meta) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#FFF8EA'); g.addColorStop(0.55, '#F7EFDF'); g.addColorStop(1, '#EFE3CC');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(199,154,104,.18)';
    c.beginPath(); c.arc(940, 120, 220, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(44,96,71,.10)';
    c.beginPath(); c.arc(90, 1240, 260, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8A5A2B'; c.font = '900 30px -apple-system,"Apple SD Gothic Neo",sans-serif';
    c.fillText('TUNNI VIP ENGLISH', 72, 108);
    c.fillStyle = '#B08A5E'; c.font = '700 22px -apple-system,"Apple SD Gothic Neo",sans-serif';
    c.fillText('1호 VIP 이투니님 전용 오피스', 72, 146);
    c.fillStyle = '#241C15'; c.font = '900 44px -apple-system,"Apple SD Gothic Neo",sans-serif';
    var headRows = wrapCanvasText(c, subject, 72, 232, W - 144, 54, 3);
    var y = 232 + headRows * 54 + 18;
    if (meta) {
      c.fillStyle = '#96601A'; c.font = '900 28px -apple-system,"Apple SD Gothic Neo",sans-serif';
      c.fillText(meta, 72, y); y += 42;
    }
    c.strokeStyle = 'rgba(36,28,21,.16)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(72, y); c.lineTo(W - 72, y); c.stroke();
    y += 40;

    var items = String(text || '').split('\n').map(function (ln) {
      return { text: ln, head: /^\[/.test(ln) };
    }).filter(function (it) {
      /* 제목·부제·서명은 카드 머리에서 이미 보여 준다 */
      if (!it.text) return false;
      if (/^🏛️|^🧪/.test(it.text) || /^이투니님 ·/.test(it.text) || /^— TUNNI/.test(it.text)) return false;
      return true;
    });

    var scales = [{ f: 26, lh: 38 }, { f: 24, lh: 34 }, { f: 22, lh: 31 }, { f: 20, lh: 28 }];
    var chosen = scales[scales.length - 1], rowsList = [], total = 0;
    for (var s = 0; s < scales.length; s++) {
      var sc2 = scales[s]; total = 0; rowsList = [];
      for (var i2 = 0; i2 < items.length; i2++) {
        var it = items[i2];
        var font = (it.head ? '900 ' : '700 ') + (it.head ? sc2.f + 1 : sc2.f) + 'px -apple-system,"Apple SD Gothic Neo",sans-serif';
        var r = cardRows(c, it.text, W - 144, font);
        rowsList.push(r);
        total += r * (it.head ? sc2.lh + 2 : sc2.lh) + (it.head ? 12 : 5);
      }
      chosen = sc2;
      if (y + total <= H - 96) break;
    }
    var budget = H - 96 - y;
    var used = 0;
    for (var k = 0; k < items.length; k++) {
      var it2 = items[k];
      var rows2 = rowsList[k];
      var rowH = it2.head ? chosen.lh + 2 : chosen.lh;
      var blockH = rows2 * rowH + (it2.head ? 12 : 5);
      if (used + blockH > budget) {
        if (used + rowH < budget) {
          c.fillStyle = '#8B7C6C'; c.font = '700 ' + chosen.f + 'px -apple-system,"Apple SD Gothic Neo",sans-serif';
          c.fillText('…', 72, y + used + rowH * 0.8);
        }
        break;
      }
      c.fillStyle = it2.head ? '#8A5A2B' : '#3F3122';
      c.font = (it2.head ? '900 ' : '700 ') + (it2.head ? chosen.f + 1 : chosen.f) + 'px -apple-system,"Apple SD Gothic Neo",sans-serif';
      wrapCanvasText(c, it2.text, 72, y + used + chosen.f, W - 144, rowH, rows2);
      used += blockH;
    }
    c.fillStyle = '#8B7C6C'; c.font = '700 21px -apple-system,"Apple SD Gothic Neo",sans-serif';
    c.fillText('hoohaha0618-cmyk.github.io/vip-english-office', 72, H - 52);
    return cv.toDataURL('image/png');
  }
  function wrapCanvasText(c, text, x, y, maxW, lh, maxRows) {
    var words = String(text || '').split(/\s+/);
    var line = '', rows = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (c.measureText(test).width > maxW && line) {
        c.fillText(line, x, y + rows * lh); rows++;
        line = words[i];
        if (maxRows && rows >= maxRows) { return rows; }
      } else line = test;
    }
    if (line) { c.fillText(line, x, y + rows * lh); rows++; }
    return rows;
  }
  function openShareCard(subject, text, meta, back) {
    var url = '';
    try { url = buildShareCard(subject, text, meta); }
    catch (e) { toast('공유 카드를 만들지 못했어요. 결과 복사를 이용해 주세요', '📤'); return; }
    show({
      view: 'share-card', cls: 'narrow', kicker: 'SHARE CARD', title: '📤 결과 공유 카드',
      sub: '이미지로 저장하거나 공유할 수 있습니다 · 1080×1350',
      body: '<div class="shareCardWrap"><img class="shareCardImg" id="shareCardImg" src="' + url + '" alt="공유 카드"></div>' +
        '<div class="note" style="margin-top:10px">카드를 길게 눌러 저장하거나, 아래 버튼으로 이미지 파일을 내려받으세요.</div>',
      foot: (back ? '<button class="btn ghost" id="scBack">‹ 리포트로</button>' : '') +
        '<button class="btn ghost" id="scDownload">💾 이미지 저장</button>' +
        '<button class="btn amber" style="flex:1" id="scNative">📤 공유하기</button>',
      after: function () {
        if ($('scBack') && back) $('scBack').onclick = function () { back(); };
        $('scDownload').onclick = function () {
          try {
            var a = document.createElement('a');
            a.href = url; a.download = 'tunni-vip-result.png';
            document.body.appendChild(a); a.click();
            setTimeout(function () { try { document.body.removeChild(a); } catch (e) { } }, 400);
            toast('공유 카드를 이미지로 저장했습니다', '💾');
          } catch (e) { toast('저장이 막혔어요. 이미지를 길게 눌러 저장해 주세요', '💾'); }
        };
        $('scNative').onclick = function () {
          if (!navigator.share) { toast('이 브라우저는 공유 시트를 지원하지 않습니다. 이미지 저장을 이용해 주세요', '📤'); return; }
          try {
            var bin = atob(url.split(',')[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            var file = new File([arr], 'tunni-vip-result.png', { type: 'image/png' });
            navigator.share({ files: [file], title: subject, text: text.slice(0, 300) }).catch(function () { });
          } catch (e) { toast('공유 시트를 열지 못했어요. 이미지 저장을 이용해 주세요', '📤'); }
        };
      }
    });
  }

  /* ============================================================
     🧪 레벨별 실력 테스트 (A1 → C1 단계 · 적응형)
     ============================================================ */
  var LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
  var LEVEL_FLOOR = { A1: 10, A2: 30, B1: 50, B2: 70, C1: 86 };
  var LEVEL_SPAN = { A1: 20, A2: 20, B1: 20, B2: 16, C1: 12 };

  function levelMeta(lv) {
    for (var i = 0; i < LEVEL_TEST.length; i++) if (LEVEL_TEST[i].level === lv) return LEVEL_TEST[i];
    return null;
  }
  function openTest() {
    quiz = { idx: 1, results: [], answers: {}, done: false, judged: null };
    renderTestStage();
  }
  function testPills() {
    return '<div class="lvPills">' + LEVELS.map(function (lv) {
      var r = null;
      quiz.results.forEach(function (x) { if (x.level === lv) r = x; });
      var cls = r ? (r.passed ? 'pass' : 'fail') : (lv === LEVELS[quiz.idx] ? 'cur' : '');
      return '<span class="lvPill ' + cls + '">' + lv + (r ? (r.passed ? ' ✓' : ' ✕') : '') + '</span>';
    }).join('<span class="lvArrow">›</span>') + '</div>';
  }
  function renderTestStage() {
    var st = LEVEL_TEST[quiz.idx];
    var ans = quiz.answers[st.level] || (quiz.answers[st.level] = { choice: null, text: '' });
    var choice = st.items[0], write = st.items[1];
    var body = '<div class="testHead"><div class="th-l">레벨별 실력 테스트</div>' + testPills() +
      '<div class="th-s">' + st.level + ' · ' + st.name + ' — ' + st.desc + '</div></div>';
    body += '<div class="qBox"><div class="qTop"><span>Q1 · 문법·어휘</span><span class="sp"></span><span class="pt">' + st.level + '</span></div>' +
      '<div class="qTxt">' + choice.q + '</div><div class="opts" data-q="0">' +
      choice.opts.map(function (o, j) {
        return '<button class="opt' + (ans.choice === j ? ' on' : '') + '" data-opt="' + j + '"><span class="rd"></span><span>' + esc(o) + '</span><span class="mk"></span></button>';
      }).join('') + '</div></div>';
    body += '<div class="qBox"><div class="qTop"><span>Q2 · 말하기 / 영작</span><span class="sp"></span><span class="pt">' + st.level + ' · ' + write.tag + '</span></div>' +
      '<div class="qTxt">' + esc(write.prompt) + '</div>' +
      '<div class="ttWrap"><textarea class="ttInput" id="lvWrite" placeholder="' + esc(write.ph) + '">' + esc(ans.text) + '</textarea>' + micHtml('en-US', 'micSm') + '</div>' +
      '<div class="note" style="margin-top:6px">말해서 입력하거나 직접 적어 주세요. 문법·어휘·유창성·맥락 4축으로 채점합니다.</div></div>';
    body += '<div class="note">레벨은 답변 수준에 따라 자동으로 오르내립니다 · 통과 기준 ' + 60 + '점 · 결과는 이 기기에 저장됩니다.</div>';
    show({
      view: 'test', cls: 'narrow', kicker: 'LEVEL PLACEMENT TEST',
      title: '🧪 레벨별 실력 테스트',
      sub: '원희 레벨·데이터 분석가 · ' + st.level + ' 단계 (' + (quiz.results.length + 1) + '번째 단계)',
      body: body,
      foot: '<button class="btn ghost" id="lvQuit">그만하기</button><button class="btn amber" style="flex:1" id="gradeBtn">이 단계 채점하고 ' + (quiz.idx === LEVELS.length - 1 ? '판정' : '다음') + '</button>',
      after: bindTestStage
    });
  }
  function bindTestStage() {
    var st = LEVEL_TEST[quiz.idx];
    var ans = quiz.answers[st.level];
    shBody.querySelectorAll('.opts[data-q]').forEach(function (g) {
      g.querySelectorAll('.opt').forEach(function (b) {
        b.onclick = function () {
          g.querySelectorAll('.opt').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          ans.choice = +b.getAttribute('data-opt');
        };
      });
    });
    var ta = $('lvWrite');
    if (ta) ta.oninput = function () { ans.text = ta.value; };
    bindMics(shBody);
    $('lvQuit').onclick = function () { close(); };
    $('gradeBtn').onclick = gradeStage;
  }
  function gradeStage() {
    var st = LEVEL_TEST[quiz.idx];
    var ans = quiz.answers[st.level] || {};
    var choice = st.items[0], write = st.items[1];
    if (ans.choice == null) { toast('Q1 문법 문제의 답을 골라 주세요', '🧪'); return; }
    if (!String(ans.text || '').trim()) { toast('Q2 말하기/영작 답변을 입력해 주세요', '🧪'); return; }
    var ok = ans.choice === choice.answer;
    var res = TVS.gradeLevelItem(write, ans.text);
    var stageScore = (ok ? 50 : 0) + Math.round(res.score * 0.5);
    var result = { level: st.level, score: stageScore, passed: stageScore >= 60, choiceOk: ok,
      choiceTag: choice.tag, choiceWhy: choice.why, writeScore: res.score, write: res, text: ans.text };
    quiz.results.push(result);
    sfx(ok ? 'ok' : 'err');
    nextStage(result);
  }
  function nextStage(result) {
    var i = quiz.idx;
    function tested(lv) { var t = false; quiz.results.forEach(function (r) { if (r.level === lv) t = true; }); return t; }
    function judgedNow() {
      for (var k = LEVELS.length - 1; k >= 0; k--) {
        var pass = false;
        quiz.results.forEach(function (r) { if (r.level === LEVELS[k] && r.passed) pass = true; });
        if (pass) return LEVELS[k];
      }
      return 'A1';
    }
    if (result.passed) {
      if (i >= LEVELS.length - 1) { finishTest('C1'); return; }
      if (tested(LEVELS[i + 1])) { finishTest(judgedNow()); return; }
      quiz.idx = i + 1;
      toast('✅ ' + result.level + ' 통과 (' + result.score + '점) · 다음은 ' + LEVELS[quiz.idx] + ' 단계', '🧪');
      renderTestStage();
      return;
    }
    if (i === 0) { finishTest('A1'); return; }
    if (tested(LEVELS[i - 1])) { finishTest(judgedNow()); return; }
    quiz.idx = i - 1;
    toast('△ ' + result.level + ' ' + result.score + '점 · ' + LEVELS[quiz.idx] + ' 단계를 다시 확인합니다', '🧪');
    renderTestStage();
  }
  function finishTest(judged) {
    var at = null;
    quiz.results.forEach(function (r) { if (r.level === judged) at = r; });
    var within = at ? Math.max(0, Math.min(1, (at.score - 40) / 60)) : 0.5;
    var score = Math.round(LEVEL_FLOOR[judged] + within * LEVEL_SPAN[judged]);
    score = Math.max(0, Math.min(100, score));
    var writes = quiz.results.filter(function (r) { return r.write; });
    var acc = 0, accN = 0;
    quiz.results.forEach(function (r) { acc += r.choiceOk ? 1 : 0; accN++; });
    var avg = { grammar: 0, vocabulary: 0, fluency: 0, context: 0 };
    writes.forEach(function (r) {
      avg.grammar += r.write.areas.grammar; avg.vocabulary += r.write.areas.vocabulary;
      avg.fluency += r.write.areas.fluency; avg.context += r.write.areas.context;
    });
    var n = writes.length || 1;
    var areas = {
      grammar: Math.round((avg.grammar / n) * 0.6 + (accN ? (acc / accN) * 100 : 0) * 0.4),
      vocabulary: Math.round(avg.vocabulary / n),
      fluency: Math.round(avg.fluency / n),
      context: Math.round(avg.context / n)
    };
    /* 취약 포인트: 틀린 문항 태그 + 감점 사유 + 가장 낮은 영역 */
    var weak = [];
    quiz.results.forEach(function (r) {
      if (!r.choiceOk) weak.push(r.choiceTag + ' (선택 문항)');
      (r.write && r.write.issues ? r.write.issues : []).forEach(function (i) {
        if (i.kind === '문법' || i.kind === '문맥') weak.push(i.tag);
      });
    });
    var areaNames = { grammar: '문법', vocabulary: '어휘', fluency: '유창성', context: '맥락' };
    var lowest = 'grammar';
    Object.keys(areas).forEach(function (k) { if (areas[k] < areas[lowest]) lowest = k; });
    weak.push(areaNames[lowest] + ' 보강 (' + areas[lowest] + '점)');
    var seen = {};
    weak = weak.filter(function (x) { if (!x || seen[x]) return false; seen[x] = 1; return true; }).slice(0, 3);

    var prevLevel = (TVS.placement() && TVS.placement().at !== TVS.dstr(TVS.today())) ? TVS.placement().level : null;
    var saved = TVS.savePlacement({ level: judged, score: score, areas: areas, weak: weak, stages: quiz.results.map(function (r) {
      return { level: r.level, score: r.score, passed: r.passed };
    }), passed: quiz.results.filter(function (r) { return r.passed; }).map(function (r) { return r.level; }) });
    quiz.done = true; quiz.judged = judged; quiz.score = score; quiz.areas = areas; quiz.weak = weak; quiz.prevLevel = prevLevel;
    renderSide();
    sfx('ok');
    showTestResult();
  }
  function showTestResult() {
    var judged = quiz.judged, score = quiz.score, areas = quiz.areas, weak = quiz.weak;
    var ring = 2 * Math.PI * 44, off = ring * (1 - score / 100);
    var prev = quiz.prevLevel;
    var prevNote = prev ? ('이전 판정 ' + prev + ' → ' + judged) : '이번 측정 결과가 프로필 레벨·점수에 반영되었습니다';
    var msg = judged === 'C1' ? 'C1 · 실전 수준입니다. 뉘앙스와 설득 표현을 다듬을 단계입니다.'
      : judged === 'B2' ? 'B2 · 중상급입니다. 이유·양보를 붙인 긴 문장이 가능합니다.'
        : judged === 'B1' ? 'B1 · 중급입니다. 여행·일상 상황은 해내고, 시제·관사 정확도를 올리면 B2입니다.'
          : judged === 'A2' ? 'A2 · 초급입니다. 기본 요청은 되고, 문장을 두 개로 늘리면 B1입니다.'
            : 'A1 · 입문입니다. 짧은 문장부터 차근차근 쌓으면 빠르게 올라갑니다.';
    var stageRows = quiz.results.map(function (r) {
      return '<div class="stRow ' + (r.passed ? 'pass' : 'fail') + '"><span class="lv">' + r.level + '</span>' +
        '<span class="sc">' + r.score + '점</span><span class="r">' + (r.passed ? '통과' : '미달') + ' · 문법 ' + (r.choiceOk ? 'O' : 'X') + ' · 영작 ' + r.writeScore + '점</span></div>';
    }).join('');
    var fixes = quiz.results.filter(function (r) { return r.write && r.write.corrected && r.text && !sameSentence(r.write.corrected, r.text); })
      .map(function (r) {
        return '<div class="fix"><span class="k">교정</span><span>' + esc(r.level) + ' · “' + esc(r.write.corrected) + '”</span></div>';
      }).join('');
    var body = '<div class="resultHero"><div class="ring"><svg viewBox="0 0 104 104">' +
      '<circle cx="52" cy="52" r="44" fill="none" stroke="#EEE3D0" stroke-width="9"></circle>' +
      '<circle cx="52" cy="52" r="44" fill="none" stroke="url(#glv)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + ring + '" stroke-dashoffset="' + off + '"></circle>' +
      '<defs><linearGradient id="glv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C79A68"/><stop offset="1" stop-color="#DE8A2B"/></linearGradient></defs></svg>' +
      '<div class="v">' + score + '<small>SCORE</small></div></div>' +
      '<div class="tx"><div class="a">' + judged + ' <span class="lv">JUDGED LEVEL</span></div>' +
      '<div class="b">' + msg + '<br>' + prevNote + '</div></div></div>' +
      '<div class="miniH">📐 영역별 점수</div>' + areaBarsHtml(areas) +
      '<div class="miniH">🪜 단계별 결과<span class="sp"></span><span class="x">' + quiz.results.length + '단계 응시</span></div>' +
      '<div class="stList">' + stageRows + '</div>' +
      (fixes ? '<div class="miniH">✍️ 교정 문장</div><div class="fixBox">' + fixes + '</div>' : '') +
      '<div class="miniH">🎯 취약 포인트</div><div class="focusChips">' + weak.map(function (x) { return '<span class="fchip">🔁 ' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<div class="miniH">📤 결과 공유</div>' + shareRowHtml('test') +
      '<div class="note" style="margin-top:8px">복사·메일·문자는 브라우저에서 기본 앱을 열어 보냅니다. 실제 발송은 직접 확인 후 눌러 주세요.</div>';
    show({
      view: 'test-result', cls: 'narrow', kicker: 'LEVEL REPORT', title: '📈 레벨 판정 리포트',
      sub: TVS.dateLabel() + ' · 원희 레벨·데이터 분석가 · 판정 ' + judged + ' (' + score + '점)',
      body: body,
      foot: '<button class="btn ghost" id="lvAgain">↺ 다시 테스트</button><button class="btn amber" style="flex:1" id="lvBooth">🎙️ 부스로 연습</button>',
      after: function () {
        bindShareRow(shBody, function () { return TVS.levelTestText(); },
          function () { return '[TUNNI VIP] 레벨 판정 ' + judged + ' (' + score + '점)'; }, null,
          function () { showTestResult(); });
        $('lvAgain').onclick = openTest;
        $('lvBooth').onclick = function () { openBooth(currentBoothId); };
      }
    });
  }

  /* ============================================================
     🏛️ 전체회의 — 6인 소집 · 릴레이 토론 · 결과 리포트
     ============================================================ */
  var meet = null;
  function meetHud(on) {
    var el = $('meetHUD');
    if (!el) return;
    if (on) el.classList.remove('hidden'); else el.classList.add('hidden');
  }
  function meetHudState(phase, line, total, speaker, text) {
    if (!$('meetHUD')) return;
    var stTxt = phase === 'walk' ? '6인 이동 중' : phase === 'talk' ? ('토론 ' + Math.min(total, line + 1) + '/' + total) : '정리 중';
    $('mhState').textContent = stTxt;
    if (phase === 'talk' && text) {
      var who = '';
      try { who = staffById(speaker).name + ' · '; } catch (e) { }
      $('mhLine').innerHTML = '<b>' + esc(who) + '</b>' + esc(text);
    } else if (phase === 'walk') {
      $('mhLine').textContent = '전담 6인이 아트리움 중앙으로 모이고 있습니다…';
    }
    $('mhProg').style.width = Math.round((phase === 'walk' ? 0.08 : Math.min(1, (line + 1) / Math.max(1, total))) * 100) + '%';
  }
  function startAllHands() {
    close();
    var plan = TVS.allHandsPlan();
    S.allHands = plan; TVS.save();
    meet = { plan: plan, at: new Date().getTime() };
    meetHud(true);
    meetHudState('walk', 0, plan.lines.length, null, '');
    TVE.allHands(plan.lines);
    toast('🏛️ 전체회의를 소집했습니다 · 6인이 아트리움으로 모입니다', '🏛️');
  }
  function onAllHands(info) {
    if (!info) return;
    if (info.phase === 'walk' || info.phase === 'talk') meetHudState(info.phase, info.line, info.total, info.speaker, info.text);
    if (info.phase === 'talk' && $('talkFeed')) {
      $('talkWho').textContent = '🏛️ 전체회의';
      $('talkLine').textContent = (info.speaker ? (staffById(info.speaker).name + ': ') : '') + (info.text || '');
      if ($('talkWrap') && $('talkWrap').classList.contains('on')) renderTalkLog();
    }
    if (info.phase === 'done') {
      meetHudState('done', 0, 0, null, '');
      setTimeout(function () { meetHud(false); openAllHandsReport(); }, 900);
    }
    if (info.phase === 'return' || info.phase === 'stopped') meetHud(false);
  }
  function openAllHandsReport() {
    var plan = S.allHands || TVS.allHandsPlan();
    var subjects = [];
    var body = '';
    body += '<div class="ahHero"><div class="em">🏛️</div><div class="tx"><div class="a">전체회의 결과 리포트</div>' +
      '<div class="b">' + plan.at + ' · 전담 스쿼드 6인 전원 참석 · 판정 ' + plan.level + ' (' + plan.score + '점)</div></div></div>';
    body += '<div class="kv" style="margin-top:11px">' +
      '<div class="c"><div class="l">판정 레벨</div><div class="v">' + plan.level + '<small>CEFR</small></div><div class="d">측정 ' + plan.score + '점</div></div>' +
      '<div class="c"><div class="l">최근 6회 평균</div><div class="v">' + plan.avg + '<small>점</small></div><div class="d">상승폭 ' + (plan.delta >= 0 ? '+' : '') + plan.delta + '점</div></div>' +
      '<div class="c"><div class="l">누적 문법 패턴</div><div class="v">' + plan.patterns.patterns + '<small>개</small></div><div class="d">평균 숙달 ' + plan.patterns.avg + '%</div></div>' +
      '<div class="c"><div class="l">취약 포인트</div><div class="v" style="font-size:12.5px">' + esc(plan.weak[0] || '—') + '</div><div class="d">' + esc(plan.weak.slice(1).join(' · ') || '—') + '</div></div></div>';
    body += '<div class="miniH">📋 안건 요약</div><div class="ahAgenda">' + plan.agenda.map(function (a) {
      return '<div class="agRow"><span class="k">' + esc(a.k) + '</span><span class="v">' + esc(a.v) + '</span></div>';
    }).join('') + '</div>';
    body += '<div class="miniH">🗣️ 팀원별 핵심 의견</div><div class="ahOps">' + plan.opinions.map(function (o) {
      var st = staffById(o.id);
      return '<div class="opRow"><img src="' + PORTRAITS[st.photo] + '" alt="">' +
        '<div class="tx"><div class="n">' + esc(st.name) + ' <small>' + esc(st.role) + '</small></div>' +
        '<div class="l">' + esc(o.line) + '</div></div></div>';
    }).join('') + '</div>';
    body += '<div class="miniH">⚖️ 맞춤형 커리큘럼 A/B안 결재<span class="sp"></span><span class="x">' + (plan.pick ? '결재 완료' : '하나를 선택') + '</span></div>';
    body += '<div class="ahOpts">' + plan.options.map(function (o) {
      var picked = plan.pick === o.id;
      return '<div class="ahOpt' + (picked ? ' picked' : '') + '" data-opt="' + o.id + '">' +
        '<div class="h"><span class="em">' + o.emoji + '</span><span class="n">' + o.id + '안 · ' + esc(o.short) + '</span>' + (picked ? '<span class="pk">✓ 결재</span>' : '') + '</div>' +
        '<div class="d">' + esc(o.name) + '</div><div class="b">' + esc(o.desc) + '</div>' +
        '<div class="e">↳ ' + esc(o.effect) + '</div>' +
        '<button class="btn ' + (picked ? 'green' : 'ghost') + ' sm" data-pick="' + o.id + '">' + (picked ? '✓ 이 안으로 결정됨' : '이 안으로 결재') + '</button></div>';
    }).join('') + '</div>';
    body += '<div class="miniH">🎯 다음 집중 훈련 포인트</div><div class="ahFocus">' + plan.focus.map(function (f, i) {
      return '<div class="fcRow"><span class="n">' + (i + 1) + '</span><span>' + esc(f) + '</span></div>';
    }).join('') + '</div>';
    body += '<div class="miniH">📤 회의 결과 공유</div>' + shareRowHtml('meeting');
    body += '<div class="note" style="margin-top:8px">복사·메일·문자는 브라우저에서 기본 앱을 엽니다. 실제 발송 전에 받는 사람과 내용을 확인해 주세요.</div>';
    show({
      view: 'allhands', cls: 'wide', kicker: 'ALL-HANDS MEETING',
      title: '🏛️ 전체회의 결과 리포트',
      sub: '윤아 원장 주재 · ' + plan.at + ' · 6인 전담 스쿼드',
      body: body,
      foot: '<button class="btn ghost" id="ahAgain">↺ 다시 소집</button><button class="btn amber" style="flex:1" id="ahClose">확인</button>',
      after: function () {
        bindShareRow(shBody, function () { return TVS.allHandsText(); },
          function () { return '[TUNNI VIP] 전체회의 결과 · 판정 ' + plan.level + ' ' + plan.score + '점'; },
          function () { return allHandsCardText(plan); },
          function () { openAllHandsReport(); });
        shBody.querySelectorAll('[data-pick]').forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-pick');
            var r = TVS.applyAllHands(id);
            if (!r) { toast('결재를 저장하지 못했어요', '⚖️'); return; }
            renderSide();
            toast('⚖️ ' + id + '안 결재 완료 · 커리큘럼 ' + r.ver + ' · 부스 추천에 반영했습니다', '⚖️');
            openAllHandsReport();
          };
        });
        $('ahAgain').onclick = startAllHands;
        $('ahClose').onclick = close;
      }
    });
  }

  /* ============================================================
     REPORT
     ============================================================ */
  function openReport() {
    var w = TVS.weekSummary();
    var tests = S.tests.slice(-6);
    show({
      view: 'report', cls: 'wide', kicker: 'LEVEL & DATA REPORT', title: '📈 학습 리포트', sub: '원희 레벨·데이터 분석가 · 최근 6회 테스트 기준',
      body: '<div class="resultHero"><div class="ring"><svg viewBox="0 0 104 104"><circle cx="52" cy="52" r="44" fill="none" stroke="#EEE3D0" stroke-width="9"></circle>' +
        '<circle cx="52" cy="52" r="44" fill="none" stroke="url(#gg2)" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (2 * Math.PI * 44) + '" stroke-dashoffset="' + (2 * Math.PI * 44 * (1 - S.score / 100)) + '"></circle>' +
        '<defs><linearGradient id="gg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C79A68"/><stop offset="1" stop-color="#DE8A2B"/></linearGradient></defs></svg>' +
        '<div class="v">' + S.score + '<small>SCORE</small></div></div>' +
        '<div class="tx"><div class="a">' + S.cefr + ' <span class="lv">CURRENT</span></div><div class="b">최근 6일 평균 ' + w.avg + '점 · 상승폭 ' + (w.delta >= 0 ? '+' : '') + w.delta + '점<br>총 롤플레잉 ' + S.sessions + '세션 · 누적 발화 ' + S.msgCount + '문장</div></div></div>' +
        '<div class="bars" style="margin-top:14px">' + [['말하기 유창성', Math.min(96, S.score + 4)], ['표현 정확도', Math.max(40, S.score - 5)], ['여행 어휘', Math.min(96, S.score + 9)], ['비즈니스', Math.max(38, S.score - 11)], ['전화 영어', Math.max(40, S.score - 3)]].map(function (b) {
          return '<div class="barRow"><div class="lb">' + b[0] + '</div><div class="tr"><div class="fl" style="width:' + b[1] + '%"></div></div><div class="vl">' + b[1] + '</div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">🧪 레벨별 실력 테스트 (A1~C1)<span class="sp"></span><span class="x">' + (TVS.placement() ? TVS.placement().at + ' 판정' : '아직 미응시') + '</span></div>' +
        (TVS.placement()
          ? '<div class="stRow pass" style="gap:10px"><span class="lv" style="width:auto;font-size:15px">' + TVS.placement().level + '</span>' +
            '<span class="sc">' + TVS.placement().score + '점</span><span class="r">문법 ' + TVS.placement().areas.grammar + ' · 어휘 ' + TVS.placement().areas.vocabulary + ' · 유창성 ' + TVS.placement().areas.fluency + ' · 맥락 ' + TVS.placement().areas.context + '</span></div>' +
            '<div class="focusChips" style="margin-top:7px">' + (TVS.placement().weak || []).map(function (x) { return '<span class="fchip">🔁 ' + esc(x) + '</span>'; }).join('') + '</div>'
          : '<div class="note">레벨별 테스트(A1~C1)로 판정 레벨·측정 점수를 확인하세요. 결과는 프로필 카드에도 바로 반영됩니다.</div>') +
        '<div class="miniH">🧪 최근 테스트</div><div class="qa">' + tests.map(function (t) {
          return '<div class="row"><div class="av b">' + t.score + '</div><div class="tx"><div class="e">' + t.d + ' · ' + TVS.cefrOf(t.score) + '</div><div class="k">' + (t.score >= 72 ? '안정적' : '보완 필요') + ' · 오답 패턴 자동 수집</div></div></div>';
        }).join('') + '</div>' +
        '<div class="miniH">🎯 취약 표현<span class="sp"></span><span class="x">클릭해서 복습</span></div>' +
        '<div class="focusChips">' + S.weak.map(function (x) { return '<button class="fchip">🔁 ' + esc(x) + '</button>'; }).join('') + '</div>',
      foot: '<button class="btn amber" style="flex:1" data-go="test">🧪 레벨 테스트 다시 보기</button>' + (S.allHands ? '<button class="btn ghost" data-go="allhands">🏛️ 전체회의 결과</button>' : '') + '<button class="btn ghost" data-go="consult">🤝 주간 상담</button>',
      after: function () {
        shFoot.querySelectorAll('[data-go]').forEach(function (el) {
          el.onclick = function () {
            var k = el.getAttribute('data-go');
            if (k === 'test') openTest();
            else if (k === 'allhands') openAllHandsReport();
            else openConsult();
          };
        });
      }
    });
  }

  /* ============================================================
     MEMBERSHIP
     ============================================================ */
  function vipPhoto() {
    return (typeof PORTRAITS !== 'undefined' && PORTRAITS.vip) ? PORTRAITS.vip : '';
  }
  function applyVipPhoto() {
    var src = vipPhoto();
    if (!src) return;
    ['vcPhoto', 'vcFigure', 'mAvatar'].forEach(function (id) {
      var el = $(id);
      if (el) el.src = src;
    });
  }
  function openPlan() {
    var plans = [
      { id: 'SILVER', price: 490000, tag: '', feats: ['주 3회 롤플레잉 부스', '일일 레벨 진단', '전화 테스트 주 1회'] },
      { id: 'GOLD', price: 690000, tag: '', feats: ['매일 롤플레잉 부스 3곳', '주간 총괄 상담', '전화 테스트 매일'] },
      { id: 'PLATINUM', price: 890000, tag: 'CURRENT', feats: ['1호 VIP 전담 6인 스쿼드', '주 1회 총괄 원장 상담', '무제한 부스 · 전화 테스트', '삿포로 여행 전용 케이스'] }
    ];
    show({
      view: 'plan', cls: 'wide', kicker: 'VIP MEMBERSHIP', title: '💎 멤버십 · 플랜 관리', sub: '1호 VIP 이투니님 · ' + S.plan + ' 플랜 이용 중',
      body: '<div class="vipcard" style="cursor:default;margin-bottom:12px">' +
        '<img class="vc-figure" src="' + vipPhoto() + '" alt="" aria-hidden="true">' +
        '<div class="vc-top"><span>💎 VIP MEMBERSHIP</span><span class="sp"></span><span class="tier">' + S.plan + '</span></div>' +
        '<div class="vc-name"><img class="vc-ph" src="' + vipPhoto() + '" alt="이투니님 프로필"><span class="nm">이투니<small>님</small></span><span class="no">NO. 0001</span></div>' +
        '<div class="vc-sub"><i>TUNNI</i><i>·</i><i>2026년 11월 가입 · 1호 VIP</i></div>' +
        '<div class="vc-rows"><div class="vc-stat"><div class="l">CEFR LEVEL</div><div class="v">' + S.cefr + '</div></div>' +
        '<div class="vc-stat"><div class="l">이번 달 수강</div><div class="v">' + S.creditsUsed + '<small>/ ' + S.creditsTotal + '</small></div></div>' +
        '<div class="vc-stat"><div class="l">연속 출석</div><div class="v">' + (S.streak || 0) + '<small>일</small></div></div>' +
        '<div class="vc-stat"><div class="l">최근 테스트</div><div class="v">' + S.score + '<small>점</small></div></div></div></div>' +
        '<div class="kv"><div class="c"><div class="l">이번 달 수강 크레딧</div><div class="v">' + (S.creditsTotal - S.creditsUsed) + '<small>회 남음</small></div><div class="d">' + S.creditsUsed + ' / ' + S.creditsTotal + ' 사용</div></div>' +
        '<div class="c"><div class="l">다음 결제 예정</div><div class="v">' + money(890000) + '<small>원</small></div><div class="d">2026-12-01 자동 결제</div></div></div>' +
        '<div class="planGrid">' + plans.map(function (p) {
          return '<div class="plan' + (S.plan === p.id ? ' on' : '') + '" data-plan="' + p.id + '">' + (p.tag ? '<span class="tag">' + p.tag + '</span>' : '') +
            '<div class="nm">VIP ' + p.id + '</div><div class="pr">' + money(p.price) + '<small>원 / 월</small></div>' +
            '<ul>' + p.feats.map(function (f) { return '<li><b>✓</b>' + f + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</div>' +
        '<div class="miniH">💳 결제 수단</div><div class="todo"><div class="c">✓</div><div class="tx"><div class="t">등록된 카드 · 비접촉 결제 (끝자리 4417)</div><div class="s">카드 정보는 이 기기에 저장되지 않습니다 · 시연용</div></div></div>' +
        '<div class="miniH">🧾 최근 결제</div>' +
        ['2026-11-01 · VIP PLATINUM · 890,000원 · 결제 완료', '2026-10-01 · VIP PLATINUM · 890,000원 · 결제 완료'].map(function (t) {
          return '<div class="todo"><div class="c">✓</div><div class="tx"><div class="t">' + t + '</div><div class="s">영수증 보관</div></div></div>';
        }).join('') +
        '<div class="note" style="margin-top:10px">이 화면은 시연용입니다. 실제 결제·플랜 변경은 이루어지지 않습니다.</div>',
      foot: '<button class="btn ghost" style="flex:1" id="changePlan">플랜 변경 요청</button><button class="btn amber" id="receipt">영수증 보기</button>',
      after: function () {
        $('changePlan').onclick = function () { toast('상담실장 지젤이 플랜 변경을 접수했습니다 (시연)', '🤝'); };
        $('receipt').onclick = function () { toast('영수증은 메일로 발송됩니다 (시연)', '🧾'); };
      }
    });
  }

  /* ============================================================
     📚 문법 패턴 연습 — 누적된 패턴을 말하기·영작 드릴로 반복
     ============================================================ */
  var drillState = null;
  function uniqArr(a) { var o = [], s = {}; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }

  function patRow(it) {
    var m = it.mastery != null ? it.mastery : TPAT.master(it);
    var tone = m >= 75 ? 'good' : m >= 55 ? 'mid' : 'low';
    return '<div class="patRow ' + tone + '" data-pat="' + esc(it.id) + '">' +
      '<div class="lb">' + esc(it.label) + (it.ko ? '<span class="ko">' + esc(it.ko) + '</span>' : '') + '</div>' +
      '<div class="tr"><div class="fl" style="width:' + m + '%"></div></div>' +
      '<div class="ct">' + (it.n || 0) + '회 · ' + m + '%</div></div>';
  }

  function openGrammar(opts) {
    opts = opts || {};
    var st = TPAT.stats();
    var all = TPAT.list();
    var catalog = TPAT.listAll();
    var used = all.filter(function (x) { return x.n > 0; });
    var due = used.filter(function (x) { return x.mastery < 65; }).slice(0, 6);
    var top = used.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 4);
    var recents = TPAT.recent(5);
    var empty = !used.length;
    show({
      view: 'grammar', cls: 'wide', kicker: 'GRAMMAR PATTERN LAB',
      title: '📚 문법 패턴 연습',
      sub: '롤플레잉·프리토킹·전화에서 말한 문장에서 패턴을 자동으로 뽑아 쌓습니다 · 이 기기에만 저장',
      body:
        '<div class="placeHero"><div class="em">📚</div><div class="tx"><div class="k">PATTERN DATA</div>' +
        '<div class="a">말한 만큼 쌓이는 문법 패턴 <em>' + st.patterns + ' / ' + st.total + '</em></div>' +
        '<div class="b">' + (empty
          ? '아직 쌓인 패턴이 없습니다. 아래에서 <b>기본 패턴 드릴</b>로 시작해 보세요. 한 문장만 말해도 바로 기록됩니다.'
          : '가장 약한 패턴부터 드릴로 돌립니다. 오늘 ' + st.today + '문장 · 새 패턴 ' + st.todayNew + '개를 기록했습니다.') + '</div></div></div>' +
        '<div class="kv" style="margin-top:11px">' +
        '<div class="c"><div class="l">누적 패턴</div><div class="v">' + st.patterns + '<small>개</small></div><div class="d">전체 카탈로그 ' + st.total + '</div></div>' +
        '<div class="c"><div class="l">분석한 문장</div><div class="v">' + st.utterances + '<small>개</small></div><div class="d">오늘 ' + st.today + '개</div></div>' +
        '<div class="c"><div class="l">평균 숙달도</div><div class="v">' + st.avg + '<small>%</small></div><div class="d">' + (st.avg >= 70 ? '안정권' : '연습 필요') + '</div></div>' +
        '<div class="c"><div class="l">드릴 오늘</div><div class="v">' + st.todayDrill + '<small>회</small></div><div class="d">' + (st.due ? '복습 대상 ' + st.due + '개' : '복습 대상 없음') + '</div></div></div>' +
        '<div class="miniH">🎯 지금 연습하면 좋은 패턴<span class="sp"></span><span class="x">숙달 낮은 순</span></div>' +
        (due.length ? '<div class="patList">' + due.map(patRow).join('') + '</div>'
          : '<div class="note">' + (used.length ? '모든 패턴이 65% 이상입니다. 새 패턴을 쌓아 보세요.' : '패턴을 말해 보면 이곳에 쌓입니다. 지금은 기본 패턴으로 드릴을 시작합니다.') + '</div>') +
        (TCOACH.weakList().length ? '<div class="miniH">🕒 망각곡선 복습 대기<span class="sp"></span><span class="x">' + TCOACH.weakDue().length + '개 지금 · 전체 ' + TCOACH.weakList().length + '개</span></div>' +
          '<div class="focusChips">' + TCOACH.weakList().slice(0, 6).map(function (w) {
            return '<button class="fchip" data-drillone="' + esc(w.id) + '">🔁 ' + esc(w.label) + ' · ' + (w.overdue ? '지금' : w.due) + '</button>';
          }).join('') + '</div>' : '') +
        (top.length ? '<div class="miniH">🔥 자주 쓴 패턴</div><div class="chips">' + top.map(function (it) {
          return '<button class="sug" data-drillone="' + esc(it.id) + '">' + esc(it.label) + ' · ' + it.n + '회</button>';
        }).join('') + '</div>' : '') +
        '<div class="miniH">🗂 전체 패턴<span class="sp"></span><span class="x">' + st.total + '개 카탈로그 · 눌러서 드릴</span></div>' +
        '<div class="patList all">' + catalog.slice(0, 60).map(patRow).join('') + '</div>' +
        (recents.length ? '<div class="miniH">🕘 최근 발화</div><div class="recList">' + recents.map(function (r) {
          return '<div class="recRow"><div class="t">“' + esc(r.t) + '”</div><div class="m">' + esc(r.at || '') + ' · ' +
            esc(TPAT.describe(r.ids).slice(0, 2).join(' / ')) + '</div></div>';
        }).join('') + '</div>' : '') +
        '<div class="miniH">➕ 내 패턴 직접 등록<span class="sp"></span><span class="x">~ 는 아무 표현이나</span></div>' +
        '<div class="addPat"><input id="patLabel" placeholder="예: How come ~?"><input id="patKo" placeholder="뜻 (선택) 예: 왜 ~인가요?">' +
        '<button class="btn ghost sm" id="patAdd">등록</button></div>' +
        '<div class="note" style="margin-top:9px">등록한 패턴도 대화에서 자동으로 잡히고, 아래 드릴 목록에 함께 들어갑니다.</div>',
      foot: '<button class="btn ghost sm" id="gramSay">🎤 말하기</button>' +
        '<button class="btn ghost sm" id="gramWrite">✍️ 영작</button>' +
        '<button class="btn ghost sm" id="gramBuild">🧩 조립</button>' +
        '<button class="btn amber" style="flex:1" id="gramStart">▶ 드릴 시작</button>',
      after: function () {
        $('gramSay').onclick = function () { openDrill('say'); };
        $('gramWrite').onclick = function () { openDrill('write'); };
        $('gramStart').onclick = function () { openDrill('say'); };
        $('gramBuild').onclick = function () { openAssemble(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id); };
        $('patAdd').onclick = function () {
          var label = ($('patLabel').value || '').trim();
          var ko = ($('patKo').value || '').trim();
          if (!label) { toast('패턴을 입력해 주세요', '📚'); return; }
          TPAT.addCustom(label, ko);
          toast('패턴을 등록했습니다 · 대화에서 자동으로 잡힙니다', '📚');
          openGrammar();
        };
        shBody.querySelectorAll('[data-pat]').forEach(function (el) {
          el.onclick = function () { openDrill('say', el.getAttribute('data-pat')); };
        });
        shBody.querySelectorAll('[data-drillone]').forEach(function (el) {
          el.onclick = function () { openDrill('say', el.getAttribute('data-drillone')); };
        });
      }
    });
  }

  function drillQueue(startId) {
    var used = TPAT.list().filter(function (x) { return x.n > 0; });
    var q = [];
    if (startId) {
      var all = TPAT.listAll();
      var one = all.filter(function (x) { return x.id === startId; })[0];
      if (one) q.push(one);
    }
    used.sort(function (a, b) { return a.mastery - b.mastery || b.n - a.n; });
    used.forEach(function (x) { if (q.length < 6 && x.id !== startId) q.push(x); });
    if (q.length < 4) {
      var starters = ['could_you', 'id_like', 'is_there', 'what_time', 'how_much', 'i_want', 'would_you_mind', 'there_is'];
      starters.forEach(function (id) {
        if (q.length >= 5) return;
        var meta = null;
        TPAT.CATALOG.forEach(function (c) { if (c.id === id) meta = c; });
        if (!meta) return;
        if (q.some(function (x) { return x.id === id; })) return;
        q.push({ id: meta.id, label: meta.label, ko: meta.ko, tag: meta.tag, n: 0, mastery: 0, examples: [] });
      });
    }
    return q.slice(0, 6);
  }

  function openDrill(kind, startId) {
    var q = drillQueue(startId);
    drillState = { kind: kind || 'say', queue: q, i: 0, ok: 0, total: q.length, done: false };
    renderDrill();
  }

  function renderDrill() {
    var d = drillState;
    if (!d) { openGrammar(); return; }
    if (d.i >= d.queue.length) {
      show({
        view: 'grammar', cls: 'narrow', kicker: 'DRILL COMPLETE', title: '✅ 패턴 드릴 완료',
        sub: d.ok + ' / ' + d.total + ' 성공 · 숙달도가 갱신되었습니다',
        body: '<div class="callRepHero"><div class="em">📚</div><div class="tx"><div class="a">' + d.ok + ' / ' + d.total + '</div>' +
          '<div class="b">' + (d.ok === d.total ? '완벽합니다. 이 패턴은 이제 몸에 붙었어요.' : '틀린 패턴은 목록에서 다시 골라 반복할 수 있습니다.') + '</div></div></div>' +
          '<div class="miniH">📈 오늘 기록</div>' +
          '<div class="kv"><div class="c"><div class="l">오늘 발화</div><div class="v">' + TPAT.stats().today + '<small>문장</small></div></div>' +
          '<div class="c"><div class="l">드릴</div><div class="v">' + TPAT.stats().todayDrill + '<small>회</small></div></div></div>' +
          '<div class="note" style="margin-top:10px">드릴 결과도 숙달도에 반영됩니다. 대화에서 다시 쓰면 성공 기록이 쌓입니다.</div>',
        foot: '<button class="btn ghost" id="drMore">↺ 한 번 더</button><button class="btn amber" style="flex:1" id="drList">📚 패턴 목록</button>',
        after: function () {
          $('drMore').onclick = function () { openDrill(d.kind); };
          $('drList').onclick = function () { openGrammar(); };
        }
      });
      return;
    }
    var it = d.queue[d.i];
    var meta = TPAT.meta(it.id) || it;
    var ex = (meta && meta.ex) || '';
    var tip = (meta && meta.tip) || '';
    var isSay = d.kind === 'say';
    show({
      view: 'grammar-drill', cls: 'narrow', kicker: isSay ? 'SPEAKING DRILL' : 'WRITING DRILL',
      title: '📚 ' + (isSay ? '말하기 드릴' : '영작 드릴') + ' <em style="font-style:normal;font-size:13px;color:var(--amber)">' + (d.i + 1) + ' / ' + d.total + '</em>',
      sub: '패턴을 보지 않고 말해 본 뒤, 틀을 확인하세요. 채점은 즉시 됩니다.',
      body: '<div class="drillCard">' +
        '<div class="drillTop"><span class="tag">' + esc(it.tag || 'PATTERN') + '</span><span class="sp"></span><span class="n">숙달 ' + (it.mastery || 0) + '% · ' + (it.n || 0) + '회</span></div>' +
        '<div class="drillPat">' + esc(it.label) + '</div>' +
        (it.ko ? '<div class="drillKo">' + esc(it.ko) + '</div>' : '') +
        '<div class="drillAsk">' + (isSay ? '🎙️ 이 틀을 써서 실제 상황처럼 한 문장을 말해 보세요.' : '✍️ 이 틀을 써서 한 문장을 적어 보세요.') + '</div>' +
        '<div class="drillBtns"><button class="btn ghost sm" id="drillHint">힌트</button>' +
        (ex ? '<button class="btn ghost sm" data-say-ai="' + esc(ex) + '">🔊 예문 듣기</button>' : '') + '</div>' +
        '<div class="drillHintBox hidden" id="drillHintBox"><b>예문</b> ' + esc(ex || '—') + (tip ? '<br><b>팁</b> ' + esc(tip) : '') + '</div>' +
        '<div class="ttWrap" style="margin-top:10px"><textarea class="ttInput" id="drillInput" placeholder="' + (isSay ? '말한 문장을 그대로 적거나, 마이크로 말하세요' : '영어로 한 문장') + '"></textarea>' + micHtml('en-US', 'micSm') + '</div>' +
        '<div id="drillResult"></div></div>',
      foot: '<button class="btn ghost" id="drillSkip">건너뛰기</button><button class="btn amber" style="flex:1" id="drillCheck">확인하고 채점</button>',
      after: function () {
        bindMics(sheet);
        speakBtns(sheet);
        $('drillHint').onclick = function () { $('drillHintBox').classList.toggle('hidden'); };
        $('drillCheck').onclick = function () { checkDrill(it, meta); };
        $('drillSkip').onclick = function () { d.i++; renderDrill(); };
        var t = $('drillInput'); if (t) try { t.focus(); } catch (e) { }
      }
    });
  }

  function checkDrill(it, meta) {
    var t = $('drillInput'); if (!t) return;
    var text = (t.value || '').trim();
    if (!text) { toast('영어로 한 문장을 말하거나 적어 주세요', '✍️'); return; }
    var m = TPAT.match(text);
    var contains = m.indexOf(it.id) >= 0;
    var res = TVS.grade(text, { level: 'B1', minWords: 6, mode: 'drill' });
    var score = res.score;
    if (contains) score = Math.min(98, score + 4);
    else score = Math.min(score, 45);
    res.score = score; res.band = TVS.bandOf(score);
    if (!contains) {
      (res.issues || []).unshift({ kind: '문맥', tag: '목표 패턴', w: 20, msg: '이번 목표 틀 ‘' + (it.label || it.id) + '’이(가) 문장에 없습니다. 틀을 그대로 써서 다시 말해 보세요.', fix: '' });
    }
    var ok = contains && score >= 60;
    var r = TPAT.drill(it.id, ok, text);
    if (ok) drillState.ok++;
    var box = $('drillResult'); if (!box) return;
    var korean = /[가-힣]/.test(text);
    var bar = '<div class="fbCard strict" style="margin-top:12px">' +
      strictCardHtml(res, null, { title: 'DRILL RESULT', raw: text, maxIssues: 3, model: !!(meta && meta.ex) }) +
      (ok ? '<div class="ok">✓ 목표 패턴을 정확히 썼습니다 · 숙달도 ' + r.mastery + '%</div>' : '<div class="ok" style="color:#A8442F">△ 아직 목표 수준이 아닙니다 · 다시 한 번 말해 보세요</div>') +
      ((meta && meta.ex) ? '<div class="fix"><span class="k">예문</span><span>“' + esc(meta.ex) + '”</span></div>' : '') +
      ((meta && meta.tip) ? '<div class="fix"><span class="k">팁</span><span>' + esc(meta.tip) + '</span></div>' : '') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn ghost sm" id="drillRetry" style="flex:1">다시 말하기</button>' +
      '<button class="btn amber sm" id="drillNext" style="flex:1">다음 패턴 ›</button></div></div>';
    box.innerHTML = bar;
    speakBtns(box);
    $('drillRetry').onclick = function () { t.value = ''; box.innerHTML = ''; try { t.focus(); } catch (e) { } };
    $('drillNext').onclick = function () { drillState.i++; renderDrill(); };
    /* 채점 후에는 아래 버튼도 다음 패턴으로 바뀝니다 (중복 채점 방지) */
    var checkBtn = $('drillCheck');
    if (checkBtn) {
      checkBtn.textContent = '다음 패턴 ›';
      checkBtn.onclick = function () { drillState.i++; renderDrill(); };
    }
    var skipBtn = $('drillSkip');
    if (skipBtn) {
      skipBtn.textContent = '그만하기';
      skipBtn.onclick = function () { drillState.i = drillState.queue.length; renderDrill(); };
    }
    box.scrollIntoView({ block: 'nearest' });
  }

  /* ============================================================
     🎬 영상 쉐도잉 시어터 (30분 코스)
     - YouTube 공식 임베드(IFrame API) + 큐레이션 학습 스크립트(VIDEO_THEATER)
     - 4단계 30분 코스 타이머: 무자막 5분 → 영어 10분 → 영+한 5분 → 쉐도잉 10분
     - 자막 모드(무자막/영어/영+한/한국어) · 속도(0.75/1.0/1.25x) · 문장 반복
     - 문장 누르면 그 구간으로 이동·반복 → 🎤 따라 말하기(STT/텍스트)
       → TVS.grade() 엄격 채점(마침표 무감점 sameSentence) → 무기 창고 저장
     ============================================================ */
  var vt = null;            /* 열려 있는 시어터 런타임 */
  var vtYTLoading = false, vtYTCbs = [];

  function vtCfg() {
    return (typeof VIDEO_THEATER !== 'undefined' && VIDEO_THEATER && VIDEO_THEATER.videos) ? VIDEO_THEATER : null;
  }
  function vtVideos() { var c = vtCfg(); return c ? c.videos : []; }
  function vtSteps() { var c = vtCfg(); return (c && c.steps) ? c.steps : []; }
  function vtVideoById(id) {
    var vs = vtVideos();
    for (var i = 0; i < vs.length; i++) if (vs[i].id === id) return vs[i];
    return vs[0] || null;
  }
  function vtState() { return TVS.theaterState(); }
  function vtFmt(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
  }
  function vtWords(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
  function vtSubLabel(m) { return m === 'none' ? '무자막' : m === 'en' ? '영어 자막' : m === 'both' ? '영+한 자막' : '한국어 자막'; }
  function vtLineId(v, i) { return v.id + '|' + ((v.lines[i] && v.lines[i].en) || i); }
  function vtLineDur(v, i) {
    var ls = v.lines || [], ln = ls[i];
    if (!ln) return 4;
    var next = ls[i + 1], d = ln.d || 4.5;
    if (next && next.t > ln.t) d = Math.min(d, next.t - ln.t);
    if (v.durationSec) d = Math.min(d, Math.max(2, v.durationSec - ln.t));
    return Math.max(2, d);
  }
  function vtLineAt(v, ct) {
    var ls = v.lines || [], idx = -1;
    for (var i = 0; i < ls.length; i++) if (ls[i].t <= ct + 0.25) idx = i;
    return idx;
  }
  function vtNowMs() { return (window.performance && performance.now) ? performance.now() : new Date().getTime(); }

  /* ---------------- 열기 / 닫기 ---------------- */
  function openTheater(videoId) {
    var cfg = vtCfg();
    if (!cfg) { toast('영상 시어터 데이터를 불러오지 못했어요', '🎬'); return; }
    if (vt) vtTeardown();
    var st = vtState();
    if (videoId) st.videoId = videoId;
    var v = vtVideoById(st.videoId);
    if (!v) { toast('영상 데이터를 찾지 못했어요', '🎬'); return; }
    st.videoId = v.id;
    var steps = vtSteps();
    var prog = TVS.theaterProgress();
    var step0 = Math.max(0, Math.min(steps.length - 1, st.step || 0));
    var sub0 = st.subMode;
    if (['none', 'en', 'both', 'ko'].indexOf(sub0) < 0) sub0 = steps[step0].subMode;
    vt = {
      video: v, st: st, prog: prog,
      player: null, ready: false, ct: 0, activeLine: -1,
      step: step0, remaining: steps[step0].minutes * 60, running: false, lastTs: 0, spentAcc: 0,
      loop: !!st.loop, loopStart: null, loopEnd: null,
      subMode: sub0, rate: (st.rate === 0.75 || st.rate === 1.25) ? st.rate : 1,
      playerMode: null, capState: '', capMsg: '', capAttempt: null, capRemounts: 0,
      mountSeq: 0, mountCount: 0,
      shadowIdx: null, pendingSeek: null, timerId: null
    };
    show({
      view: 'theater', cls: 'wide vtSheet', bodyClass: 'vtBody',
      kicker: 'VIDEO THEATER · 30-MIN COURSE',
      title: '🎬 영상 쉐도잉 시어터',
      sub: '하루 30분 · 4단계 코스 · 공식 YouTube 영상 — 페파피그부터 프렌즈·거리 인터뷰까지',
      body: vtHtml(),
      foot: '',
      after: function () { vtAfterShow(); }
    });
    vtSyncTab(true);
  }
  function vtSyncTab(on) {
    try {
      var boxes = document.querySelectorAll('.mtab');
      if (!boxes.length) return;
      boxes.forEach(function (x) { x.classList.remove('on'); });
      var t = document.querySelector('.mtab[data-tab="theater"]');
      if (on && t) t.classList.add('on');
      if (!on && document.querySelector('.mtab[data-tab="office"]')) document.querySelector('.mtab[data-tab="office"]').classList.add('on');
    } catch (e) { }
  }
  function vtSyncState() {
    if (!vt) return;
    var st = vt.st;
    st.videoId = vt.video.id; st.step = vt.step; st.subMode = vt.subMode; st.rate = vt.rate; st.loop = !!vt.loop;
    TVS.save();
  }
  function vtTeardown() {
    if (!vt) return;
    vtCapTok++; vt.capAttempt = null;
    try { if (vt.timerId) clearInterval(vt.timerId); } catch (e) { }
    try { vtSyncState(); } catch (e) { }
    try { if (vt.player && vt.player.destroy) vt.player.destroy(); } catch (e) { }
    try { var d = $('vtDrawer'); if (d) d.parentNode.removeChild(d); } catch (e) { }
    vt = null;
  }
  function vtStopTicker() { if (vt && vt.timerId) { try { clearInterval(vt.timerId); } catch (e) { } vt.timerId = null; } }

  /* ---------------- HTML ---------------- */
  function vtVidCard(v, curId) {
    return '<button type="button" class="vtVid' + (v.id === curId ? ' on' : '') + '" data-vid="' + esc(v.id) + '">' +
      '<span class="vtVidTop"><span class="slot">' + esc(v.slot || '') + '</span><span class="lvl">' + esc(v.level || '') + '</span><span class="dur">' + esc(v.durationLabel || '') + '</span></span>' +
      '<span class="vtVidTitle"><span class="em">' + esc(v.emoji || '🎬') + '</span>' + esc(v.title || '') + '</span>' +
      '<span class="vtVidMeta">' + esc(v.channel || '') + ' · ' + esc(v.theme || '') + '</span></button>';
  }
  function vtSubBtn(mode, label) {
    return '<button type="button" class="vtSubBtn' + (vt.subMode === mode ? ' on' : '') + '" data-sub="' + mode + '">' + label + '</button>';
  }
  function vtRateBtn(r, label) {
    return '<button type="button" class="vtRateBtn' + (vt.rate === r ? ' on' : '') + '" data-rate="' + r + '">' + label + '</button>';
  }
  function vtHtml() {
    var v = vt.video;
    return '<div class="vtWrap">' +
      '<div class="vtVideos">' + vtVideos().map(function (x) { return vtVidCard(x, v.id); }).join('') + '</div>' +
      (v.notice ? '<div class="vtNotice">' + esc(v.notice) + '</div>' : '') +
      (v.blurb ? '<div class="vtBlurb">' + esc(v.blurb) + '</div>' : '') +
      '<div class="vtGrid">' +
        '<div class="vtMain">' +
          '<div class="vtPlayer" id="vtPlayer">' +
            '<div id="vtPlayerHost" class="vtHost"></div>' +
            '<div class="vtFallback" id="vtFallback"><div class="fbBox">플레이어를 불러오는 중…<br>오래 걸리면 <a href="' + esc(v.url) + '" target="_blank" rel="noopener">YouTube에서 열기 ›</a></div></div>' +
          '</div>' +
          '<div class="vtCtl">' +
            '<div class="vtCtlRow">' +
              '<div class="vtSeg" role="group" aria-label="자막 모드">' +
                vtSubBtn('none', '무자막') + vtSubBtn('en', '영어') + vtSubBtn('both', '영+한') + vtSubBtn('ko', '한국어') +
              '</div>' +
              '<div class="vtSeg" role="group" aria-label="재생 속도">' +
                vtRateBtn(0.75, '0.75x') + vtRateBtn(1, '1.0x') + vtRateBtn(1.25, '1.25x') +
              '</div>' +
              '<button type="button" class="vtLoopBtn" id="vtLoopBtn">🔁 문장 반복 <b>OFF</b></button>' +
            '</div>' +
            '<div class="vtCapNote off" id="vtCapNote" aria-live="polite"></div>' +
            '<div class="vtCueRow" id="vtCueRow"><span class="vtBadge" id="vtBadge">STEP 1 / 4 · 무자막</span>' +
              '<span class="vtCueTag">연습 표현 큐 · 원문 자막 아님</span>' +
              '<span class="vtNowCue" id="vtCue">▶ 아래 연습 카드를 누르면 그 구간으로 이동해 반복·따라 말하기를 할 수 있어요</span>' +
              '<span class="vtSrcTag">' + esc(v.channel) + ' · YouTube 공식</span></div>' +
          '</div>' +
          '<div class="vtLines">' +
            '<div class="vtLinesHd"><span class="t">🎯 <span id="vtLinesLabel">핵심 따라 말하기 표현 · 연습 카드</span></span><span class="badge">연습 카드 · 원문 자막 아님</span><span class="sp"></span><span class="n" id="vtLineCount"></span></div>' +
            '<div class="vtNote" id="vtNote"></div>' +
            '<div class="vtLineList" id="vtLineList"></div>' +
          '</div>' +
        '</div>' +
        '<aside class="vtSide">' +
          '<div class="vtCard vtCourse">' +
            '<div class="vtCardHd">⏱ 30분 코스 <span class="sp"></span><span class="tmr" id="vtTmr">05:00</span></div>' +
            '<div class="vtProg" id="vtProg"><i><b></b></i><i><b></b></i><i><b></b></i><i><b></b></i></div>' +
            '<div class="vtSteps" id="vtSteps"></div>' +
            '<div class="vtCourseCtl">' +
              '<button type="button" class="btn amber sm" id="vtCoursePlay">▶ 코스 시작</button>' +
              '<button type="button" class="btn ghost sm" id="vtCourseReset">↺ 처음부터</button>' +
              '<button type="button" class="btn ghost sm" id="vtStepNext">다음 단계 ›</button>' +
            '</div>' +
            '<div class="vtToday" id="vtToday"></div>' +
          '</div>' +
          '<div class="vtCard vtSaved">' +
            '<div class="vtCardHd">🧰 내 무기 창고 <span class="sp"></span><span class="n" id="vtSavedN"></span></div>' +
            '<div id="vtSavedList" class="vtSavedList"></div>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</div>';
  }
  function vtSavedHtml() {
    var a = TVS.theaterSaved();
    if (!a.length) return '<div class="vtEmpty">아직 저장한 표현이 없어요.<br>문장 옆 <b>☆</b> 를 누르면 여기 무기 창고에 쌓입니다.</div>';
    return a.map(function (s, i) {
      return '<div class="vtSavedItem" data-saved="' + i + '">' +
        '<div class="tx"><div class="en">' + esc(s.en) + '</div><div class="ko">' + esc(s.ko) + '</div>' +
        '<div class="from">' + esc(s.videoTitle || '') + ' · ≈' + vtFmt(s.t) + '</div></div>' +
        '<div class="acts"><button type="button" data-sv-say="' + i + '" title="듣기">🔊</button>' +
        '<button type="button" data-sv-go="' + i + '" title="그 문장 따라 말하기">🎤</button>' +
        '<button type="button" data-sv-del="' + i + '" title="무기 창고에서 빼기">✕</button></div></div>';
    }).join('');
  }

  /* ---------------- 렌더 ---------------- */
  function vtRenderSteps() {
    if (!vt) return;
    var box = $('vtSteps'); if (!box) return;
    var steps = vtSteps(), prog = vt.prog;
    box.innerHTML = steps.map(function (s, i) {
      var done = !!prog.steps[i], cur = i === vt.step;
      var cls = done ? 'done' : (cur ? 'now' : 'todo');
      var stTxt = done && !cur ? '✓ 완료' : (cur ? (vt.running ? '진행 중' : vtFmt(vt.remaining)) : (s.minutes + '분'));
      return '<button type="button" class="vtStep ' + cls + '" data-step="' + i + '">' +
        '<span class="n">' + (done && !cur ? '✓' : s.n) + '</span>' +
        '<span class="tx"><b>' + s.emoji + ' ' + esc(s.title) + '</b><small>' + s.minutes + '분 · ' + esc(vtSubLabel(s.subMode)) + '</small></span>' +
        '<span class="st"' + (cur ? ' id="vtStepRem"' : '') + '>' + stTxt + '</span></button>';
    }).join('');
    box.querySelectorAll('.vtStep').forEach(function (b) {
      b.onclick = function () { vtGoStep(+b.getAttribute('data-step')); };
    });
  }
  function vtRenderTimer() {
    if (!vt) return;
    var steps = vtSteps();
    if ($('vtTmr')) $('vtTmr').textContent = vtFmt(vt.remaining);
    if ($('vtStepRem')) $('vtStepRem').textContent = vt.running ? '진행 중 ' + vtFmt(vt.remaining) : vtFmt(vt.remaining);
    var segs = shBody.querySelectorAll('#vtProg i');
    var fills = shBody.querySelectorAll('#vtProg b');
    for (var i = 0; i < segs.length; i++) {
      var s = steps[i], total = s ? s.minutes * 60 : 0;
      var pct = vt.prog.steps[i] ? 100 : (i === vt.step && total ? Math.round((1 - vt.remaining / total) * 100) : 0);
      if (fills[i]) fills[i].style.width = Math.max(0, Math.min(100, pct)) + '%';
      segs[i].classList.toggle('done', !!vt.prog.steps[i]);
      segs[i].classList.toggle('now', i === vt.step);
    }
    if ($('vtCoursePlay')) $('vtCoursePlay').innerHTML = vt.running ? '⏸ 일시정지' : (vt.step > 0 && vt.prog.steps[vt.step] ? '↻ 다시 보기' : '▶ 코스 시작');
    if ($('vtToday')) {
      var mins = Math.floor((vt.prog.sec || 0) / 60);
      var doneN = vt.prog.steps.filter(function (x) { return x; }).length;
      $('vtToday').innerHTML = '오늘 학습 <b>' + mins + '분</b> / 30분 · 단계 <b>' + doneN + '/4</b> 완료 · 단계가 바뀌면 자막 모드가 자동으로 바뀝니다';
    }
    var bd = $('vtBadge');
    if (bd) bd.textContent = 'STEP ' + (vt.step + 1) + ' / ' + steps.length + ' · ' + vtSubLabel(vt.subMode);
  }
  function vtRenderLines() {
    if (!vt) return;
    var v = vt.video, box = $('vtLineList'); if (!box) return;
    if ($('vtLinesLabel')) $('vtLinesLabel').textContent = (v.transcript && v.transcript.label) || '핵심 따라 말하기 표현 · 학습 스크립트';
    if ($('vtNote')) {
      var noteTxt = (v.transcript && v.transcript.note) || '';
      $('vtNote').innerHTML = esc(noteTxt) +
        ' <span class="vtNoteLim">※ ' + (noteTxt.indexOf('YouTube') >= 0 ? '' : '화면 속 실시간 자막은 YouTube 자체 CC가 맡습니다. ') + '아래 문장은 구간 반복·따라 말하기용 연습 카드이며 원문 자막을 그대로 옮긴 것이 아닙니다.</span>';
    }
    var savedMap = {};
    TVS.theaterSaved().forEach(function (s) { savedMap[s.id] = 1; });
    box.innerHTML = (v.lines || []).map(function (ln, i) {
      var sid = vtLineId(v, i), on = !!savedMap[sid];
      return '<div class="vtLine' + (i === vt.activeLine ? ' on' : '') + '" data-line="' + i + '">' +
        '<button type="button" class="vtLineTime" data-line-play="' + i + '" title="이 문장 위치로 이동">≈' + vtFmt(ln.t) + '</button>' +
        '<div class="vtLineTx"><div class="en">' + esc(ln.en) + (ln.src === 'desc' ? ' <span class="vtDescTag">공식 설명 인용</span>' : '') + '</div>' +
          '<div class="ko">' + esc(ln.ko) + '</div>' +
          (ln.tip ? '<div class="tip">💡 ' + esc(ln.tip) + '</div>' : '') + '</div>' +
        '<div class="vtLineActs">' +
          '<button type="button" class="vtAct vtLinePlay" data-line-play="' + i + '" title="이 구간 재생">▶</button>' +
          '<button type="button" class="vtAct vtLineStar' + (on ? ' on' : '') + '" data-line-star="' + i + '" title="무기 창고에 저장">' + (on ? '★' : '☆') + '</button>' +
          '<button type="button" class="vtAct vtLineShadow" data-line-shadow="' + i + '" title="따라 말하기">🎤</button>' +
        '</div></div>';
    }).join('');
    if ($('vtLineCount')) {
      var nSaved = (v.lines || []).filter(function (ln, i) { return savedMap[vtLineId(v, i)]; }).length;
      $('vtLineCount').textContent = (v.lines || []).length + '문장 · 저장 ' + nSaved + '개';
    }
    vtBindLines();
  }
  function vtBindLines() {
    if (!vt) return;
    shBody.querySelectorAll('[data-line-play]').forEach(function (b) {
      b.onclick = function (e) { if (e) e.stopPropagation(); vtPlayLine(+b.getAttribute('data-line-play')); };
    });
    shBody.querySelectorAll('[data-line-star]').forEach(function (b) {
      b.onclick = function (e) { if (e) e.stopPropagation(); vtToggleSave(+b.getAttribute('data-line-star')); };
    });
    shBody.querySelectorAll('[data-line-shadow]').forEach(function (b) {
      b.onclick = function (e) { if (e) e.stopPropagation(); openShadow(+b.getAttribute('data-line-shadow')); };
    });
  }
  function vtRenderSaved() {
    if (!vt) return;
    var list = $('vtSavedList'); if (!list) return;
    var a = TVS.theaterSaved();
    if ($('vtSavedN')) $('vtSavedN').textContent = a.length + '개';
    list.innerHTML = vtSavedHtml();
    list.querySelectorAll('[data-sv-say]').forEach(function (b) {
      b.onclick = function () { var s = TVS.theaterSaved()[+b.getAttribute('data-sv-say')]; if (s) { TVOICE.say(s.en); toast('🔊 ' + esc(s.en), '🔊'); } };
    });
    list.querySelectorAll('[data-sv-del]').forEach(function (b) {
      b.onclick = function () { var s = TVS.theaterSaved()[+b.getAttribute('data-sv-del')]; if (s) { TVS.theaterBookmark({ id: s.id }); vtRenderSaved(); vtRenderLines(); } };
    });
    list.querySelectorAll('[data-sv-go]').forEach(function (b) {
      b.onclick = function () {
        var s = TVS.theaterSaved()[+b.getAttribute('data-sv-go')]; if (!s) return;
        var v = vtVideoById(s.videoId); if (!v) return;
        var idx = -1;
        (v.lines || []).forEach(function (ln, i) { if (ln.en === s.en) idx = i; });
        if (v.id !== vt.video.id) vtSelectVideo(v.id);
        if (idx >= 0) openShadow(idx);
      };
    });
  }
  /* ---- 자막 큐 바(플레이어 밖) + YouTube CC 안내 ----
     영상 위에는 어떤 오버레이도 덮지 않는다. 실제 대사 흐름은 YouTube 자체 CC가 맡고,
     우리 10문장은 구간 반복·따라 말하기용 '연습 표현 큐'로만 쓴다. */
  function vtUpdateCue() {
    if (!vt) return;
    var mode = vt.subMode || 'none';
    var ln = vt.video.lines[vt.activeLine];
    var cue = $('vtCue');
    if (cue) {
      if (ln) {
        var txt = '≈' + vtFmt(ln.t) + ' · “' + ln.en + '”';
        if (mode === 'both' || mode === 'ko') txt += ' — ' + ln.ko;
        cue.textContent = txt;
        cue.classList.add('on');
      } else {
        cue.textContent = '▶ 아래 연습 카드를 누르면 그 구간으로 이동해 반복·따라 말하기를 할 수 있어요';
        cue.classList.remove('on');
      }
    }
    var bd = $('vtBadge');
    if (bd) bd.textContent = 'STEP ' + (vt.step + 1) + ' / ' + vtSteps().length + ' · ' + vtSubLabel(vt.subMode);
    var row = $('vtCueRow');
    if (row) {
      row.classList.toggle('ko', mode === 'both' || mode === 'ko');
      row.setAttribute('data-sub', mode);
    }
    vtRenderCapNote();
  }

  /* ---------------- YouTube 자막(CC) 연동 ----------------
     · 무자막(none): YouTube CC 끔
     · 영어(en):   YouTube 영어 CC ON — 실제 대사가 흐름대로 계속 바뀜
     · 영+한(both): YouTube 영어 CC ON + 아래 연습 큐 바에 한국어 뜻
     · 한국어(ko):  YouTube 한국어 CC(있으면) 또는 자동번역(translationLanguage:'ko')
     전환 규칙: YouTube CC 프로필이 바뀔 때마다(none↔en, none↔ko, en↔ko) 횟수 제한 없이
     현재 위치·재생 상태를 챙겨 새 호스트 div + 새 YT.Player(iframe)로 즉시 다시 붙인다.
     en↔both 는 같은 영어 CC 프로필이라 iframe 을 그대로 두고 큐 바만 즉시 바꾼다. */
  var vtCapTok = 0;
  function vtCapWanted(mode) { return mode === 'en' || mode === 'both' || mode === 'ko'; }
  function vtCapProfile(m) { return m === 'ko' ? 'ko' : ((m === 'en' || m === 'both') ? 'en' : 'none'); }
  function vtPlayerVars(mode, startSec) {
    var prof = vtCapProfile(mode || 'none');
    var pv = { enablejsapi: 1, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 1, cc_load_policy: 0 };
    if (prof === 'en') {
      pv.cc_load_policy = 1; pv.cc_lang_pref = 'en'; pv.hl = 'en';
    } else if (prof === 'ko') {
      pv.cc_load_policy = 1; pv.cc_lang_pref = 'ko'; pv.hl = 'ko';
    } else {
      pv.hl = 'ko';
    }
    if (startSec && startSec > 0.5) pv.start = Math.floor(startSec);
    try { if (/^https?:$/.test(location.protocol)) pv.origin = location.origin; } catch (e) { }
    return pv;
  }
  function vtCapMsgFor(mode) {
    if (mode === 'en') return '🔤 실시간 자막: YouTube 영어 CC — 실제 대사가 흐름대로 계속 바뀝니다.';
    if (mode === 'both') return '🔤 실시간 자막: YouTube 영어 CC + 아래 연습 큐 바에 한국어 뜻을 함께 표시합니다.';
    if (mode === 'ko') return '🇰🇷 실시간 자막: YouTube 한국어 자동번역 CC(한국어 자막이 있으면 그대로 표시) — 기계 번역이라 어색할 수 있어요. 안 보이면 플레이어 ⚙ → 자막 → 자동번역 → 한국어를 눌러 주세요.';
    return '🔇 YouTube 자막 꺼짐 — 자막 없이 봅니다. 위 버튼으로 영어/한국어 자막을 켤 수 있어요.';
  }
  function vtRenderCapNote() {
    if (!vt) return;
    var el = $('vtCapNote'); if (!el) return;
    var m = vt.subMode;
    if (m === 'none') { el.className = 'vtCapNote off'; el.innerHTML = vtCapMsgFor('none'); return; }
    if (vt.capState === 'warn') { el.className = 'vtCapNote warn'; el.innerHTML = vt.capMsg || vtCapMsgFor(m); return; }
    el.className = 'vtCapNote on';
    el.innerHTML = vt.capMsg || vtCapMsgFor(m);
  }
  function vtSetCap(state, msg) {
    if (!vt) return;
    vt.capState = state; vt.capMsg = msg || '';
    vtRenderCapNote();
  }
  function vtTrackLang(t) {
    return String((t && (t.languageCode || t.language || t.lang)) || '').toLowerCase();
  }
  function vtPickTrack(tracks, lang) {
    var best = null, asr = null;
    (tracks || []).forEach(function (t) {
      var lc = vtTrackLang(t);
      if (lc !== lang && lc.indexOf(lang + '-') !== 0 && lc.indexOf(lang + '_') !== 0) return;
      var isAsr = (t.kind === 'asr') || (t.vssId && String(t.vssId).indexOf('a.' + lang) === 0);
      if (isAsr) { if (!asr) asr = t; } else if (!best) best = t;
    });
    return best || asr;
  }
  function vtCapTrackObj(t, translateTo) {
    var o = { languageCode: (t && (t.languageCode || t.language)) || 'en' };
    if (t && t.kind) o.kind = t.kind;
    if (translateTo) o.translationLanguage = { languageCode: translateTo };
    return o;
  }
  function vtTrackList() {
    try {
      if (!vt || !vt.player || !vt.player.getOption) return null;
      var tl = vt.player.getOption('captions', 'tracklist');
      return (tl && tl.length) ? tl : null;
    } catch (e) { return null; }
  }
  function vtCapFlush() { if (vt && vt.capAttempt) { try { vt.capAttempt(); } catch (e) { } } }
  function vtApplyCaptions(mode) {
    if (!vt) return;
    var self = vt, mySeq = vt.mountSeq;
    var tok = ++vtCapTok;
    vt.capAttempt = null;
    if (!vt.ready || !vt.player) return;
    var p = vt.player;
    if (vtCapProfile(mode) === 'none') {
      // 무자막: 어떤 모듈도 로드/언로드하지 않는다. 새 iframe 은 cc_load_policy:0 으로 이미 떴다.
      // 혹시 남아 있는 자막 트랙이 있으면 끈다.
      try { if (p.setOption && vtTrackList()) p.setOption('captions', 'track', {}); } catch (e) { }
      vtSetCap('off', vtCapMsgFor('none'));
      return;
    }
    vtSetCap('pending', '⏳ YouTube 자막을 켜는 중…');
    try { if (p.loadModule) p.loadModule('captions'); } catch (e) { }
    var tries = 0;
    function live() { return vt === self && mySeq === self.mountSeq && tok === vtCapTok && vtCapProfile(mode) === vtCapProfile(self.subMode) && self.ready && self.player === p; }
    function attempt() {
      if (!live()) return;
      var tl = vtTrackList();
      if (tl) { vtApplyCaptionTrack(self.subMode, tl, mySeq); return; }
      if (++tries < 20) { setTimeout(attempt, 260); return; }
      vt.capAttempt = null;
      vtCapFallback(mode, mySeq);
    }
    vt.capAttempt = attempt;
    attempt();
  }
  function vtApplyCaptionTrack(mode, tracks, seq) {
    if (!vt || vtCapProfile(mode) !== vtCapProfile(vt.subMode)) return;
    if (seq != null && seq !== vt.mountSeq) return;
    mode = vt.subMode;
    vt.capAttempt = null;
    var p = vt.player, opt = null, msg = '';
    if (mode === 'ko') {
      var kt = vtPickTrack(tracks, 'ko');
      if (kt) { opt = vtCapTrackObj(kt); msg = '🇰🇷 실시간 자막: YouTube 한국어 CC — 실제 대사가 흐름대로 바뀝니다.'; }
      else {
        var src = vtPickTrack(tracks, 'en') || tracks[0];
        if (!src) { vtCapFallback(mode); return; }
        opt = vtCapTrackObj(src, 'ko');
        msg = vtCapMsgFor('ko');
      }
    } else {
      var et = vtPickTrack(tracks, 'en');
      if (!et) {
        var langs = tracks.map(function (t) { return vtTrackLang(t); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ');
        vtSetCap('warn', '⚠️ 이 영상에는 YouTube 영어 자막 트랙이 없어요' + (langs ? ' (있는 자막: ' + esc(langs) + ')' : '') + ' — 무자막으로 보거나 플레이어의 ⚙ → 자막에서 직접 골라 주세요.');
        return;
      }
      opt = vtCapTrackObj(et);
      msg = vtCapMsgFor(mode);
    }
    try { p.setOption('captions', 'track', opt); } catch (e) { }
    vtSetCap('on', msg);
  }
  function vtCapFallback(mode) {
    if (!vt || vtCapProfile(mode) !== vtCapProfile(vt.subMode)) return;
    mode = vt.subMode;
    // 이미 cc_load_policy:1 · cc_lang_pref 로 새 iframe 을 장착했으므로 다시 재마운트하지 않는다.
    if (mode === 'ko') vtSetCap('warn', '⚠️ YouTube 자막 트랙을 확인하지 못했어요 — 자막이 안 보이면 플레이어의 ⚙ → 자막 → 자동번역 → 한국어를 직접 골라 주세요.');
    else vtSetCap('warn', '⚠️ YouTube 자막 트랙을 확인하지 못했어요 — 자막이 안 보이면 플레이어의 CC 버튼을 한 번 눌러 주세요.');
  }
  /* 자막 프로필(none / en / ko)이 바뀔 때마다: 재생 위치·재생 여부를 챙기고
     새 호스트 div + 새 YT.Player 로 즉시 다시 붙인다. 횟수 제한 없음. */
  function vtRemountPlayer(mode) {
    if (!vt) return;
    var old = vt.player;
    var t = 0, playing = false;
    try {
      if (old) {
        if (old.getCurrentTime) t = old.getCurrentTime() || 0;
        var st = (old.getPlayerState) ? old.getPlayerState() : -1;
        playing = (st === 1 || st === 3);
      }
    } catch (e) { }
    if (!(t > 0) && vt.ct > 0) t = vt.ct;
    vt.capRemounts = (vt.capRemounts || 0) + 1;
    vtCapTok++; vt.capAttempt = null;
    vt.ready = false;
    vt.player = null;
    var box = $('vtPlayer');
    try { if (old && old.destroy) old.destroy(); } catch (e) { }
    vt.pendingSeek = { t: t, play: playing };
    if (box) {
      // 이전 호스트(iframe 포함)가 남아 있으면 모두 치우고 새 호스트 div 를 붙인다
      var olds = box.querySelectorAll('#vtPlayerHost, iframe');
      for (var i = 0; i < olds.length; i++) { try { olds[i].parentNode.removeChild(olds[i]); } catch (e) { } }
      var nh = document.createElement('div');
      nh.id = 'vtPlayerHost'; nh.className = 'vtHost';
      box.appendChild(nh);
    }
    vtSetCap('pending', '⏳ ' + vtSubLabel(mode) + '으로 전환 중…');
    vtMountPlayer();
  }
  function vtHighlightLine() {
    if (!vt) return;
    shBody.querySelectorAll('.vtLine').forEach(function (el) {
      el.classList.toggle('on', +el.getAttribute('data-line') === vt.activeLine);
    });
    if (vt.shadowIdx != null) return;
    var cur = shBody.querySelector('.vtLine.on');
    if (cur && cur.scrollIntoView) {
      try {
        var r = cur.getBoundingClientRect(), br = shBody.getBoundingClientRect();
        if (r.top < br.top + 46 || r.bottom > br.bottom - 16) cur.scrollIntoView({ block: 'nearest' });
      } catch (e) { }
    }
  }
  function vtApplyRate() {
    if (!vt) return;
    shBody.querySelectorAll('.vtRateBtn').forEach(function (b) { b.classList.toggle('on', parseFloat(b.getAttribute('data-rate')) === vt.rate); });
    try { if (vt.ready && vt.player && vt.player.setPlaybackRate) vt.player.setPlaybackRate(vt.rate); } catch (e) { }
  }
  function vtApplyLoop() {
    if (!vt) return;
    var b = $('vtLoopBtn');
    if (b) { b.classList.toggle('on', !!vt.loop); var bb = b.querySelector('b'); if (bb) bb.textContent = vt.loop ? 'ON' : 'OFF'; }
  }

  /* ---------------- 조작 ---------------- */
  function vtSetSub(mode) {
    if (!vt) return;
    if (['none', 'en', 'both', 'ko'].indexOf(mode) < 0) mode = 'none';
    var prev = vt.subMode;
    var changed = prev !== mode;
    vt.subMode = mode; vt.st.subMode = mode; TVS.save();
    shBody.querySelectorAll('.vtSubBtn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-sub') === mode); });
    if (!changed) { vtUpdateCue(); return; }
    var profChanged = vtCapProfile(prev) !== vtCapProfile(mode);
    if (!profChanged) {
      // 영어(en) ↔ 영+한(both): 같은 YouTube 영어 CC 프로필 — iframe 은 그대로 두고 큐 바만 즉시 바꾼다.
      if (vt.capState === 'on') vt.capMsg = vtCapMsgFor(mode);
      vtUpdateCue();
      return;
    }
    vtCapTok++; vt.capAttempt = null;
    vt.capState = 'pending';
    vt.capMsg = '⏳ ' + vtSubLabel(mode) + '으로 전환 중…';
    vtUpdateCue();
    if (vt.player || vt.mountCount > 0) {
      vtRemountPlayer(mode);
    } else {
      // 아직 첫 플레이어가 붙기 전 — 다음 마운트가 현재 subMode 를 그대로 쓴다.
      vt.playerMode = mode;
    }
  }
  function vtSetRate(r) {
    if (!vt) return;
    r = (r === 0.75 || r === 1.25) ? r : 1;
    vt.rate = r; vt.st.rate = r; TVS.save();
    vtApplyRate();
    toast('재생 속도 ' + r + 'x', '⏩');
  }
  function vtToggleLoop() {
    if (!vt) return;
    vt.loop = !vt.loop; vt.st.loop = vt.loop; TVS.save();
    if (vt.loop && vt.activeLine >= 0) {
      var ln = vt.video.lines[vt.activeLine];
      vt.loopStart = ln.t; vt.loopEnd = ln.t + vtLineDur(vt.video, vt.activeLine);
    }
    vtApplyLoop();
    toast(vt.loop ? '🔁 문장 반복 ON — 지금 문장 구간을 계속 반복합니다' : '문장 반복 OFF', '🔁');
  }
  function vtSeek(t, play) {
    if (!vt) return;
    t = Math.max(0, Math.min((vt.video.durationSec || 3600) - 1, t));
    vt.ct = t;
    if (vt.ready && vt.player) {
      try { vt.player.seekTo(t, true); if (play) vt.player.playVideo(); } catch (e) { }
    } else {
      vt.pendingSeek = { t: t, play: !!play };
    }
  }
  function vtPlayLine(i) {
    if (!vt) return;
    var v = vt.video, ln = v.lines[i]; if (!ln) return;
    vt.activeLine = i;
    vt.loopStart = ln.t; vt.loopEnd = ln.t + vtLineDur(v, i);
    vtSeek(ln.t, true);
    vtUpdateCue(); vtHighlightLine();
  }
  function vtOnPlayerState(s) {
    if (!vt || !vt.player) return;
    if (s === 0 && vt.loop && vt.loopEnd != null) {
      try { vt.player.seekTo(vt.loopStart, true); vt.player.playVideo(); } catch (e) { }
    }
  }
  function vtOnError(code) {
    if (!vt) return;
    var fb = $('vtFallback');
    if (fb) {
      fb.classList.add('err');
      fb.style.display = 'flex';
      fb.innerHTML = '<div class="fbBox">⚠️ 이 영상은 지금 임베드 재생이 막혀 있어요 (' + esc(String(code)) + ').<br><a href="' + esc(vt.video.url) + '" target="_blank" rel="noopener">YouTube에서 열기 ›</a><br><span class="sm">학습 스크립트·타이머·따라 말하기는 그대로 쓸 수 있어요.</span></div>';
    }
  }
  function vtLoadYT(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    vtYTCbs.push(cb);
    if (vtYTLoading) return;
    vtYTLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      vtYTLoading = false;
      try { if (typeof prev === 'function') prev(); } catch (e) { }
      var cbs = vtYTCbs.slice(); vtYTCbs = [];
      cbs.forEach(function (f) { try { f(); } catch (e) { } });
    };
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function () { vtYTLoading = false; if (vt) vtOnError('api'); };
    document.head.appendChild(tag);
  }
  function vtMountPlayer() {
    if (!vt || sheetView !== 'theater') return;
    var host = $('vtPlayerHost'); if (!host) return;
    if (!(window.YT && window.YT.Player)) return;
    var self = vt;
    var seq = ++vt.mountSeq;
    var mode = vt.subMode;
    var startAt = 0;
    if (vt.pendingSeek) startAt = vt.pendingSeek.t || 0;
    vt.mountCount = (vt.mountCount || 0) + 1;
    vt.playerMode = mode;
    vt.ready = false;
    try {
      vt.player = new YT.Player(host, {
        width: '100%', height: '100%',
        videoId: vt.video.youtubeId,
        playerVars: vtPlayerVars(mode, startAt),
        events: {
          onReady: function (e) {
            if (vt !== self || seq !== self.mountSeq) return;
            if (e && e.target) self.player = e.target;
            self.ready = true;
            var fb = $('vtFallback'); if (fb && !fb.classList.contains('err')) fb.style.display = 'none';
            try { if (self.rate !== 1 && e.target.setPlaybackRate) e.target.setPlaybackRate(self.rate); } catch (err) { }
            if (self.pendingSeek) {
              var p = self.pendingSeek; self.pendingSeek = null;
              try {
                if (p.t > 0.5 && e.target.seekTo) e.target.seekTo(p.t, true);
                if (p.play && e.target.playVideo) e.target.playVideo();
              } catch (err) { }
            }
            vtApplyCaptions(self.subMode);
            vtUpdateCue();
          },
          onApiChange: function () { if (vt !== self || seq !== self.mountSeq) return; vtCapFlush(); },
          onStateChange: function (e) { if (vt !== self || seq !== self.mountSeq) return; vtOnPlayerState(e.data); },
          onError: function (e) { if (vt !== self || seq !== self.mountSeq) return; vtOnError(e.data); }
        }
      });
    } catch (err) { vtOnError('init'); }
    setTimeout(function () { if (vt === self && seq === self.mountSeq && !self.ready) vtOnError('timeout'); }, 9000);
  }
  function vtSelectVideo(id) {
    if (!vt) return;
    var v = vtVideoById(id); if (!v || v.id === vt.video.id) return;
    vtSyncState();
    vt.st.videoId = v.id; TVS.save();
    vtStopTicker();
    try { if (vt.player && vt.player.destroy) vt.player.destroy(); } catch (e) { }
    try { var d = $('vtDrawer'); if (d) d.parentNode.removeChild(d); } catch (e) { }
    vtCapTok++; vt.capAttempt = null;
    vt.player = null; vt.ready = false; vt.activeLine = -1; vt.ct = 0; vt.loopStart = null; vt.loopEnd = null; vt.pendingSeek = null; vt.shadowIdx = null;
    vt.playerMode = null; vt.capState = ''; vt.capMsg = ''; vt.capRemounts = 0; vt.mountCount = 0;
    vt.video = v;
    shBody.innerHTML = vtHtml();
    vtAfterShow();
    toast('🎬 ' + v.emoji + ' ' + v.slot + ' · ' + v.title + ' (' + v.durationLabel + ')', '🎬');
  }

  /* ---------------- 30분 코스 ---------------- */
  function vtCourseToggle() {
    if (!vt) return;
    vt.running = !vt.running;
    vt.lastTs = vtNowMs();
    if (vt.running && vt.remaining <= 0) vt.remaining = vtSteps()[vt.step].minutes * 60;
    vtRenderSteps(); vtRenderTimer();
    if (vt.running) {
      var s = vtSteps()[vt.step];
      toast('▶ ' + (vt.step + 1) + '단계 시작 · ' + s.title + ' (' + vtFmt(vt.remaining) + ')', '⏱');
    } else toast('⏸ 코스 일시정지', '⏱');
  }
  function vtCourseReset() {
    if (!vt) return;
    vt.running = false; vt.step = 0; vt.remaining = vtSteps()[0].minutes * 60;
    var p = TVS.theaterProgress();
    p.steps = [false, false, false, false]; p.sec = 0;
    vt.prog = p; TVS.theaterSaveProgress(p);
    vt.st.step = 0; TVS.save();
    vtSetSub(vtSteps()[0].subMode);
    vtRenderSteps(); vtRenderTimer();
    toast('↺ 30분 코스를 처음부터 다시 시작합니다', '⏱');
  }
  function vtGoStep(i) {
    if (!vt) return;
    var steps = vtSteps();
    i = Math.max(0, Math.min(steps.length - 1, i));
    vt.step = i; vt.remaining = steps[i].minutes * 60;
    vt.st.step = i; TVS.save();
    vtSetSub(steps[i].subMode);
    vtRenderSteps(); vtRenderTimer();
    toast((i + 1) + '단계 · ' + steps[i].title + ' (' + steps[i].minutes + '분) · 자막 모드 ' + vtSubLabel(steps[i].subMode), '🎬');
  }
  function vtNextStep() {
    if (!vt) return;
    var p = vt.prog, i = vt.step, steps = vtSteps();
    if (!p.steps[i]) { p.steps[i] = true; TVS.theaterSaveProgress(p); }
    if (i >= steps.length - 1) {
      vt.running = false; vt.remaining = 0;
      vtRenderSteps(); vtRenderTimer();
      toast('🎉 오늘의 30분 영상 코스 완료! 내일 또 만나요', '🎉');
      return;
    }
    vtGoStep(i + 1);
  }
  function vtFinishStep() {
    var p = vt.prog, steps = vtSteps(), i = vt.step;
    p.steps[i] = true; TVS.theaterSaveProgress(p);
    sfx('ok');
    if (i >= steps.length - 1) {
      vt.running = false; vt.remaining = 0;
      vtRenderSteps(); vtRenderTimer();
      toast('🎉 30분 코스 완료! 오늘도 해냈어요', '🎉');
      return;
    }
    vt.step = i + 1; vt.remaining = steps[vt.step].minutes * 60;
    vt.st.step = vt.step; TVS.save();
    vtSetSub(steps[vt.step].subMode);
    vtRenderSteps(); vtRenderTimer();
    toast('✅ ' + (i + 1) + '단계 완료 → ' + (vt.step + 1) + '단계 ' + steps[vt.step].title + ' · 자막 ' + vtSubLabel(steps[vt.step].subMode), '⏱');
  }
  function vtTick() {
    if (!vt) return;
    if (sheetView !== 'theater' || !$('vtPlayerHost') && !$('vtCue')) { vtTeardown(); return; }
    var now = vtNowMs();
    if (vt.running) {
      var dt = Math.max(0, Math.min(2, (now - vt.lastTs) / 1000));
      vt.lastTs = now;
      vt.remaining -= dt;
      vt.spentAcc = (vt.spentAcc || 0) + dt;
      if (vt.spentAcc >= 5) {
        vt.prog.sec = (vt.prog.sec || 0) + Math.round(vt.spentAcc);
        vt.spentAcc = 0;
        TVS.theaterSaveProgress(vt.prog);
      }
      if (vt.remaining <= 0) { vt.remaining = 0; vtFinishStep(); }
      else vtRenderTimer();
    }
    if (vt.ready && vt.player && vt.player.getCurrentTime) {
      var stt = -1, ct = 0;
      try { stt = vt.player.getPlayerState(); ct = vt.player.getCurrentTime() || 0; } catch (e) { }
      vt.ct = ct;
      if (vt.loop && vt.loopEnd != null && stt === 1 && ct >= vt.loopEnd - 0.08) {
        try { vt.player.seekTo(vt.loopStart, true); } catch (e) { }
      }
      var ni = vtLineAt(vt.video, ct);
      if (ni !== vt.activeLine) { vt.activeLine = ni; vtUpdateCue(); vtHighlightLine(); }
    }
  }

  /* ---------------- 무기 창고 저장 ---------------- */
  function vtToggleSave(i) {
    if (!vt) return false;
    var v = vt.video, ln = v.lines[i]; if (!ln) return false;
    var on = TVS.theaterBookmark({ id: vtLineId(v, i), videoId: v.id, videoTitle: v.title, en: ln.en, ko: ln.ko, t: ln.t, tip: ln.tip || '' });
    toast(on ? '⭐ 무기 창고에 저장했습니다 — 말문이 막힐 때 바로 꺼내 쓰세요' : '무기 창고에서 뺐습니다', on ? '⭐' : '📤');
    if (on) sfx('ok');
    vtRenderLines(); vtRenderSaved();
    return on;
  }

  /* ---------------- 따라 말하기 드로어 ---------------- */
  function vtDrawerHtml(v, i) {
    var ln = v.lines[i], total = v.lines.length;
    var saved = TVS.theaterIsSaved(vtLineId(v, i));
    return '<div class="vtDrHead">' +
        '<div class="tt"><div class="k">SHADOWING · ' + esc(v.title) + '</div>' +
        '<div class="t">🎤 따라 말하기 <span class="n">' + (i + 1) + ' / ' + total + '</span></div></div>' +
        '<button type="button" class="sh-close" id="vtShadowClose" aria-label="닫기">✕</button></div>' +
      '<div class="vtDrBody">' +
        '<div class="vtDrCard">' +
          '<div class="vtDrTime">≈ ' + vtFmt(ln.t) + ' · 핵심 표현 <b>' + esc(ln.key || '') + '</b>' + (ln.src === 'desc' ? ' <span class="vtDescTag">공식 설명 인용</span>' : '') + '</div>' +
          '<div class="vtDrEn">' + esc(ln.en) + '</div>' +
          '<div class="vtDrKo">' + esc(ln.ko) + '</div>' +
          (ln.tip ? '<div class="vtDrTip">💡 ' + esc(ln.tip) + '</div>' : '') +
        '</div>' +
        '<div class="vtDrPlayRow">' +
          '<button type="button" class="btn amber sm" id="vtDrPlay">▶ 이 문장 듣기</button>' +
          '<button type="button" class="btn ghost sm' + (vt.loop ? ' on' : '') + '" id="vtDrLoop">🔁 구간 반복</button>' +
          '<button type="button" class="btn ghost sm" id="vtDrTts">🔊 천천히 듣기</button>' +
        '</div>' +
        '<div class="vtDrAsk">영상을 듣고 그대로 따라 말해 보세요. 🎤 마이크를 누르거나 직접 입력해도 됩니다.</div>' +
        '<div class="vtDrInput ftextWrap">' +
          '<textarea id="vtShadowInput" class="ftext" rows="2" placeholder="' + esc(ln.en) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>' +
          micHtml('en-US') +
        '</div>' +
        '<div class="vtDrBtns">' +
          '<button type="button" class="btn green" id="vtShadowGrade">✅ 채점하기</button>' +
          '<button type="button" class="btn ghost" id="vtShadowSave">' + (saved ? '⭐ 저장됨' : '☆ 무기 창고 저장') + '</button>' +
        '</div>' +
        '<div id="vtShadowRes" class="vtDrRes"></div>' +
      '</div>' +
      '<div class="vtDrFoot">' +
        '<button type="button" class="btn ghost sm" id="vtDrPrev"' + (i <= 0 ? ' disabled' : '') + '>‹ 이전 문장</button>' +
        '<button type="button" class="btn ghost sm" id="vtDrNext"' + (i >= total - 1 ? ' disabled' : '') + '>다음 문장 ›</button>' +
      '</div>';
  }
  function openShadow(i) {
    if (!vt) return;
    if (vt.shadowIdx === i && $('vtDrawer')) return;
    var v = vt.video, ln = (v.lines || [])[i]; if (!ln) return;
    vt.shadowIdx = i;
    vt.activeLine = i;
    vt.loopStart = ln.t; vt.loopEnd = ln.t + vtLineDur(v, i);
    vtSeek(ln.t, true);
    vtUpdateCue(); vtHighlightLine();
    var old = $('vtDrawer'); if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'vtDrawer'; d.className = 'vtDrawer';
    d.innerHTML = vtDrawerHtml(v, i);
    sheet.appendChild(d);
    bindMics(d);
    var closeBtn = $('vtShadowClose'); if (closeBtn) closeBtn.onclick = closeShadow;
    var pb = $('vtDrPlay'); if (pb) pb.onclick = function () { vt.loopStart = ln.t; vt.loopEnd = ln.t + vtLineDur(v, i); vtSeek(ln.t, true); };
    var lb = $('vtDrLoop'); if (lb) lb.onclick = function () { vtToggleLoop(); lb.classList.toggle('on', !!vt.loop); };
    var tb = $('vtDrTts'); if (tb) tb.onclick = function () { TVOICE.say(ln.en, { rate: 0.8 }); toast('🔊 천천히 읽어 드립니다 — 입 모양을 따라 해 보세요', '🔊'); };
    var gb = $('vtShadowGrade'); if (gb) gb.onclick = function () { vtGradeShadow(i); };
    var sb = $('vtShadowSave'); if (sb) sb.onclick = function () { vtToggleSave(i); sb.textContent = TVS.theaterIsSaved(vtLineId(v, i)) ? '⭐ 저장됨' : '☆ 무기 창고 저장'; };
    var pv = $('vtDrPrev'); if (pv) pv.onclick = function () { if (i > 0) openShadow(i - 1); };
    var nx = $('vtDrNext'); if (nx) nx.onclick = function () { if (i < v.lines.length - 1) openShadow(i + 1); };
    try { var inp = $('vtShadowInput'); if (inp) inp.focus(); } catch (e) { }
  }
  function closeShadow() {
    var d = $('vtDrawer'); if (d) d.parentNode.removeChild(d);
    if (vt) { vt.shadowIdx = null; vtRenderLines(); }
  }
  function vtGradeShadow(i) {
    if (!vt) return null;
    var v = vt.video, ln = v.lines[i]; if (!ln) return null;
    var inp = $('vtShadowInput'), resBox = $('vtShadowRes');
    var raw = inp ? String(inp.value || '').trim() : '';
    if (!raw) { toast('따라 말한 문장을 입력하거나 🎤 마이크로 말해 주세요', '🎤'); if (inp) { try { inp.focus(); } catch (e) { } } return null; }
    var minW = Math.max(2, Math.min(10, vtWords(ln.en)));
    var res = TVS.grade(raw, { level: v.gradeLevel || 'A2', minWords: minW, keys: ln.keys || null, mode: 'drill', intent: ln.en });
    res.model = ln.en;
    var sim = 0;
    try { sim = (typeof TCOACH !== 'undefined' && TCOACH.similarity) ? TCOACH.similarity(raw, ln.en) : 0; } catch (e) { sim = 0; }
    var onlyPunct = res.corrected && sameSentence(res.corrected, raw);
    var html = '<div class="fbCard strict vtStrict">' + strictCardHtml(res, null, { title: 'SHADOWING FEEDBACK · 엄격 채점', raw: raw, maxIssues: 3 }) + '</div>' +
      '<div class="vtSim">🎯 원문과 일치도 <b>' + Math.round(sim * 100) + '%</b>' +
      (onlyPunct ? ' · <span class="ok">마침표만 다르면 교정으로 보지 않아요</span>' : '') + '</div>';
    if (resBox) resBox.innerHTML = html;
    sfx(res.score >= 70 ? 'ok' : 'blip');
    return res;
  }

  /* ---------------- 시어터 바인딩 ---------------- */
  function vtAfterShow() {
    if (!vt) return;
    vtStopTicker();
    shBody.querySelectorAll('.vtVid').forEach(function (b) {
      b.onclick = function () { vtSelectVideo(b.getAttribute('data-vid')); };
    });
    shBody.querySelectorAll('.vtSubBtn').forEach(function (b) {
      b.onclick = function () { vtSetSub(b.getAttribute('data-sub')); };
    });
    shBody.querySelectorAll('.vtRateBtn').forEach(function (b) {
      b.onclick = function () { vtSetRate(parseFloat(b.getAttribute('data-rate'))); };
    });
    var lb = $('vtLoopBtn'); if (lb) lb.onclick = vtToggleLoop;
    var cp = $('vtCoursePlay'); if (cp) cp.onclick = vtCourseToggle;
    var cr = $('vtCourseReset'); if (cr) cr.onclick = vtCourseReset;
    var sn = $('vtStepNext'); if (sn) sn.onclick = vtNextStep;
    vtApplyRate(); vtApplyLoop();
    vtRenderSteps(); vtRenderTimer(); vtRenderLines(); vtRenderSaved(); vtUpdateCue();
    vtLoadYT(function () { vtMountPlayer(); });
    vt.timerId = setInterval(vtTick, 250);
  }

  /* ============================================================
     MOBILE SHEETS
     ============================================================ */
  function openBoothList() {
    var bl = TVS.getBooths();
    show({
      view: 'booths', kicker: 'TODAY’S BOOTHS', title: '🎙️ 오늘의 롤플레잉 부스', sub: TVS.dateLabel() + ' · 매일 3곳이 자동 교체됩니다',
      body: '<div class="qa">' + bl.map(function (b) {
        return '<div class="row" data-booth="' + b.booth.id + '" style="cursor:pointer;padding:12px"><div class="av a" style="width:36px;height:36px;font-size:17px">' + b.scenario.emoji + '</div><div class="tx">' +
          '<div class="e">부스 ' + b.booth.n + ' · ' + b.scenario.ko + (b.rec ? ' <span class="rec">원장 추천</span>' : '') + '</div>' +
          '<div class="k">' + b.scenario.en + ' · ' + b.scenario.level + ' · ' + b.scenario.blurb + '</div></div></div>';
      }).join('') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:12px"><button class="btn ghost sm" id="mShift" style="flex:1">📅 날짜 +1일 테스트</button><button class="btn ghost sm" id="mReset">🔄 오늘로</button></div>',
      foot: ''
    });
    shBody.querySelectorAll('[data-booth]').forEach(function (el) {
      el.onclick = function () { openBooth(el.getAttribute('data-booth')); };
    });
    $('mShift').onclick = function () { shiftDay(1); openBoothList(); };
    $('mReset').onclick = function () { shiftDay(0, true); openBoothList(); };
  }
  function openStaffList() {
    show({
      view: 'stafflist', kicker: 'VIP SQUAD', title: '🏛️ 전담 스쿼드 6인', sub: '이투니님 한 사람만을 위해 움직이는 6명의 전담 팀',
      body: '<div class="qa">' + STAFF.map(function (st) {
        return '<div class="row" data-staff="' + st.id + '" style="cursor:pointer;padding:12px;align-items:center"><img src="' + PORTRAITS[st.photo] + '" style="width:44px;height:44px;border-radius:13px;object-fit:cover;object-position:50% 18%">' +
          '<div class="tx"><div class="e">' + st.emoji + ' ' + (st.name || st.en) + ' <span style="font-size:10px;color:var(--muted)">' + st.en + '</span></div>' +
          '<div class="k">' + st.role + ' · ' + st.tag + '</div></div><span class="go" style="color:#C4B39D">›</span></div>';
      }).join('') + '</div>', foot: ''
    });
    shBody.querySelectorAll('[data-staff]').forEach(function (el) {
      el.onclick = function () { openStaff(el.getAttribute('data-staff')); };
    });
  }

  /* ============================================================
     DAY SHIFT
     ============================================================ */
  function shiftDay(n, reset) {
    S.dayShift = reset ? 0 : ((S.dayShift || 0) + n);
    TVS.save(); renderSide(); TVE.refresh();
    if (reset) toast('오늘 날짜로 돌아왔습니다', '📅');
    else {
      var bl = TVS.getBooths();
      toast(TVS.dateLabel() + ' 부스로 교체 · ' + bl.map(function (b) { return b.scenario.ko; }).join(' / '), '📅');
    }
  }

  /* ============================================================
     BOOT
     ============================================================ */
  function boot() {
    try {
      var q0 = new URLSearchParams(location.search);
      if (q0.get('reset') === '1') {
        localStorage.removeItem('tve_state_v2');
        try { localStorage.removeItem('tve_coach_v1'); } catch (e) { }
        location.replace(location.pathname);
        return;
      }
    } catch (e) { }
    renderSide();
    TVE.boot();
    renderHud();
    try { TCOACH.syncProfile(); } catch (e) { }
    window.TVEOPEN = { room: openRoom, booth: openBooth, staff: openStaff, plan: openPlan, guide: openGuide,
      dayPattern: openDayPattern,
      theater: openTheater,
      theaterState: function () { return vtState(); },
      theaterRuntime: function () {
        if (!vt) return null;
        var tl = null;
        try { tl = (vt.ready && vt.player && vt.player.getOption) ? vt.player.getOption('captions', 'tracklist') : null; } catch (e) { tl = null; }
        var curTr = null;
        try { curTr = (vt.ready && vt.player && vt.player.getOption) ? vt.player.getOption('captions', 'track') : null; } catch (e) { curTr = null; }
        return { videoId: vt.video.id, step: vt.step, stepIndex: vt.step, remaining: vt.remaining, running: vt.running, subMode: vt.subMode, rate: vt.rate, loop: !!vt.loop, activeLine: vt.activeLine, ready: vt.ready, ct: vt.ct, loopStart: vt.loopStart, loopEnd: vt.loopEnd, playbackRate: (vt.ready && vt.player && vt.player.getPlaybackRate) ? vt.player.getPlaybackRate() : null,
          playerMode: vt.playerMode, capState: vt.capState, capMsg: vt.capMsg, capRemounts: vt.capRemounts || 0, mountCount: vt.mountCount || 0, mountSeq: vt.mountSeq || 0, tracks: tl ? tl.length : 0, track: curTr || null };
      },
      theaterSelect: vtSelectVideo, theaterSub: vtSetSub, theaterRate: vtSetRate, theaterLoop: vtToggleLoop,
      theaterPlayLine: vtPlayLine, theaterStep: vtGoStep, theaterToggle: vtCourseToggle, theaterReset: vtCourseReset,
      theaterNext: vtNextStep, theaterShadow: openShadow, theaterCloseShadow: closeShadow, theaterGrade: vtGradeShadow,
      theaterSave: vtToggleSave, theaterFast: function (sec) { if (vt) { vt.remaining = Math.max(0.3, vt.remaining - (sec || 0)); vt.lastTs = vtNowMs(); } },
      videos: (typeof VIDEO_THEATER !== 'undefined' ? VIDEO_THEATER : null),
      grammar: openGrammar, drill: function (k, id) { openDrill(k || 'say', id); },
      assemble: openAssemble, recap: openRecap, armory: armoryHtml, hud: renderHud, coach: (typeof TCOACH !== 'undefined' ? TCOACH : null),
      test: openTest, allHands: startAllHands, allHandsReport: openAllHandsReport,
      shareCard: openShareCard,
      share: { mailto: mailtoUrl, sms: smsUrl, copy: copyText, allHandsText: function () { return TVS.allHandsText(); }, levelText: function () { return TVS.levelTestText(); } },
      call: function (scId, boothId, mode) { startCall(scId, boothId, { mode: mode || 'role' }); },
      chat: function (mode, scId, boothId) { startChat(mode || 'word', scId, boothId); } };
    TVE.onLog = pushTalk;
    TVE.onAllHands = onAllHands;
    if ($('topMeetBtn')) $('topMeetBtn').onclick = startAllHands;
    if ($('topTheaterBtn')) $('topTheaterBtn').onclick = function () { openTheater(); };
    if ($('skGo')) $('skGo').onclick = function () {
      var b = TVS.getBooths()[0];
      openAssemble(b.scenario.id, b.booth.id);
    };
    if ($('mhSkip')) $('mhSkip').onclick = function () {
      TVE.allHandsStop();
      meetHud(false);
      openAllHandsReport();
    };
    TVE.onProposal = function (info) {
      if (S.pendingProposal) { renderProposalBadge(); return; }
      if (new Date().getTime() - lastProposalAt < 90000) return;
      announceProposal('office:' + (info && info.group ? info.group : 'talk'), '✨ 직원들 토론에서 새 커리큘럼 제안이 도착했습니다');
    };
    if ($('proposalBadge')) $('proposalBadge').onclick = function () { openProposal(); };
    renderProposalBadge();
    if ($('talkFeed')) {
      $('talkFeed').onclick = function () {
        var wrap = $('talkWrap');
        wrap.classList.toggle('on');
        var on = wrap.classList.contains('on');
        $('talkCk').textContent = on ? '접기 ⌃' : '로그 ›';
        if (on) renderTalkLog();
      };
    }

    applyVipPhoto();
    $('vipCard').onclick = openPlan;
    if ($('guideCard')) $('guideCard').onclick = function (e) { if (!e.target.closest('[data-gstep]')) openGuide(); };
    $('mMemberChip').onclick = openPlan;
    $('topConsultBtn').onclick = openConsult;
    $('shiftDayBtn').onclick = function () { shiftDay(1); };
    $('refreshRotBtn').onclick = function () { shiftDay(0, true); };
    document.querySelectorAll('.qbtn').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-act');
        if (a === 'test') openTest();
        else if (a === 'consult') openConsult();
        else if (a === 'report') openReport();
        else if (a === 'plan') openPlan();
        else if (a === 'grammar') openGrammar();
        else if (a === 'assemble') openAssemble(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id);
        else if (a === 'allhands') startAllHands();
        else if (a === 'phone') startCall(TVS.getBooths()[0].scenario.id, TVS.getBooths()[0].booth.id, { mode: 'free' });
        else if (a === 'theater') openTheater();
      };
    });
    $('boothList').addEventListener('click', function (e) {
      var row = e.target.closest('[data-booth]');
      if (row) openBooth(row.getAttribute('data-booth'));
    });
    $('roster').addEventListener('click', function (e) {
      var t = e.target.closest('[data-staff]');
      if (t) openStaff(t.getAttribute('data-staff'));
    });
    document.querySelectorAll('.mtab').forEach(function (t) {
      t.onclick = function () {
        document.querySelectorAll('.mtab').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        var tab = t.getAttribute('data-tab');
        if (tab === 'office') { vtSyncTab(false); close(); TVE.resetView(); }
        else if (tab === 'booths') openBoothList();
        else if (tab === 'theater') openTheater();
        else if (tab === 'staff') openStaffList();
        else if (tab === 'report') openReport();
        else if (tab === 'plan') openPlan();
      };
    });
    $('soundBtn').onclick = function () {
      soundOn = !soundOn;
      $('soundBtn').textContent = soundOn ? '🔔' : '🔕';
      toast(soundOn ? '효과음이 켜졌습니다' : '효과음이 꺼졌습니다', soundOn ? '🔔' : '🔕');
    };
    $('viewCtl').querySelectorAll('[data-zoom]').forEach(function (b) {
      b.onclick = function () {
        var z = b.getAttribute('data-zoom');
        if (z === 'reset') TVE.resetView(); else TVE.zoom(z === 'in' ? 1 : -1);
      };
    });

    /* clock */
    function tick() {
      var d = new Date();
      $('clockTxt').textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      $('dateTxt').textContent = TVS.dateLabel(d);
      if (d.getMinutes() % 30 === 0) renderSide();
    }
    tick(); setInterval(tick, 20000);

    /* deep link (?booth=izakaya) for demos */
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('booth')) {
        var sc = TVS.scenarioById(q.get('booth'));
        if (sc) {
          var found = null;
          TVS.getBooths().forEach(function (b) { if (b.scenario.id === sc.id) found = b; });
          if (found) setTimeout(function () { openBooth(found.booth.id); }, 400);
        }
      }
    } catch (e) { }
  }

  /* ---------------- 하단 탭바 실측 동기화 ----------------
     홈 화면(standalone)에서는 홈 인디케이터 안전영역만큼 탭바가 더 높아진다.
     실제 높이를 재서 --mnav-total에 넣어 위쪽 칩 줄·토의 바가 탭바에 가려지지 않게 한다. */
  function syncNavHeight() {
    var t = $('mobileTabs');
    if (!t) return;
    var h = t.getBoundingClientRect().height;
    if (!h) { document.documentElement.style.removeProperty('--mnav-total'); return; }
    var px = Math.round(h) + 'px';
    if (document.documentElement.style.getPropertyValue('--mnav-total') !== px) {
      document.documentElement.style.setProperty('--mnav-total', px);
    }
  }
  function queueNavHeight() {
    if (window.requestAnimationFrame) requestAnimationFrame(syncNavHeight);
    else setTimeout(syncNavHeight, 60);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', queueNavHeight);
  else queueNavHeight();
  window.addEventListener('resize', queueNavHeight);
  window.addEventListener('load', queueNavHeight);
  window.addEventListener('orientationchange', function () { setTimeout(syncNavHeight, 250); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', queueNavHeight);
    window.visualViewport.addEventListener('scroll', queueNavHeight);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
