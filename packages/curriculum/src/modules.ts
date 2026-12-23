import type { ModuleDefinition, ModuleId } from './types';

export const MODULES: ModuleDefinition[] = [
  {
    id: 'motion',
    number: 1,
    title: 'Motion & Road Trip',
    shortTitle: 'Motion',
    subtitle: 'Position, velocity, and acceleration synced with a live road track',
    category: 'Derivatives',
    difficulty: 'Beginner',
    dimension: '2D',
    accentColor: '#3b82f6',
    equationLatex: 's(t) = s_0 + v_0 t + \\frac{1}{2}a_0 t^2 + A\\sin(1.2t)',
    secondaryLatex: 'v(t) = s\'(t), \\qquad a(t) = v\'(t) = s\'\'(t)',
    timeDomain: { min: 0, max: 12, defaultT: 3.5, unit: 's' },
    parameters: [
      {
        key: 's0',
        label: 'Start Position',
        symbolLatex: 's_0',
        unit: 'm',
        min: -10,
        max: 20,
        step: 1,
        defaultValue: 0,
        description: 'Where the car begins along the track at t = 0.',
      },
      {
        key: 'v0',
        label: 'Initial Velocity',
        symbolLatex: 'v_0',
        unit: 'm/s',
        min: -8,
        max: 15,
        step: 0.5,
        defaultValue: 4,
        description: 'Starting speed and direction (+ forward, - reverse).',
      },
      {
        key: 'a0',
        label: 'Constant Acceleration',
        symbolLatex: 'a_0',
        unit: 'm/s²',
        min: -4,
        max: 5,
        step: 0.2,
        defaultValue: 0.6,
        description: 'How fast the speedometer changes each second.',
      },
      {
        key: 'oscillation',
        label: 'Traffic Waves',
        symbolLatex: 'A',
        unit: 'm',
        min: 0,
        max: 6,
        step: 0.2,
        defaultValue: 2,
        description: 'Adds stop-and-go wave motion to see turning points.',
      },
    ],
    toggles: [
      {
        key: 'showVelocity',
        label: 'Show Velocity Graph',
        defaultValue: true,
        description: 'Plot v(t) = s\'(t) underneath position.',
      },
      {
        key: 'showAcceleration',
        label: 'Show Acceleration Graph',
        defaultValue: true,
        description: 'Plot a(t) = s\'\'(t) to track curvature and push.',
      },
      {
        key: 'showSecant',
        label: 'Secant → Tangent Limit',
        defaultValue: false,
        description: 'Overlay a shrinking secant line converging to the tangent slope.',
      },
      {
        key: 'showVectors',
        label: 'Show Force/Speed Arrows',
        defaultValue: true,
        description: 'Draw live velocity and acceleration vectors on the car.',
      },
    ],
    kidMode: {
      headline: 'Speed is how fast your spot changes!',
      summary:
        'Imagine watching a toy car drive down a long hallway. Position tells you WHERE the car is. Velocity is the speedometer—how fast and which way it moves. Acceleration is pressing the gas or brake pedal!',
      analogies: [
        'When the car pauses to turn around, its speed hits zero right at a peak or valley on the hill graph.',
        'Green arrows push forward; orange arrows pull back or hit the brakes.',
      ],
      keyTakeaways: [
        'A steeper position curve means a faster car.',
        'A flat spot on s(t) means v(t) = 0 (momentarily stopped).',
        'Pressing the gas (a > 0) bends the position curve upward like a smile.',
      ],
    },
    examMode: {
      headline: 'First & Second Derivatives of Kinematics',
      summary:
        'Instantaneous velocity v(t) = ds/dt is the limit of average velocity [s(t+h) − s(t)]/h as h → 0. Acceleration a(t) = dv/dt = d²s/dt² governs concavity of the position curve.',
      analogies: [
        'Turning points occur when v(t) changes sign across a critical point.',
        'Speed increases whenever v(t) and a(t) share the same sign (v·a > 0).',
      ],
      keyTakeaways: [
        'Local extrema of s(t) require s\'(t) = 0 and sign change in v(t).',
        'Inflection points of s(t) occur where a(t) = s\'\'(t) changes sign.',
        'Use the secant toggle to observe Δs/Δt → ds/dt as Δt shrinks.',
      ],
    },
    estimatedMinutes: 8,
  },
  {
    id: 'cooling',
    number: 2,
    title: 'Cooling Coffee',
    shortTitle: 'Cooling',
    subtitle: "Newton's Law of Cooling with live thermal gradient and steam density",
    category: 'Diff Eq',
    difficulty: 'Beginner',
    dimension: '2D',
    accentColor: '#f97316',
    equationLatex: 'T(t) = T_{\\text{env}} + (T_0 - T_{\\text{env}})e^{-kt}',
    secondaryLatex: '\\frac{dT}{dt} = -k(T - T_{\\text{env}})',
    timeDomain: { min: 0, max: 30, defaultT: 6, unit: 'min' },
    parameters: [
      {
        key: 't0',
        label: 'Initial Coffee Temp',
        symbolLatex: 'T_0',
        unit: '°C',
        min: 30,
        max: 100,
        step: 1,
        defaultValue: 92,
        description: 'Starting temperature right after pouring.',
      },
      {
        key: 'tEnv',
        label: 'Room Temperature',
        symbolLatex: 'T_{\\text{env}}',
        unit: '°C',
        min: 0,
        max: 40,
        step: 1,
        defaultValue: 22,
        description: 'Ambient temperature the drink approaches over time.',
      },
      {
        key: 'k',
        label: 'Cooling Constant',
        symbolLatex: 'k',
        unit: 'min⁻¹',
        min: 0.02,
        max: 0.35,
        step: 0.005,
        defaultValue: 0.11,
        description: 'Larger k means a thinner cup, fan, or stirring (faster cooling).',
      },
    ],
    toggles: [
      {
        key: 'showRateCurve',
        label: 'Show Rate |dT/dt| Curve',
        defaultValue: true,
        description: 'Display how quickly heat escapes at every minute.',
      },
      {
        key: 'showTangent',
        label: 'Show Tangent Slope',
        defaultValue: true,
        description: 'Highlight the instantaneous cooling rate line at time t.',
      },
      {
        key: 'showAsymptote',
        label: 'Show Room Temp Line',
        defaultValue: true,
        description: 'Draw the horizontal equilibrium asymptote T = T_env.',
      },
    ],
    kidMode: {
      headline: 'Very hot cocoa cools down super fast at first!',
      summary:
        'When your mug is piping hot, it loses heat fast and sends up thick clouds of steam. As it gets closer to room temperature, the steam fades and it cools slower and slower—never dropping colder than the room.',
      analogies: [
        'Steam thickness shows how fast the temperature is falling right now.',
        'The curve flattens into a gentle landing strip right at room temperature.',
      ],
      keyTakeaways: [
        'Bigger temperature difference = faster cooling.',
        'A higher k value acts like blowing on your drink or adding an ice breeze.',
        'T(t) approaches T_env as a horizontal asymptote.',
      ],
    },
    examMode: {
      headline: 'Separable First-Order Exponential Decay',
      summary:
        'Newton’s law dT/dt = −k(T − T_env) integrates via separation of variables to T(t) = T_env + (T₀ − T_env)e⁻ᵏᵗ. The cooling rate is directly proportional to the excess temperature above ambient.',
      analogies: [
        'Halving the excess temperature always takes the same half-life: t₁/₂ = ln(2)/k.',
        'The slope of the tangent line at t is exactly −k(T(t) − T_env).',
      ],
      keyTakeaways: [
        'Steady-state equilibrium T* = T_env is asymptotically stable for k > 0.',
        'Solve for k directly from a target temperature via k = −ln((T − T_env)/(T₀ − T_env))/t.',
        'dT/dt < 0 when T₀ > T_env; the curve is decreasing and concave upward.',
      ],
    },
    estimatedMinutes: 7,
  },
  {
    id: 'solubility',
    number: 3,
    title: 'Dissolving Sugar & Solubility',
    shortTitle: 'Solubility',
    subtitle: 'First-order dissolution kinetics with live diffusing solute particles',
    category: 'Diff Eq',
    difficulty: 'Intermediate',
    dimension: '2D',
    accentColor: '#06b6d4',
    equationLatex: 'C(t) = C_{\\text{sat}} - (C_{\\text{sat}} - C_0)e^{-kt}',
    secondaryLatex: '\\frac{dC}{dt} = k(C_{\\text{sat}} - C)',
    timeDomain: { min: 0, max: 25, defaultT: 6, unit: 's' },
    parameters: [
      {
        key: 'c0',
        label: 'Initial Concentration',
        symbolLatex: 'C_0',
        unit: 'g/L',
        min: 0,
        max: 60,
        step: 2,
        defaultValue: 0,
        description: 'Sugar already dissolved when timing begins.',
      },
      {
        key: 'cSat',
        label: 'Saturation Limit',
        symbolLatex: 'C_{\\text{sat}}',
        unit: 'g/L',
        min: 40,
        max: 140,
        step: 5,
        defaultValue: 100,
        description: 'Maximum sugar the water can hold at this temperature.',
      },
      {
        key: 'k',
        label: 'Dissolution Rate k',
        symbolLatex: 'k',
        unit: 's⁻¹',
        min: 0.05,
        max: 0.6,
        step: 0.01,
        defaultValue: 0.22,
        description: 'Controls stirring speed, surface area, and warmth.',
      },
    ],
    toggles: [
      {
        key: 'showRate',
        label: 'Show dC/dt Rate Curve',
        defaultValue: true,
        description: 'Overlay the slowing dissolution rate alongside concentration.',
      },
      {
        key: 'showCrystals',
        label: 'Show Undissolved Crystal Bed',
        defaultValue: true,
        description: 'Render solid sugar crystals shrinking at the bottom of the beaker.',
      },
      {
        key: 'showSaturationLine',
        label: 'Show Saturation Ceiling',
        defaultValue: true,
        description: 'Display the equilibrium dashed line C = C_sat.',
      },
    ],
    kidMode: {
      headline: 'Watch sugar crystals break apart into swirling dots!',
      summary:
        'At the start, the water has plenty of empty room, so sugar crystals zoom off the pile fast. As the water gets sweeter and crowded, it gets harder for more crystals to dissolve until the water is completely full.',
      analogies: [
        'Stirring harder raises k—like speeding up the break-off dance.',
        'Hotter water lifts the saturation ceiling so even more sugar fits in.',
      ],
      keyTakeaways: [
        'Empty room left = (C_sat − C), which drives the dissolving speed.',
        'At equilibrium, the crystal pile settles and dC/dt approaches zero.',
        'This is the mirror image of cooling coffee—growing up to a ceiling!',
      ],
    },
    examMode: {
      headline: 'Noyes–Whitney First-Order Approach to Equilibrium',
      summary:
        'Modeling mass transfer as dC/dt = k(C_sat − C) gives C(t) = C_sat − (C_sat − C₀)e⁻ᵏᵗ. The concentration gap (C_sat − C) decays exponentially, creating a concave-down increasing curve.',
      analogies: [
        'Compare with Newton’s cooling: replace excess temperature with undersaturation deficit.',
        'Characteristic time constant τ = 1/k reaches 63.2% of saturation.',
      ],
      keyTakeaways: [
        'At t = τ = 1/k, C(τ) = C_sat − (C_sat − C₀)/e.',
        'By t = 3τ, ~95% of the saturation gap has closed.',
        'd²C/dt² = −k²(C_sat − C₀)e⁻ᵏᵗ < 0, confirming diminishing returns.',
      ],
    },
    estimatedMinutes: 8,
  },
  {
    id: 'tank',
    number: 4,
    title: 'Filling & Draining a Tank',
    shortTitle: 'Tank Integrals',
    subtitle: 'Accumulation and Riemann sums (Left, Right, Midpoint, Trapezoid)',
    category: 'Integrals',
    difficulty: 'Beginner',
    dimension: '2D',
    accentColor: '#14b8a6',
    equationLatex: 'V(t) = V_0 + \\int_0^t r(\\tau)\\,d\\tau',
    secondaryLatex: 'r(t) = Q_{\\text{in}} + A\\sin(\\omega t) - Q_{\\text{out}}',
    timeDomain: { min: 0, max: 12, defaultT: 8, unit: 's' },
    parameters: [
      {
        key: 'inflow',
        label: 'Base Inflow Rate',
        symbolLatex: 'Q_{\\text{in}}',
        unit: 'L/s',
        min: 0,
        max: 12,
        step: 0.5,
        defaultValue: 6,
        description: 'Steady flow entering through the top pipe.',
      },
      {
        key: 'amplitude',
        label: 'Valve Wave Amp',
        symbolLatex: 'A',
        unit: 'L/s',
        min: 0,
        max: 8,
        step: 0.5,
        defaultValue: 4,
        description: 'How strongly the inlet valve pulses open and shut.',
      },
      {
        key: 'frequency',
        label: 'Pulse Frequency',
        symbolLatex: '\\omega',
        unit: 'rad/s',
        min: 0.2,
        max: 2.5,
        step: 0.1,
        defaultValue: 0.9,
        description: 'How quickly the inflow valve cycles.',
      },
      {
        key: 'drainRate',
        label: 'Outflow Drain Rate',
        symbolLatex: 'Q_{\\text{out}}',
        unit: 'L/s',
        min: 0,
        max: 10,
        step: 0.5,
        defaultValue: 3.5,
        description: 'Constant drain leaving from the bottom pipe.',
      },
      {
        key: 'initialVolume',
        label: 'Starting Water',
        symbolLatex: 'V_0',
        unit: 'L',
        min: 0,
        max: 40,
        step: 2,
        defaultValue: 10,
        description: 'Water volume inside the tank at t = 0.',
      },
      {
        key: 'nRects',
        label: 'Riemann Partitions',
        symbolLatex: 'n',
        unit: 'slices',
        min: 2,
        max: 80,
        step: 1,
        defaultValue: 8,
        description: 'Number of rectangles or trapezoids approximating the integral.',
      },
    ],
    options: [
      {
        key: 'riemannMethod',
        label: 'Approximation Rule',
        defaultValue: 'midpoint',
        choices: [
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
          { value: 'midpoint', label: 'Midpoint' },
          { value: 'trapezoid', label: 'Trapezoid' },
        ],
      },
    ],
    toggles: [
      {
        key: 'showRiemann',
        label: 'Show Riemann Slices',
        defaultValue: true,
        description: 'Overlay approximating rectangles/trapezoids on the rate graph.',
      },
      {
        key: 'showExactFill',
        label: 'Show Exact Shaded Area',
        defaultValue: true,
        description: 'Highlight the true signed integral area under r(t).',
      },
      {
        key: 'showPipes',
        label: 'Show Animated Pipes',
        defaultValue: true,
        description: 'Animate water streams proportional to inflow/outflow.',
      },
    ],
    kidMode: {
      headline: 'Every drop added builds up the area under the graph!',
      summary:
        'When the flow curve is above zero, the tank fills up (teal water!). When it dips below zero, more water drains out than enters (coral dip!). Stacking skinny rectangles under the curve lets us measure total water.',
      analogies: [
        'Each rectangle is one short burst of water: rate × time.',
        'Skinny slices match the smooth curve way better than chunky wide blocks!',
      ],
      keyTakeaways: [
        'Area above the axis adds water; area below removes water.',
        'Midpoint and Trapezoid rules beat Left and Right at the same slice count.',
        'As n grows bigger, the error % shrinks toward zero.',
      ],
    },
    examMode: {
      headline: 'Definite Integrals, Signed Area & Convergence',
      summary:
        'The Fundamental Theorem of Calculus connects net volume change to the integral of net flow rate: ΔV = ∫₀ᵗ r(τ) dτ. Riemann sums Rₙ converge to the exact definite integral as Δτ = t/n → 0.',
      analogies: [
        'Left/Right error scales as O(1/n); Midpoint & Trapezoid error scales as O(1/n²).',
        'Whenever r(t) changes from positive to negative, V(t) hits a local maximum.',
      ],
      keyTakeaways: [
        'Midpoint rule typically has half the error magnitude of the Trapezoid rule.',
        'Net signed area can cancel positive and negative regions.',
        'Watch V(t) flatten instantaneously whenever r(t) = 0.',
      ],
    },
    estimatedMinutes: 10,
  },
  {
    id: 'pendulum',
    number: 5,
    title: 'Pendulum & Harmonic Motion',
    shortTitle: 'Pendulum',
    subtitle: 'Chain rule trig derivatives synced with phase space (x, v)',
    category: 'Derivatives',
    difficulty: 'Intermediate',
    dimension: '2D',
    accentColor: '#a855f7',
    equationLatex: 'x(t) = A e^{-bt}\\cos(\\omega t + \\phi)',
    secondaryLatex: 'v(t) = \\frac{dx}{dt}, \\qquad a(t) = \\frac{d^2x}{dt^2}',
    timeDomain: { min: 0, max: 14, defaultT: 4.5, unit: 's' },
    parameters: [
      {
        key: 'amplitude',
        label: 'Amplitude',
        symbolLatex: 'A',
        unit: 'm',
        min: 0.5,
        max: 3.0,
        step: 0.1,
        defaultValue: 2.0,
        description: 'Maximum swing distance from the center.',
      },
      {
        key: 'omega',
        label: 'Angular Frequency',
        symbolLatex: '\\omega',
        unit: 'rad/s',
        min: 0.5,
        max: 4.0,
        step: 0.1,
        defaultValue: 2.0,
        description: 'How quickly the pendulum swings back and forth.',
      },
      {
        key: 'phase',
        label: 'Phase Shift',
        symbolLatex: '\\phi',
        unit: 'rad',
        min: -3.14,
        max: 3.14,
        step: 0.1,
        defaultValue: 0,
        description: 'Slides the starting position along the wave.',
      },
      {
        key: 'damping',
        label: 'Air Damping',
        symbolLatex: 'b',
        unit: 's⁻¹',
        min: 0,
        max: 0.5,
        step: 0.02,
        defaultValue: 0.06,
        description: 'Friction slowing the swing into a spiral in phase space.',
      },
    ],
    toggles: [
      {
        key: 'showPhaseSpace',
        label: 'Show Phase Space (x, v)',
        defaultValue: true,
        description: 'Plot velocity against position to see loops and spirals.',
      },
      {
        key: 'showDerivOverlays',
        label: 'Overlay v(t) & a(t)',
        defaultValue: true,
        description: 'Compare cosine position with shifted sine velocity.',
      },
      {
        key: 'showEnergyBar',
        label: 'Show Energy Bars',
        defaultValue: true,
        description: 'Watch kinetic and potential energy trade places.',
      },
    ],
    kidMode: {
      headline: 'Swings trade height for speed over and over!',
      summary:
        'At the highest tip of a swing, the bob freezes for a tiny instant (speed = 0). At the very bottom, it moves the fastest! Turning on air friction makes the phase-space ring spiral inward toward rest.',
      analogies: [
        'Velocity is a shifted copy of position—always one quarter-turn ahead.',
        'With zero damping, the phase loop draws a perfect glowing oval forever.',
      ],
      keyTakeaways: [
        'Bigger ω means faster swings AND much bigger top speed (ω·A)!',
        'Top of swing = max potential energy, zero kinetic energy.',
        'Adding damping b > 0 makes the swing lose energy smoothly.',
      ],
    },
    examMode: {
      headline: 'Chain Rule & Product Rule in Oscillators',
      summary:
        'Differentiating x(t) = A cos(ωt + φ) pulls out a factor of ω via the chain rule: v(t) = −Aω sin(ωt + φ), a(t) = −ω²x(t). With damping b > 0, the product rule yields a spiral trajectory in the (x, v) phase plane.',
      analogies: [
        'Peak velocity scales linearly with ω; peak acceleration scales quadratically with ω².',
        'Undamped orbits preserve total mechanical energy E = ½v² + ½ω²x².',
      ],
      keyTakeaways: [
        'Period T = 2π/ω is independent of amplitude in the linear small-angle regime.',
        'Phase portrait is an ellipse for b = 0 and a stable focus spiral for b > 0.',
        'Velocity leads displacement by −π/2 (negative sine vs cosine).',
      ],
    },
    estimatedMinutes: 9,
  },
  {
    id: 'population',
    number: 6,
    title: 'Population & Epidemic Curve',
    shortTitle: 'Logistic Growth',
    subtitle: 'Logistic ODE with habitat grid, peak growth inflection, and carrying capacity',
    category: 'Diff Eq',
    difficulty: 'Intermediate',
    dimension: '2D',
    accentColor: '#10b981',
    equationLatex: '\\frac{dP}{dt} = rP\\left(1 - \\frac{P}{K}\\right)',
    secondaryLatex: 'P(t) = \\frac{K}{1 + \\left(\\frac{K-P_0}{P_0}\\right)e^{-rt}}',
    timeDomain: { min: 0, max: 30, defaultT: 10, unit: 'days' },
    parameters: [
      {
        key: 'p0',
        label: 'Initial Population',
        symbolLatex: 'P_0',
        unit: 'ind.',
        min: 2,
        max: 120,
        step: 2,
        defaultValue: 12,
        description: 'Starting individuals inside the habitat.',
      },
      {
        key: 'k',
        label: 'Carrying Capacity',
        symbolLatex: 'K',
        unit: 'ind.',
        min: 80,
        max: 400,
        step: 10,
        defaultValue: 240,
        description: 'Maximum population the habitat resources can sustain.',
      },
      {
        key: 'r',
        label: 'Growth Rate r',
        symbolLatex: 'r',
        unit: 'day⁻¹',
        min: 0.08,
        max: 0.7,
        step: 0.02,
        defaultValue: 0.32,
        description: 'Intrinsic growth factor when resources are abundant.',
      },
    ],
    toggles: [
      {
        key: 'showInflection',
        label: 'Mark Peak Growth (K/2)',
        defaultValue: true,
        description: 'Highlight the inflection point where dP/dt reaches its maximum.',
      },
      {
        key: 'showRateCurve',
        label: 'Show dP/dt Bell Curve',
        defaultValue: true,
        description: 'Display the symmetric growth-rate curve beneath the S-curve.',
      },
      {
        key: 'showCapacity',
        label: 'Show Capacity Ceiling K',
        defaultValue: true,
        description: 'Draw the horizontal dashed plateau at P = K.',
      },
    ],
    kidMode: {
      headline: 'Slow start, super boom, then leveling off!',
      summary:
        'At first there are only a few creatures, so growth is slow. Then the boom hits—fastest right when the habitat is HALF full! After that, space gets tight and the population levels gently into the carrying capacity.',
      analogies: [
        'Each glowing dot in the habitat represents a live creature/case.',
        'The bell curve peak lines up right under the halfway mark of the S-curve.',
      ],
      keyTakeaways: [
        'Fastest daily growth happens at P = K/2.',
        'Higher r makes the S-curve shoot up much sooner.',
        'If P₀ starts above K, the population shrinks down to K.',
      ],
    },
    examMode: {
      headline: 'Autonomous Logistic Differential Equation',
      summary:
        'The autonomous ODE dP/dt = rP(1 − P/K) balances exponential growth (rP) against crowding (1 − P/K). Differentiating shows dP/dt is maximized at the inflection point P = K/2 with peak rate rK/4.',
      analogies: [
        'Equilibria lie at P* = 0 (unstable) and P* = K (asymptotically stable).',
        'Phase line arrows point upward on (0, K) and downward for P > K.',
      ],
      keyTakeaways: [
        'Inflection time t* = ln((K − P₀)/P₀) / r.',
        'Maximum growth rate max(dP/dt) = rK/4 occurs at P = K/2.',
        'Curvature flips from concave up (P < K/2) to concave down (P > K/2).',
      ],
    },
    estimatedMinutes: 9,
  },
  {
    id: 'revolution',
    number: 7,
    title: 'Spinning Vase / Solids of Revolution',
    shortTitle: '3D Revolution',
    subtitle: 'Revolve any editable curve y = f(x) into 3D disks, washers, or shells',
    category: 'Integrals',
    difficulty: 'Advanced',
    dimension: '3D',
    accentColor: '#ec4899',
    equationLatex: 'V_x = \\pi\\int_a^b [f(x)]^2\\,dx, \\qquad V_y = 2\\pi\\int_a^b x|f(x)|\\,dx',
    secondaryLatex: 'S = 2\\pi\\int_a^b |f(x)|\\sqrt{1 + [f\'(x)]^2}\\,dx',
    timeDomain: { min: 0, max: 1, defaultT: 1, unit: 'rev' },
    parameters: [
      {
        key: 'a',
        label: 'Lower Bound a',
        symbolLatex: 'a',
        min: 0,
        max: 2.5,
        step: 0.1,
        defaultValue: 0.2,
        description: 'Start of the revolved interval along x.',
      },
      {
        key: 'b',
        label: 'Upper Bound b',
        symbolLatex: 'b',
        min: 1.0,
        max: 5.0,
        step: 0.1,
        defaultValue: 3.6,
        description: 'End of the revolved interval along x.',
      },
      {
        key: 'nSlices',
        label: 'Slice Count n',
        symbolLatex: 'n',
        min: 2,
        max: 48,
        step: 1,
        defaultValue: 12,
        description: 'Increase n to morph chunky slices into a smooth vase.',
      },
    ],
    options: [
      {
        key: 'axis',
        label: 'Rotation Axis',
        defaultValue: 'x',
        choices: [
          { value: 'x', label: 'X-Axis (Disks)' },
          { value: 'y', label: 'Y-Axis (Shells)' },
        ],
      },
    ],
    textParams: [
      {
        key: 'formula',
        label: 'Profile Curve y = f(x)',
        placeholder: '1.1 + 0.45*sin(1.8*x)',
        defaultValue: '1.1 + 0.45*sin(1.8*x)',
        presets: [
          { label: 'Amphora Vase', value: '1.1 + 0.45*sin(1.8*x)' },
          { label: 'Paraboloid', value: 'sqrt(x)' },
          { label: 'Wine Goblet', value: '0.25 + 0.12*(x-1.8)^2' },
          { label: 'Cone', value: '0.45*x + 0.1' },
          { label: 'Horn', value: '1.2/(x + 0.5)' },
        ],
      },
    ],
    toggles: [
      {
        key: 'showSmoothSolid',
        label: 'Show Smooth Mesh',
        defaultValue: true,
        description: 'Render the exact translucent revolved surface.',
      },
      {
        key: 'showSlices',
        label: 'Show Disk / Shell Slices',
        defaultValue: true,
        description: 'Overlay discrete volume slices matching count n.',
      },
      {
        key: 'showProfile',
        label: 'Highlight Generator Curve',
        defaultValue: true,
        description: 'Keep the original 2D profile line glowing on the mesh.',
      },
      {
        key: 'wireframe',
        label: 'Wireframe Overlay',
        defaultValue: false,
        description: 'Inspect mesh topology and curvature lines.',
      },
    ],
    kidMode: {
      headline: 'Spin a flat drawing on a pottery wheel!',
      summary:
        'Draw a wiggly edge line, then spin it all the way around a stick to build a 3D vase! You can stack coin slices (disks) or paper tubes (shells) inside to measure the exact volume.',
      analogies: [
        'Dragging the time scrubber spins the shape smoothly from 0° to 360°!',
        'More slices turn blocky LEGO stacks into a smooth glass vase.',
      ],
      keyTakeaways: [
        'Drag to orbit and scroll to zoom around your 3D vase.',
        'Switch between X-Axis disks and Y-Axis cylindrical shells.',
        'Type any curve formula to invent your own pottery shape.',
      ],
    },
    examMode: {
      headline: 'Disk Method, Washer Method & Cylindrical Shells',
      summary:
        'Revolving y = f(x) around the x-axis sums circular disks of volume π[f(x)]²Δx. Revolving around the y-axis sums cylindrical shells of volume 2πx|f(x)|Δx. Watch the discrete approximation error drop as n increases.',
      analogies: [
        'Disk method slices perpendicular to the axis of rotation.',
        'Shell method slices parallel to the axis of rotation.',
      ],
      keyTakeaways: [
        'Compare exact Simpson integral volume against discrete midpoint slice sum.',
        'Surface area uses arc length factor ds = √(1 + (f\'(x))²) dx.',
        'Try y = √x on [0, 4] around x-axis to verify V = 8π ≈ 25.133.',
      ],
    },
    estimatedMinutes: 12,
  },
  {
    id: 'mountain',
    number: 8,
    title: 'Mountain Hike & Gradient Descent',
    shortTitle: '3D Gradient',
    subtitle: 'Interactive 3D terrain z = f(x, y), partial slices, and −∇f hiker path',
    category: 'Multivariable',
    difficulty: 'Advanced',
    dimension: '3D',
    accentColor: '#f59e0b',
    equationLatex: '\\nabla f(x, y) = \\left\\langle \\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y} \\right\\rangle',
    secondaryLatex: '\\vec{p}_{k+1} = \\vec{p}_k - \\eta\\,\\nabla f(\\vec{p}_k)',
    timeDomain: { min: 0, max: 30, defaultT: 12, unit: 'step' },
    parameters: [
      {
        key: 'startX',
        label: 'Hiker Start X',
        symbolLatex: 'x_0',
        min: -3.2,
        max: 3.2,
        step: 0.1,
        defaultValue: 2.2,
        description: 'Initial east-west coordinate on the mountain.',
      },
      {
        key: 'startY',
        label: 'Hiker Start Y',
        symbolLatex: 'y_0',
        min: -3.2,
        max: 3.2,
        step: 0.1,
        defaultValue: 1.8,
        description: 'Initial north-south coordinate on the mountain.',
      },
      {
        key: 'learningRate',
        label: 'Step Size η',
        symbolLatex: '\\eta',
        min: 0.03,
        max: 0.35,
        step: 0.01,
        defaultValue: 0.12,
        description: 'How far the hiker steps downhill each iteration.',
      },
    ],
    textParams: [
      {
        key: 'formula',
        label: 'Terrain Height z = f(x, y)',
        placeholder: '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)',
        defaultValue: '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)',
        presets: [
          { label: 'Rolling Hills', value: '0.18*(x^2 + y^2) + 0.8*sin(x)*cos(y)' },
          { label: 'Parabolic Bowl', value: '0.22*(x^2 + y^2) - 1.2' },
          { label: 'Saddle Pass', value: '0.2*(x^2 - y^2)' },
          { label: 'Ripple Peak', value: '1.6*cos(sqrt(x^2 + y^2)*1.5)*exp(-0.12*(x^2 + y^2))' },
        ],
      },
    ],
    toggles: [
      {
        key: 'showContours',
        label: 'Show Contour Floor Map',
        defaultValue: true,
        description: 'Project topographic elevation rings below the terrain.',
      },
      {
        key: 'showGradientArrow',
        label: 'Show ∇f Ascent Arrow',
        defaultValue: true,
        description: 'Display the steepest uphill (orange) and downhill (cyan) vectors.',
      },
      {
        key: 'showSliceX',
        label: 'Slice Plane ∂z/∂x',
        defaultValue: false,
        description: 'Show vertical cross-section plane parallel to the X-axis.',
      },
      {
        key: 'showSliceY',
        label: 'Slice Plane ∂z/∂y',
        defaultValue: false,
        description: 'Show vertical cross-section plane parallel to the Y-axis.',
      },
    ],
    kidMode: {
      headline: 'Roll a glowing ball straight downhill to the valley!',
      summary:
        'Imagine standing on a 3D mountain in the fog. If you feel which way the ground drops fastest beneath your boots, that direction is negative gradient (−∇f). Take small steps downhill and you reach the lowest valley!',
      analogies: [
        'Orange arrow points straight uphill; cyan arrow rolls downhill.',
        'Contour rings on the floor are like a hiker’s trail map.',
      ],
      keyTakeaways: [
        'Try moving Start X/Y to land in different valleys.',
        'If step size η is too huge, the hiker can bounce past the valley!',
        'Toggle the X and Y glass planes to slice the mountain open.',
      ],
    },
    examMode: {
      headline: 'Partial Derivatives, Gradients & Optimization',
      summary:
        'The gradient ∇f(x, y) = ⟨f_x, f_y⟩ points in the direction of greatest directional derivative and stands perpendicular to level contour curves. Gradient descent iteratively minimizes f(x, y) along −∇f.',
      analogies: [
        'This is the exact optimization algorithm that trains modern neural networks.',
        'Saddle points have ∇f = 0 yet fail to be local extrema.',
      ],
      keyTakeaways: [
        'Directional derivative D_u f = ∇f · u achieves maximum ||∇f|| along u = ∇f/||∇f||.',
        'Partial derivative ∂z/∂x equals the tangent slope inside the fixed-y slice plane.',
        'Observe local minima vs. saddle behavior across presets.',
      ],
    },
    estimatedMinutes: 14,
  },
];

export const MODULE_MAP: Record<ModuleId, ModuleDefinition> = MODULES.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<ModuleId, ModuleDefinition>
);

export function getDefaultParams(mod: ModuleDefinition): {
  params: Record<string, number>;
  toggles: Record<string, boolean>;
  options: Record<string, string>;
  textParams: Record<string, string>;
} {
  const params: Record<string, number> = {};
  for (const p of mod.parameters) params[p.key] = p.defaultValue;

  const toggles: Record<string, boolean> = {};
  for (const t of mod.toggles) toggles[t.key] = t.defaultValue;

  const options: Record<string, string> = {};
  for (const o of mod.options ?? []) options[o.key] = o.defaultValue;

  const textParams: Record<string, string> = {};
  for (const tp of mod.textParams ?? []) textParams[tp.key] = tp.defaultValue;

  return { params, toggles, options, textParams };
}
