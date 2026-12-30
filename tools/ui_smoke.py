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

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('ui smoke passed')
