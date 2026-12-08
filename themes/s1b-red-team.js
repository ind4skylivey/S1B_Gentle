// S1B Red Team: a tactical intel console. A network map of hosts and links
// sits around the edges; packets run along the links and an attack path
// takes hosts one by one (they flip red with a ping ring). A radar sweep and
// a bracket reticle lock onto DC01, left of the side panel. Corner brackets,
// ruler ticks, a faint coordinate grid, ops log lines, scanlines, rare glitch.

const CRIMSON = '#ff2a5f', RED = '#ff4d6d', MAGENTA = '#ff2bd6', PURPLE = '#b67cff';
const CYAN = '#3ee6ff', DIM = '#5a3a78', INK = '#07030c', HOT = '#ffd6e4';
// HUD text inset: L clears the expanded layout's left workspace panel, LB the Agent/Terminal buttons.
const L = 290, LB = 96;
const M = 14, MT = 50;                       // HUD edge margin; MT keeps it clear of the tab bar

// Hosts: x, y (fractions of the window), name, address, shape (0 square, 1 diamond).
const NODES = [
  [.06, .52, 'S1B-C2', '10.66.0.6', 1],
  [.16, .36, 'WEB02', '10.0.1.12:443', 0],
  [.11, .72, 'VPN-GW', '10.0.1.1', 1],
  [.24, .23, 'MAIL01', '10.0.1.25:25', 0],
  [.25, .56, 'JUMP01', '10.0.2.5:22', 0],
  [.19, .88, 'DEV-WS07', '10.0.2.77', 0],
  [.31, .79, 'FS01', '10.0.2.9:445', 0],
  [.40, .15, 'PRINT03', '10.0.2.40', 0],
  [.55, .16, 'SQL01', '10.0.3.14:1433', 0],
  [.45, .91, 'BACKUP', '10.0.3.50', 0],
  [.60, .89, 'HR-WS12', '10.0.3.71', 0],
  [.70, .33, 'DC01', '10.0.4.10:88', 1],
  [.80, .19, 'DC02', '10.0.4.11', 1],
  [.79, .52, 'ADFS', '10.0.4.20:443', 0],
  [.68, .68, 'SCADA-HMI', '10.0.5.3:502', 1],
  [.81, .79, 'VAULT', '10.0.4.99', 1],
  [.62, .47, 'EXCH01', '10.0.4.30', 0],
];
const LINKS = [[0,1],[0,2],[1,3],[1,4],[2,4],[2,5],[4,6],[5,6],[4,7],[3,7],[7,8],[6,9],[9,10],
  [8,16],[4,16],[10,14],[16,11],[11,12],[11,13],[13,14],[14,15],[13,15],[8,11],[12,13],[16,14]];
// Attack path: host index and the link it was taken through. One step every STEP s.
const PATH = [1, 4, 7, 8, 16, 11, 12, 13, 14, 15], CYCLE = 52, STEP = 4.2, T0 = 3;
const PHASES = ['RECON', 'INITIAL ACCESS', 'PIVOT', 'PIVOT', 'LATERAL', 'PRIV-ESC', 'PERSIST', 'LATERAL', 'IMPACT', 'EXFIL'];
const LOGS = [
  ['RECON', 'nmap -sS 10.0.1.0/24  hosts=14'], ['RECON', 'smb signing disabled 10.0.2.9'],
  ['OPS', 'beacon S1B-C2 jitter 30%'], ['PIVOT', 'socks5 via JUMP01:1080'],
  ['PIVOT', 'kerberoast svc_sql  hash ok'], ['EXFIL', 'chunk 4/9 -> 10.66.0.6 dns'],
  ['RECON', 'ldap enum  users=1432'], ['OPS', 'opsec: sleep 45s'],
  ['PIVOT', 'psexec EXCH01  SYSTEM'], ['EXFIL', 'staging \\\\FS01\\share$ 2.1G'],
  ['RECON', 'port 3389 open 10.0.3.71'], ['OPS', 'tasking queued  id 0x7f3a'],
];
const TAGC = { RECON: PURPLE, OPS: CYAN, PIVOT: CRIMSON, EXFIL: MAGENTA };

// Per-frame state kept between frames: host ownership, and host positions rebuilt on resize.
const owned = new Array(NODES.length);
let P = [], PW = 0, PH = 0;

// Left-aligned mono text (g.text centers it).
const lt = (g, x, y, s, c, a, size, bold) => g.text(x + s.length * size * .3, y, s, c, a, size, bold);

// Unit square and diamond, built once.
const SQ = path().rect(-1, -1, 2, 2);
const RING = path().arc(0, 0, 1, 0, TAU);
const DIA = path().moveTo(0, -1.3).lineTo(1.3, 0).lineTo(0, 1.3).lineTo(-1.3, 0).close();

SCENES['s1b-red-team'] = {
  draw(g, t) {
    const W = g.width, H = g.height, S = Math.min(W, H);
    const c = t % CYCLE, run = Math.floor(t / CYCLE);
    owned.fill(-1);                                    // time since taken, -1 = not yet
    owned[0] = 99;
    let step = -1;
    for (let i = 0; i < PATH.length; i++) {
      const at = T0 + STEP * i;
      if (c >= at) { owned[PATH[i]] = c - at; step = i; }
    }
    const fadeOut = smoothstep(CYCLE - 2, CYCLE, c);   // everything resets at the end of a run
    if (!P.length || W !== PW || H !== PH) { P = NODES.map(n => [n[0] * W, n[1] * H]); PW = W; PH = H; }

    // Faint coordinate grid: hairlines and dots at the crossings.
    const cell = S * .075;
    for (let x = cell; x < W; x += cell) g.line(x, 0, x, H, PURPLE, .06, 1);
    for (let y = cell; y < H; y += cell) g.line(0, y, W, y, PURPLE, .06, 1);
    for (let x = cell * 2; x < W; x += cell * 2)
      for (let y = cell * 2; y < H; y += cell * 2) g.rect(x - 1, y - 1, 3, 3, PURPLE, .4);

    // Radar around the target: range rings, a sweep with a fading wake.
    const tx = P[11][0], ty = P[11][1], RR = S * .27, sw = t * 1.1;
    g.glow(tx, ty, RR * 1.1, CRIMSON, .17 + .07 * Math.sin(t * 1.3));
    g.save(); g.translate(tx, ty);
    for (let k = 1; k <= 3; k++) { g.save(); g.scale(RR * k / 3); RING.stroke(k === 3 ? CRIMSON : PURPLE, k === 3 ? .6 : .32, (k === 3 ? 2 : 1.2) / (RR * k / 3)); g.restore(); }
    g.restore();
    g.line(tx - RR, ty, tx + RR, ty, PURPLE, .25, 1);
    g.line(tx, ty - RR, tx, ty + RR, PURPLE, .25, 1);
    for (let k = 0; k < 14; k++) {
      const a = sw - k * .045;
      g.line(tx, ty, tx + Math.cos(a) * RR, ty + Math.sin(a) * RR, k ? CRIMSON : HOT, (k ? .38 : 1) * (1 - k / 14), k ? 3 : 2);
    }
    for (let i = 0; i < 8; i++) {                        // blips the sweep lights up
      const ba = hash(i, run, 3) * TAU, bd = RR * (.25 + .7 * hash(i, run, 4));
      const since = ((sw - ba) % TAU + TAU) % TAU, lit = Math.max(0, 1 - since / 2.2);
      if (lit > 0) g.circle(tx + Math.cos(ba) * bd, ty + Math.sin(ba) * bd, 3, RED, lit);
    }

    // Links: dim when idle, red once both ends are ours, with packets running.
    for (let l = 0; l < LINKS.length; l++) {
      const a = LINKS[l][0], b = LINKS[l][1], A = P[a], B = P[b];
      const hot = owned[a] >= 0 && owned[b] >= 0;
      g.line(A[0], A[1], B[0], B[1], hot ? CRIMSON : DIM, (hot ? .95 : .62) * (1 - fadeOut * .7), hot ? 2.2 : 1.4);
      const n = hot ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const v = hot ? .45 : .14 + .1 * hash(l, 2);
        let f = (t * v + hash(l, 1) + k / n) % 1;
        if (hash(l, 3) < .5) f = 1 - f;
        const x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f);
        g.rect(x - 2.5, y - 2.5, 5, 5, hot ? HOT : '#d6b8ff', hot ? 1 : .85);
        if (hot) g.glow(x, y, 16, CRIMSON, .7);
      }
    }
    // The link the attack is crossing right now draws itself in.
    if (step >= 0 && owned[PATH[step]] < 1.2) {
      const to = PATH[step], from = step ? PATH[step - 1] : 0, k = smoothstep(0, 1.2, owned[to]);
      const A = P[from], B = P[to];
      g.line(A[0], A[1], lerp(A[0], B[0], k), lerp(A[1], B[1], k), HOT, 1, 3);
      g.glow(lerp(A[0], B[0], k), lerp(A[1], B[1], k), 22, CRIMSON, .8);
    }

    // Hosts: friendly cyan (ours), neutral purple, compromised red with a ping.
    for (let i = 0; i < NODES.length; i++) {
      const n = NODES[i], x = P[i][0], y = P[i][1], o = owned[i];
      const ours = i === 0, pwn = o >= 0 && !ours;
      const col = ours ? CYAN : pwn ? CRIMSON : PURPLE;
      const r = i === 11 ? 8 : 6;
      if (pwn && o < 2.2) {
        const k = o / 2.2;
        g.save(); g.translate(x, y); g.scale(r + 70 * k); RING.stroke(CRIMSON, 1 - k, 2.5 / (r + 70 * k)); g.restore();
        g.glow(x, y, 70, CRIMSON, .8 * (1 - k));
      }
      g.glow(x, y, pwn || ours ? 26 : 16, col, pwn || ours ? .45 + .15 * Math.sin(t * 3 + i) : .18);
      g.save(); g.translate(x, y); g.scale(r);
      const shp = n[4] ? DIA : SQ;
      shp.fill(INK, .9);
      shp.stroke(col, 1, (pwn || ours ? 2.4 : 1.8) / r);
      g.restore();
      if (pwn || ours) g.rect(x - 2, y - 2, 4, 4, HOT, 1);
      if (i === 11) continue;                         // the reticle labels the target
      const below = n[1] < .5 ? 1 : -1, ly = y + below * (r + 12);
      g.text(x, ly, n[2], pwn ? RED : ours ? CYAN : '#c9b3ea', pwn || ours ? 1 : .85, 11, true);
      g.text(x, ly + below * 12, pwn ? n[3] + '  PWNED' : n[3], col, .7, 10);
    }

    // Calm the middle column, where the logo and chat sit.
    g.glow(W * .45, H * .45, S * .42, INK, .55);

    // Reticle: corner brackets closing in on DC01, a cross and a status tag.
    const acq = 1 - smoothstep(T0 + STEP * 2, T0 + STEP * 4, c) + fadeOut;
    const wob = S * .05 * acq;
    const rx = tx + Math.sin(t * 1.7) * wob, ry = ty + Math.cos(t * 1.3) * wob;
    const B = S * (.055 + .035 * acq + .004 * Math.sin(t * 4)), Lb = B * .45;
    const rc = acq > .5 ? '#c99bff' : '#ff3d6e';
    g.glow(rx, ry, B * 1.8, acq > .5 ? PURPLE : CRIMSON, .22 + .1 * Math.sin(t * 5));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      g.line(rx + sx * B, ry + sy * B, rx + sx * (B - Lb), ry + sy * B, rc, 1, 3);
      g.line(rx + sx * B, ry + sy * B, rx + sx * B, ry + sy * (B - Lb), rc, 1, 3);
    }
    g.line(rx - B * 1.6, ry, rx - B * .35, ry, rc, .9, 1.5);
    g.line(rx + B * .35, ry, rx + B * 1.6, ry, rc, .9, 1.5);
    g.line(rx, ry - B * 1.6, rx, ry - B * .35, rc, .9, 1.5);
    g.line(rx, ry + B * .35, rx, ry + B * 1.6, rc, .9, 1.5);
    const locked = acq < .5, blink = locked && (t * 2.5) % 1 < .8;
    const tagY = ry - B - 30;
    g.rect(rx - 62, tagY - 9, 124, 18, locked ? CRIMSON : DIM, locked ? .4 : .35);
    g.line(rx - 62, tagY + 9, rx + 62, tagY + 9, rc, .8, 1);
    g.text(rx, tagY, locked ? 'TARGET LOCKED' : 'ACQUIRING...', locked ? HOT : PURPLE, blink || !locked ? .95 : .4, 11, true);
    const hx = (Math.floor(t * 3) * 2654435761 >>> 0).toString(16).padStart(8, '0').toUpperCase();
    g.text(rx, tagY - 16, '0x' + hx + '  SIG ' + (locked ? 'HOLD' : 'SCAN'), '#c99bff', .85, 10);
    g.text(rx, ry + B + 14, 'DC01  10.0.4.10:88', owned[11] >= 0 ? RED : '#e6d6ff', 1, 11, true);
    g.text(rx, ry + B + 27, owned[11] >= 0 ? 'DOMAIN ADMIN  // PWNED' : 'KERBEROS  // HIGH VALUE', rc, .8, 10);

    // HUD frame: corner brackets and ruler ticks along the edges.
    const cb = S * .05;
    for (let q = 0; q < 4; q++) {
      const dx = q & 1 ? -1 : 1, dy = q & 2 ? -1 : 1, x = dx > 0 ? M : W - M, y = dy > 0 ? MT : H - M;
      g.line(x, y, x + dx * cb, y, CRIMSON, .95, 2.5);
      g.line(x, y, x, y + dy * cb, CRIMSON, .95, 2.5);
    }
    const tk = S * .025;
    for (let x = M + cb + tk, i = 0; x < W - M - cb; x += tk, i++) {
      const big = i % 5 === 0;
      g.line(x, MT, x, MT + (big ? 7 : 3), PURPLE, big ? .7 : .4, 1);
      g.line(x, H - M, x, H - M - (big ? 7 : 3), PURPLE, big ? .7 : .4, 1);
    }
    for (let y = MT + cb + tk, i = 0; y < H - M - cb; y += tk, i++) {
      const big = i % 5 === 0;
      g.line(M, y, M + (big ? 7 : 3), y, PURPLE, big ? .7 : .4, 1);
      if (big) lt(g, M + 10, y, String(Math.round(y)).padStart(4, '0'), PURPLE, .55, 9);
    }

    // Status line, top left.
    const clock = Math.floor(t), hh = String(Math.floor(clock / 3600)).padStart(2, '0');
    const mm = String(Math.floor(clock / 60) % 60).padStart(2, '0'), ss = String(clock % 60).padStart(2, '0');
    const phase = step < 0 ? 'STANDBY' : PHASES[step];
    const pw = step + 1;                               // hosts on PATH are all different
    lt(g, L + 22, MT + 18, 'S1B//RED TEAM', CRIMSON, 1, 12, true);
    lt(g, L + 140, MT + 18, `OP NIGHTFALL   T+${hh}:${mm}:${ss}   PHASE ${phase}   HOSTS ${pw}/${NODES.length - 1}`, '#c99bff', .85, 11);
    if (Math.floor(t * 1.5) % 2) g.circle(L + 14, MT + 18, 3, CRIMSON, .9);

    // Ops log, bottom left: newest line at the bottom, scrolling up.
    const rate = 1.6, head = Math.floor(t / rate), slide = smoothstep(0, .25, (t / rate) % 1);
    const lx = L + 22, ly0 = H - LB;
    for (let k = 0; k < 6; k++) {
      const e = LOGS[Math.abs(head - k + run * 5) % LOGS.length], y = ly0 - (k - 1 + slide) * 15;
      if (k === 0 && slide < 1) continue;
      const a = (1 - k / 6) * .95;
      const ts = String(Math.abs((head - k) * 16) % 3600).padStart(4, '0');
      lt(g, lx, y, ts, PURPLE, a * .7, 10);
      lt(g, lx + 38, y, `[${e[0]}]`, TAGC[e[0]], a, 10, true);
      lt(g, lx + 100, y, e[1], '#e0ccff', a * .9, 10);
    }

    // Scanlines, a slow bright band rolling down, and a rare glitch.
    for (let y = 0; y < H; y += 6) g.rect(0, y, W, 1, INK, .14);
    const by = ((t * 55) % (H + 160)) - 80;
    g.gradient(0, by, W, 80, 180, '#ff2a5f00', '#ff2a5f', .07);
    const p = t % 11;
    if (p < .35) {
      const k = Math.floor(t / 11), f = 1 - p / .35;
      for (let i = 0; i < 7; i++) {
        const y = H * hash(k, i, 1), h = 2 + 9 * hash(k, i, 2), left = hash(k, i, 3) < .6;
        const w = W * (.06 + .2 * hash(k, i, 4)), x = left ? 0 : W * .55 - w * hash(k, i, 5);
        g.rect(x + (hash(k, i, Math.floor(t * 40)) - .5) * 30, y, w, h, i % 3 ? CRIMSON : CYAN, .4 * f);
      }
    }
  },
};
