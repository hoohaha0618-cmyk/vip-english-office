"""Headless boot of the UI layer on the stubbed DOM (no browser).

Catches runtime errors in the new screens (부스 모드 선택 · 채팅 · 전화 · 문법 패턴)
before deploying. Event handlers that need real DOM events are exercised in the
browser check; here we make sure every screen renders without throwing.

Run: python3 tools/ui_smoke.py
"""
import json
import pathlib
import sys

from py_mini_racer import MiniRacer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sim_test  # noqa: E402

SRC = sim_test.SRC

EXTRA = r"""
var __ls = {};
var localStorage = {
  getItem: function (k) { return __ls[k] === undefined ? null : __ls[k]; },
  setItem: function (k, v) { __ls[k] = String(v); },
  removeItem: function (k) { delete __ls[k]; }
};
var navigator = { userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 };
var location = { search: '', pathname: '/', replace: function () {} };
function URLSearchParams(s) { this.get = function () { return null; }; }
function Event(t) { this.type = t; }
function AudioContext() {
  return { currentTime: 0, destination: {},
    createOscillator: function () { return { frequency: {}, connect: function () {}, start: function () {}, stop: function () {}, type: '' }; },
    createGain: function () { return { gain: { setValueAtTime: function () {}, exponentialRampToValueAtTime: function () {} }, connect: function () {} }; } };
}
window.AudioContext = AudioContext;
window.localStorage = localStorage;
window.isSecureContext = true;
window.SpeechRecognition = null;
window.webkitSpeechRecognition = null;
window.speechSynthesis = undefined;
window.SpeechSynthesisUtterance = undefined;
function setInterval(fn, ms) { return 1; }
function clearInterval(id) { }
var PORTRAITS = { d_principal: '', s_scenario: '', t_speaking: '', a_data: '', p_phone: '', c_concierge: '', vip: '' };
"""

ctx = MiniRacer()
ctx.eval(sim_test.STUB)
ctx.eval(EXTRA)
ctx.eval('__seed = 20261201;')
ctx.eval("__viewport = { w: 1440, h: 900, mobile: false };")
for name in ('data.js', 'videos.js', 'state.js', 'voice.js', 'patterns.js', 'dialog.js', 'coach.js', 'office.js', 'ui.js'):
    ctx.eval((SRC / name).read_text(encoding='utf-8'))

fails = []


def step(name, js, expect_ok=True):
    try:
        r = ctx.eval(js)
        print(('  ok   ' if expect_ok else '  ..   ') + name + '  ' + str(r)[:160])
    except Exception as e:
        print('  FAIL ' + name + '  ' + str(e)[:400])
        fails.append(name)


ctx.eval('TVEOPEN = window.TVEOPEN;')
print('UI smoke test')
step('boot', "typeof TVEOPEN")
step('boot: TVE/state', "JSON.stringify({booths: TVS.getBooths().length, side: document.getElementById('boothList').innerHTML.length > 0})")
for sc in ('airport', 'restaurant', 'hotel', 'cafe', 'realestate', 'business'):
    step('booth:%s' % sc, "TVEOPEN.booth(TVS.getBooths().filter(function(b){return b.scenario.id==='%s';})[0] ? TVS.getBooths().filter(function(b){return b.scenario.id==='%s';})[0].booth.id : 'booth1'); 'ok'" % (sc, sc))
step('chat:word', "TVEOPEN.chat('word','restaurant','booth1'); document.getElementById('msgs').innerHTML.length > 0")
step('chat:free', "TVEOPEN.chat('free','cafe','booth2'); 'ok'")
step('call:role', "TVEOPEN.call('hotel','booth1','role'); document.getElementById('callLine').innerHTML.length > 0")
step('call:free', "TVEOPEN.call('cafe','booth2','free'); document.getElementById('micPill').textContent")
step('grammar', "TVEOPEN.grammar(); document.getElementById('patAdd') ? 'rendered' : 'missing'")
step('drill', "TPAT.record('Could you help me?', {score: 90}); TVEOPEN.drill('say'); document.getElementById('drillInput') ? 'rendered' : 'missing'")
step('room:lounge', "TVEOPEN.room('lounge'); 'ok'")
step('room:atrium', "TVEOPEN.room('atrium'); 'ok'")
step('report', "TVEOPEN.guide(); 'ok'")
step('plan', "TVEOPEN.plan(); 'ok'")
step('test:level', "TVEOPEN.test(); document.getElementById('shTitle').innerHTML.indexOf('레벨별') >= 0 ? 'rendered' : 'missing'")
step('test:stage A2', "document.getElementById('shSub').innerHTML.indexOf('A2') >= 0 ? 'A2 stage' : document.getElementById('shSub').innerHTML")
step('placement save', "TVS.savePlacement({level:'B1',score:63,areas:{grammar:68,vocabulary:61,fluency:58,context:72},weak:['시제(과거형)'],stages:[{level:'A2',score:80,passed:true}]}); TVS.S.cefr")
step('report:placement', "TVEOPEN.report ? 'n/a' : (TVS.placement().level)")
step('allhands:plan', "TVS.S.allHands = TVS.allHandsPlan(); 'ok'")
step('allhands:report', "TVEOPEN.allHandsReport(); document.getElementById('shTitle').innerHTML.indexOf('전체회의') >= 0 ? 'rendered' : 'missing'")
step('share:mailto', "TVEOPEN.share.mailto('제목','본문').indexOf('mailto:hooha0618@naver.com?subject=') === 0 ? 'ok' : TVEOPEN.share.mailto('제목','본문')")
step('share:sms', "TVEOPEN.share.sms('본문').indexOf('sms:?&body=') === 0 ? 'ok' : TVEOPEN.share.sms('본문')")
step('share:texts', "(TVEOPEN.share.allHandsText().indexOf('전체회의 결과') >= 0 && TVEOPEN.share.levelText().indexOf('레벨별 실력 테스트') >= 0) ? 'ok' : 'missing'")
step('allhands:start', "TVEOPEN.allHands(); JSON.stringify(TVE.allHandsState().phase)")
step('allhands:state', "TVE.allHandsState().staff.filter(function(s){return s.group==='allhands';}).length")

print('\n[신규 4대 UX]')
step('trip:info', "JSON.stringify(TVS.tripInfo())")
step('trip:booths', "JSON.stringify(TVS.getBooths().map(function(b){return b.scenario.id+(b.rec?'*':'')+(b.trip?'!':'');}))")
step('plan:today', "TVS.getBooths().map(function(b){return b.scenario.id;}).join(',')")
step('plan:rec', "TVS.getBooths().filter(function(b){return b.rec;}).length")
step('kit:immigration', "TCOACH.kit(TVS.scenarioById('immigration')).chips.length")
step('kit:fallback', "TCOACH.kit(TVS.scenarioById('business')).label")
step('drillQueue', "TCOACH.drillQueue(TVS.scenarioById('hotel'),3).map(function(d){return d.id;}).join(',')")
step('drill:blocks', "TCOACH.blocks(DRILL_SENTENCES[0],0).length === TCOACH.tokens(DRILL_SENTENCES[0].en).length")
step('drill:check', "JSON.stringify(TCOACH.checkWord(DRILL_SENTENCES[0], [], {w:TCOACH.tokens(DRILL_SENTENCES[0].en)[0]}))")
step('recap', "(function(){var r=TCOACH.recap([{raw:'i want to check in',corrected:'I want to check in',model:'I’d like to check in, please.',score:62,issue:'관사를 붙이세요.'},{raw:'when breakfast',corrected:'When breakfast?',model:'What time is breakfast served?',score:44,issue:'문장을 완성하세요.'}]); return JSON.stringify({n:r.n,avg:r.avg,first:r.items[0].natural,nat2:r.items[1].natural});})()")
step('streak:mission', "JSON.stringify(TCOACH.mission())")
step('streak:add', "JSON.stringify(TCOACH.addStep('assemble',3))")
step('streak:after', "TCOACH.streak() + ' / ' + TCOACH.mission().doneCount")
step('weak:add', "TCOACH.weakAdd('checkin','체크인 좀 할 수 있을까요?') ? TCOACH.weakList().length : -1")
step('ui:hud', "TVEOPEN.hud(); document.getElementById('skDays').textContent.length > 0")
step('ui:armory', "TVEOPEN.armory(TVS.scenarioById('immigration')).indexOf('amChip') > 0")
step('ui:assemble', "TVEOPEN.assemble('hotel','booth1'); document.getElementById('shTitle').innerHTML.indexOf('조립') >= 0")
step('ui:assemble:blocks', "document.getElementById('shBody').innerHTML.indexOf('data-blk') > 0")
step('ui:recap', "TVEOPEN.recap({sc:TVS.scenarioById('hotel'),turns:[{raw:'i want check in',corrected:'I want check in',model:'I’d like to check in, please.',score:55,issue:'동사원형을 쓰세요.'}]}); document.getElementById('shTitle').innerHTML.indexOf('리캡') >= 0")
step('ui:cheer', "typeof TVE.cheer === 'function' ? TVE.cheer(['축하합니다!']) : -1")

# ---------------- 영상 시어터 — 단일 마운트 + 로컬 실시간 자막 ----------------
print('\n[영상 시어터 — 영상당 1번 마운트 · 자막은 앱이 직접 그린다(YouTube CC 안 씀)]')


def check(name, js, want=True):
    try:
        got = ctx.eval(js)
    except Exception as e:
        print('  FAIL ' + name + '  ' + str(e)[:300])
        fails.append(name)
        return None
    ok = (got == want)
    print(('  ok   ' if ok else '  FAIL ') + name + '  ' + str(got)[:190])
    if not ok:
        fails.append(name)
    return got


ctx.eval(r"""
__ytTime = 12; __ytState = 1; __ytDur = 313; __ytRate = 1;
__ccCalls = []; __seekCalls = []; __playCalls = 0; __destroyed = 0; __ytOptsList = []; __timers = [];
function setTimeout(fn, ms) { __timers.push(fn); return __timers.length; }
function __flush(max) {
  var n = 0;
  while (__timers.length && n < (max || 80)) {
    var f = __timers.shift(); n++;
    try { f(); } catch (e) { window.__flushErr = String(e); }
  }
  return n;
}
var YT = { Player: function (host, opts) {
  var self = this;
  window.__ytOpts = opts; self.opts = opts; __ytOptsList.push(opts);
  self.getPlayerState = function () { return __ytState; };
  self.getCurrentTime = function () { return __ytTime; };
  self.getDuration = function () { return __ytDur; };
  self.getPlaybackRate = function () { return __ytRate; };
  self.setPlaybackRate = function (r) { __ytRate = r; };
  self.loadModule = function (m) { __ccCalls.push(['loadModule', m]); };
  self.unloadModule = function (m) { __ccCalls.push(['unloadModule', m]); };
  self.setOption = function (mod, opt, val) { __ccCalls.push(['setOption', mod, opt, val]); };
  self.getOption = function (mod, opt) { __ccCalls.push(['getOption', mod, opt]); return null; };
  self.seekTo = function (t, allow) { __seekCalls.push(t); };
  self.playVideo = function () { __playCalls++; };
  self.destroy = function () { __destroyed++; };
  if (opts && opts.events && opts.events.onReady) setTimeout(function () { opts.events.onReady({ target: self }); }, 0);
} };
window.YT = YT;
window.__ytOpts = null;
/* 스텁 DOM: createElement 로 만든 요소도 id 를 주면 getElementById 로 찾을 수 있게, appendChild 는 parentNode 도 붙인다 */
var __simCreate = document.createElement;
document.createElement = function (tag) { var e = __simCreate(tag); Object.defineProperty(e, 'id', { set: function (v) { this._id = v; __els[v] = this; }, get: function () { return this._id; } }); return e; };
var __simAppend = El.prototype.appendChild;
El.prototype.appendChild = function (c) { try { c.parentNode = this; } catch (e) { } return __simAppend.call(this, c); };
function __pvBrief() {
  var pv = (window.__ytOpts && window.__ytOpts.playerVars) || null;
  if (!pv) return null;
  return { cc: pv.cc_load_policy, pref: pv.cc_lang_pref === undefined ? null : pv.cc_lang_pref, hl: pv.hl === undefined ? null : pv.hl, start: pv.start === undefined ? null : pv.start };
}
""")

step('theater:open', "TVEOPEN.theater('peppa-swim'); __flush(4); JSON.stringify({sub: TVEOPEN.theaterRuntime().subMode, ready: TVEOPEN.theaterRuntime().ready, mc: TVEOPEN.theaterRuntime().mountCount, cueCount: TVEOPEN.theaterRuntime().cueCount, ac: TVEOPEN.theaterRuntime().activeCue, err: window.__flushErr || null})")

# ---- 2026-12-31 수정: 열자마자 자막이 보인다 (기본 both · 첫 대사 전 인트로 안내) ----
print('\n[열자마자 자막 보임 — 기본 영+한 · 첫 대사 전 인트로 안내]')
check('열자마자 기본 자막은 영+한(both) — 무자막이 아니다', "JSON.stringify({sub:TVEOPEN.theaterRuntime().subMode, boxSub:document.getElementById('vtSubBox').getAttribute('data-sub'), enD:document.getElementById('vtSubEn').style.display, koD:document.getElementById('vtSubKo').style.display, emD:document.getElementById('vtSubEmpty').style.display})", '{"sub":"both","boxSub":"both","enD":"block","koD":"block","emD":"none"}')
check('첫 대사 전(ct=0 · activeCue=-1)에도 자막 박스가 비지 않고 인트로 안내', "JSON.stringify({ac:TVEOPEN.theaterRuntime().activeCue, intro:document.getElementById('vtSubBox').classList.contains('vtIntro'), en:document.getElementById('vtSubEn').textContent.indexOf('인트로')>=0, ko:document.getElementById('vtSubKo').textContent.length>0})", '{"ac":-1,"intro":true,"en":true,"ko":true}')
step('theater:tick12', "__ytTime=12; TVEOPEN.theaterTick(); TVEOPEN.theaterRuntime().activeCue")

check('플레이어는 #vtPlayer 안에 호스트·폴백만(자막 박스는 플레이어 밖)', "(function(){var h=document.getElementById('shBody').innerHTML; var a=h.indexOf('id=\"vtPlayer\"'); var b=h.indexOf('class=\"vtSubBox\"'); var seg=h.slice(a,b); return seg.indexOf('vtFallback')>0 && seg.indexOf('vtHost')>0 && seg.indexOf('vtSubBox')<0 && seg.indexOf('vtSubEn')<0;})()", True)
check('실시간 자막 박스 #vtSubBox · #vtSubEn · #vtSubKo · #vtSubEmpty 존재', "(function(){var h=document.getElementById('shBody').innerHTML; return h.indexOf('id=\"vtSubBox\"')>0 && h.indexOf('id=\"vtSubEn\"')>0 && h.indexOf('id=\"vtSubKo\"')>0 && h.indexOf('id=\"vtSubEmpty\"')>0;})()", True)
check('옛 YouTube CC 안내(#vtCapNote · #vtCue · vtCueRow) 완전 제거', "(function(){var h=document.getElementById('shBody').innerHTML; return h.indexOf('vtCapNote')<0 && h.indexOf('id=\"vtCue\"')<0 && h.indexOf('vtCueRow')<0 && h.indexOf('YouTube 자체 CC')<0 && h.indexOf('cc_load_policy=1')<0;})()", True)
check('playerVars: cc_load_policy=0 · cc_lang_pref 없음 · hl=ko · start 없음', "JSON.stringify(__pvBrief())", '{"cc":0,"pref":null,"hl":"ko","start":null}')
check('영상당 1번만 마운트: mountCount 1 · ready · activeCue 3(12초) · YouTube CC 모듈/옵션 0회', "JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount, seq: TVEOPEN.theaterRuntime().mountSeq, ready: TVEOPEN.theaterRuntime().ready, ac: TVEOPEN.theaterRuntime().activeCue, cc: __ccCalls.length, opt: __ytOptsList.length})", '{"mc":1,"seq":1,"ready":true,"ac":3,"cc":0,"opt":1}')
check('기본 영+한 표시(12초): EN·KO 보임 · 무자막 안내 숨김 · data-sub=both', "JSON.stringify({sub: document.getElementById('vtSubBox').getAttribute('data-sub'), emDisp: document.getElementById('vtSubEmpty').style.display, enDisp: document.getElementById('vtSubEn').style.display, koDisp: document.getElementById('vtSubKo').style.display, en: document.getElementById('vtSubEn').textContent, ko: document.getElementById('vtSubKo').textContent})", '{"sub":"both","emDisp":"none","enDisp":"block","koDisp":"block","en":"and this is Daddy Pig.","ko":"그리고 이건 아빠 돼지야."}')
check('인트로 클래스는 대사가 나오면 해제된다(vtIntro 없음)', "document.getElementById('vtSubBox').classList.contains('vtIntro')", False)

# ---- 자막 모드 전환: 즉시 · 재마운트 0 · 광고 0 ----
check('영+한 → 영어: 즉시 EN 표시 · KO 숨김 · iframe 재마운트 0 · destroy 0', "(function(){ var r0=TVEOPEN.theaterRuntime(); var mc0=r0.mountCount, seq0=r0.mountSeq, d0=__destroyed; TVEOPEN.theaterSub('en'); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({mc: r.mountCount-mc0, seq: r.mountSeq-seq0, destroyed: __destroyed-d0, sub: r.subMode, boxSub: document.getElementById('vtSubBox').getAttribute('data-sub'), enDisp: document.getElementById('vtSubEn').style.display, koDisp: document.getElementById('vtSubKo').style.display, emDisp: document.getElementById('vtSubEmpty').style.display, en: document.getElementById('vtSubEn').textContent, ko: document.getElementById('vtSubKo').textContent}); })()",
      '{"mc":0,"seq":0,"destroyed":0,"sub":"en","boxSub":"en","enDisp":"block","koDisp":"none","emDisp":"none","en":"and this is Daddy Pig.","ko":"그리고 이건 아빠 돼지야."}')
check('영어 → 영+한: 즉시 KO 추가 표시(EN+KO) · 재마운트 0', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount, d0=__destroyed; TVEOPEN.theaterSub('both'); return JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount-mc0, destroyed: __destroyed-d0, enDisp: document.getElementById('vtSubEn').style.display, koDisp: document.getElementById('vtSubKo').style.display, en: document.getElementById('vtSubEn').textContent, ko: document.getElementById('vtSubKo').textContent}); })()",
      '{"mc":0,"destroyed":0,"enDisp":"block","koDisp":"block","en":"and this is Daddy Pig.","ko":"그리고 이건 아빠 돼지야."}')
check('영+한 → 한국어: EN 숨기고 KO만 · 재마운트 0', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('ko'); return JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount-mc0, sub: TVEOPEN.theaterRuntime().subMode, enDisp: document.getElementById('vtSubEn').style.display, koDisp: document.getElementById('vtSubKo').style.display, ko: document.getElementById('vtSubKo').textContent}); })()",
      '{"mc":0,"sub":"ko","enDisp":"none","koDisp":"block","ko":"그리고 이건 아빠 돼지야."}')
check('한국어 → 무자막(직접 누를 때만): 무자막 안내 · 재마운트 0', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('none'); return JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount-mc0, sub: TVEOPEN.theaterRuntime().subMode, emDisp: document.getElementById('vtSubEmpty').style.display, enDisp: document.getElementById('vtSubEn').style.display, koDisp: document.getElementById('vtSubKo').style.display}); })()",
      '{"mc":0,"sub":"none","emDisp":"block","enDisp":"none","koDisp":"none"}')

# ---- iOS 처럼 onReady(ready) 가 늦게 와도 getCurrentTime 숫자가 오면 자막은 즉시 흐른다 ----
print('\n[ready=false(onReady 지연) 여도 getCurrentTime 숫자로 자막이 즉시 흐른다]')
check('ready=false 여도 19초 → activeCue 5 · 자막 박스에 그 대사 EN/KO', "(function(){ TVEOPEN.theaterSub('both'); __ytTime=12; TVEOPEN.theaterTick(); TVEOPEN.theaterSetReady(false); __ytTime=19; TVEOPEN.theaterTick(); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({ready:r.ready, ac:r.activeCue, en:document.getElementById('vtSubEn').textContent, ko:document.getElementById('vtSubKo').textContent}); })()", '{"ready":false,"ac":5,"en":"Peppa and her family are at the swimming pool.","ko":"페파와 가족이 수영장에 왔어요."}')
check('ready 복구', "TVEOPEN.theaterSetReady(true)", True)

# ---- 다회전: none → en → both → ko → en → none → both → ko (매번 즉시, 마운트 그대로) ----
print('\n[자막 다회전 none → en → both → ko → en → none → both → ko]')
for mode in ('en', 'both', 'ko', 'en', 'none', 'both', 'ko'):
    try:
        got = json.loads(ctx.eval("(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount, seq0=TVEOPEN.theaterRuntime().mountSeq, d0=__destroyed; TVEOPEN.theaterSub('%s'); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({mc:r.mountCount-mc0, seq:r.mountSeq-seq0, dest:__destroyed-d0, sub:r.subMode, boxSub:document.getElementById('vtSubBox').getAttribute('data-sub'), enD:document.getElementById('vtSubEn').style.display, koD:document.getElementById('vtSubKo').style.display, emD:document.getElementById('vtSubEmpty').style.display}); })()" % mode))
    except Exception as e:
        print('  FAIL cycle:' + mode + ' ' + str(e)[:200]); fails.append('cycle:' + mode); continue
    want_en = 'block' if mode in ('en', 'both') else 'none'
    want_ko = 'block' if mode in ('both', 'ko') else 'none'
    want_em = 'block' if mode == 'none' else 'none'
    ok = (got['mc'] == 0 and got['seq'] == 0 and got['dest'] == 0 and got['sub'] == mode and got['boxSub'] == mode
          and got['enD'] == want_en and got['koD'] == want_ko and got['emD'] == want_em)
    print(('  ok   ' if ok else '  FAIL ') + 'cycle → %-4s lock=0 sub=%s en=%s ko=%s' % (mode, got['boxSub'], got['enD'], got['koD']) + ('' if ok else '  ' + str(got)))
    if not ok:
        fails.append('cycle:' + mode)
check('다회전 뒤에도 mountCount 1 · mountSeq 1 · YouTube CC 호출 0회', "JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount, seq: TVEOPEN.theaterRuntime().mountSeq, cc: __ccCalls.length, destroyed: __destroyed})", '{"mc":1,"seq":1,"cc":0,"destroyed":0}')

# ---- 재생 위치를 흘리며 자막이 줄줄이 따라오는지 (25초 멈춤 없음) ----
print('\n[재생 시뮬레이션 — 시간이 흐르면 대사가 줄줄이 바뀐다]')
ctx.eval("TVEOPEN.theaterSub('both');")
prev = -1
changes = 0
follow_ok = True
for tt in (4.2, 30.0, 60.0, 90.0, 120.0, 150.0, 180.0, 210.0, 240.0, 270.0, 290.0):
    got = json.loads(ctx.eval("(function(){ __ytTime=%s; TVEOPEN.theaterTick(); var r=TVEOPEN.theaterRuntime(); var c=VIDEO_THEATER.videos[0].cues[r.activeCue] || null; return JSON.stringify({ac:r.activeCue, en:document.getElementById('vtSubEn').textContent, ko:document.getElementById('vtSubKo').textContent, expEn:c?c.en:null, expKo:c?c.ko:null, tm:document.getElementById('vtSubTime').textContent}); })()" % tt))
    ok = got['ac'] >= 0 and got['en'] == got['expEn'] and got['ko'] == got['expKo']
    if got['ac'] != prev:
        changes += 1
    prev = got['ac']
    if not ok:
        follow_ok = False
        print('  FAIL tt=%s %s' % (tt, got))
print('  ok   재생 시뮬레이션 11시점: 자막 EN/KO가 항상 현재 대사와 일치' if follow_ok else '  FAIL 재생 시뮬레이션 자막 불일치')
if not follow_ok:
    fails.append('follow')
check('재생 중 대사 전환 횟수(11시점에서 10번 이상 바뀜)', '%d >= 10' % changes, True)
check('대사 타이밍 표시(#vtSubTime) = 현재 대사 시각', "document.getElementById('vtSubTime').textContent", '04:49')

# ---- 대사 줄을 누르면 그 대사로 즉시 이동(재마운트 0) ----
check('theaterPlayLine(7) → 그 대사 시각으로 seekTo · 재마운트 0', "(function(){ __seekCalls=[]; var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterPlayLine(7); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({ac:r.activeCue, seek:__seekCalls, plays:__playCalls, mc:r.mountCount-mc0, loopStart:r.loopStart, loopEnd:r.loopEnd, en:document.getElementById('vtSubEn').textContent}); })()",
      '{"ac":7,"seek":[26],"plays":1,"mc":0,"loopStart":26,"loopEnd":29,"en":"Mummy Pig is wearing her swimming costume."}')

# ---- 문장 반복(루프) ----
check('문장 반복 ON: 현재 대사 구간 반복 · 구간 끝 넘으면 seekTo(loopStart)', "(function(){ __ytTime=26.2; TVEOPEN.theaterTick(); __seekCalls=[]; TVEOPEN.theaterLoop(); var r1=TVEOPEN.theaterRuntime(); __ytTime=29.3; __ytState=1; TVEOPEN.theaterTick(); var r2=TVEOPEN.theaterRuntime(); TVEOPEN.theaterLoop(); return JSON.stringify({on:r1.loop, ls:r1.loopStart, le:r1.loopEnd, seek:__seekCalls, off:r2.loop===true?false:TVEOPEN.theaterRuntime().loop}); })()",
      '{"on":true,"ls":26,"le":29,"seek":[26],"off":false}')

# ---- 30분 코스 단계 전환 → 자막 모드 자동 · 재마운트 0 ----
check('2단계(영어 자막) 전환: subMode=en 즉시 · 재마운트 0 · 배지 STEP 2/4', "(function(){ __ytTime=30; TVEOPEN.theaterTick(); var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterStep(1); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({sub:r.subMode, mc:r.mountCount-mc0, badge:document.getElementById('vtBadge').textContent, en:document.getElementById('vtSubEn').textContent, enD:document.getElementById('vtSubEn').style.display, koD:document.getElementById('vtSubKo').style.display}); })()",
      '{"sub":"en","mc":0,"badge":"STEP 2 / 4 · 영어 자막","en":"Peppa is wearing her swimming costume.","enD":"block","koD":"none"}')

# ---- 따라 말하기 드로어 + 채점 + 무기 창고 ----
check('따라 말하기 드로어(대사 5) 열림 · 대사·뜻·핵심 표현 표시', "(function(){ TVEOPEN.theaterShadow(5); var h=document.getElementById('vtDrawer').innerHTML; return JSON.stringify({has: h.indexOf('Peppa and her family are at the swimming pool.')>=0 && h.indexOf('페파와 가족이 수영장에 왔어요.')>=0, tip: h.indexOf('be at + 장소')>=0, ac: TVEOPEN.theaterRuntime().activeCue}); })()",
      '{"has":true,"tip":true,"ac":5}')
check('채점: 완벽 반복(마침표 없음) → 교정 카드 없음(sameSentence)', "(function(){ var inp=document.getElementById('vtShadowInput'); inp.value='Peppa and her family are at the swimming pool'; var res=TVEOPEN.theaterGrade(5); var box=document.getElementById('vtShadowRes').innerHTML; var card=box.slice(0, box.indexOf('vtSim')>0?box.indexOf('vtSim'):box.length); return JSON.stringify({corrected: res.corrected, sim: res.model, noFixCard: card.indexOf('교정')<0, hasScore: box.indexOf('scBadge')>=0}); })()",
      '{"corrected":"Peppa and her family are at the swimming pool.","sim":"Peppa and her family are at the swimming pool.","noFixCard":true,"hasScore":true}')
check('채점: 틀린 문장 → 교정 카드 + 감점', "(function(){ var inp=document.getElementById('vtShadowInput'); inp.value='Mummy pig is wear her swimming costume'; var res=TVEOPEN.theaterGrade(7); var box=document.getElementById('vtShadowRes').innerHTML; return JSON.stringify({hasCard: box.indexOf('vtStrict')>=0, scoreLow: res.score < 90}); })()",
      '{"hasCard":true,"scoreLow":true}')
check('무기 창고 저장 → 1개 · id 는 영상|시각|영문 · 다시 누르면 해제', "(function(){ var a=TVEOPEN.theaterSave(5); var n1=TVS.theaterSaved().length; var id=TVS.theaterSaved()[0].id; var b=TVEOPEN.theaterSave(5); var n2=TVS.theaterSaved().length; return JSON.stringify({a:a, n1:n1, id:id, b:b, n2:n2}); })()",
      '{"a":true,"n1":1,"id":"peppa-swim|19|Peppa and her family are at the swimming pool.","b":false,"n2":0}')
check('드로어 닫기', "(function(){ var d=document.getElementById('vtDrawer'); TVEOPEN.theaterCloseShadow(); var p=d.parentNode; return (p && p.children.indexOf(d) < 0) ? 'closed' : 'still'; })()", 'closed')

# ---- 다른 영상 선택 = 그때만 새로 마운트 ----
print('\n[영상 전환 — 사용자가 다른 영상을 고를 때만 마운트]')
check('BBC housework 선택 → mountCount 2 · 새 youtubeId · cues 109줄 · ready', "(function(){ __ytDur=374; TVEOPEN.theaterSelect('bbc-housework'); __flush(200); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({vid:r.videoId, yid:r.youtubeId, mc:r.mountCount, seq:r.mountSeq, ready:r.ready, cues:r.cueCount, prac:r.practiceCount, destroyed:__destroyed, err:window.__flushErr||null}); })()",
      '{"vid":"bbc-housework","yid":"D9jZMLm72a8","mc":2,"seq":2,"ready":true,"cues":109,"prac":10,"destroyed":1,"err":null}')
check('영상 전환 뒤 자막 모드 전환도 재마운트 없음', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('both'); TVEOPEN.theaterSub('ko'); TVEOPEN.theaterSub('en'); return TVEOPEN.theaterRuntime().mountCount - mc0; })()", 0)
check('BBC housework 8.5초 → 첫 대사 표시', "(function(){ __ytTime=8.5; TVEOPEN.theaterTick(); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({ac:r.activeCue, en:document.getElementById('vtSubEn').textContent.indexOf('this is 6 minute English')>=0}); })()",
      '{"ac":0,"en":true}')
check('BBC ghosting 선택 → mountCount 3 · cues 109줄', "(function(){ TVEOPEN.theaterSelect('bbc-ghosting'); __flush(200); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({vid:r.videoId, yid:r.youtubeId, mc:r.mountCount, cues:r.cueCount, ready:r.ready}); })()",
      '{"vid":"bbc-ghosting","yid":"f2FlKi3GNvQ","mc":3,"cues":109,"ready":true}')
check('같은 영상을 다시 고르면 아무 일도 없음', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSelect('bbc-ghosting'); return TVEOPEN.theaterRuntime().mountCount - mc0; })()", 0)

# ---- teardown ----
check('theater 닫기(teardown) → 런타임 해제 · destroy 1회 · 늦은 콜백도 무시', "(function(){ __timers=[]; var d0=__destroyed; TVEOPEN.room('lounge'); __flush(40); return JSON.stringify({rt:TVEOPEN.theaterRuntime() === null, destroyed:__destroyed-d0, err:window.__flushErr||null}); })()",
      '{"rt":true,"destroyed":1,"err":null}')

# ---- 저장값이 무자막(none)이어도 다시 열면 자막이 보이는 both 로 열린다 ----
check('무자막으로 닫고 다시 열어도 자막이 보이는 both(영+한)로 열린다', "(function(){ TVEOPEN.theater('peppa-swim'); __flush(4); TVEOPEN.theaterSub('none'); TVEOPEN.room('lounge'); TVEOPEN.theater('peppa-swim'); __flush(4); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({reopen:r.subMode, boxSub:document.getElementById('vtSubBox').getAttribute('data-sub'), enD:document.getElementById('vtSubEn').style.display, koD:document.getElementById('vtSubKo').style.display}); })()",
      '{"reopen":"both","boxSub":"both","enD":"block","koD":"block"}')

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('ui smoke passed')
