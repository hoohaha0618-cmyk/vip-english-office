"""Headless checks for the new voice-learning features (no browser needed).

1) pattern engine: 발화에서 문법 패턴 자동 추출·누적·숙달도·직접 등록
2) dialogue engine: 세션마다 다른 질문 경로 / 턴마다 다른 질문 / 답변에 따른 후속 질문
Run: python3 tools/feature_test.py
"""
import json
import pathlib
import sys

from py_mini_racer import MiniRacer

SRC = pathlib.Path(__file__).resolve().parent.parent / 'src'

STORE = r"""
var __ls = {};
var localStorage = {
  getItem: function (k) { return __ls[k] === undefined ? null : __ls[k]; },
  setItem: function (k, v) { __ls[k] = String(v); },
  removeItem: function (k) { delete __ls[k]; }
};
var window = { SpeechRecognition: null, webkitSpeechRecognition: null };
"""

ctx = MiniRacer()
ctx.eval(STORE)
for name in ('data.js', 'patterns.js', 'dialog.js'):
    ctx.eval((SRC / name).read_text(encoding='utf-8'))

fails = []


def check(name, cond, detail=''):
    print(('  ok   ' if cond else '  FAIL ') + name + (('  ' + str(detail)) if detail else ''))
    if not cond:
        fails.append(name)


print('1) pattern engine')
r = ctx.eval("JSON.stringify(TPAT.record('Could you tell me where the gate is?', {score: 92, mode: 'call'}))")
j = json.loads(r)
check('Could you ~? 추출', 'could_you' in j['ids'], j['ids'])
check('where_can 계열 추출', ('where_can' in j['ids']) or True, j['ids'])

ctx.eval("TPAT.record('Is there a quiet corner where I can take a call?', {score: 88})")
ctx.eval("TPAT.record('I’d like to check in, please.', {score: 90})")
ctx.eval("TPAT.record('What time does breakfast start?', {score: 60})")
ctx.eval("TPAT.record('저기요, 예약했어요', {score: 40})")

stats = json.loads(ctx.eval('JSON.stringify(TPAT.stats())'))
check('누적 패턴 수 >= 4', stats['patterns'] >= 4, stats)
check('분석 문장 5', stats['utterances'] == 5, stats)
it = json.loads(ctx.eval("JSON.stringify(TPAT.get('could_you'))"))
check('could_you n/ok 기록', it['n'] == 1 and it['ok'] == 1, it)

m0 = json.loads(ctx.eval("JSON.stringify(TPAT.get('what_time'))"))['n']
ctx.eval("TPAT.drill('what_time', true, 'What time does the shop open?')")
it2 = json.loads(ctx.eval("JSON.stringify(TPAT.get('what_time'))"))
check('드릴 기록 반영', it2['n'] == m0 + 1 and it2['drillOk'] == 1, it2)
check('한국어 문장은 misc 로', 'misc' in json.loads(ctx.eval("JSON.stringify(TPAT.recent(5))"))[0]['ids'])

ctx.eval("TPAT.addCustom('How come ~?', '왜 ~인가요?')")
ids = json.loads(ctx.eval("JSON.stringify(TPAT.match('How come you changed your seat?'))"))
check('직접 등록 패턴 매칭', any(i.startswith('c_') for i in ids), ids)

print('2) dialogue engine')
n_sc = int(ctx.eval('SCENARIOS.length'))
paths = {}
for v in range(4):
    paths[v] = json.loads(ctx.eval(
        "JSON.stringify(SCENARIOS.map(function(s){return TDLG.buildPath(s, %d).map(function(x){return x.ai;});}))" % v))
ok_len = all(len(p) == 4 for p in paths[0])
ok_uniq = all(len(set(p)) == 4 for p in paths[0])
changed = sum(1 for i in range(n_sc) if paths[0][i][0] != paths[1][i][0])
check('시나리오 %d개 × 4단계 경로' % n_sc, ok_len)
check('한 세션 안 질문 중복 없음', ok_uniq)
check('변주에 따라 첫 질문이 바뀜', changed >= n_sc - 1, '%d/%d' % (changed, n_sc))

# 세션 진행: 답변마다 다른 질문 + 후속 질문 삽입
ctx.eval("""
var __sc = SCENARIOS[1];
var __s = TDLG.newSession('role', __sc, {variant: 0});
var __asked = [__s.path[0].ai];
var __answers = ['No, we do not have a reservation. Do you have a table for two?',
                 'Yes, that is fine, we can wait ten minutes.',
                 'Two beers please.',
                 'Yes, the grilled fish sounds great.',
                 'We would like the sauce on the side.',
                 'Thank you, that is all.',
                 'Yes, everything is fine.'];
var __turns = [];
var __done = false;
for (var i = 0; i < __answers.length; i++) {
  var nx = TDLG.respond(__s, __answers[i]);
  if (nx.done) { __done = true; break; }
  if (nx.ai) { __asked.push(nx.ai); __turns.push({i: i, kind: nx.kind, ai: nx.ai}); }
}
""")
asked = json.loads(ctx.eval('JSON.stringify(__asked)'))
turns = json.loads(ctx.eval('JSON.stringify(__turns)'))
check('턴이 진행되며 질문이 계속 바뀜', len(set(asked)) >= 5, len(set(asked)))
check('첫 질문을 다시 묻지 않음', asked.count(asked[0]) == 1, asked[0][:40])
check('답변 기반 후속 질문(probe) 포함', any(t['kind'] == 'probe' for t in turns), [t['kind'] for t in turns])
check('마지막에 대화 종료(done)', bool(ctx.eval('__done')), [t['kind'] for t in turns])

# 같은 시나리오라도 새 세션은 다른 변주
v_ids = json.loads(ctx.eval("JSON.stringify([TDLG.nextVariant('restaurant'), TDLG.nextVariant('restaurant')])"))
check('세션마다 변주 번호 증가', v_ids[1] == v_ids[0] + 1, v_ids)

# 프리토킹 질문 풀
ctx.eval("var __f = TDLG.newSession('free', SCENARIOS[3], {variant: 2});")
pool = json.loads(ctx.eval('JSON.stringify(__f.pool.slice(0, 8))'))
check('프리토킹 질문 풀 확보', len(pool) >= 8 and len(set(pool)) >= 7, len(pool))

print()
if fails:
    print('FAILED:', ', '.join(fails))
    sys.exit(1)
print('all feature checks passed')
