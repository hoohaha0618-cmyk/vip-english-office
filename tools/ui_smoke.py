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
print('\n[영상 시어터 — YouTube 자체 CC 연동]')


def check(name, js, want=True):
    try:
        got = ctx.eval(js)
    except Exception as e:
        print('  FAIL ' + name + '  ' + str(e)[:300])
        fails.append(name)
        return None
    ok = (got == want)
    print(('  ok   ' if ok else '  FAIL ') + name + '  ' + str(got)[:170])
    if not ok:
        fails.append(name)
    return got


ctx.eval("""
__ccCalls = [];
__ytTracklist = [{languageCode:'en', kind:'asr', vssId:'a.en', name:'English (auto-generated)'}];
__curTrack = null;
__seekCalls = [];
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
var YT = { Player: function (host, opts) {
  var self = this;
  window.__ytOpts = opts; self.opts = opts;
  self.getPlayerState = function () { return 1; };
  self.getCurrentTime = function () { return 12; };
  self.getPlaybackRate = function () { return 1; };
  self.setPlaybackRate = function () { };
  self.loadModule = function (m) { __ccCalls.push(['loadModule', m]); };
  self.unloadModule = function (m) { __ccCalls.push(['unloadModule', m]); };
  self.setOption = function (mod, opt, val) { __ccCalls.push(['setOption', mod, opt, val]); };
  self.getOption = function (mod, opt) {
    if (opt === 'tracklist') return __ytTracklist;
    if (opt === 'track') return __curTrack || { languageCode: 'en' };
    return null;
  };
  self.seekTo = function (t) { __seekCalls.push(t); }; self.playVideo = function () { }; self.destroy = function () { };
  if (opts && opts.events) {
    if (opts.events.onReady) setTimeout(function () { opts.events.onReady({ target: self }); }, 0);
  }
} };
window.YT = YT;
window.__ytOpts = null;
""")

step('theater:open', "TVEOPEN.theater('peppa-swim'); __flush(2); JSON.stringify({pm: TVEOPEN.theaterRuntime().playerMode, sub: TVEOPEN.theaterRuntime().subMode, ready: TVEOPEN.theaterRuntime().ready, err: window.__flushErr || null})")
check('무자막 기본 playerVars.cc_load_policy = 0', "window.__ytOpts.playerVars.cc_load_policy", 0)
check('플레이어 위 오버레이(id=vtSub) 제거됨', "document.getElementById('shBody').innerHTML.indexOf('id=\"vtSub\"') < 0", True)
check('자막 안내는 플레이어 밖(#vtCapNote · #vtCue · .vtCueTag)', "(function(){var h=document.getElementById('shBody').innerHTML; return h.indexOf('id=\"vtCapNote\"')>0 && h.indexOf('id=\"vtCue\"')>0 && h.indexOf('class=\"vtCueTag\"')>0;})()", True)
check('플레이어 안에는 호스트·폴백만(오버레이 없음)', "(function(){var h=document.getElementById('shBody').innerHTML; var a=h.indexOf('id=\"vtPlayer\"'); var b=h.indexOf('class=\"vtCtl\"'); var seg=h.slice(a,b); return seg.indexOf('vtFallback')>0 && seg.indexOf('vtSub')<0 && seg.indexOf('id=\"vtCapNote\"')<0;})()", True)
check('영어 모드 → loadModule(captions) + setOption(track en asr)', "(function(){ __ccCalls = []; TVEOPEN.theaterSub('en'); var set = __ccCalls.filter(function(c){return c[0]==='setOption';}); return JSON.stringify({cap: TVEOPEN.theaterRuntime().capState, set: set, load: __ccCalls.some(function(c){return c[0]==='loadModule'&&c[1]==='captions';})}); })()",
      '{"cap":"on","set":[["setOption","captions","track",{"languageCode":"en","kind":"asr"}]],"load":true}')
check('영어 모드 안내 = YouTube 영어 CC', "TVEOPEN.theaterRuntime().capState === 'on' && TVEOPEN.theaterRuntime().capMsg.indexOf('YouTube 영어 CC') >= 0", True)
check('영+한 모드 → 영어 CC + 한국어 뜻 안내', "TVEOPEN.theaterSub('both'); (function(){var r=TVEOPEN.theaterRuntime(); return r.capState === 'on' && r.capMsg.indexOf('YouTube 영어 CC') >= 0 && r.capMsg.indexOf('한국어') >= 0;})()", True)
check('한국어 모드(한국어 트랙 없음) → 영어 트랙 자동번역(translationLanguage ko)', "(function(){ __ccCalls = []; TVEOPEN.theaterSub('ko'); var set = __ccCalls.filter(function(c){return c[0]==='setOption' && c[2]==='track';}).pop(); return JSON.stringify({cap: TVEOPEN.theaterRuntime().capState, val: set && set[3]}); })()",
      '{"cap":"on","val":{"languageCode":"en","kind":"asr","translationLanguage":{"languageCode":"ko"}}}')
check('한국어 자동번역 안내 문구', "TVEOPEN.theaterRuntime().capMsg.indexOf('한국어 자동번역') >= 0", True)
check('한국어 트랙이 있으면 그 트랙을 선택', "(function(){ __ytTracklist = [{languageCode:'en',kind:'asr'},{languageCode:'ko',kind:''}]; __ccCalls = []; TVEOPEN.theaterSub('en'); TVEOPEN.theaterSub('ko'); var set = __ccCalls.filter(function(c){return c[0]==='setOption'&&c[2]==='track';}).pop(); return JSON.stringify(set && set[3]); })()",
      '{"languageCode":"ko"}')
check('무자막 → unloadModule(captions) + track {} + capState off', "(function(){ __ccCalls = []; TVEOPEN.theaterSub('none'); var r = TVEOPEN.theaterRuntime(); return JSON.stringify({cap: r.capState, unload: __ccCalls.some(function(c){return c[0]==='unloadModule'&&c[1]==='captions';}), last: __ccCalls.filter(function(c){return c[0]==='setOption';}).pop()}); })()",
      '{"cap":"off","unload":true,"last":["setOption","captions","track",{}]}')
check('2단계(영어 자막) 코스 전환 → subMode en + 영어 CC 적용', "(function(){ __ytTracklist = [{languageCode:'en',kind:'asr'}]; __ccCalls = []; TVEOPEN.theaterStep(1); var r = TVEOPEN.theaterRuntime(); return JSON.stringify({sub: r.subMode, cap: r.capState, applied: __ccCalls.some(function(c){return c[0]==='setOption'&&c[2]==='track'&&c[3].languageCode==='en';})}); })()",
      '{"sub":"en","cap":"on","applied":true}')
check('자막 트랙이 없으면 playerVars(cc_load_policy=1, cc_lang_pref=en)로 재마운트', "(function(){ __ytTracklist = []; window.__ytOpts = null; TVEOPEN.theaterSub('none'); TVEOPEN.theaterSub('en'); __flush(40); var o = window.__ytOpts ? window.__ytOpts.playerVars : null; return JSON.stringify({remounts: TVEOPEN.theaterRuntime().capRemounts, cc: o && o.cc_load_policy, pref: o && o.cc_lang_pref}); })()",
      '{"remounts":1,"cc":1,"pref":"en"}')
check('재마운트 후에도 트랙이 없으면 → 솔직한 경고(capState=warn)', "(function(){ __flush(80); var r = TVEOPEN.theaterRuntime(); return JSON.stringify({cap: r.capState, remounts: r.capRemounts, err: window.__flushErr || null}); })()",
      '{"cap":"warn","remounts":1,"err":null}')
check('재마운트는 모드당 1회만(무한 재시도 없음)', "TVEOPEN.theaterRuntime().capRemounts === 1", True)
check('한국어 모드 재마운트는 cc_lang_pref=ko', "(function(){ __ytTracklist = []; window.__ytOpts = null; TVEOPEN.theaterSub('both'); TVEOPEN.theaterSub('ko'); __flush(80); var o = window.__ytOpts ? window.__ytOpts.playerVars : null; return JSON.stringify({cc: o && o.cc_load_policy, pref: o && o.cc_lang_pref}); })()",
      '{"cc":1,"pref":"ko"}')
check('재마운트 때 현재 재생 위치(12초)로 이어서 → seekTo(12) 호출', "__seekCalls.indexOf(12) >= 0", True)
check('재마운트 뒤에도 솔직한 경고(capState=warn)', "TVEOPEN.theaterRuntime().capState", 'warn')
check('theater 닫기(teardown) → 런타임 해제', "TVEOPEN.room('lounge'); TVEOPEN.theaterRuntime() === null", True)

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('ui smoke passed')
