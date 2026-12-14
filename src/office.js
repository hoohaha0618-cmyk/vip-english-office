/* ============================================================
   TUNNI VIP ENGLISH — office engine (canvas, isometric, A*)
   ============================================================ */
var TVE = window.TVE || {};
(function () {
  var cvs = document.getElementById('world');
  var ctx = cvs.getContext('2d');
  var stage = document.getElementById('stage');
  var W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);

  var TW = 30, TH = 15.5, ZH = 20;
  var cam = { s: 1, fit: 1, zoom: 1, ox: 0, oy: 0, panX: 0, panY: 0, fx: 17, fy: 13 };
  var isMobile = window.matchMedia('(max-width: 900px)').matches;

  var FONT = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
  var SERIF = '"Iowan Old Style","Palatino Linotype",Georgia,serif';

  /* ---------- palette ---------- */
  var C = {
    floor: '#C79A68', floor2: '#B98A58', plank: 'rgba(92,58,32,.16)',
    top: '#E8D3B4', right: '#A97A4E', front: '#8A5E39',
    wall: '#F4EDDF', glass: 'rgba(214,236,232,.42)', glassEdge: 'rgba(38,42,46,.55)',
    steel: '#2A2E33', steel2: '#3E444B',
    green: '#3E7A52', green2: '#5E9B6E', green3: '#8FBF93',
    amber: '#DE8A2B', amber2: '#F2B45C', cream: '#FFF8EA',
    noise: '#6B4A32'
  };

  /* ---------- projection ---------- */
  function P(x, y, z) {
    var dx = x - cam.fx, dy = y - cam.fy;
    return {
      x: cam.ox + (dx - dy) * TW * cam.s,
      y: cam.oy + (dx + dy) * TH * cam.s - (z || 0) * ZH * cam.s
    };
  }
  function poly(pts, fill, stroke, lw) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function line(a, b, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke();
  }
  function rect3(x, y, w, d, z0, h, cTop, cRight, cFront, edge) {
    var p = [
      P(x, y, z0 + h), P(x + w, y, z0 + h), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)
    ];
    var b1 = P(x + w, y, z0), b2 = P(x + w, y + d, z0), b3 = P(x, y + d, z0);
    poly([p[3], p[2], b2, b3], cFront || C.front, edge, 0.8);
    poly([p[1], p[2], b2, b1], cRight || C.right, edge, 0.8);
    poly(p, cTop || C.top, edge, 0.8);
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.min(255, r + amt)); g = Math.max(0, Math.min(255, g + amt)); b = Math.max(0, Math.min(255, b + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function shadowEllipse(x, y, rx, ry, alpha) {
    var p = P(x, y, 0);
    ctx.save(); ctx.globalAlpha = alpha == null ? 0.18 : alpha;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * TW * cam.s, ry * TW * cam.s * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3A2416'; ctx.filter = 'blur(3px)'; ctx.fill(); ctx.filter = 'none'; ctx.restore();
  }
  function circleAt(x, y, z, r, fill, stroke) {
    var p = P(x, y, z);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * TW * cam.s, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  /* ---------- glass partition with a door gap ---------- */
  var WALLS = [
    /* principal : east x=9.0 (y 1..7.6), south y=7.6 (x 1..9) */
    { ax: 9, ay: 1, bx: 9, by: 7.6, g: [3.0, 5.2], h: 3.4 },
    { ax: 1, ay: 7.6, bx: 9, by: 7.6, g: [3.2, 5.4], h: 3.4 },
    /* consult : west x=25 (y1..7.6), south y=7.6 */
    { ax: 25, ay: 1, bx: 25, by: 7.6, g: [3.0, 5.2], h: 3.4 },
    { ax: 25, ay: 7.6, bx: 33.4, by: 7.6, g: [28.2, 30.4], h: 3.4 },
    /* analyze : east x=9.4 (y18.4..24.8), north y=18.4 */
    { ax: 9.4, ay: 18.4, bx: 9.4, by: 24.8, g: [20.6, 22.6], h: 3.4 },
    { ax: 1, ay: 18.4, bx: 9.4, by: 18.4, g: [3.2, 5.4], h: 3.4 },
    /* lounge : west x=26.2 (y18.4..24.8), north y=18.4 */
    { ax: 26.2, ay: 18.4, bx: 26.2, by: 24.8, g: [20.6, 22.6], h: 3.4 },
    { ax: 26.2, ay: 18.4, bx: 33.4, by: 18.4, g: [28.4, 30.6], h: 3.4 }
  ];

  /* ---------- static props ---------- */
  var PROPS = [];
  function prop(x, y, fn) { PROPS.push({ x: x, y: y, fn: fn }); }

  function plant(x, y, s) {
    s = s || 1;
    prop(x, y, function () {
      shadowEllipse(x, y, 0.55 * s, 0.55 * s, 0.16);
      var potTop = 0.55 * s;
      rect3(x - 0.32 * s, y - 0.32 * s, 0.64 * s, 0.64 * s, 0, potTop, '#D8C4A8', '#B79F82', '#A88E71');
      var base = P(x, y, potTop);
      var up = 1.35 * s * ZH * cam.s;
      var r = 0.62 * s * TW * cam.s;
      var grd = ctx.createRadialGradient(base.x - r * 0.3, base.y - up - r * 0.4, 1, base.x, base.y - up, r * 1.5);
      grd.addColorStop(0, '#7FB98A'); grd.addColorStop(1, '#2F6B48');
      ctx.beginPath(); ctx.ellipse(base.x, base.y - up, r, r * 0.92, 0, 0, Math.PI * 2); ctx.fillStyle = grd; ctx.fill();
      ctx.beginPath(); ctx.ellipse(base.x - r * 0.45, base.y - up * 0.72, r * 0.5, r * 0.45, -0.2, 0, Math.PI * 2); ctx.fillStyle = '#5A9C6C'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(base.x + r * 0.5, base.y - up * 0.5, r * 0.45, r * 0.4, 0.3, 0, Math.PI * 2); ctx.fillStyle = '#417F58'; ctx.fill();
    });
  }

  function deskChair(x, y, rot) {
    shadowEllipse(x, y, 0.32, 0.32, 0.14);
    prop(x, y, function () {
      var p = P(x, y, 0);
      var s = cam.s;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.beginPath(); ctx.ellipse(0, 0, 0.34 * TW * s, 0.2 * TW * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#3B3F45'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -0.46 * ZH * s, 0.3 * TW * s, 0.3 * TW * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#4C5259'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -0.62 * ZH * s, 0.26 * TW * s, 0.34 * TW * s, 0, 0, Math.PI * 2); ctx.fillStyle = '#5B626A'; ctx.fill();
      ctx.restore();
    });
  }

  function sofa(x, y, w, d, col) {
    col = col || '#5E6A63';
    prop(x + w / 2, y + d / 2, function () {
      shadowEllipse(x + w / 2, y + d / 2, w * 0.55, d * 0.7, 0.14);
      rect3(x, y + d * 0.55, w, d * 0.45, 0, 0.55, shade(col, 26), col, shade(col, -18), 'rgba(20,20,20,.14)');
      rect3(x, y, w, d * 0.55, 0.55, 0.62, shade(col, 40), shade(col, 8), shade(col, -24), 'rgba(20,20,20,.12)');
    });
  }

  function roundTable(x, y, r, col) {
    prop(x, y, function () {
      shadowEllipse(x, y, r * 1.1, r * 1.1, 0.15);
      var p = P(x, y, 0), top = P(x, y, 0.74), s = cam.s;
      ctx.beginPath(); ctx.moveTo(p.x - r * TW * s * 0.32, p.y); ctx.lineTo(top.x - r * TW * s * 0.32, top.y);
      ctx.lineTo(top.x + r * TW * s * 0.32, top.y); ctx.lineTo(p.x + r * TW * s * 0.32, p.y); ctx.closePath();
      ctx.fillStyle = '#6B4A32'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(top.x, top.y, r * TW * s, r * TW * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = col || '#D9C4A4'; ctx.fill(); ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 1; ctx.stroke();
    });
  }

  function monitor(x, y, w, z) {
    prop(x, y, function () {
      var a = P(x - w / 2, y, z || 1.05), b = P(x + w / 2, y, z || 1.05);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y - 0.7 * ZH * cam.s); ctx.lineTo(a.x, a.y - 0.7 * ZH * cam.s); ctx.closePath();
      ctx.fillStyle = '#1E2227'; ctx.fill();
      var g = ctx.createLinearGradient(a.x, a.y - 0.7 * ZH * cam.s, b.x, b.y);
      g.addColorStop(0, '#3D6E8E'); g.addColorStop(1, '#1F3B4F');
      ctx.fillStyle = g; ctx.fillRect(a.x + 2, a.y - 0.7 * ZH * cam.s + 2, (b.x - a.x) - 4, (0.7 * ZH * cam.s) - 4);
    });
  }

  function rug(x, y, w, d, col1, col2) {
    prop(x + w / 2, y + d / 2, function () {
      var p = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)];
      poly(p, col1 || 'rgba(214,190,158,.55)');
      var q = [P(x + 0.3, y + 0.3), P(x + w - 0.3, y + 0.3), P(x + w - 0.3, y + d - 0.3), P(x + 0.3, y + d - 0.3)];
      poly(q, null, col2 || 'rgba(150,110,70,.25)', 1);
    });
  }

  /* ---------------- tree ---------------- */
  function bigTree(x, y) {
    prop(x, y, function () {
      shadowEllipse(x, y, 2.6, 2.6, 0.17);
      var b = P(x, y, 0), t = P(x, y, 5.6), s = cam.s;
      var w0 = 0.62 * TW * s, w1 = 0.3 * TW * s;
      ctx.beginPath(); ctx.moveTo(b.x - w0, b.y); ctx.quadraticCurveTo(b.x - w1 * 1.4, (b.y + t.y) / 2, t.x - w1, t.y);
      ctx.lineTo(t.x + w1, t.y); ctx.quadraticCurveTo(b.x + w1 * 1.4, (b.y + t.y) / 2, b.x + w0, b.y);
      ctx.closePath();
      var g = ctx.createLinearGradient(b.x - w0, 0, b.x + w0, 0);
      g.addColorStop(0, '#7A5535'); g.addColorStop(.45, '#5C3D24'); g.addColorStop(1, '#3F2A18');
      ctx.fillStyle = g; ctx.fill();
      /* branches */
      ctx.strokeStyle = '#5A3C23'; ctx.lineWidth = 2.2 * s * 1.4; ctx.lineCap = 'round';
      [[-1.6, -2.2], [1.7, -1.4], [-0.4, -3.2], [1.0, -3.0]].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(t.x, t.y + 6 * s); ctx.quadraticCurveTo(t.x + d[0] * TW * s * .5, t.y + 4 * s, t.x + d[0] * TW * s * .8, t.y + d[1] * TH * s * 2.2); ctx.stroke();
      });
      /* canopy */
      var blobs = [
        [0, -2.6, 3.3, '#2C6047'], [-2.0, -1.2, 2.4, '#35704F'], [2.1, -1.4, 2.5, '#3E7A56'],
        [-0.7, -3.9, 2.4, '#4C8B62'], [1.2, -3.6, 2.1, '#2F6B4A'], [-2.8, -2.6, 1.7, '#4A8A60'],
        [0.2, -5.1, 1.9, '#5A9C6C'], [3.1, -2.6, 1.5, '#35704F']
      ];
      blobs.forEach(function (b2) {
        var c = P(x + b2[0] * 0.95, y + b2[1] * 0.36, 6.6 + (-b2[1]) * 0.62);
        var r = b2[2] * TW * s * 0.58;
        var gg = ctx.createRadialGradient(c.x - r * .35, c.y - r * .45, r * .12, c.x, c.y, r);
        gg.addColorStop(0, shade(b2[3], 34)); gg.addColorStop(1, b2[3]);
        ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fillStyle = gg; ctx.fill();
      });
      /* hanging vines */
      ctx.strokeStyle = 'rgba(70,120,80,.65)'; ctx.lineWidth = Math.max(1, s * 1.6);
      for (var i = 0; i < 5; i++) {
        var sx = t.x + (i - 2) * 12 * s, sy = t.y + 8 * s + (i % 2) * 6 * s;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 3 * s, sy + 20 * s, sx - 2 * s, sy + 34 * s, sx + 1 * s, sy + 48 * s);
        ctx.stroke();
      }
    });
  }

  /* ---------------- booth ---------------- */
  function booth(b, idx) {
    prop(b.x + b.w / 2, b.y + b.d / 2, function () {
      var x = b.x, y = b.y, w = b.w, d = b.d, h = 3.6;
      var s = cam.s;
      shadowEllipse(x + w / 2, y + d / 2, w * 0.62, d * 0.62, 0.14);
      /* floor */
      var fl = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)];
      poly(fl, 'rgba(246,238,224,.9)');
      poly(fl, null, 'rgba(80,60,40,.14)', 1);
      /* interior */
      var cx = x + w / 2, cy = y + d / 2;
      /* plinth */
      rect3(x - 0.1, y - 0.1, w + 0.2, d + 0.2, 0, 0.14, '#6B4A30', '#4B3320', '#3A2718');
      /* acoustic back panel */
      var bp = [P(x + 0.25, y + d - 0.28, 0.15), P(x + w - 0.25, y + d - 0.28, 0.15), P(x + w - 0.25, y + d - 0.28, 3.2), P(x + 0.25, y + d - 0.28, 3.2)];
      poly(bp, 'rgba(52,58,54,.62)');
      for (var bi = 0; bi < 5; bi++) {
        var b1 = P(x + 0.4 + bi * (w - 0.8) / 5, y + d - 0.28, 0.35), b2 = P(x + 0.4 + bi * (w - 0.8) / 5, y + d - 0.28, 3.0);
        line(b1, b2, 'rgba(255,255,255,.06)', 3);
      }
      var t = P(cx, cy, 0);
      ctx.beginPath(); ctx.ellipse(t.x, t.y - 0.5 * ZH * s, 0.62 * TW * s, 0.36 * TW * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#D8C3A2'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(t.x, t.y - 0.5 * ZH * s, 0.62 * TW * s, 0.36 * TW * s, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(90,60,30,.3)'; ctx.stroke();
      /* chair */
      ctx.beginPath(); ctx.ellipse(t.x, t.y - 0.02 * ZH * s, 0.34 * TW * s, 0.2 * TW * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3B3F45'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(t.x, t.y - 0.55 * ZH * s, 0.3 * TW * s, 0.3 * TW * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#4C5259'; ctx.fill();
      /* mic on the table */
      var m = P(cx + 0.55, cy - 0.55, 0.55);
      ctx.beginPath(); ctx.arc(m.x, m.y - 0.22 * ZH * s, 0.09 * TW * s, 0, Math.PI * 2); ctx.fillStyle = '#2A2E33'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x, m.y - 0.2 * ZH * s); ctx.strokeStyle = '#2A2E33'; ctx.lineWidth = 1.4; ctx.stroke();
      /* headphones + notebook */
      var hp = P(cx - 0.5, cy - 0.35, 0.56);
      ctx.beginPath(); ctx.arc(hp.x, hp.y - 3 * s, 3.4 * s, Math.PI, Math.PI * 2); ctx.strokeStyle = '#2A2E33'; ctx.lineWidth = Math.max(1, 1.4 * s); ctx.stroke();
      var nb = P(cx - 0.45, cy + 0.4, 0.56);
      ctx.save(); ctx.translate(nb.x, nb.y); ctx.rotate(-0.5);
      ctx.fillStyle = '#FFF6E4'; ctx.fillRect(-5 * s, -3 * s, 11 * s, 7 * s);
      ctx.strokeStyle = 'rgba(90,60,30,.4)'; ctx.strokeRect(-5 * s, -3 * s, 11 * s, 7 * s); ctx.restore();
      /* live lamp */
      var lp = P(x + 0.5, y + 0.5, 3.05);
      ctx.beginPath(); ctx.arc(lp.x, lp.y, 2.6 * s + 1, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,120,90,.9)'; ctx.fill();
      /* glass walls */
      var gh = h;
      function gwall(a1, a2) {
        var q = [P(a1[0], a1[1], 0), P(a2[0], a2[1], 0), P(a2[0], a2[1], gh), P(a1[0], a1[1], gh)];
        poly(q, 'rgba(206,232,234,.30)');
        poly(q, null, 'rgba(40,46,52,.5)', 1.2);
      }
      /* north wall has a 1.6-wide door gap in the middle */
      gwall([x, y], [cx - 0.8, y]); gwall([cx + 0.8, y], [x + w, y]);
      gwall([x + w, y], [x + w, y + d]);
      gwall([x + w, y + d], [x, y + d]);
      gwall([x, y + d], [x, y]);
      /* steel frame */
      [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].forEach(function (c) {
        line(P(c[0], c[1], 0), P(c[0], c[1], gh), '#2A2E33', 2.2);
      });
      /* top rails */
      line(P(x, y, gh), P(x + w, y, gh), '#2A2E33', 2);
      line(P(x + w, y, gh), P(x + w, y + d, gh), '#2A2E33', 2);
      line(P(x + w, y + d, gh), P(x, y + d, gh), '#2A2E33', 2);
      line(P(x, y + d, gh), P(x, y, gh), '#2A2E33', 2);
      /* roof frame + glass */
      var roof = [P(x, y, gh), P(x + w, y, gh), P(x + w, y + d, gh), P(x, y + d, gh)];
      poly(roof, 'rgba(214,236,232,.16)');
      poly(roof, null, '#2A2E33', 1.6);
      /* signboard above the roof */
      var sb = [P(x + 0.35, y + d - 0.22, gh + 0.55), P(x + w - 0.35, y + d - 0.22, gh + 0.55), P(x + w - 0.35, y + d - 0.22, gh + 1.65), P(x + 0.35, y + d - 0.22, gh + 1.65)];
      poly(sb, '#3A2A1C');
      poly(sb, null, 'rgba(242,180,92,.55)', 1.2);
      /* neon sign above the booth */
      var sc = P(cx, y + d - 0.22, gh + 1.1);
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = Math.max(10, 12.5 * s / 0.55);
      ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
      var glow = idx % 2 === 0 ? '#FFB25E' : '#8FE9C0';
      ctx.shadowColor = glow; ctx.shadowBlur = 22;
      ctx.fillStyle = '#FFF3DC';
      ctx.fillText(b.sign, sc.x, sc.y);
      ctx.shadowBlur = 0;
      ctx.fillStyle = glow;
      ctx.globalAlpha = .35;
      ctx.fillText(b.sign, sc.x, sc.y);
      ctx.globalAlpha = 1;
      ctx.restore();
    });
  }

  /* ---------------- build scene props ---------------- */
  function buildProps() {
    PROPS = [];

    /* --- 원장실 --- */
    rug(2.2, 2.0, 5.6, 4.4, 'rgba(196,168,132,.30)');
    prop(5.4, 3.0, function () {
      shadowEllipse(5.4, 3.0, 1.7, 0.9, 0.14);
      rect3(3.9, 2.3, 3.0, 1.3, 0, 0.76, '#E4CDA9', '#A97A4E', '#8A5E39', 'rgba(70,45,25,.3)');
      rect3(4.15, 2.55, 1.0, 0.7, 0.76, 0.06, '#3A3F45', '#2C3035', '#23272B');
      var p = P(5.9, 2.85, 0.95);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 0.24 * TW * cam.s, 0.14 * TW * cam.s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF6'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x + 0.1, p.y - 1, 0.13 * TW * cam.s, 0.09 * TW * cam.s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#D9C6A6'; ctx.fill();
    });
    deskChair(5.4, 1.55);
    prop(2.0, 1.6, function () {
      rect3(1.4, 1.1, 2.0, 0.55, 0, 3.0, '#E6D6BC', '#A5825C', '#8B6A47', 'rgba(70,45,25,.22)');
      var s = cam.s;
      for (var i = 0; i < 4; i++) {
        var a = P(1.45, 1.1, 0.3 + i * 0.7), b2 = P(3.35, 1.1, 0.3 + i * 0.7);
        line(a, b2, 'rgba(120,80,45,.35)', 1);
      }
    });
    prop(8.55, 3.6, function () {
      /* glass whiteboard on the east wall */
      var q = [P(8.45, 2.6, 1.1), P(8.45, 5.0, 1.1), P(8.45, 5.0, 3.6), P(8.45, 2.6, 3.6)];
      poly(q, 'rgba(255,255,255,.72)'); poly(q, null, '#2A2E33', 1.4);
      var c = P(8.45, 3.8, 2.7);
      ctx.save(); ctx.textAlign = 'center';
      ctx.font = '900 ' + Math.max(7, 8 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillStyle = '#B5642A'; ctx.fillText('WEEK 6', c.x, c.y);
      ctx.font = '700 ' + Math.max(6, 6.4 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillStyle = '#7A6A58'; ctx.fillText('Sapporo · B1+', c.x, c.y + 10 * cam.s / .55);
      ctx.strokeStyle = 'rgba(222,138,43,.55)'; ctx.lineWidth = 1.4;
      for (var i = 0; i < 3; i++) {
        var a = P(8.45, 2.9 + i * 0.6, 2.2 - i * 0.28), b2 = P(8.45, 3.5 + i * 0.35, 2.2 - i * 0.28);
        line(a, b2, 'rgba(222,138,43,.45)', 1.4);
      }
      ctx.restore();
    });
    sofa(1.5, 5.4, 2.3, 1.0, '#60705F');
    plant(7.9, 6.8, 1.05);
    plant(2.0, 1.0, 0.8);

    /* --- 접견실 --- */
    rug(26.2, 2.2, 5.6, 4.4, 'rgba(190,160,130,.28)');
    roundTable(29, 3.8, 1.15, '#E7D3B2');
    prop(29, 3.8, function () {
      var p = P(29, 3.8, 0.95);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 0.3 * TW * cam.s, 0.2 * TW * cam.s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2C6047'; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y - 0.35 * ZH * cam.s, 5 * cam.s, 0, Math.PI * 2); ctx.fillStyle = '#3E7A52'; ctx.fill();
    });
    deskChair(27.2, 3.8); deskChair(30.8, 3.8);
    sofa(26.6, 1.4, 3.0, 0.95, '#6E7C6A');
    prop(33.0, 2.0, function () {
      rect3(32.4, 1.3, 0.9, 1.4, 0, 1.0, '#DCC7A6', '#A5825C', '#8B6A47');
    });
    plant(32.8, 6.9, 1.1);
    plant(25.8, 1.1, 0.85);

    /* --- 분석실 --- */
    rug(2.0, 20.2, 6.0, 3.6, 'rgba(170,180,190,.26)');
    prop(4.2, 21.6, function () {
      shadowEllipse(4.2, 21.6, 1.9, 0.9, 0.14);
      rect3(2.3, 21.1, 3.8, 1.1, 0, 0.74, '#E2D3BC', '#9C8670', '#7E6A56', 'rgba(60,45,30,.24)');
      monitor(3.2, 21.2, 0.9, 1.5);
      monitor(4.3, 21.2, 0.9, 1.5);
      monitor(5.4, 21.2, 0.9, 1.5);
    });
    deskChair(4.2, 22.6);
    prop(5.0, 24.4, function () {
      var q = [P(2.4, 24.5, 1.0), P(7.4, 24.5, 1.0), P(7.4, 24.5, 3.2), P(2.4, 24.5, 3.2)];
      poly(q, 'rgba(32,38,44,.92)'); poly(q, null, '#111', 1.2);
      var base = P(2.9, 24.5, 1.2), s = cam.s;
      for (var i = 0; i < 5; i++) {
        var h = (0.4 + (i % 3) * 0.35) * ZH * s;
        var bx = base.x + i * 0.78 * TW * s;
        ctx.fillStyle = i === 3 ? '#DE8A2B' : '#7FB9A0';
        ctx.fillRect(bx, base.y - h, 0.42 * TW * s, h);
      }
      var t = P(5.0, 24.5, 3.35);
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#FFD79B';
      ctx.font = '900 ' + Math.max(6, 6.6 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillText('LEVEL B1+  ·  AVG 72', t.x, t.y); ctx.restore();
    });
    prop(8.6, 20.0, function () {
      rect3(8.2, 19.4, 0.8, 2.0, 0, 2.4, '#5C4632', '#3E2F22', '#2C2117');
    });
    plant(1.6, 19.2, 0.9);

    /* --- 라운지 --- */
    rug(26.6, 21.6, 6.2, 3.0, 'rgba(222,150,80,.18)');
    prop(29.4, 20.2, function () {
      shadowEllipse(29.4, 20.2, 2.7, 0.9, 0.16);
      rect3(26.9, 19.7, 5.0, 1.2, 0, 1.05, '#E7D2B2', '#8A5E39', '#6E4728', 'rgba(50,30,15,.3)');
      /* espresso machine */
      rect3(27.3, 19.9, 1.2, 0.7, 1.05, 0.62, '#B9C0C6', '#7E878F', '#697178');
      rect3(28.9, 19.95, 0.7, 0.6, 1.05, 0.3, '#DDE3E7', '#AFB7BE', '#98A1A8');
      /* menu board */
      var q = [P(27.1, 19.95, 3.0), P(31.6, 19.95, 3.0), P(31.6, 19.95, 4.4), P(27.1, 19.95, 4.4)];
      poly(q, 'rgba(34,30,26,.92)'); poly(q, null, '#C79A68', 1.2);
      var t = P(29.35, 19.95, 3.9);
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#F4C98A';
      ctx.font = '900 ' + Math.max(6, 7 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillText('AMERICAN COFFEE BAR', t.x, t.y);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.font = '600 ' + Math.max(5.5, 5.6 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillText('flat white · cold brew · drip', t.x, t.y + 9 * cam.s / .55);
      ctx.restore();
    });
    [27.7, 29.2, 30.7].forEach(function (sx) {
      prop(sx, 21.5, function () {
        var p = P(sx, 21.5, 0), t = P(sx, 21.5, 0.62), s = cam.s;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(t.x, t.y); ctx.strokeStyle = '#2A2E33'; ctx.lineWidth = 2 * s; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(t.x, t.y, 0.3 * TW * s, 0.17 * TW * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#C79A68'; ctx.fill(); ctx.strokeStyle = 'rgba(60,40,20,.45)'; ctx.stroke();
      });
    });
    /* beanbags */
    [[27.4, 23.4], [28.9, 23.7], [30.4, 23.3]].forEach(function (b2, i) {
      prop(b2[0], b2[1], function () {
        shadowEllipse(b2[0], b2[1], 0.8, 0.6, 0.12);
        var p = P(b2[0], b2[1], 0.38), s = cam.s;
        var g = ctx.createRadialGradient(p.x - 6 * s, p.y - 6 * s, 1, p.x, p.y, 0.85 * TW * s);
        g.addColorStop(0, i === 1 ? '#E3A75F' : '#D9CBB6'); g.addColorStop(1, i === 1 ? '#B9701F' : '#A9967B');
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 0.78 * TW * s, 0.52 * TW * s, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      });
    });
    prop(32.2, 22.9, function () {
      shadowEllipse(32.2, 22.9, 0.8, 0.6, 0.14);
      rect3(31.5, 22.3, 1.3, 0.9, 0, 0.42, '#8E6A48', '#6B4A32', '#4F3524');
      rect3(31.5, 22.3, 1.3, 0.38, 0.42, 0.62, '#A07A54', '#7A573A', '#5C3F2A');
    });
    prop(29.0, 22.2, function () {
      roundTable(29.0, 22.2, 0.5, '#DCC7A6');
    });
    plant(33.0, 19.0, 1.15);
    plant(26.6, 24.4, 0.9);

    /* --- 아트리움 --- */
    bigTree(17.2, 12.0);
    rug(13.5, 9.4, 7.6, 6.4, 'rgba(196,214,190,.22)', 'rgba(90,130,95,.25)');
    prop(13.6, 14.6, function () {
      shadowEllipse(13.6, 14.6, 1.0, 0.5, 0.12);
      rect3(12.7, 14.2, 1.9, 0.8, 0, 0.42, '#E0C9A6', '#A97A4E', '#8A5E39');
    });
    prop(20.6, 10.2, function () {
      shadowEllipse(20.6, 10.2, 1.0, 0.5, 0.12);
      rect3(19.7, 9.8, 1.9, 0.8, 0, 0.42, '#E0C9A6', '#A97A4E', '#8A5E39');
    });
    plant(11.6, 9.2, 1.0); plant(22.2, 15.8, 1.0); plant(12.0, 16.0, 0.85);
    plant(22.4, 9.2, 0.9);
    /* floor logo */
    prop(17, 6.6, function () {
      var p = P(17, 6.6, 0.01);
      ctx.save(); ctx.globalAlpha = .3; ctx.textAlign = 'center';
      ctx.font = '800 ' + (11 * cam.s / .55).toFixed(1) + 'px ' + SERIF;
      ctx.fillStyle = '#6B4A32'; ctx.fillText('TUNNI  VIP', p.x, p.y); ctx.restore();
    });

    /* --- booths --- */
    BOOTHS.forEach(function (b, i) { booth(b, i); });

    /* 문 앞 매트 & 사인 */
    prop(17, 1.2, function () {
      var q = [P(15.6, 0.7), P(18.4, 0.7), P(18.4, 2.0), P(15.6, 2.0)];
      poly(q, 'rgba(60,50,40,.20)');
      var p = P(17, 1.3, 0.02);
      ctx.save(); ctx.textAlign = 'center'; ctx.font = '800 ' + (7 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillStyle = 'rgba(90,70,50,.55)'; ctx.fillText('WELCOME · 이투니님', p.x, p.y); ctx.restore();
    });

    /* ---------- 좌·우 코리도 라운지 ---------- */
    /* 미니 라이브러리 (좌측) */
    rug(1.9, 9.6, 6.0, 5.4, 'rgba(178,150,120,.26)');
    prop(1.6, 11.4, function () {
      rect3(1.1, 9.9, 0.62, 3.3, 0, 2.75, '#5C4632', '#3E2F22', '#2C2117');
      for (var r2 = 0; r2 < 3; r2++) {
        var y0 = 10.1 + r2 * 1.05;
        for (var bi2 = 0; bi2 < 9; bi2++) {
          var p2 = P(1.42, y0 + bi2 * 0.1, 0.5 + r2 * 0.85);
          ctx.fillStyle = ['#E6D6BC', '#B5642A', '#3E7A52', '#4C6E8F', '#D9B98E'][bi2 % 5];
          ctx.fillRect(p2.x - 1.5, p2.y - 4 * cam.s, 3, 4 * cam.s);
        }
      }
    });
    prop(2.9, 10.6, function () {
      shadowEllipse(2.9, 10.6, 0.7, 0.7, 0.12);
      rect3(2.3, 10.0, 1.3, 1.2, 0, 0.42, '#8A927E', '#5F6A58', '#4B5446');
      rect3(2.3, 10.0, 1.3, 0.34, 0.42, 0.72, '#9AA48C', '#6E7A64', '#57614F');
    });
    prop(2.9, 13.4, function () {
      shadowEllipse(2.9, 13.4, 0.7, 0.7, 0.12);
      rect3(2.3, 12.8, 1.3, 1.2, 0, 0.42, '#8A927E', '#5F6A58', '#4B5446');
      rect3(2.3, 12.8, 1.3, 0.34, 0.42, 0.72, '#9AA48C', '#6E7A64', '#57614F');
    });
    roundTable(5.2, 12.2, 0.6, '#E2CBA6');
    prop(6.4, 9.9, function () {
      var b2 = P(6.4, 9.9, 0), t2 = P(6.4, 9.9, 1.5);
      line(b2, t2, '#23272C', Math.max(1, 2 * cam.s));
      ctx.beginPath(); ctx.moveTo(t2.x - 7 * cam.s, t2.y); ctx.lineTo(t2.x + 7 * cam.s, t2.y); ctx.lineTo(t2.x + 3 * cam.s, t2.y + 5 * cam.s); ctx.lineTo(t2.x - 3 * cam.s, t2.y + 5 * cam.s); ctx.closePath();
      ctx.fillStyle = '#F2B45C'; ctx.fill();
    });

    /* 포커스 팟 · 폰 부스 (우측) */
    rug(26.8, 9.2, 6.4, 5.6, 'rgba(170,180,190,.22)');
    [[27.2, 9.4], [30.4, 9.4]].forEach(function (pod) {
      prop(pod[0] + 1, pod[1] + 1, function () {
        var x = pod[0], y = pod[1], w = 2.0, d2 = 2.0, h = 2.5;
        shadowEllipse(x + 1, y + 1, 1.1, 1.1, 0.12);
        var fl = [P(x, y), P(x + w, y), P(x + w, y + d2), P(x, y + d2)];
        poly(fl, 'rgba(246,238,224,.9)'); poly(fl, null, 'rgba(80,60,40,.15)', 1);
        rect3(x + 0.4, y + 0.5, 1.2, 0.5, 0, 0.72, '#DCC7A6', '#A5825C', '#8B6A47');
        var gw = [P(x, y), P(x + w, y), P(x + w, y, h), P(x, y, h)];
        poly(gw, 'rgba(196,222,224,.22)'); poly(gw, null, 'rgba(38,42,46,.4)', 1.2);
        var gw2 = [P(x, y), P(x, y + d2), P(x, y + d2, h), P(x, y, h)];
        poly(gw2, 'rgba(196,222,224,.18)'); poly(gw2, null, 'rgba(38,42,46,.4)', 1.2);
        var gw3 = [P(x + w, y), P(x + w, y + d2), P(x + w, y + d2, h), P(x + w, y, h)];
        poly(gw3, 'rgba(196,222,224,.18)'); poly(gw3, null, 'rgba(38,42,46,.4)', 1.2);
        [[x, y], [x + w, y], [x + w, y + d2], [x, y + d2]].forEach(function (c) { line(P(c[0], c[1], 0), P(c[0], c[1], h), '#23272C', 1.8); });
        line(P(x, y, h), P(x + w, y, h), '#23272C', 1.8);
        line(P(x, y, h), P(x, y + d2, h), '#23272C', 1.8);
      });
    });
    prop(27.8, 13.4, function () {
      shadowEllipse(27.8, 13.4, 1.5, 0.6, 0.12);
      rect3(26.8, 13.0, 2.6, 0.85, 0.9, 0.1, '#E2CBA6', '#A97A4E', '#8A5E39');
      line(P(26.95, 13.4, 0), P(26.95, 13.4, 0.9), '#23272C', 2); line(P(29.25, 13.4, 0), P(29.25, 13.4, 0.9), '#23272C', 2);
      var m2 = P(28.1, 13.2, 1.35);
      ctx.fillStyle = '#1E2227'; ctx.fillRect(m2.x - 12 * cam.s, m2.y - 9 * cam.s, 24 * cam.s, 14 * cam.s);
      ctx.fillStyle = '#4C6E8F'; ctx.fillRect(m2.x - 10 * cam.s, m2.y - 7 * cam.s, 20 * cam.s, 10 * cam.s);
    });
    plant(32.4, 16.6, 1.0); plant(25.4, 17.2, 0.85);

    /* 우측 라운지 소파 그룹 */
    rug(29.4, 14.4, 3.6, 2.6, 'rgba(214,180,140,.24)');
    sofa(29.6, 14.5, 2.2, 0.95, '#6E7C6A');
    prop(30.8, 16.0, function () {
      roundTable(30.8, 16.0, 0.55, '#E2CBA6');
    });
    prop(28.3, 16.4, function () {
      shadowEllipse(28.3, 16.4, 0.7, 0.7, 0.12);
      rect3(27.8, 15.9, 1.1, 1.0, 0, 0.42, '#8A927E', '#5F6A58', '#4B5446');
      rect3(27.8, 15.9, 1.1, 0.3, 0.42, 0.66, '#9AA48C', '#6E7A64', '#57614F');
    });
    plant(32.8, 14.5, 0.95);

    /* 좌측 스탠딩 미팅 테이블 */
    prop(5.4, 16.2, function () {
      shadowEllipse(5.4, 16.2, 1.5, 0.7, 0.12);
      rect3(4.2, 15.8, 2.4, 0.9, 0.95, 0.1, '#E2CBA6', '#A97A4E', '#8A5E39');
      line(P(4.4, 16.2, 0), P(4.4, 16.2, 0.95), '#23272C', 2);
      line(P(6.4, 16.2, 0), P(6.4, 16.2, 0.95), '#23272C', 2);
      var m = P(5.4, 16.0, 1.3);
      ctx.fillStyle = '#2A2E33'; ctx.fillRect(m.x - 10 * cam.s, m.y - 8 * cam.s, 20 * cam.s, 12 * cam.s);
      ctx.fillStyle = '#7FB9A0'; ctx.fillRect(m.x - 8 * cam.s, m.y - 6 * cam.s, 16 * cam.s, 8 * cam.s);
    });
    plant(2.2, 15.6, 0.9); plant(8.4, 15.2, 0.85);

    /* 입구 로비 */
    prop(13.6, 3.4, function () {
      shadowEllipse(13.6, 3.4, 1.7, 0.7, 0.14);
      rect3(12.4, 3.0, 2.4, 0.9, 0, 1.02, '#E7D2B2', '#8A5E39', '#6E4728');
      var p2 = P(13.6, 3.0, 1.5);
      ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 ' + (7 * cam.s / .55).toFixed(1) + 'px ' + FONT;
      ctx.fillStyle = '#2C6047'; ctx.fillText('VIP  CONCIERGE', p2.x, p2.y); ctx.restore();
    });
    prop(19.8, 2.6, function () {
      shadowEllipse(19.8, 2.6, 1.5, 0.6, 0.12);
      rect3(18.8, 2.3, 2.0, 0.7, 0, 0.42, '#E0C9A6', '#A97A4E', '#8A5E39');
      rect3(18.8, 2.3, 2.0, 0.22, 0.42, 0.2, '#8FC0A4', '#5E9B6E', '#417F58');
    });
    plant(11.2, 2.6, 0.9); plant(22.6, 2.6, 0.9);

    /* ---------- 디테일 소품 ---------- */
    /* 원장실 게스트 체어 · 명패 */
    deskChair(3.5, 4.1); deskChair(7.2, 4.1);
    prop(5.4, 2.2, function () {
      var p = P(5.4, 2.25, 0.78);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-0.5);
      ctx.fillStyle = '#2C6047'; ctx.fillRect(-17 * cam.s / .55, -4 * cam.s / .55, 34 * cam.s / .55, 9 * cam.s / .55);
      ctx.fillStyle = '#FFE8BC'; ctx.font = '900 ' + (5.2 * cam.s / .55).toFixed(1) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('DIRECTOR', 0, 0.5); ctx.restore();
    });

    /* 접견실 티 세트 */
    prop(29, 3.8, function () {
      var p = P(29, 3.8, 1.0);
      ctx.beginPath(); ctx.ellipse(p.x - 10 * cam.s, p.y, 7 * cam.s, 4 * cam.s, 0, 0, Math.PI * 2); ctx.fillStyle = '#FFFDF8'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x + 9 * cam.s, p.y + 2 * cam.s, 6 * cam.s, 3.4 * cam.s, 0, 0, Math.PI * 2); ctx.fillStyle = '#FFFDF8'; ctx.fill();
    });

    /* 라운지 펜던트 램프 */
    [27.6, 29.4, 31.2].forEach(function (lx, i) {
      prop(lx, 20.4, function () {
        var a = P(lx, 20.4, 5.6), b = P(lx, 20.4, 4.3);
        line(a, b, 'rgba(35,35,35,.65)', 1.2);
        ctx.beginPath(); ctx.moveTo(b.x - 8 * cam.s, b.y); ctx.lineTo(b.x + 8 * cam.s, b.y); ctx.lineTo(b.x + 4 * cam.s, b.y + 5 * cam.s); ctx.lineTo(b.x - 4 * cam.s, b.y + 5 * cam.s); ctx.closePath();
        ctx.fillStyle = '#2A2E33'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(b.x, b.y + 5 * cam.s, 4 * cam.s, 2 * cam.s, 0, 0, Math.PI * 2); ctx.fillStyle = '#FFD79B'; ctx.fill();
      });
    });

    /* 복도 디테일 */
    plant(12.2, 7.9, 0.85); plant(23.6, 7.9, 0.85);
    plant(10.6, 14.6, 0.8); plant(23.6, 14.6, 0.8);
    prop(12.2, 17.4, function () {
      /* 물·커피 스테이션 */
      rect3(11.7, 17.0, 1.0, 0.7, 0, 0.95, '#DDE3E7', '#AFB7BE', '#8D97A0');
      var p = P(12.2, 17.35, 1.15);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3 * cam.s, 0, Math.PI * 2); ctx.fillStyle = '#7FB9D8'; ctx.fill();
    });

    /* 아트리움 벤치 3개 (나무를 감싸는 형태) */
    [[14.6, 14.2], [19.4, 9.6]].forEach(function (bp) {
      prop(bp[0], bp[1], function () {
        rect3(bp[0] - 0.9, bp[1] - 0.45, 1.8, 0.9, 0, 0.42, '#E2CBA6', '#A97A4E', '#8A5E39');
        rect3(bp[0] - 0.9, bp[1] - 0.45, 1.8, 0.22, 0.42, 0.18, '#8FC0A4', '#5E9B6E', '#417F58');
      });
    });
    /* 행잉 플랜트 */
    [[13.2, 9.8], [21.2, 15.2], [16.4, 16.2]].forEach(function (hp, i) {
      prop(hp[0], hp[1], function () {
        var top = P(hp[0], hp[1], 5.6), pot = P(hp[0], hp[1], 4.5);
        line(top, pot, 'rgba(60,50,40,.4)', 1);
        ctx.beginPath(); ctx.ellipse(pot.x, pot.y, 5 * cam.s, 3 * cam.s, 0, 0, Math.PI * 2); ctx.fillStyle = '#C79A68'; ctx.fill();
        ctx.strokeStyle = '#3E7A52'; ctx.lineWidth = Math.max(1, 1.2 * cam.s);
        for (var v = 0; v < 4; v++) {
          ctx.beginPath(); ctx.moveTo(pot.x + (v - 1.5) * 2.4 * cam.s, pot.y);
          ctx.quadraticCurveTo(pot.x + (v - 1.5) * 5 * cam.s, pot.y + 10 * cam.s, pot.x + (v - 1.5) * 3 * cam.s, pot.y + (18 + v * 3) * cam.s);
          ctx.stroke();
        }
        ctx.beginPath(); ctx.ellipse(pot.x, pot.y - 4 * cam.s, 6.5 * cam.s, 4 * cam.s, 0, 0, Math.PI * 2); ctx.fillStyle = '#4E8A62'; ctx.fill();
      });
    });

    /* 바닥 경로 (아트리움 → 부스) */
    prop(17, 17.6, function () {
      poly([P(14.6, 16.4), P(19.4, 16.4), P(19.4, 18.2), P(14.6, 18.2)], 'rgba(232,220,198,.55)');
      for (var i = 0; i < 5; i++) {
        var xx = 15.2 + i * 0.85;
        poly([P(xx, 16.7), P(xx + 0.4, 16.7), P(xx + 0.4, 17.9), P(xx, 17.9)], 'rgba(170,140,100,.18)');
      }
    });
  }

  /* ---------- walls / shell ---------- */
  var WALL_H = 6.2;

  function drawBackdrop() {
    var g0 = ctx.createLinearGradient(0, 0, W * 0.55, H);
    g0.addColorStop(0, 'rgba(226,240,228,.85)');
    g0.addColorStop(.45, 'rgba(246,246,238,.45)');
    g0.addColorStop(1, 'rgba(250,246,238,0)');
    ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
    /* distant greenery seen through the glass */
    for (var i = 0; i < 11; i++) {
      var x = W * (0.02 + i * 0.096), y = H * (0.06 + (i % 4) * 0.055);
      var r = 70 + (i % 5) * 34;
      var g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(112,166,124,.20)'); g.addColorStop(1, 'rgba(112,166,124,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    /* sun glow */
    var sg = ctx.createRadialGradient(W * 0.24, H * 0.04, 10, W * 0.3, H * 0.08, W * 0.5);
    sg.addColorStop(0, 'rgba(255,246,214,.55)'); sg.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H * 0.7);
  }

  function wallPlane(a, b, wh, opts) {
    /* a,b = [x,y] start/end on the floor; draws a warm wood + green + glass wall */
    opts = opts || {};
    var p0 = P(a[0], a[1], 0), p1 = P(b[0], b[1], 0);
    var p2 = P(b[0], b[1], wh), p3 = P(a[0], a[1], wh);
    var g = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
    g.addColorStop(0, 'rgba(255,253,246,.97)');
    g.addColorStop(.55, 'rgba(248,244,234,.95)');
    g.addColorStop(1, 'rgba(236,232,220,.96)');
    poly([p0, p1, p2, p3], g);
    /* glass band */
    var gb = [P(a[0], a[1], 2.9), P(b[0], b[1], 2.9), P(b[0], b[1], wh - 0.28), P(a[0], a[1], wh - 0.28)];
    var gg = ctx.createLinearGradient(gb[0].x, gb[0].y, gb[2].x, gb[2].y);
    gg.addColorStop(0, 'rgba(205,229,229,.55)'); gg.addColorStop(1, 'rgba(226,240,236,.5)');
    poly(gb, gg);
    /* wood base */
    poly([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], 0.95), P(a[0], a[1], 0.95)], '#6B4A30');
    /* green wall sections */
    (opts.green || []).forEach(function (seg) {
      var q = [P(seg[0], a[1], 1.0), P(seg[1], a[1], 1.0), P(seg[1], a[1], 2.86), P(seg[0], a[1], 2.86)];
      if (a[0] === b[0]) q = [P(a[0], seg[0], 1.0), P(a[0], seg[1], 1.0), P(a[0], seg[1], 2.86), P(a[0], seg[0], 2.86)];
      poly(q, '#356B4C');
      var n = Math.round(Math.abs(seg[1] - seg[0]) * 7);
      for (var i = 0; i < n; i++) {
        var t = seg[0] + Math.random() * (seg[1] - seg[0]);
        var hz = 1.12 + Math.random() * 1.55;
        var pp = a[0] === b[0] ? P(a[0], t, hz) : P(t, a[1], hz);
        ctx.beginPath(); ctx.arc(pp.x, pp.y, (1.2 + Math.random() * 2.2) * (cam.s / .55), 0, Math.PI * 2);
        ctx.fillStyle = ['#4E8A62', '#5E9B6E', '#74AE7E', '#417F58'][i % 4]; ctx.fill();
      }
    });
    /* mullions */
    var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var steps = Math.max(1, Math.round(len / 2.2));
    for (var i = 0; i <= steps; i++) {
      var t2 = i / steps;
      var mx = a[0] + (b[0] - a[0]) * t2, my = a[1] + (b[1] - a[1]) * t2;
      line(P(mx, my, 0.95), P(mx, my, wh), 'rgba(38,42,46,.42)', 1.4);
    }
    line(P(a[0], a[1], 2.9), P(b[0], b[1], 2.9), 'rgba(38,42,46,.55)', 1.6);
    line(P(a[0], a[1], wh), P(b[0], b[1], wh), '#23272C', 3.2);
    line(P(a[0], a[1], 0.95), P(b[0], b[1], 0.95), 'rgba(35,20,8,.5)', 1.6);
  }

  function drawWalls() {
    var wh = WALL_H;
    /* ---- back wall y = 0 ---- */
    wallPlane([0, 0], [FLOOR.w, 0], wh, { green: [[1.2, 8.6], [11.2, 14.6], [19.4, 24.0], [27.0, 33.0]] });
    /* entrance doors + canopy */
    var d0 = P(15.2, 0, 0), d1 = P(18.8, 0, 0), d2 = P(18.8, 0, 4.3), d3 = P(15.2, 0, 4.3);
    poly([d0, d1, d2, d3], 'rgba(196,226,226,.55)');
    poly([d0, d1, d2, d3], null, '#23272C', 2.6);
    line(P(17.0, 0, 0), P(17.0, 0, 4.3), '#23272C', 1.8);
    /* canopy */
    var c0 = P(14.5, 0, 4.5), c1 = P(19.5, 0, 4.5), c2 = P(19.5, 1.3, 4.5), c3 = P(14.5, 1.3, 4.5);
    poly([c0, c1, c2, c3], '#3A2A1C');
    poly([c0, c1, c2, c3], null, 'rgba(0,0,0,.35)', 1);
    /* canopy posts */
    line(P(14.7, 1.05, 0), P(14.7, 1.05, 4.5), '#2A2E33', 2);
    line(P(19.3, 1.05, 0), P(19.3, 1.05, 4.5), '#2A2E33', 2);
    /* brand sign above canopy */
    var sg = P(17, 0, 5.25);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.max(9, 9.4 * cam.s / .55).toFixed(1) + 'px ' + SERIF;
    ctx.fillStyle = '#2C6047';
    ctx.fillText('TUNNI  VIP  ENGLISH', sg.x, sg.y);
    ctx.restore();
    /* wall shadow on floor */
    ctx.save(); ctx.globalAlpha = .12; ctx.fillStyle = '#3A2416';
    poly([P(0, 0), P(FLOOR.w, 0), P(FLOOR.w, 0.9), P(0, 0.9)], '#3A2416');
    ctx.restore();

    /* ---- left wall x = 0 ---- */
    wallPlane([0, 0], [0, FLOOR.d], wh, { green: [[2.2, 7.6], [12.4, 17.4], [21.0, 25.0]] });
    ctx.save(); ctx.globalAlpha = .12;
    poly([P(0, 0), P(0, FLOOR.d), P(0.9, FLOOR.d), P(0.9, 0)], '#3A2416');
    ctx.restore();
    /* framed art on the left wall */
    var art = [P(0, 9.4, 3.4), P(0, 12.2, 3.4), P(0, 12.2, 5.0), P(0, 9.4, 5.0)];
    poly(art, '#F8EFE0'); poly(art, null, '#23272C', 1.8);
    var art2 = [P(0, 9.7, 3.7), P(0, 11.9, 3.7), P(0, 11.9, 4.7), P(0, 9.7, 4.7)];
    poly(art2, '#D9B98E');
    ctx.beginPath(); var ap = P(0, 10.8, 4.15);
    ctx.ellipse(ap.x, ap.y, 16 * cam.s / .55, 10 * cam.s / .55, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#2F6B4A'; ctx.fill(); ctx.restore();
  }

  function drawFloor() {
    /* base slab */
    var pts = [P(0, 0), P(FLOOR.w, 0), P(FLOOR.w, FLOOR.d), P(0, FLOOR.d)];
    var g = ctx.createLinearGradient(P(0, 0).x, P(0, 0).y, P(FLOOR.w, FLOOR.d).x, P(FLOOR.w, FLOOR.d).y);
    g.addColorStop(0, '#D3A878'); g.addColorStop(.5, '#C79A68'); g.addColorStop(1, '#B0854F');
    poly(pts, g);
    /* planks */
    ctx.save();
    for (var x = 0; x <= FLOOR.w; x += 0.9) {
      line(P(x, 0), P(x, FLOOR.d), 'rgba(96,62,34,.10)', .8);
    }
    for (var y = 0; y <= FLOOR.d; y += 3.4) {
      line(P(0, y), P(FLOOR.w, y), 'rgba(255,240,220,.16)', .7);
    }
    ctx.restore();
    /* slab edge */
    var e1 = P(0, FLOOR.d, 0), e2 = P(FLOOR.w, FLOOR.d, 0), e3 = P(FLOOR.w, FLOOR.d, -0.6), e4 = P(0, FLOOR.d, -0.6);
    poly([e1, e2, e3, e4], 'rgba(74,48,26,.95)');
    var f1 = P(FLOOR.w, 0, 0), f2 = P(FLOOR.w, FLOOR.d, 0), f3 = P(FLOOR.w, FLOOR.d, -0.6), f4 = P(FLOOR.w, 0, -0.6);
    poly([f1, f2, f3, f4], 'rgba(58,38,20,.96)');

    /* zone floors */
    ROOMS.forEach(function (r) {
      var q = [P(r.x + .1, r.y + .1), P(r.x + r.w - .1, r.y + .1), P(r.x + r.w - .1, r.y + r.d - .1), P(r.x + .1, r.y + r.d - .1)];
      if (r.id === 'atrium') { poly(q, 'rgba(232,222,200,.38)'); }
      else if (r.id === 'lounge') { poly(q, 'rgba(214,180,140,.28)'); }
      else { poly(q, 'rgba(242,230,210,.32)'); }
      poly(q, null, 'rgba(120,85,50,.14)', 1);
    });
  }

  function drawPartitions() {
    WALLS.forEach(function (wl) {
      var segs = [[wl.ax, wl.ay, wl.g[0]], [wl.g[1], wl.by, 0]];
      /* first segment from (ax,ay) to gap start, second from gap end to (bx,by) */
      var pts = [];
      if (wl.ax === wl.bx) {
        pts.push([[wl.ax, wl.ay], [wl.ax, wl.g[0]]]);
        pts.push([[wl.ax, wl.g[1]], [wl.ax, wl.by]]);
      } else {
        pts.push([[wl.ax, wl.ay], [wl.g[0], wl.ay]]);
        pts.push([[wl.g[1], wl.ay], [wl.bx, wl.by]]);
      }
      pts.forEach(function (sg) {
        var a = sg[0], b = sg[1];
        var q = [P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], wl.h), P(a[0], a[1], wl.h)];
        poly(q, 'rgba(214,236,232,.10)');
        poly(q, null, 'rgba(38,42,46,.30)', 1);
        line(P(a[0], a[1], wl.h), P(b[0], b[1], wl.h), 'rgba(35,39,44,.85)', 1.8);
        /* mullions */
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.round(len / 1.4));
        for (var i = 0; i <= steps; i++) {
          var t = i / steps, mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t;
          line(P(mx, my, 0), P(mx, my, wl.h), 'rgba(38,42,46,.16)', 1);
        }
      });
    });
  }

  /* ---------- static scene cache ---------- */
  var SC = document.createElement('canvas');
  var sctx = SC.getContext('2d');
  var sceneDirty = true;
  /* 정지 장면이 그려질 때의 카메라 — 화면 합성 직전에 현재 카메라와 비교해 어긋나면 다시 그린다 */
  var SC_VIEW = { panX: 0, panY: 0, zoom: 0, fx: 0, fy: 0, s: 0 };

  function drawScene() {
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    sctx.clearRect(0, 0, W, H);
    /* temporarily draw with sctx by swapping ctx */
    var real = ctx; ctx = sctx;
    drawBackdrop();
    drawFloor();
    drawWalls();
    drawPartitions();
    var list = PROPS.slice().sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
    list.forEach(function (p) { p.fn(); });
    drawLightShaft();
    ctx = real;
    SC_VIEW.panX = cam.panX; SC_VIEW.panY = cam.panY; SC_VIEW.zoom = cam.zoom;
    SC_VIEW.fx = cam.fx; SC_VIEW.fy = cam.fy; SC_VIEW.s = cam.s;
    sceneDirty = false;
  }
  function sceneStale() {
    return sceneDirty || SC_VIEW.panX !== cam.panX || SC_VIEW.panY !== cam.panY ||
      SC_VIEW.zoom !== cam.zoom || SC_VIEW.fx !== cam.fx || SC_VIEW.fy !== cam.fy || SC_VIEW.s !== cam.s;
  }

  function drawLightShaft() {
    var lg = ctx.createLinearGradient(P(17, 12, 8.2).x, P(17, 12, 8.2).y, P(17, 12, 0).x, P(17, 12, 0).y);
    lg.addColorStop(0, 'rgba(255,247,220,.26)'); lg.addColorStop(1, 'rgba(255,247,220,0)');
    poly([P(13.6, 9.6, 8.2), P(20.4, 9.6, 8.2), P(21.6, 15.8, 0), P(12.4, 15.8, 0)], lg);
  }

  /* ---------- dynamic: staff pins, user, labels ---------- */
  var LABELS = [];
  function labelFor(id, x, y, z, text, sub, color) {
    LABELS.push({ id: id, x: x, y: y, z: z, text: text, sub: sub, color: color });
  }
  function buildLabels() {
    LABELS = [];
    /* 방 라벨은 각 방 '안쪽'의 빈 바닥(가구·벽을 피한 자리)에 둔다.
       화면 좌표는 drawLabels 가 충돌을 피해 미세 보정한다. */
    /* 각 방 안쪽 모서리 중 직원 자리·가구와 겹치지 않는 빈 코너.
       (방이 화면에서 작아 라벨을 방 중앙에 두면 책상·직원 핀을 덮는다) */
    var LPOS = {
      principal: [8.45, 7.05],   /* 원장실: 앞 오른쪽 코너 */
      consult: [25.6, 7.0],      /* 접견실: 앞 왼쪽 코너 */
      analyze: [1.7, 19.1],      /* 분석실: 뒤 왼쪽 코너(모니터 뒤) */
      lounge: [32.2, 20.6],      /* 라운지: 뒤 오른쪽 코너(커피바·빈백과 겹치지 않는 바닥) */
      atrium: [11.55, 12.6]      /* 아트리움: 왼쪽(나무 앞) */
    };
    ROOMS.forEach(function (r) {
      var lp = LPOS[r.id] || [r.x + r.w / 2, r.y + r.d / 2];
      labelFor(r.id, lp[0], lp[1], 0.06, r.emoji + ' ' + r.name, r.en, r.color);
    });
    /* 부스 라벨은 부스 안쪽 바닥(유리 앞)에 작게 */
    BOOTHS.forEach(function (b) { labelFor(b.id, b.x + b.w / 2, b.y + b.d - 0.62, 0.06, '🎙️ 부스 ' + b.n, '', '#7B4A22'); });
  }

  var STAFF_POS = (typeof STAFF_HOME !== 'undefined' && STAFF_HOME) ? STAFF_HOME : {
    principal: [5.2, 4.4], scenario: [7.3, 23.0], tutor: [18.8, 16.9],
    analyst: [3.4, 20.0], phone: [30.8, 22.6], concierge: [29.2, 5.6]
  };
  var userPos = { x: 17.0, y: 2.6, z: 0, moving: false, path: [], t: 0, face: 1, bob: 0 };
  var hover = null;

  /* ============================================================
     이투니님(VIP 아바타) — 자율 산책 + 말풍선
     idle 일 때 아트리움 · 커피바 · 부스 앞 · 접견실 · 원장실을 A* 로 돈다
     ============================================================ */
  var userSay = { text: null, t: 0, dur: 4.6 };
  var vipAuto = { cool: 7.5, wait: 0, idx: 0, place: null };

  function uiBusy() {
    var r = document.getElementById('sheetRoot');
    return !!(r && r.classList && r.classList.contains('on'));
  }
  function vipSay(text, dur) {
    if (!text) return;
    userSay.text = text; userSay.dur = dur || 4.6; userSay.t = userSay.dur;
  }
  /* 사용자가 직접 방·부스·직원·바닥을 눌렀을 때는 잠시 자율 산책을 멈춘다 */
  function vipHold() {
    if (vipSocial.phase) endVipSocial(true);      /* 사용자가 직접 조작하면 합류 대화는 정리 */
    vipAuto.cool = Math.max(vipAuto.cool, 11 + Math.random() * 5);
    vipAuto.wait = 0;
  }
  function updateVipStroll(dt) {
    if (userSay.t > 0) userSay.t = Math.max(0, userSay.t - dt);
    if (vipSocial.phase) return;                             /* 직원과 합류 대화 중 */
    vipAuto.cool -= dt;
    if (userPos.moving && userPos.path.length) return;      /* 걷는 중 */
    if (uiBusy()) return;                                    /* 모달이 열려 있으면 쉼 */
    if (vipAuto.wait > 0) { vipAuto.wait -= dt; return; }    /* 도착 후 한숨 돌리기 */
    if (vipAuto.cool > 0) return;
    for (var tries = 0; tries < VIP_STROLL.length; tries++) {
      var s = VIP_STROLL[vipAuto.idx % VIP_STROLL.length];
      vipAuto.idx++;
      if (Math.hypot(s.spot[0] - userPos.x, s.spot[1] - userPos.y) < 1.7) continue;
      var line = s.say;
      var started = walkTo(s.spot[0], s.spot[1], function (ok) {
        if (!ok) return;
        vipAuto.place = s.place;
        vipSay(line);
        vipAuto.wait = 6.5 + Math.random() * 4.5;
      });
      if (started) { vipAuto.cool = 9 + Math.random() * 9; return; }
    }
    vipAuto.cool = 5;
  }

  /* ============================================================
     이투니님 자율 합류 대화 — 아트리움·커피바·라운지에서
     전담 직원 6인과 마주 보고 커피를 마시며 스몰토크를 주고받는다.
     ※ 실제 부스 학습·레벨 테스트 진행 상태는 건드리지 않는다(일상 교류 연출만).
     ============================================================ */
  var vipSocial = {
    cool: 7, phase: null, t: 0, cur: null, partner: null, line: -1, idx: 0,
    sip: 0, sipT: 3.0, coffee: 0, met: {}, want: null, wantT: 0
  };
  function vipPairFace() {
    var a = AGENT[vipSocial.partner]; if (!a) return;
    a.face = (((userPos.x - a.x) - (userPos.y - a.y)) >= 0) ? 1 : -1;
  }
  function vipAtSpot(sp) {
    return (!userPos.moving || !userPos.path || !userPos.path.length) &&
      Math.hypot(userPos.x - sp[0], userPos.y - sp[1]) < 0.5;
  }
  function endVipSocial(aborted) {
    var a = AGENT[vipSocial.partner];
    if (a) {
      a.social = false; a.say = null; a.sayT = 0;
      staffWalk(a, a.home[0], a.home[1], function (ag) { ag.place = null; });
    }
    vipSocial.phase = null; vipSocial.cur = null; vipSocial.partner = null;
    vipSocial.line = -1; vipSocial.coffee = 0; vipSocial.sip = 0;
    vipSocial.t = 0;
    vipSocial.cool = aborted ? 5 + Math.random() * 3 : 6 + Math.random() * 7;
    vipAuto.cool = Math.max(vipAuto.cool, 3);
    vipAuto.wait = 0;
  }
  /* 아직 만나지 않은 직원을 먼저 — 6인을 골고루 만난다 */
  function vipMeetOrder() {
    var order = VIP_SOCIAL.map(function (m, i) { return { m: m, i: i }; });
    order.sort(function (a, b) {
      var am = vipSocial.met[a.m.partner] ? 1 : 0, bm = vipSocial.met[b.m.partner] ? 1 : 0;
      if (am !== bm) return am - bm;
      var ad = (a.i - vipSocial.idx + VIP_SOCIAL.length) % VIP_SOCIAL.length;
      var bd = (b.i - vipSocial.idx + VIP_SOCIAL.length) % VIP_SOCIAL.length;
      return ad - bd;
    });
    return order;
  }
  /* 이투니님이 기다리는 직원은 다른 모임·작업·안내에 부르지 않는다.
     (예약은 대화가 시작될 때까지 유지 — 오피스 토의가 계속 채가면 6인을 다 만날 수 없다) */
  function vipReserving(id) {
    return !!(vipSocial.want === id && vipSocial.wantT > 0);
  }
  function startVipSocial() {
    if (ALL.phase) return false;
    var order = vipMeetOrder();
    /* 기다리는 직원이 정해지면 그 한 명만 부른다.
       다른 직원으로 대충 메우면 아직 만나지 못한 사람이 계속 뒤로 밀린다. */
    var pending = (vipSocial.want && vipSocial.wantT > 0) ? vipSocial.want : null;
    if (!pending) {
      pending = order[0].m.partner;
      vipSocial.want = pending; vipSocial.wantT = 26;
    }
    for (var tries = 0; tries < order.length; tries++) {
      var m = order[tries].m;
      if (m.partner !== pending) continue;
      var a = AGENT[m.partner];
      if (!a || a.group || a.guide || a.solo || a.social) continue;   /* 모임·안내·개인 작업 중이면 기다린다 */
      /* 자리로 돌아가는 중이어도 부를 수 있다(가던 길을 돌아 함께 커피) */
      if (!vipAtSpot(m.vipSpot) && !walkTo(m.vipSpot[0], m.vipSpot[1])) continue;
      if (Math.hypot(a.x - m.staffSpot[0], a.y - m.staffSpot[1]) > 0.5 &&
          !staffWalk(a, m.staffSpot[0], m.staffSpot[1])) {
        userPos.path = []; userPos.moving = false; userPos.cb = null;   /* 되돌리기 */
        continue;
      }
      a.social = true; a.say = null; a.sayT = 0; a.place = m.place;
      vipSocial.want = null; vipSocial.wantT = 0;
      vipSocial.met[m.partner] = 1;
      if (Object.keys(vipSocial.met).length >= STAFF.length) vipSocial.met = {};
      vipSocial.idx = (order[tries].i + 1) % VIP_SOCIAL.length;
      vipSocial.cur = m; vipSocial.partner = m.partner; vipSocial.phase = 'walk';
      vipSocial.t = 0; vipSocial.line = -1; vipSocial.sip = 0; vipSocial.sipT = 3.2;
      vipSocial.coffee = m.coffee ? 1 : 0;
      vipAuto.wait = 0; vipAuto.cool = Math.max(vipAuto.cool, 4);
      return true;
    }
    return false;
  }
  function updateVipSocial(dt) {
    var s = vipSocial;
    if (s.coffee && s.phase) {
      s.sipT -= dt;
      if (s.sipT <= 0) { s.sipT = 6 + Math.random() * 4; s.sip = 1.2; }
      if (s.sip > 0) s.sip = Math.max(0, s.sip - dt);
    }
    if (!s.phase) {
      if (s.wantT > 0) s.wantT -= dt;
      if (s.cool > 0) { s.cool -= dt; return; }
      if (uiBusy() || nudge.phase) return;                   /* 모달·상담 안내 중엔 시작 안 함 */
      if (userPos.moving && userPos.path.length) return;
      if (vipAuto.wait > 0) return;
      if (!startVipSocial()) s.cool = 3 + Math.random() * 2;
      return;
    }
    var m = s.cur, a = AGENT[s.partner];
    if (!m) { endVipSocial(true); return; }
    s.t += dt;
    if (s.phase === 'walk') {
      var vOk = vipAtSpot(m.vipSpot);
      var aOk = a && Math.hypot(a.x - m.staffSpot[0], a.y - m.staffSpot[1]) < 0.55 && !a.path.length;
      if ((vOk && aOk) || s.t > 24) {
        s.phase = 'chat'; s.t = 0; s.line = -1;
        if (a) a.place = m.place;
        vipPairFace();
        s.sip = m.coffee ? 1.0 : 0;
      }
      return;
    }
    if (s.phase === 'chat') {
      if (!a) { endVipSocial(true); return; }
      var per = 3.6, li = Math.floor(s.t / per);
      if (li !== s.line && li < m.lines.length) {
        s.line = li;
        var ln = m.lines[li];
        if (ln[0] === 'vip') {
          vipSay(ln[1], per + 0.9);
          if (m.coffee) s.sip = 1.1;
        } else {
          a.say = ln[1]; a.sayT = per + 0.7; a.sayDur = per + 0.7;
          pushLog({ id: ln[0], who: staffName(ln[0]), color: staffColor(ln[0]), text: ln[1], place: m.place, social: m.id });
        }
        vipPairFace();
      }
      if (s.t >= m.lines.length * per + 1.0) { s.phase = 'bye'; s.t = 0; }
      return;
    }
    if (s.phase === 'bye' && s.t > 0.9) endVipSocial(false);
  }

  /* ============================================================
     자율 이동 + 자유 토의 엔진
     직원은 홈 좌석 → (A* 경로) → 모임 자리 → 릴레이 말풍선 → 복귀
     ============================================================ */
  var AGENT = {}, TALK = { active: [], idx: 0, cool: 3.2 };
  var TALK_LOG = [];
  var BUBBLE_BOXES = [];
  var BUBBLE_LAST = {};

  /* ============================================================
     🏛️ 전체회의 — 6인 전담 스쿼드가 아트리움 중앙으로 A* 이동해 모여
     정해진 안건 순서로 릴레이 토론한 뒤, 리포트를 띄운다.
     ============================================================ */
  var ALL = { phase: null, t: 0, line: -1, lines: [], spots: [], speaker: null, text: '', place: '🏛️ 전체회의 · 아트리움', cool: 0 };
  var ALL_CENTER = [17.2, 13.4];

  function snapSpot(x, y) {
    var c = toCell(x, y);
    if (walkable(c.gx, c.gy)) return [x, y];
    for (var r = 1; r <= 4; r++) {
      for (var ox = -r; ox <= r; ox++) for (var oy = -r; oy <= r; oy++) {
        var nx = c.gx + ox, ny = c.gy + oy;
        if (walkable(nx, ny)) return [nx * GS + GS / 2, ny * GS + GS / 2];
      }
    }
    return [x, y];
  }
  function allHandsSpots() {
    var out = [];
    var n = STAFF.length || 6;
    for (var i = 0; i < n; i++) {
      var ang = -Math.PI / 2 + i * (Math.PI * 2 / n);
      var x = ALL_CENTER[0] + Math.cos(ang) * 2.35;
      var y = ALL_CENTER[1] + Math.sin(ang) * 2.05;
      out.push(snapSpot(x, y));
    }
    return out;
  }
  function faceCenter(ids, cx, cy) {
    ids.forEach(function (id) {
      var a = AGENT[id]; if (!a) return;
      a.face = ((cx - a.x) - (cy - a.y)) >= 0 ? 1 : -1;
    });
  }
  function allHandsStart(lines, opt) {
    opt = opt || {};
    /* 다른 토의·산책·안내·VIP 합류는 모두 정리하고 한자리에 모인다 */
    TALK.active.forEach(function (t) { t.phase = 'back'; t.t = 9; });
    TALK.active = [];
    Object.keys(AGENT).forEach(function (id) { releaseSolo(AGENT[id]); releaseGuide(AGENT[id]); });
    if (vipSocial.phase) endVipSocial(true);
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      a.group = null; a.social = false; a.say = null; a.sayT = 0; a.onArrive = null; a.path = [];
    });
    var spots = allHandsSpots();
    ALL = { phase: 'walk', t: 0, line: -1, lines: lines || [], spots: spots, speaker: null, text: '', place: '🏛️ 전체회의 · 아트리움', cool: 0 };
    STAFF.forEach(function (st, i) {
      var a = AGENT[st.id]; if (!a) return;
      var sp = spots[i] || ALL_CENTER;
      a.group = 'allhands'; a.solo = false; a.guide = false; a.place = ALL.place;
      staffWalk(a, sp[0], sp[1]);
    });
    /* 카메라를 회의장으로 */
    cam.fx = ALL_CENTER[0]; cam.fy = ALL_CENTER[1];
    cam.zoom = isMobile ? 2.2 : 1.5; cam.panX = 0; cam.panY = 0;
    applyCam(); rebuildHotspots(); sceneDirty = true;
    pushLog({ id: 'principal', who: '전체회의', color: '#8A5A2B', text: '전원 아트리움으로 모입니다. 오늘 안건 바로 시작하죠.', place: ALL.place });
    notifyAll('walk');
    return { phase: ALL.phase, spots: spots.length, lines: ALL.lines.length };
  }
  function allHandsStop() {
    if (!ALL.phase) return { stopped: false };
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      a.group = null; a.say = null; a.sayT = 0;
      staffWalk(a, a.home[0], a.home[1], function (ag) { ag.place = null; });
    });
    ALL.phase = null; ALL.t = 0;
    notifyAll('stopped');
    return { stopped: true };
  }
  function notifyAll(phase, extra) {
    var info = { phase: phase, line: ALL.line, total: ALL.lines.length, speaker: ALL.speaker, text: ALL.text, place: ALL.place };
    if (extra) Object.keys(extra).forEach(function (k) { info[k] = extra[k]; });
    if (typeof TVE.onAllHands === 'function') { try { TVE.onAllHands(info); } catch (e) { } }
  }
  function updateAllHands(dt) {
    if (!ALL.phase) return;
    ALL.t += dt;
    if (ALL.phase === 'walk') {
      var arrived = true;
      STAFF.forEach(function (st, i) {
        var a = AGENT[st.id]; if (!a) return;
        var sp = ALL.spots[i] || ALL_CENTER;
        if (a.path.length || Math.hypot(a.x - sp[0], a.y - sp[1]) > 0.6) arrived = false;
      });
      if (arrived || ALL.t > 18) {
        ALL.phase = 'talk'; ALL.t = 0; ALL.line = -1;
        faceCenter(STAFF.map(function (s) { return s.id; }), ALL_CENTER[0], ALL_CENTER[1]);
        notifyAll('talk');
      }
      return;
    }
    if (ALL.phase === 'talk') {
      var per = 2.9;
      var li = Math.floor(ALL.t / per);
      if (li !== ALL.line && li < ALL.lines.length) {
        ALL.line = li;
        var ln = ALL.lines[li];
        var a = AGENT[ln[0]];
        if (a) { a.say = ln[1]; a.sayT = per + 0.6; a.sayDur = per + 0.6; }
        ALL.speaker = ln[0]; ALL.text = ln[1];
        pushLog({ id: ln[0], who: staffName(ln[0]), color: staffColor(ln[0]), text: ln[1], place: ALL.place, allhands: true });
        notifyAll('talk');
      }
      if (ALL.t >= ALL.lines.length * per + 1.2) { ALL.phase = 'done'; ALL.t = 0; notifyAll('done'); }
      return;
    }
    if (ALL.phase === 'done' && ALL.t > 1.1) {
      STAFF.forEach(function (st) {
        var a = AGENT[st.id]; if (!a) return;
        a.group = null; a.say = null; a.sayT = 0;
        staffWalk(a, a.home[0], a.home[1], function (ag) { ag.place = null; });
      });
      ALL.phase = null; ALL.t = 0; ALL.cool = 16;
      notifyAll('return');
    }
    if (ALL.cool > 0) ALL.cool = Math.max(0, ALL.cool - dt);
  }
  function drawAllHandsRing() {
    if (!ALL.phase) return;
    var p = P(ALL_CENTER[0], ALL_CENTER[1], 0.02);
    var rx = 2.75 * TW * cam.s, ry = 2.75 * TW * cam.s * 0.5;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(242,180,92,.13)'; ctx.fill();
    ctx.setLineDash([7 * cam.s, 6 * cam.s]);
    ctx.lineWidth = Math.max(1.4, 2.2 * cam.s); ctx.strokeStyle = 'rgba(222,138,43,.75)'; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function staffName(id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i].name || STAFF[i].en; return id; }
  function staffColor(id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i].color; return '#8A5A2B'; }

  function initAgents() {
    AGENT = {};
    STAFF.forEach(function (st) {
      var h = (STAFF_HOME && STAFF_HOME[st.id]) || STAFF_POS[st.id] || [FLOOR.w / 2, FLOOR.d / 2];
      AGENT[st.id] = {
        id: st.id, x: h[0], y: h[1], home: [h[0], h[1]], path: [], walking: false,
        speed: 2.0 + Math.random() * 0.55, bob: Math.random() * 6.283, face: 1,
        group: null, solo: false, soloT: 0, soloCool: 5 + Math.random() * 16,
        place: null, say: null, sayT: 0, sayDur: 3, onArrive: null, guide: false, social: false
      };
    });
  }
  function staffPos(id) {
    var a = AGENT[id];
    return a ? [a.x, a.y] : (STAFF_POS[id] || null);
  }

  function stepAgent(a, dt) {
    if (!a.path.length) return false;
    var tgt = a.path[0], dx = tgt.x - a.x, dy = tgt.y - a.y;
    var d = Math.hypot(dx, dy), sp = a.speed * dt;
    a.bob += dt * 9.5;
    if (d <= sp) {
      a.x = tgt.x; a.y = tgt.y; a.path.shift();
      if (!a.path.length) {
        a.walking = false; a.bob = 0;
        if (a.onArrive) { var cb = a.onArrive; a.onArrive = null; cb(a); }
      }
    } else {
      a.x += dx / d * sp; a.y += dy / d * sp;
      a.face = (dx - dy) >= 0 ? 1 : -1;
    }
    return true;
  }
  function staffWalk(a, tx, ty, cb) {
    if (!a) return false;
    var path = findPath(a.x, a.y, tx, ty);
    if (!path || !path.length) { if (cb) cb(a); return false; }
    a.path = path; a.walking = true; a.onArrive = cb || null;
    return true;
  }
  function talkSpot(g, i) { return g.spots[Math.min(i, g.spots.length - 1)]; }
  function faceSet(g) {
    var cx = 0, cy = 0, n = 0;
    g.ids.forEach(function (id) { var a = AGENT[id]; if (a) { cx += a.x; cy += a.y; n++; } });
    if (!n) return;
    cx /= n; cy /= n;
    g.ids.forEach(function (id) {
      var a = AGENT[id]; if (!a) return;
      a.face = ((cx - a.x) - (cy - a.y)) >= 0 ? 1 : -1;
    });
  }

  function pushLog(e) {
    TALK_LOG.push(e);
    if (TALK_LOG.length > 40) TALK_LOG.shift();
    if (typeof TVE.onLog === 'function') { try { TVE.onLog(e); } catch (err) { } }
  }
  function sayLine(t, line) {
    if (!line) return;
    var a = AGENT[line[0]]; if (!a) return;
    t.speaker = line[0]; t.text = line[1];
    a.say = line[1]; a.sayT = 3.0; a.sayDur = 3.0;
    pushLog({ id: line[0], who: staffName(line[0]), color: staffColor(line[0]), text: line[1], place: t.g.place });
  }

  function launchTalk(g) {
    var t = { g: g, phase: 'walk', t: 0, dur: Math.max(9, g.lines.length * 3.0 + 1.8), line: -1, speaker: null, text: '' };
    g.ids.forEach(function (id, i) {
      var a = AGENT[id]; if (!a) return;
      releaseSolo(a); releaseGuide(a);
      a.group = g.id; a.say = null; a.sayT = 0; a.place = g.place;
      var sp = talkSpot(g, i);
      staffWalk(a, sp[0], sp[1]);
    });
    TALK.active.push(t);
  }
  function tryStartTalk() {
    if (ALL.phase || ALL.cool > 0) { TALK.cool = 2.0; return; }
    if (TALK.active.length >= 2) { TALK.cool = 1.0; return; }
    for (var tries = 0; tries < TALK_GROUPS.length; tries++) {
      var g = TALK_GROUPS[(TALK.idx + tries) % TALK_GROUPS.length];
      var ok = true;
      g.ids.forEach(function (id) {
        var a = AGENT[id];
        if (!a || a.group || a.guide || a.social || vipReserving(id)) ok = false;
      });
      if (!ok) continue;
      var clash = false;
      TALK.active.forEach(function (t2) {
        var p0 = talkSpot(t2.g, 0), p1 = talkSpot(g, 0);
        if (Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < 4.2) clash = true;
      });
      if (clash) continue;
      TALK.idx = (TALK.idx + tries + 1) % TALK_GROUPS.length;
      launchTalk(g);
      TALK.cool = 3.2 + Math.random() * 3.4;
      return;
    }
    TALK.cool = 1.6;
  }
  function updateTalks(dt) {
    for (var i = TALK.active.length - 1; i >= 0; i--) {
      var t = TALK.active[i], g = t.g;
      t.t += dt;
      if (t.phase === 'walk') {
        var arrived = true;
        g.ids.forEach(function (id, k) {
          var a = AGENT[id]; if (!a) return;
          var sp = talkSpot(g, k);
          if (a.path.length || Math.hypot(a.x - sp[0], a.y - sp[1]) > 0.55) arrived = false;
        });
        if (arrived || t.t > 15) { t.phase = 'talk'; t.t = 0; t.line = -1; faceSet(g); }
      } else if (t.phase === 'talk') {
        var li = Math.floor(t.t / 3.0);
        if (li !== t.line && li < g.lines.length) { t.line = li; sayLine(t, g.lines[li]); }
        if (t.t >= t.dur) {
          t.phase = 'back'; t.t = 0;
          /* 원장이 낀 토의(원장실·아트리움) 또는 분석실 토의가 끝나면 커리큘럼 제안 이벤트 */
          var relevant = g.ids.indexOf('principal') >= 0 ||
            (g.ids.indexOf('analyst') >= 0 && g.ids.indexOf('concierge') >= 0);
          if (relevant && typeof TVE.onProposal === 'function') {
            try { TVE.onProposal({ group: g.id, place: g.place }); } catch (err) { }
          }
          g.ids.forEach(function (id) {
            var a = AGENT[id]; if (!a) return;
            a.group = null; a.say = null; a.sayT = 0;
            var h = a.home;
            staffWalk(a, h[0], h[1], function (ag) { ag.place = null; });
          });
        }
      } else if (t.t > 9) {
        TALK.active.splice(i, 1);
        TALK.cool = Math.min(TALK.cool, 1.0 + Math.random() * 3.0);
      }
    }
    TALK.cool -= dt;
    if (TALK.cool <= 0) tryStartTalk();
  }
  function updateSolo(dt) {
    if (ALL.phase) return;
    SOLO_TRIPS.forEach(function (s) {
      var a = AGENT[s.id]; if (!a || a.group || a.guide || a.social || vipReserving(s.id)) return;
      if (a.solo) {
        if (!a.path.length) {
          a.soloT += dt;
          if (a.soloT > (s.dur || 9)) { a.solo = false; a.place = null; staffWalk(a, a.home[0], a.home[1]); }
        }
        return;
      }
      a.soloCool -= dt;
      if (a.soloCool > 0 || a.path.length) return;
      a.solo = true; a.soloT = 0; a.place = s.place; a.soloCool = 32 + Math.random() * 34;
      staffWalk(a, s.spot[0], s.spot[1], function (ag) { ag.say = s.say; ag.sayT = 4.6; ag.sayDur = 4.6; });
    });
  }
  function releaseSolo(a) {
    if (!a) return;
    if (a.solo) { a.solo = false; a.place = null; a.path = []; a.walking = false; a.onArrive = null; }
  }

  /* ---------- 이서연 실장: 이투니님 옆으로 걸어와 학습 순서 안내 ---------- */
  var nudge = { cool: 16, phase: null, t: 0, lineIdx: -1 };
  var GUIDE_OFFSETS = [[1.6, 0.9], [-1.6, 0.9], [1.6, -0.9], [-1.6, -0.9], [0.2, 1.8], [0.2, -1.8]];
  var guideOff = 0;
  function nearSpotFor(x, y) {
    for (var i = 0; i < GUIDE_OFFSETS.length; i++) {
      var o = GUIDE_OFFSETS[(guideOff + i) % GUIDE_OFFSETS.length];
      var tx = x + o[0], ty = y + o[1];
      if (tx < 0.7 || ty < 0.7 || tx > FLOOR.w - 0.7 || ty > FLOOR.d - 0.7) continue;
      var c = toCell(tx, ty);
      if (walkable(c.gx, c.gy)) { guideOff = (guideOff + i + 1) % GUIDE_OFFSETS.length; return [tx, ty]; }
    }
    return null;
  }
  function releaseGuide(a) {
    if (!a) return;
    if (a.guide) { a.guide = false; }
    if (nudge.phase) { nudge.phase = null; nudge.cool = 22 + Math.random() * 14; }
  }
  function updateGuideNudge(dt) {
    var a = AGENT['concierge']; if (!a) return;
    if (ALL.phase) return;
    if (nudge.phase === 'go') {
      if (!a.path.length) { nudge.phase = 'talk'; nudge.t = 5.8; }
      return;
    }
    if (nudge.phase === 'talk') {
      nudge.t -= dt;
      if (nudge.t <= 0) {
        nudge.phase = null; a.guide = false;
        staffWalk(a, a.home[0], a.home[1], function (ag) { ag.place = null; });
        nudge.cool = 50 + Math.random() * 30;
      }
      return;
    }
    nudge.cool -= dt;
    if (nudge.cool > 0 || uiBusy() || vipSocial.phase || vipReserving('concierge')) return;
    if (a.group || a.solo || a.social || a.path.length || a.sayT > 0) return;
    if (userPos.moving && userPos.path.length) return;
    var sp = nearSpotFor(userPos.x, userPos.y);
    if (!sp) { nudge.cool = 6; return; }
    nudge.lineIdx = (nudge.lineIdx + 1) % GUIDE_NUDGES.length;
    var line = GUIDE_NUDGES[nudge.lineIdx];
    a.guide = true; nudge.phase = 'go'; a.place = '이투니님 옆';
    var ok = staffWalk(a, sp[0], sp[1], function (ag) { ag.say = line; ag.sayT = 5.8; ag.sayDur = 5.8; });
    if (!ok || !a.path.length) { a.guide = false; nudge.phase = null; nudge.cool = 10; }
  }
  function updateStaff(dt) {
    var moved = false;
    Object.keys(AGENT).forEach(function (id) {
      var a = AGENT[id];
      if (stepAgent(a, dt)) moved = true;
      if (a.sayT > 0) a.sayT = Math.max(0, a.sayT - dt);
    });
    updateTalks(dt);
    updateAllHands(dt);
    updateSolo(dt);
    updateGuideNudge(dt);
    if (moved) rebuildHotspots();
  }

  /* ---------- pin geometry (직원·이투니 공용) ---------- */
  function pinGeom(x, y) {
    var p = P(x, y, 0);
    var s = cam.s;
    var baseR = Math.min(22, Math.max(13, 28 * s));
    var topY = p.y - 2.3 * ZH * s - baseR * 0.4;
    return { p: p, s: s, r: baseR, topY: topY };
  }
  function pinBoxAt(x, y, pad) {
    var g = pinGeom(x, y);
    var m = pad == null ? 3 : pad;
    return { x: g.p.x - g.r - m, y: g.topY - g.r - m, w: (g.r + m) * 2, h: (g.r + m) * 2 + 28 };
  }
  /* 초상화 원(얼굴)만 감싸는 상자 — 이름표보다 훨씬 강하게 피한다 */
  function pinCoreAt(x, y) {
    var g = pinGeom(x, y), m = 9;      /* 얼굴 둘레 여유 */
    return { x: g.p.x - g.r - m, y: g.topY - g.r - m, w: (g.r + m) * 2, h: (g.r + m) * 2 };
  }
  function overlapArea(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return (w > 0 && h > 0) ? w * h : 0;
  }

  /* ---------- HUD(캔버스 위 DOM) 영역 — 말풍선·라벨이 덮지 않도록 ---------- */
  var HUD_RECTS = [], hudTick = 0;
  var HUD_IDS = ['proposalBadge', 'viewCtl', 'talkWrap', 'boothStrip', 'mQuick', 'streakHud'];
  function measureHud() {
    var out = [];
    var cr = cvs.getBoundingClientRect();
    if (!cr.width || !cr.height) { HUD_RECTS = out; return; }
    HUD_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var st = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return;
      var r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      var x = r.left - cr.left, y = r.top - cr.top;
      if (x > W || y > H || x + r.width < 0 || y + r.height < 0) return;
      out.push({ x: x - 4, y: y - 4, w: r.width + 8, h: r.height + 8, hud: id });
    });
    HUD_RECTS = out;
  }
  function hudRects() { return HUD_RECTS; }

  /* ---------- 커피 컵(합류 대화용 모션) ---------- */
  function drawCoffeeCup(hx, hy, s, sip) {
    var k = Math.max(0.72, Math.min(1.3, (s || 0.6) / 0.6));
    var lift = sip > 0 ? Math.sin(Math.min(1, sip) * Math.PI) : 0;
    var cx = hx, cy = hy - lift * 10 * k;
    var w = 9 * k, h = 12 * k;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - w * .5, cy - h * .5);
    ctx.lineTo(cx + w * .5, cy - h * .5);
    ctx.lineTo(cx + w * .36, cy + h * .5);
    ctx.lineTo(cx - w * .36, cy + h * .5);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF8'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,.38)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - w * .47, cy - h * .08);
    ctx.lineTo(cx + w * .47, cy - h * .08);
    ctx.lineTo(cx + w * .4, cy + h * .3);
    ctx.lineTo(cx - w * .4, cy + h * .3);
    ctx.closePath();
    ctx.fillStyle = '#B07A46'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy - h * .52, w * .54, h * .12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#F1E6D4'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,.3)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + w * .08, cy - h * .58); ctx.lineTo(cx + w * .24, cy - h * 1.02);
    ctx.strokeStyle = '#3E7A52'; ctx.lineWidth = Math.max(1.2, 1.6 * k); ctx.lineCap = 'round'; ctx.stroke();
    if (lift < 0.15) {
      var tt = (TVE._frames || 0) * 0.06;
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, 1.1 * k); ctx.lineCap = 'round';
      for (var i = -1; i <= 1; i++) {
        var sx = cx + i * w * .28, wob = Math.sin(tt + i) * 1.6 * k;
        ctx.beginPath();
        ctx.moveTo(sx, cy - h * .66);
        ctx.quadraticCurveTo(sx + wob, cy - h * .96, sx, cy - h * 1.26);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStaffPin(st) {
    var pos = staffPos(st.id); if (!pos) return;
    var ag = AGENT[st.id] || { bob: 0, path: [], face: 1 };
    var p = P(pos[0], pos[1], 0);
    var s = cam.s;
    var baseR = Math.min(22, Math.max(13, 28 * s));
    var walking = !!(ag.path && ag.path.length);
    var step = walking ? Math.sin(ag.bob) : 0;
    var bobY = walking ? Math.abs(step) * 2.8 * s : Math.sin(ag.bob * 0.45) * 0.9 * s;
    var topY = p.y - 2.3 * ZH * s - baseR * 0.4 - bobY;
    /* shadow */
    ctx.save(); ctx.globalAlpha = .16;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, baseR * .52, baseR * .26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2B1B0E'; ctx.filter = 'blur(2px)'; ctx.fill(); ctx.filter = 'none'; ctx.restore();
    /* 다리 (걸을 때만 보이는 짧은 스텝) */
    if (walking) {
      var legH = 8.5 * s, sw = step * 3.2 * s;
      ctx.strokeStyle = '#3B4046'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - 2.1 * s, p.y - legH); ctx.lineTo(p.x - 2.1 * s + sw, p.y - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + 2.1 * s, p.y - legH); ctx.lineTo(p.x + 2.1 * s - sw, p.y - 1); ctx.stroke();
    }
    /* stem */
    ctx.beginPath(); ctx.moveTo(p.x, p.y - (walking ? 8 * s : 2)); ctx.lineTo(p.x, topY + baseR * .8);
    ctx.strokeStyle = 'rgba(40,30,20,.30)'; ctx.lineWidth = 1.4; ctx.stroke();
    /* ring */
    ctx.beginPath(); ctx.arc(p.x, topY, baseR + 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8'; ctx.shadowColor = 'rgba(50,30,10,.28)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.beginPath(); ctx.arc(p.x, topY, baseR + 2.6, 0, Math.PI * 2);
    ctx.strokeStyle = st.color; ctx.lineWidth = hover === st.id ? 3 : 2; ctx.stroke();
    /* portrait — 걸음에 맞춰 아주 살짝 기운다 */
    var img = PORTRAIT_IMGS[st.photo];
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, topY, baseR, 0, Math.PI * 2); ctx.clip();
    ctx.translate(p.x, topY); ctx.rotate(walking ? step * 0.045 * (ag.face || 1) : 0);
    if (img && img.complete && img.naturalWidth) {
      var sc = Math.max((baseR * 2) / img.naturalWidth, (baseR * 2) / img.naturalHeight) * 1.16;
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.drawImage(img, -dw / 2, -dh / 2 - dh * 0.02, dw, dh);
    } else { ctx.fillStyle = '#EADFCB'; ctx.fillRect(-baseR, -baseR, baseR * 2, baseR * 2); }
    ctx.restore();
    /* role dot */
    ctx.beginPath(); ctx.arc(p.x + baseR * .72, topY + baseR * .66, Math.max(4, baseR * .2), 0, Math.PI * 2);
    ctx.fillStyle = st.color; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    /* 합류 대화 중 커피를 들고 있으면 종이컵 모션 */
    if (ag.social && vipSocial.coffee && vipSocial.partner === st.id && vipSocial.phase === 'chat') {
      drawCoffeeCup(p.x + baseR * 1.02, topY + baseR * .58, s, 0);
    }
    /* name tag */
    var fs = Math.max(9, Math.min(12.5, 11 * s / .55));
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
    var txt = st.name;
    var tw = ctx.measureText(txt).width;
    var padX = 7, th = fs + 8;
    var tagY = topY + baseR + 6;
    ctx.beginPath();
    roundRect(p.x - tw / 2 - padX, tagY, tw + padX * 2, th, th / 2);
    ctx.fillStyle = hover === st.id ? st.color : 'rgba(255,253,248,.94)';
    ctx.fill();
    ctx.strokeStyle = hover === st.id ? st.color : 'rgba(120,90,55,.18)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = hover === st.id ? '#FFF8EA' : '#3D2E20';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, p.x, tagY + th / 2 + .5);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawUser() {
    /* 이투니님 = 직원과 같은 원형 포트레이트 핀 + VIP 골드 링 · 왕관 · 이름표 */
    var g = pinGeom(userPos.x, userPos.y);
    var p = g.p, s = g.s;
    var baseR = Math.max(15.5, g.r + 1.5);          /* VIP 핀은 직원보다 살짝 크게 */
    var walking = !!(userPos.moving && userPos.path && userPos.path.length);
    var step = walking ? Math.sin(userPos.bob) : 0;
    var bobY = walking ? Math.abs(step) * 2.6 * s : Math.sin(userPos.bob * 0.45) * 0.9 * s;
    var topY = g.topY - bobY;
    var hot = hover === 'user';
    /* shadow */
    ctx.save(); ctx.globalAlpha = .18;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, baseR * .6, baseR * .28, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2B1B0E'; ctx.filter = 'blur(2.5px)'; ctx.fill(); ctx.filter = 'none'; ctx.restore();
    /* legs — 걸을 때만 */
    if (walking) {
      var legH = 9 * s, sw = step * 3.2 * s;
      ctx.strokeStyle = '#2E3440'; ctx.lineWidth = Math.max(1.5, 2.4 * s); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - 2.2 * s, p.y - legH); ctx.lineTo(p.x - 2.2 * s + sw, p.y - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + 2.2 * s, p.y - legH); ctx.lineTo(p.x + 2.2 * s - sw, p.y - 1); ctx.stroke();
    }
    /* stem */
    ctx.beginPath(); ctx.moveTo(p.x, p.y - (walking ? 8 * s : 2)); ctx.lineTo(p.x, topY + baseR * .82);
    ctx.strokeStyle = 'rgba(150,100,40,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    /* VIP 바닥 링 */
    ctx.beginPath(); ctx.ellipse(p.x, p.y, baseR * 1.12, 4.2 * s + 1.4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(222,138,43,.85)'; ctx.lineWidth = 1.7; ctx.stroke();
    /* gold halo */
    var halo = ctx.createRadialGradient(p.x, topY, baseR * .7, p.x, topY, baseR + 13);
    halo.addColorStop(0, 'rgba(255,205,120,.34)'); halo.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.beginPath(); ctx.arc(p.x, topY, baseR + 13, 0, Math.PI * 2); ctx.fillStyle = halo; ctx.fill();
    /* white disc */
    ctx.beginPath(); ctx.arc(p.x, topY, baseR + 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8'; ctx.shadowColor = 'rgba(90,55,10,.34)'; ctx.shadowBlur = 13; ctx.shadowOffsetY = 4; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    /* gold ring */
    var rg = ctx.createLinearGradient(p.x - baseR, topY - baseR, p.x + baseR, topY + baseR);
    rg.addColorStop(0, '#FFE1A8'); rg.addColorStop(.45, '#E9AE55'); rg.addColorStop(1, '#B57A22');
    ctx.beginPath(); ctx.arc(p.x, topY, baseR + 3.2, 0, Math.PI * 2);
    ctx.strokeStyle = rg; ctx.lineWidth = hot ? 4 : 3; ctx.stroke();
    /* portrait */
    var img = PORTRAIT_IMGS.vip;
    ctx.save(); ctx.beginPath(); ctx.arc(p.x, topY, baseR, 0, Math.PI * 2); ctx.clip();
    if (img && img.complete && img.naturalWidth) {
      var sc = Math.max((baseR * 2) / img.naturalWidth, (baseR * 2) / img.naturalHeight) * 1.1;
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.drawImage(img, p.x - dw / 2, topY - dh / 2 - dh * 0.012, dw, dh);
    } else { ctx.fillStyle = '#EADFCB'; ctx.fillRect(p.x - baseR, topY - baseR, baseR * 2, baseR * 2); }
    ctx.restore();
    /* crown badge */
    var bx = p.x + baseR * .70, by = topY - baseR * .76;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(6.5, baseR * .40), 0, Math.PI * 2);
    ctx.fillStyle = '#FFF6E2'; ctx.fill();
    ctx.strokeStyle = '#D79A3E'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = '900 ' + Math.max(7.5, baseR * .46).toFixed(1) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👑', bx, by + .5);
    /* 커피바·라운지 합류 대화 — 이투니님도 커피 한 잔(가끔 한 모금) */
    if (vipSocial.coffee && vipSocial.phase === 'chat') {
      drawCoffeeCup(p.x + baseR * 1.05, topY + baseR * .55, s, vipSocial.sip);
    }
    /* name tag */
    var fs = Math.max(9, Math.min(12.5, 11.4 * s / .55));
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
    var txt = '이투니님';
    var tw = ctx.measureText(txt).width;
    var padX = 9, th = fs + 9;
    var tagY = topY + baseR + 7;
    ctx.beginPath(); roundRect(p.x - tw / 2 - padX, tagY, tw + padX * 2, th, th / 2);
    ctx.fillStyle = hot ? '#2C2013' : 'rgba(38,28,16,.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,180,92,.9)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#FFD79B'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, p.x, tagY + th / 2 + .5);
  }

  /* ---------- 말풍선 (토의 릴레이 · 혼잣말) ---------- */
  function wrapBubble(text, maxW, font) {
    ctx.font = font;
    var words = String(text).split(/\s+/), rows = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var cand = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(cand).width > maxW && cur) {
        rows.push(cur);
        cur = words[i];
        if (rows.length === 2) {
          var rest = words.slice(i).join(' ');
          while (rest.length > 1 && ctx.measureText(rest + '…').width > maxW) rest = rest.slice(0, -1);
          rows.push(rest.replace(/[\s,·]$/, '') + '…');
          return rows;
        }
      } else cur = cand;
    }
    if (cur) rows.push(cur);
    return rows;
  }

  function drawBubbles() {
    BUBBLE_BOXES = [];
    var soft = [], hard = [];
    LABEL_BOXES.forEach(function (b) { soft.push({ x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 8 }); });
    var pins = [];
    /* 핀: 얼굴(초상화)은 최우선 회피, 이름표는 약하게만 피한다 */
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      var fb = pinBoxAt(a.x, a.y, 8), cb = pinCoreAt(a.x, a.y);
      pins.push({ id: st.id, b: fb, c: cb });
    });
    /* 이투니님 핀 · HUD(배지·토크피드·뷰컨트롤)는 말풍선이 덮지 않도록 강하게 피한다 */
    var userPin = pinBoxAt(userPos.x, userPos.y, 8);
    var userCore = pinCoreAt(userPos.x, userPos.y);
    hudRects().forEach(function (r) { hard.push({ x: r.x, y: r.y, w: r.w, h: r.h, pen: 3400 }); });

    var list = [];
    if (ALL.phase && ALL.speaker) {
      var am = AGENT[ALL.speaker];
      if (am && am.say && am.sayT > 0) list.push({ a: am, text: am.say, who: staffName(ALL.speaker), color: staffColor(ALL.speaker), pri: 3 });
    }
    TALK.active.forEach(function (t) {
      if (t.phase !== 'talk' || !t.speaker) return;
      var a = AGENT[t.speaker];
      if (a && a.say && a.sayT > 0) list.push({ a: a, text: a.say, who: staffName(t.speaker), color: staffColor(t.speaker), pri: 2 });
    });
    Object.keys(AGENT).forEach(function (id) {
      var a = AGENT[id];
      if (a.group || !a.say || a.sayT <= 0) return;
      list.push({ a: a, text: a.say, who: staffName(id), color: staffColor(id), pri: 1 });
    });
    /* 이투니님 혼잣말(VIP 말풍선) — 1개만, 가장 높은 우선순위 */
    if (userSay.t > 0 && userSay.text) {
      list.push({
        a: { id: 'vip', x: userPos.x, y: userPos.y, say: userSay.text, sayT: userSay.t, sayDur: userSay.dur },
        text: userSay.text, who: '이투니님', color: '#B0791F', pri: 3, self: 'vip'
      });
    }
    list.sort(function (p, q) { return q.pri - p.pri; });
    /* 좁은 화면에서는 말풍선을 한 번에 2개까지만 — 겹침보다 읽힘이 우선 */
    if (isMobile && list.length > 2) list = list.slice(0, 2);
    list.forEach(function (it) {
      var hb = [];
      pins.forEach(function (pb) {
        if (pb.id === it.a.id) return;                    /* 자기 얼굴은 따로 처리 */
        hb.push({ x: pb.b.x, y: pb.b.y, w: pb.b.w, h: pb.b.h, pen: 900 });
        hb.push({ x: pb.c.x, y: pb.c.y, w: pb.c.w, h: pb.c.h, pen: 3200 });
      });
      /* 발화자 자기 핀도 얼굴은 피한다(이름표는 약하게) — 말풍선은 핀 바로 위에 앉는다 */
      var selfB = pinBoxAt(it.a.x, it.a.y, 8), selfC = pinCoreAt(it.a.x, it.a.y);
      hb.push({ x: selfB.x, y: selfB.y, w: selfB.w, h: selfB.h, pen: 700 });
      hb.push({ x: selfC.x, y: selfC.y, w: selfC.w, h: selfC.h, pen: 3200 });
      var hardBoxes = hard.concat(hb);
      if (it.self !== 'vip') {
        hardBoxes.push({ x: userPin.x, y: userPin.y, w: userPin.w, h: userPin.h, pen: 900 });
        hardBoxes.push({ x: userCore.x, y: userCore.y, w: userCore.w, h: userCore.h, pen: 3200 });
      }
      drawOneBubble(it, hardBoxes, soft);
    });
  }

  function drawOneBubble(item, hard, soft) {
    var a = item.a, s = cam.s;
    var g = pinGeom(a.x, a.y);
    var p = g.p, baseR = g.r;
    var pinTop = g.topY - baseR;                 /* 핀 원의 맨 위 */
    /* 화면 밖 캐릭터의 말풍선은 가장자리로 끌어오지 않고 그리지 않는다 */
    if (p.x < -40 || p.x > W + 40 || p.y < -30 || p.y > H + 40) return;
    var maxW = isMobile ? Math.min(164, W * 0.58) : Math.min(238, W * 0.42);
    var fs = Math.max(10.4, Math.min(12.4, 11.4 * s / 0.55));
    var font = '800 ' + fs.toFixed(1) + 'px ' + FONT;
    var rows = wrapBubble(item.text, maxW, font);
    var lh = fs * 1.44;
    var nameFs = Math.max(8.6, fs * 0.8);
    ctx.font = font;
    var tw = 0;
    rows.forEach(function (r) { tw = Math.max(tw, ctx.measureText(r).width); });
    ctx.font = '900 ' + nameFs.toFixed(1) + 'px ' + FONT;
    tw = Math.max(tw, ctx.measureText(item.who).width + 6);
    var padX = 11, padT = 7, padB = 9, gapN = 4;
    var w = Math.min(maxW + padX * 2, tw + padX * 2);
    var h = padT + nameFs + gapN + rows.length * lh + padB;
    var alpha = Math.max(0, Math.min(1, Math.min((a.sayDur - a.sayT) * 4, a.sayT * 2.6)));
    if (alpha <= 0.02) return;

    /* 후보: ① 캐릭터 바로 위 ② 위로 여러 칸 ③ 좌우 기둥 ④ 발밑 */
    var gap = 11, above = pinTop - h - gap;
    var cands = [];
    for (var lv0 = 0; lv0 < (isMobile ? 5 : 3); lv0++) {
      [-0.62, -0.32, 0, 0.32, 0.62].forEach(function (kx) {
        cands.push({ x: p.x + kx * w - w / 2, y: above - lv0 * (h + 8) });
      });
    }
    [-1, 1].forEach(function (side) {
      for (var lv1 = 0; lv1 < 3; lv1++) {
        cands.push({ x: p.x + side * (baseR + 12) + (side < 0 ? -w : 0), y: pinTop - h * 0.62 - lv1 * (h + 8) });
      }
    });
    [1, 2, 3, 4, 5].forEach(function (lv) {
      var yy = above - lv * (h + 9);
      [-0.95, -0.5, 0, 0.5, 0.95].forEach(function (kx) { cands.push({ x: p.x + kx * w - w / 2, y: yy }); });
    });
    cands.push({ x: p.x - w / 2, y: p.y - h - 18 });
    cands.push({ x: p.x - w / 2, y: p.y + 16 });

    var best = null, bestSc = 1e9, bestFree = null, bestFreeSc = 1e9, bestClean = null, bestCleanSc = 1e9;
    for (var ci = 0; ci < cands.length; ci++) {
      var rect = {
        x: Math.max(6, Math.min(W - w - 6, cands[ci].x)),
        y: Math.max(6, Math.min(H - h - 6, cands[ci].y)),
        w: w, h: h
      };
      var sc = Math.abs((rect.x + w / 2) - p.x) * 0.12 + Math.abs((rect.y + h) - (pinTop - gap)) * 0.85;
      var faceHit = false, labelHit = false, bubbleHit = false;
      for (var i2 = 0; i2 < hard.length; i2++) {
        var oa = overlapArea(rect, hard[i2]);
        if (oa) { var pen = hard[i2].pen || 1700; sc += pen + oa * 1.1; if (pen >= 3000) faceHit = true; }
      }
      for (var j2 = 0; j2 < soft.length; j2++) { var sa = overlapArea(rect, soft[j2]); if (sa) { sc += 900 + sa * 0.6; labelHit = true; } }
      for (var m2 = 0; m2 < BUBBLE_BOXES.length; m2++) { var ba = overlapArea(rect, BUBBLE_BOXES[m2]); if (ba) { sc += 1300 + ba * 0.9; bubbleHit = true; } }
      if (cands[ci].y < 6) sc += 400;                       /* 위로 밀려 화면 밖으로 잘린 경우 */
      if (sc < bestSc) { bestSc = sc; best = rect; }
      /* ① 무엇도 안 가리는 자리 ② 얼굴·HUD·말풍선은 안 가리는 자리 순으로 고른다 */
      if (!faceHit && !labelHit && !bubbleHit && sc < bestCleanSc) { bestCleanSc = sc; bestClean = rect; }
      if (!faceHit && !bubbleHit && sc < bestFreeSc) { bestFreeSc = sc; bestFree = rect; }
    }
    if (bestFree) { best = bestFree; bestSc = bestFreeSc; }
    if (bestClean) { best = bestClean; bestSc = bestCleanSc; }
    TVE._lastBubble = { id: a.id, w: w, h: h, p: { x: p.x, y: p.y }, pinTop: pinTop,
      cands: cands.length, faceFree: !!bestFree, best: best, hard: hard.length, soft: soft.length };
    if (!best) return;
    /* 어떤 후보든 발화자 자기 핀(이름표 포함)을 덮으면, 핀 전체 위로 올린다 */
    var selfB = pinBoxAt(a.x, a.y);
    if (overlapArea(best, selfB)) {
      best = { x: Math.max(6, Math.min(Math.max(6, W - w - 6), p.x - w / 2)),
        y: Math.max(6, selfB.y - h - 4), w: w, h: h };
    }
    /* 이전 프레임 자리 재사용은 하지 않는다 — 캐릭터가 움직이면 그 자리가
       다른 사람의 얼굴을 덮을 수 있으므로, 매 프레임 같은 점수로 새로 고른다. */
    var placed = best;
    BUBBLE_LAST[a.id] = { x: placed.x, y: placed.y, text: item.text };

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(50,32,14,.22)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    ctx.beginPath(); roundRect(placed.x, placed.y, placed.w, placed.h, 12);
    ctx.fillStyle = 'rgba(255,252,244,.97)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.globalAlpha = alpha * .75;
    ctx.strokeStyle = item.color; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.globalAlpha = alpha;
    /* tail / leader — 캐릭터 위에 바로 붙으면 꼬리, 떨어지면 점선 지시선 */
    var tx = Math.max(placed.x + 14, Math.min(placed.x + placed.w - 14, p.x));
    var bottom = placed.y + placed.h;
    var gapY = pinTop - bottom;
    if (gapY >= 1 && gapY <= 30) {
      ctx.beginPath();
      ctx.moveTo(tx - 5, bottom - 1);
      ctx.lineTo(tx + 5, bottom - 1);
      ctx.lineTo(tx, bottom + 7);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,252,244,.97)'; ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(tx, Math.max(bottom, placed.y + placed.h) + 3);
      ctx.lineTo(p.x, pinTop - 1);
      ctx.strokeStyle = 'rgba(120,90,55,.42)'; ctx.lineWidth = 1.2; ctx.setLineDash([3.5, 3.5]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(p.x, pinTop - 1, 1.9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(120,90,55,.5)'; ctx.fill();
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = '900 ' + nameFs.toFixed(1) + 'px ' + FONT;
    ctx.fillStyle = item.color;
    ctx.fillText(item.who, placed.x + padX, placed.y + padT);
    ctx.font = font; ctx.fillStyle = '#33281C';
    for (var r = 0; r < rows.length; r++) ctx.fillText(rows[r], placed.x + padX, placed.y + padT + nameFs + gapN + r * lh);
    ctx.restore();
    BUBBLE_BOXES.push({ x: placed.x, y: placed.y, w: placed.w, h: placed.h, id: a.id, text: item.text });
  }

  function staffPinBox(a) { return pinBoxAt(a.x, a.y, 2); }
  function staffScreenBoxes() {
    var out = [];
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      out.push(staffPinBox(a));
    });
    return out;
  }
  function rectsHit(a, b) { return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h); }

  function drawLabels() {
    /* 방 라벨은 방의 '월드 좌표 고정 앵커'(l.x, l.y, l.z)에만 붙는다.
       화면 좌표 보정·가장자리 클램프·충돌 밀어내기·히스테리시스는 쓰지 않는다:
       팬/줌을 해도 바닥·벽·가구와 똑같이, 1px 어긋나지 않고 함께 움직인다.
       라벨 꼬리 끝이 정확히 앵커의 투영점에 닿는다. */
    var boxes = [];
    /* 모바일은 좁아서 부스 라벨(간판 SPEAK·ROLE·PLAY·TALK 로 충분)은 생략 */
    var list = isMobile ? LABELS.filter(function (l) { return l.id.indexOf('booth') !== 0; }) : LABELS;
    list.forEach(function (l) {
      var p = P(l.x, l.y, l.z);
      var fs = isMobile ? Math.max(8.4, Math.min(10.2, 9 * cam.s / .8)) : Math.max(9.8, Math.min(13, 11.6 * cam.s / .55));
      var active = hover === l.id;
      ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
      var w = ctx.measureText(l.text).width + 22;
      var h = fs + 14;
      var TAIL = 6;                       /* 꼬리 끝 = 앵커 투영점 */
      var box = { x: p.x - w / 2, y: p.y - TAIL - h, w: w, h: h };
      /* 화면 가장자리에 걸린 라벨은 잘라 그리거나 안쪽으로 끌어오지 않고 생략한다.
         (위치는 언제나 앵커 그대로 — 보이거나, 안 보이거나 둘 중 하나) */
      if (box.x < -4 || box.x + box.w > W + 4 || box.y < -4 || box.y + box.h + TAIL > H + 4) return;
      /* 모바일에서 방이 라벨보다 작아질 만큼 멀리 축소하면, 이미 그린 라벨과
         크게 겹치는 라벨은 숨긴다(위치는 절대 보정하지 않는다). */
      if (isMobile) {
        var squashed = false;
        for (var q = 0; q < boxes.length && !squashed; q++) {
          var oa = overlapArea(box, boxes[q]);
          if (oa > Math.min(box.w * box.h, boxes[q].w * boxes[q].h) * 0.32) squashed = true;
        }
        if (squashed) return;
      }
      boxes.push({ x: box.x, y: box.y, w: box.w, h: box.h, id: l.id,
        ax: l.x, ay: l.y, az: l.z, px: p.x, py: p.y });
      ctx.save();
      ctx.shadowColor = 'rgba(50,32,14,.18)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      ctx.beginPath(); roundRect(box.x, box.y, box.w, box.h, box.h / 2);
      ctx.fillStyle = active ? 'rgba(36,32,28,.94)' : 'rgba(255,253,248,.92)';
      ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = active ? 'rgba(255,215,155,.8)' : 'rgba(120,90,55,.20)'; ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = active ? '#FFE3B0' : '#3A2C1E';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
      ctx.fillText(l.text, p.x, box.y + box.h / 2 + .5);
      /* pointer — 꼬리 끝이 앵커 투영점에 정확히 닿는다 */
      ctx.beginPath();
      ctx.moveTo(p.x - 4, box.y + box.h - 1);
      ctx.lineTo(p.x + 4, box.y + box.h - 1);
      ctx.lineTo(p.x, box.y + box.h + TAIL);
      ctx.closePath();
      ctx.fillStyle = active ? 'rgba(36,32,28,.94)' : 'rgba(255,253,248,.92)';
      ctx.fill();
      ctx.restore();
    });
    LABEL_BOXES = boxes;
  }
  var LABEL_BOXES = [];

  /* ---------- hotspots ---------- */
  var HOT = [];
  function rebuildHotspots() {
    HOT = [];
    ROOMS.forEach(function (r) {
      var p = P(r.x + r.w / 2, r.y + r.d / 2, 0.2);
      HOT.push({ type: 'room', id: r.id, x: p.x, y: p.y, r: Math.max(26, 60 * cam.s) });
    });
    BOOTHS.forEach(function (b) {
      var p = P(b.x + b.w / 2, b.y + b.d / 2, 1.4);
      HOT.push({ type: 'booth', id: b.id, x: p.x, y: p.y, r: Math.max(24, 52 * cam.s) });
    });
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      var p = P(a.x, a.y, 0);
      var baseR = Math.min(22, Math.max(13, 28 * cam.s));
      HOT.push({ type: 'staff', id: st.id, x: p.x, y: p.y - 2.3 * ZH * cam.s - baseR * 0.4, r: baseR + 7 });
    });
    LABELS.forEach(function (l) {
      var p = P(l.x, l.y, l.z);
      HOT.push({ type: 'label', id: l.id, x: p.x, y: p.y, r: 30 });
    });
    var ug = pinGeom(userPos.x, userPos.y);
    HOT.push({ type: 'user', id: 'user', x: ug.p.x, y: ug.topY, r: ug.r + 9 });
  }

  /* ---------- A* pathfinding ---------- */
  var GS = 0.5, GW = Math.ceil(FLOOR.w / GS), GD = Math.ceil(FLOOR.d / GS);
  var grid = null;
  function buildGrid() {
    grid = new Uint8Array(GW * GD);
    for (var i = 0; i < grid.length; i++) grid[i] = 1;
    function block(x0, y0, x1, y1) {
      for (var gx = Math.floor(x0 / GS); gx <= Math.floor((x1 - 0.001) / GS); gx++) {
        for (var gy = Math.floor(y0 / GS); gy <= Math.floor((y1 - 0.001) / GS); gy++) {
          if (gx >= 0 && gy >= 0 && gx < GW && gy < GD) grid[gy * GW + gx] = 0;
        }
      }
    }
    function blockCircle(cx, cy, r) {
      for (var gx = 0; gx < GW; gx++) for (var gy = 0; gy < GD; gy++) {
        var wx = gx * GS + GS / 2, wy = gy * GS + GS / 2;
        if ((wx - cx) * (wx - cx) + (wy - cy) * (wy - cy) < r * r) grid[gy * GW + gx] = 0;
      }
    }
    /* perimeter */
    block(-1, -1, FLOOR.w + 1, 0.5); block(-1, FLOOR.d - 0.15, FLOOR.w + 1, FLOOR.d + 1);
    block(-1, -1, 0.5, FLOOR.d + 1); block(FLOOR.w - 0.15, -1, FLOOR.w + 1, FLOOR.d + 1);
    /* partitions */
    WALLS.forEach(function (wl) {
      if (wl.ax === wl.bx) {
        block(wl.ax - 0.12, wl.ay, wl.ax + 0.12, wl.g[0]);
        block(wl.ax - 0.12, wl.g[1], wl.ax + 0.12, wl.by);
      } else {
        block(wl.ax, wl.ay - 0.12, wl.g[0], wl.ay + 0.12);
        block(wl.g[1], wl.ay - 0.12, wl.bx, wl.ay + 0.12);
      }
    });
    /* furniture */
    block(3.9, 2.3, 6.9, 3.6);       /* principal desk */
    block(1.4, 1.05, 3.4, 1.7);      /* bookshelf */
    block(1.4, 5.4, 3.9, 6.5);       /* sofa */
    block(26.8, 2.9, 31.2, 4.7);     /* consult table */
    block(26.6, 1.35, 29.6, 2.4);    /* consult sofa */
    block(2.2, 21.0, 6.2, 22.3);     /* analyze desk */
    block(8.15, 19.35, 9.05, 21.45); /* shelf */
    block(26.8, 19.6, 32.0, 21.0);   /* coffee bar */
    block(31.4, 22.2, 32.9, 23.3);   /* recliner */
    block(12.6, 14.15, 14.7, 15.05); /* bench a */
    block(19.6, 9.75, 21.7, 10.65);  /* bench b */
    block(1.05, 9.85, 1.8, 13.3);     /* library shelf */
    block(2.25, 9.95, 3.65, 11.25);   /* armchair a */
    block(2.25, 12.75, 3.65, 14.05);  /* armchair b */
    block(4.55, 11.55, 5.85, 12.85);  /* side table */
    block(27.1, 9.3, 29.2, 11.4);     /* pod 1 */
    block(30.3, 9.3, 32.4, 11.4);     /* pod 2 */
    block(26.7, 12.95, 29.5, 13.9);   /* standing desk */
    block(29.5, 14.45, 31.9, 15.5);   /* lounge sofa */
    block(30.3, 15.5, 31.3, 16.5);    /* side table */
    block(27.75, 15.85, 28.95, 16.95);/* armchair */
    block(4.15, 15.75, 6.65, 16.75);  /* standing meeting table */
    block(12.3, 2.95, 14.9, 3.95);    /* welcome desk */
    block(18.7, 2.2, 20.9, 3.05);     /* lobby bench */
    blockCircle(17.2, 12.0, 1.25);   /* tree */
    /* booth walls + interior */
    BOOTHS.forEach(function (b) {
      var cx = b.x + b.w / 2;
      block(b.x - 0.08, b.y, cx - 0.7, b.y + 0.12);
      block(cx + 0.7, b.y, b.x + b.w + 0.08, b.y + 0.12);
      block(b.x - 0.08, b.y, b.x + 0.12, b.y + b.d);
      block(b.x + b.w - 0.12, b.y, b.x + b.w + 0.08, b.y + b.d);
      block(b.x, b.y + b.d - 0.12, b.x + b.w, b.y + b.d + 0.02);
      block(cx - 0.9, b.y + 1.0, cx + 0.9, b.y + 2.4);
    });
    /* keep staff spots clear-ish (they stand on open floor) */
  }

  function toCell(x, y) {
    return { gx: Math.max(0, Math.min(GW - 1, Math.floor(x / GS))), gy: Math.max(0, Math.min(GD - 1, Math.floor(y / GS))) };
  }
  function walkable(gx, gy) { return gx >= 0 && gy >= 0 && gx < GW && gy < GD && grid[gy * GW + gx] === 1; }
  function findPath(sx, sy, tx, ty) {
    var s = toCell(sx, sy), t = toCell(tx, ty);
    if (!walkable(t.gx, t.gy)) {
      /* nearest walkable */
      var best = null, bd = 1e9;
      for (var dx = -8; dx <= 8; dx++) for (var dy = -8; dy <= 8; dy++) {
        if (!walkable(t.gx + dx, t.gy + dy)) continue;
        var d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { gx: t.gx + dx, gy: t.gy + dy }; }
      }
      if (!best) return null; t = best;
    }
    var N = GW * GD, open = [s.gy * GW + s.gx], came = new Int32Array(N).fill(-1), gs = new Float32Array(N).fill(1e9), f = new Float32Array(N).fill(1e9), closed = new Uint8Array(N);
    var start = s.gy * GW + s.gx, goal = t.gy * GW + t.gx;
    gs[start] = 0; f[start] = Math.hypot(s.gx - t.gx, s.gy - t.gy);
    var guard = 0;
    while (open.length && guard++ < 9000) {
      var bi = 0, bf = f[open[0]];
      for (var i = 1; i < open.length; i++) { if (f[open[i]] < bf) { bf = f[open[i]]; bi = i; } }
      var cur = open.splice(bi, 1)[0];
      if (cur === goal) break;
      if (closed[cur]) continue; closed[cur] = 1;
      var cx = cur % GW, cy = (cur - cx) / GW;
      for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
        if (!ox && !oy) continue;
        var nx = cx + ox, ny = cy + oy;
        if (!walkable(nx, ny)) continue;
        if (ox && oy && (!walkable(cx + ox, cy) || !walkable(cx, cy + oy))) continue;
        var ni = ny * GW + nx;
        var cost = gs[cur] + (ox && oy ? 1.414 : 1);
        if (cost < gs[ni]) { gs[ni] = cost; f[ni] = cost + Math.hypot(nx - t.gx, ny - t.gy); came[ni] = cur; if (open.indexOf(ni) < 0) open.push(ni); }
      }
    }
    if (came[goal] === -1 && goal !== start) return null;
    var path = [], c = goal;
    while (c !== -1) { path.push({ x: (c % GW) * GS + GS / 2, y: Math.floor(c / GW) * GS + GS / 2 }); if (c === start) break; c = came[c]; }
    path.reverse();
    /* append exact target */
    if (path.length) path.push({ x: tx, y: ty });
    return path;
  }

  function walkTo(x, y, cb) {
    var path = findPath(userPos.x, userPos.y, x, y);
    if (!path || !path.length) { if (cb) cb(false); return false; }
    userPos.path = path; userPos.moving = true; userPos.cb = cb || null;
    return true;
  }

  /* ---------- camera ---------- */
  function computeFit() {
    cam.fx = FLOOR.w / 2; cam.fy = FLOOR.d / 2;
    function raw(x, y, z) { return { x: ((x - cam.fx) - (y - cam.fy)) * TW, y: ((x - cam.fx) + (y - cam.fy)) * TH - (z || 0) * ZH }; }
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    [[0, 0, 0], [FLOOR.w, 0, 0], [0, FLOOR.d, 0], [FLOOR.w, FLOOR.d, 0],
     [0, 0, 6.6], [FLOOR.w, 0, 6.6], [0, FLOOR.d, 6.6], [FLOOR.w, FLOOR.d, 3.8],
     [BOOTHS[0].x, BOOTHS[0].y, 5.4], [BOOTHS[2].x + BOOTHS[2].w, BOOTHS[2].y, 5.4]].forEach(function (p) {
      var r = raw(p[0], p[1], p[2]);
      minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x); minY = Math.min(minY, r.y); maxY = Math.max(maxY, r.y);
    });
    var bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
    var padX = isMobile ? 8 : 24, padTop = isMobile ? 4 : 26, padBot = isMobile ? 150 : 34;
    cam.fit = Math.min((W - padX * 2) / bw, (H - padTop - padBot) / bh);
    cam.bcX = -(minX + maxX) / 2; cam.bcY = -(minY + maxY) / 2;
    cam.padShiftY = (padTop - padBot) / 2;
  }
  function applyCam() {
    cam.s = cam.fit * cam.zoom;
    cam.ox = W / 2 + cam.bcX * cam.s + cam.panX;
    cam.oy = (H + (cam.padShiftY || 0) * 2) / 2 + cam.bcY * cam.s + cam.panY;
  }

  function resize() {
    var r = stage.getBoundingClientRect();
    W = Math.max(100, r.width); H = Math.max(100, r.height);
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
    SC.width = Math.round(W * DPR); SC.height = Math.round(H * DPR);
    isMobile = window.matchMedia('(max-width: 900px)').matches;
    cam.zoom = isMobile ? 1.95 : 1;
    cam.panX = 0; cam.panY = 0;
    computeFit(); applyCam();
    sceneDirty = true;
    rebuildHotspots();
    measureHud();
  }

  /* ---------- main loop ---------- */
  var last = 0, hoverFromPointer = null;
  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    TVE._frames = (TVE._frames || 0) + 1;
    TVE._dt = dt;
    try {
      frame(dt);
    } catch (e) {
      TVE._err = (e && e.message) + ' @ ' + (e && e.stack ? String(e.stack).split('\n')[1] : '');
      if (window.console && console.error) console.error('[office]', e);
    }
    requestAnimationFrame(loop);
  }
  function frame(dt) {
    updateUser(dt);
    updateVipSocial(dt);
    updateVipStroll(dt);
    updateStaff(dt);
    hudTick += dt;
    if (hudTick > 0.7) { hudTick = 0; measureHud(); }
    /* 배경 캔버스와 캐릭터·이름표·말풍선이 항상 같은 카메라를 쓰도록 매 프레임 확인 */
    if (sceneStale()) { drawScene(); TVE._sceneRenders = (TVE._sceneRenders || 0) + 1; }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(SC, 0, 0, W, H);
    drawAllHandsRing();
    drawLabels();
    /* staff sorted by depth */
    STAFF.slice().sort(function (a, b) {
      var pa = staffPos(a.id) || [0, 0], pb = staffPos(b.id) || [0, 0];
      return (pa[0] + pa[1]) - (pb[0] + pb[1]);
    }).forEach(function (st) { drawStaffPin(st); });
    drawUser();
    drawBubbles();
  }

  function updateUser(dt) {
    if (!userPos.moving || !userPos.path.length) return;
    var tgt = userPos.path[0];
    var dx = tgt.x - userPos.x, dy = tgt.y - userPos.y;
    var d = Math.hypot(dx, dy);
    var sp = 3.6 * dt;
    userPos.bob += dt * 11;
    if (d <= sp) {
      userPos.x = tgt.x; userPos.y = tgt.y; userPos.path.shift();
      if (!userPos.path.length) {
        userPos.moving = false;
        if (userPos.cb) { var cb = userPos.cb; userPos.cb = null; cb(true); }
      }
    } else {
      userPos.x += dx / d * sp; userPos.y += dy / d * sp;
    }
    rebuildHotspots();
  }

  /* ---------- input ---------- */
  var drag = { on: false, x: 0, y: 0, panX: 0, panY: 0, moved: 0 };
  cvs.addEventListener('pointerdown', function (e) {
    drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.panX = cam.panX; drag.panY = cam.panY; drag.moved = 0;
    cvs.setPointerCapture(e.pointerId);
  });
  cvs.addEventListener('pointermove', function (e) {
    var r = cvs.getBoundingClientRect();
    var mx = e.clientX - r.left, my = e.clientY - r.top;
    hoverFromPointer = hitTest(mx, my);
    hover = hoverFromPointer ? hoverFromPointer.id : null;
    cvs.style.cursor = hover ? 'pointer' : 'default';
    if (!drag.on) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 6) {
      cam.panX = drag.panX + dx; cam.panY = drag.panY + dy;
      applyCam(); rebuildHotspots(); sceneDirty = true;
    }
  });
  cvs.addEventListener('pointerup', function (e) {
    drag.on = false;
    if (drag.moved > 8) return;
    var r = cvs.getBoundingClientRect();
    var hit = hitTest(e.clientX - r.left, e.clientY - r.top);
    if (hit) { activate(hit); return; }
    /* 바닥을 탭하면 그 지점으로 걸어간다 */
    var p = screenToFloor(e.clientX - r.left, e.clientY - r.top);
    if (p && walkTo(p.x, p.y)) vipHold();
  });
  cvs.addEventListener('wheel', function (e) {
    e.preventDefault();
    var nn = Math.max(0.8, Math.min(3.4, cam.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
    cam.zoom = nn; applyCam(); rebuildHotspots(); sceneDirty = true;
  }, { passive: false });

  var pinch = null;
  cvs.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2) {
      pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: cam.zoom };
    }
  }, { passive: true });
  cvs.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2 && pinch) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      cam.zoom = Math.max(0.8, Math.min(3.4, pinch.z * (d / pinch.d)));
      applyCam(); rebuildHotspots(); sceneDirty = true;
    }
  }, { passive: true });
  cvs.addEventListener('touchend', function () { pinch = null; }, { passive: true });

  function hitTest(x, y) {
    var best = null, bd = 1e9;
    /* labels first (drawn on top) */
    for (var i = 0; i < HOT.length; i++) {
      var h = HOT[i];
      var d = Math.hypot(h.x - x, h.y - y);
      if (d < h.r && d < bd) { bd = d; best = h; }
    }
    return best;
  }
  function screenToFloor(x, y) {
    var dx = (x - cam.ox) / (TW * cam.s), dy = (y - cam.oy) / (TH * cam.s);
    var wx = cam.fx + (dx + dy) / 2, wy = cam.fy + (dy - dx) / 2;
    if (wx < 0.5 || wy < 0.5 || wx > FLOOR.w - 0.5 || wy > FLOOR.d - 0.5) return null;
    return { x: wx, y: wy };
  }

  function activate(hit) {
    vipHold();
    if (hit.type === 'room') {
      var r = roomById(hit.id);
      if (r) {
        walkTo(r.x + r.w / 2, Math.min(r.y + r.d - 0.4, FLOOR.d - 0.6));
        if (window.TVEOPEN) TVEOPEN.room(hit.id);
      }
    } else if (hit.type === 'booth') {
      var b = boothById(hit.id);
      if (b) {
        walkTo(b.x + b.w / 2, b.y - 0.55);
        if (window.TVEOPEN) TVEOPEN.booth(hit.id);
      }
    } else if (hit.type === 'staff') {
      var st = staffById(hit.id);
      if (st) {
        var pos = staffPos(st.id);
        if (pos) walkTo(pos[0], pos[1] + 0.9);
        if (window.TVEOPEN) TVEOPEN.staff(hit.id);
      }
    } else if (hit.type === 'user') {
      if (window.TVEOPEN && TVEOPEN.plan) TVEOPEN.plan();
    } else if (hit.type === 'label') {
      var lb = hit.id;
      if (lb.indexOf('booth') === 0) {
        var b2 = boothById(lb);
        walkTo(b2.x + b2.w / 2, b2.y - 0.55);
        if (window.TVEOPEN) TVEOPEN.booth(lb);
      } else {
        var r2 = roomById(lb);
        if (r2) {
          walkTo(r2.x + r2.w / 2, Math.min(r2.y + r2.d - 0.4, FLOOR.d - 0.6));
          if (window.TVEOPEN) TVEOPEN.room(lb);
        }
      }
    }
  }

  function roomById(id) { for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i].id === id) return ROOMS[i]; return null; }
  function boothById(id) { for (var i = 0; i < BOOTHS.length; i++) if (BOOTHS[i].id === id) return BOOTHS[i]; return null; }
  function staffById(id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return STAFF[i]; return null; }

  /* ---------- public ---------- */
  var PORTRAIT_IMGS = {};
  function preload() {
    Object.keys(PORTRAITS).forEach(function (k) {
      var im = new Image(); im.src = PORTRAITS[k]; PORTRAIT_IMGS[k] = im;
    });
  }

  TVE.focusRoom = function (id) {
    var r = roomById(id); if (!r) return;
    cam.fx = r.x + r.w / 2; cam.fy = r.y + r.d / 2; cam.zoom = isMobile ? 2.4 : 1.45;
    cam.panX = 0; cam.panY = 0; applyCam(); rebuildHotspots(); sceneDirty = true;
  };
  TVE.resetView = function () {
    cam.fx = FLOOR.w / 2; cam.fy = FLOOR.d / 2; cam.zoom = isMobile ? 1.95 : 1;
    cam.panX = 0; cam.panY = 0; applyCam(); rebuildHotspots(); sceneDirty = true;
  };
  TVE.zoom = function (dir) {
    cam.zoom = Math.max(0.8, Math.min(3.4, cam.zoom * (dir > 0 ? 1.15 : 0.87)));
    applyCam(); rebuildHotspots(); sceneDirty = true;
  };
  TVE.walkTo = walkTo;
  /* 검수·연출용: 전체회의 소집 / 중단 / 상태 */
  TVE.allHands = function (lines) { return allHandsStart(lines, {}); };
  TVE.allHandsStop = allHandsStop;
  TVE.allHandsState = function () {
    return {
      phase: ALL.phase, line: ALL.line, total: ALL.lines.length, speaker: ALL.speaker, text: ALL.text,
      center: ALL_CENTER, spots: ALL.spots,
      staff: STAFF.map(function (st) {
        var a = AGENT[st.id];
        return a ? { id: st.id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), walking: !!a.path.length, group: a.group } : null;
      })
    };
  };
  TVE.spotOk = function (x, y) { var c = toCell(x, y); return walkable(c.gx, c.gy); };
  TVE.hotspots = function () { return HOT; };
  TVE.labels = function () { return LABEL_BOXES; };
  /* 라벨 고정 검증 — 라벨 박스와 앵커 투영점의 오차, 방 모서리 기준 월드 오프셋 */
  TVE.labelDrift = function () {
    return {
      s: cam.s, zoom: cam.zoom, panX: cam.panX, panY: cam.panY, w: W, h: H,
      labels: LABEL_BOXES.map(function (b) {
        var p = P(b.ax, b.ay, b.az);
        var cx = b.x + b.w / 2, tailY = b.y + b.h + 6;
        var r = roomById(b.id), bo = boothById(b.id);
        var rig = null;
        if (r || bo) {
          var wx = (r || bo).x, wy = (r || bo).y + (r || bo).d;
          var c = P(wx, wy, 0);
          rig = { corner: [wx, wy],
            offX: +(((cx - c.x) / cam.s)).toFixed(4),
            offY: +(((tailY - c.y) / cam.s)).toFixed(4) };
        }
        return { id: b.id, anchor: [b.ax, b.ay, b.az],
          proj: [+p.x.toFixed(3), +p.y.toFixed(3)],
          center: [+cx.toFixed(3), +tailY.toFixed(3)],
          dx: +(cx - p.x).toFixed(4), dy: +(tailY - p.y).toFixed(4), rig: rig };
      })
    };
  };
  TVE.cam = cam;
  /* 검수용: 앱 시간을 앞으로 돌린다(브라우저 탭이 백그라운드로 스로틀될 때 장면 확인) */
  TVE.advance = function (sec) {
    var n = Math.max(1, Math.round((sec || 1) / 0.05));
    for (var i = 0; i < n; i++) frame(0.05);
    return { frames: n, social: vipSocial.phase, partner: vipSocial.partner,
      vip: [+userPos.x.toFixed(2), +userPos.y.toFixed(2)], say: userSay.t > 0 ? userSay.text : null };
  };
  /* 검수용 카메라 지정(팬/zoom 고정 검증) */
  TVE.setCam = function (o) {
    o = o || {};
    if (o.panX != null) cam.panX = o.panX;
    if (o.panY != null) cam.panY = o.panY;
    if (o.zoom != null) cam.zoom = Math.max(0.8, Math.min(3.4, o.zoom));
    if (o.fx != null) cam.fx = o.fx;
    if (o.fy != null) cam.fy = o.fy;
    applyCam(); rebuildHotspots(); sceneDirty = true;
  };
  TVE.audit = function () {
    var boxes = LABEL_BOXES.map(function (b) { return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h }; });
    var staffBoxes = [];
    STAFF.forEach(function (st) {
      var a = AGENT[st.id]; if (!a) return;
      var bb = staffPinBox(a);
      staffBoxes.push({ id: st.id, x: bb.x, y: bb.y, w: bb.w, h: bb.h });
    });
    function hit(a, b) { return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h); }
    var pairs = [], cross = [], outside = [];
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].x < 0 || boxes[i].y < 0 || boxes[i].x + boxes[i].w > W || boxes[i].y + boxes[i].h > H) outside.push(boxes[i].id);
      for (var j = i + 1; j < boxes.length; j++) if (hit(boxes[i], boxes[j])) pairs.push([boxes[i].id, boxes[j].id]);
      for (var k = 0; k < staffBoxes.length; k++) if (hit(boxes[i], staffBoxes[k])) cross.push([boxes[i].id, staffBoxes[k].id]);
    }
    staffBoxes.push({ id: 'user', x: pinBoxAt(userPos.x, userPos.y).x, y: pinBoxAt(userPos.x, userPos.y).y, w: pinBoxAt(userPos.x, userPos.y).w, h: pinBoxAt(userPos.x, userPos.y).h });
    var bubbleBoxes = BUBBLE_BOXES.map(function (b) { return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h }; });
    var bubbleOverlap = [], bubbleLabel = [], bubbleStaff = [], bubbleOutside = [];
    for (var bi = 0; bi < bubbleBoxes.length; bi++) {
      var bb = bubbleBoxes[bi];
      if (bb.x < 0 || bb.y < 0 || bb.x + bb.w > W || bb.y + bb.h > H) bubbleOutside.push(bb.id);
      for (var bj = bi + 1; bj < bubbleBoxes.length; bj++) if (hit(bb, bubbleBoxes[bj])) bubbleOverlap.push([bb.id, bubbleBoxes[bj].id]);
      for (var bk = 0; bk < boxes.length; bk++) if (hit(bb, boxes[bk])) bubbleLabel.push([bb.id, boxes[bk].id]);
      for (var bm = 0; bm < staffBoxes.length; bm++) if (hit(bb, staffBoxes[bm])) bubbleStaff.push([bb.id, staffBoxes[bm].id]);
    }
    return { labels: boxes, staff: staffBoxes, bubbles: bubbleBoxes, labelOverlap: pairs, labelStaffOverlap: cross, outside: outside,
      bubbleOverlap: bubbleOverlap, bubbleLabelOverlap: bubbleLabel, bubbleStaffOverlap: bubbleStaff, bubbleOutside: bubbleOutside,
      w: W, h: H, s: cam.s };
  };

  /* ---------- 검수용 진단 ---------- */
  TVE.diag = function () {
    function free(x, y) { var c = toCell(x, y); return walkable(c.gx, c.gy); }
    var spots = [], bad = [];
    TALK_GROUPS.forEach(function (g) {
      g.spots.forEach(function (sp, i) {
        var ok = free(sp[0], sp[1]);
        spots.push({ g: g.id, i: i, x: sp[0], y: sp[1], ok: ok });
        if (!ok) bad.push(g.id + '#' + i);
      });
    });
    SOLO_TRIPS.forEach(function (s) {
      var ok = free(s.spot[0], s.spot[1]);
      spots.push({ solo: s.id, x: s.spot[0], y: s.spot[1], ok: ok });
      if (!ok) bad.push('solo:' + s.id);
    });
    var vipSpots = VIP_STROLL.map(function (s, i) {
      var ok = free(s.spot[0], s.spot[1]);
      if (!ok) bad.push('stroll:' + i);
      return { i: i, place: s.place, x: s.spot[0], y: s.spot[1], ok: ok };
    });
    var meetSpots = VIP_SOCIAL.map(function (m) {
      var v = free(m.vipSpot[0], m.vipSpot[1]), p2 = free(m.staffSpot[0], m.staffSpot[1]);
      var st = AGENT[m.partner];
      if (!v) bad.push('meet:' + m.id + ':vip');
      if (!p2) bad.push('meet:' + m.id + ':staff');
      if (!st) bad.push('meet:' + m.id + ':partner');
      return { id: m.id, partner: m.partner, vipOk: v, staffOk: p2,
        dist: st ? +Math.hypot(st.home[0] - m.staffSpot[0], st.home[1] - m.staffSpot[1]).toFixed(2) : null };
    });
    var homes = Object.keys(AGENT).map(function (id) {
      var a = AGENT[id], ok = free(a.home[0], a.home[1]);
      if (!ok) bad.push('home:' + id);
      return { id: id, x: a.home[0], y: a.home[1], ok: ok };
    });
    var ag = Object.keys(AGENT).map(function (id) {
      var a = AGENT[id];
      return { id: id, x: +a.x.toFixed(2), y: +a.y.toFixed(2), walking: !!a.path.length, group: a.group, solo: a.solo, place: a.place };
    });
    var bubbles = BUBBLE_BOXES.map(function (b) { return { id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, text: b.text }; });
    var bOverlap = [], bLabel = [], bStaff = [];
    function hit(a, b) { return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h); }
    for (var i = 0; i < bubbles.length; i++) {
      for (var j = i + 1; j < bubbles.length; j++) if (hit(bubbles[i], bubbles[j])) bOverlap.push([bubbles[i].id, bubbles[j].id]);
      for (var k = 0; k < LABEL_BOXES.length; k++) if (hit(bubbles[i], LABEL_BOXES[k])) bLabel.push([bubbles[i].id, LABEL_BOXES[k].id]);
    }
    var staffBoxes = STAFF.map(function (st) { var a = AGENT[st.id]; return a ? { id: st.id, box: staffPinBox(a) } : null; }).filter(Boolean);
    for (var n = 0; n < bubbles.length; n++) for (var q = 0; q < staffBoxes.length; q++) if (hit(bubbles[n], staffBoxes[q].box)) bStaff.push([bubbles[n].id, staffBoxes[q].id]);
    return {
      badSpots: bad, spots: spots, homes: homes, agents: ag, bubbles: bubbles,
      bubbleOverlap: bOverlap, bubbleLabelOverlap: bLabel, bubbleStaffOverlap: bStaff,
      vip: {
        x: +userPos.x.toFixed(2), y: +userPos.y.toFixed(2),
        moving: !!(userPos.moving && userPos.path.length), place: vipAuto.place,
        say: userSay.t > 0 ? userSay.text : null, spots: vipSpots,
        guide: !!(AGENT['concierge'] && AGENT['concierge'].guide)
      },
      talks: TALK.active.map(function (t) { return { id: t.g.id, phase: t.phase, line: t.line, place: t.g.place }; }),
      meetSpots: meetSpots,
      social: vipSocial.phase ? {
        phase: vipSocial.phase, meet: vipSocial.cur ? vipSocial.cur.id : null,
        place: vipSocial.cur ? vipSocial.cur.place : null, partner: vipSocial.partner,
        line: vipSocial.line, coffee: !!vipSocial.coffee, sip: +vipSocial.sip.toFixed(2)
      } : null,
      socialLog: TALK_LOG.filter(function (e) { return e.social; }).slice(-4).map(function (e) { return e.place + ' · ' + e.who + ': ' + e.text; }),
      log: TALK_LOG.slice(-6).map(function (e) { return e.place + ' · ' + e.who + ': ' + e.text; })
    };
  };
  TVE.staffPos = staffPos;
  /* 🎉 미션 달성 축하 — 6인 스쿼드가 한꺼번에 축하 말풍선을 띄운다 */
  TVE.cheer = function (lines) {
    var n = 0;
    STAFF.forEach(function (st, i) {
      var a = AGENT[st.id]; if (!a) return;
      var line = (lines && lines.length) ? lines[i % lines.length] : '축하합니다, 이투니님! 오늘 미션 완료! 🎉';
      a.say = line; a.sayT = 5.4; a.sayDur = 5.4;
      pushLog({ id: st.id, who: staffName(st.id), color: staffColor(st.id), text: line, place: a.place || '오피스' });
      n++;
    });
    return n;
  };
  TVE.staffStatus = function (id) {
    var a = AGENT[id]; if (!a) return null;
    if (a.group) {
      var g = null, ph = 'walk';
      TALK.active.forEach(function (t) { if (t.g.id === a.group) { g = t.g; ph = t.phase; } });
      var others = g ? g.ids.filter(function (x) { return x !== id; }).map(staffName) : [];
      return { kind: ph === 'talk' ? 'talk' : 'gather', place: g ? g.place : a.place, others: others,
        text: (g ? g.place : a.place) + '에서 ' + others.join(' · ') + (ph === 'talk' ? '와 토의 중' : '에게 가는 중') };
    }
    if (a.social) {
      var mm = vipSocial.cur;
      return { kind: 'social', place: a.place,
        text: (a.place || '오피스') + '에서 이투니님과 ' + (mm && mm.coffee ? '커피·스몰토크' : '스몰토크') + ' 중' };
    }
    if (a.solo) return { kind: 'solo', place: a.place, text: (a.place || '오피스') + '에서 작업 중' };
    if (a.guide) return { kind: 'guide', place: a.place || '이투니님 옆', text: '이투니님께 오늘의 학습 순서 안내 중' };
    if (a.path.length) return { kind: 'move', place: a.place, text: '좌석으로 이동 중' };
    return { kind: 'home', text: '홈 좌석에서 작업 중' };
  };
  TVE.talkLog = function () { return TALK_LOG.slice(); };
  TVE.debugTalks = function () {
    return TALK.active.map(function (t) {
      return { id: t.g.id, phase: t.phase, t: +t.t.toFixed(2), dur: +t.dur.toFixed(1), line: t.line, speaker: t.speaker };
    });
  };

  function boot() {
    preload();
    buildProps();
    buildLabels();
    initAgents();
    resize();
    applyCam();
    rebuildHotspots();
    buildGrid();
    measureHud();
    setTimeout(measureHud, 120);
    setTimeout(measureHud, 900);
    requestAnimationFrame(loop);
    window.addEventListener('resize', function () { resize(); sceneDirty = true; });
  }
  TVE.boot = boot;
  TVE.refresh = function () { sceneDirty = true; rebuildHotspots(); };
})();
