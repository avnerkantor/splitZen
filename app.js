// Splitzen — application: state, persistence, i18n, rendering, and all
// event wiring. Loaded last; depends on core.js and sports.js.

// ---------- State ----------
const DEFAULT_STATE = {
    sport: "running",
    raceKm: 10,
    targetTimeSec: 3600,
    paceTargetSec: 360,
    numSplits: 3,
    pattern: "negative",
    deltas: makeDeltas("negative", 3, 8),
    unit: "km",
    lang: "en",
    tri: { preset: "olympic", swimPace: 1600, bikePace: 3600 / 25, runPace: 330, t1Min: 2, t2Min: 1.5 }
};

const STORAGE_KEY = "racedesigner:v1";

function serializeState(s) {
    return {
        sport: s.sport, raceKm: s.raceKm, targetTimeSec: s.targetTimeSec, paceTargetSec: s.paceTargetSec,
        numSplits: s.numSplits, pattern: s.pattern, deltas: s.deltas, unit: s.unit,
        lang: s.lang, tri: s.tri
    };
}

function isValidState(obj) {
    const valid = obj && typeof obj.raceKm === "number" && typeof obj.targetTimeSec === "number" &&
        typeof obj.paceTargetSec === "number" && Array.isArray(obj.deltas) &&
        obj.deltas.length === obj.numSplits && obj.deltas.every(function (d) { return typeof d === "number"; });
    if (!valid) return false;
    // Plans saved before multi-sport / triathlon / i18n support won't
    // have these fields; default them rather than rejecting the save.
    if (!obj.sport || (!SPORTS[obj.sport] && obj.sport !== "triathlon")) obj.sport = "running";
    if (obj.lang !== "he") obj.lang = "en";
    if (!obj.tri || typeof obj.tri.swimPace !== "number") obj.tri = JSON.parse(JSON.stringify(DEFAULT_STATE.tri));
    return true;
}

function loadFromUrl() {
    try {
        const params = new URLSearchParams(location.search);
        const encoded = params.get("s");
        if (!encoded) return null;
        const parsed = JSON.parse(atob(decodeURIComponent(encoded)));
        return isValidState(parsed) ? parsed : null;
    } catch (e) {
        return null; // malformed or tampered link: fall through to other sources
    }
}

function loadFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return isValidState(parsed) ? parsed : null;
    } catch (e) {
        return null;
    }
}

function saveToStorage(s) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState(s)));
        return true;
    } catch (e) {
        return false; // private browsing / storage disabled: not fatal
    }
}

const stateFromUrl = loadFromUrl();
const loaded = stateFromUrl || loadFromStorage();
const state = Object.assign({}, DEFAULT_STATE, loaded || {});

// ---------- i18n ----------
// Every user-facing string lives here. Static markup carries
// data-i18n="key" attributes applied by applyLanguage(); dynamic
// strings built in JS go through t(). Hebrew flips the page to RTL;
// the chart itself stays LTR (time and distance flow left-to-right
// in Hebrew sports coverage too).
const I18N = {
    en: {
        tagline: "Visualize Your Race",
        about_summary: "What is this, and how do I pick a split shape?",
        panel_title: "Design Panel",
        lbl_preset: "Preset", lbl_distance: "Distance", lbl_time_target: "Time Target",
        lbl_target: "Target", lbl_splits: "Splits", lbl_split_shape: "Split shape",
        lbl_profiles: "Compare to a profile",
        pat_negative: "Negative", pat_constant: "Constant", pat_positive: "Positive",
        prof_olympic: "Olympic", prof_pro: "Pro", prof_average: "Average",
        hint_profiles: "Tap a profile to set the target for this distance.",
        sec_elevation: "Course elevation (optional)",
        sec_compare: "Compare with your race data",
        sec_export: "Export & share",
        lbl_elev: "Elevation points, comma-separated (meters)",
        lbl_actual: "Paste your split times, one per line",
        lbl_plan_text: "Plan as text",
        btn_show: "Show on chart", btn_clear: "Clear", btn_clear2: "Clear",
        btn_overlay: "Overlay on chart", btn_copy_plan: "Copy plan text",
        btn_pace_band: "Print pace band", btn_share: "Copy share link",
        sport_running: "Running", sport_cycling: "Cycling", sport_swimming: "Swimming", sport_triathlon: "Triathlon",
        tri_swim: "Swim", tri_bike: "Bike", tri_run: "Run",
        tri_transitions: "Transitions (T1 / T2, minutes)",
        pace_word: "Pace", speed_word: "Speed",
        flat_pace: "1 (flat pace)",
        expected_time: "Expected time", difference: "Difference vs target",
        total_time: "Total time",
        legend_actual: "— your actual splits", target_word: "target",
        copied: "Copied to clipboard",
        copy_fail_link: "Couldn't auto-copy, link is selected below",
        copy_fail_text: "Couldn't auto-copy, text is selected above",
        saved: "Saved",
        plan_head: "Splitzen plan", goal_word: "goal",
        custom_shape: "custom shape", split_word: "split", splits_word: "splits",
        flat_no_splits: "Flat pace, no splits", expected_total: "Expected total",
        vs_target: "vs target", to_word: "to", at_word: "At", clock_word: "Clock",
        lang_button: "עברית"
    },
    he: {
        tagline: "לעצב את קצב המרוץ",
        about_summary: "מה זה, ואיך בוחרים צורת פיצול?",
        panel_title: "לוח עיצוב",
        lbl_preset: "מרחק נפוץ", lbl_distance: "מרחק", lbl_time_target: "יעד זמן",
        lbl_target: "יעד", lbl_splits: "מקטעים", lbl_split_shape: "צורת פיצול",
        lbl_profiles: "השוואה לפרופיל",
        pat_negative: "שלילי", pat_constant: "קבוע", pat_positive: "חיובי",
        prof_olympic: "אולימפי", prof_pro: "מקצוען", prof_average: "ממוצע",
        hint_profiles: "הקישו על פרופיל כדי לקבוע את היעד למרחק הזה.",
        sec_elevation: "פרופיל גובה (רשות)",
        sec_compare: "השוואה לנתוני מרוץ אמיתיים",
        sec_export: "ייצוא ושיתוף",
        lbl_elev: "נקודות גובה, מופרדות בפסיקים (מטרים)",
        lbl_actual: "הדביקו זמני מקטעים, אחד בכל שורה",
        lbl_plan_text: "התוכנית כטקסט",
        btn_show: "הצגה בגרף", btn_clear: "ניקוי", btn_clear2: "ניקוי",
        btn_overlay: "הצגה על הגרף", btn_copy_plan: "העתקת התוכנית",
        btn_pace_band: "הדפסת רצועת קצב", btn_share: "העתקת קישור לשיתוף",
        sport_running: "ריצה", sport_cycling: "אופניים", sport_swimming: "שחייה", sport_triathlon: "טריאתלון",
        tri_swim: "שחייה", tri_bike: "אופניים", tri_run: "ריצה",
        tri_transitions: "מעברים (T1 / T2, דקות)",
        pace_word: "קצב", speed_word: "מהירות",
        flat_pace: "1 (קצב אחיד)",
        expected_time: "זמן צפוי", difference: "הפרש מהיעד",
        total_time: "זמן כולל",
        legend_actual: "— המקטעים שלכם בפועל", target_word: "יעד",
        copied: "הועתק ללוח",
        copy_fail_link: "ההעתקה נכשלה, הקישור מסומן למטה",
        copy_fail_text: "ההעתקה נכשלה, הטקסט מסומן למעלה",
        saved: "נשמר",
        plan_head: "תוכנית Splitzen", goal_word: "יעד",
        custom_shape: "צורה מותאמת", split_word: "פיצול", splits_word: "מקטעים",
        flat_no_splits: "קצב אחיד, ללא מקטעים", expected_total: "סך הכול צפוי",
        vs_target: "מול היעד", to_word: "עד", at_word: "נקודה", clock_word: "שעון",
        lang_button: "English"
    }
};

function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function applyLanguage() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "he" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
        el.textContent = t(el.dataset.i18n);
    });
    document.getElementById("langToggle").textContent = t("lang_button");
}

// Session-only overlays: deliberately NOT part of the persisted state.
// The elevation sketch is course-specific and cheap to re-paste; the
// actual race data is personal, the whole point of the compare feature
// is that it lives in this browser tab's memory and nowhere else.
let elevationPoints = null; // array of numbers, or null
let actualPaces = null; // array of seconds-per-km values, or null

function parseElevation(text) {
    const nums = text.split(/[,\n\s]+/).map(function (t) { return parseFloat(t); })
        .filter(function (n) { return isFinite(n); });
    return nums.length >= 2 ? nums : null;
}

// Each line is a time (m:ss or h:mm:ss) for one equal-length segment of
// the current race distance, e.g. km splits from a watch for a 10K.
// Returns seconds-per-km paces, or null with a reason for bad input.
function parseActualSplits(text, raceKm) {
    const lines = text.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length === 0) return { error: "No lines found." };
    const times = [];
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
        if (!m) return { error: "Line " + (i + 1) + " (\"" + lines[i] + "\") isn't a time like 5:52 or 1:05:30." };
        let sec;
        if (m[3] !== undefined) sec = (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]);
        else sec = (+m[1]) * 60 + (+m[2]);
        times.push(sec);
    }
    const segKm = raceKm / times.length;
    return { paces: times.map(function (t) { return t / segKm; }) };
}

if (stateFromUrl) {
    // A shared link should seed your working copy once, not pin every
    // future reload back to the state it was shared at. Clear the query
    // string and save immediately so the next plain refresh keeps
    // whatever you go on to change, instead of silently reverting to
    // the link's original plan.
    history.replaceState(null, "", location.pathname);
    saveToStorage(state);
}


// ---------- DOM refs ----------
const svg = document.getElementById("paceChart");
const barsGroup = document.getElementById("barsGroup");
const leftAxis = document.getElementById("leftAxis");
const bottomAxis = document.getElementById("bottomAxis");
const gridGroup = document.getElementById("gridGroup");
const elevationGroup = document.getElementById("elevationGroup");
const overlayGroup = document.getElementById("overlayGroup");
const elevationInput = document.getElementById("elevationInput");
const actualInput = document.getElementById("actualInput");
const actualStatus = document.getElementById("actualStatus");
const elevationDetails = document.getElementById("elevationDetails");

const raceRange = document.getElementById("raceRange");
const timeRange = document.getElementById("timeRange");
const paceRange = document.getElementById("paceRange");
const splitsRange = document.getElementById("splitsRange");
const raceVal = document.getElementById("raceVal");
const timeVal = document.getElementById("timeVal");
const paceVal = document.getElementById("paceVal");
const paceLabel = document.getElementById("paceLabel");
const splitsVal = document.getElementById("splitsVal");
const summaryEl = document.getElementById("summary");
const patternButtons = document.querySelectorAll(".pattern-buttons button[data-pattern]");
const presetButtons = document.querySelectorAll("#presetButtons button[data-preset-index]");
const unitToggle = document.getElementById("unitToggle");
const unitButtons = document.querySelectorAll(".unit-toggle button[data-unit]");
const sportTabButtons = document.querySelectorAll("#sportTabs button[data-sport]");
const profileButtons = document.querySelectorAll("#profileButtons button[data-profile]");
const profilePaceEls = document.querySelectorAll("[data-profile-pace]");
const shareBtn = document.getElementById("shareBtn");
const shareLinkInput = document.getElementById("shareLink");
const shareStatus = document.getElementById("shareStatus");
const saveStatus = document.getElementById("saveStatus");
const planSummaryEl = document.getElementById("planSummary");
const copyPlanBtn = document.getElementById("copyPlanBtn");
const planStatus = document.getElementById("planStatus");

// ---------- Chart geometry ----------
const VB_W = 1000, VB_H = 420;
const CHART_LEFT = 55, CHART_RIGHT = 10, CHART_TOP = 10, CHART_BOTTOM = 30;
const chartWidth = VB_W - CHART_LEFT - CHART_RIGHT;
const chartHeight = VB_H - CHART_TOP - CHART_BOTTOM;
const BAR_GAP = 4;

function svgEl(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
}

// Convert a pointer event's client coordinates into this SVG's user
// coordinate space, so dragging works correctly regardless of how the
// SVG has been scaled/stretched by CSS.
function clientToSvgY(clientY) {
    const pt = svg.createSVGPoint();
    pt.x = 0;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    return pt.matrixTransform(ctm.inverse()).y;
}

// Single shared definition of the pace <-> y-coordinate mapping, used by
// both render() and the drag handlers, so they can never disagree about
// where a given pace sits on the chart.
function paceToSvgY(paceSec, halfRange) {
    const paceMin = state.paceTargetSec - halfRange;
    const paceMax = state.paceTargetSec + halfRange;
    const frac = clamp((paceSec - paceMin) / (paceMax - paceMin), 0, 1);
    return CHART_TOP + (chartHeight - chartHeight * frac);
}
function svgYToPace(y, halfRange) {
    const paceMin = state.paceTargetSec - halfRange;
    const paceMax = state.paceTargetSec + halfRange;
    const clampedY = clamp(y, CHART_TOP, CHART_TOP + chartHeight);
    const frac = ((CHART_TOP + chartHeight) - clampedY) / chartHeight;
    return paceMin + frac * (paceMax - paceMin);
}

// ---------- Rendering ----------
function render() {
    // Common chrome that applies in every mode
    sportTabButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.sport === state.sport);
    });
    document.getElementById("singleSportControls").style.display = isTri() ? "none" : "block";
    document.getElementById("splitControls").style.display = isTri() ? "none" : "block";
    document.getElementById("triControls").style.display = isTri() ? "block" : "none";
    document.getElementById("profileButtons").parentElement.style.display = "block";
    elevationDetails.style.display = isTri() ? "none" : "block";
    document.getElementById("compareDetails").style.display = isTri() ? "none" : "block";

    if (isTri()) { renderTri(); return; }

    const sportNow = getSport();

    // Sync slider positions + numeric read-outs
    raceRange.value = state.raceKm;
    timeRange.value = state.targetTimeSec;
    paceRange.value = sportNow.speedSlider ? (3600 / state.paceTargetSec).toFixed(1) : state.paceTargetSec;
    splitsRange.value = state.numSplits;

    raceVal.textContent = fmtDistance(state.raceKm, state.unit, state.sport);
    timeVal.textContent = fmtClock(state.targetTimeSec);
    paceVal.textContent = fmtEffort(state.paceTargetSec, state.unit, state.sport);
    paceLabel.textContent = sportNow.speedSlider ? t("speed_word") : t("pace_word");
    splitsVal.textContent = state.numSplits === 1 ? t("flat_pace") : state.numSplits;

    patternButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.pattern === state.pattern);
    });
    unitButtons.forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.unit === state.unit);
    });
    // Meters is the only unit swimmers actually use, km/mi has no
    // natural reading for a 400m pool swim, so hide the toggle rather
    // than let it silently do nothing.
    unitToggle.style.display = state.sport === "swimming" ? "none" : "flex";

    profilePaceEls.forEach(function (el) {
        const anchors = sportNow.anchors[el.dataset.profilePace];
        const paceSec = paceAtDistance(anchors, state.raceKm);
        const timeSec = paceSec * state.raceKm;
        el.textContent = fmtEffort(paceSec, state.unit, state.sport) + " · " + fmtClock(timeSec);
    });

    const result = computeExpected(state.raceKm, state.targetTimeSec, state.paceTargetSec, state.deltas);

    // Auto-scale the pace axis so bars never clip, min half-range 20s.
    // While actively dragging, reuse the frozen range captured at
    // pointerdown instead of recomputing it: recomputing live here made
    // the axis grow on every pointermove, which made a bar you were
    // pulling toward the edge visually shrink back under your finger,
    // a rubber-band effect that looked like the bar refusing to move.
    const halfRange = (dragIndex !== null && frozenHalfRange !== null) ? frozenHalfRange : neededHalfRange();
    const paceMin = state.paceTargetSec - halfRange;
    const paceMax = state.paceTargetSec + halfRange;

    // --- grid + left axis (pace ticks) ---
    gridGroup.innerHTML = "";
    leftAxis.innerHTML = "";
    const TICKS = 5;
    for (let i = 0; i <= TICKS; i++) {
        const frac = i / TICKS;
        const y = CHART_TOP + chartHeight * frac;
        const paceAtTick = paceMax - frac * (paceMax - paceMin);
        gridGroup.appendChild(svgEl("line", {
            class: "grid-line",
            x1: CHART_LEFT, x2: VB_W - CHART_RIGHT, y1: y, y2: y
        }));
        const label = svgEl("text", {
            class: "axis-label", x: CHART_LEFT - 8, y: y + 4, "text-anchor": "end"
        });
        label.textContent = fmtEffort(paceAtTick, state.unit, state.sport, true);
        leftAxis.appendChild(label);
    }

    // Target-pace reference line: makes the shape of a split strategy
    // readable at a glance, every bar top above this line is a slower
    // segment, every one below it is faster.
    const targetY = paceToSvgY(state.paceTargetSec, halfRange);
    gridGroup.appendChild(svgEl("line", {
        class: "target-line",
        x1: CHART_LEFT, x2: VB_W - CHART_RIGHT, y1: targetY, y2: targetY
    }));
    const targetLabel = svgEl("text", {
        class: "target-line-label", x: VB_W - CHART_RIGHT - 4, y: targetY - 5, "text-anchor": "end"
    });
    targetLabel.textContent = t("target_word");
    gridGroup.appendChild(targetLabel);

    // --- elevation backdrop (visual only, doesn't affect calculations) ---
    elevationGroup.innerHTML = "";
    if (elevationPoints && elevationPoints.length >= 2 && state.sport !== "swimming") {
        const elevMax = Math.max.apply(null, elevationPoints);
        const elevMin = Math.min.apply(null, elevationPoints);
        const span = Math.max(elevMax - elevMin, 1);
        const usableH = chartHeight * 0.5; // keep it a backdrop, not a mountain over the bars
        let d = "M " + CHART_LEFT + " " + (CHART_TOP + chartHeight);
        elevationPoints.forEach(function (e, i) {
            const px = CHART_LEFT + (chartWidth * i) / (elevationPoints.length - 1);
            const py = CHART_TOP + chartHeight - ((e - elevMin) / span) * usableH;
            d += " L " + px + " " + py;
        });
        d += " L " + (CHART_LEFT + chartWidth) + " " + (CHART_TOP + chartHeight) + " Z";
        elevationGroup.appendChild(svgEl("path", { d: d, class: "elevation-area" }));
    }

    // --- bars ---
    barsGroup.innerHTML = "";
    const n = state.numSplits;
    const barWidth = chartWidth / n - BAR_GAP;
    let cumDist = 0;
    result.perSplit.forEach(function (split, i) {
        const x = CHART_LEFT + (chartWidth / n) * i + BAR_GAP / 2;
        const y = paceToSvgY(split.paceSec, halfRange);
        const h = (CHART_TOP + chartHeight) - y;

        const bar = svgEl("rect", {
            class: "bar" + (i === dragIndex ? " dragging" : ""), x: x, y: y, width: barWidth, height: Math.max(h, 4),
            rx: 2, fill: deviationColor(state.deltas[i], halfRange),
            tabindex: "0", role: "slider",
            "aria-orientation": "vertical",
            "aria-label": "Segment " + (i + 1) + " of " + n,
            "aria-valuemin": Math.round(paceMin), "aria-valuemax": Math.round(paceMax),
            "aria-valuenow": Math.round(split.paceSec),
            "aria-valuetext": fmtEffort(split.paceSec, state.unit, state.sport)
        });
        bar.dataset.index = i;
        barsGroup.appendChild(bar);

        // drag handle strip along the top edge, easier to grab than a 1px edge
        const handle = svgEl("rect", {
            class: "bar-handle", x: x, y: y, width: barWidth, height: 6, rx: 2
        });
        handle.dataset.index = i;
        barsGroup.appendChild(handle);

        const label = svgEl("text", {
            class: "bar-label", x: x + barWidth / 2, y: y + 18
        });
        label.textContent = fmtEffort(split.paceSec, state.unit, state.sport, true);
        barsGroup.appendChild(label);

        attachDrag(bar, i);
        attachDrag(handle, i);
        attachKeyboard(bar, i);

        cumDist += split.distKm;
    });

    // --- actual race data overlay (client-side only, never persisted) ---
    overlayGroup.innerHTML = "";
    if (actualPaces && actualPaces.length >= 1) {
        const stepW = chartWidth / actualPaces.length;
        let d = "";
        actualPaces.forEach(function (paceSec, i) {
            const y = paceToSvgY(paceSec, halfRange);
            const x1 = CHART_LEFT + stepW * i;
            const x2 = x1 + stepW;
            d += (i === 0 ? "M " : " L ") + x1 + " " + y + " L " + x2 + " " + y;
        });
        overlayGroup.appendChild(svgEl("path", { d: d, class: "actual-line" }));
        const legend = svgEl("text", { class: "actual-legend", x: CHART_LEFT + 6, y: CHART_TOP + 14 });
        legend.textContent = t("legend_actual");
        overlayGroup.appendChild(legend);
    }

    // --- bottom axis (cumulative distance) ---
    bottomAxis.innerHTML = "";
    let running = 0;
    for (let i = 0; i <= n; i++) {
        const x = CHART_LEFT + (chartWidth / n) * i;
        const label = svgEl("text", {
            class: "axis-label", x: x, y: VB_H - 8, "text-anchor": i === 0 ? "start" : (i === n ? "end" : "middle")
        });
        label.textContent = fmtDistance(running, state.unit, state.sport);
        bottomAxis.appendChild(label);
        if (i < n) running += state.raceKm / n;
    }

    // --- summary ---
    const diffClass = result.differenceSec > 0 ? "diff-over" : (result.differenceSec < 0 ? "diff-under" : "");
    const diffSign = result.differenceSec > 0 ? "+" : "";
    summaryEl.innerHTML =
        t("expected_time") + ": <strong>" + fmtClock(result.expectedTotalSec) + "</strong><br/>" +
        t("difference") + ": <strong class=\"" + diffClass + "\">" + diffSign + fmtClock(result.differenceSec) + "</strong>";

    planSummaryEl.value = buildPlanText(state, result);

    restoreBarFocus();
    scheduleSave();
}

// ---------- Triathlon rendering ----------
const TRI_LEG_COLORS = { swim: "#21a1e4", t1: "#6b7a8f", bike: "#2989d8", t2: "#6b7a8f", run: "#e6963c" };

function renderTri() {
    const tri = computeTriTotal();
    const p = getTriPreset();

    // presets highlight + slider positions
    presetButtons.forEach(function (btn, i) {
        btn.classList.toggle("active", TRI_PRESETS[i].key === state.tri.preset);
    });
    document.getElementById("triSwimRange").value = state.tri.swimPace;
    document.getElementById("triBikeRange").value = (3600 / state.tri.bikePace).toFixed(1);
    document.getElementById("triRunRange").value = state.tri.runPace;
    document.getElementById("triT1").value = state.tri.t1Min;
    document.getElementById("triT2").value = state.tri.t2Min;

    document.getElementById("triSwimVal").textContent =
        fmtDistance(p.swimKm, state.unit, "swimming") + " @ " + fmtEffort(state.tri.swimPace, state.unit, "swimming");
    document.getElementById("triBikeVal").textContent =
        fmtDistance(p.bikeKm, state.unit, "cycling") + " @ " + fmtEffort(state.tri.bikePace, state.unit, "cycling");
    document.getElementById("triRunVal").textContent =
        fmtDistance(p.runKm, state.unit, "running") + " @ " + fmtEffort(state.tri.runPace, state.unit, "running");

    // profiles: caption shows the TOTAL time at that tier across all legs
    profilePaceEls.forEach(function (el) {
        const tier = el.dataset.profilePace;
        let total = state.tri.t1Min * 60 + state.tri.t2Min * 60;
        total += paceAtDistance(SPORTS.swimming.anchors[tier], p.swimKm) * p.swimKm;
        total += paceAtDistance(SPORTS.cycling.anchors[tier], p.bikeKm) * p.bikeKm;
        total += paceAtDistance(SPORTS.running.anchors[tier], p.runKm) * p.runKm;
        el.textContent = fmtClock(total);
    });

    // --- stacked time-budget chart ---
    gridGroup.innerHTML = ""; leftAxis.innerHTML = ""; barsGroup.innerHTML = "";
    overlayGroup.innerHTML = ""; elevationGroup.innerHTML = ""; bottomAxis.innerHTML = "";
    const BAR_TOP = CHART_TOP + chartHeight * 0.28;
    const BAR_H = chartHeight * 0.34;
    let x = CHART_LEFT;
    tri.legs.forEach(function (leg) {
        const w = chartWidth * (leg.timeSec / tri.totalSec);
        const seg = svgEl("rect", {
            x: x, y: BAR_TOP, width: Math.max(w, 1), height: BAR_H,
            fill: TRI_LEG_COLORS[leg.key], rx: 2
        });
        barsGroup.appendChild(seg);
        if (w > 44) { // label only segments wide enough to hold text
            const nameLbl = svgEl("text", { class: "bar-label", x: x + w / 2, y: BAR_TOP - 10 });
            nameLbl.textContent = leg.sport ? t("tri_" + leg.key) : leg.key.toUpperCase();
            barsGroup.appendChild(nameLbl);
            const timeLbl = svgEl("text", { class: "bar-label", x: x + w / 2, y: BAR_TOP + BAR_H / 2 + 5 });
            timeLbl.textContent = fmtClock(leg.timeSec);
            barsGroup.appendChild(timeLbl);
            if (leg.sport) {
                const paceLbl = svgEl("text", { class: "axis-label", x: x + w / 2, y: BAR_TOP + BAR_H + 20, "text-anchor": "middle" });
                paceLbl.textContent = fmtEffort(leg.paceSec, state.unit, leg.sport, true);
                barsGroup.appendChild(paceLbl);
            }
        }
        x += w;
    });
    // Cumulative clock ticks under the bar. Transitions are tiny time
    // slices, so their ticks land nearly on top of the neighboring
    // leg's tick; printing every label caused overlapping text. Rule:
    // a label is printed only if it has enough horizontal room after
    // the previous printed label AND before the final total (which is
    // always printed, it's the most important number on the axis).
    const MIN_LABEL_GAP = 70; // SVG units, comfortably wider than a clock label
    const endX = CHART_LEFT + chartWidth;
    let cumT = 0, lastLabelX = -Infinity;
    tri.legs.forEach(function (leg, idx) {
        cumT += leg.timeSec;
        const tx = CHART_LEFT + chartWidth * (cumT / tri.totalSec);
        const isLast = idx === tri.legs.length - 1;
        bottomAxis.appendChild(svgEl("line", { class: "grid-line", x1: tx, x2: tx, y1: BAR_TOP + BAR_H, y2: BAR_TOP + BAR_H + 6 }));
        if (isLast || (tx - lastLabelX >= MIN_LABEL_GAP && endX - tx >= MIN_LABEL_GAP)) {
            const lbl = svgEl("text", { class: "axis-label", x: tx, y: VB_H - 8, "text-anchor": "end" });
            lbl.textContent = fmtClock(cumT);
            bottomAxis.appendChild(lbl);
            lastLabelX = tx;
        }
    });

    summaryEl.innerHTML = t("total_time") + ": <strong>" + fmtClock(tri.totalSec) + "</strong>";

    // plan text for tri
    const lines = [t("plan_head") + ": " + t("sport_triathlon") + " " + p.label];
    let cum = 0;
    tri.legs.forEach(function (leg) {
        cum += leg.timeSec;
        if (leg.sport) {
            lines.push("  " + t("tri_" + leg.key) + " " + fmtDistance(leg.km, state.unit, leg.sport) +
                " @ " + fmtEffort(leg.paceSec, state.unit, leg.sport) +
                " = " + fmtClock(leg.timeSec) + " (" + t("clock_word") + " " + fmtClock(cum) + ")");
        } else {
            lines.push("  " + leg.key.toUpperCase() + " = " + fmtClock(leg.timeSec) + " (" + t("clock_word") + " " + fmtClock(cum) + ")");
        }
    });
    lines.push(t("total_time") + ": " + fmtClock(tri.totalSec));
    planSummaryEl.value = lines.join("\n");

    scheduleSave();
}

// Debounced autosave: dragging fires many renders per second, so batch
// writes instead of hitting localStorage on every single frame.
let saveTimer = null;
function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
        const ok = saveToStorage(state);
        if (saveStatus) saveStatus.textContent = ok ? t("saved") : "";
        if (ok) setTimeout(function () { if (saveStatus) saveStatus.textContent = ""; }, 1500);
    }, 400);
}

// ---------- Dragging (Pointer Events: works for mouse, touch, and pen alike) ----------
let dragIndex = null;
let frozenHalfRange = null; // axis half-range snapshot, held steady for the duration of a drag
let dragGrabOffsetY = 0; // vertical offset between the pointer and the bar's top edge at grab time

function neededHalfRange() {
    const maxAbsDelta = state.deltas.reduce(function (m, d) { return Math.max(m, Math.abs(d)); }, 0);
    return Math.max(20, maxAbsDelta + 10);
}

function attachDrag(el, index) {
    el.addEventListener("pointerdown", function (ev) {
        dragIndex = index;
        frozenHalfRange = neededHalfRange(); // freeze the scale before the user starts moving it

        // Grab-relative offset: without this, clicking the middle of a tall
        // bar would snap its top edge straight to the pointer. Recording how
        // far below the bar's current top the user actually clicked keeps
        // that same point under the cursor for the rest of the gesture.
        const currentPaceSec = state.paceTargetSec + state.deltas[index];
        const currentTopY = paceToSvgY(currentPaceSec, frozenHalfRange);
        dragGrabOffsetY = clientToSvgY(ev.clientY) - currentTopY;

        // Capture on the svg root, not this bar element: render() rebuilds
        // the bar/handle rectangles on every frame (innerHTML reset), so an
        // element that had capture would be destroyed mid-drag and silently
        // stop receiving events. The svg root is never destroyed.
        svg.setPointerCapture(ev.pointerId);
        ev.preventDefault();
        render(); // reflect the "dragging" highlight immediately, before the first move
    });
}

// ---------- Keyboard adjustment (accessibility path for the drag gesture) ----------
// render() rebuilds every bar element, which would silently destroy
// keyboard focus on each arrow press. focusedBarIndex tracks which bar
// the user is on so restoreBarFocus() can put focus back on the fresh
// element right after each rebuild.
let focusedBarIndex = null;

function attachKeyboard(el, index) {
    el.addEventListener("focus", function () { focusedBarIndex = index; });
    // NOTE: deliberately no blur handler. Chromium fires blur when
    // render() destroys the focused element mid-rebuild, and its timing
    // relative to DOM removal proved unreliable to distinguish from a
    // real tab-away. Instead, focusedBarIndex is cleared by the
    // document-level focusin/pointerdown listeners below, which only
    // fire with unambiguous targets.
    el.addEventListener("keydown", function (ev) {
        const stepSec = ev.shiftKey ? 5 : 1; // Shift for coarse adjustment
        let handled = true;
        if (ev.key === "ArrowUp") {
            state.deltas[index] -= stepSec; // up = faster (smaller pace)
        } else if (ev.key === "ArrowDown") {
            state.deltas[index] += stepSec;
        } else {
            handled = false;
        }
        if (handled) {
            const bounds = getPaceBounds(state.raceKm);
            const newPace = clamp(state.paceTargetSec + state.deltas[index], bounds.fast, bounds.slow);
            state.deltas[index] = newPace - state.paceTargetSec;
            state.pattern = "custom";
            ev.preventDefault();
            render();
        }
    });
}

function restoreBarFocus() {
    if (focusedBarIndex === null) return;
    const bar = barsGroup.querySelector(".bar[data-index='" + focusedBarIndex + "']");
    if (bar) bar.focus();
}

// Clear keyboard-focus tracking only when the user demonstrably moves
// to something that isn't a bar, via keyboard navigation (focusin) or
// pointer (pointerdown). Both events carry real targets, unlike the
// blur fired when a rebuild destroys the focused element.
document.addEventListener("focusin", function (ev) {
    if (!(ev.target.classList && ev.target.classList.contains("bar"))) focusedBarIndex = null;
});
document.addEventListener("pointerdown", function (ev) {
    const t = ev.target;
    const onBar = t.classList && (t.classList.contains("bar") || t.classList.contains("bar-handle"));
    if (!onBar) focusedBarIndex = null;
});

svg.addEventListener("pointermove", function (ev) { handleDragMove(ev); });
svg.addEventListener("pointerup", endDrag);
svg.addEventListener("pointercancel", endDrag);

function handleDragMove(ev) {
    if (dragIndex === null) return;
    const pointerY = clientToSvgY(ev.clientY);
    const topY = pointerY - dragGrabOffsetY; // keep the originally-grabbed point under the cursor
    const newPace = svgYToPace(topY, frozenHalfRange);

    state.deltas[dragIndex] = newPace - state.paceTargetSec;
    state.pattern = "custom";
    render();
}

function endDrag() {
    dragIndex = null;
    frozenHalfRange = null; // release the freeze: the next render can grow the axis if needed
    render();
}

// ---------- Slider wiring (mirrors the original race/time/pace linkage) ----------
// Recompute realistic pace/time/split bounds for the current race
// distance, and clamp anything that's now out of range (a saved plan
// from before this feature existed, or a distance change that makes
// the old numSplits too fine-grained). Called any time raceKm changes.
function applyDistanceConstraints() {
    if (isTri()) return; // tri mode has fixed leg distances, nothing to constrain here
    const sport = getSport();

    raceRange.min = sport.distance.min;
    raceRange.max = sport.distance.max;
    raceRange.step = sport.distance.step;
    state.raceKm = clamp(state.raceKm, sport.distance.min, sport.distance.max);

    const bounds = getPaceBounds(state.raceKm);
    state.paceTargetSec = clamp(state.paceTargetSec, bounds.fast, bounds.slow);

    if (sport.speedSlider) {
        // Cycling's slider is speed, not pace: bigger number = faster, the
        // opposite direction from pace. Convert the pace bounds (seconds/km)
        // into the speed values (km/h) the slider itself operates in.
        paceRange.min = (3600 / bounds.slow).toFixed(1);
        paceRange.max = (3600 / bounds.fast).toFixed(1);
    } else {
        paceRange.min = bounds.fast;
        paceRange.max = bounds.slow;
    }

    timeRange.min = Math.round(bounds.fast * state.raceKm);
    timeRange.max = Math.round(bounds.slow * state.raceKm);
    state.targetTimeSec = state.raceKm * state.paceTargetSec; // keep pace/time consistent after clamping

    const maxSplits = getMaxSplits(state.raceKm);
    splitsRange.max = maxSplits;
    if (state.numSplits > maxSplits) {
        state.numSplits = maxSplits;
        state.deltas = makeDeltas(state.pattern === "custom" ? "constant" : state.pattern, state.numSplits, 8);
    }
}

// Fill the 4 preset-button slots with whatever the current sport's
// presets are (every sport defines exactly 4, see SPORTS above).
function updatePresetButtons() {
    if (isTri()) {
        presetButtons.forEach(function (btn, i) {
            btn.textContent = TRI_PRESETS[i].label;
            btn.dataset.triPreset = TRI_PRESETS[i].key;
            delete btn.dataset.presetKm;
        });
        return;
    }
    const sport = getSport();
    presetButtons.forEach(function (btn, i) {
        const preset = sport.presets[i];
        btn.textContent = preset.label;
        btn.dataset.presetKm = preset.km;
        delete btn.dataset.triPreset;
        btn.classList.remove("active");
    });
}

raceRange.addEventListener("input", function () {
    state.raceKm = parseFloat(raceRange.value);
    // keep pace fixed, recompute time (applyDistanceConstraints may still
    // clamp the pace if it's now outside what's realistic for this distance)
    state.targetTimeSec = state.raceKm * state.paceTargetSec;
    applyDistanceConstraints();
    render();
});

timeRange.addEventListener("input", function () {
    state.targetTimeSec = parseFloat(timeRange.value);
    // keep race fixed, recompute pace
    state.paceTargetSec = state.targetTimeSec / state.raceKm;
    render();
});

paceRange.addEventListener("input", function () {
    const sport = getSport();
    if (sport.speedSlider) {
        const speedKmh = parseFloat(paceRange.value);
        state.paceTargetSec = 3600 / speedKmh;
    } else {
        state.paceTargetSec = parseFloat(paceRange.value);
    }
    // keep race fixed, recompute time
    state.targetTimeSec = state.raceKm * state.paceTargetSec;
    render();
});

splitsRange.addEventListener("input", function () {
    state.numSplits = parseInt(splitsRange.value, 10);
    state.deltas = makeDeltas(state.pattern === "custom" ? "constant" : state.pattern, state.numSplits, 8);
    render();
});

patternButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        state.pattern = btn.dataset.pattern;
        state.deltas = makeDeltas(state.pattern, state.numSplits, 8);
        render();
    });
});

presetButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        if (isTri()) {
            state.tri.preset = btn.dataset.triPreset;
            render();
            return;
        }
        state.raceKm = parseFloat(btn.dataset.presetKm);
        // keep pace fixed, recompute time (same convention as the race slider)
        state.targetTimeSec = state.raceKm * state.paceTargetSec;
        applyDistanceConstraints();
        render();
    });
});

unitButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        state.unit = btn.dataset.unit;
        render();
    });
});

sportTabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        if (btn.dataset.sport === state.sport) return; // already on this sport
        state.sport = btn.dataset.sport;

        if (isTri()) {
            // Triathlon keeps its own state.tri; nothing to reset in the
            // single-sport fields, they're untouched for when you come back.
            updatePresetButtons();
            render();
            return;
        }
        const sport = getSport();

        // Carrying over a running pace/distance into cycling or swimming
        // would be meaningless (a "6:00" pace target means something
        // completely different per sport), so a sport switch resets to
        // that sport's own defaults rather than trying to convert.
        state.raceKm = sport.defaultKm;
        state.pattern = "negative";
        state.numSplits = clamp(state.numSplits, 1, getMaxSplits(state.raceKm));
        const bounds = getPaceBounds(state.raceKm);
        state.paceTargetSec = clamp(paceAtDistance(sport.anchors.average, state.raceKm), bounds.fast, bounds.slow);
        state.targetTimeSec = state.raceKm * state.paceTargetSec;
        state.deltas = makeDeltas(state.pattern, state.numSplits, 8);

        updatePresetButtons();
        applyDistanceConstraints();
        render();
    });
});

// Triathlon leg sliders: swim/run are pace sliders (raw seconds/km),
// bike is a speed slider (km/h, converted like the single-sport cycling one)
document.getElementById("triSwimRange").addEventListener("input", function () {
    state.tri.swimPace = parseFloat(this.value); render();
});
document.getElementById("triBikeRange").addEventListener("input", function () {
    state.tri.bikePace = 3600 / parseFloat(this.value); render();
});
document.getElementById("triRunRange").addEventListener("input", function () {
    state.tri.runPace = parseFloat(this.value); render();
});
document.getElementById("triT1").addEventListener("change", function () {
    state.tri.t1Min = clamp(parseFloat(this.value) || 0, 0, 30); render();
});
document.getElementById("triT2").addEventListener("change", function () {
    state.tri.t2Min = clamp(parseFloat(this.value) || 0, 0, 30); render();
});

document.getElementById("langToggle").addEventListener("click", function () {
    state.lang = state.lang === "he" ? "en" : "he";
    applyLanguage();
    updatePresetButtons(); // tri preset labels are locale-independent, but re-render text around them
    render();
});

profileButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        if (isTri()) {
            const tier = btn.dataset.profile;
            const p = getTriPreset();
            state.tri.swimPace = paceAtDistance(SPORTS.swimming.anchors[tier], p.swimKm);
            state.tri.bikePace = paceAtDistance(SPORTS.cycling.anchors[tier], p.bikeKm);
            state.tri.runPace = paceAtDistance(SPORTS.running.anchors[tier], p.runKm);
            render();
            return;
        }
        const anchors = getSport().anchors[btn.dataset.profile];
        const bounds = getPaceBounds(state.raceKm);
        state.paceTargetSec = clamp(paceAtDistance(anchors, state.raceKm), bounds.fast, bounds.slow);
        state.targetTimeSec = state.raceKm * state.paceTargetSec;
        render();
    });
});

shareBtn.addEventListener("click", function () {
    const encoded = encodeURIComponent(btoa(JSON.stringify(serializeState(state))));
    const url = location.origin + location.pathname + "?s=" + encoded;
    shareLinkInput.style.display = "block";
    shareLinkInput.value = url;
    shareLinkInput.select();

    function flashCopied() {
        shareStatus.textContent = t("copied");
        setTimeout(function () { shareStatus.textContent = ""; }, 2000);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(flashCopied, function () {
            shareStatus.textContent = t("copy_fail_link");
        });
    } else {
        shareStatus.textContent = t("copy_fail_link");
    }
});

// Build the printable pace band from the current plan: race header,
// one row per split with cumulative time (what you actually check
// against the clock mid-race), then trigger the browser print dialog.
// The @media print rules hide everything else on the page.
document.getElementById("applyElevationBtn").addEventListener("click", function () {
    elevationPoints = parseElevation(elevationInput.value);
    render();
});
document.getElementById("clearElevationBtn").addEventListener("click", function () {
    elevationPoints = null;
    elevationInput.value = "";
    render();
});

document.getElementById("applyActualBtn").addEventListener("click", function () {
    const parsed = parseActualSplits(actualInput.value, state.raceKm);
    if (parsed.error) {
        actualStatus.textContent = parsed.error;
        actualPaces = null;
    } else {
        actualStatus.textContent = "";
        actualPaces = parsed.paces;
    }
    render();
});
document.getElementById("clearActualBtn").addEventListener("click", function () {
    actualPaces = null;
    actualInput.value = "";
    actualStatus.textContent = "";
    render();
});

document.getElementById("paceBandBtn").addEventListener("click", function () {
    const result = computeExpected(state.raceKm, state.targetTimeSec, state.paceTargetSec, state.deltas);
    const band = document.getElementById("paceBand");
    let cum = 0, cumTime = 0;
    let rows = "";
    result.perSplit.forEach(function (split, i) {
        cum += split.distKm;
        cumTime += split.timeSec;
        rows += "<tr><td>" + fmtDistance(cum, state.unit, state.sport) + "</td>" +
            "<td>" + fmtEffort(split.paceSec, state.unit, state.sport, true) + "</td>" +
            "<td>" + fmtClock(cumTime) + "</td></tr>";
    });
    band.innerHTML =
        "<h4>Splitzen · " + getSport().label + " " + fmtDistance(state.raceKm, state.unit, state.sport) +
        " · goal " + fmtClock(state.targetTimeSec) + "</h4>" +
        "<table><tr><th>At</th><th>" + (getSport().speedSlider ? "Speed" : "Pace") + "</th><th>Clock</th></tr>" +
        rows + "</table>" +
        "<div class='band-note'>splitzen · avnerkantor.com</div>";
    window.print();
});

copyPlanBtn.addEventListener("click", function () {
    planSummaryEl.select();

    function flashCopied() {
        planStatus.textContent = t("copied");
        setTimeout(function () { planStatus.textContent = ""; }, 2000);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(planSummaryEl.value).then(flashCopied, function () {
            planStatus.textContent = t("copy_fail_text");
        });
    } else {
        planStatus.textContent = t("copy_fail_text");
    }
});

const GITHUB_URL = "https://github.com/avnerkantor/splitzen";
document.getElementById("githubLink").href = GITHUB_URL;

// PWA: register the service worker when served over http(s). Guarded so
// the standalone file still works opened directly from disk (file://),
// where service workers aren't available, everything else in the app
// is unaffected either way.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js").catch(function () { /* offline support is best-effort */ });
}

applyLanguage();
updatePresetButtons();
applyDistanceConstraints();
render();