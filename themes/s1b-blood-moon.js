// S1B Blood Moon: "eclipse ritual / blood ops". The moon is a radar dish: a
// sweep ring turns around it and lights blips, satellites ride orbital arcs,
// a shadow crawls across it toward totality (ECLIPSE %), and every 9 s a red
// shockwave leaves the moon and sends the embers up in a burst.

const BLOOD = '#ff1744', CORAL = '#ff8a65', EMBER = '#ffab40', ROSE = '#ff6f91', SOOT = '#a65c64';
const INK = '#070204', HOT = '#ffe2d6', PALE = '#f3d2cc', DIM = '#5c1a22';
const L = 290, LB = 96;
const M = 14, MT = 50;                       // HUD edge margin; MT keeps it clear of the tab bar
const ECLIPSE_PERIOD = 48, SHOCK_PERIOD = 9, EMBERS = 90, ASH = 24;
// Relay beacons on the antennas (picture coords) and their names.
const RELAYS = [[.035, .31], [.095, .46], [.165, .44], [.23, .46], [.27, .6], [.30, .70], [.38, .77]];
const BLIPS = ['SAT-3', 'UAV-12', 'RELAY-X', 'DRONE-7', 'ORB-2', 'GHOST', 'NODE-66'];
const LOGS = [['RITE', 'relay mesh summoned 7/7'], ['LUNA', 'lock az 214.7 el 12.3'], ['BLOOD', 'payload armed  sigil ok'],
  ['RITE', 'ritual key 0x66 accepted'], ['ORB', 'sat-3 handshake'], ['BLOOD', 'exfil via moonbounce'],
  ['LUNA', 'umbra contact  t-00:31'], ['ORB', 'uplink 2.4 GHz stable'], ['RITE', 'circle closed  13 nodes']];
const TAGC = { RITE: ROSE, LUNA: CORAL, BLOOD: BLOOD, ORB: EMBER };

const lt = (g, x, y, s, c, a, size, bold) => g.text(x + s.length * size * .3, y, s, c, a, size, bold);
const rt = (g, x, y, s, c, a, size, bold) => g.text(x - s.length * size * .3, y, s, c, a, size, bold);
const hx8 = n => ((n * 2654435761) >>> 0).toString(16).padStart(8, '0').toUpperCase();
const pad = (n, k) => String(n).padStart(k, '0');
const RING = path().arc(0, 0, 1, 0, TAU);
const HEX = (() => { const p = path(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + TAU / 12; k ? p.lineTo(Math.cos(a), Math.sin(a)) : p.moveTo(Math.cos(a), Math.sin(a)); } return p.close(); })();
const ring = (g, x, y, r, c, a, w) => { g.save(); g.translate(x, y); g.scale(r); RING.stroke(c, a, w / r); g.restore(); };

function sigil(g, x, y, s, t) {
  g.glow(x, y, s * 1.8, BLOOD, .2 + .08 * Math.sin(t * 1.4));
  g.save(); g.translate(x, y); g.rotate(t * .2); g.scale(s); HEX.stroke(BLOOD, .95, 2 / s); g.restore();
  g.save(); g.translate(x, y); g.rotate(-t * .33); g.scale(s * .72); HEX.stroke(EMBER, .55, 1.2 / (s * .72)); g.restore();
  g.text(x, y, 'S1B', HOT, .95, s * .5, true);
  rt(g, x - s * 1.4, y - 7, 'S1B GR0UP', BLOOD, .95, 11, true);
  rt(g, x - s * 1.4, y + 7, 'op LiveY // ind4skylivey', CORAL, .75, 9);
}

SCENES['s1b-blood-moon'] = {
  draw(g, t) {
    const W = g.width, H = g.height, S = Math.min(W, H);
    const im = g.image;
    const px = (u) => im ? im.x + u * im.w : u * W, py = (v) => im ? im.y + v * im.h : v * H;
    const sc = im ? im.w : W;
    const mx = px(.82), my = py(.75), R = sc * .108;

    // Eclipse phase: shadow crosses in, holds at totality, slides out.
    const ep = (t % ECLIPSE_PERIOD) / ECLIPSE_PERIOD;
    const ecl = ep < .7 ? smoothstep(0, .7, ep) : ep < .85 ? 1 : 1 - smoothstep(.85, 1, ep);
    const pct = Math.round(ecl * 100), total = pct >= 100;
    const shp = t % SHOCK_PERIOD, shk = Math.floor(t / SHOCK_PERIOD);

    // The moon breathes; at totality its rim burns.
    const pulse = .5 + .5 * Math.sin(t * .8);
    g.glow(mx, my, R * (2 + .2 * pulse), BLOOD, .18 + .1 * pulse + (total ? .2 : 0));
    // Umbra: a dark disc sliding across the face.
    g.circle(mx, my, R * .99, INK, .58 * ecl);               // the face darkens toward totality
    {                                                        // the lit limb shrinks to a thin crescent
      const pts = [], half = lerp(1.5, .25, ecl), wdt = lerp(10, 3, ecl);
      for (let s = 0; s <= 20; s++) { const a = -half + 2 * half * s / 20; pts.push(mx + Math.cos(a) * R * .95, my + Math.sin(a) * R * .95); }
      g.polyline(pts, CORAL, .25 + .25 * (1 - ecl), wdt * .5);
    }
    if (total) ring(g, mx, my, R * 1.01, BLOOD, .55 + .3 * Math.sin(t * 5), 3);

    // Radar around the moon: range rings, a crosshair, the sweep and its wake.
    const R1 = R * 1.35, R2 = R * 1.75, R3 = R * 2.2, sw = t * .9;
    ring(g, mx, my, R1, ROSE, .35, 1);
    ring(g, mx, my, R2, ROSE, .25, 1);
    ring(g, mx, my, R3, BLOOD, .6, 1.8);
    for (let k = 0; k < 36; k++) {                       // degree ticks on the outer ring
      const a = k * TAU / 36, big = k % 3 === 0;
      g.line(mx + Math.cos(a) * R3, my + Math.sin(a) * R3, mx + Math.cos(a) * (R3 + (big ? 9 : 4)), my + Math.sin(a) * (R3 + (big ? 9 : 4)), ROSE, big ? .6 : .3, 1);
    }
    g.line(mx - R3 - 14, my, mx - R * 1.05, my, ROSE, .25, 1);
    g.line(mx, my - R3 - 14, mx, my - R * 1.05, ROSE, .25, 1);
    for (let k = 0; k < 16; k++) {
      const a = sw - k * .05;
      g.line(mx + Math.cos(a) * R * 1.05, my + Math.sin(a) * R * 1.05, mx + Math.cos(a) * R3, my + Math.sin(a) * R3,
        k ? BLOOD : HOT, (k ? .4 : 1) * (1 - k / 16), k ? 3 : 2);
    }
    const run = Math.floor(t / 30);
    for (let i = 0; i < BLIPS.length; i++) {
      const ba = hash(i, run, 3) * TAU, bd = R * (1.2 + .95 * hash(i, run, 4));
      const since = ((sw - ba) % TAU + TAU) % TAU, lit = Math.max(0, 1 - since / 2.4);
      if (lit <= 0) continue;
      const bx = mx + Math.cos(ba) * bd, by = my + Math.sin(ba) * bd;
      g.glow(bx, by, 14, BLOOD, .6 * lit);
      g.circle(bx, by, 3, HOT, lit);
      lt(g, bx + 7, by - 6, BLIPS[i], CORAL, lit * .9, 9, true);
    }

    // Orbital targeting arcs: tilted ellipses, a satellite riding each.
    for (let o = 0; o < 3; o++) {
      const rx = R * (2.6 + o * .55), ry = rx * (.26 + o * .05), rot = -.35 + o * .3;
      const cr = Math.cos(rot), sr = Math.sin(rot), a0 = t * (.18 + o * .07) + o * 2, span = 2.4;
      const pts = [];
      for (let s = 0; s <= 28; s++) {
        const a = a0 - span + span * s / 28, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
        pts.push(mx + ex * cr - ey * sr, my + ex * sr + ey * cr);
      }
      g.polyline(pts, o === 1 ? EMBER : CORAL, .55, 1.4);
      const hxp = pts[pts.length - 2], hyp = pts[pts.length - 1];
      g.glow(hxp, hyp, 16, EMBER, .5);
      g.rect(hxp - 3, hyp - 3, 6, 6, HOT, .95);
      lt(g, hxp + 8, hyp + 8, 'ORB-' + (o + 1), EMBER, .8, 8, true);
    }

    // Shockwave from the moon, two rings, every SHOCK_PERIOD seconds.
    if (shp < 3.2) {
      for (let w = 0; w < 2; w++) {
        const q = (shp - w * .3) / 3; if (q <= 0 || q >= 1) continue;
        ring(g, mx, my, R + q * W * .95, w ? CORAL : BLOOD, (1 - q) * (w ? .4 : .75), w ? 2 : 4);
      }
      if (shp < .6) g.glow(mx, my, R * 2.4, BLOOD, .25 * (1 - shp / .6));
    }

    // Relay beacons on the antennas, answering the pulse.
    for (let i = 0; i < RELAYS.length; i++) {
      const x = px(RELAYS[i][0]), y = py(RELAYS[i][1]);
      const b = (Math.sin(t * 2.2 + i * 1.7) > .3 ? 1 : .25) + (shp < 1 ? (1 - shp) : 0);
      g.glow(x, y, 16, BLOOD, .35 * b);
      g.circle(x, y, 2.4, HOT, Math.min(1, .5 * b + .2));
    }

    // Embers: rise in waves, burst upward with each shockwave.
    const kick = smoothstep(0, 1.6, shp);
    for (let i = 0; i < EMBERS; i++) {
      const rise = 20 + 36 * hash(i, 1), span = H * .92;
      const f = ((hash(i, 2) * span + t * rise + (shk + kick) * 140 * (.5 + hash(i, 6))) % span) / span;
      const side = hash(i, 3), xu = side < .5 ? side * 1.1 * .5 : .55 + (side - .5) * .9;
      const x = xu * W + 40 * noise(i * 1.7, t * .15) * (1 + f), y = H * 1.02 - f * span;
      const mid = Math.abs(x / W - .5) < .2 ? .35 : 1;
      const boost = 1 + 1.4 * (1 - smoothstep(0, 2, shp));
      const a = Math.min(1, (1 - f) * (.6 + .4 * Math.sin(t * (2 + 3 * hash(i, 4)) + i)) * mid * .8 * boost);
      const r = 1.2 + 2.4 * hash(i, 5) * (1 - f * .6), c = f < .35 ? EMBER : f < .65 ? CORAL : ROSE;
      g.circle(x, y, r, c, a);
      if (r > 2.2) g.glow(x, y, r * 4, c, a * .25);
    }
    for (let i = 0; i < ASH; i++) {
      const span = H + 40;
      const y = H + 20 - ((hash(i, 11) * span + t * (8 + 10 * hash(i, 12))) % span);
      const x = ((hash(i, 13) * W + t * 9 + 60 * noise(i, t * .1)) % W + W) % W;
      g.rect(x, y, 2, 2, SOOT, .22);
    }

    // Calm the middle.
    g.glow(W * .45, H * .45, S * .4, INK, .5);

    // Eclipse readout above the moon.
    const ox = Math.min(W - 110, mx), oy = Math.max(MT + 70, my - R3 - 70);
    g.text(ox, oy, total ? 'TOTALITY' : 'ECLIPSE ' + pct + '%', total ? HOT : BLOOD, total && (t * 2) % 1 < .3 ? .5 : 1, 20, true);
    g.rect(ox - 80, oy + 16, 160, 4, DIM, .7);
    g.rect(ox - 80, oy + 16, 160 * ecl, 4, BLOOD, 1);
    const left = Math.max(0, Math.round((1 - Math.min(1, ep / .7)) * ECLIPSE_PERIOD * .7));
    g.text(ox, oy + 31, total ? 'BLOOD RITE ACTIVE' : ep >= .85 ? 'EGRESS  UMBRA RECEDING' : 'T-' + pad(Math.floor(left / 60), 2) + ':' + pad(left % 60, 2) + ' TO TOTALITY', CORAL, .85, 10, true);
    g.text(ox, oy + 44, 'LUNAR LOCK  AZ ' + (214.7 + Math.sin(t * .1) * .4).toFixed(1) + '  EL ' + (12.3 + Math.cos(t * .1) * .3).toFixed(1), PALE, .65, 9);

    // HUD frame.
    const cb = S * .05;
    for (let q = 0; q < 4; q++) {
      const dx = q & 1 ? -1 : 1, dy = q & 2 ? -1 : 1, x = dx > 0 ? M : W - M, y = dy > 0 ? MT : H - M;
      g.line(x, y, x + dx * cb, y, BLOOD, .95, 2.5);
      g.line(x, y, x, y + dy * cb, BLOOD, .95, 2.5);
    }
    const tk = S * .025;
    for (let x = M + cb + tk, i = 0; x < W - M - cb; x += tk, i++) {
      const big = i % 5 === 0;
      g.line(x, MT, x, MT + (big ? 7 : 3), ROSE, big ? .6 : .3, 1);
      g.line(x, H - M, x, H - M - (big ? 7 : 3), ROSE, big ? .6 : .3, 1);
    }

    // Status line.
    const clock = Math.floor(t);
    lt(g, L + 22, MT + 18, 'S1B//BLOOD OPS', BLOOD, 1, 12, true);
    lt(g, L + 140, MT + 18, `RITE 0x${hx8(shk).slice(0, 6)}   T+${pad(Math.floor(clock / 3600), 2)}:${pad(Math.floor(clock / 60) % 60, 2)}:${pad(clock % 60, 2)}   ECLIPSE ${pad(pct, 3)}%   RELAYS ${RELAYS.length}/${RELAYS.length}   PULSE ${pad(shk % 1000, 3)}`, PALE, .85, 11);
    if (Math.floor(t * 1.2) % 2) g.circle(L + 14, MT + 18, 3, BLOOD, .9);

    // Ops log, bottom left.
    const rate = 1.7, head = Math.floor(t / rate), slide = smoothstep(0, .25, (t / rate) % 1);
    const lx = L + 22, ly0 = H - LB;
    for (let j = 0; j < 6; j++) {
      if (j === 0 && slide < 1) continue;
      const en = LOGS[Math.abs(head - j) % LOGS.length], y = ly0 - (j - 1 + slide) * 14;
      const a = (1 - j / 6) * .95;
      lt(g, lx, y, pad(Math.abs((head - j) * 13) % 10000, 4), DIM, a, 9);
      lt(g, lx + 34, y, '[' + en[0] + ']', TAGC[en[0]], a, 9, true);
      lt(g, lx + 90, y, en[1], PALE, a * .85, 9);
    }

    // Identity, top right.
    sigil(g, W - 58, MT + 56, 26, t);

    // Scanlines and a slow red band.
    for (let y = 0; y < H; y += 6) g.rect(0, y, W, 1, INK, .13);
    const band = ((t * 45) % (H + 160)) - 80;
    g.gradient(0, band, W, 80, 180, '#ff174400', '#ff1744', .06);
  },
};
