/* Draws the coconut-to-oil story on a canvas. One coconut falls from machine to machine down a tall
   "shaft" while the view follows it. Everything depends only on T (how far the visitor has scrolled,
   0-10) plus a little clock time for shaking, glow and flowing oil, so scrolling back plays it backwards.

   Numbers like at("press", 0.5, 0.06) are places on a machine's picture, as fractions of its width and
   height. If a picture in assets/images/story is replaced, these need checking again. */

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lin = (a, b, v) => clamp((v - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const TAU = Math.PI * 2;

/* cv: the canvas. im: { name: HTMLImageElement } for every picture in assets/images/story. */
export function createScene(cv, im) {
  const cx = cv.getContext("2d");
  let W, H, dpr, wide, PX, MH, T = 0, clock = 0;
  const M = {}; // where each machine stands: { x, y, w, h }

  // Pictures load while the story is already running: anything not there yet is left out.
  const ready = (img) => img && img.complete && img.naturalWidth > 0;
  const put = (img, x, y, w, h) => ready(img) && cx.drawImage(img, x, y, w, h);
  function openFrame(k) {
    for (let i = k; i >= 0; i--) { const img = im["open" + String(i).padStart(2, "0")]; if (ready(img)) return img; }
    return null;
  }

  const RATIO = { dryer: 1145 / 1150, cutter: 1339 / 2084, press: 1563 / 1776, filter: 1070 / 1150 };
  // Scene centres down the "shaft", in screen heights.
  const STEP = 1.3, CAM = [[0, 0], [2.0, 0], [2.9, 1], [4.1, 1], [4.9, 2], [5.7, 2], [6.4, 3], [7.5, 3], [8.1, 4], [8.8, 4], [9.35, 5], [10, 5]];

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; wide = W > H * 1.05; // same split as the container query in story.css
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    PX = wide ? W * 0.655 : W * 0.5;
    const maxW = wide ? W * 0.5 : W * 0.86, maxH = wide ? H * 0.78 : H * 0.52;
    // share of the space each machine takes, and where its entry point sits
    const size = { dryer: 0.98, cutter: 1, press: 0.96, filter: 1 };
    const enter = { dryer: 0.6, cutter: 0.45, press: 0.46, filter: 0.6 };
    Object.keys(RATIO).forEach((k, i) => {
      const h = Math.min(maxH, maxW / RATIO[k]) * size[k], w = h * RATIO[k];
      M[k] = { w, h, x: PX - w * enter[k], y: (i + 1) * STEP * H - h / 2 };
      if (!wide) M[k].x = PX - w / 2;
    });
    MH = Math.min(maxH, maxW);
  }
  const at = (k, fx, fy) => [M[k].x + M[k].w * fx, M[k].y + M[k].h * fy];
  function camY(t) {
    for (let i = 1; i < CAM.length; i++) if (t <= CAM[i][0]) {
      const [a, u] = CAM[i - 1], [b, v] = CAM[i];
      return mix(u, v, ss(a, b, t)) * STEP * H;
    }
    return 5 * STEP * H;
  }
  // the view also slides sideways so the bottle ends up in the middle
  const camX = (t) => ss(8.75, 9.4, t) * (bottle().x - PX);
  function sprite(img, x, y, size, rot = 0, alpha = 1, sq = 1) {
    if (alpha <= 0 || !ready(img)) return;
    cx.save(); cx.globalAlpha *= alpha; cx.translate(x, y); cx.rotate(rot); cx.scale(1, sq);
    const w = size, h = size * img.height / img.width; cx.drawImage(img, -w / 2, -h / 2, w, h); cx.restore();
  }
  function poly(k, pts) { cx.beginPath(); pts.forEach((p, i) => { const [x, y] = at(k, p[0], p[1]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.closePath(); }
  function machine(k, shake = 0) {
    const m = M[k], s = MH * 0.0022 * shake, dx = Math.sin(clock * 71) * s, dy = Math.sin(clock * 93 + 1) * s;
    // floor shadow
    cx.save(); const fy = m.y + m.h * (k === "press" ? 1.0 : 0.975); cx.translate(m.x + m.w * 0.5, fy); cx.scale(1, 0.13);
    const g = cx.createRadialGradient(0, 0, 0, 0, 0, m.w * 0.62); g.addColorStop(0, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)");
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, m.w * 0.62, 0, TAU); cx.fill(); cx.restore();
    put(im[k], m.x + dx, m.y + dy, m.w, m.h);
  }
  /* Repeating pieces moving along a path. head/tail 0-1: how far the stream has started / finished. */
  function pieces(n, head, tail, speed, fn) {
    if (head <= 0 || tail >= 1) return;
    for (let i = 0; i < n; i++) {
      const u = (i * 0.61803 + hash(i) * 0.03 + T * 0.9 + clock * speed) % 1; // golden ratio: evenly spread
      if (u <= head && u >= tail) fn(u, i);
    }
  }
  const fade = (u, a = 0.05) => clamp(u / a);
  /* A falling ribbon of oil from (x0,y0) to (x1,y1). */
  function oil(x0, y0, x1, y1, w, head, tail, clear = 1) {
    if (head <= tail) return; const n = 64, L = [], R = [], len = Math.abs(y1 - y0), turn = Math.min(.5, w * 3.2 / len);
    for (let i = 0; i <= n; i++) {
      const u = mix(tail, head, 1 - Math.pow(1 - i / n, 2.6)), y = mix(y0, y1, u); // more points near the tip
      const x = mix(x0, x1, Math.sqrt(clamp(u / turn))) + Math.sin(u * len / (w * 9) - clock * 4) * w * 0.05;
      let r = w * 0.5 * (1 - 0.32 * Math.sqrt(u)) * (1 + 0.07 * Math.sin(u * len / (w * 1.7) - clock * 13));
      if (head < 1) { const q = (head - u) * len / (w * 1.1); r *= q < 1 ? Math.sqrt(q * (2 - q)) * 1.18 : 1 + .18 * Math.exp(1 - q); }
      if (tail > 0) { const q = (u - tail) * len / (w * 7); r *= Math.sqrt(clamp(q)); }
      L.push([x - r, y]); R.unshift([x + r, y]);
    }
    const c = clear ? ["#b36b00", "#ffc02e", "#fff2b8", "#ffb81c", "#a85f00"] : ["#94570a", "#e09a1f", "#ffd873", "#e0991f", "#8a500c"];
    const g = cx.createLinearGradient(x1 - w * .5, 0, x1 + w * .5, 0); [0, .3, .42, .62, 1].forEach((s, i) => g.addColorStop(s, c[i]));
    cx.fillStyle = g; cx.beginPath(); [...L, ...R].forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill();
  }
  function glow(x, y, r, color, a) {
    if (a <= 0) return; cx.save(); cx.globalAlpha = a; const g = cx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); cx.restore();
  }

  /* ---- scenes ---- */
  function coconut() {
    const t = lin(0.7, 1.75, T), k = Math.min(19, Math.round(ss(0, 1, t) * 19)), fall = ss(1.85, 2.5, T);
    if (T > 2.6) return;
    const w = MH * 1.28, idle = 1 - ss(0.5, 1, T), y0 = wide ? 0 : -H * 0.1;
    const x = PX, y = y0 + Math.sin(clock * 1.3) * H * 0.012 * idle + fall * fall * H * 0.2;
    const hit = Math.exp(-Math.pow((T - 0.78) * 16, 2));
    glow(x, y, w * 0.62, "rgba(255,201,40,.42)", 0.25 + hit * 0.9);
    cx.save(); cx.translate(x + Math.sin(clock * 60) * hit * 5, y); cx.rotate(Math.sin(clock * 0.9) * 0.05 * idle);
    cx.globalAlpha = 1 - ss(1.95, 2.35, T);
    const s = w * (1 - 0.25 * fall); put(openFrame(k), -s / 2, -s * 400 / 720 / 2, s, s * 400 / 720); cx.restore();
    // chips of shell when it cracks
    const b = lin(0.76, 1.5, T);
    if (b > 0 && b < 1) for (let i = 0; i < 16; i++) {
      const a = hash(i) * TAU, v = (0.35 + hash(i + 40) * 0.6) * w * 0.8;
      sprite(im.copra2, x + Math.cos(a) * v * b, y + Math.sin(a) * v * b * 0.7 + b * b * H * 0.4, w * (0.015 + 0.02 * hash(i + 9)), a + b * 6, 1 - b);
    }
  }
  const SHELF = [[.153, .118], [.199, .173], [.276, .245], [.330, .300], [.400, .366], [.459, .425], [.515, .484], [.575, .540], [.628, .596], [.689, .652], [.748, .708], [.809, .763]];
  const CAVITY = [[.590, .098], [.838, .052], [.838, .72], [.592, .82]];
  function freshFall() {
    const head = lin(1.9, 2.7, T), tail = lin(2.7, 3.15, T), [ex, ey] = at("dryer", 0.71, 0.42);
    pieces(13, head, tail, 0.10, (u, i) => {
      const s = MH * mix(0.24, 0.05, u * u), sx = PX + (hash(i + 3) - 0.5) * MH * 1.0;
      const x = mix(sx, ex, ss(0.1, 0.95, u)), y = mix(-H * 0.1, ey + (hash(i + 7) - 0.5) * M.dryer.h * 0.45, Math.pow(u, 1.35));
      sprite(im[i % 2 ? "half" : "half2"], x, y, s, (hash(i + 5) - 0.5) * 2 + u * 5 * (i % 2 ? 1 : -1), Math.min(fade(u, 0.12), clamp((1 - u) * 9)));
    });
  }
  function dryer() {
    machine("dryer"); const m = M.dryer, heat = ss(2.95, 3.4, T) * (1 - ss(4.1, 4.7, T)), dry = ss(3.15, 3.95, T), out = lin(4.0, 4.5, T);
    cx.save(); poly("dryer", CAVITY); cx.clip();
    SHELF.forEach(([a, b], r) => {
      for (let i = 0; i < 5; i++) {
        const on = ss(2.35 + 0.05 * r + 0.03 * i, 2.55 + 0.05 * r + 0.03 * i, T) * (1 - ss(out < 1 ? 0.5 : 0, 1, out * 1.6 - (11 - r) * 0.05));
        if (on <= 0) continue; const f = (i + 0.5) / 5, [x, y] = at("dryer", mix(0.60, 0.80, f), mix(a, b, f));
        const s = m.w * 0.047, dy = -s * 0.23 - (1 - on) * s * 0.7;
        sprite(im.tray, x, y + dy, s, 0, on * (1 - dry)); sprite(im.trayc, x, y + dy, s, 0, on * dry);
      }
    });
    if (heat > 0) {
      cx.globalCompositeOperation = "screen"; const p = 0.85 + 0.15 * Math.sin(clock * 3), [gx, gy] = at("dryer", .7, .45);
      glow(gx, gy, m.h * 0.6, "rgba(255,110,20,.75)", heat * p);
      for (let i = 0; i < 12; i++) { const u = (hash(i + 60) + clock * 0.22) % 1, [x, y] = at("dryer", .61 + hash(i) * .2, .82 - u * .75); glow(x + Math.sin(u * 9 + i) * 6, y, m.w * 0.05, "rgba(255,190,90,.55)", heat * Math.sin(u * Math.PI)); }
    }
    cx.restore();
    if (heat > 0) { const [gx, gy] = at("dryer", .72, .45); cx.save(); cx.globalCompositeOperation = "screen"; glow(gx, gy, m.h * 0.75, "rgba(255,120,30,.30)", heat); cx.restore(); }
  }
  // everything above the hopper's front edge (and not in front of the raised cover)
  const LIP = [[-3, -9], [-3, .061], [.085, .061], [.345, .104], [.513, .089], [.513, .002], [.70, .002], [3, -9]];
  function copraFall() {
    const head = lin(4.05, 4.75, T), tail = lin(4.95, 5.4, T), [ex, ey] = at("cutter", 0.30, 0.10), [ax, ay] = at("dryer", 0.71, 0.60);
    cx.save(); poly("cutter", LIP); cx.clip();
    pieces(24, head, tail, 0.16, (u, i) => {
      const x = mix(ax + (hash(i) - 0.5) * M.dryer.w * 0.2, ex + (hash(i + 2) - 0.5) * M.cutter.w * 0.26, ss(0, 0.85, u)) + Math.sin(u * Math.PI) * (hash(i + 4) - 0.3) * MH * 0.16;
      const y = mix(ay + (hash(i + 7) - 0.5) * M.dryer.h * 0.4, ey, Math.pow(u, 1.5));
      sprite(im["copra" + (i % 3)], x, y, MH * mix(0.05, 0.13, ss(0, 0.35, u)), hash(i + 5) * TAU + u * 5 * (i % 2 ? 1 : -1), fade(u, 0.12));
    });
    // the pile in the hopper
    const pile = ss(4.7, 5.05, T) * (1 - ss(5.35, 5.8, T));
    if (pile > 0) for (let i = 0; i < 9; i++) { const [x, y] = at("cutter", .16 + (i % 5) * .075 + hash(i) * .03, .072 - (i > 4 ? .018 : 0) + (1 - pile) * .05 + Math.sin(clock * 30 + i) * .001); sprite(im["copra" + (i % 3)], x, y, MH * 0.10, hash(i + 5) * TAU); }
    cx.restore();
  }
  /* The cloth bag under the cutter fills out and shakes while pieces drop into it. */
  const BAG = [[.455, .575], [.80, .525], [.795, .79], [.72, .815], [.62, .85], [.50, .868], [.462, .858]];
  function cutter() {
    const run = ss(4.95, 5.2, T) * (1 - ss(6.5, 6.8, T)); machine("cutter", run); if (!run) return;
    const m = M.cutter, full = ss(5.0, 5.4, T) * (1 - ss(6.0, 6.5, T)), [bx, by] = at("cutter", .625, .56);
    cx.save(); poly("cutter", BAG); cx.clip(); cx.translate(bx, by); cx.scale(1 + .05 * full + .012 * run * Math.sin(clock * 23), 1); cx.translate(-bx, -by); put(im.cutter, m.x, m.y, m.w, m.h);
    const g = cx.createLinearGradient(m.x + m.w * .45, 0, m.x + m.w * .8, 0); g.addColorStop(0, "rgba(90,60,30,.28)"); g.addColorStop(.45, "rgba(255,240,215,.16)"); g.addColorStop(1, "rgba(90,60,30,.34)");
    cx.globalAlpha = full; cx.fillStyle = g; cx.fillRect(m.x, m.y, m.w, m.h);
    cx.restore();
  }
  function chipsFall() {
    const head = lin(5.15, 6.45, T), tail = lin(6.6, 7.2, T), [ex, ey] = at("press", 0.40, 0.06);
    cx.save(); poly("cutter", [[-3, .862], [.455, .862], [.52, .864], [.62, .848], [.70, .815], [.79, .787], [.80, .787], [4, .787], [4, 9], [-3, 9]]); cx.clip();
    pieces(64, head, tail, 0.12, (u, i) => {
      const [ax, ay] = at("cutter", .50 + hash(i) * .25, .79);
      const side = (hash(i + 8) - 0.5) * MH * 0.2 * Math.sin(Math.PI * clamp(u * 1.1));
      const x = mix(ax, ex + (hash(i + 2) - 0.5) * M.press.w * 0.36, ss(0.05, 1, u)) + side, y = mix(ay, ey, Math.pow(u, 1.35));
      sprite(im["chip" + (i % 5)], x, y, MH * (0.045 + 0.028 * hash(i + 3)), hash(i + 5) * TAU + u * 9 * (i % 2 ? 1 : -1));
    });
    cx.restore();
  }
  /* The bowl stands under the slide. Size and place are fractions of the press picture. */
  const POT = { w: .36, cx: .512, rim: .868, ratio: 405 / 674, oy: .2543, rx: .4228, ry: .163 };
  function pot() { const m = M.press, w = m.w * POT.w, h = w * POT.ratio; return { w, h, x: m.x + m.w * POT.cx - w / 2, y: m.y + m.h * POT.rim - h * POT.oy, ox: m.x + m.w * POT.cx, oy: m.y + m.h * POT.rim, rx: w * POT.rx, ry: h * POT.ry }; }
  /* Oil on the slide: a thin sheet that runs down from the screw and gathers at the lip. */
  function slide(head, tail) {
    if (head <= tail) return; const m = M.press, n = 46, L = [], R = [], C = [];
    for (let i = 0; i <= n; i++) {
      const u = mix(tail, head, i / n), fx = mix(.335, .512, u), fy = mix(.388, .7675, u);
      let hw = mix(.036, .031, u) * (1 - .22 * Math.sin(Math.PI * u));
      hw *= 1 + .045 * Math.sin(u * 13 - clock * 5) + .025 * Math.sin(u * 37 - clock * 9);
      if (head < 1) hw *= Math.sqrt(clamp((head - u) * 9)); if (tail > 0) hw *= Math.sqrt(clamp((u - tail) * 5));
      const [x, y] = at("press", fx, fy), sk = m.h * .020 / .05 * hw; // the slide is seen at an angle
      L.push([x - m.w * hw, y + sk * .5]); R.unshift([x + m.w * hw, y - sk * .5]); C.push([x, y, hw]);
    }
    cx.save(); poly("press", [[.215, .391], [.40, .391], [.425, .40], [.578, .757], [.435, .778]]); cx.clip();
    const path = () => { cx.beginPath(); [...L, ...R].forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); };
    const [gx0, gy0] = at("press", .40, .60), [gx1, gy1] = at("press", .49, .565), g = cx.createLinearGradient(gx0, gy0, gx1, gy1);
    [["#9a5c0a", 0], ["#e09a1f", .25], ["#ffd873", .48], ["#e8a52a", .7], ["#94570a", 1]].forEach(([c, s]) => g.addColorStop(s, c));
    cx.shadowColor = "rgba(40,20,0,.5)"; cx.shadowBlur = m.w * .012; cx.globalAlpha = .88; path(); cx.fillStyle = g; cx.fill(); cx.shadowBlur = 0; path(); cx.clip();
    // light running down with the flow
    for (let i = 0; i < 9; i++) { const u = (i / 9 + clock * .55) % 1; if (u > head || u < tail) continue; const k = Math.floor((u - tail) / (head - tail) * n), c = C[k]; if (!c) continue;
      cx.save(); cx.translate(c[0] + (hash(i) - .5) * m.w * c[2], c[1]); cx.rotate(1.13); cx.globalAlpha = .55 * Math.sin(Math.PI * u); cx.fillStyle = "#fff0b5"; cx.beginPath(); cx.ellipse(0, 0, m.w * .032, m.w * .0045, 0, 0, TAU); cx.fill(); cx.restore(); }
    cx.restore();
  }
  function press() {
    const run = ss(6.35, 6.6, T) * (1 - ss(7.7, 8, T)), m = M.press, p = pot(); machine("press", run);
    const down = lin(6.5, 6.85, T), dry = lin(7.55, 7.85, T), fill = ss(6.95, 7.65, T), head = lin(6.83, 6.93, T), tail = lin(7.83, 7.92, T);
    slide(down, dry);
    // bowl, its shadow, and the oil rising inside it
    cx.save(); cx.translate(p.ox, p.y + p.h * .965); cx.scale(1, .16); const sh = cx.createRadialGradient(0, 0, 0, 0, 0, p.w * .7); sh.addColorStop(0, "rgba(0,0,0,.75)"); sh.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = sh; cx.beginPath(); cx.arc(0, 0, p.w * .7, 0, TAU); cx.fill(); cx.restore();
    put(im.pot, p.x, p.y, p.w, p.h);
    const sy = p.oy + p.h * (.30 * (1 - fill) + .035), top = sy - p.ry * .15;
    cx.save(); cx.beginPath(); cx.ellipse(p.ox, p.oy, p.rx, p.ry, .022, 0, TAU); cx.clip();
    if (fill > 0) {
      const g = cx.createLinearGradient(p.ox - p.rx, 0, p.ox + p.rx, 0); [["#7a4508", 0], ["#d99322", .3], ["#ffd070", .55], ["#e0a030", .75], ["#8a500c", 1]].forEach(([c, s]) => g.addColorStop(s, c));
      cx.fillStyle = g; cx.beginPath(); cx.ellipse(p.ox, sy, p.rx, p.ry, .022, 0, TAU); cx.fill();
      if (tail < 1) for (let i = 0; i < 3; i++) { const u = (clock * .8 + i / 3) % 1; cx.globalAlpha = (1 - u) * .8; cx.strokeStyle = "rgba(255,240,185,.8)"; cx.lineWidth = Math.max(1, m.w * .003); cx.beginPath(); cx.ellipse(p.ox, top, p.rx * .7 * u, p.ry * .7 * u, 0, 0, TAU); cx.stroke(); }
    }
    cx.restore();
    // off the lip and into the bowl
    const [lx, ly] = at("press", .512, .762); cx.save(); cx.beginPath(); cx.rect(p.x, ly - 4, p.w, Math.min(top, p.oy + p.ry * .85) - ly + 4 + p.ry * .1); cx.clip(); oil(lx, ly, lx, top + p.ry * .1, m.w * .060, head, tail, 0); cx.restore();
  }
  function pour() { // pressed oil runs on to the filter
    const p = pot(), x0 = p.ox, y0 = p.y + p.h * .8, y1 = at("filter", 0, .12)[1];
    oil(x0, y0, x0, y1, MH * .042, lin(7.62, 8.15, T), lin(8.5, 8.95, T), 0);
  }
  const TAPS = [[140, 395], [203, 405], [252, 393], [297, 395], [353, 398], [400, 398], [448, 400], [508, 400], [543, 402], [585, 397]].map(([x, y]) => [.5 + x / 1561, y / 1677]);
  function filter() {
    machine("filter", 0.35 * ss(8, 8.3, T) * (1 - ss(9, 9.3, T))); const m = M.filter;
    TAPS.forEach(([fx, fy], i) => { const [x, y] = at("filter", fx, fy), yb = m.y + m.h * mix(.284, .293, i / 9); oil(x, y, x, yb, m.w * .0125, lin(8.2 + i * .025, 8.35 + i * .025, T), lin(9.55, 9.8, T), 1); });
  }
  const bottle = () => { const h = MH * (wide ? .86 : .8), w = h * .36, x = at("filter", .943, 0)[0] + MH * .045, y = 5 * STEP * H + H * (wide ? .40 : .20) - h; return { x, y, w, h }; };
  function clearStream() {
    const b = bottle(), [x0, y0] = at("filter", .943, .383), fill = ss(9.2, 9.85, T), bottom = b.y + b.h * mix(.95, .36, fill);
    const y1 = bottom;
    const head = lin(8.45, 9.3, T), tail = lin(9.72, 9.92, T); if (head <= tail) return;
    oil(x0, y0, b.x, y1, MH * .03, head, tail, 1);
  }
  function bottleShape(b, pad = 0) {
    const w = b.w / 2 - pad, x = b.x, y = b.y, h = b.h, n = b.w * .17 - pad * .6, r = b.w * .12;
    cx.beginPath(); cx.moveTo(x - n, y + h * .03); cx.lineTo(x - n, y + h * .17);
    cx.bezierCurveTo(x - n, y + h * .27, x - w, y + h * .24, x - w, y + h * .38); cx.lineTo(x - w, y + h - r - pad);
    cx.quadraticCurveTo(x - w, y + h - pad, x - w + r, y + h - pad); cx.lineTo(x + w - r, y + h - pad); cx.quadraticCurveTo(x + w, y + h - pad, x + w, y + h - r - pad);
    cx.lineTo(x + w, y + h * .38); cx.bezierCurveTo(x + w, y + h * .24, x + n, y + h * .27, x + n, y + h * .17); cx.lineTo(x + n, y + h * .03); cx.closePath();
  }
  function bottleBack(b) {
    const a = ss(8.7, 9.1, T); if (!a) return;
    glow(b.x, b.y + b.h * .6, b.h * 1.05, "rgba(255,190,40,.40)", ss(9.3, 9.95, T));
    cx.save(); cx.translate(b.x, b.y + b.h); cx.scale(1, .13); const g = cx.createRadialGradient(0, 0, 0, 0, 0, b.w * 1.5); g.addColorStop(0, "rgba(0,0,0,.65)"); g.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, b.w * 1.5, 0, TAU); cx.fill(); cx.restore();
    bottleShape(b); cx.fillStyle = "rgba(255,255,255,.07)"; cx.fill();
  }
  function bottleFront(b) {
    const fill = ss(9.2, 9.85, T), w = b.w / 2;
    if (fill > 0) {
      cx.save(); bottleShape(b, b.w * .035); cx.clip(); const sy = b.y + b.h * mix(.98, .33, fill);
      const g = cx.createLinearGradient(b.x - w, 0, b.x + w, 0); [["#a86200", 0], ["#f0a81a", .16], ["#ffd257", .4], ["#ffc22e", .62], ["#e39812", .85], ["#9a5700", 1]].forEach(([c, s]) => g.addColorStop(s, c));
      cx.globalAlpha = .93; cx.fillStyle = g; cx.fillRect(b.x - w, sy, b.w, b.h); cx.globalAlpha = 1;
      const v = cx.createLinearGradient(0, sy, 0, b.y + b.h); v.addColorStop(0, "rgba(255,244,190,.25)"); v.addColorStop(.5, "rgba(255,200,60,0)"); v.addColorStop(1, "rgba(120,60,0,.35)"); cx.fillStyle = v; cx.fillRect(b.x - w, sy, b.w, b.h);
      cx.fillStyle = "#ffe08a"; cx.beginPath(); cx.ellipse(b.x, sy, w * .96, w * .10, 0, 0, TAU); cx.fill();
      const busy = 1 - ss(9.8, 9.95, T); for (let i = 0; i < 14; i++) { const u = (hash(i) + clock * .4) % 1; cx.globalAlpha = busy * (1 - u) * .7; cx.beginPath(); cx.arc(b.x + (hash(i + 3) - .5) * w * 1.1, sy + (1 - u) * b.h * .16, w * .018 + w * .03 * hash(i + 6), 0, TAU); cx.strokeStyle = "#fff6cf"; cx.lineWidth = 1.2; cx.stroke(); }
      cx.restore();
    }
    // glass
    const a = ss(8.7, 9.1, T); if (!a) return; cx.save(); cx.globalAlpha = a; bottleShape(b); cx.strokeStyle = "rgba(255,255,255,.45)"; cx.lineWidth = Math.max(1.5, b.w * .012); cx.stroke(); cx.clip();
    const s = cx.createLinearGradient(b.x - w, 0, b.x + w, 0); s.addColorStop(.05, "rgba(255,255,255,0)"); s.addColorStop(.11, "rgba(255,255,255,.55)"); s.addColorStop(.19, "rgba(255,255,255,.12)"); s.addColorStop(.24, "rgba(255,255,255,0)"); s.addColorStop(.86, "rgba(255,255,255,0)"); s.addColorStop(.92, "rgba(255,255,255,.3)"); s.addColorStop(.96, "rgba(255,255,255,0)");
    cx.fillStyle = s; cx.fillRect(b.x - w, b.y + b.h * .35, b.w, b.h * .58); cx.restore();
    cx.save(); cx.globalAlpha = a; const n = b.w * .2; cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = Math.max(2, b.w * .02); cx.beginPath(); cx.ellipse(b.x, b.y + b.h * .03, n, n * .24, 0, 0, TAU); cx.stroke(); cx.restore();
    // cork drops in at the end
    const c = ss(9.88, 9.98, T); if (c > 0) { const cw = b.w * .30, ch = b.h * .085, y = b.y - ch * .5 - (1 - c) * H * .25; const g = cx.createLinearGradient(b.x - cw / 2, 0, b.x + cw / 2, 0); g.addColorStop(0, "#8a5f36"); g.addColorStop(.4, "#d9ab74"); g.addColorStop(1, "#7d532d"); cx.globalAlpha = c; cx.fillStyle = g; cx.beginPath(); cx.roundRect(b.x - cw / 2, y, cw, ch, cw * .1); cx.fill(); cx.globalAlpha = 1; }
  }
  function props(b) {
    const a = ss(9.0, 9.5, T); const s = MH * .36;
    sprite(im.half2, b.x + b.w * .98, b.y + b.h - s * .36 + (1 - a) * 60, s, .25, a);
    sprite(im.copra1, b.x - b.w * .88, b.y + b.h - s * .23 + (1 - a) * 60, s * .74, -.35, a);
    sprite(im.chip0, b.x - b.w * .66, b.y + b.h + s * .02, s * .2, .1, a); sprite(im.chip2, b.x + b.w * .62, b.y + b.h + s * .05, s * .17, .5, a);
  }

  function draw(t, seconds) {
    T = t; clock = seconds;
    if (!W || !H) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const cam = camY(T), cyS = wide ? H * .53 : H * .425;
    // spot light behind whatever is on stage
    glow(PX, cyS, MH * 1.05, "rgba(255,255,255,.10)", 1);
    cx.translate(-camX(T), cyS - cam);
    const near = (k) => Math.abs(cam - (M[k].y + M[k].h / 2)) < H * 1.45;
    if (T < 2.7) coconut();
    if (near("dryer")) dryer();
    if (T > 1.8 && T < 3.3) freshFall();
    if (near("cutter")) cutter();
    if (T > 4 && T < 5.9) copraFall();
    if (T > 7.3 && T < 9) pour();          // behind both machines
    if (T > 5.1 && T < 7.3) chipsFall();   // behind the press hopper
    if (near("press")) press();
    if (near("filter")) filter();
    if (T > 8.4) { const b = bottle(); bottleBack(b); clearStream(); bottleFront(b); props(b); }
  }

  return { layout, draw };
}
