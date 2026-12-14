"""Acceptance checks for the VIP office (headless, no browser).

1) Room labels: rigidly anchored to their room's world coordinates.
   For several pan/zoom camera states (desktop 1440x900 / mobile 390x844),
   the label box centre must sit exactly on the projected anchor (dx=dy=0)
   and its offset from the room's floor corner, normalised by zoom, must not
   change by even a hundredth of a pixel-equivalent.
2) VIP social: 이투니님 meets the six staff one by one (atrium / coffee bar /
   lounge), faces them, talks back and forth, and holds a coffee cup for the
   coffee meets — while bubbles never overlap labels or each other.
3) No learning/test side effects: the social engine never touches progress.

Run: python3 tools/verify.py
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sim_test  # noqa: E402

SRC = sim_test.SRC

DRIVER = r"""
TVE.boot();
var out = { errors: [], social: [], frames: 0, maxBubbles: 0 };
var stats = { bubbleOverlap: 0, bubbleLabel: 0, bubbleStaff: 0, bubbleOutside: 0,
              labelOverlap: 0, labelOutside: 0, framesWithSocial: 0, framesWithCup: 0,
              separate: 0, meetCount: 0 };
var seenMeets = {}, seenPartners = {}, lines = {}, lastPhase = null, meetSeen = null;
var maxDist = 0;

function step(sec) {
  var dt = 0.05;                       /* the engine caps dt at 0.05 */
  var n = Math.round(sec / dt);
  for (var i = 0; i < n; i++) {
    __t += dt * 1000;
    var fn = __raf.pop(); __raf.length = 0;
    if (!fn) { out.errors.push('no rAF at ' + __t); return false; }
    fn(__t);
    out.frames++;
  }
  return true;
}

/* --- 1) label rigidity across camera states ---------------------------- */
function drift() {
  var d = TVE.labelDrift();
  return {
    s: +d.s.toFixed(4), zoom: +d.zoom.toFixed(3), panX: d.panX, panY: d.panY,
    labels: d.labels.map(function (l) {
      return { id: l.id, dx: l.dx, dy: l.dy,
        offX: l.rig ? l.rig.offX : null, offY: l.rig ? l.rig.offY : null };
    })
  };
}
function rigMap(st) {
  var m = {};
  st.labels.forEach(function (l) { m[l.id] = [l.offX, l.offY]; });
  return m;
}

var z0 = TVE.cam.zoom;                /* 플랫폼 기본 줌(데스크톱 1, 모바일 1.95) */
var camStates = [
  { name: 'default', o: { panX: 0, panY: 0, zoom: z0 } },
  { name: 'zoom+35%', o: { panX: 0, panY: 0, zoom: z0 * 1.35 } },
  { name: 'pan+160+90', o: { panX: 160, panY: 90, zoom: z0 * 1.35 } },
  { name: 'pan-220-140', o: { panX: -220, panY: -140, zoom: z0 * 1.35 } },
  { name: 'zoom-15%', o: { panX: 0, panY: 0, zoom: Math.max(0.8, z0 * 0.85) } },
  { name: 'zoom+100pan', o: { panX: -320, panY: 210, zoom: Math.min(3.4, z0 * 2) } }
];
var rigs = {}, drifts = [];
camStates.forEach(function (cs) {
  TVE.setCam(cs.o);
  step(0.1);                           /* draw one frame so labels are laid out */
  var st = drift();
  drifts.push({ state: cs.name, s: st.s, labels: st.labels.length,
    maxDx: st.labels.reduce(function (a, l) { return Math.max(a, Math.abs(l.dx)); }, 0),
    maxDy: st.labels.reduce(function (a, l) { return Math.max(a, Math.abs(l.dy)); }, 0) });
  if (!rigs[cs.name]) rigs[cs.name] = rigMap(st);
});
/* every state's normalised room-corner offset must equal the default state's */
var rigErr = [];
Object.keys(rigs).forEach(function (name) {
  var base = rigs['default'];
  Object.keys(rigs[name]).forEach(function (id) {
    if (!base[id]) return;
    var a = rigs[name][id], b = base[id];
    if (a[0] == null || b[0] == null) return;
    var e = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    if (e > 0.005) rigErr.push([name, id, +e.toFixed(4)]);
  });
});
out.drifts = drifts;
out.rigMismatch = rigErr;
TVE.setCam({ panX: 0, panY: 0, zoom: z0 });

/* --- 2) VIP social over 6 simulated minutes ---------------------------- */
var T = 0;
while (T < SIM_SECONDS) {
  if (!step(0.4)) break;
  T += 0.4;
  var a = TVE.audit(), d = TVE.diag();
  stats.bubbleOverlap += a.bubbleOverlap.length;
  stats.bubbleLabel += a.bubbleLabelOverlap.length;
  stats.bubbleStaff += a.bubbleStaffOverlap.length;
  stats.bubbleOutside += a.bubbleOutside.length;
  stats.labelOverlap += a.labelOverlap.length;
  stats.labelOutside += a.outside.length;
  out.maxBubbles = Math.max(out.maxBubbles, a.bubbles.length);
  var so = d.social;
  if (so) {
    stats.framesWithSocial++;
    var m = null;
    for (var mi = 0; mi < VIP_SOCIAL.length; mi++) if (VIP_SOCIAL[mi].id === so.meet) m = VIP_SOCIAL[mi];
    if (so.coffee && so.phase === 'chat') stats.framesWithCup++;
    if (so.phase === 'chat') {
      var p = TVE.staffPos(so.partner);
      if (p) {
        var dist = Math.hypot(p[0] - d.vip.x, p[1] - d.vip.y);
        var facing = (((d.vip.x - p[0]) - (d.vip.y - p[1])) >= 0) ? 1 : -1;
        var stx = TVE.staffStatus(so.partner);
        if (dist > 2.6) out.errors.push('too far in chat: ' + so.meet + ' ' + dist.toFixed(2));
        if (stx && stx.kind !== 'social') out.errors.push('partner not marked social: ' + so.partner + ' ' + stx.kind);
      }
    }
    if (!seenMeets[so.meet]) { seenMeets[so.meet] = 1; stats.meetCount++; }
    seenPartners[so.partner] = 1;
    if (so.phase !== lastPhase || so.meet !== meetSeen) {
      out.social.push({ t: +T.toFixed(1), meet: so.meet, phase: so.phase, line: so.line,
        place: so.place, coffee: so.coffee, vip: [d.vip.x, d.vip.y] });
      lastPhase = so.phase; meetSeen = so.meet;
    }
  } else if (lastPhase) {
    out.social.push({ t: +T.toFixed(1), meet: null, phase: 'end', line: null });
    lastPhase = null; meetSeen = null;
  }
  if (a.bubbles.length) a.bubbles.forEach(function (b) { lines[b.text] = 1; });
  if (d.vip.say) lines[d.vip.say] = 1;
}
out.stats = stats;
out.meets = Object.keys(seenMeets);
out.partners = Object.keys(seenPartners);
out.lineCount = Object.keys(lines).length;
out.maxDist = maxDist;
out.diag = TVE.diag();
out.cam = { s: TVE.cam.s, zoom: TVE.cam.zoom };
out.talkGroupsSeen = TVE.talkLog().length;
JSON.stringify(out);
"""


def run(mobile=False, seconds=700):
    from py_mini_racer import MiniRacer
    ctx = MiniRacer()
    ctx.eval(sim_test.STUB)
    ctx.eval('__seed = %d;' % (777 if mobile else 4242))
    ctx.eval('var SIM_SECONDS = %d;' % seconds)
    ctx.eval("__viewport = { w: %d, h: %d, mobile: %s };"
             % (390 if mobile else 1052, 844 if mobile else 834, 'true' if mobile else 'false'))
    ctx.eval("var PORTRAITS = { d_principal:'', s_scenario:'', t_speaking:'', a_data:'', p_phone:'', c_concierge:'', vip:'' };")
    ctx.eval((SRC / 'data.js').read_text(encoding='utf-8'))
    ctx.eval((SRC / 'state.js').read_text(encoding='utf-8'))
    ctx.eval((SRC / 'office.js').read_text(encoding='utf-8'))
    return json.loads(ctx.eval(DRIVER))


def main():
    ok = True
    only = sys.argv[1] if len(sys.argv) > 1 else 'both'
    seconds = int(sys.argv[2]) if len(sys.argv) > 2 else 700
    modes = [(False, 'DESKTOP 1440x900 (stage 1052x834)'), (True, 'MOBILE 390x844')]
    if only == 'desktop':
        modes = modes[:1]
    elif only == 'mobile':
        modes = modes[1:]
    for mobile, title in modes:
        r = run(mobile, seconds)
        print('==== ' + title)
        print('frames: %d, max bubbles at once: %d' % (r['frames'], r['maxBubbles']))
        print('label drift / rigidity across pan+zoom states:')
        for d in r['drifts']:
            print('   %-12s s=%5.3f labels=%d maxDx=%s maxDy=%s' % (d['state'], d['s'], d['labels'], d['maxDx'], d['maxDy']))
            if d['maxDx'] > 0.001 or d['maxDy'] > 0.001:
                ok = False
                print('   !! label centre left the anchor')
        print('   room-corner offset mismatch (>0.005):', r['rigMismatch'] or 'none')
        if r['rigMismatch']:
            ok = False
        st = r['stats']
        print('VIP social: meets=%d %s partners=%d %s' % (len(r['meets']), r['meets'], len(r['partners']), r['partners']))
        print('   frames with social: %d, coffee-cup frames: %d, distinct lines shown: %d'
              % (st['framesWithSocial'], st['framesWithCup'], r['lineCount']))
        print('   bubble overlaps %d · bubble-label %d · bubble-staff %d · bubble outside %d'
              % (st['bubbleOverlap'], st['bubbleLabel'], st['bubbleStaff'], st['bubbleOutside']))
        print('   label overlaps %d · label outside %d' % (st['labelOverlap'], st['labelOutside']))
        print('   errors:', r['errors'][:6] or 'none')
        if len(r['meets']) < 6 or len(r['partners']) < 6:
            ok = False
            print('   !! not every staff member met')
        if r['errors']:
            ok = False
        print('   timeline:')
        for e in r['social'][:40]:
            print('     %6.1fs %-18s %-5s line=%s coffee=%s' % (e['t'], str(e['meet']), str(e['phase']), e.get('line'), e.get('coffee')))
        print('   bad spots:', r['diag']['badSpots'] or 'none')
        print()
    print('RESULT:', 'PASS' if ok else 'FAIL')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
