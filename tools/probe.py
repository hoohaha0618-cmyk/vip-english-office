"""Ad-hoc probe of the VIP office engine on the stubbed DOM (no browser).

Loads data.js + office.js exactly like sim_test.py, boots the engine, advances
N animation frames, then evaluates an expression and prints the JSON result.
Usage: python3 tools/probe.py 'JS expression' [frames] [mobile]
"""
import json
import pathlib
import sys

from py_mini_racer import MiniRacer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sim_test  # noqa: E402  (STUB lives there; it no longer runs on import)

SRC = sim_test.SRC

expr = sys.argv[1] if len(sys.argv) > 1 else 'JSON.stringify(TVE.diag())'
frames = int(sys.argv[2]) if len(sys.argv) > 2 else 0
mobile = len(sys.argv) > 3 and sys.argv[3] == 'mobile'

ctx = MiniRacer()
ctx.eval(sim_test.STUB)
ctx.eval('__seed = 20261201;')
ctx.eval("__viewport = { w: %d, h: %d, mobile: %s };"
         % (390 if mobile else 1052, 844 if mobile else 834,
            'true' if mobile else 'false'))
ctx.eval("var PORTRAITS = { d_principal:'', s_scenario:'', t_speaking:'', a_data:'', p_phone:'', c_concierge:'', vip:'' };")
ctx.eval((SRC / 'data.js').read_text(encoding='utf-8'))
ctx.eval((SRC / 'state.js').read_text(encoding='utf-8'))
ctx.eval((SRC / 'office.js').read_text(encoding='utf-8'))
ctx.eval("TVE.boot();")
if frames:
    ctx.eval("""
for (var __i = 0; __i < %d; __i++) {
  __t += 16;
  var __fn = __raf.pop(); __raf.length = 0; if (__fn) __fn(__t);
}
""" % frames)
raw = ctx.eval(expr)
print(raw if isinstance(raw, str) else json.dumps(raw, ensure_ascii=False, indent=1))
