import React, { useState, useMemo, useRef, useEffect } from "react";
import { SUNKEN, ui, Group, Btn, Legend, Stat, Slider } from "./research_apps";
import { useJSON, useSessions, fmtLap, fmtDate, Loading } from "./f1_apps";

/* ==================================================================
   INTERACTIVE APPS BUILT FROM THE F1 STEERING WHEEL PROJECT
   Layouts, rules, pins and limits come from the project's firmware and
   specs (WHL-FW pages.h / items.cpp / screen_logic.h, shared/wheel_link,
   System Description.md, PED-BRK-ARM analysis). Anything that is a
   simplification or a sample value is labelled as such on screen.
================================================================== */

const Note = ({ children }) => <p style={{ ...ui.small, margin: "8px 0 0", lineHeight: 1.45 }}>{children}</p>;
const Row = ({ children, style }) => <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", ...style }}>{children}</div>;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ==================================================================
   1) WHEEL SCREEN: the three pages of WHL-FW, fed by a recorded lap
================================================================== */

// The RGB565 palette of render.cpp as CSS colours.
const PAL = {
  black: "#000", white: "#fff", green: "#00ff00", red: "#ff0000", yellow: "#ffff00", orange: "#ffa600",
  blue: "#0000ff", cyan: "#00ffff", magenta: "#ff00ff", frame: "#313431", label: "#9c9a9c",
  dark: "#181c18", na: "#636163", light: "#d6d3d6",
};

const LABELS = {
  delta: ["DELTA", "+88.88"], pos: ["POS", "P88"], speed: ["KM/H", "888"], fuel: ["FUEL LAPS", "+88.88"],
  lap: ["LAP", "88/88"], pen: ["PEN", "88s"], warn: ["WARN", "88"], wear: ["WEAR %", "88"], engine: ["ENG C", "888"],
  rpm: ["RPM", "88888"], ersMode: ["ERS", "OVERTAKE"], ers: ["BATTERY", "100%"], drs: ["", "DRS"], bias: ["BIAS", "88%"],
  lapTime: ["LAP TIME", "8:88.888"], ahead: ["AHEAD", "+88.888"], behind: ["BEHIND", "+88.888"], tyreT: ["TYRE C", "888"],
  brakeT: ["BRAKE C", "8888"], psi: ["PSI", "88.8"], compound: ["TYRE", "INTER 88"], gear: ["", "8"], status: ["", "FORMATION LAP"],
};

// pages.h: item, x, y, w, h on the 480 x 320 screen
const PAGES = {
  race: [
    ["gear", 175, 0, 130, 150], ["speed", 80, 0, 90, 50], ["rpm", 65, 200, 105, 30], ["drs", 175, 155, 130, 20], ["bias", 175, 180, 130, 35],
    ["delta", 310, 0, 170, 80], ["pos", 0, 0, 75, 50], ["fuel", 0, 55, 170, 35], ["lap", 0, 95, 170, 35], ["pen", 0, 135, 100, 25],
    ["warn", 105, 135, 65, 25], ["wear", 0, 165, 60, 65], ["engine", 65, 165, 105, 30], ["ersMode", 0, 235, 170, 25], ["ers", 0, 265, 305, 55],
    ["lapTime", 175, 220, 130, 40], ["ahead", 310, 90, 170, 50], ["behind", 310, 150, 170, 45], ["tyreT", 310, 205, 170, 115],
  ],
  quali: [
    ["gear", 310, 0, 165, 170], ["drs", 230, 265, 70, 50], ["bias", 120, 180, 105, 80], ["delta", 0, 0, 300, 110], ["fuel", 0, 180, 115, 80],
    ["engine", 230, 180, 70, 80], ["ersMode", 310, 175, 165, 20], ["ers", 0, 265, 225, 50], ["lapTime", 0, 115, 300, 60], ["tyreT", 310, 200, 165, 115],
  ],
  car: [
    ["gear", 320, 40, 160, 110], ["status", 0, 0, 480, 30], ["wear", 160, 40, 150, 130], ["pen", 320, 270, 75, 50], ["warn", 405, 270, 75, 50],
    ["engine", 320, 220, 160, 45], ["tyreT", 0, 40, 150, 130], ["brakeT", 0, 180, 150, 140], ["psi", 160, 180, 150, 140], ["compound", 320, 160, 160, 50],
  ],
};
const PAGE_ORDER = ["race", "quali", "car"];
const PAGE_NAMES = { race: "Race", quali: "Qualifying", car: "Car health" };

// Highest priority first, as in screen_logic.h
const ALERTS = [
  ["stale", "DATA STALE", PAL.black, PAL.red],
  ["sc", "SAFETY CAR", PAL.black, PAL.orange],
  ["vsc", "VIRTUAL SC", PAL.black, PAL.orange],
  ["formation", "FORMATION LAP", PAL.black, PAL.orange],
  ["yellow", "YELLOW FLAG", PAL.black, PAL.yellow],
  ["blue", "BLUE FLAG", PAL.white, PAL.blue],
  ["limiter", "PIT LIMITER", PAL.black, PAL.yellow],
];
const alertOf = (id) => ALERTS.find((a) => a[0] === id);

const SESSION_TYPES = { race: "Race", quali: "Qualifying", practice: "Practice", tt: "Time trial" };
const openingPage = (type) => (type === "quali" || type === "tt" ? "quali" : "race");
const pageAllowed = (type, page) =>
  page === "car" || type === "practice" || type === "tt" || page === (type === "quali" ? "quali" : "race");
const nextPage = (type, page) => {
  let p = page;
  do p = PAGE_ORDER[(PAGE_ORDER.indexOf(p) + 1) % 3]; while (!pageAllowed(type, p));
  return p;
};

const signed = (v, d) => `${v < 0 ? "-" : "+"}${Math.abs(v).toFixed(d)}`;
const NA = { text: "--", fg: PAL.na };

// items.cpp: what each item shows and in which colour. null = not available, never 0.
function itemView(item, d) {
  const w = (text, fg = PAL.white, bg) => ({ text: String(text), fg, bg });
  switch (item) {
    case "gear": return d.gear == null ? { text: "-", fg: PAL.na } : d.gear < 0 ? w("R", PAL.orange) : d.gear === 0 ? w("N", PAL.orange) : w(d.gear);
    case "speed": return d.speed == null ? NA : w(Math.round(d.speed));
    case "rpm": return d.rpm == null ? NA : w(Math.round(d.rpm / 50) * 50, d.rev > 90 ? PAL.red : PAL.white);
    case "drs": return d.drs === 2 ? w("DRS", PAL.black, PAL.green) : w("DRS", d.drs === 1 ? PAL.green : PAL.frame);
    case "bias": return w(`${d.bias}%`);
    case "delta": return d.delta == null ? NA : w(signed(d.delta / 1000, Math.abs(d.delta) < 10000 ? 3 : 1), d.delta <= 0 ? PAL.green : PAL.red);
    case "pos": return d.pos == null ? NA : w(`P${d.pos}`);
    case "fuel": return d.fuel == null ? NA : w(signed(d.fuel, 2), d.fuel < 0 ? PAL.red : PAL.green);
    case "lap": return d.lap == null ? NA : w(d.totalLaps ? `${d.lap}/${d.totalLaps}` : d.lap);
    case "pen": return d.pen == null ? NA : w(`${d.pen}s`, d.pen ? PAL.orange : PAL.white);
    case "warn": return d.warn == null ? NA : w(d.warn, d.warn ? PAL.yellow : PAL.white);
    case "engine": return d.engine == null ? NA : w(d.engine);
    case "ersMode": return d.ersMode == null ? NA : w(["NONE", "MEDIUM", "HOTLAP", "OVERTAKE"][d.ersMode], d.ersMode === 3 ? PAL.magenta : PAL.cyan);
    case "ers": return d.battery == null ? NA : { text: `${Math.round(d.battery)}%`, fg: PAL.yellow, bar: d.battery };
    case "lapTime": return d.lapTime == null ? NA : w(fmtLap(d.lapTime), d.counts ? PAL.white : PAL.red);
    case "ahead": return d.ahead == null ? NA : w(signed(d.ahead, 3));
    case "behind": return d.behind == null ? NA : w(signed(d.behind, 3));
    case "compound": {
      const c = { Soft: ["SOFT", PAL.red], Medium: ["MED", PAL.yellow], Hard: ["HARD", PAL.white], Intermediate: ["INTER", PAL.green], Wet: ["WET", PAL.blue] }[d.tyre];
      return c ? w(`${c[0]}${d.age == null ? "" : ` ${d.age}`}`, c[1]) : NA;
    }
    case "wear": return [0, 1, 2, 3].map((i) => (d.wear == null ? NA : w(Math.round(d.wear[i]), PAL.black, d.wear[i] < 40 ? PAL.green : d.wear[i] < 70 ? PAL.yellow : PAL.red)));
    case "tyreT": return [0, 1, 2, 3].map((i) => (d.tyreT == null ? NA : w(Math.round(d.tyreT[i]), d.tyreT[i] < 80 ? PAL.white : PAL.black, d.tyreT[i] < 80 ? PAL.blue : d.tyreT[i] < 105 ? PAL.green : PAL.red)));
    case "brakeT": return [0, 1, 2, 3].map((i) => (d.brakeT == null ? NA : w(Math.round(d.brakeT[i]), PAL.black, PAL.light)));
    case "psi": return [0, 1, 2, 3].map((i) => (d.psi == null ? NA : w(d.psi[i].toFixed(1), PAL.black, PAL.light)));
    default: return NA;
  }
}

const FONT = "'Arial', 'Helvetica', sans-serif";
function fitText(g, text, x, y, w, h, colour, widest, align = "center") {
  // digits of this font are about 0.72 em tall
  let size = h / 0.74;
  g.font = `bold 100px ${FONT}`;
  const wide = Math.max(g.measureText(widest || text).width, g.measureText(text).width);
  size = Math.min(size, (w / wide) * 100);
  g.font = `bold ${size}px ${FONT}`;
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(text, align === "right" ? x + w : x + w / 2, y + h / 2 + size * 0.36);
}
function roundBox(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function drawScreen(g, page, d, winner, message, popup) {
  g.fillStyle = "#000";
  g.fillRect(0, 0, 480, 320);
  g.lineWidth = 1;
  for (const [item, x, y, w, h] of PAGES[page]) {
    const [label, widest] = LABELS[item];
    if (item === "status") {
      const a = winner && alertOf(winner);
      if (a) { g.fillStyle = a[3]; roundBox(g, x, y, w, h, 4); g.fill(); }
      else { g.strokeStyle = PAL.frame; roundBox(g, x + 0.5, y + 0.5, w - 1, h - 1, 4); g.stroke(); }
      fitText(g, a ? a[1] : d.track, x + 4, y + 6, w - 8, h - 12, a ? a[2] : PAL.label);
      continue;
    }
    const v = itemView(item, d);
    if (item === "gear") {
      const a = winner && alertOf(winner);
      g.strokeStyle = a ? a[3] : PAL.orange;
      g.lineWidth = a ? 3 : 1;
      const o = g.lineWidth / 2;
      roundBox(g, x + o, y + o, w - 2 * o, h - 2 * o, 6); g.stroke();
      g.lineWidth = 1;
      fitText(g, v.text, x + 5, y + 14, w - 10, h - 28, v.fg, widest);
      continue;
    }
    roundBox(g, x + 0.5, y + 0.5, w - 1, h - 1, 4);
    if (item === "drs" && v.bg) { g.fillStyle = v.bg; g.fill(); } else { g.strokeStyle = PAL.frame; g.stroke(); }

    g.font = `12px ${FONT}`;
    const lw = label ? g.measureText(label).width : 0;
    if (Array.isArray(v)) {
      const top = h >= 70;
      if (top) { g.fillStyle = PAL.label; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(label, x + 5, y + 13); }
      const y0 = top ? 17 : 2, cw = (w - 6) / 2, ch = (h - 4 - y0) / 2;
      v.forEach((c, i) => {
        const cx = x + 2 + (i % 2) * (cw + 2), cy = y + y0 + (i >> 1) * (ch + 2);
        if (c.bg) { g.fillStyle = c.bg; g.fillRect(cx, cy, cw, ch); }
        fitText(g, c.text, cx + 3, cy + 5, cw - 6, ch - 10, c.fg, widest);
      });
      continue;
    }
    let ax = x + 3, ay = y + 3, aw = w - 6, ah = h - 6, align = "center";
    if (label && h >= 40) { g.fillStyle = PAL.label; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(label, x + 5, y + 13); ay = y + 17; ah = h - 20; }
    else if (label) {
      g.fillStyle = PAL.label; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(label, x + 4, y + h / 2 + 4);
      ax = x + 6 + lw; aw = w - 9 - lw; align = "right";
    }
    if (item === "ers") {
      g.fillStyle = PAL.dark; g.fillRect(x + 5, y + h - 9, w - 10, 6);
      if (v.bar) { g.fillStyle = v.fg; g.fillRect(x + 5, y + h - 9, ((w - 10) * v.bar) / 100, 6); }
      ah -= 8;
    }
    fitText(g, v.text, ax + 1, ay + 2, aw - 2, ah - 4, v.fg, widest, align);
  }
  if (message) {
    const a = alertOf(message);
    g.fillStyle = a[3]; g.fillRect(0, 105, 480, 110);
    fitText(g, a[1], 12, 135, 456, 50, a[2]);
  } else if (popup != null) {
    g.fillStyle = PAL.black; roundBox(g, 120, 105, 240, 110, 6); g.fill();
    g.strokeStyle = PAL.orange; g.lineWidth = 3; roundBox(g, 121.5, 106.5, 237, 107, 6); g.stroke();
    fitText(g, "BRAKE BIAS", 130, 113, 220, 13, PAL.label);
    fitText(g, `${popup}%`, 130, 134, 220, 70, PAL.white);
  }
}

const TRACKS = [
  ["interlagos", "Interlagos"], ["silverstone", "Silverstone"], ["suzuka", "Suzuka"], ["abu-dhabi", "Abu Dhabi"], ["austria", "Austria"],
  ["bahrain", "Bahrain"], ["catalunya", "Catalunya"], ["hungaroring", "Hungaroring"], ["losail", "Losail"], ["monza", "Monza"],
];
const LEDS = ["#22dd33", "#22dd33", "#22dd33", "#22dd33", "#22dd33", "#ff2a2a", "#ff2a2a", "#ff2a2a", "#ff2a2a", "#ff2a2a", "#3b8cff", "#3b8cff", "#3b8cff", "#3b8cff", "#3b8cff"];
const lapDone = (t) => t.time_ms.every((v) => v != null);

export function WheelScreen({ sfx }) {
  const [slug, setSlug] = useState("interlagos");
  const [key, setKey] = useState(null);
  const [playing, setPlaying] = useState(true);
  const [type, setType] = useState("race");
  const [page, setPage] = useState("race");
  const [active, setActive] = useState({});
  const [bias, setBias] = useState(56);
  const [samples, setSamples] = useState(true);
  const { data: traces, error } = useJSON(`data/f1/traces/${slug}.json`);
  const { sessions, error: sErr } = useSessions();
  const canvasRef = useRef(null);
  const ledRef = useRef(null);
  const seekRef = useRef(null);
  const live = useRef({ t: 0, last: 0, shown: {}, offSince: {}, on: {}, message: null, messageSince: 0, biasAt: -1e9, pct: 0 });

  const laps = useMemo(() => {
    if (!traces || !sessions) return [];
    return traces.filter(lapDone).map((t) => {
      const s = sessions.find((x) => x.uid === t.uid);
      const info = s && s.laps.find((l) => l.n === t.lap);
      const total = t.time_ms[t.time_ms.length - 1];   // the trace ends a few metres before the line
      return { t, s, info, key: `${t.uid}:${t.lap}`, total, official: (info && info.t) || total, maxRpm: Math.max(...t.rpm) };
    });
  }, [traces, sessions]);
  const best = laps.length ? laps.reduce((a, b) => (b.official < a.official ? b : a)) : null;
  const lap = laps.find((l) => l.key === key) || best;
  const ref = laps.filter((l) => l !== lap).reduce((a, b) => (!a || b.official < a.official ? b : a), null);

  const chooseType = (t) => { setType(t); setPage(openingPage(t)); };

  // the session decides which page opens, like onSession() in the firmware
  useEffect(() => {
    if (!lap || !lap.s) return;
    const name = `${lap.s.type} ${lap.s.category}`.toLowerCase();
    chooseType(/trial/.test(name) ? "tt" : /qual/.test(name) ? "quali" : /practice/.test(name) ? "practice" : "race");
    live.current.t = 0;
  }, [lap && lap.key]);

  const changeBias = (d) => { sfx && sfx.click(); setBias((b) => clamp(b + d, 50, 70)); live.current.biasAt = performance.now(); };

  useEffect(() => {
    if (!lap) return;
    let raf, lastDraw = 0;
    const L = live.current;
    const T = lap.t, n = T.time_ms.length;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < 30) return;
      const dt = Math.min(100, now - lastDraw);
      lastDraw = now;
      if (playing && !active.stale) L.t = (L.t + dt) % lap.total;
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T.time_ms[m] <= L.t) lo = m; else hi = m; }
      const i = lo;

      // AlertLogic::update(): first active one wins, message for 2.5 s, armed again after 1 s off
      let winner = null;
      for (const [id] of ALERTS) {
        const on = !!active[id];
        if (on && !winner) winner = id;
        if (L.on[id] && !on) L.offSince[id] = now;
        if (L.shown[id] && !(L.on[id] && on) && now - L.offSince[id] >= 1000) L.shown[id] = false;
        L.on[id] = on;
      }
      if (L.message && (L.message !== winner || now - L.messageSince >= 2500)) L.message = null;
      if (winner && !L.shown[winner]) { L.shown[winner] = true; L.message = winner; L.messageSince = now; }

      const inf = lap.info || {};
      const s = L.t / 1000, rev = clamp(((T.rpm[i] / lap.maxRpm - 0.8) / 0.2) * 100, 0, 100);
      const smp = (v) => (samples ? v : null);
      const temp = inf.tyreTemp;
      const d = {
        track: lap.s ? lap.s.track : "", gear: T.gear[i], speed: T.speed_kph[i], rpm: T.rpm[i], rev, lapTime: L.t, counts: inf.counts !== false, bias,
        delta: ref && ref.t.time_ms[i] != null ? T.time_ms[i] - ref.t.time_ms[i] : null,
        pos: inf.pos, lap: T.lap, totalLaps: lap.s && lap.s.totalLaps, tyre: inf.tyre, age: inf.age,
        wear: inf.wear == null ? null : [inf.wear, inf.wear, inf.wear, inf.wear], tyreT: temp == null ? null : [temp, temp, temp, temp],
        fuel: smp(0.42), pen: smp(0), warn: smp(1), engine: smp(108 + Math.round(3 * Math.sin(s / 9))),
        ersMode: smp(T.throttle[i] > 0.95 && T.speed_kph[i] > 220 ? 3 : 1), battery: smp(62 + 25 * Math.cos(s / 14)),
        drs: smp(T.throttle[i] > 0.98 && T.speed_kph[i] > 285 ? 2 : 0), ahead: smp(1.284 + 0.3 * Math.sin(s / 11)), behind: smp(2.106 + 0.4 * Math.cos(s / 13)),
        brakeT: smp([0, 8, -60, -52].map((o) => 480 + o + 260 * T.brake[i])), psi: smp([23.4, 23.5, 21.8, 21.9]),
      };
      const c = canvasRef.current;
      if (c) {
        const scale = Math.min(2, window.devicePixelRatio || 1) * 1.5;
        if (c.width !== Math.round(480 * scale)) { c.width = Math.round(480 * scale); c.height = Math.round(320 * scale); }
        const g = c.getContext("2d");
        g.setTransform(scale, 0, 0, scale, 0, 0);
        drawScreen(g, page, d, winner, L.message, now - L.biasAt < 1000 ? bias : null);
      }
      if (ledRef.current) {
        const lit = Math.round((rev / 100) * 15);
        [...ledRef.current.children].forEach((el, k) => {
          el.style.background = k < lit ? LEDS[k] : "#2b2b2e";
          el.style.boxShadow = k < lit ? `0 0 7px ${LEDS[k]}` : "none";
        });
      }
      if (seekRef.current && document.activeElement !== seekRef.current) seekRef.current.value = (L.t / lap.total) * 1000;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [lap, ref, playing, page, active, bias, samples]);

  if (error || sErr || !lap) return <Loading error={error || sErr} />;
  const toggle = (id) => setActive((a) => ({ ...a, [id]: !a[id] }));

  return (
    <div>
      <p style={{ margin: "0 0 8px", fontSize: 12 }}>
        This is the wheel's 3.5" display, redrawn from the layout tables and rules of its firmware and driven by one of my recorded F1 23 laps.
      </p>
      <Row style={{ marginBottom: 8 }}>
        <select aria-label="Circuit" value={slug} onChange={(e) => { setSlug(e.target.value); setKey(null); }} style={ui.select}>
          {TRACKS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select aria-label="Lap" value={lap.key} onChange={(e) => setKey(e.target.value)} style={{ ...ui.select, flex: "1 1 180px" }}>
          {laps.map((l) => <option key={l.key} value={l.key}>{`${fmtLap(l.official)} · lap ${l.t.lap}${l.s ? ` · ${l.s.type} · ${fmtDate(l.s.date)}` : ""}`}</option>)}
        </select>
      </Row>

      <div style={{ background: "#3f4147", borderRadius: 14, padding: "10px 14px 14px", maxWidth: 620, margin: "0 auto" }}>
        <div ref={ledRef} aria-hidden style={{ display: "flex", justifyContent: "space-between", padding: "4px 9%", marginBottom: 8 }}>
          {LEDS.map((_, k) => <span key={k} style={{ width: 9, height: 9, borderRadius: "50%", background: "#2b2b2e" }} />)}
        </div>
        <canvas ref={canvasRef} role="img" aria-label={`${PAGE_NAMES[page]} page of the wheel display`} style={{ width: "100%", aspectRatio: "3 / 2", display: "block", background: "#000", borderRadius: 3 }} />
      </div>

      <Row style={{ margin: "8px 0" }}>
        <Btn sfx={sfx} onClick={() => setPlaying((p) => !p)} style={{ minWidth: 62 }}>{playing ? "❚❚ Pause" : "▶ Play"}</Btn>
        <input ref={seekRef} aria-label="Position in the lap" type="range" min={0} max={999} defaultValue={0}
          onChange={(e) => { live.current.t = (Number(e.target.value) / 1000) * lap.total; }} onPointerUp={(e) => e.target.blur()} style={{ flex: "1 1 120px" }} />
        <Btn sfx={sfx} onClick={() => setPage((p) => nextPage(type, p))} style={{ background: "#c9a2f2", fontWeight: 700 }}>PAGE</Btn>
        <span style={ui.label}>
          Brake bias
          <Btn onClick={() => changeBias(-1)}>−</Btn>
          <Btn onClick={() => changeBias(1)}>+</Btn>
        </span>
      </Row>

      <Group title="Session">
        <Row>{Object.entries(SESSION_TYPES).map(([id, name]) => <Btn key={id} sfx={sfx} active={type === id} onClick={() => chooseType(id)}>{name}</Btn>)}</Row>
        <Note>
          On screen: <b>{PAGE_NAMES[page]}</b>. A session opens its own page, then only PAGE changes it.
          {type === "race" && " During a race, PAGE can't reach Qualifying, however often you press it."}
        </Note>
      </Group>

      <Group title="Alerts (highest priority first)">
        <Row>
          {ALERTS.map(([id, name, fg, bg]) => (
            <Btn key={id} sfx={sfx} active={!!active[id]} onClick={() => toggle(id)} style={active[id] ? { background: bg, color: fg, fontWeight: 700 } : null}>{name}</Btn>
          ))}
        </Row>
        <Note>A new alert covers the screen for 2.5 s, then only the gear border keeps its colour. The top of the gear digit stays visible. Switch on two to see which one wins.</Note>
      </Group>

      <label style={{ ...ui.label, marginTop: 8 }}>
        <input type="checkbox" checked={samples} onChange={(e) => setSamples(e.target.checked)} />
        Fill the values this site's export doesn't have with samples
      </label>
      <Note>
        From the recorded lap: speed, gear, RPM, lap time, delta{ref ? ` (to ${fmtLap(ref.official)})` : ""}, position, tyre, and one wear and temperature value per lap, repeated on all four tyres.
        Samples: fuel, ERS, DRS, gaps, engine, brakes, pressures, penalties and warnings. Without them the screen shows <code>--</code>, never a false 0.
        The font is an approximation, and the rev light thresholds are mine: those LEDs aren't wired on the real wheel yet.
      </Note>
    </div>
  );
}

/* ==================================================================
   2) WHEEL INPUTS: what each control does and the way it takes
================================================================== */

const GAMES = [["f1", "F1"], ["acc", "ACC / AC"], ["ir", "iRacing"]];
const MODES = [
  { id: "ABS / ERS", f1: "ERS mode", acc: "ABS", ir: "ABS" },
  { id: "ENGINE", f1: "Fuel / engine mode", acc: "Engine map", ir: null },
  { id: "BLACK BOX", f1: null, acc: null, ir: "Black box value" },
  { id: "MENU", f1: "MFD", acc: "MFD", ir: "Black box select" },
];
const same = (v) => ({ f1: v, acc: v, ir: v });
// x, y in % of images/f1-wheel/driver.jpg
const INPUTS = [
  { id: "PAGE", x: 13.6, y: 22.2, chip: "esp", pin: "GPIO 32", kind: "local", use: same("Change the page on the wheel's screen"), bench: "On the bench, the BOOT button of the ESP32 board does this job." },
  { id: "B1", x: 26.7, y: 26.2, chip: "stm", pin: "PB10", btn: 1, use: same("Pit limiter"), tested: true },
  { id: "B3", x: 26.7, y: 35.7, chip: "stm", pin: "PB1", btn: 3, use: { f1: "Not used", acc: "Press: headlight flash. Hold: lights on / off", ir: "Press: headlight flash. Hold: lights on / off" }, tested: true },
  { id: "B5", x: 26.7, y: 45.2, chip: "stm", pin: "PB0", btn: 5, use: { f1: "Not used", acc: "Wipers", ir: "Tear-off / wipers" }, tested: true },
  { id: "EXT", x: 82, y: 27, chip: "esp", pin: "GPIO 27", kind: "ext", use: same("Headset mic and recording on the PC, never sent to a game"), bench: "Designed, not read by the firmware yet." },
  { id: "B2", x: 69, y: 29.1, chip: "stm", pin: "PB14", btn: 2, use: same("Spare") },
  { id: "B4", x: 69, y: 38.6, chip: "stm", pin: "PB8", btn: 4, use: same("Spare") },
  { id: "B6", x: 69, y: 48.1, chip: "stm", pin: "PB9", btn: 6, use: { f1: "DRS / overtake", acc: "DRS", ir: "Push-to-pass / DRS" } },
  { id: "ROT3", x: 28.3, y: 63.2, chip: "stm", pin: "PA0 / PA1, push PB13", btn: 11, rot: true, use: same("Select the mode of ROT4 (stays in the wheel)") },
  { id: "ROT1", x: 39.2, y: 58, chip: "stm", pin: "PA6 / PA7, push PB12", btn: 9, rot: true, use: same("Brake bias") },
  { id: "ROT2", x: 55.2, y: 59.2, chip: "stm", pin: "PA8 / PA9, push PA10", btn: 10, rot: true, use: { f1: "Differential", acc: "Traction control (push: TC cut)", ir: "Traction control" } },
  { id: "ROT4", x: 65.4, y: 65.8, chip: "stm", pin: "PB6 / PB7, push PB5", btn: 12, rot: true, use: same("Change the value of the active mode"), tested: true },
  { id: "B7", x: 40.2, y: 72.6, chip: "stm", pin: "PB11", btn: 7, use: { f1: "Not used", acc: "Ignition + starter (hold)", ir: "Ignition / starter" } },
  { id: "B8", x: 55.5, y: 73.6, chip: "stm", pin: "PB15", btn: 8, use: { f1: "Neutral", acc: "Neutral / spare", ir: "Spare" } },
  { id: "PAD-L", x: 6, y: 38, behind: true, chip: "esp", pin: "GPIO 33", btn: 13, use: same("Downshift"), tested: true },
  { id: "PAD-R", x: 93, y: 38, behind: true, chip: "esp", pin: "GPIO 26", btn: 14, use: same("Upshift"), tested: true },
  { id: "CLUTCH", x: 17, y: 72, behind: true, chip: "stm", pin: "PA4 (12-bit ADC)", axis: true, use: same("Analog clutch: 17° of paddle travel on a 10 kΩ pot"), tested: true },
];

function Chain({ steps }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch", gap: 3 }}>
      {steps.map((s, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ alignSelf: "center", fontSize: 11, color: "#555" }}>▸</span>}
          <div style={{ boxShadow: SUNKEN, background: s.bg || "#fff", padding: "4px 7px", fontSize: 11, lineHeight: 1.35 }}>
            <b>{s.t}</b>
            <div style={{ color: "#444" }}>{s.d}</div>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

export function WheelInputs({ sfx }) {
  const [sel, setSel] = useState("ROT4");
  const [game, setGame] = useState("f1");
  const [mode, setMode] = useState(0);
  const [msg, setMsg] = useState(null);
  const [val, setVal] = useState({ ROT1: 56, ROT2: 5, 0: 2, 1: 3, 2: 0, 3: 0 });
  const inp = INPUTS.find((i) => i.id === sel);
  const modes = MODES.map((m, i) => ({ ...m, i })).filter((m) => m[game]);
  const cur = modes.find((m) => m.i === mode) || modes[0];

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 1800);
    return () => clearTimeout(t);
  }, [msg]);

  const turn = (d) => {
    sfx && sfx.click();
    if (sel === "ROT3") {
      const k = modes.indexOf(cur), m = modes[(k + d + modes.length) % modes.length];
      setMode(m.i);
      setMsg(`MODE: ${m.id}`);
    } else if (sel === "ROT4") {
      if (cur.id === "MENU") { setMsg(d > 0 ? "MENU ▼" : "MENU ▲"); return; }
      const v = Math.max(0, val[cur.i] + d);
      setVal({ ...val, [cur.i]: v });
      setMsg(`${cur[game].toUpperCase()} ${v}`);
    } else if (sel === "ROT2" && cur.id === "MENU") setMsg(d > 0 ? "MENU ▶" : "MENU ◀");
    else {
      const v = Math.max(0, val[sel] + d);
      setVal({ ...val, [sel]: v });
      setMsg(sel === "ROT1" ? `BIAS ${v}%` : `${game === "f1" ? "DIFF" : "TC"} ${v}`);
    }
  };

  const steps = [
    { t: inp.id, d: inp.axis ? "10 kΩ pot" : inp.rot ? "EC11 encoder" : inp.behind ? "microswitch" : "push button", bg: "#ffffe1" },
    ...(inp.chip === "stm" ? [{ t: "STM32F103", d: inp.pin }, { t: "ESP32 (wheel)", d: "UART, 1000 messages/s" }] : [{ t: "ESP32 (wheel)", d: inp.pin }]),
    ...(inp.kind === "local" ? [{ t: "Display", d: "stays in the wheel", bg: "#e6f0ff" }] : [
      { t: "ESP32 (wheelbase)", d: "ESP-NOW radio, 200/s" }, { t: "STM32F446", d: "UART, 921 600 baud" },
      { t: "PC", d: inp.kind === "ext" ? "own app, over serial" : inp.axis ? "USB, clutch axis" : `USB, button ${inp.btn}${inp.rot ? " (push)" : ""}`, bg: "#e6f0ff" },
    ]),
  ];

  return (
    <div>
      <p style={{ margin: "0 0 8px", fontSize: 12 }}>24 inputs and a clutch. Pick one to see what it does in each game and how it reaches the PC.</p>
      <Row style={{ marginBottom: 6 }}>
        <span style={ui.small}>Game:</span>
        {GAMES.map(([id, n]) => <Btn key={id} sfx={sfx} active={game === id} onClick={() => setGame(id)}>{n}</Btn>)}
      </Row>
      <div style={{ position: "relative", maxWidth: 640, margin: "0 auto", containerType: "inline-size" }}>
        <img src="images/f1-wheel/driver.jpg" alt="The wheel seen by the driver" style={{ width: "100%", display: "block" }} draggable={false} />
        <div style={{ position: "absolute", left: "34.9%", top: "25.8%", width: "26%", height: "22.6%", transform: "rotate(2.7deg)", display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <span style={{ background: msg ? "#d6006c" : "transparent", color: msg ? "#fff" : "#8fa6c4", fontWeight: 700, fontSize: "clamp(8px, 2.4cqw, 14px)", padding: "3px 7px", borderRadius: 4, textAlign: "center" }}>
            {msg || `MODE: ${cur.id}`}
          </span>
        </div>
        {INPUTS.map((i) => (
          <button
            key={i.id}
            onClick={() => { sfx && sfx.click(); setSel(i.id); }}
            title={i.use[game]}
            aria-pressed={sel === i.id}
            style={{
              position: "absolute", left: `${i.x}%`, top: `${i.y}%`, transform: "translate(-50%, -50%)", cursor: "pointer", fontFamily: "inherit",
              fontSize: "clamp(8px, 1.9cqw, 11px)", fontWeight: 700, padding: "2px 4px", lineHeight: 1.1, whiteSpace: "nowrap",
              border: `1px ${i.behind ? "dashed" : "solid"} ${sel === i.id ? "#fff" : "#000"}`, background: sel === i.id ? "#000080" : "rgba(255,255,255,.88)", color: sel === i.id ? "#fff" : "#000",
            }}
          >{i.id}</button>
        ))}
      </div>
      <div style={{ ...ui.small, textAlign: "center" }}>Dashed: behind the wheel</div>

      <Group title={`${inp.id} in ${GAMES.find((g) => g[0] === game)[1]}`}>
        <div style={{ fontSize: 13, fontWeight: 700 }}>
          {sel === "ROT4" ? (cur.id === "MENU" ? "Menu up / down, push = OK" : `Changes: ${cur[game]}`) : sel === "ROT2" && cur.id === "MENU" ? "Menu left / right" : inp.use[game]}
        </div>
        {inp.rot && (
          <Row style={{ marginTop: 6 }}>
            <Btn onClick={() => turn(-1)}>↺ Turn left</Btn>
            <Btn onClick={() => turn(1)}>↻ Turn right</Btn>
            <span style={ui.small}>Active mode: <b>{cur.id}</b></span>
          </Row>
        )}
        <div style={{ marginTop: 8 }}><Chain steps={steps} /></div>
        <Note>
          {inp.rot
            ? `${inp.tested ? "✔ Its push works on the bench, from the pin to Windows." : "Its push isn't wired on the bench yet, only checked in the PC tests of the firmware."} Turning it doesn't reach the PC yet, and the modes are designed but not in the firmware, so that part is a preview.`
            : inp.tested ? "✔ Works on the bench, from the pin to Windows." : inp.bench || "Not wired on the bench yet, only checked in the PC tests of the firmware."}
        </Note>
      </Group>
      <Group title="Why rotary modes">
        <p style={{ margin: 0, fontSize: 12, lineHeight: 1.45 }}>
          The first design had a 5-way switch for the game menus. It was expensive, so two knobs replaced it: ROT3 picks a mode and ROT4 changes its value at once, without a confirm press.
          Games usually accept only "one step up" or "one step down", so a value stored in the wheel could drift away from the car.
        </p>
      </Group>
    </div>
  );
}

/* ==================================================================
   3) RADIO LINK: Sender and Receiver of shared/wheel_link, per ms
================================================================== */

const LINK = { SEND: 5, MIN_PRESS: 22, DEBOUNCE: 5, END: 700 };
const PATTERNS = {
  taps: { name: "Quick taps", edges: [[60, 90], [180, 210], [270, 300], [365, 395], [480, 510], [580, 610]] },
  hold: { name: "Held button", edges: [[60, 620]] },
  unplug: { name: "Wheel pulled off", edges: [[60, 700]] },
};

function simulateLink({ pattern, gapStart, gapLen, failsafe, latch }) {
  const AIR = 3, ACK = 5, FAIL = 12; // ms: message in the air, confirmation, giving up (illustrative)
  const edges = PATTERNS[pattern].edges;
  const cut = pattern === "unplug" ? gapStart : Infinity;
  const down = (t) => edges.some(([a, b]) => t >= a && t < b);
  const inGap = (t) => t >= cut || (pattern !== "unplug" && t >= gapStart && t < gapStart + gapLen);
  let real = false, same = 0, pending = false, sent = false, sentAt = -1e9, busy = null, confirmed = false;
  let up = false, last = false, shown = false, since = 0, lastMs = 0, drops = 0;
  const air = [], msgs = [], driver = [], pc = [];
  for (let t = 0; t <= LINK.END; t++) {
    const d = down(t);
    driver.push(d ? 1 : 0);
    // wheel: 5 equal reads, then Sender::update()
    same = d === real ? 0 : same + 1;
    if (same >= LINK.DEBOUNCE) { if (d) pending = true; real = d; same = 0; }
    if (busy && t >= busy.at) { confirmed = busy.ok; if (busy.ok && sent) pending = false; busy = null; }
    const out = real || (latch && pending);
    if (t < cut && !busy && (t - sentAt >= LINK.SEND || (confirmed && out !== sent))) {
      const ok = !inGap(t);
      sent = out; sentAt = t; busy = { at: t + (ok ? ACK : FAIL), ok };
      msgs.push({ t, ok });
      if (ok) air.push({ at: t + AIR, b: out });
    }
    // wheelbase: Receiver::frame() and tick()
    while (air.length && air[0].at <= t) {
      const { b } = air.shift();
      if (b && !last) { since = t; shown = true; }
      last = b; lastMs = t; up = true;
    }
    if (up && t - lastMs >= failsafe) { up = false; shown = false; last = false; drops++; }
    else if (shown && !last && t - since >= LINK.MIN_PRESS) shown = false;
    pc.push(shown ? 1 : 0);
  }
  const rises = (a) => a.reduce((n, v, i) => n + (v && !a[i - 1] ? 1 : 0), 0);
  let first = null;
  for (const [a, b] of edges) { const k = pc.findIndex((v, i) => i >= a && v && !pc[i - 1]); if (k >= 0 && k < b + 40 && (first == null || k - a > first)) first = k - a; }
  let release = null;
  if (cut < Infinity) { const k = pc.findIndex((v, i) => i > cut && !v); release = k < 0 ? null : k - cut; }
  return { driver, pc, msgs, drops, made: rises(driver), seen: rises(pc), slowest: first, release };
}

function Timeline({ sim, gap }) {
  const W = 640, L = 78, X = (t) => L + ((W - L - 8) * t) / LINK.END;
  const path = (a, y, h) => {
    let s = `M${X(0)} ${y + h - a[0] * h}`;
    for (let i = 1; i < a.length; i++) if (a[i] !== a[i - 1]) s += `H${X(i).toFixed(1)}V${y + h - a[i] * h}`;
    return `${s}H${X(LINK.END)}`;
  };
  return (
    <svg viewBox={`0 0 ${W} 178`} role="img" aria-label="Button at the wheel, radio messages and button in Windows over time" style={{ width: "100%", display: "block", background: "#fff", boxShadow: SUNKEN }}>
      <rect x={X(gap[0])} y={8} width={Math.max(0, X(Math.min(LINK.END, gap[1])) - X(gap[0]))} height={144} fill="#f6d5d5" />
      {[0, 100, 200, 300, 400, 500, 600, 700].map((t) => (
        <g key={t}><line x1={X(t)} x2={X(t)} y1={8} y2={152} stroke="#ddd" /><text x={X(t)} y={166} fontSize={11} textAnchor={t === 700 ? "end" : "middle"} fill="#555">{t}{t === 700 ? " ms" : ""}</text></g>
      ))}
      {[["Finger", 32], ["Radio", 82], ["Windows", 128]].map(([n, y]) => <text key={n} x={8} y={y} fontSize={12} fontWeight={700}>{n}</text>)}
      <path d={path(sim.driver, 14, 28)} fill="none" stroke="#0047ab" strokeWidth={2} />
      {sim.msgs.map((m, i) => <line key={i} x1={X(m.t)} x2={X(m.t)} y1={m.ok ? 62 : 70} y2={94} stroke={m.ok ? "#2b8a3e" : "#c92a2a"} strokeWidth={1.4} />)}
      <path d={path(sim.pc, 110, 28)} fill="none" stroke="#d2691e" strokeWidth={2} />
    </svg>
  );
}

export function RadioLink({ sfx }) {
  const [pattern, setPattern] = useState("taps");
  const [gapStart, setGapStart] = useState(265);
  const [gapLen, setGapLen] = useState(60);
  const [failsafe, setFailsafe] = useState(100);
  const [latch, setLatch] = useState(true);
  const sim = useMemo(() => simulateLink({ pattern, gapStart, gapLen, failsafe, latch }), [pattern, gapStart, gapLen, failsafe, latch]);
  const unplug = pattern === "unplug";
  const good = sim.made === sim.seen;
  return (
    <div>
      <p style={{ margin: "0 0 8px", fontSize: 12 }}>
        The wheel comes off, so its buttons travel by radio. This runs the send and receive rules of the firmware millisecond by millisecond. Disturb the radio and see what the game gets.
      </p>
      <Row>{Object.entries(PATTERNS).map(([id, p]) => <Btn key={id} sfx={sfx} active={pattern === id} onClick={() => setPattern(id)}>{p.name}</Btn>)}</Row>
      <div style={{ marginTop: 8 }}><Timeline sim={sim} gap={[gapStart, unplug ? LINK.END : gapStart + gapLen]} /></div>
      <Legend items={[
        { label: "button at the wheel", color: "#0047ab" }, { label: "message arrived", color: "#2b8a3e" }, { label: "message lost", color: "#c92a2a" },
        { label: "button in Windows", color: "#d2691e" }, { label: unplug ? "no power" : "radio disturbed", color: "#e0a0a0", fill: "#f6d5d5" },
      ]} />
      <Row style={{ margin: "8px 0", gap: 4 }}>
        <Stat label="Presses made" value={sim.made} />
        <Stat label="Presses in Windows" value={sim.seen} ok={good} />
        {unplug ? <Stat label="Released after" value={sim.release == null ? "never" : `${sim.release} ms`} /> : <Stat label="Slowest press" value={sim.slowest == null ? "none" : `${sim.slowest} ms`} />}
        <Stat label="Link lost" value={`${sim.drops}×`} ok={unplug ? undefined : sim.drops === 0} />
      </Row>
      {!good && (
        <div style={{ fontSize: 12, background: "#ffffe1", border: "1px solid #808080", padding: "5px 8px", marginBottom: 6 }}>
          {sim.seen > sim.made ? "The failsafe released a button that was still held, so the game sees a second press." : latch ? "Taps that fall in the same radio gap arrive as one press." : "A tap that starts and ends inside the gap never arrives."}
        </div>
      )}
      <Group title="Disturb it">
        <Slider label={unplug ? "Power cut at" : "Gap starts at"} value={gapStart} min={100} max={550} step={5} onChange={setGapStart} format={(v) => `${v} ms`} />
        {!unplug && <Slider label="Gap length" value={gapLen} min={0} max={150} step={1} onChange={setGapLen} format={(v) => `${v} ms`} />}
        <Slider label="Failsafe after" value={failsafe} min={20} max={200} step={5} onChange={setFailsafe} format={(v) => `${v} ms`} />
        <label style={ui.label}><input type="checkbox" checked={latch} onChange={(e) => setLatch(e.target.checked)} />Repeat a press until the wheelbase confirms it</label>
        <Row style={{ marginTop: 8 }}>
          <span style={ui.small}>Try:</span>
          <Btn sfx={sfx} onClick={() => { setPattern("hold"); setGapStart(265); setGapLen(60); setFailsafe(50); setLatch(true); }}>First design: 50 ms failsafe</Btn>
          <Btn sfx={sfx} onClick={() => { setPattern("hold"); setGapStart(265); setGapLen(112); setFailsafe(100); setLatch(true); }}>Worst gap measured: 112 ms</Btn>
          <Btn sfx={sfx} onClick={() => { setPattern("taps"); setGapStart(265); setGapLen(60); setFailsafe(100); setLatch(false); }}>Without repeats</Btn>
        </Row>
      </Group>
      <Group title="Measured on the real boards">
        <Row style={{ gap: 4 }}>
          <Stat label="1000 paddle taps" value="1000 arrived" ok />
          <Stat label="Half of them within" value="10.7 ms" />
          <Stat label="Slowest tap" value="25.7 ms" />
          <Stat label="Power pulled, released in" value="99 ms" ok />
        </Row>
        <Note>
          In a 30 min run, all 346 971 messages arrived and the longest gap was 38 ms. It isn't solved, though: at times something disturbs the radio for seconds to about 2 min. In the worst minute the link dropped 18 times, with gaps up to 112 ms. The source is still unknown.
        </Note>
      </Group>
      <Note>The rules (send every 5 ms and on a change, one message at a time, 22 ms minimum press, failsafe) are the firmware's. The times in the air are simplified to 3 ms per message and 5 ms per confirmation.</Note>
    </div>
  );
}

/* ==================================================================
   4) BRAKE ARM: the solved Femap cases, mixed for any foot force
================================================================== */

const JET = [[0, [40, 60, 200]], [0.25, [0, 170, 220]], [0.5, [60, 190, 70]], [0.75, [245, 215, 40]], [1, [225, 40, 30]]];
const OVER = [170, 0, 150];
function jet(t) {
  if (t > 1) return OVER;
  for (let i = 1; i < JET.length; i++) {
    if (t <= JET[i][0]) {
      const [a, A] = JET[i - 1], [b, B] = JET[i], k = (t - a) / (b - a);
      return A.map((v, j) => v + (B[j] - v) * k);
    }
  }
  return JET[4][1];
}
const STRENGTH = 40, REPEATED = 20, BEARING = 1370;

function ArmView({ arm, force, offset, scale }) {
  const wrap = useRef(null), ref = useRef(null), drag = useRef(null);
  const [w, setW] = useState(480);
  const [view, setView] = useState({ yaw: -0.65, pitch: 0.3 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(220, Math.floor(e.contentRect.width))));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  const H = Math.min(380, Math.max(260, w * 0.62));
  const pocket = useMemo(() => new Set(arm.pocket), [arm]);

  useEffect(() => {
    const c = ref.current, dpr = window.devicePixelRatio || 1;
    c.width = w * dpr; c.height = H * dpr;
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#eef1f5"; g.fillRect(0, 0, w, H);
    const a = (force - arm.F0) / (arm.F1 - arm.F0), i0 = offset ? 2 : 0;
    const n = arm.xyz.length / 3, mix = (A, B, k) => (1 - a) * A[k] + a * B[k];
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const P = new Float32Array(n * 3), S = new Float32Array(n);
    const px = w / 170, k = Math.min(px, H / 200) * 0.98;
    for (let i = 0; i < n; i++) {
      const u = [0, 1, 2].map((j) => arm.xyz[3 * i + j] + scale * mix(arm.u[i0], arm.u[i0 + 1], 3 * i + j));
      // side view: z runs to the driver, y up, x along the pivot
      const X = 226 - u[2], Y = u[1] - 98, Z = u[0];
      const x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy;
      P[3 * i] = w / 2 + x1 * k; P[3 * i + 1] = H / 2 - (Y * cp - z1 * sp) * k; P[3 * i + 2] = Y * sp + z1 * cp;
      S[i] = pocket.has(i) ? NaN : mix(arm.vm[i0], arm.vm[i0 + 1], i);
    }
    const T = arm.tri, faces = [];
    for (let f = 0; f < T.length; f += 3) {
      const A = 3 * T[f], B = 3 * T[f + 1], C = 3 * T[f + 2];
      const ux = P[B] - P[A], uy = P[A + 1] - P[B + 1], uz = (P[B + 2] - P[A + 2]) * k, vx = P[C] - P[A], vy = P[A + 1] - P[C + 1], vz = (P[C + 2] - P[A + 2]) * k;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nz === 0) continue;
      faces.push([P[A + 2] + P[B + 2] + P[C + 2], f, nx, ny, nz]);
    }
    const vis = faces.filter((q) => q[4] > 0).sort((p, q) => p[0] - q[0]);
    for (const [, f, nx, ny, nz] of vis) {
      const v = [S[T[f]], S[T[f + 1]], S[T[f + 2]]].filter((s) => !Number.isNaN(s));
      const col = v.length ? jet(v.reduce((s, x) => s + x, 0) / v.length / STRENGTH) : [150, 150, 150];
      const L = Math.hypot(nx, ny, nz) || 1, light = 0.62 + 0.38 * clamp((nx * 0.3 + ny * 0.5 + nz * 0.8) / L, 0, 1);
      g.fillStyle = g.strokeStyle = `rgb(${col.map((q) => Math.round(q * light)).join(",")})`;
      g.lineWidth = 0.6;
      g.beginPath();
      for (let j = 0; j < 3; j++) { const q = 3 * T[f + j]; j ? g.lineTo(P[q], P[q + 1]) : g.moveTo(P[q], P[q + 1]); }
      g.closePath(); g.fill(); g.stroke();
    }
  }, [arm, force, offset, scale, view, w, H, pocket]);

  return (
    <div ref={wrap} style={{ boxShadow: SUNKEN, padding: 2, background: "#fff" }}>
      <canvas
        ref={ref} role="img" aria-label="Brake pedal arm coloured by stress. Drag to turn it."
        style={{ width: "100%", height: H, display: "block", cursor: "grab", touchAction: "pan-y" }}
        onPointerDown={(e) => { drag.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current[0], dy = e.clientY - drag.current[1];
          drag.current = [e.clientX, e.clientY];
          setView((v) => ({ yaw: v.yaw + dx * 0.01, pitch: clamp(v.pitch + dy * 0.01, -1.4, 1.4) }));
        }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      />
    </div>
  );
}

export function BrakeArm({ sfx }) {
  const { data: arm, error } = useJSON("data/f1-wheel/brake-arm.json");
  const [force, setForce] = useState(294);
  const [offset, setOffset] = useState(false);
  const [exag, setExag] = useState(true);
  if (!arm) return <Loading error={error} />;
  const rows = arm.table[offset ? "offset" : "centred"];
  const k = clamp(rows.findIndex((r) => r[0] >= force), 1, rows.length - 1);
  const f = (force - rows[k - 1][0]) / (rows[k][0] - rows[k - 1][0]);
  const [, peak, stop, brg, foot] = rows[k].map((v, i) => rows[k - 1][i] + (v - rows[k - 1][i]) * f);
  return (
    <div>
      <p style={{ margin: "0 0 8px", fontSize: 12 }}>
        The printed brake pedal arm at full travel, from my finite element analysis in Femap / Nastran. Push harder and see where it hurts. Drag to turn the part.
      </p>
      <ArmView arm={arm} force={force} offset={offset} scale={exag ? 2 : 0} />
      <div style={{ margin: "6px 0" }}>
        <div style={{ height: 10, background: `linear-gradient(90deg, ${JET.map(([t, c]) => `rgb(${c.join(",")}) ${t * 85}%`).join(", ")}, rgb(${OVER.join(",")}) 85%)`, boxShadow: SUNKEN }} />
        <div style={{ position: "relative", height: 15, fontSize: 11, color: "#333" }}>
          <span style={{ position: "absolute", left: 0 }}>0 MPa</span>
          <span style={{ position: "absolute", left: "42.5%", transform: "translateX(-50%)" }}>20: repeated load</span>
          <span style={{ position: "absolute", right: 0 }}>over 40: strength</span>
        </div>
      </div>
      <Slider label="Foot force" value={force} min={256} max={600} step={1} onChange={setForce} format={(v) => `${v} N`} />
      <Row style={{ margin: "6px 0" }}>
        {[[256, "Full brake"], [294, "My foot, measured: 30 kg"], [441, "Fast hit: ×1.5"], [600, "Stomp"]].map(([v, n]) => <Btn key={v} sfx={sfx} active={force === v} onClick={() => setForce(v)}>{n}</Btn>)}
      </Row>
      <Row style={{ gap: 14 }}>
        <label style={ui.label}><input type="checkbox" checked={offset} onChange={(e) => setOffset(e.target.checked)} />Foot 15 mm off centre</label>
        <label style={ui.label}><input type="checkbox" checked={exag} onChange={(e) => setExag(e.target.checked)} />Show the bending, twice as large</label>
      </Row>
      <Row style={{ margin: "8px 0", gap: 4 }}>
        <Stat label={`Peak stress (limit ${STRENGTH})`} value={`${peak.toFixed(1)} MPa`} ok={peak < STRENGTH} />
        <Stat label={`Bearing (limit ~${BEARING})`} value={`${Math.round(brg)} N`} ok={brg < BEARING} />
        <Stat label="End stop" value={`${Math.round(stop)} N`} />
        <Stat label="Foot moves" value={`${foot.toFixed(1)} mm`} />
      </Row>
      <div style={{ fontSize: 12, background: "#ffffe1", border: "1px solid #808080", padding: "5px 8px" }}>
        {peak >= STRENGTH ? "Past the assumed strength of printed PETG: the arm could break here." : brg >= BEARING ? "The arm holds, but a 608 bearing is over its static rating." : peak > REPEATED + 0.5 ? "It holds, but this is too much for every braking zone of a race." : "Fine for repeated use."}
      </div>
      <Note>
        The end stop sits only 14.6 mm from the pivot, so every extra 100 N of foot force puts about 1.1 kN on it. That lever, not the length of the arm, is what makes a stomp dangerous.
      </Note>
      <Note>
        The model is linear, so any force between the solved cases is a mix of them, and the peak is an upper bound. The mesh here is the outer surface only. The PETG values (40 MPa, 20 MPa repeated) are assumptions, a real print isn't solid, and grey marks the bearing seats, where the model's stress isn't real. Nothing has been load-tested yet.
      </Note>
    </div>
  );
}
