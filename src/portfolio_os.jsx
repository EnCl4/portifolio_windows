import React, { useState, useEffect, useRef, useCallback } from "react";
import { X, Minus, Square, ChevronsUp, Volume2, VolumeX, Music, Mail, Github, Linkedin, Instagram } from "lucide-react";
import { PIDLab, KalmanLab, FMEABoard } from "./research_apps";
import { SessionLibrary, RacePace, LapCompare } from "./f1_apps";
import { BoardExplorer, RTOSScheduler, FailsafePanel, SignalChain } from "./alaris_apps";
import { SkillsMap } from "./about_apps";
import { WheelScreen, WheelInputs, RadioLink, BrakeArm } from "./wheel_apps";
import { TeamTimeline, AttitudeFusion, CableSizing } from "./harpia_apps";

/* ==================================================================
   HOW TO ADD A NEW PROJECT
   Just add an object to the PROJECTS array below. Nothing else in
   the app needs to change.

   {
     id:      "unique-slug",           // used internally, keep it unique
     title:   "Display Name",
     icon:    "🛠️",                    // any emoji, shows on desktop + taskbar
     tagline: "One line description",
     tech:    ["Thing A", "Thing B"],  // shown as little tag chips
     parent:  "other-project-id",      // optional: makes this an app of that
                                        // project (grouped into its folder,
                                        // tagged, badged, Start submenu)
     cover:   "https://... or images/your-cover.jpg",
                                        // MAIN picture. Clicking it in the
                                        // window sets it as the desktop wallpaper.
     body: [                           // the article content, top to bottom
       { t: "h",   v: "A heading" },
       { t: "p",   v: "A paragraph of text." },
       { t: "img", src: "https://... or images/figure1.jpg",
         caption: "Optional caption under the figure" },
       { t: "video", url: "https://youtu.be/VIDEO_ID",
         caption: "Optional caption" },  // YouTube (watch, youtu.be,
                                        // shorts or embed links)
       { t: "video", src: "video/<project-id>/clip.mp4",
         caption: "Optional caption" },  // or a file in public/video/
       { t: "links", items: [          // row of contact/social buttons
         { icon: "mail",      label: "Email",     url: "mailto:you@example.com" },
         { icon: "linkedin",  label: "LinkedIn",  url: "https://linkedin.com/in/you" },
         { icon: "github",    label: "GitHub",    url: "https://github.com/you" },
         { icon: "instagram", label: "Instagram", url: "https://instagram.com/you" },
       ]},
     ],
   }

   In a real project (e.g. built with Vite), swap the `cover`/`img` src
   values for files you drop in public/images/<project-id>/ (reference
   them WITHOUT a leading slash, e.g. "images/<project-id>/x.jpg", so
   paths work on GitHub Pages too), and this
   component doesn't need to change at all. If you'd rather write full
   articles in markdown instead of the `body` array, say the word and
   I'll wire up react-markdown + gray-matter to parse .md files into
   this same shape.
================================================================== */

// Placeholder figure generator (no network needed) — replace `cover`/`src`
// with your own image URLs when you have real photos.
const ph = (label, from, to) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='400'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/>
      </linearGradient></defs>
      <rect width='640' height='400' fill='url(#g)'/>
      <text x='320' y='210' font-family='Tahoma,sans-serif' font-size='28'
        fill='#ffffffcc' text-anchor='middle'>${label}</text>
    </svg>`
  )}`;

// YouTube link -> privacy-enhanced embed URL (null if it isn't a YouTube link)
function youtubeEmbed(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    let id = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
      id = m ? m[1] : u.searchParams.get("v");
    }
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
    const t = parseInt(u.searchParams.get("t") || u.searchParams.get("start") || "0", 10);
    return {
      src: `https://www.youtube-nocookie.com/embed/${id}?rel=0${t > 0 ? `&start=${t}` : ""}`,
      vertical: u.pathname.startsWith("/shorts/"),
    };
  } catch {
    return null;
  }
}

const PROJECTS = [
  {
    id: "F1-SteeringWheel",
    title: "F1 Steering Wheel",
    icon: "🏎️",
    tagline: "A home-built sim racing set: a removable wheel with its own screen, a wheelbase and pedals, designed from the CAD to the firmware",
    tech: ["STM32", "ESP32", "FreeRTOS", "ESP-NOW radio", "USB HID + CDC", "KiCad", "Blender / CadQuery", "Femap FEA", "Spec-driven development"],
    cover: "images/f1-wheel/driver.jpg",
    size: { w: 640, h: 620 },
    body: [
      { t: "h", v: "What it is" },
      { t: "p", v: "An F1-style sim racing set designed from scratch, at low cost. It has three units: a 3D printed wheel you can pull off, an MDF wheelbase that sits on the desk, and two pedals. The wheel has 24 inputs, a clutch paddle, 15 rev lights and a 3.5\" screen that shows live data from the game." },
      { t: "p", v: "Where it stands: version 0.1.0 (December 2026) has the full mechanical design, the electronics and working firmware. On the bench, the boards already steer in F1 23 and Assetto Corsa, show live telemetry on the wheel's screen and send button presses back. The parts aren't printed or cut yet, so the pictures of the finished wheel are renders of the 3D model." },
      { t: "img", src: "images/f1-wheel/finished.jpg", caption: "The wheel from both sides (render): shift paddles in red, clutch paddle in beige" },
      { t: "open", id: "f1w-inputs", label: "See what every button does in Wheel Inputs" },
      { t: "h", v: "Requirements" },
      { t: "table", head: ["Requirement", "Result", "Status"], rows: [
        ["Steering resolution ≤ 0.1°", "0.09° (4000 counts per turn)", "Measured"],
        ["USB controller at 1 kHz", "1000 reports per second", "Measured"],
        ["Buttons released 100 ms after radio loss", "99 ms", "Measured"],
        ["Hard stop at ±450°", "±450.5°", "In CAD"],
        ["≥ 35 mm between wheel and desk", "37.1 mm", "In CAD"],
        ["Pedals released 20 ms after a cut cable", "–", "To test"],
        ["Wheel can be removed while powered", "–", "To test"],
      ]},
      { t: "h", v: "Five controllers, one job each" },
      { t: "table", head: ["Where", "Chip", "Job"], rows: [
        ["Wheel", "ESP32", "Screen, shift paddles and radio"],
        ["Wheel, front", "STM32F103", "8 buttons, 4 rotary encoders and the clutch, sent 1000 times per second"],
        ["Wheelbase", "STM32F446", "Steering encoder and USB: game controller plus serial port"],
        ["Wheelbase", "ESP32", "Radio bridge only"],
        ["Pedals", "STM32F401", "Reads both pedals, sends them over RS-485 (firmware not written yet)"],
      ]},
      { t: "p", v: "The first design read the front with two I/O expanders and needed 41 wires between the front and the case. Moving those inputs to a small STM32 cut that to 20 wires on three plugs, so the front comes off for repairs. It also gave the four encoders hardware counters." },
      { t: "img", src: "images/f1-wheel/front-electronics.jpg", caption: "Back of the front plate: LED driver, screen and the STM32 board" },
      { t: "img", src: "images/f1-wheel/wiring.jpg", caption: "All 16 cables of the wheel, routed in the 3D model before anything is cut" },
      { t: "h", v: "A wheel you can pull off" },
      { t: "p", v: "The quick release is a metal hub with only two contacts, so it carries 12 V and nothing else. All data goes by radio (ESP-NOW). Capacitors keep the wheel alive for about 14 ms, by calculation, when the contacts bounce." },
      { t: "img", src: "images/f1-wheel/quick-release.jpg", caption: "The real quick release, measured on graph paper to model it" },
      { t: "p", v: "Radio loses messages, and a button must never stay pressed because of it. So every message carries the complete, newest state instead of a queue of events, a press repeats until the wheelbase confirms it, and after 100 ms of silence everything is released. In a test of 1000 paddle taps, all 1000 arrived, half of them within 11 ms and the slowest in 26 ms." },
      { t: "p", v: "One problem is still open. From time to time something disturbs the radio for a few seconds up to about 2 minutes, and a held button can be released for a moment. I haven't found the source yet." },
      { t: "open", id: "f1w-link", label: "Disturb the radio yourself in Radio Link" },
      { t: "h", v: "The screen" },
      { t: "p", v: "The telemetry comes from my F1 Data Center project. It goes from the PC over USB to the wheelbase, then by radio to the wheel. There are three pages: Race, Qualifying and Car health. The session picks the first one and a button changes it, but Qualifying can't be opened during a race. Flags and the safety car cover the screen for 2.5 s, and turning the brake bias shows the new value large for 1 s." },
      { t: "p", v: "Drawing the whole screen takes at least 123 ms, too slow for a gear change. The firmware splits it into small jobs and redraws only what changed. In a stress test with the radio running, the gear was on screen within 47 ms at worst." },
      { t: "open", id: "f1w-screen", label: "Drive one of my laps on it in Wheel Screen" },
      { t: "h", v: "Wheelbase" },
      { t: "p", v: "A steel tube on two flange bearings carries the wheel, with the power wires running inside it. A 1:3 gear pair with a peg gives a hard stop at ±450°, and a curly cable follows the rotation, so no slip ring is needed. The encoder sits on the shaft itself, with no belt play in between. There is room reserved for force feedback: a stepper motor with a 1:5 belt." },
      { t: "img", src: "images/f1-wheel/wheelbase-inside.jpg", caption: "Inside the wheelbase (render): stop gears in orange, power supply and electronics below" },
      { t: "img", src: "images/f1-wheel/encoder.jpg", caption: "The steering encoder. Every bought part was measured before it went into the model" },
      { t: "h", v: "Mechanism" },
      { t: "p", v: "The shift paddles press a microswitch and snap back with a pair of small magnets instead of a spring. The clutch paddle turns a potentiometer through 17°." },
      { t: "video", src: "video/f1-wheel/shifter-clutch.mp4", caption: "Shift paddle and clutch mechanism (animation of the 3D model)" },
      { t: "h", v: "Will the brake pedal survive?" },
      { t: "p", v: "The brake is made to be pushed hard, and its arm is printed. A finite element analysis shows normal braking is fine (17 MPa). A 600 N stomp isn't: it reaches 49 to 58 MPa, more than the 40 MPa assumed for printed PETG, because the end stop is only 14.6 mm from the pivot. The push I measured with my own foot, 30 kg, stays at the limit for repeated load." },
      { t: "open", id: "f1w-brake", label: "Push the pedal in Brake Arm" },
      { t: "h", v: "How I work on it" },
      { t: "list", items: [
        "Each feature starts as a spec with numbered requirements, a design and a test plan. It's done when every check has a result, and accepted exceptions are written down.",
        "The logic (buttons, radio rules, screen pages) has no hardware code, so it's tested on the PC, including lost and damaged messages.",
        "The wheelbase firmware restarts itself after a crash or a blocked task, reports the reason and keeps the steering centre. Each fault was triggered on purpose to check it.",
        "Python tools play race situations to the boards and judge the answers, so a check can be repeated after every change.",
      ]},
      { t: "h", v: "Next" },
      { t: "p", v: "Buy the remaining parts and build the steering first. Then the printed wheel, the pedals with their firmware, and force feedback at the end." },
    ],
  },
  {
    id: "f1w-screen",
    title: "Wheel Screen",
    icon: "📟",
    tagline: "The wheel's display, running one of my recorded laps",
    tech: ["Real layout", "Real laps", "Alert logic"],
    cover: null,
    size: { w: 680, h: 680 },
    body: [],
    component: WheelScreen,
    parent: "F1-SteeringWheel",
  },
  {
    id: "f1w-inputs",
    title: "Wheel Inputs",
    icon: "🎮",
    tagline: "Every button, knob and paddle: its job in each game and its way to the PC",
    tech: ["Interactive", "Pin map", "Rotary modes"],
    cover: null,
    size: { w: 680, h: 680 },
    body: [],
    component: WheelInputs,
    parent: "F1-SteeringWheel",
  },
  {
    id: "f1w-link",
    title: "Radio Link",
    icon: "📡",
    tagline: "What happens to a button press when the radio is disturbed",
    tech: ["Simulation", "Firmware rules", "Failsafe"],
    cover: null,
    size: { w: 680, h: 660 },
    body: [],
    component: RadioLink,
    parent: "F1-SteeringWheel",
  },
  {
    id: "f1w-brake",
    title: "Brake Arm",
    icon: "🦶",
    tagline: "Stress in the printed brake pedal arm for any foot force",
    tech: ["Real FEA results", "Femap / Nastran", "3D"],
    cover: null,
    size: { w: 680, h: 680 },
    body: [],
    component: BrakeArm,
    parent: "F1-SteeringWheel",
  },
  {
    id: "PowerController",
    title: "Power Controller",
    icon: "⚡",
    tagline: "IGNIS: an embedded PID power limiter for brushless motors in SAE Aerodesign UAVs (scientific initiation research, UFABC 2024–2025)",
    tech: ["ESP32", "PID control", "Kalman filter", "System identification", "MATLAB / Simulink", "KiCad PCB", "FMEA / FTA"],
    cover: "images/power-controller/p2-final.jpg",
    size: { w: 620, h: 600 },
    body: [
      { t: "h", v: "The problem" },
      { t: "p", v: "Since 2023, SAE Brasil Aerodesign requires electric propulsion with a power cap in the Regular class: 680 W, and 600 W in 2025. Going over the cap means a penalty. But airspeed, battery sag and the propeller change the load on the motor during the whole flight, so a fixed throttle either goes over the limit or leaves power unused." },
      { t: "p", v: "The goal was an onboard controller that measures the propulsion system's power in real time and drives the ESC to stay at the limit, while the pilot stays in command. The throttle stick sets the power setpoint (setpoint = throttle × Pmax), so full stick means exactly the legal maximum." },
      { t: "img", src: "images/power-controller/aircraft.jpg", caption: "Harpia Aerodesign UFABC's 2023 competition aircraft" },
      { t: "img", src: "images/power-controller/gmp-diagram.jpg", caption: "Propulsion chain: LiPo → wattmeter → ESC → motor + propeller, with the receiver sending PWM to the ESC" },
      { t: "h", v: "Requirements" },
      { t: "table", head: ["ID", "Requirement"], rows: [
        ["RqS.1", "Sensor accuracy ≥ 1 W"],
        ["RqS.2", "Sensing must not disturb the power system"],
        ["RqS.3", "Sampling time < 20 ms"],
        ["RqO.1", "The pilot keeps control in every situation"],
        ["RqO.2–6", "Works in bad weather, low power draw, light, small, redundant"],
        ["RqC.1", "Setpoint safety margin of 1 % (673.2 W)"],
        ["RqC.2", "Steady-state error ±1 %"],
        ["RqC.3", "Zero overshoot"],
        ["RqC.4", "Settling time < 1 s"],
      ]},
      { t: "h", v: "Choosing the hardware" },
      { t: "list", items: [
        "Voltage: a 43k/5k1 resistor divider. Its estimated error is 2.26 W, against 3 W for an INA219 and 30.6 W for a MAX471, and it costs R$0.20.",
        "Current: a WCS1700 Hall-effect sensor. The motor cable passes through it, so there's no shunt loss (RqS.2), and its thermal drift is low.",
        "MCU: an ESP32. It's the only dual-core option, which leaves room for redundancy (RqO.6). An external ADS1115 16-bit ADC over I²C replaced the noisy, slow internal ADC.",
        "Power: a step-down converter instead of a BEC (23.5 mV vs 106 mV ripple). Data is logged to an SD card.",
      ]},
      { t: "img", src: "images/power-controller/p1-protoboard.jpg", caption: "Prototype 1 on perfboard: ESP32, ADS1115, SD card module and step-down converter" },
      { t: "h", v: "Firmware" },
      { t: "p", v: "Written in C++ with PlatformIO. A modified Servo library accepts float 'angles' for finer PWM resolution, and a circular buffer holds the samples. Sampling and control are separate modules behind boolean switches, so the same firmware runs data-collection tests and closed-loop tests." },
      { t: "p", v: "Calibration against a lab supply gave linear fits: V = 0.0017283·x + 0.0236 (R² = 1) and I = 0.0065479·x − 88.36 (R² = 0.998)." },
      { t: "h", v: "Identifying the motor" },
      { t: "p", v: "Black-box identification: square throttle steps between 20 % and 40 % on an outdoor test bench, kept away from walls so ground effect wouldn't change the load. The first two cycles were discarded, because they showed a delayed start and an odd double peak. The remaining data was split 80/20 for training and validation, at a mean sample time of 11.64 ms (85.9 Hz)." },
      { t: "img", src: "images/power-controller/test-bench.jpg", caption: "Static test bench with the MN605-S KV320 motor and APC 22×10 propeller" },
      { t: "img", src: "images/power-controller/gmp-step-test.jpg", caption: "Power response to the throttle steps: at least second order, with clear overshoot" },
      { t: "p", v: "In MATLAB's System Identification Toolbox, 15 ARX-based transfer functions were compared. The best one, with 5 poles and 5 zeros, fit the validation data at 79.05 %." },
      { t: "img", src: "images/power-controller/tf-fit.jpg", caption: "Candidate transfer functions vs. validation data" },
      { t: "h", v: "Tuning, and why the first tune failed" },
      { t: "p", v: "The first Simulink tune (Kp = 0.0088, Ki = 0.7908) looked great on paper: 0.167 s rise, 0.22 % overshoot, 64.7° phase margin. A hardware-in-the-loop setup, with the real board talking to the Simulink plant over serial, caught a units bug first: elapsed time was in milliseconds instead of seconds." },
      { t: "img", src: "images/power-controller/hil-sim.jpg", caption: "Hardware-in-the-loop run: the ESP32 controls a simulated motor" },
      { t: "p", v: "Then two test matrices on the real motor (11 gain sets, scored by ISE) showed the real limit. The ESC only gets a new PWM pulse every 20 ms receiver frame, about 30 ms in practice, while the tune assumed continuous time. Aggressive gains oscillated: test 4 hit 58.5 % overshoot, with the PWM banging between maximum and minimum. The rule that came out of it: give the controller at least 20 iterations during the rise, so the rise time should be at least 600 ms." },
      { t: "img", src: "images/power-controller/kalman.jpg", caption: "1-D Kalman filter on each sensor channel: grey is raw, red is filtered" },
      { t: "p", v: "The final tune is a pure integrator, Ki = 0.25 with Kp = Kd = 0: 1.19 s rise, 2.36 s settling, 0 % overshoot, 33 dB gain margin, 94.3° phase margin. It gives up the < 1 s settling target to never overshoot the cap." },
      { t: "img", src: "images/power-controller/final-step.jpg", caption: "Bench step response to 680 W" },
      { t: "open", id: "pid-lab", label: "Try the gain sets yourself in PID Lab" },
      { t: "h", v: "Wind tunnel" },
      { t: "p", v: "In the wind tunnel, with a different propeller (APC 21×13.5) and ESC (T-Motor 70A), the controller held the 2025 cap of 600 W from 2 to 20 m/s. As the airflow helped turn the propeller, the controller lowered the throttle from 69.7 % at 0 m/s to 64.1 % at 8 m/s: same power, less battery." },
      { t: "img", src: "images/power-controller/wind-tunnel.jpg", caption: "Test bench at the tunnel outlet, with an anemometer measuring the real airspeed" },
      { t: "img", src: "images/power-controller/wind-results.jpg", caption: "Throttle (blue) and power (green) across the airspeed bands" },
      { t: "h", v: "Prototype 2: the IGNIS PCB" },
      { t: "p", v: "With the method proven, the next step was a real board. It's a 2-layer FR-4 PCB designed in KiCad: a bare ESP32 chip, USB-C with a CH340G, AMS1117 3.3 V / 5 V regulators fed from the receiver's 6 V bus (so no extra battery), an integrated SD card, and optional BMP280 / BMA253 sensors for future projects. Traces were sized to IPC-2152 in Saturn PCB. Ground planes on both layers, with via stitching around the analog traces, shield against EMI." },
      { t: "img", src: "images/power-controller/pcb-render.jpg", caption: "KiCad 3D render" },
      { t: "img", src: "images/power-controller/pcb-back.jpg", caption: "Bare board from PCBWay" },
      { t: "p", v: "There was no reflow oven, so the board was assembled on an old clothes iron driven by a dimmer, held at 155 °C (checked with an IR thermometer), with low-temperature Sn42Bi58 paste." },
      { t: "img", src: "images/power-controller/reflow-iron.jpg", caption: "The 'reflow station'" },
      { t: "img", src: "images/power-controller/pcb-assembled.jpg", caption: "Assembled board" },
      { t: "h", v: "Bring-up and debugging" },
      { t: "list", items: [
        "A 5 V–GND short found in the continuity test was cut with a hobby knife.",
        "Code uploads worked only once: the CH340G was fed 5 V instead of 3.3 V.",
        "The ADS1115 died after about 5 minutes, every time. Fixes: a 3.3 V supply, an op-amp buffer in front of its inputs, and the long parallel I²C traces (a crosstalk risk) replaced by an external jumper.",
        "It passed a 72 h stress test. The mean loop is 9.4 ms; SD writes, batched every 10 s, cause stalls over 90 ms in only 0.0013 % of cycles.",
      ]},
      { t: "img", src: "images/power-controller/i2c-crosstalk.jpg", caption: "The I²C traces running side by side for a long stretch" },
      { t: "h", v: "P1 vs P2" },
      { t: "table", head: ["", "P1 (perfboard)", "P2 (IGNIS)"], rows: [
        ["Voltage noise variance", "3.280", "0.300 (10.9× lower)"],
        ["Current noise variance", "11.415", "1.155 (9.9× lower)"],
        ["Mass", "128 g (without battery)", "56 g (complete)"],
        ["Size", "180 × 120 mm", "95 × 60 mm"],
      ]},
      { t: "img", src: "images/power-controller/p1-vs-p2-noise.jpg", caption: "Raw current reading during calibration: P1 (grey) vs P2 (red)" },
      { t: "open", id: "kalman", label: "Play with the filter in Kalman Filter" },
      { t: "h", v: "Is it safe to fly?" },
      { t: "p", v: "The controller sits between the pilot and the motor, so a failure can cost the aircraft. The analysis listed 61 failure modes across hardware, software and the system, then ran a fault tree analysis and an FMEA. The 118 mm critical analog trace is far longer than λ/10 at 2.4 GHz (12.5 mm), so it was simulated in openEMS from 1 to 9 GHz. The trace can pick up signals in that band, but very little field leaks outside it, which confirms the shielding works." },
      { t: "img", src: "images/power-controller/emi-sim.jpg", caption: "openEMS simulation of the electric field along the critical trace" },
      { t: "p", v: "In the FMEA, only one controller risk scores higher than the worst risk the aircraft already accepts (a wrong wattmeter reading, RPN 400): EMI, at RPN 560." },
      { t: "open", id: "fmea", label: "Explore the full FMEA Board" },
      { t: "h", v: "Results & next steps" },
      { t: "p", v: "The controller held the power limit on the bench and in the wind tunnel, and the PCB cut noise about 10× while it more than halved the mass and size. The open items are flight tests with the board on the aircraft, practical EMI testing, and a Markov-chain reliability model. Time ran out for all three." },
      { t: "credit", title: "Research", lines: [
        "Scientific initiation (IC) scholarship, call 01/2024, UFABC",
        "Advisor: Prof. Diego Paolo Ferruzzo Correa",
        "Built on Harpia Aerodesign UFABC's 2024 propulsion system",
      ]},
    ],
  },
  {
    id: "pid-lab",
    title: "PID Lab",
    icon: "🎛️",
    tagline: "Interactive simulator of the power controller's closed loop",
    tech: ["Simulation", "PID", "Discrete-time control"],
    cover: null,
    size: { w: 680, h: 640 },
    body: [],
    component: PIDLab,
    parent: "PowerController",
  },
  {
    id: "kalman",
    title: "Kalman Filter",
    icon: "📉",
    tagline: "Tune the 1-D Kalman filters that clean the voltage and current signals",
    tech: ["Signal processing", "Kalman filter", "ADC calibration"],
    cover: null,
    size: { w: 640, h: 620 },
    body: [],
    component: KalmanLab,
    parent: "PowerController",
  },
  {
    id: "fmea",
    title: "FMEA Board",
    icon: "⚠️",
    tagline: "Failure modes and risk priority numbers from the controller's safety analysis",
    tech: ["FMEA", "Reliability", "Safety"],
    cover: null,
    size: { w: 620, h: 600 },
    body: [],
    component: FMEABoard,
    parent: "PowerController",
  },
  {
    id: "F1-DataCenter",
    title: "F1 Data Center",
    icon: "🏁",
    tagline: "Capture every packet F1 23 broadcasts, keep it forever, and compare laps with the context that makes them comparable",
    tech: ["Python 3.13", "UDP capture", "Binary parsing", "Parquet + DuckDB", "FastAPI", "React + TypeScript", "Spec-driven development"],
    cover: "images/f1-datacenter/cover.svg",
    size: { w: 620, h: 600 },
    body: [
      { t: "h", v: "The problem" },
      { t: "p", v: "F1 23 sends its telemetry over UDP exactly once. There's no replay and no backfill, so a session you don't capture is gone for good. I wanted every lap I drive kept, and a way to tell whether I'm actually getting faster or just changed a setting." },
      { t: "p", v: "That second part is harder than it sounds. A 1:11 with traction control isn't the same as a 1:11 without it. Tyres, fuel load, weather and track temperature all move lap time, so a lap time on its own doesn't mean much." },
      { t: "open", id: "f1-library", label: "Browse my recorded sessions in Session Library" },
      { t: "h", v: "Architecture: three processes" },
      { t: "p", v: "Almost every design decision follows from 'no replay'. The recorder is the one component whose failure can't be undone, so it does nothing but receive datagrams and append them to disk. It has no parsing, no database, no compression and no UI, and it uses only the Python standard library. Everything else happens in other processes and can be rebuilt from the raw log." },
      { t: "img", src: "images/f1-datacenter/pipeline.svg", caption: "Recorder → raw log → ingest → Parquet → local web app. Only the raw log is irreplaceable." },
      { t: "list", items: [
        "Raw capture is the system of record. Every datagram is written verbatim before anything reads it, including packet types the software can't decode yet.",
        "Ingest is idempotent. Re-running it over the same raw log gives byte-identical output, so a better parser means re-analysing every past session, not re-driving them.",
        "Parsers are picked by the (format, packet id, version) in each header, never assumed. F1 24/25 support becomes an addition, not a rewrite.",
        "Data never lives in OneDrive. Capture writes about 1.3 GB per hour, and a sync client would fight the recorder for the open file.",
      ]},
      { t: "h", v: "Measure before deciding" },
      { t: "p", v: "The game offers a 120 Hz send rate, so I measured it on a real capture. At '120 Hz' it actually sends about 108 packets per second, and 36 % of them are byte-identical repeats: the values only change about 69 times a second. At 60 Hz there's still a sample every 0.4 to 0.9 m through the braking zones, finer than the 1 m grid the analysis uses, for 36 % less disk." },
      { t: "p", v: "The first baseline capture lost 82 frames (0.205 %), and 79 of them were in one gap from a filesystem stall. That's why the capture path is kept so bare, and why every session reports its own measured packet loss." },
      { t: "h", v: "Parsers tested against real bytes" },
      { t: "p", v: "Binary offset errors fail silently: you get plausible numbers that are wrong. So no parser was accepted on the strength of the spec alone. Every one of the 13 packet codecs is checked against a slice of a real five-lap race at Interlagos, and its field sizes must add up exactly to the documented wire size. That caught two real bugs before any analysis code existed: sector times split across separate millisecond and minute fields, and the last lap time being reported against the following lap number." },
      { t: "h", v: "What counts as a clean lap" },
      { t: "p", v: "'Clean lap' is defined once, in ingest, and every statistic uses it. The rule has to branch on session type. In the reference race the game marked zero laps invalid across all 22 cars, while I picked up two corner-cutting warnings and a penalty: races penalise, they don't invalidate. Using the qualifying rule in a race would count cut laps and create fake personal bests." },
      { t: "table", head: ["Session", "A lap doesn't count when"], rows: [
        ["Any", "It's incomplete, a pit lap, an in-lap or an out-lap"],
        ["Practice, qualifying, time trial", "The game invalidated it"],
        ["Race", "It's lap 1 (standing start) or under the safety car"],
      ]},
      { t: "p", v: "Excluded laps are kept and shown hollow, with the reason. They're excluded, not hidden." },
      { t: "open", id: "f1-pace", label: "See it on a full race in Race Pace" },
      { t: "h", v: "Comparing laps by distance" },
      { t: "p", v: "Two laps reach the same corner at different times but at the same distance, so every lap is resampled onto a 1 m lap-distance grid during ingest. The time gap at any point is just the difference of the two laps' elapsed time at that metre. Where the line climbs, you're losing time. Laps from different circuits are refused outright, because metre 2,300 at Monza isn't metre 2,300 at Interlagos." },
      { t: "p", v: "Two laps are never shown side by side without their conditions. Anything that changes lap time (assists, tyre and its age, fuel within 1 kg, weather, track temperature, AI level) is highlighted when the two laps differ." },
      { t: "open", id: "f1-compare", label: "Compare two of my laps in Lap Compare" },
      { t: "h", v: "How it was built" },
      { t: "p", v: "Built spec-first with GitHub Spec Kit: a written constitution of eight principles, then a spec, plan and task list per feature. Feature 001 is capture, ingest and the session library. Feature 002 is lap telemetry analysis. Feature 003 adds car and race data (tyre and brake temperatures, ERS, fuel, damage, the G-G diagram) and permanent session deletion." },
      { t: "p", v: "The UI is read-only, with one exception: deleting a session. You confirm it by typing the circuit name, the server checks it, it can't run during ingest, and it removes the raw recording too, so re-ingest can't bring the session back. That exception needed a written amendment to the constitution first." },
      { t: "table", head: ["", ""], rows: [
        ["Code", "≈12,000 lines of Python and TypeScript"],
        ["Tests", "296 tests: unit, contract and integration against real capture bytes"],
        ["Recorded so far", "19 sessions, 482 laps, ≈2,400 km on 10 circuits"],
        ["Raw capture", "12.5 M packets, 7.8 GB; worst session loss 0.19 %"],
      ]},
      { t: "p", v: "The three apps in this folder run on that real data. A small script reads the Parquet store and exports it to JSON for this site, with traces thinned to a 5 m grid." },
      { t: "h", v: "Next" },
      { t: "p", v: "Progression across sessions (am I actually improving at Interlagos?), race and strategy analysis using the whole-field lap history, and a setup notebook." },
    ],
  },
  {
    id: "f1-library",
    title: "Session Library",
    icon: "🗄️",
    tagline: "Every session I've recorded, with the context needed to compare it",
    tech: ["Real data", "Parquet → JSON"],
    cover: null,
    size: { w: 680, h: 620 },
    body: [],
    component: SessionLibrary,
    parent: "F1-DataCenter",
  },
  {
    id: "f1-pace",
    title: "Race Pace",
    icon: "📈",
    tagline: "Lap times across a session: tyre stints, laps that don't count and why, and per-lap car data",
    tech: ["Real data", "Lap validity", "Stints"],
    cover: null,
    size: { w: 700, h: 660 },
    body: [],
    component: RacePace,
    parent: "F1-DataCenter",
  },
  {
    id: "f1-compare",
    title: "Lap Compare",
    icon: "⏱️",
    tagline: "Two laps on the same circuit, aligned metre by metre: time gap, circuit map, traces and G-G diagram",
    tech: ["Real data", "Distance-aligned telemetry"],
    cover: null,
    size: { w: 720, h: 680 },
    body: [],
    component: LapCompare,
    parent: "F1-DataCenter",
  },
  {
    id: "Alaris",
    title: "Project Alaris",
    icon: "✈️",
    tagline: "A guidance, navigation and control system for an RC aircraft that flies in ground effect. My part: the distributed avionics hardware and firmware (graduation thesis, UFABC 2026)",
    tech: ["STM32H7 / STM32F4", "ESP32-C3", "FreeRTOS", "Federated EKF", "KiCad PCB", "Sensor front-ends", "SPI / UART / I²C", "Health management"],
    cover: "images/alaris/pcb-render.jpg",
    size: { w: 640, h: 620 },
    body: [
      { t: "h", v: "The problem" },
      { t: "p", v: "Harpia Aerodesign UFABC competes in SAE Brasil Aerodesign, where an electric RC aircraft scores by how much steel plate it can lift off a fixed runway. The team designs for ground effect: close to the ground, induced drag drops, so the aircraft gets off shorter and can carry more." },
      { t: "p", v: "That benefit stops after takeoff, because holding an aircraft steady a few metres above the ground takes constant, precise corrections. Any attitude wobble is amplified, there's little time before an unwanted touch, and gusts matter more. A pilot can't keep that up for a whole flight. A closed-loop system that holds a set height over the ground could." },
      { t: "img", src: "images/power-controller/aircraft.jpg", caption: "Harpia Aerodesign UFABC's 2023 competition aircraft" },
      { t: "h", v: "Three fronts, one system" },
      { t: "p", v: "The thesis was split into three independent fronts, each with its own acceptance criterion, so each could be finished and verified before a later Hardware-in-the-Loop integration:" },
      { t: "list", items: [
        "Guidance & control: cascaded PID loops (roll, sideslip β, course, pitch, altitude, airspeed) and a Vector Field guidance law that follows waypoint paths.",
        "6DoF flight simulator: a nonlinear Matlab/Simulink model of the aircraft (aerodynamics, propulsion, ground effect, landing gear) to design and test the controllers against.",
        "Embedded system (my front): the avionics that sense, estimate the state, run the control loops on real hardware and keep the pilot in charge.",
      ]},
      { t: "img", src: "images/alaris/gnc-architecture.png", caption: "GNC architecture: path manager and path following (high level) feed course/altitude references to the autopilot (low level)" },
      { t: "h", v: "Requirements" },
      { t: "table", head: ["ID", "Requirement"], rows: [
        ["RF.07", "Distributed across several processing units"],
        ["RF.08", "Continuously monitor the health of every subsystem"],
        ["RP.01–02", "200 Hz sampling, deterministic execution (RTOS)"],
        ["RP.04–05", "Telemetry never interferes with control; manual ⇄ auto transitions safe and reversible at any time"],
        ["RC.01–04", "Keep working through comm loss, critical functions in hardware, pilot can always take over, redundant attitude sensing"],
        ["RA.01–04", "10–47 °C, −6 to 20 m/s relative airspeed, 0–1000 m, ±3 g (from three seasons of the team's flight logs + safety factor)"],
        ["RM.01–02", "PCB with at most 2 layers, at most 100 × 100 mm"],
      ]},
      { t: "h", v: "A distributed architecture" },
      { t: "p", v: "In a single-processor design, one firmware fault takes down sensing, estimation and control together. So the avionics are split into four blocks, with the critical link kept separate from the non-critical one:" },
      { t: "img", src: "images/alaris/system-diagram.png", caption: "PDN powers three units: GNCU (pilot in, actuators out), DAPU (sensors, estimation, logging) and CGU (Wi-Fi telemetry)" },
      { t: "table", head: ["Unit", "MCU", "Job"], rows: [
        ["PDN", "—", "Battery, regulation, protection, Off / On / Warm-up switch"],
        ["DAPU", "STM32H723 (550 MHz)", "Read all sensors, estimate the state, log to SD, health management"],
        ["GNCU", "STM32F446 (180 MHz)", "Read the pilot, run guidance and autopilot, drive servos and ESC"],
        ["CGU", "ESP32-C3", "Wi-Fi web server for telemetry and basic commands"],
      ]},
      { t: "p", v: "The GNCU needs the DAPU's attitude estimate to fly, which makes the SPI link a single point of failure exactly when autonomy needs it most. The fix is a second, independent attitude source on the GNCU itself: a BNO055 with on-chip sensor fusion, so the backup costs the control processor almost nothing. Pilot input and actuator output are done in hardware (timer Input Capture and timer PWM), not by polling." },
      { t: "open", id: "alaris-board", label: "Explore the units, links and power budget in Board Explorer" },
      { t: "h", v: "Choosing the sensors" },
      { t: "p", v: "Height above the ground and attitude matter most, since the whole point is holding a fixed height in ground effect. Every sensor was picked from a trade-off of cost, accuracy, rate and resolution:" },
      { t: "list", items: [
        "Altitude: BMP390 + MS5611 barometers. One is faster, the other more precise (±0.012 hPa ≈ 0.1 m), so fusing them gets both. They also provide temperature, so no extra sensor was needed.",
        "Airspeed: an MPS20N0040D pressure bridge on a pitot tube. It's rated to 40 kPa, but 20 m/s only gives ≈0.25 kPa, a fraction of a millivolt. An INA333 at G = 1000 (Rg ≈ 100 Ω on a trimmer) brings that into the 16-bit ADC with headroom, and the speed is corrected for air density using the barometric altitude.",
        "Position and ground speed: a u-blox NEO-M8N (GPS + GLONASS).",
        "Attitude: an ICM-20948 IMU on the DAPU and the BNO055 backup on the GNCU (RC.04 redundancy).",
        "Angle of attack: a profiled vane on a potentiometer, mounted where CFD showed little influence from the wing and fuselage.",
        "Thrust: an electret mic. Blade-pass frequency = RPM/60 × 2, found with a 1024-point FFT, then mapped to thrust from static tests.",
        "Control surface deflection: a flex sensor on each surface, calibrated with separate curves for positive and negative deflection because the response is asymmetric.",
      ]},
      { t: "open", id: "alaris-signals", label: "Play with the pitot front-end, the FFT and altitude fusion in Signal Chain" },
      { t: "h", v: "Power" },
      { t: "p", v: "Two Li-ion 18650 cells in series (7.4 V, 3000 mAh) feed two 3.3 V rails: a low-noise LP2985 for the GPS and analog front-ends, and an AMS1117 for everything else. The datasheet budget is ≈397 mA, which gives an estimated 6.9 h, far beyond a flight. The input has reverse-polarity and over-current protection." },
      { t: "p", v: "A three-position switch selects Off, On or Warm-up. In Warm-up, the whole board is powered, and a diode plus a MOSFET raise a dedicated line to the DAPU. While it's high, the sensors settle and the GPS gets its fix, but the DAPU sends the GNCU a heartbeat with a no-op, so nothing can move a surface. The pilot flips to On when the board is ready. A 5-LED bar (heartbeat, SD, sensors, GNCU link, CGU link) and a buzzer that beeps every 5 s show the state at a glance." },
      { t: "img", src: "images/alaris/warmup-switch.png", caption: "On / Warm-up / Off selection: the warm-up position drives the WarmUP_mode line through a divider and MOSFET" },
      { t: "h", v: "Schematic and PCB" },
      { t: "p", v: "Everything was drawn in KiCad, with trace widths sized in Saturn PCB for 1 oz copper and a 10 °C rise (0.5 mm for 3.3 V, good for 1.24 A; 0.2 mm for signals). The board is split into areas by unit, which makes assembly, bring-up and maintenance easier. It comes out at 86 × 99 mm on two layers, which meets RM.01 and RM.02." },
      { t: "img", src: "images/alaris/dapu-schematic.png", caption: "DAPU sheet: STM32H723 with SD card (SDMMC), status LEDs, debug/serial header and boot configuration" },
      { t: "img", src: "images/alaris/board-zones.jpg", caption: "Board areas: GNCU (red), DAPU (blue), PDN (yellow), CGU (green)" },
      { t: "img", src: "images/alaris/pcb-top.png", caption: "Final PCB, 86 × 99 mm (KiCad 3D render)" },
      { t: "h", v: "Firmware" },
      { t: "p", v: "The STM32s run FreeRTOS (STM32CubeIDE + CubeMX); the ESP32-C3 uses PlatformIO. Each peripheral and sensor first got its own validation routine over UART, I²C, SPI, ADC and PWM, then the routines were merged into each unit's main firmware. Every function is its own task: preemptive priorities, mutexes around the shared state estimate, and an independent watchdog." },
      { t: "list", items: [
        "DAPU: 14 tasks on a 5 ms (200 Hz) base. Saving has a higher priority than transmitting, so telemetry can never cost logged data. Each fusion task sits right below the sensor it depends on.",
        "GNCU: inner loops and RC read at 50 Hz, because servos only take a new pulse every 20 ms. Outer loops and guidance run at 5 Hz to keep the bands separate, and the BNO055 is read at its native 100 Hz so the backup is always fresh.",
        "Links: SPI full-duplex DAPU ⇄ GNCU (critical: state estimate down, actuator state and mode back), UART DAPU ⇄ CGU (non-critical telemetry).",
      ]},
      { t: "open", id: "alaris-rtos", label: "Watch the three schedulers in RTOS Scheduler" },
      { t: "h", v: "Letting DMA move the data" },
      { t: "p", v: "The CPU shouldn't spend time copying bytes, and no data should be lost when a higher-priority task runs. So on the DAPU the two continuous data streams, the GPS and the ADC, are moved into memory by DMA in circular mode, without the CPU." },
      { t: "p", v: "GPS. The NEO-M8N leaves the factory at 9600 baud, NMEA text. A 100-byte UBX NAV-PVT message at 10 Hz needs about 10 kbit/s, so it simply doesn't fit. At boot the firmware sends CFG-PRT at both 9600 and 115200 baud, so it works whatever state the module was left in. It then turns off every NMEA sentence, enables only NAV-PVT, sets 10 Hz, GPS + GLONASS + Galileo + SBAS and the 'airborne < 1 g' dynamic model, and saves the configuration in the module. Every checksum in the configuration frames is computed, never hand-written." },
      { t: "list", items: [
        "USART2 RX goes to DMA1 Stream 1, circular, very high priority, into a 512-byte ring. There's no interrupt per byte; at 115200 baud the hardware just keeps filling the ring.",
        "Every 10 ms the GPS task reads where the DMA is writing (from its transfer counter) and feeds only the new bytes to a UBX state machine: sync, class, ID, length, payload, then the Fletcher checksum. A frame with a bad checksum is dropped and counted.",
        "A valid NAV-PVT is decoded into the shared state under the mutex (position, velocities, accuracy, satellites, fix type), and the 3D-fix flag is updated. The frame and checksum-error counters feed health management.",
        "At 10 Hz a frame arrives every 100 ms and the ring holds about 5 frames, so even a task delayed by a higher priority never loses data.",
      ]},
      { t: "p", v: "ADC. All seven analog channels (three flex sensors, AOA, battery, pitot, mic) are one scan triggered by TIM2 at 1024 Hz. 1024 Hz can't be generated exactly from a 100 MHz clock (100 MHz / 97 656 = 1024.0026 Hz), so that small error is carried into the FFT bin scaling. DMA1 Stream 0 writes the scans into a circular buffer of two 1024-scan halves, one second each. The half-complete and complete callbacks hand a full second of mic samples to the RPM task through a semaphore, while the 200 Hz tasks average 5 scans from the same buffer. The sample clock comes from hardware, so the FFT never sees polling jitter." },
      { t: "h", v: "State estimation: federated EKFs" },
      { t: "p", v: "Instead of one big filter, each quantity has its own EKF in its own task. Errors can't flow back up the chain, so it's sub-optimal, but each filter is far easier to implement, tune and validate on a microcontroller. Dependencies only go one way: attitude first, then altitude and position, which wait on a signal from the attitude task instead of polling." },
      { t: "list", items: [
        "Attitude [φ θ ψ + 3 gyro biases]: gyro integration, accelerometer correction for roll/pitch, magnetometer for yaw only. During maneuvers the accelerometer sees more than gravity, so its noise covariance is inflated as |a| moves away from 1 g (a simplification of Euston et al.).",
        "Altitude [h, dh/dt, accel bias]: vertical accel predicts at 200 Hz; each barometer corrects only when it has a new sample, with R from its resolution (0.25² and 0.1² m²). h = 0 is the average of both barometers over ≈2 s in self-test.",
        "Velocity/position [pn pe Vg χ wn we ψ]: the 7-state GPS-smoothing filter from Beard & McLain, with yaw from the attitude filter and wind estimated from the pitot/GPS velocity triangle.",
      ]},
      { t: "h", v: "Staying safe" },
      { t: "p", v: "A supervisor task owns the DAPU state machine (Boot → Self-Test → Warm-up → Armed → Flight, plus Failsafe). Other tasks only raise events, which avoids race conditions, and the supervisor refreshes the watchdog. Health management checks sensor timeouts and checksums, RTOS deadlines and battery voltage. A fault only counts after two consecutive checks. Critical faults (GPS, IMU, barometers, deadlines, battery) trigger Failsafe; non-critical ones (AOA, RPM, flex) are just flagged." },
      { t: "p", v: "Manual vs autonomous is a separate machine on the GNCU. Auto is never on at boot. It needs an explicit pilot switch, confirmed over several consecutive PWM reads so a glitch can't engage it. Going back to manual is immediate, and a DAPU Failsafe forces it over SPI whatever the switch says. The RC input is read the whole time, so the pilot can always take over." },
      { t: "open", id: "alaris-failsafe", label: "Power it up and break things in Failsafe Panel" },
      { t: "h", v: "Results" },
      { t: "p", v: "The PCB couldn't be manufactured in time, so validation was done on representative hardware (protoboard), subsystem by subsystem. Every sensor responded correctly to controlled stimuli." },
      { t: "p", v: "The NEO-M8N was checked over UART in u-blox u-center. Even indoors, which degrades GNSS reception, it tracked GPS and GLONASS satellites together, got a 3D fix, and reached 2.1 m 3D / 1.6 m 2D accuracy. The aircraft will fly in the open, so that's a comfortable result." },
      { t: "img", src: "images/alaris/gps-ucenter.png", caption: "u-center during the GPS test: GPS + GLONASS signal strengths, sky plot and a 3D fix (coordinates blurred)" },
      { t: "table", head: ["Task", "Target", "Measured"], rows: [
        ["Log loop (base)", "200 Hz", "200.01 Hz"],
        ["ICM-20948", "200 Hz", "200.00 Hz"],
        ["NEO-M8N (NAV-PVT)", "10 Hz", "10.00 Hz"],
        ["RPM (FFT)", "1 Hz", "0.99 Hz"],
        ["BMP390", "100 Hz", "11.61 Hz (×16 oversampling, by choice)"],
      ]},
      { t: "list", items: [
        "PWM capture: a sine-modulated PWM generated on one pin was read back on another, matching at every instant.",
        "SPI DAPU ⇄ GNCU works at protocol level after fixing an MSB-first vs LSB-first mismatch. Intermittent errors came from the jumper wires.",
        "ADC/DMA: 0 V and 3.3 V hit the minimum and maximum codes, with intermediate values matching the nominal resolution.",
        "IMU axes map correctly, and the ICM-20948 and BNO055 track each other closely.",
        "Not there yet: the onboard FFT didn't lock onto 100/120 Hz test tones, the flex sensors are noisy and sensitive to pressure, and the full SPI packet structure still has to be implemented.",
      ]},
      { t: "img", src: "images/alaris/pwm-capture.jpg", caption: "PWM read-back test: emitted (black) vs captured (red), duty cycle 5–10 % (1000–2000 µs)" },
      { t: "img", src: "images/alaris/imu-x-axis.jpg", caption: "IMU validation: X axis excited by hand" },
      { t: "h", v: "The rest of the system" },
      { t: "p", v: "My teammates' fronts both met their criteria. The control loops hit their specs on the linear models (roll: 0.146 s rise, 4.9 % overshoot, 0.425 s settling) and followed waypoint paths without diverging on the full nonlinear 6DoF model, through 30–60° coordinated turns and altitude changes." },
      { t: "table", head: ["Loop", "Gains"], rows: [
        ["Roll (PD + I)", "kp = 3, kd = 0.0982, ki = 0.1"],
        ["Sideslip β (rudder)", "kp = 4.5, ki = 1.5119"],
        ["Course χ", "kp = 1.7739, ki = 0.3573"],
        ["Pitch θ (elevator)", "kp = 4.5, kd = 0.2854"],
        ["Altitude h", "kp = 0.118, ki = 0.06"],
        ["Airspeed (throttle)", "kp = 2.0856, ki = 1.2213"],
      ]},
      { t: "img", src: "images/alaris/trajectory-3d.png", caption: "Full guidance + control on the 6DoF model: planned waypoints (red) vs flown path (blue)" },
      { t: "p", v: "The simulator integrates 13 states with RK4 at 1 ms (0.93 cm off a 0.25 ms reference after 5 s). It trims at 15 m/s and finds the expected modes (short period ζ = 0.63, phugoid ≈ 8 s, Dutch roll ζ = 0.39, a slow spiral). It also reproduces stall at 13° α and 9.25 m/s, and lands at −1.1 m/s sink. All the physics was written twice, in Matlab and independently in Python, and the two were compared sample by sample. Harpia already uses the simulator." },
      { t: "h", v: "Next steps" },
      { t: "p", v: "Assemble the PCB, calibrate the sensors and filters on it, and run reliability tests. Then the Hardware-in-the-Loop test: the GNCU runs the control code on simulator-generated sensor data, to check that discretisation, RTOS rates, quantisation and latency don't change the behaviour. Flight tests come after that. The pilot struggles to hold the aircraft steady enough for clean system-ID maneuvers, which is one more reason to have the autopilot." },
      { t: "credit", title: "Graduation thesis", lines: [
        "Aerospace Engineering, Universidade Federal do ABC (UFABC), August 2026",
        "Enzo Claro da Silva (embedded system), Gabriel Bohn Coleto Correia, Gabriel Estevan Pereira Santos",
        "Advisor: Prof. Dr. Diego Paolo Ferruzzo Correa",
        "Built for Harpia Aerodesign UFABC",
        { text: "Schematics and PCB: ", url: "https://github.com/EnCl4/Alaris", label: "github.com/EnCl4/Alaris" },
      ]},
    ],
  },
  {
    id: "alaris-board",
    title: "Board Explorer",
    icon: "🧩",
    tagline: "The PDN, DAPU, GNCU and CGU, the links between them, and the power budget",
    tech: ["Architecture", "STM32", "Power budget"],
    cover: null,
    size: { w: 640, h: 640 },
    body: [],
    component: BoardExplorer,
    parent: "Alaris",
  },
  {
    id: "alaris-signals",
    title: "Signal Chain",
    icon: "📡",
    tagline: "Pitot front-end, propeller RPM by FFT and barometer/IMU altitude fusion",
    tech: ["Analog front-end", "FFT", "Kalman filter"],
    cover: null,
    size: { w: 660, h: 660 },
    body: [],
    component: SignalChain,
    parent: "Alaris",
  },
  {
    id: "alaris-rtos",
    title: "RTOS Scheduler",
    icon: "⏲️",
    tagline: "FreeRTOS task timelines for the DAPU, GNCU and CGU, with measured rates",
    tech: ["FreeRTOS", "Preemptive scheduling"],
    cover: null,
    size: { w: 680, h: 660 },
    body: [],
    component: RTOSScheduler,
    parent: "Alaris",
  },
  {
    id: "alaris-failsafe",
    title: "Failsafe Panel",
    icon: "🛡️",
    tagline: "Power switch, state machine, health management and manual/auto logic you can break",
    tech: ["State machine", "Health management", "Watchdog"],
    cover: null,
    size: { w: 640, h: 660 },
    body: [],
    component: FailsafePanel,
    parent: "Alaris",
  },
  {
    id: "Harpia",
    title: "Harpia Aerodesign",
    icon: "🦅",
    tagline: "Avionics Manager, then Captain of UFABC's SAE Aerodesign team: two podiums and the team's first international competition (2022–2025)",
    tech: ["ESP32", "Telemetry", "Kalman filter", "Altium PCB", "Thermal modelling", "Team leadership", "Project management"],
    cover: "images/harpia/podium-2024.jpg",
    size: { w: 620, h: 620 },
    body: [
      { t: "h", v: "The team" },
      { t: "p", v: "Harpia Aerodesign UFABC designs, builds and flies an electric radio-controlled cargo aircraft for SAE Brasil Aerodesign. Teams score by how much payload the aircraft lifts, so every gram of aircraft is a gram of payload lost. Harpia has about 40 people from several areas during the year, and up to 60 near the end of the year, when new members join to train before others leave." },
      { t: "h", v: "The competition" },
      { t: "p", v: "SAE Aerodesign is a student aircraft design competition run by SAE. In one academic year, each team designs, builds and flies a radio-controlled aircraft. It's judged twice: on the engineering (a design report, drawings and a technical presentation) and in flight. Harpia competes in the Regular class, both in Brazil and in the United States." },
      { t: "p", v: "The Regular class is about payload. The aircraft that lifts the most weight within the rules gets the best flight score, but a payload you didn't predict also costs points: both competitions give a bonus for predicting the payload accurately." },
      { t: "table", head: ["", "SAE Brasil 2023", "SAE Brasil 2024", "SAE Aero Design West 2025"], rows: [
        ["Mission", "Carry as much payload as possible", "Carry as much payload as possible", "Carry as much payload as possible, on the widest wing possible"],
        ["Takeoff", "Clear a 0.7 m obstacle 55 m from the start of the run", "Same as 2023", "Airborne within 100 ft (30.5 m)"],
        ["Landing", "Stop inside the marked runway (bonus)", "Same as 2023", "Touch down and stop within 400 ft (122 m)"],
        ["Power", "One motor: glow, or electric up to 700 W (50-point bonus for flying electric)", "One electric motor, 680 W", "One electric motor, 750 W power limiter, 6S LiPo"],
        ["Size", "Span + height ≤ 2.9 m, height ≤ 0.6 m", "Span ≤ 2.5 m, height ≤ 0.6 m", "Span 120–180 in (3.05–4.57 m); parts ≤ 48 in long for transport"],
        ["Weight", "≤ 20 kg loaded", "≤ 20 kg loaded", "≤ 55 lb (24.9 kg) loaded"],
        ["Banned", "Gyros and autopilots; lead", "Gyros and autopilots; lead", "Gyros and stability aids; carbon or glass fibre (even duct tape)"],
        ["Flight score", "12.5 points per kg of payload, scaled by how well the empty weight was predicted and by the report grade; bonuses for payload prediction, landing, unloading in under 2 min and reliability", "Same as 2023", "Payload (lb) ÷ 2 plus a payload-prediction bonus, over the best three flights, plus a wingspan score; cargo must be unloaded within 1 min"],
        ["Design score", "Design report, drawings and technical presentation", "Same as 2023", "Design report (50 pts) and technical presentation (50 pts)"],
      ]},
      { t: "p", v: "2023 was the last year a Regular class aircraft could still fly a glow engine in Brazil. From 2024 the class was electric only." },
      { t: "h", v: "The challenge" },
      { t: "list", items: [
        "Power is capped (700 W in 2023, 680 W in 2024, 750 W at West), so payload has to come from efficiency, not from a bigger motor.",
        "Short field: the fully loaded aircraft has to clear a 0.7 m obstacle at 55 m in Brazil, and be airborne within 30.5 m at West.",
        "Prediction counts: both competitions reward predicting the payload, and Brazil also the empty weight. The design has to be right on paper before it flies, not just strong.",
        "Two rulebooks in one season: West wanted a much bigger wing (at least 3.05 m, against Brazil's 2.5 m limit), banned carbon and glass fibre, and required an aircraft that comes apart into pieces no longer than 48 in. The 2025 aircraft was designed to US rules, in imperial units, and had to be taken to the United States.",
        "One year, a changing team: a whole aircraft programme fits into one academic year, and every year some members leave and new ones join to train.",
      ]},
      { t: "p", v: "I was on the team for 2 years and 8 months, first in avionics and then as captain." },
      { t: "img", src: "images/harpia/team-2024.jpg", caption: "Part of the team at the 2024 competition, with the Projeto Zé Carioca banner" },
      { t: "role", org: "Captain", title: "2024 project and the 2025 international project", when: "Nov 2023 – Apr 2025" },
      { t: "role", org: "Avionics Manager", title: "Technical lead for embedded systems", when: "Nov 2022 – Jan 2024" },
      { t: "role", org: "Avionics Member", when: "Sep 2022 – Nov 2022" },
      { t: "open", id: "harpia-timeline", label: "See it all in Team Timeline" },
      { t: "h", v: "Avionics" },
      { t: "p", v: "The avionics team is responsible for sizing the whole electrical system, collecting data and analysing telemetry. As manager I ran the team (people and schedule) and was the technical lead for the embedded systems." },
      { t: "img", src: "images/power-controller/aircraft.jpg", caption: "Harpia's 2023 competition aircraft, the year of the team's first podium" },
      { t: "h", v: "Telemetry system" },
      { t: "p", v: "An ESP32 connected to the sensors recorded attitude, accelerations, airspeed, altitude and GPS to an SD card during flights. After landing, the logs were analysed in Python, Excel and Power BI." },
      { t: "p", v: "Attitude came from a Kalman filter that fused the accelerometers, gyros and magnetometer. Each sensor alone is wrong in its own way: the gyro drifts, the accelerometer is fooled by turns, and the magnetometer only gives heading. Fused, they give an estimate that is both smooth and stable." },
      { t: "p", v: "I also did a lot of work on the firmware to cut its computational cost, so the same ESP32 could sample faster." },
      { t: "open", id: "harpia-attitude", label: "Fly coordinated turns in Attitude Fusion" },
      { t: "h", v: "Two PCBs" },
      { t: "p", v: "I designed two boards in Altium Designer, and the team manufactured them:" },
      { t: "list", items: [
        "Telemetry board: the ESP32 and its sensors, built to fly in the aircraft.",
        "Motor test bench board: reads RPM, thrust, torque, current and voltage from the motor on the bench, and drives the motor at the same time, so a propulsion set can be characterised with one test.",
      ]},
      { t: "h", v: "Cable sizing" },
      { t: "p", v: "To size the power cables, I modelled the cable temperature. The Joule heat leaves the cable by convection, with the surrounding air as the heat sink. That gives the thinnest (lightest) cable that still stays safely below its insulation limit at the propulsion current." },
      { t: "open", id: "harpia-cables", label: "Size a cable in Cable Sizing" },
      { t: "p", v: "Control and thermal systems were also part of the area. One of my team members researched a PID controller for the oven the team uses to cure composite plates, to follow the cure temperature profile more closely." },
      { t: "h", v: "Teaching" },
      { t: "p", v: "I trained 6 new members, in person and with recorded videos they can use in the future. The classes covered control theory, C++, GitHub, logic systems, circuits and data analysis." },
      { t: "h", v: "Captain" },
      { t: "p", v: "As captain I set the direction of the 2024 project, Projeto Zé Carioca, and led a multidisciplinary team. The job covered the technical side and everything around it:" },
      { t: "list", items: [
        "Workshop layout: re-organised the room to cut how much people walk while building the aircraft.",
        "Sponsors: brought in large sponsors for the project.",
        "Space: negotiated a bigger room to build the aircraft in. It was granted, although the move didn't happen that year.",
        "Finances: ran the project's finances and bought the materials.",
        "People: handled conflicts in a team of 40 to 60 people.",
        "Outreach: presented the project at the CREA project development event and took 2nd place.",
      ]},
      { t: "img", src: "images/harpia/assembly-captain.jpg", caption: "Getting aircraft 04 ready at SAE Brasil Aerodesign 2024 (I'm in the CAPITÃO 04 shirt)" },
      { t: "img", src: "images/harpia/badge.jpg", caption: "Competition badge: Regular class, team 4, Capitão / Leader" },
      { t: "img", src: "images/harpia/crowd.jpg", caption: "With the team and the crowd at the flight line fence" },
      { t: "h", v: "Results" },
      { t: "table", head: ["Year", "Competition", "Result"], rows: [
        ["2023", "SAE Brasil Aerodesign", "Podium, the first in the team's history (I was Avionics Manager)"],
        ["2024", "SAE Brasil Aerodesign (Regular)", "Podium again, and an invitation to compete abroad (I was Captain)"],
        ["2025", "SAE Aero Design West (USA)", "7th overall in the team's first international competition (I was Captain)"],
      ]},
      { t: "img", src: "images/harpia/trophy-2024.jpg", caption: "Receiving the trophy at SAE Brasil Aerodesign 2024" },
      { t: "img", src: "images/harpia/wing.jpg", caption: "Carrying a wing out to the flight line" },
      { t: "img", src: "images/harpia/aircraft.jpg", caption: "With one of the team's aircraft on the flight line" },
      { t: "h", v: "SAE Aero Design West 2025" },
      { t: "p", v: "The 2024 podium earned Harpia an invitation to SAE Aero Design West in the United States, the team's first international competition. I was captain for this project too. We flew as team 44 and finished 7th overall." },
      { t: "img", src: "images/harpia/west-flight.jpg", caption: "Aircraft 044 in flight at SAE Aero Design West 2025" },
      { t: "img", src: "images/harpia/west-team.jpg", caption: "The Harpia team at SAE Aero Design West 2025" },
      { t: "img", src: "images/harpia/west-transmitter.jpg", caption: "With the radio transmitter under the team tent" },
      { t: "img", src: "images/harpia/west-runway.jpg", caption: "With the aircraft on the runway" },
      { t: "img", src: "images/harpia/west-prep.jpg", caption: "Last checks on aircraft 044 on the runway before a flight" },
      { t: "img", src: "images/harpia/west-pits.jpg", caption: "Working on the aircraft under the team tent (I'm in the Captain 44 shirt)" },
      { t: "img", src: "images/harpia/west-flightline.jpg", caption: "On the flight line with the aircraft" },
      { t: "img", src: "images/harpia/west-flag.jpg", caption: "Brazil's flag on the field" },
      { t: "img", src: "images/harpia/west-all-teams.jpg", caption: "All the teams together on the field" },
      { t: "img", src: "images/harpia/west-team-aircraft.jpg", caption: "Part of the team with the aircraft's wings and fuselage (I'm front left)" },
      { t: "img", src: "images/harpia/west-2025.jpg", caption: "Under the team tent" },
      { t: "p", v: "The aircraft's characteristics aren't shown here: it's a competition, and they belong to the team." },
      { t: "h", v: "After the team" },
      { t: "p", v: "I left at the end of the international competition. My research kept building things for Harpia: the IGNIS power controller (2024–2025) keeps the motor at the competition power cap, and Project Alaris (my 2026 graduation thesis) is a guidance, navigation and control system for flying in ground effect." },
      { t: "open", id: "PowerController", label: "Open Power Controller" },
      { t: "open", id: "Alaris", label: "Open Project Alaris" },
      { t: "img", src: "images/harpia/runway.jpg", caption: "How it felt after the 2024 competition" },
    ],
  },
  {
    id: "harpia-timeline",
    title: "Team Timeline",
    icon: "🏆",
    tagline: "Roles, podiums and the first international competition, 2022–2025",
    tech: ["Leadership", "Timeline"],
    cover: null,
    size: { w: 640, h: 600 },
    body: [],
    component: TeamTimeline,
    parent: "Harpia",
  },
  {
    id: "harpia-attitude",
    title: "Attitude Fusion",
    icon: "🧭",
    tagline: "Gyro, accelerometer and magnetometer fused by a Kalman filter through coordinated turns",
    tech: ["Kalman filter", "IMU", "Sensor fusion"],
    cover: null,
    size: { w: 660, h: 660 },
    body: [],
    component: AttitudeFusion,
    parent: "Harpia",
  },
  {
    id: "harpia-cables",
    title: "Cable Sizing",
    icon: "🔌",
    tagline: "Steady-state cable temperature from Joule heating and convection, vs mass and voltage drop",
    tech: ["Heat transfer", "Electrical sizing"],
    cover: null,
    size: { w: 640, h: 660 },
    body: [],
    component: CableSizing,
    parent: "Harpia",
  },
  {
    id: "about",
    title: "About Me",
    icon: "👤",
    tagline: "Aerospace engineer from UFABC, intern at Boeing (CCS / IMA), AI systems, embedded systems & avionics",
    tech: ["AI systems", "Embedded systems", "Avionics", "Control", "PCB design"],
    cover: "images/harpia/podium-2024.jpg",
    size: { w: 580, h: 600 },
    body: [
      { t: "h", v: "Hi, I'm Enzo Claro" },
      { t: "p", v: "I'm an aerospace engineer from the Universidade Federal do ABC (UFABC), currently an intern at Boeing. I work on two things: AI systems that support systems engineering, and embedded avionics (sensors, PCBs, real-time firmware and the control loops that run on them)." },
      { t: "h", v: "Experience" },
      { t: "role", org: "Boeing", title: "Intern, Common Core System (CCS) / Integrated Modular Avionics (IMA)", when: "Mar–Dec 2026" },
      { t: "list", items: [
        "Develop AI systems that help engineers in the verification process.",
        "Build other AI applications for my team.",
        "Won the AI for Systems Engineering hackathon with a multi-agent architecture where the agents are organized as a hierarchy, modeled on a social pyramid.",
      ]},
      { t: "role", org: "Harpia Aerodesign UFABC", title: "Captain (Nov 2023–Apr 2025) · Avionics Manager (Nov 2022–Jan 2024)", when: "Sep 2022–Apr 2025" },
      { t: "list", items: [
        "As captain, led a team of 40–60 people to a podium at SAE Brasil Aerodesign 2024 and 7th overall at SAE Aero Design West 2025, the team's first international competition.",
        "As Avionics Manager, built the telemetry system (ESP32, Kalman attitude estimation), designed two PCBs in Altium and trained 6 new members. The team reached its first podium in 2023.",
        "After leaving, built the IGNIS power controller and the Project Alaris avionics for the team's aircraft.",
      ]},
      { t: "img", src: "images/about/enzo-west.jpg", caption: "At SAE Aero Design West 2025, as Harpia's captain" },
      { t: "h", v: "Education" },
      { t: "role", org: "Universidade Federal do ABC (UFABC)", title: "Aerospace Engineering" },
      { t: "list", items: [
        "Graduation thesis (August 2026): Project Alaris, a guidance, navigation and control system for an aircraft that flies in ground effect. My part was the embedded system.",
        "Scientific initiation (IC) research, 2024–2025: the IGNIS power controller.",
      ]},
      { t: "h", v: "Projects" },
      { t: "p", v: "Each project describes the problem, the design decisions, the test results and what is still open." },
      { t: "table", head: ["Project", "What it is"], rows: [
        ["Harpia Aerodesign", "Avionics Manager, then Captain of UFABC's SAE Aerodesign team: telemetry, PCBs, two podiums and an international competition."],
        ["Power Controller", "An ESP32 PID controller that keeps a UAV's motor at the competition power cap, from system identification to a custom PCB and wind-tunnel tests."],
        ["Project Alaris", "Distributed avionics (STM32 + ESP32-C3, FreeRTOS, federated EKFs) for an RC aircraft that flies in ground effect."],
        ["F1 Data Center", "A lossless telemetry recorder and lap-analysis tool for F1 23, written in Python and TypeScript."],
        ["F1 Steering Wheel", "A home-built sim racing set: a removable wheel with its own screen, a wheelbase and pedals. The electronics work on the bench (STM32 + ESP32, radio link, USB); the parts are designed, not printed yet."],
      ]},
      { t: "open", id: "Harpia", label: "Open Harpia Aerodesign" },
      { t: "open", id: "PowerController", label: "Open Power Controller" },
      { t: "open", id: "Alaris", label: "Open Project Alaris" },
      { t: "open", id: "F1-DataCenter", label: "Open F1 Data Center" },
      { t: "open", id: "F1-SteeringWheel", label: "Open F1 Steering Wheel" },
      { t: "h", v: "Skills" },
      { t: "list", items: [
        "AI systems: multi-agent architectures and AI tools for systems engineering and verification.",
        "Embedded firmware: ESP32 and STM32, FreeRTOS, DMA, SPI / UART / I²C, USB devices, ESP-NOW radio links, sensor bring-up.",
        "Hardware: sensor front-ends, power budgets, schematics and PCBs in KiCad, bench debugging.",
        "Mechanical design: 3D modelling in Blender and CadQuery, parts for 3D printing, finite element analysis in Femap / Nastran.",
        "Control and estimation: PID tuning, system identification, Kalman and extended Kalman filters, MATLAB / Simulink.",
        "Safety: FMEA, fault-tree analysis, state machines and health management.",
        "Leadership: captain of a 40–60 person team, finances and purchasing, sponsors, teaching new members.",
        "Software and data: Python, TypeScript / React, binary parsers, Parquet + DuckDB, testing against real data.",
      ]},
      { t: "open", id: "skills", label: "See where each skill was used in Skills Map" },
      { t: "h", v: "Other interests" },
      { t: "p", v: "Sim racing. The F1 Data Center and F1 Steering Wheel projects came from it, and they work together: the telemetry one records is what the wheel shows on its screen." },
      { t: "h", v: "Get in touch" },
      { t: "p", v: "Open to roles and collaborations in AI systems, embedded systems, avionics and aerospace engineering." },
      { t: "links", items: [
        { icon: "mail", label: "Email", url: "mailto:enzoclaro2003@gmail.com" },
        { icon: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/enzo-claro/" },
        { icon: "github", label: "GitHub", url: "https://github.com/EnCl4" },
        { icon: "instagram", label: "Instagram", url: "https://www.instagram.com/en_cl3/" },
      ]},
      { t: "h", v: "Using this site" },
      { t: "p", v: "Double-click an icon (or tap it) to open a project. Folders hold a project and its interactive apps. Click a project's main photo to set it as the wallpaper." },
      { t: "credit", title: "Music", lines: [
        "Track: Everyone Has a Story",
        { text: "Music by ", url: "https://www.fiftysounds.com", label: "https://www.fiftysounds.com" },
      ]},
    ],
  },
  {
    id: "skills",
    title: "Skills Map",
    icon: "🧰",
    tagline: "Every skill I list, and the project where you can check it",
    tech: ["Interactive", "Evidence-linked"],
    cover: null,
    size: { w: 620, h: 600 },
    body: [],
    component: SkillsMap,
  },
];

/* ---------------------- PROJECT GROUPING -------------------------
   An app with `parent: "<project id>"` belongs to that project. It:
   - shows "App — Project" in its title bar and taskbar button
   - gets a "Part of: <project>" tag and a badge with the project's icon
   - moves off the desktop into a folder named after the project
     (the folder holds the project article + all its apps)
   - shows in a Start menu submenu for the project
------------------------------------------------------------------ */
const FOLDER_PREFIX = "folder:";
const findProject = (id) => PROJECTS.find((p) => p.id === id);
const childrenOf = (id) => PROJECTS.filter((p) => p.parent === id);
const fullTitle = (p) => (p.parent && findProject(p.parent) ? `${p.title} — ${findProject(p.parent).title}` : p.title);
const badgeOf = (p) => p.badge || (p.parent && findProject(p.parent) ? findProject(p.parent).icon : null);

const FOLDERS = PROJECTS.filter((p) => !p.parent && childrenOf(p.id).length > 0).map((p) => {
  const items = [p, ...childrenOf(p.id)];
  return {
    id: FOLDER_PREFIX + p.id,
    folderOf: p.id,
    title: p.title,
    icon: "📁",
    badge: p.icon,
    tagline: `C:\\Projects\\${p.title}\\`,
    tech: [],
    cover: null,
    body: [],
    size: { w: 460, h: 250 },
    items,
    component: function FolderWindow(props) {
      return <FolderView items={items} {...props} />;
    },
  };
});
// what sits on the desktop / top level of the Start menu
const DESKTOP_ITEMS = PROJECTS.filter((p) => !p.parent).map((p) => FOLDERS.find((f) => f.folderOf === p.id) || p);
const getItem = (id) => findProject(id) || FOLDERS.find((f) => f.id === id);

/* ------------------------- STYLE HELPERS ------------------------- */
const bevel = {
  raisedOuter: {
    boxShadow:
      "inset -1px -1px 0 #0a0a0a, inset 1px 1px 0 #fff, inset -2px -2px 0 #808080, inset 2px 2px 0 #dfdfdf",
  },
  sunkenOuter: {
    boxShadow:
      "inset 1px 1px 0 #0a0a0a, inset -1px -1px 0 #fff, inset 2px 2px 0 #808080, inset -2px -2px 0 #dfdfdf",
  },
  buttonFlat: {
    boxShadow:
      "inset -1px -1px 0 #0a0a0a, inset 1px 1px 0 #fff, inset -2px -2px 0 #808080, inset 2px 2px 0 #dfdfdf",
  },
};

/* ============================ AUDIO ================================
   Click/open/close SFX are still synthesized with the Web Audio API
   (no files needed for those). Background music is a real audio file
   in public/Audio/ (change MUSIC_TRACK_SRC below to swap tracks). One
   slider controls both, same as a single Windows volume control.
   Music credit is shown in the "About Me" window.
==================================================================== */
const MUSIC_TRACK_SRC = "Audio/everyone-has-a-story.mp3";
// Wallpaper the desktop opens with (null = classic teal)
const DEFAULT_WALLPAPER = "images/harpia/wallpaper-flight.jpg"; // aircraft 044, SAE Aero Design West 2025
const DEFAULT_VOLUME = 0.2; // 20% when the page opens
// App sounds (click/hover/open/close...) are multiplied by this on top of
// the slider, so they can be louder without changing the music level.
// A limiter after it prevents distortion at high slider values.
const SFX_BOOST = 3;

function useAudioEngine() {
  const state = useRef({ ctx: null, master: null });
  const audioElRef = useRef(null);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(false); // music starts off; tick "Music" in the tray to play it

  const ensure = useCallback(() => {
    let s = state.current;
    if (s.ctx) {
      if (s.ctx.state === "suspended") s.ctx.resume();
      return s;
    }
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = muted ? 0 : volume * SFX_BOOST;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;
    master.connect(limiter).connect(ctx.destination);
    s = { ctx, master };
    state.current = s;
    return s;
  }, [muted, volume]);

  // keep SFX master gain in sync with UI
  useEffect(() => {
    const s = state.current;
    if (s.master) s.master.gain.setTargetAtTime(muted ? 0 : volume * SFX_BOOST, s.ctx.currentTime, 0.05);
  }, [volume, muted]);

  const tone = useCallback((freqs, dur, type, peak, delay = 0) => {
    const s = ensure();
    const { ctx, master } = s;
    const t0 = ctx.currentTime + delay;
    (Array.isArray(freqs) ? freqs : [freqs]).forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    });
  }, [ensure]);

  const sfx = {
    click: () => tone(620, 0.05, "square", 0.05),
    // hover + open are boosted so they're clearly audible at the 20% default volume
    hover: () => tone(950, 0.06, "sine", 0.25),
    open: () => { tone(420, 0.1, "triangle", 0.25); tone(700, 0.11, "triangle", 0.2, 0.05); },
    close: () => { tone(500, 0.08, "triangle", 0.08); tone(280, 0.1, "triangle", 0.07, 0.05); },
    minimize: () => tone(300, 0.07, "sine", 0.07),
    maximize: () => tone([500, 640], 0.08, "sine", 0.06),
    start: () => { tone(500, 0.06, "triangle", 0.07); tone(760, 0.08, "triangle", 0.06, 0.06); },
  };

  // --- background music track (real mp3 file) ---
  useEffect(() => {
    const audio = new Audio(MUSIC_TRACK_SRC);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = muted ? 0 : volume;
    audioElRef.current = audio;
    return () => {
      audio.pause();
      audioElRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keep music volume in sync with the same slider used for SFX
  useEffect(() => {
    const audio = audioElRef.current;
    if (audio) audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // play/pause the music track when the checkbox is toggled
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;
    if (musicOn) audio.play().catch(() => {}); // rejected until a user gesture happens — fine, we retry below
    else audio.pause();
  }, [musicOn]);

  // first-ever user gesture unlocks both the SFX context and the music track
  useEffect(() => {
    const unlock = () => {
      ensure();
      const audio = audioElRef.current;
      if (audio && musicOn) audio.play().catch(() => {});
      window.removeEventListener("pointerdown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, [ensure, musicOn]);

  return { sfx, volume, setVolume, muted, setMuted, musicOn, setMusicOn };
}

const CONTACT_ICONS = { mail: Mail, linkedin: Linkedin, github: Github, instagram: Instagram };

/* --------------------------- CONTENT ------------------------------- */
function MiniBody({ blocks, sfx, onOpen }) {
  return (
    <div style={{ fontSize: 13, lineHeight: 1.5, color: "#000" }}>
      {blocks.map((b, i) => {
        if (b.t === "list")
          return (
            <ul key={i} style={{ margin: "0 0 10px", paddingLeft: 20 }}>
              {b.items.map((it, j) => <li key={j} style={{ marginBottom: 4 }}>{it}</li>)}
            </ul>
          );
        if (b.t === "table")
          return (
            <div key={i} style={{ overflowX: "auto", margin: "6px 0 12px", ...bevel.sunkenOuter, padding: 2 }}>
              <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 12 }}>
                {b.head && (
                  <thead>
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} style={{ textAlign: "left", padding: "3px 6px", background: "#c0c0c0", ...bevel.buttonFlat }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {b.rows.map((r, j) => (
                    <tr key={j} style={{ background: j % 2 ? "#f3f3f3" : "#fff" }}>
                      {r.map((c, k) => (
                        <td key={k} style={{ padding: "3px 6px", verticalAlign: "top", fontWeight: k === 0 ? 700 : 400, whiteSpace: k === 0 ? "nowrap" : "normal" }}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        if (b.t === "open")
          return (
            <button
              key={i}
              onClick={() => onOpen && onOpen(b.id)}
              onMouseEnter={() => sfx && sfx.hover()}
              style={{ display: "flex", alignItems: "center", gap: 6, margin: "4px 0 12px", padding: "5px 10px", fontSize: 12, background: "#c0c0c0", cursor: "pointer", border: "none", fontFamily: "inherit", ...bevel.buttonFlat }}
            >
              <span>{(PROJECTS.find((p) => p.id === b.id) || {}).icon}</span>
              {b.label} ▸
            </button>
          );
        if (b.t === "role")
          return (
            <div key={i} style={{ margin: "8px 0 4px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700 }}>{b.org}</span>
                {b.when && <span style={{ fontSize: 12, color: "#555" }}>{b.when}</span>}
              </div>
              {b.title && <div style={{ fontSize: 12, fontStyle: "italic", color: "#333" }}>{b.title}</div>}
            </div>
          );
        if (b.t === "h")
          return (
            <h3 key={i} style={{ fontSize: 14, fontWeight: 700, margin: "14px 0 6px", color: "#000080" }}>
              {b.v}
            </h3>
          );
        if (b.t === "img")
          return (
            <figure key={i} style={{ margin: "10px 0" }}>
              <img src={b.src} alt={b.caption || ""} style={{ width: "100%", display: "block", ...bevel.sunkenOuter }} />
              {b.caption && (
                <figcaption style={{ fontSize: 11, color: "#555", marginTop: 4 }}>{b.caption}</figcaption>
              )}
            </figure>
          );
        if (b.t === "video" && b.src)
          return (
            <figure key={i} style={{ margin: "10px 0" }}>
              <video src={b.src} controls muted loop playsInline preload="metadata" aria-label={b.caption} style={{ width: "100%", display: "block", background: "#000", ...bevel.sunkenOuter }} />
              {b.caption && <figcaption style={{ fontSize: 11, color: "#555", marginTop: 4 }}>{b.caption}</figcaption>}
            </figure>
          );
        if (b.t === "video") {
          const v = youtubeEmbed(b.url);
          return (
            <figure key={i} style={{ margin: "10px 0" }}>
              {v ? (
                <div style={{ position: "relative", width: v.vertical ? "min(100%, 320px)" : "100%", margin: "0 auto", aspectRatio: v.vertical ? "9 / 16" : "16 / 9", background: "#000", ...bevel.sunkenOuter }}>
                  <iframe
                    src={v.src}
                    title={b.caption || "Video"}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    style={{ position: "absolute", inset: 2, width: "calc(100% - 4px)", height: "calc(100% - 4px)", border: 0 }}
                  />
                </div>
              ) : (
                <a href={b.url} target="_blank" rel="noopener noreferrer" style={{ color: "#000080" }}>{b.url}</a>
              )}
              {b.caption && <figcaption style={{ fontSize: 11, color: "#555", marginTop: 4 }}>{b.caption}</figcaption>}
            </figure>
          );
        }
        if (b.t === "credit")
          return (
            <div key={i} style={{ fontSize: 11, color: "#555", margin: "16px 0 4px", paddingTop: 8, borderTop: "1px solid #808080" }}>
              {b.title && <div style={{ fontWeight: 700, color: "#000", marginBottom: 2 }}>{b.title}</div>}
              {b.lines.map((line, j) =>
                typeof line === "string" ? (
                  <div key={j}>{line}</div>
                ) : (
                  <div key={j}>
                    {line.text}
                    <a href={line.url} target="_blank" rel="noopener noreferrer" style={{ color: "#000080" }}>
                      {line.label || line.url}
                    </a>
                  </div>
                )
              )}
            </div>
          );
        if (b.t === "links")
          return (
            <div key={i} style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "6px 0 12px" }}>
              {b.items.map((item) => {
                const Icon = CONTACT_ICONS[item.icon] || Mail;
                return (
                  <a
                    key={item.label}
                    href={item.url}
                    target={item.url.startsWith("mailto:") ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    onClick={() => sfx && sfx.click()}
                    onMouseEnter={() => sfx && sfx.hover()}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 10px",
                      fontSize: 12,
                      color: "#000",
                      textDecoration: "none",
                      background: "#c0c0c0",
                      cursor: "pointer",
                      ...bevel.buttonFlat,
                    }}
                  >
                    <Icon size={14} />
                    {item.label}
                  </a>
                );
              })}
            </div>
          );
        return (
          <p key={i} style={{ margin: "0 0 10px" }}>
            {b.v}
          </p>
        );
      })}
    </div>
  );
}

/* ------------------------ GROUPING VISUALS ------------------------ */
// Emoji icon with an optional small badge (the parent project's icon)
// in the bottom-right corner, like the shortcut arrow on Windows icons.
function IconGlyph({ icon, badge, size = 30 }) {
  return (
    <span style={{ position: "relative", display: "inline-block", fontSize: size, lineHeight: 1 }}>
      {icon}
      {badge && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            right: -size * 0.3,
            bottom: -size * 0.12,
            fontSize: size * 0.42,
            lineHeight: 1,
            padding: 1,
            background: "#c0c0c0",
            ...bevel.buttonFlat,
          }}
        >
          {badge}
        </span>
      )}
    </span>
  );
}

function PartOfTag({ parent, onOpen, sfx }) {
  return (
    <button
      onClick={() => { sfx.click(); onOpen(parent.id); }}
      onMouseEnter={() => sfx.hover()}
      title={`Open the ${parent.title} project`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        margin: "0 0 8px",
        padding: "2px 8px",
        fontSize: 11,
        fontFamily: "inherit",
        color: "#000",
        background: "#ffffe1",
        border: "1px solid #808080",
        cursor: "pointer",
      }}
    >
      📁 Part of: <b>{parent.icon} {parent.title}</b> ▸
    </button>
  );
}

// Explorer-style window listing a project's article + apps.
function FolderView({ items, sfx, onOpen }) {
  const [selected, setSelected] = useState(null);
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 4 }}>
        {items.map((p) => (
          <button
            key={p.id}
            onClick={() => { setSelected(p.id); onOpen(p.id); }}
            onMouseEnter={() => sfx.hover()}
            title={p.tagline}
            style={{
              width: 96,
              padding: "8px 4px 6px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              background: "none",
              border: selected === p.id ? "1px dotted #000080" : "1px solid transparent",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <IconGlyph icon={p.icon} badge={badgeOf(p)} size={30} />
            <span style={{ fontSize: 11, lineHeight: 1.2, color: selected === p.id ? "#fff" : "#000", background: selected === p.id ? "#000080" : "none", padding: "0 2px" }}>
              {p.parent ? p.title : `${p.title} (article)`}
            </span>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 10, padding: "2px 6px", fontSize: 11, color: "#333", ...bevel.sunkenOuter }}>
        {items.length} object(s)
      </div>
    </div>
  );
}

/* ---------------------------- WINDOW ------------------------------ */
function Win95Window({ win, project, isMobile, isActive, onFocus, onClose, onMinimize, onToggleMaximize, onDrag, onResize, onSetWallpaper, onOpenProject, sfx }) {
  const dragRef = useRef({ dragging: false, offX: 0, offY: 0 });
  const resizeRef = useRef({ resizing: false, startX: 0, startY: 0, startW: 0, startH: 0 });

  const MIN_W = 300;
  const MIN_H = 220;

  const startDrag = (e) => {
    if (isMobile || win.maximized) return;
    onFocus();
    dragRef.current.dragging = true;
    dragRef.current.offX = e.clientX - win.x;
    dragRef.current.offY = e.clientY - win.y;
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", stopDrag);
  };
  const onMouseMove = useCallback(
    (e) => {
      if (!dragRef.current.dragging) return;
      onDrag(Math.max(0, e.clientX - dragRef.current.offX), Math.max(0, e.clientY - dragRef.current.offY));
    },
    [onDrag]
  );
  const stopDrag = () => {
    dragRef.current.dragging = false;
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", stopDrag);
  };

  // desktop-only free resize, dragged from the bottom-right corner
  const startResize = (e) => {
    if (isMobile || win.maximized) return;
    e.stopPropagation();
    onFocus();
    resizeRef.current = { resizing: true, startX: e.clientX, startY: e.clientY, startW: win.w, startH: win.h };
    document.addEventListener("mousemove", onResizeMove);
    document.addEventListener("mouseup", stopResize);
  };
  const onResizeMove = useCallback(
    (e) => {
      if (!resizeRef.current.resizing) return;
      const { startX, startY, startW, startH } = resizeRef.current;
      const newW = Math.max(MIN_W, startW + (e.clientX - startX));
      const newH = Math.max(MIN_H, startH + (e.clientY - startY));
      onResize(newW, newH);
    },
    [onResize]
  );
  const stopResize = () => {
    resizeRef.current.resizing = false;
    document.removeEventListener("mousemove", onResizeMove);
    document.removeEventListener("mouseup", stopResize);
  };

  const fullscreen = isMobile || win.maximized;
  const style = fullscreen
    ? { position: "absolute", inset: 0, width: "100%", height: "100%" }
    : { position: "absolute", left: win.x, top: win.y, width: win.w, height: win.h };

  return (
    <div
      style={{ ...style, background: "#c0c0c0", display: win.minimized ? "none" : "flex", flexDirection: "column", zIndex: win.z, ...bevel.raisedOuter }}
      onMouseDown={onFocus}
    >
      <div
        onMouseDown={startDrag}
        style={{
          height: 26,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 4px 0 6px",
          background: isActive ? "linear-gradient(90deg, #000080, #1084d0)" : "linear-gradient(90deg, #7b7b7b, #a4a4a4)",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          cursor: isMobile || win.maximized ? "default" : "grab",
          userSelect: "none",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
          <span>{project.icon}</span>
          {fullTitle(project)}
        </span>
        <span style={{ display: "flex", gap: 3 }}>
          {isMobile ? (
            <button aria-label="Close" onClick={(e) => { e.stopPropagation(); sfx.close(); onClose(); }} style={titleBtnStyle}>
              <X size={13} strokeWidth={3} />
            </button>
          ) : (
            <>
              <button aria-label="Minimize" onClick={(e) => { e.stopPropagation(); sfx.minimize(); onMinimize(); }} style={titleBtnStyle}>
                <Minus size={13} strokeWidth={3} />
              </button>
              <button aria-label="Maximize" onClick={(e) => { e.stopPropagation(); sfx.maximize(); onToggleMaximize(); }} style={titleBtnStyle}>
                <Square size={11} strokeWidth={3} />
              </button>
              <button aria-label="Close" onClick={(e) => { e.stopPropagation(); sfx.close(); onClose(); }} style={{ ...titleBtnStyle, background: "#c0c0c0" }}>
                <X size={13} strokeWidth={3} />
              </button>
            </>
          )}
        </span>
      </div>

      <div style={{ flex: 1, margin: 4, padding: 12, background: "#fff", overflowY: "auto", ...bevel.sunkenOuter }}>
        {project.parent && findProject(project.parent) && (
          <PartOfTag parent={findProject(project.parent)} onOpen={onOpenProject} sfx={sfx} />
        )}
        <div style={{ fontSize: 11, color: "#555", marginBottom: 8 }}>{project.tagline}</div>

        {project.cover && (
          <div style={{ marginBottom: 10 }}>
            <img
              src={project.cover}
              alt={project.title}
              title="Click to set as desktop wallpaper"
              onClick={() => { sfx.click(); onSetWallpaper(project.cover); }}
              style={{ width: "100%", display: "block", cursor: "pointer", ...bevel.sunkenOuter }}
            />
            <div style={{ fontSize: 10, color: "#777", marginTop: 3 }}>Click the photo to set it as your wallpaper</div>
          </div>
        )}

        {project.tech.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {project.tech.map((t) => (
              <span key={t} style={{ fontSize: 11, padding: "2px 7px", background: "#c0c0c0", ...bevel.buttonFlat }}>
                {t}
              </span>
            ))}
          </div>
        )}
        {childrenOf(project.id).length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, margin: "0 0 10px", padding: "6px 8px", background: "#f0f0f0", ...bevel.sunkenOuter }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#000080", marginRight: 2 }}>Apps in this project:</span>
            {childrenOf(project.id).map((c) => (
              <button
                key={c.id}
                onClick={() => onOpenProject(c.id)}
                onMouseEnter={() => sfx.hover()}
                style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, padding: "3px 8px", background: "#c0c0c0", border: "none", cursor: "pointer", fontFamily: "inherit", ...bevel.buttonFlat }}
              >
                <span>{c.icon}</span>
                {c.title}
              </button>
            ))}
          </div>
        )}
        <MiniBody blocks={project.body} sfx={sfx} onOpen={onOpenProject} />
        {project.component && <project.component sfx={sfx} onOpen={onOpenProject} />}
      </div>

      {!isMobile && !win.maximized && (
        <div
          onMouseDown={startResize}
          title="Drag to resize"
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            width: 16,
            height: 16,
            cursor: "nwse-resize",
            backgroundImage:
              "repeating-linear-gradient(135deg, #808080 0 2px, transparent 2px 4px)",
            backgroundPosition: "bottom right",
            backgroundSize: "8px 8px",
            backgroundRepeat: "no-repeat",
          }}
        />
      )}
    </div>
  );
}

const titleBtnStyle = {
  width: 20,
  height: 18,
  background: "#c0c0c0",
  color: "#000",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "inset -1px -1px 0 #0a0a0a, inset 1px 1px 0 #fff, inset -2px -2px 0 #808080, inset 2px 2px 0 #dfdfdf",
  cursor: "pointer",
};

/* ------------------------- VOLUME TRAY ------------------------------ */
function VolumeTray({ volume, setVolume, muted, setMuted, musicOn, setMusicOn, sfx }) {
  const [open, setOpen] = useState(false);
  const Icon = muted || volume === 0 ? VolumeX : Volume2;

  return (
    <div style={{ position: "relative" }} onMouseDown={(e) => e.stopPropagation()}>
      <button
        aria-label="Volume"
        onClick={() => { sfx.click(); setOpen((o) => !o); }}
        style={{ ...titleBtnStyle, width: 26, height: 24, padding: 0 }}
      >
        <Icon size={14} />
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            bottom: 30,
            right: 0,
            width: 150,
            background: "#c0c0c0",
            padding: 10,
            zIndex: 20000,
            ...bevel.raisedOuter,
          }}
        >
          <div style={{ fontSize: 11, marginBottom: 6, fontWeight: 700 }}>Volume</div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => setVolume(Number(e.target.value) / 100)}
            style={{ width: "100%" }}
          />
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, marginTop: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />
            Mute
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, marginTop: 6, cursor: "pointer" }}>
            <input type="checkbox" checked={musicOn} onChange={(e) => setMusicOn(e.target.checked)} />
            <Music size={12} /> Music
          </label>
        </div>
      )}
    </div>
  );
}

const ICON_W = 78;
const ICON_H = 84;

function clamp(v, min, max) {
  return Math.min(Math.max(v, min), max);
}

function DesktopIcon({ project, pos, onMove, onOpen, sfx }) {
  const dragInfo = useRef({ startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  const onPointerDown = (e) => {
    dragInfo.current = { startX: e.clientX, startY: e.clientY, originX: pos.x, originY: pos.y, moved: false };
    const onMoveEv = (ev) => {
      const { startX, startY, originX, originY } = dragInfo.current;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragInfo.current.moved = true;
      const maxX = window.innerWidth - ICON_W - 4;
      const maxY = window.innerHeight - ICON_H - 44; // keep clear of the taskbar
      onMove(clamp(originX + dx, 0, Math.max(0, maxX)), clamp(originY + dy, 0, Math.max(0, maxY)));
    };
    const onUpEv = () => {
      document.removeEventListener("pointermove", onMoveEv);
      document.removeEventListener("pointerup", onUpEv);
      if (!dragInfo.current.moved) onOpen();
    };
    document.addEventListener("pointermove", onMoveEv);
    document.addEventListener("pointerup", onUpEv);
  };

  return (
    <button
      onPointerDown={onPointerDown}
      onMouseEnter={() => sfx.hover()}
      style={{
        position: "absolute",
        left: pos.x,
        top: pos.y,
        width: ICON_W,
        background: "none",
        border: "none",
        color: "#fff",
        textShadow: "1px 1px 1px #000",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        cursor: "grab",
        touchAction: "none",
        zIndex: 1,
      }}
    >
      <IconGlyph icon={project.icon} badge={badgeOf(project)} size={30} />
      <span style={{ fontSize: 11, lineHeight: 1.2, marginTop: 2 }}>{project.title}</span>
    </button>
  );
}

/* ---------------------------- APP ---------------------------------- */
export default function PortfolioOS() {
  const [isMobile, setIsMobile] = useState(false);
  const [windows, setWindows] = useState([]);
  const [zTop, setZTop] = useState(1);
  const [startOpen, setStartOpen] = useState(false);
  const [startSub, setStartSub] = useState(null); // folder whose submenu is open
  const [hoverStart, setHoverStart] = useState(null);
  const [clock, setClock] = useState(new Date());
  // starts on a photo; "Reset wallpaper" goes back to the classic teal (null)
  const [wallpaper, setWallpaper] = useState(DEFAULT_WALLPAPER);
  const [iconPos, setIconPos] = useState(() => {
    // stack icons in columns that fit above the taskbar
    const perCol = Math.max(1, Math.floor((Math.max(window.innerHeight, 560) - 60) / (ICON_H + 10)));
    return DESKTOP_ITEMS.reduce((acc, p, i) => {
      acc[p.id] = { x: 16 + Math.floor(i / perCol) * (ICON_W + 12), y: 16 + (i % perCol) * (ICON_H + 10) };
      return acc;
    }, {});
  });

  const { sfx, volume, setVolume, muted, setMuted, musicOn, setMusicOn } = useAudioEngine();

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const openProject = (id) => {
    sfx.open();
    setStartOpen(false);
    setWindows((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (existing) return prev.map((w) => (w.id === id ? { ...w, minimized: false, z: zTop + 1 } : w));
      const idx = prev.length;
      const size = (getItem(id) || {}).size || { w: 480, h: 400 };
      const w = Math.min(size.w, window.innerWidth - 20);
      const h = Math.min(size.h, window.innerHeight - 60);
      const x = Math.max(0, Math.min(100 + idx * 26, window.innerWidth - w - 10));
      const y = Math.max(0, Math.min(20 + idx * 26, window.innerHeight - h - 46));
      return [...prev, { id, x, y, w, h, z: zTop + 1, minimized: false, maximized: false }];
    });
    setZTop((z) => z + 1);
  };

  const focusWin = (id) =>
    setWindows((prev) => {
      setZTop((z) => z + 1);
      return prev.map((w) => (w.id === id ? { ...w, z: zTop + 1 } : w));
    });

  const closeWin = (id) => setWindows((prev) => prev.filter((w) => w.id !== id));
  const minimizeWin = (id) => setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
  const toggleMaximize = (id) => setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
  const dragWin = (id, x, y) => setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  const resizeWin = (id, w2, h2) => setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, w: w2, h: h2 } : w)));

  const activeId = windows.length ? windows.reduce((a, b) => (b.z > a.z ? b : a)).id : null;

  const desktopBg = wallpaper
    ? { backgroundImage: `url(${wallpaper})`, backgroundSize: "cover", backgroundPosition: "center" }
    : { background: "repeating-linear-gradient(45deg, #018281, #018281 2px, #017f7e 2px, #017f7e 4px)" };

  return (
    <div
      style={{ position: "relative", width: "100%", height: "100vh", minHeight: 560, ...desktopBg, fontFamily: "Tahoma, Verdana, sans-serif", overflow: "hidden", userSelect: "none" }}
      onMouseDown={() => setStartOpen(false)}
    >
      {DESKTOP_ITEMS.map((p) => (
        <DesktopIcon
          key={p.id}
          project={p}
          pos={iconPos[p.id]}
          onMove={(x, y) => setIconPos((prev) => ({ ...prev, [p.id]: { x, y } }))}
          onOpen={() => openProject(p.id)}
          sfx={sfx}
        />
      ))}

      {wallpaper && (
        <button
          onClick={() => { sfx.click(); setWallpaper(null); }}
          style={{ position: "absolute", bottom: 44, right: 10, fontSize: 11, background: "#c0c0c0", padding: "4px 8px", zIndex: 2, cursor: "pointer", ...bevel.buttonFlat }}
        >
          ↺ Reset wallpaper
        </button>
      )}

      {windows.map((w) => {
        const project = getItem(w.id);
        return (
          <Win95Window
            key={w.id}
            win={w}
            project={project}
            isMobile={isMobile}
            isActive={w.id === activeId}
            onFocus={() => focusWin(w.id)}
            onClose={() => closeWin(w.id)}
            onMinimize={() => minimizeWin(w.id)}
            onToggleMaximize={() => toggleMaximize(w.id)}
            onDrag={(x, y) => dragWin(w.id, x, y)}
            onResize={(w2, h2) => resizeWin(w.id, w2, h2)}
            onSetWallpaper={setWallpaper}
            onOpenProject={openProject}
            sfx={sfx}
          />
        );
      })}

      {startOpen && (
        <div onMouseDown={(e) => e.stopPropagation()} style={{ position: "absolute", bottom: 40, left: 4, width: 200, background: "#c0c0c0", zIndex: 9999, ...bevel.raisedOuter }}>
          {DESKTOP_ITEMS.map((p) => {
            const isFolder = !!p.items;
            const subOpen = isFolder && startSub === p.id;
            const hot = hoverStart === p.id || subOpen;
            return (
              <div
                key={p.id}
                style={{ position: "relative" }}
                onMouseEnter={() => { setHoverStart(p.id); setStartSub(isFolder ? p.id : null); }}
                onMouseLeave={() => setHoverStart(null)}
              >
                <div
                  onClick={() => {
                    if (isFolder) { sfx.click(); setStartSub(subOpen ? null : p.id); }
                    else openProject(p.id);
                  }}
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", fontSize: 13, cursor: "pointer", background: hot ? "#000080" : "transparent", color: hot ? "#fff" : "#000" }}
                >
                  <span>{isFolder ? findProject(p.folderOf).icon : p.icon}</span>
                  <span style={{ flex: 1 }}>{p.title}</span>
                  {isFolder && <span style={{ fontSize: 10 }}>▶</span>}
                </div>
                {subOpen && (
                  <div
                    style={{
                      position: "absolute",
                      // grow upward: the Start menu sits right above the taskbar
                      left: isMobile ? 24 : "100%",
                      bottom: isMobile ? "100%" : 0,
                      width: 210,
                      background: "#c0c0c0",
                      zIndex: 10001,
                      ...bevel.raisedOuter,
                    }}
                  >
                    {p.items.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => { setStartSub(null); openProject(c.id); }}
                        style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", fontSize: 13, cursor: "pointer" }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "#000080"; e.currentTarget.style.color = "#fff"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#000"; }}
                      >
                        <span>{c.icon}</span>
                        <span>{c.parent ? c.title : `${c.title} (article)`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 36, background: "#c0c0c0", display: "flex", alignItems: "center", padding: "0 4px", gap: 6, zIndex: 10000, ...bevel.raisedOuter }}>
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => { sfx.start(); setStartSub(null); setStartOpen((s) => !s); }}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 10px", fontWeight: 700, fontSize: 13, background: "#c0c0c0", cursor: "pointer", ...bevel.buttonFlat }}
        >
          <ChevronsUp size={14} />
          Start
        </button>

        <div style={{ width: 1, alignSelf: "stretch", background: "#808080" }} />

        <div style={{ flex: 1, display: "flex", gap: 4, overflowX: "auto" }}>
          {windows.map((w) => {
            const project = getItem(w.id);
            const active = w.id === activeId && !w.minimized;
            return (
              <button
                key={w.id}
                title={fullTitle(project)}
                onClick={() => {
                  sfx.click();
                  if (w.minimized) setWindows((prev) => prev.map((x) => (x.id === w.id ? { ...x, minimized: false } : x)));
                  focusWin(w.id);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "3px 10px",
                  fontSize: 12,
                  minWidth: 110,
                  maxWidth: 210,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                  background: "#c0c0c0",
                  cursor: "pointer",
                  boxShadow: active
                    ? "inset 1px 1px 0 #0a0a0a, inset -1px -1px 0 #fff, inset 2px 2px 0 #808080, inset -2px -2px 0 #dfdfdf"
                    : bevel.buttonFlat.boxShadow,
                }}
              >
                <span>{project.icon}</span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{fullTitle(project)}</span>
              </button>
            );
          })}
        </div>

        <VolumeTray volume={volume} setVolume={setVolume} muted={muted} setMuted={setMuted} musicOn={musicOn} setMusicOn={setMusicOn} sfx={sfx} />

        <div style={{ padding: "3px 10px", fontSize: 12, ...bevel.sunkenOuter }}>
          {clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>
    </div>
  );
}
