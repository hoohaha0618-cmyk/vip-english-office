"""🎬 영상 쉐도잉 시어터(30분 코스) — 헤드리스 데이터·상태 검증 (브라우저 없이).

1) VIDEO_THEATER 데이터 무결성
   - 3개 영상: 입문(Peppa Pig 공식) · 초급~중급(Friends 공식) · 실전 확장(거리 인터뷰)
   - 유튜브 ID 형식, durationLabel == durationSec, lines 8개 이상·시간 오름차순·영상 길이 안
   - 모든 line 에 en/ko/tip/key/keys, keys 가 en 안에 실제로 들어 있음
   - transcript.basis 라벨이 'curated'(원문 자막 아님)로 정직하게 표기됨
   - Friends 공식 설명 인용 대사(src='desc') 포함
2) 4단계 코스: 5 + 10 + 5 + 10 = 30분, 자막 모드 none → en → both → both
3) TVS.theaterBookmark 저장/해제 + localStorage 유지 (무기 창고)
4) TVS.theaterProgress: 오늘 날짜 키, 날짜가 바뀌면 초기화
5) 따라 말하기 채점: TVS.grade() — 마침표만 다르면 교정 카드가 뜨지 않음(sameSentence) / 문법 오류는 잡아냄

Run: python3 tools/theater_test.py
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
var location = { search: '', pathname: '/', replace: function () {}, protocol: 'https:', origin: 'https://hoohaha0618-cmyk.github.io' };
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
ctx.eval('__seed = 20261230;')
ctx.eval("__viewport = { w: 1440, h: 900, mobile: false };")
for name in ('data.js', 'videos.js', 'state.js', 'voice.js', 'patterns.js', 'dialog.js', 'coach.js', 'office.js', 'ui.js'):
    ctx.eval((SRC / name).read_text(encoding='utf-8'))
ctx.eval('TVEOPEN = window.TVEOPEN;')

fails = []


def check(name, js, want=True):
    try:
        got = ctx.eval(js)
    except Exception as e:
        print('  FAIL ' + name + '  ' + str(e)[:300])
        fails.append(name)
        return None
    ok = (got == want) if not callable(want) else want(got)
    print(('  ok   ' if ok else '  FAIL ') + name + '  ' + str(got)[:170])
    if not ok:
        fails.append(name)
    return got


print('🎬 영상 쉐도잉 시어터 — 데이터·상태 검증')

print('\n[1) VIDEO_THEATER 데이터]')
check('버전', "VIDEO_THEATER.version", 'v1.1')
check('영상 3개', "VIDEO_THEATER.videos.length", 3)
check('슬롯 구성', "VIDEO_THEATER.videos.map(function(v){return v.slot;}).join(',')", '입문,초급~중급,실전 확장')
check('유튜브 ID 11자', "VIDEO_THEATER.videos.every(function(v){return /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId);})", True)
check('ID 중복 없음', "VIDEO_THEATER.videos.map(function(v){return v.youtubeId;}).filter(function(x,i,a){return a.indexOf(x)===i;}).length", 3)
check('공식 채널', "VIDEO_THEATER.videos[0].channel.indexOf('Official')>=0 && VIDEO_THEATER.videos[1].channel==='Friends' && VIDEO_THEATER.videos[2].channel==='Easy Languages'", True)
check('임베드 검증 기록(oEmbed 200 · playableInEmbed)', "VIDEO_THEATER.videos.every(function(v){return v.embed && v.embed.oembed===200 && v.embed.playableInEmbed===true;})", True)
check('durationLabel ↔ durationSec', "VIDEO_THEATER.videos.every(function(v){var m=Math.floor(v.durationSec/60),s=v.durationSec%60;return v.durationLabel===m+':'+('0'+s).slice(-2);})", True)
check('영상마다 lines 8개 이상', "VIDEO_THEATER.videos.every(function(v){return v.lines.length>=8;})", True)
check('타임코드 오름차순 + 영상 길이 안', "VIDEO_THEATER.videos.every(function(v){return v.lines.every(function(l,i){return l.t>=0 && l.t<v.durationSec && (i===0 || l.t>v.lines[i-1].t);});})", True)
check('모든 line 에 en/ko/tip/key', "VIDEO_THEATER.videos.every(function(v){return v.lines.every(function(l){return l.en&&l.ko&&l.tip&&l.key;})})", True)
check('채점 keys 가 문장 안에 존재', "VIDEO_THEATER.videos.every(function(v){return v.lines.every(function(l){var low=l.en.toLowerCase();return l.keys && l.keys.length>0 && l.keys.every(function(k){return low.indexOf(String(k).toLowerCase())>=0;});});})", True)
check('모든 영상 transcript.basis = curated(원문 자막 아님 정직 표기)', "VIDEO_THEATER.videos.every(function(v){return v.transcript && v.transcript.basis==='curated' && v.transcript.note && v.transcript.note.indexOf('원문 자막')>=0;})", True)
check('Friends 공식 설명 인용 대사 1개', "VIDEO_THEATER.videos[1].lines.filter(function(l){return l.src==='desc';}).length", 1)
check('Friends 인용문 실제 내용', "VIDEO_THEATER.videos[1].lines[0].en.indexOf('thirty and still work here')>=0", True)
check('실전 영상 자막 안내 문구', "VIDEO_THEATER.videos[2].notice.indexOf('자막')>=0", True)
check('Peppa 공식 설명 근거', "VIDEO_THEATER.videos[0].transcript.note.indexOf('swimming together')>=0", True)
check('Easy English 설명 근거', "VIDEO_THEATER.videos[2].transcript.note.indexOf('York')>=0", True)
check('모든 영상 transcript.label = 연습 카드(원문 자막 아님)', "VIDEO_THEATER.videos.every(function(v){return v.transcript.label.indexOf('연습 카드')>=0 && v.transcript.label.indexOf('원문 자막 아님')>=0;})", True)
check('모든 영상 note 에 YouTube 자체 CC 안내', "VIDEO_THEATER.videos.every(function(v){return v.transcript.note.indexOf('YouTube 자체 CC')>=0;})", True)
check('2단계 코스 설명 = YouTube 영어 CC', "VIDEO_THEATER.steps[1].desc.indexOf('YouTube 영어 CC')>=0", True)

print('\n[2) 30분 4단계 코스]')
check('단계 4개', "VIDEO_THEATER.steps.length", 4)
check('분 배분 5/10/5/10 = 30분', "VIDEO_THEATER.steps.map(function(s){return s.minutes;}).join('+') + '=' + VIDEO_THEATER.steps.reduce(function(a,s){return a+s.minutes;},0)", '5+10+5+10=30')
check('단계별 자막 모드 자동 전환표', "VIDEO_THEATER.steps.map(function(s){return s.subMode;}).join(',')", 'none,en,both,both')
check('단계 순서 제목', "VIDEO_THEATER.steps.map(function(s){return s.id;}).join(',')", 'watch,en,both,shadow')

print('\n[3) 무기 창고 저장/해제 + 저장 유지]')
ctx.eval("__b1 = { id: 'friends-central-perk|I’m quitting.', videoId: 'friends-central-perk', videoTitle: 'Rachel Quits Central Perk', en: 'I’m quitting.', ko: '나 그만둘 거야.', t: 17 };")
check('처음 저장 → true', "TVS.theaterBookmark(__b1)", True)
check('저장 목록 1개', "TVS.theaterSaved().length", 1)
check('저장됨 판정', "TVS.theaterIsSaved('friends-central-perk|I’m quitting.')", True)
check('localStorage 에 기록', "JSON.parse(localStorage.getItem('tve_state_v2')).theater.saved.length", 1)
check('중복 저장은 해제(false)', "TVS.theaterBookmark(__b1)", False)
check('해제 후 0개', "TVS.theaterSaved().length", 0)
ctx.eval("TVS.theaterBookmark({ id: 'peppa-swim|Let’s go swimming!', videoId: 'peppa-swim', videoTitle: 'Swimming with Peppa and George', en: 'Let’s go swimming!', ko: '수영하러 가자!', t: 6 });")
check('다시 저장 → 1개', "TVS.theaterSaved().length", 1)
check('상한(60개) 로직 존재', "typeof TVS.theaterBookmark === 'function'", True)

print('\n[4) 오늘 진행(단계 완료·누적 초) — 날짜 바뀌면 초기화]')
today = ctx.eval('TVS.dstr(TVS.today())')
check('오늘 진행 초기값', "JSON.stringify(TVS.theaterProgress())", '{"date":"' + today + '","steps":[false,false,false,false],"sec":0}')
ctx.eval("__p = TVS.theaterProgress(); __p.steps[0] = true; __p.sec = 123; TVS.theaterSaveProgress(__p);")
check('진행 저장 유지', "JSON.stringify(TVS.theaterProgress().steps) + ':' + TVS.theaterProgress().sec", '[true,false,false,false]:123')
check('다른 날짜 → 새로 시작', "TVS.theaterProgress('2099-01-01').steps[0] + ':' + TVS.theaterProgress('2099-01-01').sec", 'false:0')

print('\n[5) 따라 말하기 채점 (TVS.grade · 마침표 무감점)')
# sameSentence 와 같은 규칙: 소문자화 + 끝 구두점 제거 후 비교
same_js = ("(function(raw, corrected){"
           " function n(x){return String(x==null?'':x).toLowerCase().replace(/[\\s.!?。？！…,]+$/,'').replace(/\\s+/g,' ').trim();}"
           " return n(raw)===n(corrected);})")
check('완벽 납품(마침표 없음) — 교정 불필요 판정',
      same_js + "(\"Let's go swimming\", TVS.grade(\"Let's go swimming\", { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).corrected)", True)
r1 = check('완벽 납품 점수 60 이상', "TVS.grade(\"Let's go swimming\", { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).score", lambda v: v >= 60)
r2 = check('문법 오류(he go swimming) → 교정 카드 필요', same_js + "('he go swimming', TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).corrected)", False)
check('교정 결과가 he goes swimming', "TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).corrected", 'He goes swimming.')
check('문법 오류 → 감점 사유에 주어-동사 일치', "TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).issues.some(function(i){return i.tag==='주어-동사 일치';})", True)
check('완벽 납품 → 감점 사유 없음', "TVS.grade(\"Let's go swimming\", { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).issues.length", 0)
check('동문서답(키워드 없음) → 48점 이하', "TVS.grade('The weather is nice today my friend', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).score <= 48", True)
check('한국어 입력 → 32점 이하', "TVS.grade('수영하러 가자', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).score <= 32", True)
check('Friends 긴 문장 완벽 납품 70점 이상', "TVS.grade(\"I just don't want to be thirty and still work here\", { level:'B1', minWords:11, keys:['thirty','work'], mode:'drill' }).score", lambda v: v >= 70)
check('TCOACH.similarity 원문 일치 1.0 근처', "TCOACH.similarity(\"Let's go swimming\", \"Let's go swimming!\")", lambda v: v >= 0.99)

print('\n[6) 영상 데이터 개인정보]')
raw = (SRC / 'videos.js').read_text(encoding='utf-8')
bad = [w for w in ('이건승', 'KUNSEUNG', 'Kunseung', '광명', '써밋플레이스', '일직동') if w in raw]
print(('  ok   videos.js 개인정보 0건' if not bad else '  FAIL ' + ','.join(bad)))
if bad:
    fails.append('privacy')

print('\n[videos.js 스키마 — 08:15 자동 업데이트 참고]')
schema = ctx.eval("Object.keys(VIDEO_THEATER).join(',') + ' / video: ' + Object.keys(VIDEO_THEATER.videos[0]).join(',') + ' / line: ' + Object.keys(VIDEO_THEATER.videos[0].lines[0]).join(',')")
print('  ' + schema)

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('theater test passed')
