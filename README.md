# Splitzen

**Design a pacing plan by shaping it, not by filling in a form.**

Splitzen is an interactive split/pacing planner for **running, cycling, and swimming**. You drag the bars of a chart to shape your race strategy directly, and every number (pace, expected time, difference vs. target) updates live under your hands.

**Live app:** https://avnerkantor.com/splitzen/

## Features

- 🌐 **Hebrew / English** — full UI translation with RTL layout
- 🏅 **Triathlon mode** — Sprint / Olympic / 70.3 / Ironman presets, per-leg pacing, T1/T2 transitions, and a stacked time-budget chart
- 🏃🚴🏊 **Three sports**, each with its own realistic distance ranges, presets, and pace/speed units (min/km, km/h, min/100m)
- 🎨 **Bars colored by deviation** — cool for faster-than-target segments, warm for slower — with a dashed target-pace reference line
- 🥇 **Profile comparison** — see Olympic / pro / average paces for your distance, and set your target to match (elite tiers anchored to current world records)
- ⌨️ **Fully keyboard accessible** — Tab to a bar, ArrowUp/ArrowDown to adjust (Shift for coarse steps), with ARIA slider semantics
- ⛰️ **Elevation backdrop** — paste your course's elevation points to see your pacing against the terrain
- 📊 **Compare with your real data** — paste actual split times from your watch and overlay them against your plan (everything stays in your browser; nothing is uploaded)
- 🖨️ **Printable pace band** — a cut-out strip of splits and clock times for race day
- 🔗 **Share links & autosave** — your plan persists locally and can be shared as a URL
- 📱 **Installable PWA** — works fully offline; zero runtime dependencies

## Technical notes

The app is plain HTML/CSS/JS across five small files (no frameworks, no build step, no external libraries at runtime): index.html (markup), styles.css, core.js (pure formatting helpers), sports.js (sport definitions and race math), and app.js (state, i18n, rendering, events), loaded as ordinary script tags in order. The chart is hand-built SVG; dragging uses Pointer Events (mouse, touch, and pen all work identically). The pace math lives in pure functions independent of the DOM.

Elite pace anchors are a snapshot of current world records (as of mid-2026) and will drift as records fall — they live in the `SPORTS` config object near the top of the script.

## History

This project began in **2013 as my first data journalism app** ("Race Designer"), built on jQuery UI's resizable widgets because no chart library at the time supported directly resizing bars. The original files are preserved in this repository's history. In 2026 it was rewritten from scratch (with an AI pair programmer) as the dependency-free, multi-sport app it is now — but the core idea is unchanged: manipulate the chart directly instead of filling in a form.

## License

MIT © [Avner Kantor](https://avnerkantor.com)
