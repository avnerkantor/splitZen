// Splitzen — pure formatting and interpolation helpers.
// No DOM, no state. Loaded first.

"use strict";

// ---------- Pure math (no DOM) ----------
function fmtClock(totalSec) {
    totalSec = Math.round(totalSec);
    const neg = totalSec < 0;
    totalSec = Math.abs(totalSec);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    const out = h > 0 ? (h + ":" + mm + ":" + ss) : (m + ":" + ss);
    return (neg ? "-" : "") + out;
}

function fmtPace(secPerKm) {
    secPerKm = Math.round(secPerKm);
    const neg = secPerKm < 0;
    secPerKm = Math.abs(secPerKm);
    const m = Math.floor(secPerKm / 60);
    const s = secPerKm % 60;
    return (neg ? "-" : "") + m + ":" + String(s).padStart(2, "0");
}

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

const KM_PER_MI = 1.609344;
function fmtDistance(km, unit, sport) {
    if (sport === "swimming") return Math.round(km * 1000) + " m"; // meters is the universal swim unit
    if (unit === "mi") return (km / KM_PER_MI).toFixed(1) + " mi";
    return (Math.round(km * 10) / 10) + " km";
}
// paceSecPerKm is always stored internally as seconds/km regardless of
// sport, this is the one place that turns it into what each sport
// actually reads on a stopwatch: pace/km for running, speed for
// cycling (inverted, bigger number = faster), pace/100m for swimming.
function fmtEffort(paceSecPerKm, unit, sport, noSuffix) {
    if (sport === "cycling") {
        const speedKmh = 3600 / paceSecPerKm;
        const val = (unit === "mi") ? (speedKmh / KM_PER_MI).toFixed(1) : speedKmh.toFixed(1);
        return noSuffix ? val : val + (unit === "mi" ? " mph" : " km/h");
    }
    if (sport === "swimming") {
        const val = fmtPace(paceSecPerKm / 10);
        return noSuffix ? val : val + " /100m";
    }
    const val = (unit === "mi") ? fmtPace(paceSecPerKm * KM_PER_MI) : fmtPace(paceSecPerKm);
    return noSuffix ? val : val + (unit === "mi" ? " /mi" : " /km");
}

function paceAtDistance(anchors, km) {
    if (km <= anchors[0].km) return anchors[0].pace;
    for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i], b = anchors[i + 1];
        if (km >= a.km && km <= b.km) {
            const t = (km - a.km) / (b.km - a.km);
            return a.pace + t * (b.pace - a.pace);
        }
    }
    return anchors[anchors.length - 1].pace;
}
