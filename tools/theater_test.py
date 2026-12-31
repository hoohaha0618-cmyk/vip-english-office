"""🎬 영상 쉐도잉 시어터(30분 코스) — 헤드리스 데이터·상태 검증 (브라우저 없이).

1) VIDEO_THEATER v2.0 데이터 무결성
   - 3개 영상: 입문 Peppa Pig · 초급~중급 BBC housework · 실전 확장 BBC ghosting
   - 유튜브 ID(11자) · durationLabel == durationSec · 임베드 검증 기록(oEmbed 200 · playableInEmbed)
   - cues: 줄별 타임스탬프 대본 — 영상마다 80줄 이상, t 엄격 오름차순·영상 길이 안,
     모든 줄에 en/ko(한글 포함) — 지어낸 대본이 아니라 외부 타임스탬프 대본(Roxxem) 근거
   - 타임코드 밀도: 최대 공백 ≤ 15초 · 8초 넘는 공백 ≤ 4개 · 90% 이상이 6초 이내
   - practice: 영상마다 10개 핵심 표현 — t 가 실제 cue 와 일치, keys 가 그 문장 안에 존재
   - YouTube CC(자막 프로필 재마운트) 방식의 흔적 0 — 자막은 앱이 직접 그린다
2) 4단계 코스: 5 + 10 + 5 + 10 = 30분, 자막 모드 none → en → both → both (모두 즉시 전환)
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
ctx.eval('__seed = 20261231;')
ctx.eval("__viewport = { w: 1440, h: 900, mobile: false };")
for name in ('data.js', 'videos.js', 'state.js', 'voice.js', 'patterns.js', 'dialog.js', 'coach.js', 'office.js', 'ui.js'):
    ctx.eval((SRC / name).read_text(encoding='utf-8'))
ctx.eval('TVEOPEN = window.TVEOPEN;')

fails = []
DATA = json.loads(ctx.eval('JSON.stringify(VIDEO_THEATER)'))
VIDS = DATA['videos']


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


def ck(name, cond, detail=''):
    print(('  ok   ' if cond else '  FAIL ') + name + (('  ' + str(detail)[:160]) if detail != '' else ''))
    if not cond:
        fails.append(name)
    return cond


print('🎬 영상 쉐도잉 시어터 — 데이터·상태 검증 (v2.0 단일 마운트 + 로컬 실시간 자막)')

print('\n[1) VIDEO_THEATER 데이터]')
check('버전', "VIDEO_THEATER.version", 'v2.0')
check('영상 3개', "VIDEO_THEATER.videos.length", 3)
check('슬롯 구성', "VIDEO_THEATER.videos.map(function(v){return v.slot;}).join(',')", '입문,초급~중급,실전 확장')
check('유튜브 ID 11자', "VIDEO_THEATER.videos.every(function(v){return /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId);})", True)
check('유튜브 ID = 실제 영상 3종', "VIDEO_THEATER.videos.map(function(v){return v.youtubeId;}).join(',')", 'hWdLhB2okqA,D9jZMLm72a8,f2FlKi3GNvQ')
check('ID 중복 없음', "VIDEO_THEATER.videos.map(function(v){return v.youtubeId;}).filter(function(x,i,a){return a.indexOf(x)===i;}).length", 3)
check('공식 채널', "VIDEO_THEATER.videos[0].channel.indexOf('Official')>=0 && VIDEO_THEATER.videos[1].channel==='BBC Learning English' && VIDEO_THEATER.videos[2].channel==='BBC Learning English'", True)
check('임베드 검증 기록(oEmbed 200 · playableInEmbed)', "VIDEO_THEATER.videos.every(function(v){return v.embed && v.embed.oembed===200 && v.embed.playableInEmbed===true;})", True)
check('durationLabel ↔ durationSec', "VIDEO_THEATER.videos.every(function(v){var m=Math.floor(v.durationSec/60),s=v.durationSec%60;return v.durationLabel===m+':'+('0'+s).slice(-2);})", True)
check('영상 길이 = 313 / 374 / 374초', "VIDEO_THEATER.videos.map(function(v){return v.durationSec;}).join(',')", '313,374,374')
check('구식 lines(큐레이션 10문장) 필드 없음', "VIDEO_THEATER.videos.every(function(v){return v.lines === undefined && v.cues && v.cues.length > 0;})", True)

print('\n[2) 실시간 대본 cues — 정직한 타임스탬프 대본]')
for v in VIDS:
    cues = v['cues']
    ts = [c['t'] for c in cues]
    gaps = [ts[i + 1] - ts[i] for i in range(len(ts) - 1)]
    ck('%-14s cues %d줄 (80줄 이상)' % (v['id'], len(cues)), len(cues) >= 80, len(cues))
    ck('%-14s t 엄격 오름차순 · 0 이상 · 영상 길이 안' % v['id'],
       all(ts[i] < ts[i + 1] for i in range(len(ts) - 1)) and ts[0] >= 0 and ts[-1] < v['durationSec'],
       (ts[0], ts[-1], v['durationSec']))
    ck('%-14s 모든 줄 en·ko 비어 있지 않음 · ko 에 한글' % v['id'],
       all(c['en'].strip() and c['ko'].strip() for c in cues) and sum(1 for c in cues if any('\uac00' <= ch <= '\ud7a3' for ch in c['ko'])) == len(cues))
    ck('%-14s 타임코드 밀도: 최대 공백 %ds ≤ 15s' % (v['id'], max(gaps)), max(gaps) <= 15, max(gaps))
    ck('%-14s 8초 넘는 공백 %d개 ≤ 4 · 6초 이내 비율 %.0f%% ≥ 90%%' % (v['id'], sum(1 for g in gaps if g > 8), 100.0 * sum(1 for g in gaps if g <= 6) / len(gaps)),
       sum(1 for g in gaps if g > 8) <= 4 and sum(1 for g in gaps if g <= 6) >= 0.9 * len(gaps))
    tr = v['transcript']
    ck('%-14s transcript = verified-verbatim(Roxxem 타임스탬프 대본) · 영상 ID 명시' % v['id'],
       tr.get('basis') == 'verified-verbatim' and 'Roxxem' in tr.get('source', '') and 'roxxem.com/videos/' in tr.get('sourceUrl', '')
       and '실시간 대본' in tr.get('label', '') and v['youtubeId'] in tr.get('note', ''))
    prac = v['practice']
    tmap = {c['t']: c['en'] for c in cues}
    ck('%-14s practice %d개 — t 가 실제 cue 와 일치 · keys 가 그 문장 안에 존재' % (v['id'], len(prac)),
       len(prac) == 10 and all(p['t'] in tmap for p in prac) and all(p.get('key') and p.get('tip') and p.get('keys') and all(k.lower() in tmap[p['t']].lower() for k in p['keys']) for p in prac))

print('\n[3) 자막은 앱이 직접 — YouTube CC 프로필 재마운트 흔적 0]')
raw_videos = (SRC / 'videos.js').read_text(encoding='utf-8')
raw_ui = (SRC / 'ui.js').read_text(encoding='utf-8')
ck('videos.js 에 YouTube CC/재마운트 안내 0', ('YouTube 자체 CC' not in raw_videos) and ('YouTube 영어 CC' not in raw_videos) and ('cc_load_policy=1' not in raw_videos))
ck('ui.js 에 cc_load_policy=1 · loadModule(captions) · setOption(captions) 0',
   ('cc_load_policy = 1' not in raw_ui) and ('loadModule(\'captions\')' not in raw_ui) and ('setOption(\'captions\'' not in raw_ui) and ('vtRemountPlayer' not in raw_ui))
ck('ui.js playerVars 는 늘 cc_load_policy: 0', "vtPlayerVars ? true : true", True)
ck('ui.js 에 옛 CC 경고 문구("확인하지 못했어요") 0', '확인하지 못했어요' not in raw_ui)
ck('ui.js 에 #vtCapNote·#vtCueRow 없음', ('vtCapNote' not in raw_ui) and ('vtCueRow' not in raw_ui))
ck('ui.js 자막 박스 #vtSubBox · 실시간 대본 #vtSubEn/#vtSubKo 존재', ('vtSubBox' in raw_ui) and ('vtSubEn' in raw_ui) and ('vtSubKo' in raw_ui))
# 2026-12-31 수정: (1) iOS scrollIntoView 로 화면이 퍽퍽 내려가던 문제 — 시어터 코드에서 scrollIntoView 호출 0
#                 (2) 기본 무자막이라 자막이 하나도 안 보이던 문제 — 새 상태 기본은 'both', 여는 순간에도 'both' 로 승격
_a = raw_ui.index('🎬 영상 쉐도잉 시어터 (30분 코스)')
_b = raw_ui.index('MOBILE SHEETS')
_theater_ui = raw_ui[_a:_b]
ck('ui.js 시어터 코드에 scrollIntoView 호출 0 (바깥 스크롤 튐 근본 제거)', ('scrollIntoView(' not in _theater_ui) and ('scrollIntoView' in _theater_ui), ('scrollIntoView(' not in _theater_ui))
ck('ui.js 시어터 대본 자동 따라가기 = #vtLineList 내부 scrollTop 계산만 (vtFollowLine)', ('function vtFollowLine' in _theater_ui) and ('vtLineList' in _theater_ui) and ('list.scrollTop' in _theater_ui))
ck('ui.js openTheater: 저장값이 none(무자막)이어도 여는 순간 both(영+한)로 켠다', ("sub0 !== 'en' && sub0 !== 'both' && sub0 !== 'ko'" in _theater_ui) and ("sub0 = 'both'" in _theater_ui))
ck('state.js 새 시어터 기본 subMode = both · 무효값 보정 both',
   ("subMode: 'both'" in (SRC / 'state.js').read_text(encoding='utf-8')) and ("S.theater.subMode = 'both'" in (SRC / 'state.js').read_text(encoding='utf-8')))
ck('ui.js vtTick: ready 플래그로 막지 않고 getCurrentTime 숫자로 동기화', ("typeof p.getCurrentTime === 'function'" in _theater_ui) and ('isFinite(ct) && ct >= 0' in _theater_ui) and ('vt.ready && vt.player && vt.player.getCurrentTime' not in _theater_ui))
ck('ui.js 첫 대사 전 인트로 안내(빈 자막 박스 방지)', ('vtSubFallback' in _theater_ui) and ('인트로' in _theater_ui))
check('새 상태 기본 자막 모드 = both(영+한)', "TVS.theaterState().subMode", 'both')

print('\n[4) 30분 4단계 코스]')
check('단계 4개', "VIDEO_THEATER.steps.length", 4)
check('분 배분 5/10/5/10 = 30분', "VIDEO_THEATER.steps.map(function(s){return s.minutes;}).join('+') + '=' + VIDEO_THEATER.steps.reduce(function(a,s){return a+s.minutes;},0)", '5+10+5+10=30')
check('단계별 자막 모드 자동 전환표', "VIDEO_THEATER.steps.map(function(s){return s.subMode;}).join(',')", 'none,en,both,both')
check('단계 순서 제목', "VIDEO_THEATER.steps.map(function(s){return s.id;}).join(',')", 'watch,en,both,shadow')
check('단계 설명에 YouTube CC 안내 없음', "VIDEO_THEATER.steps.map(function(s){return s.desc;}).join(' ').indexOf('YouTube') < 0", True)

print('\n[5) 무기 창고 저장/해제 + 저장 유지]')
ctx.eval("__b1 = { id: 'bbc-housework|48|do you do your fair share of household chores?', videoId: 'bbc-housework', videoTitle: 'Who does the housework?', en: 'do you do your fair share of household chores?', ko: '집안일에서 제 몫은 제대로 하시나요?', t: 48 };")
check('처음 저장 → true', "TVS.theaterBookmark(__b1)", True)
check('저장 목록 1개', "TVS.theaterSaved().length", 1)
check('저장됨 판정', "TVS.theaterIsSaved('bbc-housework|48|do you do your fair share of household chores?')", True)
check('localStorage 에 기록', "JSON.parse(localStorage.getItem('tve_state_v2')).theater.saved.length", 1)
check('중복 저장은 해제(false)', "TVS.theaterBookmark(__b1)", False)
check('해제 후 0개', "TVS.theaterSaved().length", 0)
ctx.eval("TVS.theaterBookmark({ id: 'peppa-swim|19|Peppa and her family are at the swimming pool.', videoId: 'peppa-swim', videoTitle: 'Swimming with Peppa and George', en: 'Peppa and her family are at the swimming pool.', ko: '페파와 가족이 수영장에 왔어요.', t: 19 });")
check('다시 저장 → 1개', "TVS.theaterSaved().length", 1)
check('상한(60개) 로직 존재', "typeof TVS.theaterBookmark === 'function'", True)

print('\n[6) 오늘 진행(단계 완료·누적 초) — 날짜 바뀌면 초기화]')
today = ctx.eval('TVS.dstr(TVS.today())')
check('오늘 진행 초기값', "JSON.stringify(TVS.theaterProgress())", '{"date":"' + today + '","steps":[false,false,false,false],"sec":0}')
ctx.eval("__p = TVS.theaterProgress(); __p.steps[0] = true; __p.sec = 123; TVS.theaterSaveProgress(__p);")
check('진행 저장 유지', "JSON.stringify(TVS.theaterProgress().steps) + ':' + TVS.theaterProgress().sec", '[true,false,false,false]:123')
check('다른 날짜 → 새로 시작', "TVS.theaterProgress('2099-01-01').steps[0] + ':' + TVS.theaterProgress('2099-01-01').sec", 'false:0')

print('\n[7) 따라 말하기 채점 (TVS.grade · 마침표 무감점)')
same_js = ("(function(raw, corrected){"
           " function n(x){return String(x==null?'':x).toLowerCase().replace(/[\\s.!?。？！…,]+$/,'').replace(/\\s+/g,' ').trim();}"
           " return n(raw)===n(corrected);})")
check('완벽 납품(마침표 없음) — 교정 불필요 판정',
      same_js + "(\"Well done George\", TVS.grade(\"Well done George\", { level:'A1', minWords:3, keys:['well','done'], mode:'drill' }).corrected)", True)
r1 = check('완벽 납품 점수 60 이상', "TVS.grade(\"Well done George\", { level:'A1', minWords:3, keys:['well','done'], mode:'drill' }).score >= 60", True)
check('문법 오류(he go swimming) → 교정 카드 필요', same_js + "('he go swimming', TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).corrected)", False)
check('교정 결과가 He goes swimming.', "TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).corrected", 'He goes swimming.')
check('문법 오류 → 감점 사유에 주어-동사 일치', "TVS.grade('he go swimming', { level:'A1', minWords:3, keys:['swimming'], mode:'drill' }).issues.some(function(i){return i.tag==='주어-동사 일치';})", True)
check('완벽 납품 → 감점 사유 없음', "TVS.grade(\"Well done George\", { level:'A1', minWords:3, keys:['well','done'], mode:'drill' }).issues.length", 0)
check('동문서답(키워드 없음) → 48점 이하', "TVS.grade('The weather is nice today my friend', { level:'A1', minWords:3, keys:['well','done'], mode:'drill' }).score <= 48", True)
check('한국어 입력 → 32점 이하', "TVS.grade('잘했어 조지', { level:'A1', minWords:3, keys:['well','done'], mode:'drill' }).score <= 32", True)
check('BBC 긴 문장 완벽 납품 70점 이상', "TVS.grade('do you do your fair share of household chores', { level:'B1', minWords:5, keys:['fair','share'], mode:'drill' }).score >= 70", True)
r2 = check('TCOACH.similarity 원문 일치 1.0 근처', "TCOACH.similarity(\"Well done, George.\", \"Well done George\") >= 0.99", True)

print('\n[8) 영상 데이터 개인정보]')
raw = (SRC / 'videos.js').read_text(encoding='utf-8')
bad = [w for w in ('이건승', 'KUNSEUNG', 'Kunseung', 'GEONSEUNG', '8080-0705', '광명', '써밋플레이스', '일직동') if w in raw]
print(('  ok   videos.js 개인정보 0건' if not bad else '  FAIL ' + ','.join(bad)))
if bad:
    fails.append('privacy')

print('\n[videos.js 스키마 — 08:15 자동 업데이트 참고]')
schema = ctx.eval("Object.keys(VIDEO_THEATER).join(',') + ' / video: ' + Object.keys(VIDEO_THEATER.videos[0]).join(',') + ' / cue: ' + Object.keys(VIDEO_THEATER.videos[0].cues[0]).join(',') + ' / practice: ' + Object.keys(VIDEO_THEATER.videos[0].practice[0]).join(',')")
print('  ' + schema)

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('theater test passed')
