"""신규 4대 학습 UX 검증 (헤드리스 · 브라우저 없이).

1) 끊지 않는 대화 + 사후 리캡 : 채팅 중에는 채점 카드가 끼어들지 않고,
   세션 뒤 리캡이 '내가 말한 문장 / 원어민 표현 / 교정 포인트 1줄'을 만든다.
2) 무기 창고 : 상황별 핵심 표현 3개가 붙고, 칩을 누르면 입력창에 들어간다.
3) 3초 문장 조립 : 섞인 단어 블록을 어순대로 눌러야 통과하고, 오답은 약점으로 저장된다.
4) 스트릭 · 3분 미션 : 3문제/롤플레잉 1판이면 오늘 미션이 달성되고 스트릭이 오른다.
+ 삿포로 여행(12/25~29) 종료 후 귀국 이튿날 일상 부스가 지정대로 배치되는지, 본명이 0건인지.

Run: python3 tools/ux_test.py
"""
import json
import pathlib
import sys

from py_mini_racer import MiniRacer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sim_test  # noqa: E402

SRC = sim_test.SRC
ROOT = SRC.parent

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
ctx.eval('__seed = 20261213;')
ctx.eval("__viewport = { w: 1440, h: 900, mobile: false };")
for name in ('data.js', 'videos.js', 'state.js', 'voice.js', 'patterns.js', 'dialog.js', 'coach.js', 'office.js', 'ui.js'):
    ctx.eval((SRC / name).read_text(encoding='utf-8'))
ctx.eval('TVEOPEN = window.TVEOPEN;')

fails = []


def check(name, js, want=True, detail=None):
    try:
        got = ctx.eval(js)
    except Exception as e:
        print('  FAIL ' + name + '  ' + str(e)[:300])
        fails.append(name)
        return None
    ok = (got == want) if not callable(want) else want(got)
    print(('  ok   ' if ok else '  FAIL ') + name + '  ' + str(got)[:160])
    if not ok:
        fails.append(name)
    return got


print('신규 4대 UX 검증')

# ---------------- ④ 여행 실전 부스 → 새해 첫날 새해 목표 일상 배치 ----------------
print('\n[삿포로 여행 종료 → 2027년 새해 첫날 새해 목표 배치]')
check('tripInfo 여행 종료', "TVS.tripInfo().active", False)
check('tripInfo 라벨', "TVS.tripInfo().label", '여행 완료')
check('입국심사 시나리오', "!!TVS.scenarioById('immigration')", True)
check('오늘 지정 부스 3곳', "TVS.getBooths().map(function(b){return b.scenario.id;}).join(',')", 'cafe,business,restaurant')
check('오늘 여행 배지 없음', "TVS.getBooths().filter(function(b){return b.trip;}).length", 0)
check('추천 부스 1곳', "TVS.getBooths().filter(function(b){return b.rec;}).length", 1)
check('오늘 아침 패턴 Day 36', "DAILY.dayNo + ':' + DAILY.date", '36:2027-01-01')
check('오늘 패턴 1', "DAILY.patterns[0].en", 'I’m hoping to ~')
check('오늘 패턴 2', "DAILY.patterns[1].en", 'Let’s try to ~')
check('패턴 인식(hoping to)', "TPAT.match('I’m hoping to get more rest this year.').indexOf('im_hoping_to') >= 0", True)
check('패턴 인식(let’s try to)', "TPAT.match('Let’s try to eat healthier this year.').indexOf('lets_try_to') >= 0", True)
check('오늘 부스 드릴(cafe)', "TCOACH.drillQueue(TVS.scenarioById('cafe'),3).every(function(d){return d.sc==='cafe'||d.sc==='daily';})", True)
check('오늘 부스 드릴(business)', "TCOACH.drillQueue(TVS.scenarioById('business'),3).every(function(d){return d.sc==='business';})", True)
check('오늘 부스 드릴(restaurant)', "TCOACH.drillQueue(TVS.scenarioById('restaurant'),3).every(function(d){return d.sc==='restaurant'||d.sc==='food';})", True)

# ---------------- ② 무기 창고 ----------------
print('\n[무기 창고 — 상황별 3개]')
check('입국심사 kit', "TCOACH.kit(TVS.scenarioById('immigration')).chips.length", 3)
check('호텔 kit', "TCOACH.kit(TVS.scenarioById('hotel')).chips.length", 3)
check('이자카야 kit 라벨', "TCOACH.kit(TVS.scenarioById('izakaya')).label", '이자카야 · 식당')
check('사업 kit 폴백', "TCOACH.kit(TVS.scenarioById('business')).chips.length", 3)
check('kit 칩 한국어 뜻', "TCOACH.kit(TVS.scenarioById('hotel')).chips[0].ko.length > 0", True)
check('armory HTML', "TVEOPEN.armory(TVS.scenarioById('hotel')).indexOf('amChip') > 0", True)

# ---------------- ③ 문장 조립 ----------------
print('\n[3초 문장 조립]')
check('현재 상황 우선 출제', "TCOACH.drillQueue(TVS.scenarioById('hotel'),3).every(function(d){return d.sc==='hotel';})", True)
check('블록 = 단어 수', "TCOACH.blocks(DRILL_SENTENCES[0],0).length === TCOACH.tokens(DRILL_SENTENCES[0].en).length", True)
check('섞임 확인(첫 문제)', "JSON.stringify(TCOACH.blocks(DRILL_SENTENCES[1],0).map(function(b){return b.i;})) !== JSON.stringify(TCOACH.tokens(DRILL_SENTENCES[1].en).map(function(_,i){return i;}))", True)
check('첫 단어 정답', "TCOACH.checkWord(DRILL_SENTENCES[0],[],{w:'Could'}).ok", True)
check('순서 오답 거절', "TCOACH.checkWord(DRILL_SENTENCES[0],[],{w:'in'}).ok", False)
check('오답 힌트 노출', "TCOACH.checkWord(DRILL_SENTENCES[0],[],{w:'in'}).expected", 'Could')
check('마지막 단어 완료 판정',
      "(function(){var d=DRILL_SENTENCES[0],ws=TCOACH.tokens(d.en),placed=ws.slice(0,-1).map(function(w){return {w:w};});"
      "return TCOACH.checkWord(d,placed,{w:ws[ws.length-1]}).done;})()", True)
check('드릴 화면 렌더', "TVEOPEN.assemble('hotel','booth1'); document.getElementById('shTitle').innerHTML.indexOf('조립') >= 0", True)
check('드릴 본문 블록', "document.getElementById('shBody').innerHTML.indexOf('data-blk') > 0", True)
check('드릴 한국어 문장', "document.getElementById('shBody').innerHTML.indexOf('asmKo') > 0", True)

# ---------------- 오답 → 약점 저장 (망각곡선) ----------------
print('\n[오답 → 약점 저장]')
check('약점 저장', "!!TCOACH.weakAdd('checkin','체크인 좀 할 수 있을까요?')", True)
check('약점 목록에 들어감', "TCOACH.weakList().length >= 1", True)
check('복습 주기 1일', "TCOACH.weakList()[0].due > TCOACH.dstr(TCOACH.today())", True)

# ---------------- ① 사후 리캡 ----------------
print('\n[끊지 않는 대화 + 사후 리캡]')
ctx.eval("TVEOPEN.chat('word','hotel','booth1');")
ctx.eval("document.getElementById('chatInput').value = 'i want check in please';")
before = ctx.eval("document.getElementById('msgs').children.length")
ctx.eval("document.getElementById('chatSend').onclick();")
after = ctx.eval("document.getElementById('msgs').children.length")
print('  ..   채팅 전/후 메시지 수: %s → %s' % (before, after))
check('채점 카드가 끼어들지 않음(내 문장 1개만 추가)', "1", int(after - before))
check('마지막 말풍선은 내 문장', "document.getElementById('msgs').children[document.getElementById('msgs').children.length-1].className", 'msg me')
check('리캡 배지 카운트', "document.getElementById('chatRecapN').textContent", 1)
check('리캡 문장 수', "TCOACH.recap([{raw:'i want check in please',corrected:'I want check in please',model:'I’d like to check in, please.',score:66,issue:'I want to → I’d like to'}]).n", 1)
check('리캡: 엉뚱한 모델답안 거절', "(function(){var a=TVS.analyze('Two of us, please.', TVS.scenarioById('izakaya'), 1, {ask:{ai:'Good evening! Thanks for coming in.', k:['two','party']}}); return a.model;})()", '')
check('리캡: 원어민 표현(질문 있을 때)', "TCOACH.recap([{raw:'i want check in please',corrected:'I want check in please',model:'I’d like to check in, please.',score:66,issue:'정중한 요청',ask:'Welcome. How can I help you?'}]).items[0].natural", 'I’d like to check in, please.')
check('리캡: 내 문장 다듬기(자유 대화)', "TCOACH.recap([{raw:'i want check in',corrected:'I want check in',score:66,issue:'정중한 요청'}]).items[0].natural", 'I’d like to check in.')
check('리캡: 교정 포인트 1줄', "TCOACH.recap([{raw:'i want check in',corrected:'I want check in',score:60,issue:'I want to → I’d like to'}]).items[0].point", 'I want to → I’d like to')
check('리캡: 평균 점수', "TCOACH.recap([{raw:'a',corrected:'a',score:50},{raw:'b',corrected:'b',score:70}]).avg", 60)
check('따라말하기 유사도(동일)', "TCOACH.similarity('Could I check in, please?','Could I check in please') >= 0.99", True)
check('따라말하기 유사도(다름)', "TCOACH.similarity('Hello there','Could I check in please') < 0.4", True)
check('리캡 화면 렌더', "TVEOPEN.recap({sc:TVS.scenarioById('hotel'),turns:[{raw:'i want check in',corrected:'I want check in',model:'I’d like to check in, please.',score:60,issue:'정중하게'}]}); document.getElementById('shTitle').innerHTML.indexOf('리캡') >= 0", True)
check('리캡 화면에 두 문장', "(function(){var h=document.getElementById('shBody').innerHTML;return h.indexOf('내가 말한')>0 && h.indexOf('원어민')>0;})()", True)

# ---------------- ④ 스트릭 · 미션 ----------------
print('\n[스트릭 · 오늘의 3분 미션]')
check('오늘 미션 3단계', "TCOACH.mission().total", 3)
check('시작 상태 0/3', "TCOACH.mission().doneCount", 0)
check('조립 3문제 → 달성', "TCOACH.addStep('assemble',3).justAchieved", True)
check('스트릭 +1', "TCOACH.streak()", 7)
check('달성 후 1/3', "TCOACH.mission().doneCount", 1)
check('축하는 한 번만', "TCOACH.addStep('assemble',1).justAchieved", False)
check('롤플레잉 → 2/3', "TCOACH.addStep('roleplay').mission.doneCount", 2)
check('리캡 따라말하기 → 3/3', "TCOACH.addStep('recap').mission.doneCount", 3)
check('HUD 일수', "TVEOPEN.hud(); String(document.getElementById('skDays').textContent)", '7')
check('HUD 미션 표시', "document.getElementById('skMTxt').textContent", '3/3')
check('HUD 여행 배지 숨김(귀국 후)', "document.getElementById('skTrip').style.display", 'none')
check('스쿼드 축하 호출', "TVE.cheer(['축하합니다!'])", 6)
check('프로필 연속출석 동기화', "TVS.S.streak", 7)

# ---------------- 개인정보 ----------------
print('\n[개인정보 — 본명 0건]')
bad = []
for rel in ('index.html', 'README.md'):
    p = ROOT / rel
    if p.exists():
        t = p.read_text(encoding='utf-8')
        for w in ('이건승', 'KUNSEUNG', 'Kunseung', 'leekunseung', '광명', 'Gwangmyeong', 'gwangmyeong', '써밋플레이스', '일직동'):
            if w in t:
                bad.append(rel + ':' + w)
for p in sorted(SRC.glob('*')):
    if p.suffix in ('.js', '.html', '.css'):
        t = p.read_text(encoding='utf-8')
        for w in ('이건승', 'KUNSEUNG', 'Kunseung', 'leekunseung', '광명', 'Gwangmyeong', 'gwangmyeong', '써밋플레이스', '일직동'):
            if w in t:
                bad.append('src/' + p.name + ':' + w)
print(('  ok   본명·거주지 0건' if not bad else '  FAIL 본명·거주지 발견  ' + ', '.join(bad)))
if bad:
    fails.append('privacy')

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('ux test passed')
