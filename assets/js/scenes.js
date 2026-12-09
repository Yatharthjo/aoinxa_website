/* Aoinexa — live line-drawing scenes, drawn on <canvas> for any scroll position t (0..1).
   Each scene is drawn into a virtual 1200 × 900 frame; the caller maps that frame onto the canvas. */
(function () {
  var INK = '#18181B', OR = '#EA580C', SOFT = '#FFF4EC', MUTE = '#A1A1AA', FAINT = '#D4D4D8';
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var seg = function (t, a, b) { return ease(Math.min(1, Math.max(0, (t - a) / (b - a)))); };
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var D2R = Math.PI / 180;

  // ------------------------------------------------------------------ renderer
  function R(ctx) { this.ctx = ctx; this.hl = 0; this.alpha = 1; }
  R.prototype.cam = function (yaw, elev, k, ox, oy, cx, cy, cz) {
    this.c = Math.cos(yaw * D2R); this.s = Math.sin(yaw * D2R);
    this.se = Math.sin(elev * D2R); this.ce = Math.cos(elev * D2R);
    this.k = k; this.ox = ox; this.oy = oy; this.cx = cx || 0; this.cy = cy || 0; this.cz = cz || 0;
  };
  R.prototype.p = function (x, y, z) {
    x -= this.cx; y -= this.cy; z -= this.cz;
    var xr = x * this.c - y * this.s, yr = x * this.s + y * this.c;
    return [this.ox + xr * this.k, this.oy + (yr * this.se - z * this.ce) * this.k];
  };
  R.prototype.depth = function (x, y, z) {
    x -= this.cx; y -= this.cy; z -= this.cz;
    return (x * this.s + y * this.c) * this.ce + z * this.se;
  };
  R.prototype.visible = function (n) {
    var yr = n[0] * this.s + n[1] * this.c;
    return yr * this.ce + n[2] * this.se > 1e-6;
  };
  R.prototype.col = function (c, isStroke) {
    if (!this.hl) return c;
    if (isStroke) return c === INK ? OR : c;
    return (c === '#fff' || c === '#FFFFFF' || c === '#FAFAFA' || c === '#F4F4F5') ? SOFT : c;
  };
  R.prototype.path = function (pts, close) {
    var g = this.ctx; g.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var q = this.p(pts[i][0], pts[i][1], pts[i][2]);
      if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]);
    }
    if (close) g.closePath();
  };
  R.prototype.poly = function (pts, fill, stroke, lw) {
    var g = this.ctx; this.path(pts, true);
    if (fill && fill !== 'none') { g.fillStyle = this.col(fill); g.fill(); }
    if (stroke && stroke !== 'none') { g.strokeStyle = this.col(stroke, 1); g.lineWidth = lw || 1.6; g.stroke(); }
  };
  R.prototype.line = function (pts, stroke, lw, close, fill, dash) {
    var g = this.ctx; this.path(pts, close);
    if (fill && fill !== 'none') { g.fillStyle = this.col(fill); g.fill(); }
    g.strokeStyle = this.col(stroke || INK, 1); g.lineWidth = lw || 1.2;
    if (dash) g.setLineDash(dash);
    g.stroke();
    if (dash) g.setLineDash([]);
  };
  R.prototype.ring = function (cx, cy, z, r, n) {
    var a = []; n = n || 36;
    for (var i = 0; i < n; i++) a.push([cx + r * Math.cos(i * 2 * Math.PI / n), cy + r * Math.sin(i * 2 * Math.PI / n), z]);
    return a;
  };
  // partial polyline: draw only fraction f of its length
  R.prototype.partial = function (pts, f) {
    var L = [], tot = 0, i;
    for (i = 1; i < pts.length; i++) {
      var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      L.push(d); tot += d;
    }
    var left = tot * clamp(f), out = [pts[0]];
    for (i = 1; i < pts.length && left > 0; i++) {
      if (left >= L[i - 1]) { out.push(pts[i]); left -= L[i - 1]; continue; }
      var u = left / L[i - 1], a = pts[i - 1], b = pts[i];
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]); left = 0;
    }
    return out;
  };

  function Box(x, y, z, w, d, h, o) {
    o = o || {};
    this.x = x; this.y = y; this.z = z; this.w = w; this.d = d; this.h = h;
    this.top = o.top || '#fff'; this.side = o.side || '#F4F4F5'; this.front = o.front || '#FAFAFA';
    this.stroke = o.stroke || INK; this.lw = o.lw || 1.6; this.dec = {};
  }
  Box.prototype.faces = function () {
    var x = this.x, y = this.y, z = this.z, X = x + this.w, Y = y + this.d, Z = z + this.h;
    return [
      ['top', [0, 0, 1], [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], this.top],
      ['bottom', [0, 0, -1], [[x, y, z], [x, Y, z], [X, Y, z], [X, y, z]], this.side],
      ['front', [0, 1, 0], [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], this.front],
      ['back', [0, -1, 0], [[x, y, z], [x, y, Z], [X, y, Z], [X, y, z]], this.front],
      ['right', [1, 0, 0], [[X, y, z], [X, y, Z], [X, Y, Z], [X, Y, z]], this.side],
      ['left', [-1, 0, 0], [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], this.side]
    ];
  };
  Box.prototype.centre = function () { return [this.x + this.w / 2, this.y + this.d / 2, this.z + this.h / 2]; };
  R.prototype.box = function (b) {
    var F = b.faces();
    for (var i = 0; i < F.length; i++) {
      if (!this.visible(F[i][1])) continue;
      this.poly(F[i][2], F[i][3], b.stroke, b.lw);
      var d = b.dec[F[i][0]];
      if (d) for (var j = 0; j < d.length; j++) d[j](this);
    }
  };
  R.prototype.sortDepth = function (boxes) {
    var self = this;
    return boxes.slice().sort(function (a, b) {
      var ca = a.centre(), cb = b.centre();
      return self.depth(ca[0], ca[1], ca[2]) - self.depth(cb[0], cb[1], cb[2]);
    });
  };
  R.prototype.part = function (boxes, opacity, hl, sortAll) {
    if (opacity !== undefined && opacity <= 0.01) return;
    var g = this.ctx, prevA = g.globalAlpha, prevH = this.hl;
    g.globalAlpha = prevA * (opacity === undefined ? 1 : opacity); this.hl = hl ? 1 : 0;
    var list = sortAll ? this.sortDepth(boxes) : [boxes[0]].concat(this.sortDepth(boxes.slice(1)));
    for (var i = 0; i < list.length; i++) this.box(list[i]);
    g.globalAlpha = prevA; this.hl = prevH;
  };

  // ------------------------------------------------------------------ scene 1: 1U switch turns and comes apart
  function sw(r, t) {
    var yaw = -32 + 77 * seg(t, 0, 0.32) + 10 * seg(t, 0.72, 1);
    var ex = seg(t, 0.24, 0.62) + 0.12 * seg(t, 0.72, 1);
    var k = 2.65 + 0.3 * seg(t, 0, 0.3) - 1.05 * seg(t, 0.24, 0.62) - 0.16 * seg(t, 0.72, 1);
    var oy = 470 - 10 * seg(t, 0, 0.3) + 195 * seg(t, 0.24, 0.62) + 40 * seg(t, 0.72, 1);
    r.cam(yaw, 28, k, 600 + 70 * (1 - seg(t, 0, 0.3)), oy, 150, 75, 0);
    var W = 300, D = 150, internal = clamp((ex - 0.03) / 0.12), i;

    var ch = new Box(0, 0, 0, W, D, 26), ports = [];
    for (i = 0; i < 12; i++) (function (x0) {
      ports.push(function (r) { r.line([[x0, D, 7], [x0 + 11, D, 7], [x0 + 11, D, 18], [x0, D, 18]], INK, 1, true, '#fff'); });
    })(14 + i * 15);
    for (i = 0; i < 4; i++) (function (x0) {
      ports.push(function (r) { r.line([[x0, D, 9], [x0 + 14, D, 9], [x0 + 14, D, 16], [x0, D, 16]], OR, 1.1, true, SOFT); });
    })(214 + i * 18);
    ch.dec.front = ports;
    ch.dec.top = [function (r) { r.line([[8, 8, 26], [W - 8, 8, 26], [W - 8, D - 8, 26], [8, D - 8, 26]], INK, 1, true, '#FAFAFA'); }];
    var chassis = [ch, new Box(-14, D - 4, 0, 14, 4, 26), new Box(W, D - 4, 0, 14, 4, 26)];

    var zf = 26 + 70 * ex, fans = [new Box(10, D - 60, zf, 2, 2, 0.1, { stroke: 'none' })];
    for (i = 0; i < 3; i++) (function (fx) {
      var fb = new Box(fx - 30, D - 58, zf, 60, 40, 18), cy = D - 38, z = zf + 18;
      fb.dec.top = [function (r) {
        r.line(r.ring(fx, cy, z, 15), INK, 1, true); r.line(r.ring(fx, cy, z, 4, 18), INK, 1, true);
        for (var b = 0; b < 5; b++) {
          var a = b * 2 * Math.PI / 5;
          r.line([[fx + 4 * Math.cos(a), cy + 4 * Math.sin(a), z], [fx + 13 * Math.cos(a + 0.7), cy + 13 * Math.sin(a + 0.7), z]], INK, 0.9);
        }
      }];
      fans.push(fb);
    })(40 + i * 70);

    var zb = 26 + 150 * ex, board = new Box(6, 6, zb, W - 12, D - 12, 4);
    board.dec.top = [];
    for (var yy = 28; yy < 128; yy += 16) (function (yy) {
      board.dec.top.push(function (r) { r.line([[20, yy, zb + 4], [140, yy, zb + 4]], FAINT, 0.9); });
    })(yy);
    var bp = [board, new Box(150, 40, zb + 4, 64, 64, 9, { top: SOFT, stroke: OR })];
    for (i = 0; i < 7; i++) bp.push(new Box(156 + i * 8.5, 44, zb + 13, 3, 56, 14));
    bp.push(new Box(40, 100, zb + 4, 70, 12, 8), new Box(40, 118, zb + 4, 70, 12, 8), new Box(240, 30, zb + 4, 30, 30, 6), new Box(240, 80, zb + 4, 30, 30, 6));

    var zc = 26 + 250 * ex, cover = new Box(0, 0, zc, W, D, 7);
    cover.dec.top = [];
    for (var xx = 120; xx < 246; xx += 14) (function (xx) {
      cover.dec.top.push(function (r) { r.line([[xx, 24, zc + 7], [xx, 70, zc + 7]], INK, 1.1); });
    })(xx);
    var zp = zc + 7 + 60 * ex;
    var plate = [new Box(20, D - 32, zp, 90, 22, 3, { top: SOFT, side: '#FED7AA', front: SOFT, stroke: OR })];

    if (ex > 0.05) {
      r.ctx.globalAlpha = Math.min(1, ex * 3);
      [[0, D], [W, D], [W, 0]].forEach(function (q) { r.line([[q[0], q[1], 26], [q[0], q[1], zc]], MUTE, 1, false, null, [6, 5]); });
      r.ctx.globalAlpha = 1;
    }
    r.part(chassis); r.part(fans, internal); r.part(bp, internal); r.part([cover]); r.part(plate);
  }

  // ------------------------------------------------------------------ scene 2: a rack fills up, one solution area at a time
  var RACK_DEV = [  // [solution 0..6, U position, U height, kind] — installed bottom to top in solution order
    [0, 1, 1, 'switch'], [0, 2, 1, 'patch'], [1, 4, 1, 'firewall'], [2, 6, 1, 'codec'], [3, 8, 2, 'nvr'],
    [4, 11, 2, 'server'], [4, 13, 2, 'server'], [4, 15, 2, 'storage'], [5, 18, 1, 'kvm'], [6, 20, 3, 'ups']
  ];
  var RACK_ORDER = [0, 1, 2, 3, 4, 5, 6];
  function rackFront(r, b, kind, lit) {
    var x = b.x, X = b.x + b.w, Y = b.y + b.d, z = b.z, Z = b.z + b.h, f = [], i;
    var rect = function (x0, z0, w, h, s, fill, lw) { f.push(function (r) { r.line([[x0, Y, z0], [x0 + w, Y, z0], [x0 + w, Y, z0 + h], [x0, Y, z0 + h]], s || INK, lw || 0.9, true, fill || '#fff'); }); };
    var led = function (x0, z0) { f.push(function (r) { r.line([[x0, Y, z0], [x0 + 3, Y, z0], [x0 + 3, Y, z0 + 2], [x0, Y, z0 + 2]], lit ? OR : MUTE, 0.8, true, lit ? OR : '#fff'); }); };
    if (kind === 'ups') { rect(x + 8, z + 18, 22, 12, INK, '#fff'); for (i = 0; i < 6; i++) rect(x + 40 + i * 11, z + 6, 7, 24, INK, '#FAFAFA', 0.7); led(X - 14, z + 26); }
    if (kind === 'server') { for (i = 0; i < 8; i++) rect(x + 6 + i * 10, z + 4, 8, 15, INK, '#fff', 0.7); led(X - 14, z + 14); }
    if (kind === 'storage') { for (i = 0; i < 4; i++) for (var j = 0; j < 3; j++) rect(x + 6 + i * 18, z + 3 + j * 6.4, 16, 5, INK, '#fff', 0.6); led(X - 14, z + 14); }
    if (kind === 'kvm') { rect(x + 30, z + 3, 50, 6, INK, '#FAFAFA'); led(X - 14, z + 5); }
    if (kind === 'nvr') { for (i = 0; i < 4; i++) rect(x + 8 + i * 14, z + 5, 12, 14, INK, '#fff', 0.7); rect(x + 66, z + 10, 18, 6, INK, '#FAFAFA', 0.7); led(X - 14, z + 14); }
    if (kind === 'codec') { for (i = 0; i < 5; i++) f.push((function (cx) { return function (r) { var a = [], n = 12; for (var q = 0; q < n; q++) a.push([cx + 2.4 * Math.cos(q * Math.PI / 6), Y, z + 6 + 2.4 * Math.sin(q * Math.PI / 6)]); r.line(a, INK, 0.8, true, '#fff'); }; })(x + 14 + i * 9)); led(X - 14, z + 5); }
    if (kind === 'firewall') { for (i = 0; i < 8; i++) rect(x + 8 + i * 8, z + 3, 6, 6, INK, '#fff', 0.7); rect(x + 76, z + 3.5, 10, 5, OR, SOFT, 0.8); led(X - 14, z + 5); }
    if (kind === 'switch') { for (i = 0; i < 12; i++) { rect(x + 6 + i * 6.3, z + 6.2, 5, 4, INK, '#fff', 0.6); rect(x + 6 + i * 6.3, z + 1.6, 5, 4, INK, '#fff', 0.6); } for (i = 0; i < 2; i++) rect(x + 86 + i * 8, z + 4, 6, 4, OR, SOFT, 0.7); }
    if (kind === 'patch') { for (i = 0; i < 16; i++) rect(x + 6 + i * 6, z + 3.5, 4.4, 5, INK, '#fff', 0.6); }
    b.dec.front = f;
  }
  function rack(r, t) {
    var yaw = -24 + 46 * seg(t, 0, 1), U = 12, W = 130, D = 150, H = 24 * U + 8;
    var k = 2.2 - 0.06 * seg(t, 0, 0.12) + 0.03 * seg(t, 0.85, 1);
    r.cam(yaw, 20, k, 600, 460, W / 2, D / 2, H / 2 - 10);
    // structure
    var post = function (x, y) { return new Box(x, y, 0, 8, 8, H); };
    var structure = [
      new Box(-4, -4, -14, W + 8, D + 8, 14, { top: '#FAFAFA' }),                 // plinth
      post(0, 0), post(W - 8, 0), post(0, D - 8), post(W - 8, D - 8),
      new Box(0, 0, H, W, 8, 6), new Box(0, D - 8, H, W, 8, 6),                    // top rails front/back
      new Box(0, 8, H, 8, D - 16, 6), new Box(W - 8, 8, H, 8, D - 16, 6),          // top rails sides
      new Box(0, 8, 0, 8, D - 16, 6), new Box(W - 8, 8, 0, 8, D - 16, 6)           // bottom rails sides
    ];
    var cd = r.depth(W / 2, D / 2, H / 2);
    var far = [], near = [];
    structure.forEach(function (b, i) {
      if (i === 0) return;
      var c = b.centre(); (r.depth(c[0], c[1], c[2]) < cd ? far : near).push(b);
    });
    r.part([structure[0]]);
    // U marks on the back-left post's front
    r.part(far, 1, false, true);
    // devices
    var step = 0.115, start = 0.08, active = -1;
    var state = RACK_ORDER.map(function (g, n) {
      var a = start + n * step, e = seg(t, a, a + step * 0.8);
      if (t >= a && t < a + step) active = g;
      return { g: g, e: e };
    });
    var eOf = function (g) { for (var i = 0; i < state.length; i++) if (state[i].g === g) return state[i].e; };
    var falling = [];
    RACK_DEV.forEach(function (d) {
      var e = eOf(d[0]); if (e <= 0.001) return;
      var drop = (1 - e) * 340, b = new Box(10, 14, 6 + d[1] * U + drop, W - 20, D - 26, d[2] * U - 1.5);
      rackFront(r, b, d[3], e > 0.999);
      var item = { b: b, op: Math.min(1, e * 2.5), hl: d[0] === active && t < 0.92 };
      if (e < 0.999) falling.push(item); else r.part([b], item.op, item.hl);
    });
    falling.forEach(function (it) { r.part([it.b], it.op, it.hl); });
    r.part(near, 1, false, true);
    // dimension line on the left
    var dz = (1 - seg(t, 0, 0.1));
    r.ctx.globalAlpha = 1 - dz;
    var a = r.p(-26, D, 0), b2 = r.p(-26, D, H), g = r.ctx;
    g.strokeStyle = MUTE; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); g.stroke();
    [a, b2].forEach(function (q) { g.beginPath(); g.moveTo(q[0] - 6, q[1]); g.lineTo(q[0] + 6, q[1]); g.stroke(); });
    g.save(); g.translate((a[0] + b2[0]) / 2 - 10, (a[1] + b2[1]) / 2); g.rotate(-Math.PI / 2);
    g.fillStyle = '#71717A'; g.font = '500 12px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText('24U · 600 × 1000', 0, 0); g.restore();
    g.globalAlpha = 1;
    return active;
  }

  // ------------------------------------------------------------------ scene 3: a floor plan rises into a connected office
  function office(r, t) {
    var elev = 89 - 56 * seg(t, 0.08, 0.42), yaw = 0 + 34 * seg(t, 0.08, 0.5) + 8 * seg(t, 0.75, 1);
    var k = 2.2 - 0.1 * seg(t, 0.08, 0.42), Wd = 380, Dp = 250;
    r.cam(yaw, elev, k, 690 - 90 * seg(t, 0.08, 0.42), 450 + 30 * seg(t, 0.08, 0.42), Wd / 2, Dp / 2, 20);
    var wh = 3 + 41 * seg(t, 0.16, 0.42), T = 5;
    r.part([new Box(-8, -8, -8, Wd + 16, Dp + 16, 8, { top: '#FAFAFA' })]);
    // floor plan grid + room labels (fade as it rises)
    var g = r.ctx, lab = 1 - seg(t, 0.2, 0.4);
    g.globalAlpha = 0.6;
    for (var gx = 20; gx < Wd; gx += 20) r.line([[gx, 0, 0], [gx, Dp, 0]], '#EDEDEF', 0.6);
    for (var gy = 20; gy < Dp; gy += 20) r.line([[0, gy, 0], [Wd, gy, 0]], '#EDEDEF', 0.6);
    g.globalAlpha = 1;
    // coverage rings and camera views on the floor
    var cov = seg(t, 0.5, 0.72), aps = [[95, 175], [235, 175], [320, 70]];
    if (cov > 0) aps.forEach(function (a) {
      for (var q = 1; q <= 3; q++) { g.globalAlpha = cov * (0.75 - q * 0.18); r.line(r.ring(a[0], a[1], 0.5, 22 * q * cov, 48), OR, 1, true, null, [4, 4]); }
      g.globalAlpha = 1;
    });
    var cams = [[6, 6, 50, 30], [Wd - 6, Dp - 6, 230, 210]];
    if (cov > 0) cams.forEach(function (c) {
      var a0 = c[2] * D2R, a1 = c[3] * D2R, L = 90 * cov;
      g.globalAlpha = 0.8 * cov;
      r.line([[c[0], c[1], 0.5], [c[0] + L * Math.cos(a0), c[1] + L * Math.sin(a0), 0.5], [c[0] + L * Math.cos(a1), c[1] + L * Math.sin(a1), 0.5]], OR, 0.9, true, 'rgba(234,88,12,0.06)', [3, 3]);
      g.globalAlpha = 1;
    });
    // cable runs from the rack
    var rk = [40, 40], runs = [
      [[rk[0], rk[1] + 18, 0.6], [rk[0], 120, 0.6], [95, 120, 0.6], [95, 175, 0.6]],
      [[rk[0], rk[1] + 18, 0.6], [rk[0], 120, 0.6], [235, 120, 0.6], [235, 175, 0.6]],
      [[rk[0] + 14, rk[1], 0.6], [320, rk[1], 0.6], [320, 70, 0.6]],
      [[rk[0], rk[1] + 18, 0.6], [rk[0], 120, 0.6], [180, 120, 0.6], [180, 205, 0.6], [300, 205, 0.6]]
    ];
    var cab = seg(t, 0.44, 0.66);
    if (cab > 0) runs.forEach(function (p) { r.line(r.partial(p, cab), OR, 2, false); });
    // walls (split in pieces for clean depth order), furniture, rack
    var walls = [], wall = function (x, y, w, d) {
      var n = Math.max(1, Math.round(Math.max(w, d) / 50));
      for (var i = 0; i < n; i++) walls.push(w > d ? new Box(x + i * w / n, y, 0, w / n, d, wh) : new Box(x, y + i * d / n, 0, w, d / n, wh));
    };
    wall(0, 0, Wd, T); wall(0, Dp - T, 150, T); wall(190, Dp - T, Wd - 190, T); wall(0, T, T, Dp - 2 * T); wall(Wd - T, T, T, Dp - 2 * T);
    wall(90, T, T, 55); wall(T, 90, 60, T);                       // server room
    wall(140, 140, T, Dp - 140 - T); wall(T, 140, 80, T);          // meeting room
    wall(270, T, T, 70); wall(270, 105, 110 - T, T);                // cabin
    var fo = seg(t, 0.36, 0.52), furn = [];
    if (fo > 0) {
      var dz = (1 - fo) * 40;
      for (var row = 0; row < 2; row++) for (var col = 0; col < 3; col++)
        furn.push(new Box(170 + col * 32, 150 + row * 44 + 0, dz, 28, 18, 13));
      furn.push(new Box(30, 180, dz, 70, 30, 13), new Box(300, 30, dz, 45, 22, 13));
    }
    var rackBox = new Box(rk[0] - 14, rk[1] - 14, (1 - fo) * 40, 28, 28, 40 * Math.max(0.05, fo), { top: SOFT, front: SOFT, side: '#FED7AA', stroke: OR });
    var all = walls.concat(furn); if (fo > 0) all.push(rackBox);
    g.globalAlpha = 1;
    var sorted = r.sortDepth(all), fur = furn.concat([rackBox]);
    sorted.forEach(function (b) {
      var isF = fur.indexOf(b) >= 0;
      g.globalAlpha = isF ? fo : 1; r.box(b); g.globalAlpha = 1;
    });
    // access points + cameras on top
    var apz = wh + 8;
    if (cov > 0) aps.forEach(function (a) {
      g.globalAlpha = Math.min(1, cov * 3);
      r.line(r.ring(a[0], a[1], apz, 6, 18), OR, 1.4, true, SOFT);
      r.line([[a[0], a[1], 0.5], [a[0], a[1], apz]], OR, 0.8, false, null, [2, 3]);
      g.globalAlpha = 1;
    });
    // labels on the plan (only while it is still a plan)
    if (lab > 0.02) {
      g.globalAlpha = lab; g.fillStyle = '#71717A'; g.font = '500 11px "JetBrains Mono", monospace'; g.textAlign = 'center';
      [['SERVER', 45, 55], ['MEETING', 70, 200], ['OPEN OFFICE', 210, 120], ['CABIN', 325, 55]].forEach(function (l) {
        var q = r.p(l[1], l[2], 1); g.fillText(l[0], q[0], q[1]);
      });
      g.globalAlpha = 1;
    }
  }

  window.AxScenes = {
    switch: function (r, t) { sw(r, t); },
    rack: function (r, t) { return rack(r, t); },
    office: function (r, t) { office(r, t); },
    Renderer: R
  };
})();
