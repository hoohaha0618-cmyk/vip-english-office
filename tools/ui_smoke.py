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

# ---------------- 영상 시어터 — YouTube CC 연동 ----------------
print('\n[영상 시어터 — YouTube 자체 CC 연동 · 자막 프로필 전환마다 즉시 재마운트]')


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


ctx.eval("""
__ccCalls = [];
__ytOptsList = [];
__seekCalls = [];
__playCalls = 0;
__destroyed = 0;
__ytTracklist = [{languageCode:'en', kind:'asr', vssId:'a.en', name:'English (auto-generated)'}];
__curTrack = null;
__timers = [];
function setTimeout(fn, ms) { __timers.push(fn); return __timers.length; }
function __flush(max) {
  var n = 0;
  while (__timers.length && n < (max || 80)) {
    var f = __timers.shift(); n++;
    try { f(); } catch (e) { window.__flushErr = String(e); }
  }
  return n;
}
function __pvBrief() {
  var pv = (window.__ytOpts && window.__ytOpts.playerVars) || null;
  if (!pv) return null;
  return { cc: pv.cc_load_policy, pref: pv.cc_lang_pref === undefined ? null : pv.cc_lang_pref, hl: pv.hl === undefined ? null : pv.hl, start: pv.start === undefined ? null : pv.start };
}
function __trackSets() { return __ccCalls.filter(function(c){return c[0]==='setOption' && c[2]==='track';}).map(function(c){return c[3];}); }
function __tap(mode) {
  __ccCalls = []; __seekCalls = []; __ytOpts = null; __playCalls = 0;
  var mc0 = TVEOPEN.theaterRuntime().mountCount;
  TVEOPEN.theaterSub(mode);
  var imm = { sub: TVEOPEN.theaterRuntime().subMode, cap: TVEOPEN.theaterRuntime().capState, mc: TVEOPEN.theaterRuntime().mountCount - mc0, ready: TVEOPEN.theaterRuntime().ready };
  var pv = __pvBrief();
  __flush(80);
  var r = TVEOPEN.theaterRuntime();
  return { mode: mode, mounted: r.mountCount - mc0, pv: pv, cap: r.capState, sub: r.subMode, ready: r.ready, seeks: __seekCalls.slice(), plays: __playCalls,
           tracks: __trackSets(), loaded: __ccCalls.some(function(c){return c[0]==='loadModule' && c[1]==='captions';}), unloaded: __ccCalls.some(function(c){return c[0]==='unloadModule';}), imm: imm };
}
var YT = { Player: function (host, opts) {
  var self = this;
  window.__ytOpts = opts; self.opts = opts; __ytOptsList.push(opts);
  self.getPlayerState = function () { return 1; };
  self.getCurrentTime = function () { return 12; };
  self.setPlaybackRate = function () { };
  self.loadModule = function (m) { __ccCalls.push(['loadModule', m]); };
  self.unloadModule = function (m) { __ccCalls.push(['unloadModule', m]); };
  self.setOption = function (mod, opt, val) { __ccCalls.push(['setOption', mod, opt, val]); };
  self.getOption = function (mod, opt) {
    if (opt === 'tracklist') return __ytTracklist;
    if (opt === 'track') return __curTrack || { languageCode: 'en' };
    return null;
  };
  self.seekTo = function (t, allow) { __seekCalls.push(t); };
  self.playVideo = function () { __playCalls++; };
  self.destroy = function () { __destroyed++; };
  if (opts && opts.events) {
    if (opts.events.onReady) setTimeout(function () { opts.events.onReady({ target: self }); }, 0);
  }
} };
window.YT = YT;
window.__ytOpts = null;
""")

step('theater:open', "TVEOPEN.theater('peppa-swim'); __flush(4); JSON.stringify({pm: TVEOPEN.theaterRuntime().playerMode, sub: TVEOPEN.theaterRuntime().subMode, ready: TVEOPEN.theaterRuntime().ready, mc: TVEOPEN.theaterRuntime().mountCount, cap: TVEOPEN.theaterRuntime().capState, err: window.__flushErr || null})")
check('플레이어 위 오버레이(id=vtSub) 제거됨', "document.getElementById('shBody').innerHTML.indexOf('id=\"vtSub\"') < 0", True)
check('자막 안내는 플레이어 밖(#vtCapNote · #vtCue · .vtCueTag)', "(function(){var h=document.getElementById('shBody').innerHTML; return h.indexOf('id=\"vtCapNote\"')>0 && h.indexOf('id=\"vtCue\"')>0 && h.indexOf('class=\"vtCueTag\"')>0;})()", True)
check('플레이어 안에는 호스트·폴백만(오버레이 없음)', "(function(){var h=document.getElementById('shBody').innerHTML; var a=h.indexOf('id=\"vtPlayer\"'); var b=h.indexOf('class=\"vtCtl\"'); var seg=h.slice(a,b); return seg.indexOf('vtFallback')>0 && seg.indexOf('vtSub')<0 && seg.indexOf('id=\"vtCapNote\"')<0;})()", True)
check('무자막 기본 playerVars: cc_load_policy=0 · cc_lang_pref 없음 · hl=ko · start 없음', "JSON.stringify(__pvBrief())",
      '{"cc":0,"pref":null,"hl":"ko","start":null}')
check('무자막 기본: mountCount 1 · capState off · loadModule/unloadModule 안 씀', "JSON.stringify({mc: TVEOPEN.theaterRuntime().mountCount, cap: TVEOPEN.theaterRuntime().capState, loaded: __ccCalls.some(function(c){return c[0]==='loadModule';}), unloaded: __ccCalls.some(function(c){return c[0]==='unloadModule';})})",
      '{"mc":1,"cap":"off","loaded":false,"unloaded":false}')
check('무자막 기본 안내 = YouTube 자막 꺼짐', "TVEOPEN.theaterRuntime().capMsg.indexOf('YouTube 자막 꺼짐') >= 0", True)

# ---- en: 즉시 재마운트 (UI 는 탭 순간 바로 바뀐다) ----
check('무자막 → 영어: 탭 즉시 새 iframe 마운트(cc_load_policy=1 · cc_lang_pref=en · hl=en · start=12) · UI 즉시 전환', "(function(){ __ccCalls=[]; __ytOpts=null; __seekCalls=[]; __destroyed=0; __timers=[]; var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('en'); var imm={mc:TVEOPEN.theaterRuntime().mountCount-mc0, cap:TVEOPEN.theaterRuntime().capState, msg:TVEOPEN.theaterRuntime().capMsg}; var pv=__pvBrief(); __flush(4); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({imm:imm, pv:pv, after:{mc:r.mountCount-mc0, ready:r.ready, cap:r.capState, pm:r.playerMode, loaded:__ccCalls.some(function(c){return c[0]==='loadModule'&&c[1]==='captions';}), tracks:__trackSets(), seek:__seekCalls, plays:__playCalls}, destroyed:__destroyed}); })()",
      '{"imm":{"mc":1,"cap":"pending","msg":"⏳ 영어 자막으로 전환 중…"},"pv":{"cc":1,"pref":"en","hl":"en","start":12},"after":{"mc":1,"ready":true,"cap":"on","pm":"en","loaded":true,"tracks":[{"languageCode":"en","kind":"asr"}],"seek":[12],"plays":1},"destroyed":1}')
check('영어 안내 = YouTube 영어 CC', "TVEOPEN.theaterRuntime().capMsg.indexOf('YouTube 영어 CC') >= 0", True)

# ---- en ↔ both: 같은 프로필, 재마운트 없이 큐 바만 즉시 ----
check('영어 → 영+한: 재마운트 없음 · 큐 바 즉시 KO 표시 · #vtCueRow.ko · capState 유지', "(function(){ TVEOPEN.theaterPlayLine(1); var d0=__destroyed, mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('both'); var r=TVEOPEN.theaterRuntime(); var cue=document.getElementById('vtCue').textContent; var row=document.getElementById('vtCueRow'); return JSON.stringify({mc:r.mountCount-mc0, destroyed:__destroyed-d0, sub:r.subMode, cap:r.capState, msgBoth:r.capMsg.indexOf('한국어 뜻')>=0, cueEn:cue.indexOf('Look at me!')>=0, cueKo:cue.indexOf('나 좀 봐')>=0, rowKo:row.classList.contains('ko'), rowSub:row.getAttribute('data-sub')}); })()",
      '{"mc":0,"destroyed":0,"sub":"both","cap":"on","msgBoth":true,"cueEn":true,"cueKo":true,"rowKo":true,"rowSub":"both"}')
check('영+한 → 영어: 재마운트 없음 · 큐 바 KO 즉시 사라짐 · data-sub=en · 안내도 영어 CC 로', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount, d0=__destroyed; TVEOPEN.theaterSub('en'); var r=TVEOPEN.theaterRuntime(); var cue=document.getElementById('vtCue').textContent; var row=document.getElementById('vtCueRow'); return JSON.stringify({mc:r.mountCount-mc0, destroyed:__destroyed-d0, koInCue:cue.indexOf('나 좀 봐')>=0, enInCue:cue.indexOf('Look at me!')>=0, rowKo:row.classList.contains('ko'), rowSub:row.getAttribute('data-sub'), cap:r.capState, msgEn:r.capMsg.indexOf('YouTube 영어 CC')>=0 && r.capMsg.indexOf('한국어 뜻')<0}); })()",
      '{"mc":0,"destroyed":0,"koInCue":false,"enInCue":true,"rowKo":false,"rowSub":"en","cap":"on","msgEn":true}')

# ---- 다회전: en → none → en → ko → both → en → none (매번 즉석 전환, 횟수 제한 없음) ----
print('\n[자막 다회전 en → none → en → ko → both → en → none]')
import json as _json

CYCLE = [
    ('none', 1, {'cc': 0, 'pref': None, 'hl': 'ko', 'start': 12}, 'off', False, [{}]),
    ('en', 1, {'cc': 1, 'pref': 'en', 'hl': 'en', 'start': 12}, 'on', True, [{'languageCode': 'en', 'kind': 'asr'}]),
    ('ko', 1, {'cc': 1, 'pref': 'ko', 'hl': 'ko', 'start': 12}, 'on', True, [{'languageCode': 'en', 'kind': 'asr', 'translationLanguage': {'languageCode': 'ko'}}]),
    ('both', 1, {'cc': 1, 'pref': 'en', 'hl': 'en', 'start': 12}, 'on', True, [{'languageCode': 'en', 'kind': 'asr'}]),
    ('en', 0, None, 'on', None, None),
    ('none', 1, {'cc': 0, 'pref': None, 'hl': 'ko', 'start': 12}, 'off', False, [{}]),
]
for mode, mounted, pv, cap, loaded, tracks in CYCLE:
    try:
        got = _json.loads(ctx.eval("JSON.stringify(__tap('%s'))" % mode))
    except Exception as e:
        print('  FAIL cycle:' + mode + ' ' + str(e)[:300]); fails.append('cycle:' + mode); continue
    okm = got['mounted'] == mounted
    if mounted:
        ok = (okm and got['pv'] == pv and got['cap'] == cap and got['ready'] is True and got['sub'] == mode
              and got['tracks'] == tracks and got['loaded'] == loaded and got['unloaded'] is False
              and got['seeks'] == [12] and got['plays'] == 1
              and got['imm'] == {'sub': mode, 'cap': 'pending', 'mc': 1, 'ready': False})
    else:
        # 같은 프로필(영+한 → 영어): 재마운트 없음, 큐 바만 즉시
        ok = okm and got['ready'] is True and got['cap'] == 'on' and got['sub'] == mode
    print(('  ok   ' if ok else '  FAIL ') + 'cycle → %-4s mounted=%d cap=%s pv=%s' % (mode, got['mounted'], got['cap'], got['pv']) + ('' if ok else '  ' + str(got)[:170]))
    if not ok:
        fails.append('cycle:' + mode)

check('한국어(자동번역) 안내에 자동번역·⚙ 경로 포함', "(function(){ __ytTracklist=[{languageCode:'en',kind:'asr'}]; var x=__tap('ko'); return JSON.stringify({cap:x.cap, msg:TVEOPEN.theaterRuntime().capMsg}); })()",
      '{"cap":"on","msg":"🇰🇷 실시간 자막: YouTube 한국어 자동번역 CC(한국어 자막이 있으면 그대로 표시) — 기계 번역이라 어색할 수 있어요. 안 보이면 플레이어 ⚙ → 자막 → 자동번역 → 한국어를 눌러 주세요."}')
check('한국어 트랙이 있으면 그 트랙을 선택', "(function(){ __ytTracklist=[{languageCode:'en',kind:'asr'},{languageCode:'ko',kind:''}]; __tap('none'); var x=__tap('ko'); return JSON.stringify({tracks:x.tracks, msg:TVEOPEN.theaterRuntime().capMsg.indexOf('YouTube 한국어 CC')>=0}); })()",
      '{"tracks":[{"languageCode":"ko"}],"msg":true}')

# ---- 빠른 연타: 최종 모드가 이기고, 옛 마운트의 늦은 콜백은 무시 ----
print('\n[빠른 연타 · 경쟁 상태]')
check('연타(en→ko→none→both→en) → 최종 영어 하나만 ready · 옛 onReady/타이머 무시', "(function(){ __ytTracklist=[{languageCode:'en',kind:'asr'}]; __ccCalls=[]; __seekCalls=[]; __ytOpts=null; __timers=[]; var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('en'); TVEOPEN.theaterSub('ko'); TVEOPEN.theaterSub('none'); TVEOPEN.theaterSub('both'); TVEOPEN.theaterSub('en'); var mid={mc:TVEOPEN.theaterRuntime().mountCount-mc0, ready:TVEOPEN.theaterRuntime().ready, cap:TVEOPEN.theaterRuntime().capState, queued:__timers.length}; __flush(120); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({mid:mid, sub:r.subMode, mc:r.mountCount-mc0, ready:r.ready, cap:r.capState, pv:__pvBrief(), loads:__ccCalls.filter(function(c){return c[0]==='loadModule';}).length, sets:__trackSets().length, err:window.__flushErr||null}); })()",
      '{"mid":{"mc":4,"ready":false,"cap":"pending","queued":8},"sub":"en","mc":4,"ready":true,"cap":"on","pv":{"cc":1,"pref":"en","hl":"en","start":12},"loads":1,"sets":1,"err":null}')
check('연타 뒤 큐 바도 최종 모드(영어) 기준 · KO 없음', "document.getElementById('vtCue').textContent.indexOf('나 좀 봐') < 0 && document.getElementById('vtCueRow').classList.contains('ko') === false", True)

# ---- 같은 버튼 다시 누르기 = 안전(재마운트 없음) ----
check('이미 영어인데 영어를 다시 눌러도 재마운트 없음·오류 없음', "(function(){ var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterSub('en'); return JSON.stringify({mc:TVEOPEN.theaterRuntime().mountCount-mc0, sub:TVEOPEN.theaterRuntime().subMode, err:window.__flushErr||null}); })()",
      '{"mc":0,"sub":"en","err":null}')

# ---- 트랙 목록이 안 보여도 추가 재마운트 없이 솔직한 경고 ----
check('트랙 목록이 비어도 추가 재마운트 없이 5초 뒤 솔직한 경고(capState=warn · ⚙ 안내)', "(function(){ __ytTracklist=[]; var mc0=TVEOPEN.theaterRuntime().mountCount; __ccCalls=[]; __timers=[]; TVEOPEN.theaterSub('ko'); __flush(120); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({mc:r.mountCount-mc0, cap:r.capState, warn:r.capMsg.indexOf('확인하지 못했어요')>=0 && r.capMsg.indexOf('⚙ → 자막 → 자동번역')>=0, pv:__pvBrief(), err:window.__flushErr||null}); })()",
      '{"mc":1,"cap":"warn","warn":true,"pv":{"cc":1,"pref":"ko","hl":"ko","start":12},"err":null}')
check('경고 뒤에도 자막 프로필 전환은 다시 즉시 재마운트(ko → en)', "(function(){ __ytTracklist=[{languageCode:'en',kind:'asr'}]; __timers=[]; var x=__tap('en'); return JSON.stringify({mounted:x.mounted, cap:x.cap, pv:x.pv, tracks:x.tracks}); })()",
      '{"mounted":1,"cap":"on","pv":{"cc":1,"pref":"en","hl":"en","start":12},"tracks":[{"languageCode":"en","kind":"asr"}]}')

# ---- 30분 코스 단계 전환도 같은 규칙으로 재마운트 ----
check('무자막 → 2단계(영어 자막): 재마운트 + cc_lang_pref=en · capState on', "(function(){ __ytTracklist=[{languageCode:'en',kind:'asr'}]; __tap('none'); __timers=[]; __ytOpts=null; var mc0=TVEOPEN.theaterRuntime().mountCount; TVEOPEN.theaterStep(1); var pv=__pvBrief(); __flush(40); var r=TVEOPEN.theaterRuntime(); return JSON.stringify({sub:r.subMode, mc:r.mountCount-mc0, pv:pv, cap:r.capState, step:r.stepIndex}); })()",
      '{"sub":"en","mc":1,"pv":{"cc":1,"pref":"en","hl":"en","start":12},"cap":"on","step":1}')

# ---- teardown ----
check('theater 닫기(teardown) → 런타임 해제 · 늦은 콜백도 무시', "(function(){ __timers=[]; TVEOPEN.room('lounge'); __flush(40); return JSON.stringify({rt:TVEOPEN.theaterRuntime() === null, err:window.__flushErr||null}); })()",
      '{"rt":true,"err":null}')

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('ui smoke passed')
