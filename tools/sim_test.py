"""Headless simulation of the VIP office engine (no browser needed).

Loads data.js + office.js on a stubbed DOM/canvas and advances the render loop
by hand, so staff movement, A* paths, talk relay and bubble placement can be
checked before deploying.
"""
import json
import pathlib
from py_mini_racer import MiniRacer

SRC = pathlib.Path(__file__).resolve().parent.parent / 'src'

STUB = r"""
var __nan = [];
function El(tag){
  this.tagName = tag || 'div'; this.children = []; this.dataset = {}; this.attrs = {};
  this.style = { setProperty: function(){}, removeProperty: function(){} };
  this.textContent = ''; this.innerHTML = ''; this.className = ''; this.disabled = false;
  this.scrollTop = 0; this.scrollHeight = 100; this.clientWidth = __viewport.w; this.clientHeight = __viewport.h;
  this.width = 0; this.height = 0;
  var self = this; this._cls = {};
  this.classList = {
    add: function(c){ self._cls[c] = 1; }, remove: function(c){ delete self._cls[c]; },
    contains: function(c){ return !!self._cls[c]; },
    toggle: function(c, v){ if (v === undefined) { v = !self._cls[c]; } if (v) { self._cls[c] = 1; } else { delete self._cls[c]; } }
  };
}
El.prototype.addEventListener = function(){};
El.prototype.removeEventListener = function(){};
El.prototype.appendChild = function(c){ this.children.push(c); return c; };
El.prototype.removeChild = function(c){ var i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; };
El.prototype.remove = function(){};
El.prototype.setAttribute = function(k, v){ this.attrs[k] = v; };
El.prototype.getAttribute = function(k){ return this.attrs[k] === undefined ? null : this.attrs[k]; };
El.prototype.querySelector = function(){ return null; };
El.prototype.querySelectorAll = function(){ return []; };
El.prototype.getBoundingClientRect = function(){ return { width: 1052, height: 834, left: 0, top: 0, right: 1052, bottom: 834 }; };
Object.defineProperty(El.prototype, 'offsetWidth', { get: function(){ return 520; } });
Object.defineProperty(El.prototype, 'offsetHeight', { get: function(){ return 40; } });

var NUMERIC = {
  fillRect: 4, strokeRect: 4, clearRect: 4, moveTo: 2, lineTo: 2, arc: 5, ellipse: 7,
  translate: 2, scale: 2, transform: 6, setTransform: 6, quadraticCurveTo: 4, bezierCurveTo: 6,
  arcTo: 5, rect: 4, fillText: 3, strokeText: 3, createLinearGradient: 4, createRadialGradient: 6,
  setLineDash: 0, drawImage: 3
};
function ctxStub(canvasEl){
  var state = {};
  return new Proxy(state, {
    get: function(t, p){
      if (p in t) return t[p];
      if (p === 'measureText') return function(s){ return { width: String(s).length * 7.2 }; };
      if (NUMERIC.hasOwnProperty(p)) {
        var n = NUMERIC[p];
        return function(){
          for (var i = 0; i < n; i++) {
            var v = arguments[i];
            if (typeof v === 'number' && !isFinite(v)) {
              if (__nan.length < 20) __nan.push(String(p) + '#' + i + '=' + v);
              break;
            }
          }
          if (String(p).indexOf('Gradient') > 0) { return { addColorStop: function(){} }; }
        };
      }
      if (p === 'createPattern') return function(){ return { addColorStop: function(){} }; };
      if (p === 'getImageData' || p === 'createImageData') return function(){ return { data: [] }; };
      if (p === 'canvas') return canvasEl;
      return function(){};
    },
    set: function(t, p, v){ t[p] = v; return true; }
  });
}

var __els = {};
var __viewport = { w: 1052, h: 834, mobile: false };
function mkEl(id){
  var e = new El(id);
  if (id === 'world' || id === 'canvas') {
    e.getContext = function(){ return e._ctx || (e._ctx = ctxStub(e)); };
  }
  return e;
}
var worldEl = mkEl('world');
__els['world'] = worldEl;
__els['stage'] = mkEl('stage');
__els['stage'].getBoundingClientRect = function(){ return { width: __viewport.w, height: __viewport.h, left: 0, top: 0, right: __viewport.w, bottom: __viewport.h }; };

var document = {
  readyState: 'complete',
  getElementById: function(id){ return __els[id] || (__els[id] = mkEl(id)); },
  createElement: function(tag){ return mkEl(tag); },
  querySelectorAll: function(){ return []; },
  querySelector: function(){ return null; },
  addEventListener: function(){},
  body: new El('body'), documentElement: new El('html')
};
var __raf = [];
var window = {
  devicePixelRatio: 2, addEventListener: function(){}, removeEventListener: function(){},
  innerWidth: 1440, innerHeight: 900,
  matchMedia: function(q){ return { matches: __viewport.mobile && /max-width:\s*900px/.test(q) }; },
  getComputedStyle: function(){ return { display: 'none', visibility: 'visible', opacity: '1' }; }
};
var console = { log: function(){}, warn: function(){}, error: function(){} };
function setTimeout(fn, ms){ return 1; }
function clearTimeout(){}
function requestAnimationFrame(fn){ __raf.push(fn); return __raf.length; }
var performance = { now: function(){ return __t; } };
var __t = 0;
/* 결정적 난수 — 같은 시드면 같은 장면이 재현된다 */
var __seed = 20261201;
Math.random = function(){ __seed = (__seed * 1664525 + 1013904223) % 4294967296; return __seed / 4294967296; };
function Image(){ this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; }
"""

DRIVER = r"""
var out = { samples: [] };
TVE.boot();
var frames = 0;
function step(sec, dt){
  dt = dt || (1/30);
  var n = Math.round(sec / dt);
  for (var i = 0; i < n; i++) {
    __t += dt * 1000;
    var fn = __raf.pop();
    __raf.length = 0;
    if (!fn) { return 'no-raf at frame ' + frames; }
    fn(__t);
    frames++;
  }
  return null;
}
var t = 0, err = null;
var stats = { bubbleFrames: 0, framesAt: 0, maxBubbles: 0, bubbleOv: 0, bubbleLbl: 0, bubbleStaff: 0,
              bubbleOut: 0, labelStaff: 0, labelOv: 0, talkRounds: 0, maxTalkAtOnce: 0, walkFrames: 0 };
var seen = {}; var __pairs = {}; var __bt = {};
var marks = [10, 16, 24, 34, 46, 60, 75, 90, 110, 130, 150, 170, 190, 210, 230];
var markIdx = 0;
while (t < 240) {
  err = step(2);
  if (err) { out.err = err; break; }
  t += 2;
  var a = TVE.audit(), d = TVE.diag();
  var nb = a.bubbles.length;
  stats.framesAt++;
  stats.maxBubbles = Math.max(stats.maxBubbles, nb);
  if (nb) stats.bubbleFrames++;
  stats.bubbleOv += a.bubbleOverlap.length;
  stats.bubbleLbl += a.bubbleLabelOverlap.length;
  stats.bubbleStaff += a.bubbleStaffOverlap.length;
  stats.bubbleOut += a.bubbleOutside.length;
  stats.labelStaff += a.labelStaffOverlap.length;
  for (var li = 0; li < a.labelStaffOverlap.length; li++) {
    var key = a.labelStaffOverlap[li].join('<');
    __pairs[key] = (__pairs[key] || 0) + 1;
  }
  stats.labelOv += a.labelOverlap.length;
  for (var q3 = 0; q3 < d.bubbles.length; q3++) { var bb3 = d.bubbles[q3]; var k3 = bb3.id + '|' + bb3.text; __bt[k3] = (__bt[k3] || 0) + 1; }
  stats.maxTalkAtOnce = Math.max(stats.maxTalkAtOnce, d.talks.length);
  var walking = 0;
  for (var i = 0; i < d.agents.length; i++) if (d.agents[i].walking) walking++;
  if (walking) stats.walkFrames++;
  for (var k = 0; k < d.talks.length; k++) seen[d.talks[k].id] = 1;
  if (markIdx < marks.length && t >= marks[markIdx]) {
    out.samples.push({ t: t, agents: d.agents, bubbles: nb, overlap: a.bubbleOverlap.length,
      labelOverlap: a.bubbleLabelOverlap.length, staffOverlap: a.bubbleStaffOverlap.length,
      labelStaff: a.labelStaffOverlap.length, talks: d.talks, logn: TVE.talkLog().length, vip: d.vip });
    markIdx++;
  }
}
stats.talkRounds = Object.keys(seen).length;
out.stats = stats; out.pairs = __pairs; out.bt = __bt;
var d = TVE.diag();
out.badSpots = d.badSpots;
out.frames = frames;
out.logCount = TVE.talkLog().length;
out.log = TVE.talkLog();
out.audit = TVE.audit();
out.labels = TVE.labels();
out.cam = { s: TVE.cam.s, fit: TVE.cam.fit, ox: TVE.cam.ox, oy: TVE.cam.oy, zoom: TVE.cam.zoom };
out.wh = [TVE.audit().w, TVE.audit().h];
out.nan = __nan;
out.statuses = {};
for (var k2 in { buffett:1, munger:1, wood:1, efchair:1, eglobal:1, etax:1, rchair:1, ranalyst:1, rtax:1 }) { out.statuses[k2] = TVE.staffStatus(k2); }
JSON.stringify(out);
"""

js = ''
# portraits.js is huge base64; the engine only needs PORTRAITS keys for preload
portraits = "var PORTRAITS = { " + ", ".join([
    "%s: ''" % k for k in [
        'd_principal', 's_scenario', 't_speaking', 'a_data', 'p_phone', 'c_concierge']
]) + " };"

portraits = "var PORTRAITS = { s_buffett:'', s_munger:'', s_wood:'', e_chair:'', e_global:'', e_tax:'', r_chair:'', r_analyst:'', r_tax:'', b_chair:'', b_fx:'', c_chair:'', c_metal:'', vip:'' };"
DATA = (SRC / 'data.js').read_text(encoding='utf-8')
STATE = (SRC / 'state.js').read_text(encoding='utf-8')
OFFICE = (SRC / 'office.js').read_text(encoding='utf-8')


def run(mobile=False):
    ctx = MiniRacer()
    ctx.eval(STUB)
    ctx.eval("__viewport = { w: %d, h: %d, mobile: %s };" % (390 if mobile else 1052, 844 if mobile else 834, 'true' if mobile else 'false'))
    ctx.eval(portraits)
    ctx.eval(DATA)
    ctx.eval(STATE)
    ctx.eval(OFFICE)
    return json.loads(ctx.eval(DRIVER))


def report(data, title):
    print('==== ' + title)
    st = data['stats']
    print('frames:', data['frames'], ' log entries:', data['logCount'], ' talk groups seen:', st['talkRounds'], '/11')
    print('max bubbles at once:', st['maxBubbles'], ' frames with a bubble: %d/%d' % (st['bubbleFrames'], st['framesAt']))
    print('movement: %d/%d samples had someone walking' % (st['walkFrames'], st['framesAt']), ' max concurrent talks:', st['maxTalkAtOnce'])
    print('bubble overlaps %d · bubble-label %d · bubble-staff %d · bubble outside %d' % (
        st['bubbleOv'], st['bubbleLbl'], st['bubbleStaff'], st['bubbleOut']))
    print('label-label overlaps %d · label-staff %d' % (st['labelOv'], st['labelStaff']))
    print('  label<staff pairs:', data.get('pairs'))
    print('bad spots:', data['badSpots'], ' NaN canvas calls:', data['nan'][:4])
    print('bubble texts by speaker (count of 2s samples showing it):')
    for k in sorted(data.get('bt', {}), key=lambda z: -data['bt'][z]):
        print('   %-9s %-4d %s' % (k.split('|')[0], data['bt'][k], k.split('|', 1)[1][:52]))
    for s2 in data['samples']:
        moved = ', '.join('%s(%.1f,%.1f)%s' % (a['id'][:4], a['x'], a['y'], '*' if a['walking'] else '') for a in s2['agents'])
        print('t=%3d bubbles=%d talks=%s' % (s2['t'], s2['bubbles'],
              ','.join('%s:%s' % (t['id'], t['phase']) for t in s2['talks'])))
        print('      ', moved)
        v = s2.get('vip')
        if v:
            print('       VIP (%.1f,%.1f)%s place=%s say=%s guide=%s' % (
                v['x'], v['y'], '*' if v['moving'] else '', v['place'], (v['say'] or '')[:24], v['guide']))
    print('canvas:', data['wh'], ' cam:', data['cam'])
    print('labels:')
    for lb in data['labels']:
        print('   %-9s x=%6.1f y=%6.1f w=%5.1f h=%4.1f' % (lb['id'], lb['x'], lb['y'], lb['w'], lb['h']))
    print('last log:')
    for l in data['log'][-4:]:
        print('   ', l['place'], '·', l['who'], ':', l['text'])
    return data


if __name__ == '__main__':
    report(run(False), 'DESKTOP 1440x900 (stage 1052x834)')
    report(run(True), 'MOBILE 390x844')
