import {
  compileFunction2D,
  computeGradientDescentPath,
  computeRevolutionMetrics,
  computeRiemannSum,
  evaluateCooling,
  evaluateLogistic,
  evaluateMotion,
  evaluatePendulum,
  evaluateSolubility,
  evaluateTank,
  tankRateFunction,
  type RiemannMethod,
} from '@calculus-studio/math-engine';
import type { ChallengeDefinition, ModuleId } from './types';

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export const CHALLENGES: ChallengeDefinition[] = [
  // Module 1: Motion & Road Trip
  {
    id: 'motion-zero-accel',
    moduleId: 'motion',
    title: 'Cruise Control Mastery',
    badgeName: 'Steady Driver',
    difficulty: 'Beginner',
    prompt: 'Set constant acceleration a₀ = 0 and traffic waves A = 0, with velocity v₀ ≥ 6 m/s.',
    hint: 'Slide a₀ to 0, A to 0, and push v₀ up to at least 6.0 m/s.',
    validate: ({ params }) => {
      const a0 = params.a0 ?? 0;
      const osc = params.oscillation ?? 0;
      const v0 = params.v0 ?? 0;
      const passed = Math.abs(a0) <= 0.05 && Math.abs(osc) <= 0.05 && v0 >= 6;
      const p1 = Math.abs(a0) <= 0.05 ? 1 : clamp01(1 - Math.abs(a0) / 2);
      const p2 = Math.abs(osc) <= 0.05 ? 1 : clamp01(1 - Math.abs(osc) / 4);
      const p3 = clamp01(v0 / 6);
      return {
        passed,
        currentValueLabel: `a₀=${a0.toFixed(1)}, A=${osc.toFixed(1)}, v₀=${v0.toFixed(1)}`,
        targetLabel: 'a₀=0, A=0, v₀≥6',
        progress: (p1 + p2 + p3) / 3,
        feedback: passed
          ? 'Perfect straight-line motion! Notice v(t) is flat and a(t) = 0 everywhere.'
          : 'Zero out a₀ and A, then increase initial velocity v₀ to 6 m/s or more.',
      };
    },
  },
  {
    id: 'motion-reach-60',
    moduleId: 'motion',
    title: 'Highway Distance Target',
    badgeName: 'Mile Marker',
    difficulty: 'Intermediate',
    prompt: 'Tune parameters so the car reaches position s(t) ≥ 60 m at time t = 6 s (try scrubbing to t = 6!).',
    hint: 'Increase v₀ or a₀ while inspecting s(6).',
    validate: ({ params }) => {
      const s6 = evaluateMotion(6, {
        s0: params.s0 ?? 0,
        v0: params.v0 ?? 0,
        a0: params.a0 ?? 0,
        oscillation: params.oscillation ?? 0,
      }).s;
      const passed = s6 >= 60;
      return {
        passed,
        currentValueLabel: `s(6) = ${s6.toFixed(1)} m`,
        targetLabel: 's(6) ≥ 60 m',
        progress: clamp01(s6 / 60),
        feedback: passed
          ? 'Target cleared! Quadratic acceleration adds ½a₀t² = 18·a₀ meters by t = 6.'
          : `Currently ${s6.toFixed(1)} m at t = 6 s. Boost v₀ or a₀ to add ${(60 - s6).toFixed(1)} m.`,
      };
    },
  },
  {
    id: 'motion-secant-limit',
    moduleId: 'motion',
    title: 'Zoom Into the Tangent',
    badgeName: 'Limit Finder',
    difficulty: 'Beginner',
    prompt: 'Turn on the "Secant → Tangent Limit" toggle and add Traffic Waves A ≥ 2.5 m to watch slopes change.',
    hint: 'Flip the Secant → Tangent Limit switch in the right panel and slide A past 2.5.',
    validate: ({ params, toggles }) => {
      const sec = Boolean(toggles.showSecant);
      const osc = params.oscillation ?? 0;
      const passed = sec && osc >= 2.5;
      return {
        passed,
        currentValueLabel: `Secant: ${sec ? 'ON' : 'OFF'}, A=${osc.toFixed(1)} m`,
        targetLabel: 'Secant ON & A ≥ 2.5',
        progress: (sec ? 0.5 : 0) + 0.5 * clamp01(osc / 2.5),
        feedback: passed
          ? 'Awesome! Watch the secant line hug the curve tightly at turning points.'
          : 'Enable the secant overlay and increase Traffic Waves A to at least 2.5 m.',
      };
    },
  },

  // Module 2: Cooling Coffee
  {
    id: 'cooling-40-at-12',
    moduleId: 'cooling',
    title: 'Perfect Sip Temperature',
    badgeName: 'Barista Solver',
    difficulty: 'Beginner',
    prompt: 'Adjust cooling constant k so the coffee reaches between 38°C and 42°C at t = 12 min.',
    hint: 'With T₀ = 92°C and T_env = 22°C, try k around 0.11 min⁻¹.',
    validate: ({ params }) => {
      const st = evaluateCooling(12, {
        t0: params.t0 ?? 92,
        tEnv: params.tEnv ?? 22,
        k: params.k ?? 0.1,
      });
      const diff = Math.abs(st.T - 40);
      const passed = diff <= 2;
      return {
        passed,
        currentValueLabel: `T(12) = ${st.T.toFixed(1)}°C`,
        targetLabel: '38°C – 42°C',
        progress: clamp01(1 - diff / 35),
        feedback: passed
          ? `Spot on! At t = 12 min your drink is ${st.T.toFixed(1)}°C and cooling at ${st.dTdt.toFixed(2)}°C/min.`
          : st.T > 42
          ? `Still too hot (${st.T.toFixed(1)}°C at t = 12). Increase k to cool faster.`
          : `Too cold (${st.T.toFixed(1)}°C at t = 12). Decrease k to hold warmth.`,
      };
    },
  },
  {
    id: 'cooling-fast-start',
    moduleId: 'cooling',
    title: 'Steam Burst Challenge',
    badgeName: 'Thermal Ace',
    difficulty: 'Intermediate',
    prompt: 'Make the initial cooling rate |dT/dt| at t = 0 exceed 15°C/min.',
    hint: 'Use a large temperature gap (high T₀, low T_env) or raise k.',
    validate: ({ params }) => {
      const st = evaluateCooling(0, {
        t0: params.t0 ?? 92,
        tEnv: params.tEnv ?? 22,
        k: params.k ?? 0.1,
      });
      const rate = Math.abs(st.dTdt);
      const passed = rate >= 15;
      return {
        passed,
        currentValueLabel: `|T'(0)| = ${rate.toFixed(1)} °C/min`,
        targetLabel: '≥ 15.0 °C/min',
        progress: clamp01(rate / 15),
        feedback: passed
          ? 'Massive initial steam! Remember dT/dt(0) = −k(T₀ − T_env).'
          : `Currently ${rate.toFixed(1)} °C/min. Raise k or widen T₀ − T_env.`,
      };
    },
  },
  {
    id: 'cooling-slow-thermos',
    moduleId: 'cooling',
    title: 'Insulated Thermos',
    badgeName: 'Heat Keeper',
    difficulty: 'Beginner',
    prompt: 'Keep the coffee hotter than 68°C even after 20 minutes.',
    hint: 'Lower the cooling constant k to simulate thick vacuum insulation.',
    validate: ({ params }) => {
      const st = evaluateCooling(20, {
        t0: params.t0 ?? 92,
        tEnv: params.tEnv ?? 22,
        k: params.k ?? 0.1,
      });
      const passed = st.T >= 68;
      return {
        passed,
        currentValueLabel: `T(20) = ${st.T.toFixed(1)}°C`,
        targetLabel: '≥ 68.0°C',
        progress: clamp01((st.T - 20) / 48),
        feedback: passed
          ? 'Great insulation! Small k stretches the exponential half-life dramatically.'
          : `Only ${st.T.toFixed(1)}°C after 20 min. Slide k closer to 0.02.`,
      };
    },
  },

  // Module 3: Dissolving Sugar
  {
    id: 'solubility-90-by-8',
    moduleId: 'solubility',
    title: 'Quick-Stir Dissolution',
    badgeName: 'Lab Chemist',
    difficulty: 'Beginner',
    prompt: 'Reach at least 90% saturation within t = 8 seconds.',
    hint: 'Increase the dissolution rate constant k (stir faster!).',
    validate: ({ params }) => {
      const st = evaluateSolubility(8, {
        c0: params.c0 ?? 0,
        cSat: params.cSat ?? 100,
        k: params.k ?? 0.22,
      });
      const pct = st.saturationRatio * 100;
      const passed = pct >= 90;
      return {
        passed,
        currentValueLabel: `${pct.toFixed(1)}% at t = 8s`,
        targetLabel: '≥ 90%',
        progress: clamp01(pct / 90),
        feedback: passed
          ? 'Dissolved in record time! Almost all sugar crystals have diffused.'
          : `At ${pct.toFixed(1)}% saturation. Try pushing k around 0.30 or higher.`,
      };
    },
  },
  {
    id: 'solubility-high-capacity',
    moduleId: 'solubility',
    title: 'Syrup Saturation',
    badgeName: 'Syrup Master',
    difficulty: 'Intermediate',
    prompt: 'Raise the saturation limit C_sat ≥ 125 g/L and reach C(10) ≥ 100 g/L.',
    hint: 'Slide C_sat past 125 g/L and boost k so it dissolves fast.',
    validate: ({ params }) => {
      const cSat = params.cSat ?? 100;
      const st = evaluateSolubility(10, {
        c0: params.c0 ?? 0,
        cSat,
        k: params.k ?? 0.22,
      });
      const passed = cSat >= 125 && st.C >= 100;
      return {
        passed,
        currentValueLabel: `C_sat=${cSat.toFixed(0)}, C(10)=${st.C.toFixed(1)} g/L`,
        targetLabel: 'C_sat≥125 & C(10)≥100',
        progress: 0.5 * clamp01(cSat / 125) + 0.5 * clamp01(st.C / 100),
        feedback: passed
          ? 'Rich syrup achieved! Hot water raises both the ceiling and initial rate.'
          : 'Increase C_sat to 125+ g/L and raise k so C(10) reaches 100 g/L.',
      };
    },
  },
  {
    id: 'solubility-initial-rate',
    moduleId: 'solubility',
    title: 'Superspeed Kickoff',
    badgeName: 'Rate Engineer',
    difficulty: 'Intermediate',
    prompt: 'Achieve an initial dissolving rate dC/dt(0) ≥ 40 g/(L·s).',
    hint: 'Since dC/dt(0) = k(C_sat − C₀), keep C₀ low and boost k & C_sat.',
    validate: ({ params }) => {
      const st = evaluateSolubility(0, {
        c0: params.c0 ?? 0,
        cSat: params.cSat ?? 100,
        k: params.k ?? 0.22,
      });
      const passed = st.dCdt >= 40;
      return {
        passed,
        currentValueLabel: `dC/dt(0) = ${st.dCdt.toFixed(1)} g/(L·s)`,
        targetLabel: '≥ 40 g/(L·s)',
        progress: clamp01(st.dCdt / 40),
        feedback: passed
          ? 'Explosive start! That steep initial slope mirrors maximum concentration gap.'
          : `Currently ${st.dCdt.toFixed(1)} g/(L·s). Lower C₀ or increase k and C_sat.`,
      };
    },
  },

  // Module 4: Tank Integrals & Riemann Sums
  {
    id: 'tank-error-below-1',
    moduleId: 'tank',
    title: 'Precision Integral (< 1% Error)',
    badgeName: 'Riemann Master',
    difficulty: 'Beginner',
    prompt: 'Increase partition count n (or switch rules) until the Riemann error drops below 1.0% over [0, 12].',
    hint: 'Midpoint and Trapezoid converge much faster than Left or Right sums!',
    validate: ({ params, options }) => {
      const method = (options.riemannMethod as RiemannMethod) || 'midpoint';
      const rateFn = tankRateFunction({
        inflow: params.inflow ?? 6,
        amplitude: params.amplitude ?? 4,
        frequency: params.frequency ?? 0.9,
        drainRate: params.drainRate ?? 3.5,
        initialVolume: params.initialVolume ?? 10,
        capacity: 100,
      });
      const res = computeRiemannSum(rateFn, 0, 12, params.nRects ?? 8, method);
      const passed = res.relativeErrorPercent < 1.0;
      return {
        passed,
        currentValueLabel: `Error = ${res.relativeErrorPercent.toFixed(2)}% (n=${params.nRects})`,
        targetLabel: 'Error < 1.00%',
        progress: passed ? 1 : clamp01(1 - (res.relativeErrorPercent - 1) / 15),
        feedback: passed
          ? `Brilliant! ${method} rule hit ${res.relativeErrorPercent.toFixed(3)}% error with n = ${params.nRects}.`
          : `Currently ${res.relativeErrorPercent.toFixed(2)}% error. Increase n or try the Midpoint rule.`,
      };
    },
  },
  {
    id: 'tank-net-drain',
    moduleId: 'tank',
    title: 'Drainage Balance',
    badgeName: 'Hydrologist',
    difficulty: 'Beginner',
    prompt: 'Make the total net flow ∫₀¹² r(τ) dτ negative so the tank loses water overall.',
    hint: 'Raise the Outflow Drain Rate above the Base Inflow Rate.',
    validate: ({ params }) => {
      const start = evaluateTank(0, {
        inflow: params.inflow ?? 6,
        amplitude: params.amplitude ?? 4,
        frequency: params.frequency ?? 0.9,
        drainRate: params.drainRate ?? 3.5,
        initialVolume: params.initialVolume ?? 10,
        capacity: 1000,
      });
      const end = evaluateTank(12, {
        inflow: params.inflow ?? 6,
        amplitude: params.amplitude ?? 4,
        frequency: params.frequency ?? 0.9,
        drainRate: params.drainRate ?? 3.5,
        initialVolume: params.initialVolume ?? 10,
        capacity: 1000,
      });
      const delta = end.volume - start.volume;
      const passed = delta < -5;
      return {
        passed,
        currentValueLabel: `ΔV = ${delta >= 0 ? '+' : ''}${delta.toFixed(1)} L`,
        targetLabel: 'ΔV < -5 L',
        progress: clamp01((5 - delta) / 20),
        feedback: passed
          ? 'Negative integral mastered! Area below the axis cancels and exceeds inflow.'
          : 'Increase Q_out or decrease Q_in so more area dips below the horizontal axis.',
      };
    },
  },
  {
    id: 'tank-trapezoid-compare',
    moduleId: 'tank',
    title: 'Trapezoid Rule Explorer',
    badgeName: 'Curve Hugger',
    difficulty: 'Intermediate',
    prompt: 'Select the Trapezoid approximation rule and achieve error below 0.5% with n ≤ 30.',
    hint: 'Switch the Approximation Rule dropdown to Trapezoid, then slide n up to ~20–30.',
    validate: ({ params, options }) => {
      const method = (options.riemannMethod as RiemannMethod) || 'midpoint';
      const n = params.nRects ?? 8;
      const rateFn = tankRateFunction({
        inflow: params.inflow ?? 6,
        amplitude: params.amplitude ?? 4,
        frequency: params.frequency ?? 0.9,
        drainRate: params.drainRate ?? 3.5,
        initialVolume: params.initialVolume ?? 10,
        capacity: 100,
      });
      const res = computeRiemannSum(rateFn, 0, 12, n, method);
      const passed = method === 'trapezoid' && n <= 30 && res.relativeErrorPercent < 0.5;
      return {
        passed,
        currentValueLabel: `${method}, n=${n}, err=${res.relativeErrorPercent.toFixed(2)}%`,
        targetLabel: 'Trapezoid, n≤30, err<0.5%',
        progress:
          (method === 'trapezoid' ? 0.35 : 0) +
          (n <= 30 ? 0.25 : 0) +
          0.4 * (res.relativeErrorPercent < 0.5 ? 1 : clamp01(1 - res.relativeErrorPercent / 10)),
        feedback: passed
          ? 'Nice! Slanted trapezoid tops hug curved slopes far better than flat boxes.'
          : 'Switch rule to Trapezoid, keep n ≤ 30, and push error under 0.5%.',
      };
    },
  },

  // Module 5: Pendulum & Harmonic Motion
  {
    id: 'pendulum-perfect-orbit',
    moduleId: 'pendulum',
    title: 'Perpetual Energy Orbit',
    badgeName: 'Energy Keeper',
    difficulty: 'Beginner',
    prompt: 'Set air damping b = 0 and turn on Phase Space (x, v) to form a closed ellipse.',
    hint: 'Slide Air Damping b all the way to 0 and enable Show Phase Space.',
    validate: ({ params, toggles }) => {
      const b = params.damping ?? 0.06;
      const ps = Boolean(toggles.showPhaseSpace);
      const passed = b <= 0.001 && ps;
      return {
        passed,
        currentValueLabel: `b = ${b.toFixed(2)}, Phase: ${ps ? 'ON' : 'OFF'}`,
        targetLabel: 'b = 0 & Phase ON',
        progress: (ps ? 0.4 : 0) + 0.6 * clamp01(1 - b / 0.2),
        feedback: passed
          ? 'Zero energy loss! The ellipse repeats forever because ½v² + ½ω²x² stays constant.'
          : 'Reduce damping b to 0 and make sure Phase Space is switched on.',
      };
    },
  },
  {
    id: 'pendulum-max-speed',
    moduleId: 'pendulum',
    title: 'Chain Rule Speed Boost',
    badgeName: 'Velocity Whiz',
    difficulty: 'Intermediate',
    prompt: 'Push peak undamped speed |v_max| = A·ω above 7.0 m/s.',
    hint: 'Multiply amplitude A by angular frequency ω to exceed 7.0.',
    validate: ({ params }) => {
      const a = params.amplitude ?? 2;
      const w = params.omega ?? 2;
      const vmax = a * w;
      const passed = vmax >= 7;
      return {
        passed,
        currentValueLabel: `A·ω = ${vmax.toFixed(2)} m/s`,
        targetLabel: '≥ 7.00 m/s',
        progress: clamp01(vmax / 7),
        feedback: passed
          ? 'Chain rule in action! Differentiating cos(ωt) pulls ω right out front.'
          : `Peak speed is ${vmax.toFixed(2)} m/s. Raise A or ω higher.`,
      };
    },
  },
  {
    id: 'pendulum-fast-decay',
    moduleId: 'pendulum',
    title: 'Spiral to Equilibrium',
    badgeName: 'Damping Pro',
    difficulty: 'Intermediate',
    prompt: 'Set damping b so that by t = 10 s the swing amplitude shrinks below 15% of its start.',
    hint: 'Compute e^(−10b) < 0.15 ⇒ try b ≥ 0.20 s⁻¹.',
    validate: ({ params }) => {
      const p0 = evaluatePendulum(0, {
        amplitude: params.amplitude ?? 2,
        omega: params.omega ?? 2,
        phase: 0,
        damping: params.damping ?? 0.06,
      });
      const decay = Math.exp(-(params.damping ?? 0.06) * 10);
      const pct = decay * 100;
      const passed = pct < 15 && p0.x >= 0.5;
      return {
        passed,
        currentValueLabel: `Remaining = ${pct.toFixed(1)}% at t = 10s`,
        targetLabel: '< 15%',
        progress: passed ? 1 : clamp01((100 - pct) / 85),
        feedback: passed
          ? 'Look at that gorgeous inward spiral in phase space!'
          : `Still ${pct.toFixed(1)}% of initial swing left at t = 10 s. Raise damping b.`,
      };
    },
  },

  // Module 6: Population & Logistic Growth
  {
    id: 'population-inflect-10',
    moduleId: 'population',
    title: 'Pin the Boom at Day 10',
    badgeName: 'Ecologist',
    difficulty: 'Intermediate',
    prompt: 'Tune r, P₀, or K so the peak growth inflection point lands between Day 9 and Day 11.',
    hint: 'Remember inflection happens when P = K/2, at t* = ln((K − P₀)/P₀)/r.',
    validate: ({ params }) => {
      const st = evaluateLogistic(0, {
        p0: params.p0 ?? 12,
        k: params.k ?? 240,
        r: params.r ?? 0.32,
      });
      const diff = Math.abs(st.inflectionTime - 10);
      const passed = diff <= 1.0 && (params.p0 ?? 12) < (params.k ?? 240) * 0.5;
      return {
        passed,
        currentValueLabel: `t* = ${st.inflectionTime.toFixed(1)} days`,
        targetLabel: '9.0 – 11.0 days',
        progress: clamp01(1 - diff / 10),
        feedback: passed
          ? `Exact hit! Maximum growth rate peaks right at Day ${st.inflectionTime.toFixed(1)}.`
          : `Inflection is currently at Day ${st.inflectionTime.toFixed(1)}. Adjust r or P₀.`,
      };
    },
  },
  {
    id: 'population-peak-rate',
    moduleId: 'population',
    title: 'Peak Growth Sprint',
    badgeName: 'Curve Analyst',
    difficulty: 'Intermediate',
    prompt: 'Achieve a peak growth rate max(dP/dt) = rK/4 ≥ 30 individuals/day.',
    hint: 'Raise carrying capacity K and/or growth rate r until r·K/4 ≥ 30.',
    validate: ({ params }) => {
      const r = params.r ?? 0.32;
      const k = params.k ?? 240;
      const peak = (r * k) / 4;
      const passed = peak >= 30;
      return {
        passed,
        currentValueLabel: `rK/4 = ${peak.toFixed(1)} /day`,
        targetLabel: '≥ 30.0 /day',
        progress: clamp01(peak / 30),
        feedback: passed
          ? 'Peak wave! The bell curve reaches its maximum exactly at P = K/2.'
          : `Currently ${peak.toFixed(1)} /day. Increase r or K to lift the peak.`,
      };
    },
  },
  {
    id: 'population-plateau-95',
    moduleId: 'population',
    title: 'Steady Carrying Plateau',
    badgeName: 'Equilibrium Scout',
    difficulty: 'Beginner',
    prompt: 'Reach at least 95% of carrying capacity K by Day 20.',
    hint: 'Keep r high enough so the S-curve settles comfortably on the plateau.',
    validate: ({ params }) => {
      const st = evaluateLogistic(20, {
        p0: params.p0 ?? 12,
        k: params.k ?? 240,
        r: params.r ?? 0.32,
      });
      const pct = st.growthRatio * 100;
      const passed = pct >= 95;
      return {
        passed,
        currentValueLabel: `${pct.toFixed(1)}% of K at Day 20`,
        targetLabel: '≥ 95%',
        progress: clamp01(pct / 95),
        feedback: passed
          ? 'Plateau reached! Notice dP/dt slows near zero as resources fill up.'
          : `Only ${pct.toFixed(1)}% of K by Day 20. Try raising r slightly.`,
      };
    },
  },

  // Module 7: Solids of Revolution (3D)
  {
    id: 'rev-smooth-vase',
    moduleId: 'revolution',
    title: 'Sculpt a Smooth Vase',
    badgeName: '3D Potter',
    difficulty: 'Beginner',
    prompt: 'Increase slice count n until the discrete slice volume error drops below 1.0%.',
    hint: 'Slide n up to 25+ slices and watch the chunky disks blend into the smooth mesh.',
    validate: ({ params, options, textParams }) => {
      const metrics = computeRevolutionMetrics(
        textParams.formula || '1.1 + 0.45*sin(1.8*x)',
        params.a ?? 0.2,
        params.b ?? 3.6,
        params.nSlices ?? 12,
        (options.axis as 'x' | 'y') || 'x'
      );
      if (!metrics) {
        return {
          passed: false,
          currentValueLabel: 'Invalid curve',
          targetLabel: 'Error < 1.0%',
          progress: 0,
          feedback: 'Fix the curve formula y = f(x) to compute slice volume.',
        };
      }
      const passed = metrics.relativeErrorPercent < 1.0 && (params.nSlices ?? 12) >= 16;
      return {
        passed,
        currentValueLabel: `Err = ${metrics.relativeErrorPercent.toFixed(2)}% (n=${params.nSlices})`,
        targetLabel: 'Err < 1.0% & n ≥ 16',
        progress: passed ? 1 : clamp01(1 - metrics.relativeErrorPercent / 10),
        feedback: passed
          ? `Silky smooth! Volume ≈ ${metrics.volumeExact.toFixed(2)} units³.`
          : 'Increase slice count n higher so the stacked disks match the curve closely.',
      };
    },
  },
  {
    id: 'rev-shells-mode',
    moduleId: 'revolution',
    title: 'Cylindrical Shells Explorer',
    badgeName: 'Shell Architect',
    difficulty: 'Intermediate',
    prompt: 'Switch the rotation axis to Y-Axis (Shells) and reach volume V ≥ 40 units³.',
    hint: 'Choose "Y-Axis (Shells)" and widen upper bound b or pick a taller curve.',
    validate: ({ params, options, textParams }) => {
      const axis = (options.axis as 'x' | 'y') || 'x';
      const metrics = computeRevolutionMetrics(
        textParams.formula || '1.1 + 0.45*sin(1.8*x)',
        params.a ?? 0.2,
        params.b ?? 3.6,
        params.nSlices ?? 12,
        axis
      );
      const vol = metrics?.volumeExact ?? 0;
      const passed = axis === 'y' && vol >= 40;
      return {
        passed,
        currentValueLabel: `Axis: ${axis.toUpperCase()}, V = ${vol.toFixed(1)}`,
        targetLabel: 'Y-Axis & V ≥ 40',
        progress: (axis === 'y' ? 0.35 : 0) + 0.65 * clamp01(vol / 40),
        feedback: passed
          ? 'Awesome shell geometry! Each hollow tube adds 2πx·f(x)·dx.'
          : 'Switch to Y-Axis (Shells) and increase b so volume passes 40 units³.',
      };
    },
  },
  {
    id: 'rev-large-solid',
    moduleId: 'revolution',
    title: 'Sculpture Volume Goal',
    badgeName: 'Volume Virtuoso',
    difficulty: 'Advanced',
    prompt: 'Design any solid (either axis) whose exact revolved volume lies between 18 and 24 units³.',
    hint: 'Adjust bounds [a, b] or edit y = f(x) to dial in V ≈ 21 units³.',
    validate: ({ params, options, textParams }) => {
      const metrics = computeRevolutionMetrics(
        textParams.formula || '1.1 + 0.45*sin(1.8*x)',
        params.a ?? 0.2,
        params.b ?? 3.6,
        params.nSlices ?? 12,
        (options.axis as 'x' | 'y') || 'x'
      );
      const vol = metrics?.volumeExact ?? 0;
      const diff = Math.abs(vol - 21);
      const passed = vol >= 18 && vol <= 24;
      return {
        passed,
        currentValueLabel: `V = ${vol.toFixed(2)} units³`,
        targetLabel: '18.0 – 24.0 units³',
        progress: clamp01(1 - diff / 20),
        feedback: passed
          ? `Sculpted accurately! Exact integral gives ${vol.toFixed(2)} units³.`
          : `Current volume is ${vol.toFixed(2)}. Adjust bounds or curve height toward 21.`,
      };
    },
  },

  // Module 8: Mountain Hike & Gradient Descent (3D)
  {
    id: 'mountain-reach-valley',
    moduleId: 'mountain',
    title: 'Find the Valley Floor',
    badgeName: 'Trailblazer',
    difficulty: 'Beginner',
    prompt: 'Use gradient descent to reach a point where gradient magnitude ||∇f|| drops below 0.15.',
    hint: 'Adjust step size η or starting coordinates so the hiker settles in a smooth valley.',
    validate: ({ params, textParams }) => {
      const compiled = compileFunction2D(
        textParams.formula || '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)'
      );
      if (!compiled.fn) {
        return {
          passed: false,
          currentValueLabel: 'Invalid surface',
          targetLabel: '||∇f|| < 0.15',
          progress: 0,
          feedback: 'Please enter a valid z = f(x, y) formula.',
        };
      }
      const path = computeGradientDescentPath(
        compiled.fn,
        params.startX ?? 2.2,
        params.startY ?? 1.8,
        params.learningRate ?? 0.12,
        30,
        4
      );
      const last = path[path.length - 1];
      const passed = last.gradMag < 0.15;
      return {
        passed,
        currentValueLabel: `End ||∇f|| = ${last.gradMag.toFixed(3)}`,
        targetLabel: '< 0.150',
        progress: passed ? 1 : clamp01(1 - last.gradMag / 1.5),
        feedback: passed
          ? `Valley reached at (${last.x.toFixed(2)}, ${last.y.toFixed(2)}) with height z = ${last.z.toFixed(2)}!`
          : 'Try increasing step size η gently or starting closer to a bowl center.',
      };
    },
  },
  {
    id: 'mountain-slice-planes',
    moduleId: 'mountain',
    title: 'Partial Derivative Vision',
    badgeName: 'Slice Explorer',
    difficulty: 'Beginner',
    prompt: 'Turn on BOTH vertical cross-section slice planes (∂z/∂x and ∂z/∂y).',
    hint: 'Toggle "Slice Plane ∂z/∂x" and "Slice Plane ∂z/∂y" in the inspector.',
    validate: ({ toggles }) => {
      const sx = Boolean(toggles.showSliceX);
      const sy = Boolean(toggles.showSliceY);
      const passed = sx && sy;
      return {
        passed,
        currentValueLabel: `∂x: ${sx ? 'ON' : 'OFF'}, ∂y: ${sy ? 'ON' : 'OFF'}`,
        targetLabel: 'Both Planes ON',
        progress: (sx ? 0.5 : 0) + (sy ? 0.5 : 0),
        feedback: passed
          ? 'Both partial slices active! Where they cross sits your hiker at (x, y, z).'
          : 'Enable both slice plane switches to visualize partial derivatives directly.',
      };
    },
  },
  {
    id: 'mountain-steep-drop',
    moduleId: 'mountain',
    title: 'Big Vertical Descent',
    badgeName: 'Summit Seeker',
    difficulty: 'Intermediate',
    prompt: 'Choose a starting spot & step size so the hiker drops at least Δz ≥ 2.0 units downhill.',
    hint: 'Start higher up on the slope (bigger x₀, y₀) so −∇f carries the hiker further down.',
    validate: ({ params, textParams }) => {
      const compiled = compileFunction2D(
        textParams.formula || '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)'
      );
      if (!compiled.fn) {
        return {
          passed: false,
          currentValueLabel: 'Invalid surface',
          targetLabel: 'Drop ≥ 2.00',
          progress: 0,
          feedback: 'Please enter a valid surface equation.',
        };
      }
      const path = computeGradientDescentPath(
        compiled.fn,
        params.startX ?? 2.2,
        params.startY ?? 1.8,
        params.learningRate ?? 0.12,
        30,
        4
      );
      const drop = path[0].z - path[path.length - 1].z;
      const passed = drop >= 2.0;
      return {
        passed,
        currentValueLabel: `Δz drop = ${drop.toFixed(2)}`,
        targetLabel: '≥ 2.00 units',
        progress: clamp01(drop / 2.0),
        feedback: passed
          ? `What a hike! You descended ${drop.toFixed(2)} vertical units following −∇f.`
          : `Current drop is ${drop.toFixed(2)} units. Place the hiker higher on a ridge.`,
      };
    },
  },
];

export function getChallengesForModule(moduleId: ModuleId): ChallengeDefinition[] {
  return CHALLENGES.filter((c) => c.moduleId === moduleId);
}
