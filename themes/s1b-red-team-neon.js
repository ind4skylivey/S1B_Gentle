// S1B Red Team Neon: "netrunner city". HUD brackets hijack the neon signs, a
// target-lock reticle hops between windows and breaches each one, hex packet
// streams scroll in the side columns, an intrusion counter ticks, heavy rain
// falls and every ~12 s a neon power surge arcs across the street.

const CRIMSON = '#ff2a5f', CYAN = '#00e5ff', VIOLET = '#c792ff', GREEN = '#39ff88', AMBER = '#ffb000';
const INK = '#07030c', HOT = '#ffe0ea', PALE = '#e6d6ff', DIM = '#5a3a78';
const L = 290, LB = 96;                      // clear the left workspace panel and the bottom buttons
const M = 14, MT = 50;                       // HUD edge margin; MT keeps it clear of the tab bar

// Neon signs on the picture: box u0, v0, u1, v1, color, id.
const SIGNS = [[.115, .05, .17, .70, CRIMSON, 'SIGN-0x1F'], [.82, .05, .875, .68, CYAN, 'SIGN-0x2C'],
  [.715, .10, .775, .60, VIOLET, 'SIGN-0x3A'], [.16, .06, .225, .16, CRIMSON, 'SIGN-0x07']];
// Windows the reticle hops between: u, v, name.
const WIN = [[.935, .09, 'APT-7F3A'], [.27, .30, 'ROUTER-12'], [.945, .30, 'CAM-04'], [.31, .48, 'ICE-NODE'],
  [.81, .20, 'BILLBOARD'], [.06, .24, 'KIOSK-9'], [.74, .42, 'DRONE-PAD'], [.14, .52, 'ATM-3311']];
const HOP = 3.4, SURGE = 12.5, RAIN = 170, HEXROW = 13;
const LOGS = [['ICE', 'black ice bypass  sector 7'], ['JACK', 'deck sync 4.2 Gb/s'], ['SPOOF', 'neon 0x1F hijacked'],
  ['TRACE', 'netwatch ping evaded'], ['DATA', 'shard 0x7f3a pulled 12MB'], ['ICE', 'daemon sentinel killed'],
  ['JACK', 'cam-04 feed looped'], ['DATA', 'creds dump atm-3311'], ['SPOOF', 'billboard -> S1B'], ['TRACE', 'proxy hop 7/9 clean']];
const TAGC = { ICE: CYAN, JACK: VIOLET, SPOOF: CRIMSON, TRACE: AMBER, DATA: GREEN };

const lt = (g, x, y, s, c, a, size, bold) => g.text(x + s.length * size * .3, y, s, c, a, size, bold);
const rt = (g, x, y, s, c, a, size, bold) => g.text(x - s.length * size * .3, y, s, c, a, size, bold);
const hx8 = n => ((n * 2654435761) >>> 0).toString(16).padStart(8, '0').toUpperCase();
const pad = (n, k) => String(n).padStart(k, '0');
const RING = path().arc(0, 0, 1, 0, TAU);
const HEX = (() => { const p = path(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + TAU / 12; k ? p.lineTo(Math.cos(a), Math.sin(a)) : p.moveTo(Math.cos(a), Math.sin(a)); } return p.close(); })();

function brackets(g, x0, y0, x1, y1, len, c, a, w) {
  g.line(x0, y0, x0 + len, y0, c, a, w); g.line(x0, y0, x0, y0 + len, c, a, w);
  g.line(x1, y0, x1 - len, y0, c, a, w); g.line(x1, y0, x1, y0 + len, c, a, w);
  g.line(x0, y1, x0 + len, y1, c, a, w); g.line(x0, y1, x0, y1 - len, c, a, w);
  g.line(x1, y1, x1 - len, y1, c, a, w); g.line(x1, y1, x1, y1 - len, c, a, w);
}

function sigil(g, x, y, s, t, c1, c2) {
  g.glow(x, y, s * 1.8, c1, .18 + .06 * Math.sin(t * 2));
  g.save(); g.translate(x, y); g.rotate(t * .25); g.scale(s); HEX.stroke(c1, .95, 2 / s); g.restore();
  g.save(); g.translate(x, y); g.rotate(-t * .4); g.scale(s * .72); HEX.stroke(c2, .6, 1.2 / (s * .72)); g.restore();
  g.text(x, y, 'S1B', HOT, .95, s * .5, true);
  rt(g, x - s * 1.4, y - 7, 'S1B GR0UP', c1, .95, 11, true);
  rt(g, x - s * 1.4, y + 7, 'op LiveY // ind4skylivey', c2, .75, 9);
}

SCENES['s1b-red-team-neon'] = {
  draw(g, t) {
    const W = g.width, H = g.height, S = Math.min(W, H);
    const im = g.image;
    const px = (u) => im ? im.x + u * im.w : u * W, py = (v) => im ? im.y + v * im.h : v * H;
    const sc = im ? im.w : W;

    // Surge envelope: two quick flashes and a decay, about every 12.5 s.
    const sp = (t + 5.2) % SURGE, sk = Math.floor((t + 5.2) / SURGE);
    const surge = sp < 1.1 ? (sp < .07 ? 1 : sp < .16 ? .25 : sp < .26 ? .9 : Math.max(0, 1 - (sp - .26) / .84) * .7) : 0;

    // Neon signs: steady breath, random stutters, HUD brackets with a hijack tag.
    for (let i = 0; i < SIGNS.length; i++) {
      const s = SIGNS[i], x0 = px(s[0]), y0 = Math.max(MT + 6, py(s[1])), x1 = px(s[2]), y1 = py(s[3]);
      const dead = hash(Math.floor(t * 9), i) > .94 ? .3 : 1;
      const br = (.7 + .3 * Math.sin(t * (.9 + i * .2) + i)) * dead;
      g.glow((x0 + x1) / 2, (y0 + y1) / 2, sc * .05, s[4], .14 * br + .14 * surge);
      const hijacked = (Math.floor(t / 6) + i) % 3 === 0;
      const c = hijacked ? CRIMSON : s[4];
      brackets(g, x0 - 6, y0 - 6, x1 + 6, y1 + 6, 12, c, .85, 1.6);
      const tx = x1 + 10, ty = y1 - 6;
      lt(g, tx, ty, s[5], c, .85, 9, true);
      lt(g, tx, ty + 11, hijacked ? 'HIJACKED' : 'SCANNING', hijacked ? HOT : PALE, hijacked && (t * 3) % 1 < .7 ? .95 : .55, 8);
    }

    // Heavy rain: slanted streaks, faint in the middle, brighter on a surge.
    for (let i = 0; i < RAIN; i++) {
      const far = hash(i, 1) > .45;
      const spd = far ? 560 : 980, len = far ? 16 : 34;
      const y = (hash(i, 3) * (H + 80) + t * spd) % (H + 80) - 40;
      const x = hash(i, 2) * (W + 160) - 80 - y * .14;
      const edge = .35 + .65 * smoothstep(.1, .4, Math.abs(x / W - .5));
      const q = hash(i, 4), c = surge > .5 ? HOT : q > .7 ? CYAN : q > .45 ? CRIMSON : VIOLET;
      g.line(x, y, x - len * .14, y - len, c, ((far ? .22 : .4) + .3 * surge) * edge, far ? 1 : 1.5);
    }

    // Hex packet streams: one column at each side, scrolling up.
    const off = t * 22, rows = Math.floor((H - MT - LB - 40) / HEXROW);
    for (let side = 0; side < 2; side++) {
      const x = side ? W - 132 : L + 18;
      for (let r = 0; r < rows; r++) {
        const y = MT + 40 + r * HEXROW - (off % HEXROW);
        const id = r + Math.floor(off / HEXROW) + side * 977;
        const hot = hash(id, 5) > .93;
        const a = smoothstep(0, 4, r) * smoothstep(rows, rows - 4, r) * (hot ? .95 : .4);
        const s = hx8(id).slice(0, 4) + ' ' + hx8(id * 7 + 3).slice(0, 4) + (side ? '' : ' ' + hx8(id * 13).slice(0, 2));
        lt(g, x, y, s, hot ? CRIMSON : side ? CYAN : VIOLET, a, 9, hot);
      }
    }

    // Target lock: the reticle travels to the next window, closes in, breaches it.
    const k = Math.floor(t / HOP), ph = t % HOP;
    const cur = WIN[(k * 3) % WIN.length], prv = WIN[((k - 1) * 3 % WIN.length + WIN.length) % WIN.length];
    const e = smoothstep(0, .8, ph);
    const ax = px(prv[0]), ay = py(prv[1]), bx = px(cur[0]), by = py(cur[1]);
    const rx = lerp(ax, bx, e), ry = lerp(ay, by, e);
    if (ph < 1) g.line(ax, ay, rx, ry, CRIMSON, .7 * (1 - ph), 1.5);
    const close = smoothstep(.8, 1.5, ph), locked = ph > 1.5;
    const B = S * (.075 - .04 * close) + 2 * Math.sin(t * 6), Lb = B * .45;
    const rc = locked ? CRIMSON : CYAN;
    g.glow(rx, ry, B * 1.3, rc, .08 + .05 * Math.sin(t * 7));
    brackets(g, rx - B, ry - B, rx + B, ry + B, Lb, rc, 1, 2.6);
    g.line(rx - B * 1.7, ry, rx - B * .4, ry, rc, .8, 1.2); g.line(rx + B * .4, ry, rx + B * 1.7, ry, rc, .8, 1.2);
    g.line(rx, ry - B * 1.7, rx, ry - B * .4, rc, .8, 1.2); g.line(rx, ry + B * .4, rx, ry + B * 1.7, rc, .8, 1.2);
    g.save(); g.translate(rx, ry); g.rotate(t * 1.5); g.scale(B * .3); RING.stroke(rc, .6, 1.5 / (B * .3)); g.restore();
    const left = rx > W * .5;
    const tx = left ? rx - B - 8 : rx + B + 8, put = left ? rt : lt;
    put(g, tx, ry - B + 6, locked ? 'TARGET LOCKED' : 'ACQUIRING...', locked ? HOT : CYAN, locked && (t * 2.5) % 1 < .75 ? 1 : .55, 10, true);
    put(g, tx, ry - B + 19, cur[2] + '  0x' + hx8(k + Math.floor(t * 4)), PALE, .8, 9);
    if (locked) {
      const p = smoothstep(1.5, HOP - .2, ph);
      const bw = 90, bx0 = left ? tx - bw : tx;
      g.rect(bx0, ry - B + 28, bw, 5, DIM, .6);
      g.rect(bx0, ry - B + 28, bw * p, 5, CRIMSON, .95);
      put(g, tx, ry - B + 42, p > .98 ? 'BREACHED // ROOT' : 'BREACH ' + Math.floor(p * 100) + '%', p > .98 ? GREEN : CRIMSON, .9, 9, true);
    }
    // Windows already breached keep a small red marker.
    for (let j = 1; j <= 3; j++) {
      const w = WIN[((k - j) * 3 % WIN.length + WIN.length) % WIN.length];
      const x = px(w[0]), y = py(w[1]);
      g.rect(x - 3, y - 3, 6, 6, CRIMSON, .9 - j * .2);
      lt(g, x + 7, y, 'PWN', CRIMSON, .7 - j * .15, 8, true);
    }

    // Power surge: a jagged neon arc from a sign to a window and a flash on the sides.
    if (surge > 0) {
      const A = SIGNS[sk % 2 ? 0 : 1], Bs = WIN[(sk * 5) % WIN.length];
      const x0 = px((A[0] + A[2]) / 2), y0 = py(A[1] + .1), x1 = px(Bs[0]), y1 = py(Bs[1]);
      const pts = [];
      for (let s = 0; s <= 12; s++) {
        const f = s / 12, j = (s && s < 12) ? (hash(sk, s, Math.floor(t * 30)) - .5) * 60 : 0;
        pts.push(lerp(x0, x1, f) + j * .4, lerp(y0, y1, f) + j);
      }
      g.polyline(pts, sk % 2 ? CRIMSON : CYAN, .8 * surge, 5);
      g.polyline(pts, HOT, surge, 1.6);
      g.glow(x0, y0, 70, sk % 2 ? CRIMSON : CYAN, .3 * surge);
      g.glow(x1, y1, 80, HOT, .4 * surge);
      g.rect(0, 0, W * .22, H, sk % 2 ? CRIMSON : CYAN, .07 * surge);
      g.rect(W * .78, 0, W * .22, H, sk % 2 ? CYAN : CRIMSON, .07 * surge);
      if (sp > .05) g.text(W / 2, MT + 40, '!! POWER SURGE // GRID ' + (sk % 9 + 1) + ' !!', HOT, Math.min(1, surge * 1.4), 12, true);
    }

    // Calm the middle where the chat sits.
    g.glow(W * .5, H * .48, S * .42, INK, .5);

    // HUD frame: corner brackets and ruler ticks.
    const cb = S * .05;
    for (let q = 0; q < 4; q++) {
      const dx = q & 1 ? -1 : 1, dy = q & 2 ? -1 : 1, x = dx > 0 ? M : W - M, y = dy > 0 ? MT : H - M;
      g.line(x, y, x + dx * cb, y, CRIMSON, .95, 2.5);
      g.line(x, y, x, y + dy * cb, CYAN, .95, 2.5);
    }
    const tk = S * .025;
    for (let x = M + cb + tk, i = 0; x < W - M - cb; x += tk, i++) {
      const big = i % 5 === 0;
      g.line(x, MT, x, MT + (big ? 7 : 3), VIOLET, big ? .65 : .35, 1);
      g.line(x, H - M, x, H - M - (big ? 7 : 3), VIOLET, big ? .65 : .35, 1);
    }

    // Status line: intrusion counter, trace level, clock.
    const clock = Math.floor(t);
    const intr = 37 + k, trace = Math.floor(100 * ((t % 40) / 40));
    lt(g, L + 22, MT + 18, 'S1B//NETRUN', CRIMSON, 1, 12, true);
    lt(g, L + 120, MT + 18, `NEO-GRID 7   T+${pad(Math.floor(clock / 3600), 2)}:${pad(Math.floor(clock / 60) % 60, 2)}:${pad(clock % 60, 2)}   INTRUSIONS ${pad(intr, 4)}   TRACE ${pad(trace, 2)}%`, PALE, .85, 11);
    if (Math.floor(t * 1.5) % 2) g.circle(L + 14, MT + 18, 3, CRIMSON, .9);
    g.rect(L + 120, MT + 28, 180, 3, DIM, .6);
    g.rect(L + 120, MT + 28, 180 * trace / 100, 3, trace > 80 ? CRIMSON : CYAN, .9);

    // Packet log, bottom left, scrolling up.
    const rate = 1.4, head = Math.floor(t / rate), slide = smoothstep(0, .25, (t / rate) % 1);
    const lx = L + 22, ly0 = H - LB;
    for (let j = 0; j < 6; j++) {
      if (j === 0 && slide < 1) continue;
      const en = LOGS[Math.abs(head - j) % LOGS.length], y = ly0 - (j - 1 + slide) * 14;
      const a = (1 - j / 6) * .95;
      lt(g, lx, y, pad(Math.abs((head - j) * 7) % 10000, 4), DIM, a, 9);
      lt(g, lx + 34, y, '[' + en[0] + ']', TAGC[en[0]], a, 9, true);
      lt(g, lx + 90, y, en[1], PALE, a * .85, 9);
    }

    // Identity: the S1B sigil, bottom right.
    sigil(g, W - 58, H - LB - 18, 26, t, CRIMSON, CYAN);

    // Scanlines, a rolling band and a rare tear.
    for (let y = 0; y < H; y += 6) g.rect(0, y, W, 1, INK, .13);
    const band = ((t * 60) % (H + 160)) - 80;
    g.gradient(0, band, W, 80, 180, '#00e5ff00', '#00e5ff', .05);
    if (hash(Math.floor(t * 5), 77) > .9) {
      const y = H * hash(Math.floor(t * 5), 78);
      g.rect((hash(Math.floor(t * 20), 79) - .5) * 40, y, W * .25, 3, CRIMSON, .35);
      g.rect(W * .75 + (hash(Math.floor(t * 20), 80) - .5) * 40, y + 6, W * .25, 2, CYAN, .35);
    }
  },
};
