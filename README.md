# S1B Red Team

A tactical red team HUD that runs as an animated background in Gentle Shell.

![S1B Red Team running in Gentle Shell](assets/demo.gif)

## What it is

S1B Red Team is a theme for [Gentle Shell](https://github.com/Gentleman-Programming/gentle-shell-gpui), the native Rust + GPUI workspace for AI coding agents by Gentleman Programming. It replaces the app background with a live intel console: a network map around the edges of the window, an attack path working its way through it, and a radar locked onto the domain controller. The middle of the window stays dark so the logo and chat remain easy to read.

It is two files: a JSON theme definition and a JavaScript scene that the app draws every frame.

## What you get

- **Network map.** 16 hosts (WEB02, JUMP01, SQL01, EXCH01, DC01, VAULT, SCADA-HMI and friends) plus the operator's own C2 node, joined by links with packets moving along them.
- **Attack path.** Starting from the C2, the operation takes a new host every 4.2 seconds. Each one flips from purple to red with a ping ring and gets a `PWNED` tag, and the link it was taken through draws itself in. After 10 hosts the run fades out and starts again (52 seconds per cycle).
- **Radar.** Range rings and a sweep with a fading wake around DC01, lighting up blips as it passes.
- **Reticle.** Corner brackets drift around DC01 while it reads `ACQUIRING...`, then close in and switch to a blinking `TARGET LOCKED`.
- **Status line.** `OP NIGHTFALL` with a mission clock, the current phase (RECON, INITIAL ACCESS, PIVOT, LATERAL, PRIV-ESC, PERSIST, IMPACT, EXFIL) and a hosts-owned counter.
- **Ops log.** A scrolling log in the bottom left with color-coded `[RECON]`, `[OPS]`, `[PIVOT]` and `[EXFIL]` lines.
- **CRT details.** HUD corner brackets, ruler ticks with coordinates, a faint grid, scanlines, a slow bright band rolling down the screen and a short glitch roughly every 11 seconds.

Everything on the map is made up. The hostnames and the 10.x addresses are decoration, not a real network.

![Four moments of the animation, rendered by Gentle Shell](assets/moments.png)

*Rendered by Gentle Shell at t = 2, 8, 20 and 45 seconds.*

## More themes in this repo

Three more S1B themes live next to the original one. Each comes with its own scene and a 2560 x 1440 backdrop picture that the scene draws on top of.

| Theme | Files | What it does |
|---|---|---|
| **S1B Red Team Neon** | `s1b-red-team-neon.json`, `.js`, `.webp` | Netrunner city. HUD brackets take over the neon signs, a target-lock reticle hops between windows and breaches each one, hex packet streams scroll down the side columns, an intrusion counter ticks, heavy rain falls, and every 12 seconds or so a power surge arcs across the street. Crimson `#ff2a5f` with cyan `#00e5ff`. |
| **S1B Blood Moon** | `s1b-blood-moon.json`, `.js`, `.webp` | Eclipse ritual. The moon works as a radar dish: a sweep ring turns around it and lights up blips, satellites ride orbital arcs, a shadow crawls toward totality with an `ECLIPSE %` readout, and every 9 seconds a red shockwave sends the embers up. Blood red `#ff1744` with coral and ember tones. |
| **S1B Synth Glitch** | `s1b-synth-glitch.json`, `.js`, `.webp` | Signal corruption. Every 4 seconds a datamosh burst sweeps in from both edges, an RGB-split S1B wordmark glitches in and out, spectrum bars on the horizon pump to a 120 BPM carrier, and corrupted glyph columns rain down the sides. Magenta `#ff2bd6` with cyan `#2de2e6`. |

All four keep their HUD text clear of the left workspace panel and the Agent/Terminal buttons, so they also read well in the expanded layout.

## Palette

The table below is for the original S1B Red Team.

| | Role | Hex |
|---|---|---|
| <img src="assets/swatches/bg.svg" width="20" height="20"> | Background | `#120a1a` |
| <img src="assets/swatches/text.svg" width="20" height="20"> | Text | `#ecdfff` |
| <img src="assets/swatches/crimson.svg" width="20" height="20"> | Accent, compromised hosts, attack links | `#ff2a5f` |
| <img src="assets/swatches/red.svg" width="20" height="20"> | Compromised host labels, radar blips | `#ff4d6d` |
| <img src="assets/swatches/hot.svg" width="20" height="20"> | Packets, sweep edge, highlights | `#ffd6e4` |
| <img src="assets/swatches/magenta.svg" width="20" height="20"> | `[EXFIL]` log tag | `#ff2bd6` |
| <img src="assets/swatches/purple.svg" width="20" height="20"> | Neutral hosts, grid, rulers | `#b67cff` |
| <img src="assets/swatches/cyan.svg" width="20" height="20"> | Friendly C2 node, `[OPS]` log tag | `#3ee6ff` |
| <img src="assets/swatches/dim.svg" width="20" height="20"> | Idle links | `#5a3a78` |
| <img src="assets/swatches/ink.svg" width="20" height="20"> | Node fill, scanlines | `#07030c` |

The sky behind the scene is a vertical gradient from `#06030a` to `#170a1f`.

## Install

1. Copy the theme files from [`themes/`](themes) into the Gentle Shell themes folder:

   ```sh
   mkdir -p ~/.local/share/gentle-shell-gpui/themes
   cp themes/s1b-red-team.js themes/s1b-red-team.json ~/.local/share/gentle-shell-gpui/themes/
   ```

   For the other themes, copy all three of their files (`.json`, `.js` and `.webp`). To grab everything at once:

   ```sh
   cp themes/*.json themes/*.js themes/*.webp ~/.local/share/gentle-shell-gpui/themes/
   ```

2. Gentle Shell picks up new themes on its own, no restart needed.
3. Open **Configuration › Theme › Animated backgrounds** and choose **S1B Red Team**, **S1B Red Team Neon**, **S1B Blood Moon** or **S1B Synth Glitch**.

The path above is the Linux one. On other systems, use the themes folder Gentle Shell reads custom themes from.

## Tips

- **Lower the background opacity.** With a session open, Gentle Shell darkens the background a lot, and the HUD can look almost still. Turning down the background opacity in Configuration › Theme brings the animation back to the front.
- **Use Fluid mode for 60 fps.** Smooth mode caps the animation at 24 fps. If your setup offers Fluid, switch to it for a smoother sweep and smoother packets.

## Performance

Measured by Gentle Shell's own preview tool on a 1280 x 800 window:

| | |
|---|---|
| Busiest frame | 1224 shapes, 320 path points |
| Frame cost | 2.3 ms on average, 3.1 ms at worst |
| Frame rate | 24 fps in Smooth, 60 fps in Fluid |

## Uninstall

Pick another background in Configuration › Theme, then delete the theme's files. For the original one:

```sh
rm ~/.local/share/gentle-shell-gpui/themes/s1b-red-team.js ~/.local/share/gentle-shell-gpui/themes/s1b-red-team.json
```

## Repository layout

```
themes/
  s1b-red-team.json   theme definition: colors, sky gradient, scene file
  s1b-red-team.js     the animated scene
  s1b-red-team-neon.* Red Team Neon: theme, scene and backdrop picture
  s1b-blood-moon.*    Blood Moon: theme, scene and backdrop picture
  s1b-synth-glitch.*  Synth Glitch: theme, scene and backdrop picture
assets/
  demo.gif            hero loop (12 s)
  demo.mp4            longer clip (17 s)
  preview.png         still frame from Gentle Shell
  moments.png         four moments rendered by Gentle Shell
  swatches/           palette swatches used in this README
```

## Credits

- [Gentle Shell](https://github.com/Gentleman-Programming/gentle-shell-gpui) by Gentleman Programming, which provides the scene API and the theme system.
- Theme by [ind4skylivey](https://github.com/ind4skylivey) for S1B.

## License

Copyright (c) 2026 ind4skylivey.

This theme is licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). You can use it, share it and remix it, as long as you:

- **give credit** to ind4skylivey and link back to this repository,
- **don't use it commercially** (no selling it or bundling it into paid products),
- **share your changes under the same license**.

See [LICENSE](LICENSE) for the full text.
