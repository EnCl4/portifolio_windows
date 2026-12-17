import React, { useState, useMemo } from "react";
import { RAISED, SUNKEN, ui, Group, Btn, Chart, Legend, Stat, Slider, makeGauss } from "./research_apps";

/* ==================================================================
   INTERACTIVE APPS FOR HARPIA AERODESIGN UFABC (2022–2025)

   The aircraft's own characteristics are kept private (it's a
   competition), so nothing here uses the team's real numbers. The
   timeline uses only facts about my time on the team. The other two
   apps are re-implementations of the methods I used (attitude fusion,
   cable thermal sizing) with generic, illustrative inputs.
================================================================== */

const Note = ({ children }) => <p style={{ ...ui.small, margin: "8px 0 0", lineHeight: 1.45 }}>{children}</p>;
const DEG = Math.PI / 180;

function Tabs({ tabs, value, onChange, sfx }) {
  return (
    <div style={{ display: "flex", gap: 2, margin: "0 0 -1px", position: "relative", zIndex: 1, flexWrap: "wrap" }}>
      {tabs.map(([id, label]) => (
        <button
          key={id}
          onClick={() => { sfx && sfx.click(); onChange(id); }}
          style={{
            ...ui.btn,
            padding: value === id ? "4px 10px 5px" : "3px 10px",
            marginTop: value === id ? 0 : 2,
            background: value === id ? "#fff" : "#c0c0c0",
            fontWeight: value === id ? 700 : 400,
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* ==================================================================
   1) TEAM TIMELINE — roles, results and what came after
================================================================== */

// months since Jan 2022
const m = (y, mo) => (y - 2022) * 12 + (mo - 1);
const T0 = m(2022, 7), T1 = m(2026, 12);

const LANES = [
  { id: "member", label: "Avionics Member", color: "#6a8fc9", from: m(2022, 9), to: m(2022, 11) },
  { id: "manager", label: "Avionics Manager", color: "#000080", from: m(2022, 11), to: m(2024, 1) },
  { id: "captain", label: "Captain", color: "#a00000", from: m(2023, 11), to: m(2025, 4) },
  { id: "research", label: "Research for the team", color: "#2f7d32", spans: [
    { from: m(2024, 1), to: m(2025, 12), label: "IGNIS (IC)", open: "PowerController" },
    { from: m(2026, 1), to: m(2026, 8), label: "Alaris", open: "Alaris" },
  ]},
];

// Competition dates are placed by year only (the month on the axis is approximate).
const EVENTS = [
  { id: "join", at: m(2022, 9), lane: "member", label: "Joined", when: "Sep 2022",
    title: "Joined the avionics team",
    text: "The avionics team is responsible for sizing the whole electrical system, collecting data and analysing telemetry." },
  { id: "mgr", at: m(2022, 11), lane: "manager", label: "Manager", when: "Nov 2022",
    title: "Avionics Manager",
    text: "Technical lead for embedded systems: the telemetry system, two PCBs in Altium (telemetry and the motor test bench), attitude estimation with a Kalman filter, code optimisation, cable thermal sizing, and teaching the new members.",
    apps: [["harpia-attitude", "Attitude Fusion"], ["harpia-cables", "Cable Sizing"]] },
  { id: "pod23", at: m(2023, 10), lane: "manager", label: "🏆", when: "2023",
    title: "First podium in the team's history",
    text: "At SAE Brasil Aerodesign 2023, Harpia reached the podium for the first time." },
  { id: "cap", at: m(2023, 11), lane: "captain", label: "Captain", when: "Nov 2023",
    title: "Captain of the 2024 project",
    text: "Set the direction for a multidisciplinary team of about 40 people during the year, and up to 60 at the end of the year as new members joined to train. Ran the finances and purchasing, the sponsors, the workshop and conflict handling.",
    img: "images/harpia/assembly-captain.jpg" },
  { id: "pod24", at: m(2024, 10), lane: "captain", label: "🏆", when: "2024",
    title: "Second podium + invitation to compete abroad",
    text: "At SAE Brasil Aerodesign 2024 the team reached the podium again and was invited to SAE Aero Design West 2025, in the United States.",
    img: "images/harpia/trophy-2024.jpg" },
  { id: "west", at: m(2025, 4), lane: "captain", label: "7th", when: "2025",
    title: "7th overall at SAE Aero Design West 2025",
    text: "I was also captain for the international project. It was Harpia's first international competition, and the team finished 7th overall. I left the team at the end of it.",
    img: "images/harpia/west-team.jpg" },
];

export function TeamTimeline({ sfx, onOpen }) {
  const [sel, setSel] = useState(EVENTS[2]);
  const W = 600, L = 132, R = 10, laneH = 34, top = 22;
  const H = top + LANES.length * laneH + 8;
  const X = (t) => L + ((t - T0) / (T1 - T0)) * (W - L - R);
  const laneY = (id) => top + LANES.findIndex((l) => l.id === id) * laneH + laneH / 2;

  return (
    <div style={{ fontSize: 12, color: "#000" }}>
      <p style={{ margin: "0 0 6px" }}>
        2 years and 8 months on Harpia Aerodesign UFABC. Click a marker to see what happened.
      </p>
      <div style={{ boxShadow: SUNKEN, background: "#fff", padding: 2 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block", fontFamily: "Tahoma, sans-serif" }}>
          {[2023, 2024, 2025, 2026].map((y) => (
            <g key={y}>
              <line x1={X(m(y, 1))} x2={X(m(y, 1))} y1={top - 6} y2={H - 4} stroke="#e2e2e2" />
              <text x={X(m(y, 1)) + 3} y={12} fontSize="10" fill="#555">{y}</text>
            </g>
          ))}
          {LANES.map((l, i) => {
            const y = top + i * laneH;
            const spans = l.spans || [{ from: l.from, to: l.to }];
            return (
              <g key={l.id}>
                <text x={4} y={y + laneH / 2 + 4} fontSize="11" fill="#000">{l.label}</text>
                {spans.map((s, j) => (
                  <g key={j} style={{ cursor: s.open ? "pointer" : "default" }} onClick={() => s.open && onOpen && onOpen(s.open)}>
                    <rect x={X(s.from)} y={y + 8} width={Math.max(4, X(s.to) - X(s.from))} height={laneH - 16} fill={l.color} opacity={0.85} />
                    {s.label && <text x={X(s.from) + 4} y={y + laneH / 2 + 4} fontSize="10" fill="#fff">{s.label} ▸</text>}
                  </g>
                ))}
              </g>
            );
          })}
          {EVENTS.map((e) => {
            const x = X(e.at), y = laneY(e.lane);
            const on = sel && sel.id === e.id;
            return (
              <g key={e.id} style={{ cursor: "pointer" }} onClick={() => { sfx && sfx.click(); setSel(e); }}>
                <rect x={x - 7} y={y - 7} width={14} height={14} transform={`rotate(45 ${x} ${y})`} fill={on ? "#ffd700" : "#fff"} stroke="#000" strokeWidth={on ? 2 : 1} />
                <text x={x} y={y - 11} fontSize="10" textAnchor="middle" fill="#000" fontWeight={on ? 700 : 400}>{e.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {sel && (
        <div style={{ marginTop: 10, background: "#fff", boxShadow: SUNKEN, padding: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: "#000080" }}>{sel.title}</span>
            <span style={{ ...ui.small }}>{sel.when}</span>
          </div>
          <p style={{ margin: "6px 0 0", lineHeight: 1.45 }}>{sel.text}</p>
          {sel.img && <img src={sel.img} alt={sel.title} style={{ display: "block", maxWidth: "100%", maxHeight: 220, margin: "8px auto 0", boxShadow: SUNKEN }} />}
          {sel.apps && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
              {sel.apps.map(([id, label]) => (
                <button key={id} onClick={() => onOpen && onOpen(id)} style={ui.btn}>Try {label} ▸</button>
              ))}
            </div>
          )}
        </div>
      )}
      <Group title="As captain">
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.5 }}>
          <li>Re-arranged the workshop to cut how far people walk while building the aircraft.</li>
          <li>Brought in large sponsors, and ran the project's finances and material purchasing.</li>
          <li>Negotiated a bigger room to build the aircraft in (granted, though the move didn't happen that year).</li>
          <li>Presented the project at the CREA project development event: 2nd place.</li>
          <li>Handled conflicts inside a team of 40–60 people.</li>
        </ul>
      </Group>
      <Note>Competition markers are placed by year; their month on the axis is approximate. Green bars open the research I did for the team: IGNIS (2024–2025) and my graduation thesis, Project Alaris (2026).</Note>
    </div>
  );
}

/* ==================================================================
   2) ATTITUDE FUSION — gyro + accelerometer + magnetometer
   The Harpia telemetry board (ESP32) estimated attitude with a Kalman
   filter fusing those three sensors. This is a re-implementation in
   simulation: a flight with coordinated turns, a gyro with bias, and
   three estimators side by side. Sensor specs are illustrative.
================================================================== */

const V_AIR = 15, G = 9.81, FLIGHT_T = 60, TRUTH_DT = 0.001;
const smooth = (t, t0, t1) => (t <= t0 ? 0 : t >= t1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * (t - t0) / (t1 - t0)));
const pulse = (t, a, b, ramp) => smooth(t, a, a + ramp) - smooth(t, b - ramp, b);
// bank and pitch profile: left 30° turn, right 45° turn, climb, S-turns
const phiOf = (t) => -30 * DEG * pulse(t, 5, 17, 2) + 45 * DEG * pulse(t, 22, 34, 2) + 25 * DEG * Math.sin(2 * Math.PI * (t - 46) / 7) * pulse(t, 46, 60, 1.5);
const thetaOf = (t) => 3 * DEG + 10 * DEG * pulse(t, 37, 44, 1.5);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function simulateAttitude({ fs, bias, rAcc, adaptive, comp, seed }) {
  const g = makeGauss(seed);
  const step = Math.round(1 / fs / TRUTH_DT);
  const dt = step * TRUTH_DT;
  const gyroSigma = 0.015 * Math.sqrt(fs) * DEG; // 0.015 °/s/√Hz
  const accSigma = 0.004 * Math.sqrt(fs) * G;     // 400 µg/√Hz
  const magSigma = 0.01;                          // normalised field units
  const incl = -37 * DEG;                         // magnetic inclination (illustrative)
  const mN = [Math.cos(incl), 0, Math.sin(incl)];
  const bTrue = [bias * DEG, -0.6 * bias * DEG, 0.8 * bias * DEG];

  // three estimators
  let gyroOnly = [0, 0, 0];
  let kf = [0, 0, 0], kb = [0, 0, 0];
  const P = [0, 1, 2].map(() => [[0.01, 0], [0, 0.01]]);
  const qAng = (gyroSigma * gyroSigma) * dt * dt, qBias = 1e-9;

  let psi = 0;
  const out = { t: [], tr: [[], [], []], go: [[], [], []], am: [[], [], []], kf: [[], [], []] };
  const err = { go: [0, 0, 0], am: [0, 0, 0], kf: [0, 0, 0] };
  let n = 0, k = 0;
  let prevPhi = phiOf(0), prevTheta = thetaOf(0);
  const thin = Math.max(1, Math.round(fs / 50));

  for (let i = 0; i * TRUTH_DT <= FLIGHT_T; i++) {
    const t = i * TRUTH_DT;
    const phi = phiOf(t), theta = thetaOf(t);
    const psiDot = G * Math.tan(phi) / V_AIR; // coordinated turn
    psi += psiDot * TRUTH_DT;
    if (i % step !== 0) continue;

    const phiDot = (phi - prevPhi) / dt, thetaDot = (theta - prevTheta) / dt;
    prevPhi = phi; prevTheta = theta;
    const sP = Math.sin(phi), cP = Math.cos(phi), sT = Math.sin(theta), cT = Math.cos(theta), sY = Math.sin(psi), cY = Math.cos(psi);
    // body rates from Euler rates
    const p = phiDot - psiDot * sT;
    const q = thetaDot * cP + psiDot * cT * sP;
    const r = -thetaDot * sP + psiDot * cT * cP;
    // DCM nav -> body (3-2-1)
    const C = [
      [cT * cY, cT * sY, -sT],
      [sP * sT * cY - cP * sY, sP * sT * sY + cP * cY, sP * cT],
      [cP * sT * cY + sP * sY, cP * sT * sY - sP * cY, cP * cT],
    ];
    const mul = (v) => C.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
    // specific force: turn acceleration minus gravity
    const aN = [-V_AIR * psiDot * sY, V_AIR * psiDot * cY, 0];
    const f = mul([aN[0], aN[1], aN[2] - G]).map((v) => v + accSigma * g());
    const mb = mul(mN).map((v) => v + magSigma * g());
    const w = [p + bTrue[0] + gyroSigma * g(), q + bTrue[1] + gyroSigma * g(), r + bTrue[2] + gyroSigma * g()];

    // tilt from a specific-force vector, heading from the tilt-compensated magnetometer
    const tilt = (fv) => [Math.atan2(-fv[1], -fv[2]), Math.atan2(fv[0], Math.hypot(fv[1], fv[2]))];
    const heading = (ph, th) => {
      const mxh = mb[0] * Math.cos(th) + mb[1] * Math.sin(ph) * Math.sin(th) + mb[2] * Math.cos(ph) * Math.sin(th);
      const myh = mb[1] * Math.cos(ph) - mb[2] * Math.sin(ph);
      return Math.atan2(-myh, mxh);
    };
    // accel + mag only (raw)
    const [aPhi, aTheta] = tilt(f);
    const am = [aPhi, aTheta, heading(aPhi, aTheta)];
    // what the Kalman filter is fed: optionally remove the turn acceleration ω × v,
    // with v = [V, 0, 0] from the airspeed sensor and ω from the gyro
    const fk = comp ? [f[0], f[1] - w[2] * V_AIR, f[2] + w[1] * V_AIR] : f;
    const zk = tilt(fk);

    // Euler-rate kinematics
    const eulerRates = (ang, wb) => {
      const [ph, th] = ang;
      return [
        wb[0] + (wb[1] * Math.sin(ph) + wb[2] * Math.cos(ph)) * Math.tan(th),
        wb[1] * Math.cos(ph) - wb[2] * Math.sin(ph),
        (wb[1] * Math.sin(ph) + wb[2] * Math.cos(ph)) / Math.cos(th),
      ];
    };
    if (k === 0) { gyroOnly = [...am]; kf = [...am]; }
    else {
      const d = eulerRates(gyroOnly, w);
      gyroOnly = gyroOnly.map((v, j) => wrap(v + d[j] * dt));
      // per-axis Kalman: [angle, rate bias]
      const dk = eulerRates(kf, w);
      const fNorm = Math.hypot(fk[0], fk[1], fk[2]) / G;
      const inflate = adaptive ? 1 + 5000 * (fNorm - 1) ** 2 : 1;
      for (let j = 0; j < 3; j++) {
        kf[j] = wrap(kf[j] + (dk[j] - kb[j]) * dt);
        const Pj = P[j];
        const p00 = Pj[0][0] - dt * (Pj[1][0] + Pj[0][1]) + dt * dt * Pj[1][1] + qAng;
        const p01 = Pj[0][1] - dt * Pj[1][1];
        const p10 = Pj[1][0] - dt * Pj[1][1];
        const p11 = Pj[1][1] + qBias;
        const Rm = (j === 2 ? 4 : 1) * (rAcc * DEG) ** 2 * (j < 2 ? inflate : 1);
        const S = p00 + Rm;
        const K0 = p00 / S, K1 = p10 / S;
        const z = j < 2 ? zk[j] : heading(kf[0], kf[1]);
        const y = wrap(z - kf[j]);
        kf[j] = wrap(kf[j] + K0 * y);
        kb[j] += K1 * y;
        P[j] = [[(1 - K0) * p00, (1 - K0) * p01], [p10 - K1 * p00, p11 - K1 * p01]];
      }
    }
    const tr = [phi, theta, wrap(psi)];
    for (let j = 0; j < 3; j++) {
      err.go[j] += wrap(gyroOnly[j] - tr[j]) ** 2;
      err.am[j] += wrap(am[j] - tr[j]) ** 2;
      err.kf[j] += wrap(kf[j] - tr[j]) ** 2;
    }
    n++;
    if (k % thin === 0) {
      out.t.push(t);
      for (let j = 0; j < 3; j++) {
        out.tr[j].push(tr[j] / DEG); out.go[j].push(gyroOnly[j] / DEG); out.am[j].push(am[j] / DEG); out.kf[j].push(kf[j] / DEG);
      }
    }
    k++;
  }
  const rms = (a) => a.map((v) => Math.sqrt(v / n) / DEG);
  return { ...out, rms: { go: rms(err.go), am: rms(err.am), kf: rms(err.kf) } };
}

const AXES = [["0", "Roll φ"], ["1", "Pitch θ"], ["2", "Yaw ψ"]];

export function AttitudeFusion({ sfx }) {
  const [axis, setAxis] = useState("0");
  const fs = 100;
  const [bias, setBias] = useState(0.5);
  const [rAcc, setRAcc] = useState(3);
  const [adaptive, setAdaptive] = useState(true);
  const [comp, setComp] = useState(true);
  const [seed, setSeed] = useState(7);
  const sim = useMemo(() => simulateAttitude({ fs, bias, rAcc, adaptive, comp, seed }), [fs, bias, rAcc, adaptive, comp, seed]);
  const j = Number(axis);
  const range = j === 0 ? [-60, 60] : j === 1 ? [-15, 30] : [-185, 185];
  const best = Math.min(sim.rms.go[j], sim.rms.am[j], sim.rms.kf[j]);

  return (
    <div style={{ fontSize: 12, color: "#000" }}>
      <p style={{ margin: "0 0 6px", lineHeight: 1.45 }}>
        A 60 s flight at 15 m/s: a 30° left turn, a 45° right turn, a climb and S-turns. All turns are coordinated, so the accelerometer
        mostly feels the turn, not gravity, and the bank it reads is wrong. The gyro is right in the short term but drifts with its bias.
        The Kalman filter uses each one where it's good.
      </p>
      <Tabs sfx={sfx} value={axis} onChange={setAxis} tabs={AXES} />
      <div style={{ boxShadow: RAISED, background: "#fff", padding: "6px 8px 8px" }}>
        <Legend items={[
          { label: "True", color: "#000", dash: true },
          { label: "Gyro only", color: "#e08a00" },
          { label: j === 2 ? "Magnetometer only" : "Accelerometer only", color: "#9bb7e0" },
          { label: "Kalman", color: "#c00000" },
        ]} />
        <Chart
          series={[
            { x: sim.t, y: sim.am[j], color: "#a9c4ea", width: 1 },
            { x: sim.t, y: sim.go[j], color: "#e08a00", width: 1.4 },
            { x: sim.t, y: sim.tr[j], color: "#000", width: 1.4, dash: [5, 4] },
            { x: sim.t, y: sim.kf[j], color: "#c00000", width: 1.8 },
          ]}
          xMin={0} xMax={FLIGHT_T} yMin={range[0]} yMax={range[1]} height={200} xLabel="Time [s]" yLabel="Angle [°]"
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          <Stat label="RMS error, gyro only" value={`${sim.rms.go[j].toFixed(2)}°`} ok={sim.rms.go[j] === best ? true : undefined} />
          <Stat label={`RMS error, ${j === 2 ? "mag" : "accel"} only`} value={`${sim.rms.am[j].toFixed(2)}°`} ok={sim.rms.am[j] === best ? true : undefined} />
          <Stat label="RMS error, Kalman" value={`${sim.rms.kf[j].toFixed(2)}°`} ok={sim.rms.kf[j] === best} />
        </div>
      </div>
      <Group title="Sensors and filter">
        <Slider label="Gyro bias" value={bias} min={0} max={2} step={0.05} onChange={setBias} format={(v) => `${v.toFixed(2)} °/s`} />
        <Slider label="Trust gyro ⇄ accel" value={rAcc} min={0.3} max={30} log onChange={setRAcc} format={(v) => `R ${v.toFixed(1)}°`} />
        <label style={{ ...ui.label, margin: "6px 0" }}>
          <input type="checkbox" checked={adaptive} onChange={(e) => { sfx && sfx.click(); setAdaptive(e.target.checked); }} />
          Distrust the accelerometer when |a| ≠ 1 g (adaptive R)
        </label>
        <label style={{ ...ui.label, margin: "6px 0" }}>
          <input type="checkbox" checked={comp} onChange={(e) => { sfx && sfx.click(); setComp(e.target.checked); }} />
          Remove the turn acceleration using airspeed (ω × V)
        </label>
        <Btn sfx={sfx} onClick={() => setSeed((s) => s + 1)}>New noise</Btn>
      </Group>
      <Note>
        Things to try: turn off both corrections and watch the Kalman roll get pulled toward the accelerometer during the 45° turn; the airspeed the
        telemetry already logged is enough to undo most of it. Set the bias to 0 and the gyro alone
        looks almost perfect; set it to 2 °/s and it's lost within a minute.
        This is a simulation at 100 Hz with illustrative sensor noise, a per-axis Kalman filter (angle + gyro bias) and a generic flight; it's not the team's code or flight data.
      </Note>
    </div>
  );
}

/* ==================================================================
   3) CABLE SIZING — steady-state temperature of a power cable
   Energy balance per metre: Joule heat I²R'(T) leaves the conductor
   through the insulation and into the air by convection (and,
   optionally, radiation). The air is the heat sink.
================================================================== */

const AWG_LIST = [8, 10, 12, 14, 16, 18, 20, 22];
const awgDiameter = (n) => 0.127e-3 * Math.pow(92, (36 - n) / 39); // m
const RHO_CU = 1.724e-8, ALPHA_CU = 0.00393, DENS_CU = 8960, CP_CU = 385;
const INSULATIONS = {
  silicone: { label: "Silicone (200 °C)", tMax: 200, k: 0.22, t: 0.6e-3, dens: 1150, cp: 1300 },
  pvc: { label: "PVC (105 °C)", tMax: 105, k: 0.19, t: 0.4e-3, dens: 1400, cp: 1000 },
};
const SIGMA = 5.67e-8;

function airProps(Tk) {
  const mu = 1.716e-5 * Math.pow(Tk / 273.15, 1.5) * (273.15 + 110.4) / (Tk + 110.4);
  const rho = 101325 / (287.05 * Tk);
  const k = 0.0241 * Math.pow(Tk / 273.15, 0.81);
  return { nu: mu / rho, k, Pr: 0.71 };
}

function hConv(Ts, Tinf, D, V) {
  const Tf = (Ts + Tinf) / 2 + 273.15;
  const { nu, k, Pr } = airProps(Tf);
  const dT = Math.max(1e-6, Ts - Tinf);
  const Ra = (G * (1 / Tf) * dT * D ** 3) / (nu * nu) * Pr;
  // Churchill–Chu, horizontal cylinder
  const NuN = (0.6 + (0.387 * Math.pow(Ra, 1 / 6)) / Math.pow(1 + Math.pow(0.559 / Pr, 9 / 16), 8 / 27)) ** 2;
  // Churchill–Bernstein, cross-flow
  const Re = (V * D) / nu;
  const NuF = V > 0 ? 0.3 + (0.62 * Math.sqrt(Re) * Math.cbrt(Pr)) / Math.pow(1 + Math.pow(0.4 / Pr, 2 / 3), 0.25) * Math.pow(1 + Math.pow(Re / 282000, 5 / 8), 0.8) : 0;
  const Nu = Math.cbrt(NuN ** 3 + NuF ** 3);
  return (Nu * k) / D;
}

function cableState({ I, awg, ins, Tinf, V, rad }) {
  const d = awgDiameter(awg), A = (Math.PI * d * d) / 4;
  const D = d + 2 * ins.t;
  const Rins = Math.log(D / d) / (2 * Math.PI * ins.k); // K·m/W
  const Rp = (T) => (RHO_CU * (1 + ALPHA_CU * (T - 20))) / A;
  const qOut = (Ts) => {
    const conv = hConv(Ts, Tinf, D, V) * Math.PI * D * (Ts - Tinf);
    const radiation = rad ? 0.9 * SIGMA * Math.PI * D * ((Ts + 273.15) ** 4 - (Tinf + 273.15) ** 4) : 0;
    return conv + radiation;
  };
  const balance = (Ts) => { const q = qOut(Ts); const Tc = Ts + q * Rins; return q - I * I * Rp(Tc); };
  let lo = Tinf, hi = Tinf + 800;
  if (I === 0) return { Tc: Tinf, Ts: Tinf, q: 0, d, D, A, Rins, Rp, ok: true };
  if (balance(hi) < 0) return { runaway: true, d, D, A };
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (balance(mid) < 0) lo = mid; else hi = mid; }
  const Ts = (lo + hi) / 2, q = qOut(Ts), Tc = Ts + q * Rins;
  return { Tc, Ts, q, d, D, A, Rins, Rp };
}

export function CableSizing({ sfx }) {
  const [I, setI] = useState(30);
  const [awg, setAwg] = useState(12);
  const [insId, setInsId] = useState("silicone");
  const [Tinf, setTinf] = useState(35);
  const [V, setV] = useState(0);
  const [len, setLen] = useState(0.4);
  const [volt, setVolt] = useState(22.2);
  const [rad, setRad] = useState(true);
  const ins = INSULATIONS[insId];

  const st = useMemo(() => cableState({ I, awg, ins, Tinf, V, rad }), [I, awg, ins, Tinf, V, rad]);
  const curves = useMemo(() => {
    const shown = AWG_LIST.filter((a) => Math.abs(a - awg) <= 4);
    const colors = ["#9bb7e0", "#6a8fc9", "#c00000", "#e08a00", "#8a6ac9"];
    return shown.map((a, idx) => {
      const x = [], y = [];
      for (let c = 0; c <= 80; c += 1) {
        const s = cableState({ I: c, awg: a, ins, Tinf, V, rad });
        if (s.runaway || s.Tc > 400) break;
        x.push(c); y.push(s.Tc);
      }
      return { a, x, y, color: a === awg ? "#c00000" : colors[idx % colors.length], width: a === awg ? 2.2 : 1.1 };
    });
  }, [awg, ins, Tinf, V, rad]);

  const lightest = useMemo(() => {
    for (const a of [...AWG_LIST].reverse()) {
      const s = cableState({ I, awg: a, ins, Tinf, V, rad });
      if (!s.runaway && s.Tc <= ins.tMax - 20) return a;
    }
    return null;
  }, [I, ins, Tinf, V, rad]);

  const ok = !st.runaway && st.Tc <= ins.tMax - 20;
  const loopR = st.runaway ? 0 : st.Rp(st.Tc) * 2 * len;
  const drop = I * loopR;
  const massPerM = st.A * DENS_CU * 1000 + (Math.PI / 4) * (st.D ** 2 - st.d ** 2) * ins.dens * 1000; // g/m
  const hTot = !st.runaway && st.Ts > Tinf ? st.q / (Math.PI * st.D * (st.Ts - Tinf)) : 0;
  const tau = hTot ? (st.A * DENS_CU * CP_CU + (Math.PI / 4) * (st.D ** 2 - st.d ** 2) * ins.dens * ins.cp) / (hTot * Math.PI * st.D) : 0;

  return (
    <div style={{ fontSize: 12, color: "#000" }}>
      <p style={{ margin: "0 0 6px", lineHeight: 1.45 }}>
        How hot does a power cable get? Per metre, the Joule heat I²R′ (which grows as copper heats up) crosses the insulation and leaves by convection
        to the surrounding air, the heat sink. The cable settles where the two balance. Thicker wire runs cooler but weighs more, and on an aircraft
        that lifts payload for points, every gram counts.
      </p>
      <Legend items={curves.map((c) => ({ label: `${c.a} AWG`, color: c.color }))} />
      <Chart
        series={curves.map((c) => ({ x: c.x, y: c.y, color: c.color, width: c.width }))}
        xMin={0} xMax={80} yMin={Math.floor(Tinf / 10) * 10} yMax={Math.max(ins.tMax + 40, 160)} height={190}
        xLabel="Current [A]" yLabel="Conductor temperature [°C]"
        hLines={[{ y: ins.tMax, color: "#a00000", label: `${ins.label} limit` }, { y: ins.tMax - 20, color: "#e08a00", label: "20 °C margin" }]}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
        <Stat label="Conductor temperature" value={st.runaway ? "no steady state" : `${st.Tc.toFixed(0)} °C`} ok={ok} />
        <Stat label="Lightest gauge with margin" value={lightest ? `${lightest} AWG` : "none listed"} />
        <Stat label={`Voltage drop (${(len * 100).toFixed(0)} cm, out + back)`} value={st.runaway ? "–" : `${drop.toFixed(2)} V · ${((drop / volt) * 100).toFixed(1)} %`} />
        <Stat label="Mass" value={`${massPerM.toFixed(1)} g/m`} />
        <Stat label="Thermal time constant" value={tau ? `${tau.toFixed(0)} s` : "–"} />
      </div>
      <Group title="Cable and environment">
        <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
          <span style={{ fontSize: 11, width: 92 }}>Gauge</span>
          {AWG_LIST.map((a) => <Btn key={a} sfx={sfx} active={awg === a} onClick={() => setAwg(a)}>{a}</Btn>)}
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap", marginBottom: 4 }}>
          <span style={{ fontSize: 11, width: 92 }}>Insulation</span>
          {Object.entries(INSULATIONS).map(([id, v]) => <Btn key={id} sfx={sfx} active={insId === id} onClick={() => setInsId(id)}>{v.label}</Btn>)}
        </div>
        <Slider label="Current" value={I} min={0} max={80} step={1} onChange={setI} format={(v) => `${v} A`} />
        <Slider label="Air temperature" value={Tinf} min={10} max={50} step={1} onChange={setTinf} format={(v) => `${v} °C`} />
        <Slider label="Airflow on cable" value={V} min={0} max={20} step={0.5} onChange={setV} format={(v) => (v === 0 ? "still" : `${v} m/s`)} />
        <Slider label="Run length" value={len} min={0.1} max={1.5} step={0.05} onChange={setLen} format={(v) => `${(v * 100).toFixed(0)} cm`} />
        <Slider label="Battery voltage" value={volt} min={11.1} max={25.2} step={0.1} onChange={setVolt} format={(v) => `${v.toFixed(1)} V`} />
        <label style={{ ...ui.label, margin: "6px 0" }}>
          <input type="checkbox" checked={rad} onChange={(e) => { sfx && sfx.click(); setRad(e.target.checked); }} />
          Include radiation (ε = 0.9)
        </label>
      </Group>
      <Note>
        Model: copper resistance with a temperature coefficient of 0.393 %/°C, conduction through the insulation, natural convection (Churchill–Chu) combined
        with forced convection across the cable (Churchill–Bernstein) for air moving past it, and optional radiation. Still air is the worst case: a cable
        inside the fuselage. A flight is much shorter than a long run on the bench, so when the time constant is several minutes the steady state is a
        conservative bound. Gauges, insulation thicknesses and the 20 °C margin are generic; the team's real currents and wiring aren't shown.
      </Note>
    </div>
  );
}
