// S1B Synth Glitch: "signal corruption". Every ~4 s a datamosh burst sweeps in
// from both edges; an RGB-split S1B wordmark glitches in and out; spectrum
// bars on the horizon pump to a 120 BPM carrier; corrupted glyph columns rain
// down the edges; scanline tears rip across now and then.

const MAGENTA = '#ff2bd6', CYAN = '#2de2e6', VIOLET = '#9d7bff', LIME = '#7dff6a', YELLOW = '#f9f871';
const INK = '#06030d', HOT = '#fff0ff', PALE = '#e6dcff', DIM = '#3c2a66';
const L = 290, LB = 96;
const M = 14, MT = 50;                       // HUD edge margin; MT keeps it clear of the tab bar
const BURST = 4, BDUR = .75, BARS = 22, COLS = 4, GROW = 18;
const GL = '0123456789ABCDEF#$%&@<>/\\|=+*';
const LOGS = [['CORRUPT', 'frame 0x3f2 datamosh'], ['SIGNAL', 'carrier lock lost'], ['RGB', 'channel split 6px'],
  ['SYNC', 'vsync re-acquired'], ['CORRUPT', 'glyph table overwritten'], ['SIGNAL', 's1b beacon injected'],
  ['RGB', 'chroma drift +12'], ['SYNC', 'bpm lock 120.0'], ['CORRUPT', 'i-frame dropped x14']];
const TAGC = { CORRUPT: MAGENTA, SIGNAL: CYAN, RGB: VIOLET, SYNC: LIME };

const lt = (g, x, y, s, c, a, size, bold) => g.text(x + s.length * size * .3, y, s, c, a, size, bold);
const pad = (n, k) => String(n).padStart(k, '0');
let BARC = null;                             // spectrum bar colors, magenta to cyan, built on the first frame

SCENES['s1b-synth-glitch'] = {
  draw(g, t) {
    const W = g.width, H = g.height, S = Math.min(W, H);
    const im = g.image;
    const py = (v) => im ? im.y + v * im.h : v * H;
    const hy = py(.66);
    const bp = ((t + .35) % BURST), bk = Math.floor((t + .35) / BURST), bursting = bp < BDUR, bf = bursting ? 1 - bp / BDUR : 0;
    const beat = t * 2, kick = Math.exp(-(beat % 1) * 5);

    // Corrupted glyph columns at both edges, falling, glyphs swapping.
    const swap = Math.floor(t * 8);
    for (let c = 0; c < COLS * 2; c++) {
      const right = c >= COLS, ci = c % COLS;
      const x = right ? W - 20 - ci * 17 : 20 + ci * 17;
      const spd = 40 + 50 * hash(c, 1), head = (hash(c, 2) * (H + 200) + t * spd) % (H + GROW * 14);
      for (let r = 0; r < GROW; r++) {
        const y = head - r * 14; if (y < MT || y > H - 10) continue;
        const ch = GL[Math.floor(hash(c, r + Math.floor(y / 14), swap) * GL.length)];
        const a = r === 0 ? 1 : (1 - r / GROW) * .85;
        g.text(x, y, ch, r === 0 ? HOT : (c + r) % 5 === 0 ? LIME : right ? CYAN : MAGENTA, a, 12, r === 0);
      }
    }

    // Spectrum bars on the horizon, both sides, pumping with the beat.
    if (!BARC) { BARC = []; for (let i = 0; i < BARS; i++) BARC.push(hex(mix(rgb(MAGENTA), rgb(CYAN), i / (BARS - 1)))); }
    const span = W * .3, bw = span / BARS;
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < BARS; i++) {
        const u = i / (BARS - 1);
        const lvl = clamp(.25 + .55 * Math.abs(noise(i * .35 + side * 9, t * 1.3)) + .45 * kick * (1 - u * .6), 0, 1.2);
        const h = H * .16 * lvl * (1 + .6 * bf);
        const x = side ? W - (W * .02) - (i + 1) * bw : W * .02 + i * bw;
        const c = BARC[i];
        g.rect(x, hy - h, bw * .72, h, c, .5);
        g.rect(x, hy - h - 6 - 8 * kick, bw * .72, 2.5, lvl > .95 ? YELLOW : LIME, .9);
        g.rect(x, hy + 2, bw * .72, h * .35, c, .12);       // reflection on the grid
      }
    }
    g.line(0, hy, W, hy, MAGENTA, .35 + .4 * kick, 1.5);

    // Datamosh burst: displaced blocks sweep in from both edges, RGB-split.
    if (bursting) {
      const sweep = smoothstep(0, BDUR * .6, bp);
      for (let i = 0; i < 34; i++) {
        const left = hash(bk, i, 1) < .5;
        const w = W * (.04 + .18 * hash(bk, i, 2) * hash(bk, i, 2));
        const reach = W * .34 * sweep * (.4 + .6 * hash(bk, i, 3));
        const x = left ? reach - w : W - reach;
        const y = MT + (H - MT) * hash(bk, i, 4), h = 3 + 26 * hash(bk, i, 5) * hash(bk, i, 5);
        const j = (hash(bk, i, Math.floor(t * 30)) - .5) * 24;
        const q = hash(bk, i, 6), c = q > .9 ? LIME : q > .82 ? YELLOW : q > .45 ? MAGENTA : q > .2 ? CYAN : VIOLET;
        g.rect(x + j + 5, y, w, h, MAGENTA, .25 * bf);
        g.rect(x + j - 5, y + 1, w, h, CYAN, .25 * bf);
        g.rect(x + j, y, w, h, c, .5 * bf);
      }
      for (let i = 0; i < 4; i++) {                        // full-width tears
        const y = H * hash(bk, i, 40), sh = (hash(bk, i, Math.floor(t * 25)) - .5) * 60;
        g.rect(sh, y, W, 1 + 3 * hash(bk, i, 41), i % 2 ? CYAN : MAGENTA, .3 * bf);
      }
    }

    // Idle slices between bursts.
    const k = Math.floor(t * 7);
    for (let i = 0; i < 10; i++) {
      if (hash(k, i) < .5) continue;
      const left = hash(k, i, 1) < .5, w = W * (.03 + .12 * hash(k, i, 2) * hash(k, i, 2));
      const y = hash(k, i, 3) * H, h = 2 + 10 * hash(k, i, 4);
      const q = hash(k, i, 5), c = q > .93 ? LIME : q > .86 ? YELLOW : q > .5 ? MAGENTA : q > .25 ? CYAN : VIOLET;
      g.rect(left ? 0 : W - w, y, w, h, c, .22 + .22 * hash(k, i, 6));
    }

    // Calm the middle.
    g.glow(W * .5, H * .42, S * .4, INK, .5);

    // RGB-split S1B wordmark, upper right, glitching in and out.
    const wx = W - 150, wy = MT + 70;
    const gk = Math.floor(t * 12), glitch = bursting || hash(gk, 7) > .88;
    const out = hash(Math.floor(t * 5), 8) > .94;
    const off = glitch ? 4 + 14 * hash(gk, 9) : 3 + Math.sin(t * 3);
    const wa = out ? .18 : .95;
    g.glow(wx, wy, 70, MAGENTA, .07 + .06 * kick);
    g.text(wx - off, wy + (glitch ? (hash(gk, 10) - .5) * 8 : 0), 'S1B', CYAN, wa * .8, 64, true);
    g.text(wx + off, wy, 'S1B', MAGENTA, wa * .8, 64, true);
    g.text(wx, wy, 'S1B', HOT, wa, 64, true);
    if (glitch) for (let i = 0; i < 3; i++) {
      const y = wy - 26 + 52 * hash(gk, i, 11);
      g.rect(wx - 70 + (hash(gk, i, 12) - .5) * 30, y, 140, 2 + 5 * hash(gk, i, 13), INK, .85);
    }
    g.text(wx, wy + 44, 'GR0UP // SIGNAL CORRUPTED', PALE, .85, 10, true);
    g.text(wx, wy + 57, 'op LiveY // ind4skylivey', VIOLET, .75, 9);

    // HUD frame.
    const cb = S * .05;
    for (let q = 0; q < 4; q++) {
      const dx = q & 1 ? -1 : 1, dy = q & 2 ? -1 : 1, x = dx > 0 ? M : W - M, y = dy > 0 ? MT : H - M;
      const jx = bursting ? (hash(bk, q, Math.floor(t * 20)) - .5) * 10 : 0;
      g.line(x + jx, y, x + jx + dx * cb, y, MAGENTA, .95, 2.5);
      g.line(x + jx, y, x + jx, y + dy * cb, CYAN, .95, 2.5);
    }
    const tk = S * .025;
    for (let x = M + cb + tk, i = 0; x < W - M - cb; x += tk, i++) {
      const big = i % 5 === 0;
      g.line(x, MT, x, MT + (big ? 7 : 3), VIOLET, big ? .6 : .3, 1);
      g.line(x, H - M, x, H - M - (big ? 7 : 3), VIOLET, big ? .6 : .3, 1);
    }

    // Status line.
    const clock = Math.floor(t);
    const snr = (18 + 6 * Math.sin(t * .7) - 12 * bf).toFixed(1), loss = Math.floor(8 + 30 * bf + 6 * Math.abs(noise(t * .5, 2)));
    lt(g, L + 22, MT + 18, 'S1B//SYNTH GLITCH', MAGENTA, 1, 12, true);
    lt(g, L + 170, MT + 18, `CARRIER 120BPM   T+${pad(Math.floor(clock / 3600), 2)}:${pad(Math.floor(clock / 60) % 60, 2)}:${pad(clock % 60, 2)}   SNR ${snr}dB   PKT LOSS ${pad(loss, 2)}%   CRC ${bursting ? 'FAIL' : 'OK'}`, bursting ? HOT : PALE, .85, 11);
    if (kick > .5) g.circle(L + 14, MT + 18, 3, MAGENTA, .9);

    // Signal log, bottom left.
    const rate = 1.3, head = Math.floor(t / rate), slide = smoothstep(0, .25, (t / rate) % 1);
    const lx = L + 22, ly0 = H - LB;
    for (let j = 0; j < 6; j++) {
      if (j === 0 && slide < 1) continue;
      const en = LOGS[Math.abs(head - j) % LOGS.length], y = ly0 - (j - 1 + slide) * 14;
      const a = (1 - j / 6) * .95;
      lt(g, lx, y, pad(Math.abs((head - j) * 11) % 10000, 4), DIM, a + .1, 9);
      lt(g, lx + 34, y, '[' + en[0] + ']', TAGC[en[0]], a, 9, true);
      lt(g, lx + 104, y, en[1], PALE, a * .85, 9);
    }

    // Scanlines, a rolling beam, and the beat flash on the edges.
    for (let y = 0; y < H; y += 6) g.rect(0, y, W, 1, INK, .14);
    const sy = ((t * 90) % (H * 1.6)) - H * .1;
    g.gradient(0, sy - 60, W, 60, 180, '#2de2e600', '#2de2e6', .05);
    g.rect(0, sy, W, 1.5, CYAN, .14);
    g.gradient(0, 0, W * .12, H, 90, MAGENTA, '#ff2bd600', .06 * kick + .15 * bf);
    g.gradient(W * .88, 0, W * .12, H, 90, '#2de2e600', CYAN, .06 * kick + .15 * bf);
  },
};
