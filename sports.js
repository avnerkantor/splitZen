// Splitzen — sport definitions and race mathematics: the SPORTS config
// (distances, presets, pace-tier anchors), triathlon formats, split
// generation, expected-time computation, and plan-text building.
// Reads app state at call time; loaded after core.js, before app.js.

// Every distance-dependent number in the app (pace/speed bounds, split
// count, presets, profile paces) is driven by this one table, indexed
// by sport. Adding a sport later means adding one entry here, nothing
// else in the app hardcodes "running".
//
// All anchor paces are always stored as seconds-per-kilometre
// internally, even for cycling (speed) and swimming (pace/100m):
// display-only conversion happens in fmtEffort(). That keeps every
// other calculation (expected time, difference, dragging) identical
// across sports.
//
// Grounding for the "elite" tier (checked live, not from training
// data, all current as of mid-2026 and will go stale as records fall):
//   Running:  marathon 1:59:30 (Sawe, London 2026), half 57:20
//             (Kiplimo, Lisbon 2026), 10K 26:31 (Kejelcha, 2025).
//   Swimming: 400m free 3:40.07 (Biedermann, 2009, still standing),
//             1500m free 14:30.67 (Finke, Paris 2024). The 10K
//             open-water anchor is an illustrative estimate, open-water
//             marks aren't standardized the way pool records are.
//   Cycling:  the UCI Hour Record (56.792km, Ganna, 2022) is a pure
//             flat effort with no cornering/traffic/climbing, so it's
//             used only as an upper ceiling reference; the anchors
//             below taper down for longer/road-realistic distances and
//             are illustrative, not records, road speed depends
//             heavily on course and drafting.
// "Professional" and "average" tiers in all three sports are
// illustrative ballpark bands, not sourced statistics, there's no
// single agreed definition of either category.
const SPORTS = {
    running: {
        label: "Running", icon: "🏃",
        distance: { min: 1, max: 42.2, step: 0.1 },
        presets: [
            { key: "5k", label: "5K", km: 5 },
            { key: "10k", label: "10K", km: 10 },
            { key: "half", label: "Half", km: 21.0975 },
            { key: "marathon", label: "Marathon", km: 42.195 }
        ],
        defaultKm: 10,
        speedSlider: false, // pace slider: smaller number = faster
        anchors: {
            elite: [{ km: 5, pace: 151 }, { km: 10, pace: 159 }, { km: 21.0975, pace: 163 }, { km: 42.195, pace: 170 }],
            pro: [{ km: 5, pace: 162 }, { km: 10, pace: 171 }, { km: 21.0975, pace: 179 }, { km: 42.195, pace: 192 }],
            average: [{ km: 5, pace: 384 }, { km: 10, pace: 372 }, { km: 21.0975, pace: 370 }, { km: 42.195, pace: 384 }],
            slow: [{ km: 5, pace: 600 }, { km: 10, pace: 720 }, { km: 21.0975, pace: 840 }, { km: 42.195, pace: 960 }]
        }
    },
    cycling: {
        label: "Cycling", icon: "🚴",
        distance: { min: 10, max: 200, step: 1 },
        presets: [
            { key: "20k", label: "20K TT", km: 20 },
            { key: "40k", label: "40K TT", km: 40 },
            { key: "metric-century", label: "Metric Century", km: 100 },
            { key: "century", label: "Century", km: 160.934 }
        ],
        defaultKm: 40,
        speedSlider: true, // speed slider: bigger number = faster (inverted vs. pace)
        // anchors are still seconds/km pace internally (3600/speed_kmh)
        anchors: {
            elite: [{ km: 20, pace: 3600 / 52 }, { km: 40, pace: 3600 / 50 }, { km: 100, pace: 3600 / 44 }, { km: 160.934, pace: 3600 / 40 }],
            pro: [{ km: 20, pace: 3600 / 42 }, { km: 40, pace: 3600 / 40 }, { km: 100, pace: 3600 / 36 }, { km: 160.934, pace: 3600 / 32 }],
            average: [{ km: 20, pace: 3600 / 24 }, { km: 40, pace: 3600 / 22 }, { km: 100, pace: 3600 / 20 }, { km: 160.934, pace: 3600 / 18 }],
            slow: [{ km: 20, pace: 3600 / 10 }, { km: 40, pace: 3600 / 10 }, { km: 100, pace: 3600 / 10 }, { km: 160.934, pace: 3600 / 10 }]
        }
    },
    swimming: {
        label: "Swimming", icon: "🏊",
        distance: { min: 0.1, max: 10, step: 0.05 },
        presets: [
            { key: "400m", label: "400m", km: 0.4 },
            { key: "1500m", label: "1500m", km: 1.5 },
            { key: "5k-ow", label: "5K Open Water", km: 5 },
            { key: "10k-ow", label: "10K Open Water", km: 10 }
        ],
        defaultKm: 1.5,
        speedSlider: false, // pace/100m slider: smaller number = faster
        // anchors stored as seconds/km (i.e. 10x the sec/100m figure)
        anchors: {
            elite: [{ km: 0.4, pace: 550 }, { km: 1.5, pace: 580 }, { km: 10, pace: 640 }],
            pro: [{ km: 0.4, pace: 620 }, { km: 1.5, pace: 700 }, { km: 10, pace: 800 }],
            average: [{ km: 0.4, pace: 1200 }, { km: 1.5, pace: 1600 }, { km: 10, pace: 2000 }],
            slow: [{ km: 0.4, pace: 2400 }, { km: 1.5, pace: 3000 }, { km: 10, pace: 3600 }]
        }
    }
};

function getSport() { return SPORTS[state.sport === "triathlon" ? "running" : state.sport]; }
function isTri() { return state.sport === "triathlon"; }

// Triathlon is a meta-mode over the three base sports: standard race
// formats with fixed leg distances (these ARE standardized, unlike
// the tiers), per-leg effort targets, and T1/T2 transitions. Leg
// paces are stored in the same internal unit as everything else
// (seconds per km) and reuse each base sport's anchors and formatting.
const TRI_PRESETS = [
    { key: "sprint", label: "Sprint", swimKm: 0.75, bikeKm: 20, runKm: 5 },
    { key: "olympic", label: "Olympic", swimKm: 1.5, bikeKm: 40, runKm: 10 },
    { key: "half", label: "70.3", swimKm: 1.9, bikeKm: 90, runKm: 21.0975 },
    { key: "full", label: "Ironman", swimKm: 3.8, bikeKm: 180, runKm: 42.195 }
];

function getTriPreset() {
    return TRI_PRESETS.find(function (p) { return p.key === state.tri.preset; }) || TRI_PRESETS[1];
}

function computeTriTotal() {
    const p = getTriPreset();
    const swimSec = state.tri.swimPace * p.swimKm;
    const bikeSec = state.tri.bikePace * p.bikeKm;
    const runSec = state.tri.runPace * p.runKm;
    const t1 = state.tri.t1Min * 60, t2 = state.tri.t2Min * 60;
    return {
        legs: [
            { key: "swim", sport: "swimming", km: p.swimKm, paceSec: state.tri.swimPace, timeSec: swimSec },
            { key: "t1", timeSec: t1 },
            { key: "bike", sport: "cycling", km: p.bikeKm, paceSec: state.tri.bikePace, timeSec: bikeSec },
            { key: "t2", timeSec: t2 },
            { key: "run", sport: "running", km: p.runKm, paceSec: state.tri.runPace, timeSec: runSec }
        ],
        totalSec: swimSec + t1 + bikeSec + t2 + runSec
    };
}

// Diverging color scale for the bars: faster than target trends cool
// (blue), on-target is the neutral mid-blue, slower trends warm
// (orange). Makes the shape of a strategy readable without reading
// any numbers. delta is seconds/km off target; halfRange normalizes
// so colors stay comparable as the axis rescales.
function deviationColor(delta, halfRange) {
    const t = clamp(delta / halfRange, -1, 1); // -1 fastest .. +1 slowest
    if (t < 0) {
        // toward cyan-blue as it gets faster
        const k = -t;
        return "rgb(" + Math.round(41 - 20 * k) + "," + Math.round(137 + 60 * k) + "," + Math.round(216 + 30 * k) + ")";
    }
    // toward warm orange as it gets slower
    return "rgb(" + Math.round(41 + 190 * t) + "," + Math.round(137 + 10 * t) + "," + Math.round(216 - 160 * t) + ")";
}

// The fast bound is the current world-record-equivalent pace/speed
// itself: you can't design a plan faster than that, which is both a
// realistic limit and a nice tie-in with the Olympic profile button
// sitting right at the edge.
function getPaceBounds(raceKm) {
    const sport = getSport();
    return { fast: paceAtDistance(sport.anchors.elite, raceKm), slow: paceAtDistance(sport.anchors.slow, raceKm) };
}

// Fewer splits make sense for shorter races/swims (a 400m swim doesn't
// need 8 segments), more splits are usable on longer ones. Caps at 8,
// see the earlier discussion, thin bars stop being usable much past
// that. Scale factor differs per sport since "distance" means very
// different things (200km ride vs. 1.5km swim).
function getMaxSplits(raceKm) {
    const divisor = state.sport === "cycling" ? 20 : (state.sport === "swimming" ? 0.4 : 2);
    return clamp(Math.round(raceKm / divisor), 1, 8);
}



function makeDeltas(pattern, numSplits, spreadSec) {
    if (numSplits === 1) return [0]; // one split = flat pace, no shape applies
    const deltas = [];
    for (let i = 0; i < numSplits; i++) {
        const t = i / (numSplits - 1);
        let offset = 0;
        if (pattern === "negative") offset = spreadSec - t * 2 * spreadSec;
        else if (pattern === "positive") offset = -spreadSec + t * 2 * spreadSec;
        deltas.push(offset);
    }
    return deltas;
}

function computeExpected(raceKm, targetTimeSec, paceTargetSec, deltas) {
    const numSplits = deltas.length;
    const distPerSplit = raceKm / numSplits;
    let expectedTotalSec = 0;
    const perSplit = deltas.map(function (d) {
        const paceSec = paceTargetSec + d;
        const timeSec = paceSec * distPerSplit;
        expectedTotalSec += timeSec;
        return { paceSec: paceSec, timeSec: timeSec, distKm: distPerSplit };
    });
    const differenceSec = expectedTotalSec - targetTimeSec;
    return { perSplit: perSplit, expectedTotalSec: expectedTotalSec, differenceSec: differenceSec };
}

// Plain-text rendering of the current plan, for copy/paste elsewhere
// (a notes app, a message to a running buddy, a coach). Pure function of
// state + the already-computed result, no DOM involved.
function buildPlanText(s, result) {
    const lines = [];
    const sportConf = SPORTS[s.sport];
    const shapeLabel = s.pattern === "custom" ? t("custom_shape") : t("pat_" + s.pattern) + " " + t("split_word");
    const effortWord = sportConf.speedSlider ? t("speed_word") : t("pace_word");
    lines.push(
        t("plan_head") + ": " + t("sport_" + s.sport) + ", " + fmtDistance(s.raceKm, s.unit, s.sport) +
        " @ " + fmtEffort(s.paceTargetSec, s.unit, s.sport) + " " + t("lbl_target").toLowerCase() + " " + effortWord.toLowerCase() +
        " (" + t("goal_word") + " " + fmtClock(s.targetTimeSec) + ")"
    );
    lines.push(
        (s.numSplits === 1 ? t("flat_no_splits") : shapeLabel + ", " + s.numSplits + " " + t("splits_word")) + ":"
    );
    let cum = 0;
    result.perSplit.forEach(function (split, i) {
        const from = cum;
        cum += split.distKm;
        lines.push(
            "  " + (i + 1) + ". " + fmtDistance(from, s.unit, s.sport) + " " + t("to_word") + " " + fmtDistance(cum, s.unit, s.sport) +
            ": " + fmtEffort(split.paceSec, s.unit, s.sport) + " (" + fmtClock(split.timeSec) + ")"
        );
    });
    const diffSign = result.differenceSec > 0 ? "+" : "";
    lines.push(
        t("expected_total") + ": " + fmtClock(result.expectedTotalSec) +
        " (" + diffSign + fmtClock(result.differenceSec) + " " + t("vs_target") + ")"
    );
    return lines.join("\n");
}
