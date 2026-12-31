/** Monte Carlo schedule risk on a small, made-up data centre programme. */
export interface Activity {
  id: string;
  name: string;
  days: number;
  after: string[];
  risk: "supply" | "site" | "other";
}

// Listed in logic order: every predecessor appears before its successor.
export const PROGRAMME: Activity[] = [
  { id: "design", name: "Design and approvals", days: 60, after: [], risk: "other" },
  { id: "equipment", name: "Long-lead equipment", days: 110, after: ["design"], risk: "supply" },
  { id: "hvac", name: "Cooling pipework and ducts", days: 80, after: ["design"], risk: "site" },
  { id: "containment", name: "Containment", days: 70, after: ["design"], risk: "site" },
  { id: "cabling", name: "Cabling", days: 75, after: ["containment"], risk: "site" },
  { id: "racks", name: "Racks and network equipment", days: 30, after: ["equipment", "containment"], risk: "site" },
  { id: "plant", name: "Cooling and power plant", days: 45, after: ["equipment", "hvac"], risk: "site" },
  { id: "devices", name: "Devices and terminations", days: 45, after: ["cabling", "racks"], risk: "site" },
  { id: "precom", name: "Pre-commissioning", days: 20, after: ["devices", "plant"], risk: "other" },
  { id: "ist", name: "Integrated systems testing", days: 25, after: ["precom"], risk: "other" },
  { id: "handover", name: "Handover", days: 10, after: ["ist"], risk: "other" },
];

export const RUNS = 5000;
const WEEK = 7;

export interface RiskResult {
  plannedWeek: number;
  /** Share of runs that finish by the planned day, 0 to 100. */
  onTime: number;
  p50Week: number;
  p80Week: number;
  /** The same date before rounding up to a week, for drawing a smooth surface. */
  p80Days: number;
  bins: { week: number; share: number }[];
  driver: { name: string; critical: number };
}

// Small seeded generator, so the same settings always give the same answer.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function triangular(u: number, min: number, mode: number, max: number) {
  const cut = (mode - min) / (max - min);
  return u < cut ? min + Math.sqrt(u * (max - min) * (mode - min)) : max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}

/** Forward pass, then walk back along whichever predecessor drove each start. */
export function schedule(durations: number[]) {
  const index = new Map(PROGRAMME.map((a, i) => [a.id, i]));
  const starts: number[] = [];
  const finish: number[] = [];
  const drivenBy: number[] = [];
  PROGRAMME.forEach((a, i) => {
    let start = 0;
    let by = -1;
    for (const p of a.after) {
      const k = index.get(p)!;
      if (finish[k] > start) { start = finish[k]; by = k; }
    }
    starts[i] = start;
    finish[i] = start + durations[i];
    drivenBy[i] = by;
  });
  const path: number[] = [];
  for (let i = PROGRAMME.length - 1; i >= 0; i = drivenBy[i]) path.push(i);
  return { total: finish[PROGRAMME.length - 1], path, starts, finish };
}

/** supply and site: the worst-case overrun, as a percentage of planned duration. */
export function simulate(supply: number, site: number): RiskResult {
  const random = rng(20260813);
  const worst = { supply: supply / 100, site: site / 100, other: 0.15 };
  const planned = schedule(PROGRAMME.map((a) => a.days)).total;
  const totals: number[] = [];
  const critical = PROGRAMME.map(() => 0);
  const delay = PROGRAMME.map(() => 0);

  for (let r = 0; r < RUNS; r++) {
    const d = PROGRAMME.map((a) => a.days * triangular(random(), 0.95, 1, 1 + Math.max(worst[a.risk], 0.01)));
    const { total, path } = schedule(d);
    totals.push(total);
    for (const i of path) {
      critical[i]++;
      delay[i] += d[i] - PROGRAMME[i].days;
    }
  }

  totals.sort((a, b) => a - b);
  const at = (p: number) => Math.ceil(totals[Math.floor(RUNS * p)] / WEEK);
  const first = Math.min(Math.floor(planned / WEEK) - 1, Math.ceil(totals[0] / WEEK));
  const last = Math.ceil(totals[RUNS - 1] / WEEK);
  const bins = Array.from({ length: last - first + 1 }, (_, k) => ({ week: first + k, share: 0 }));
  for (const t of totals) bins[Math.ceil(t / WEEK) - first].share += 100 / RUNS;

  const top = delay.indexOf(Math.max(...delay));
  return {
    plannedWeek: Math.ceil(planned / WEEK),
    onTime: (totals.filter((t) => t <= planned).length / RUNS) * 100,
    p50Week: at(0.5),
    p80Week: at(0.8),
    p80Days: totals[Math.floor(RUNS * 0.8)],
    bins,
    driver: { name: PROGRAMME[top].name, critical: (critical[top] / RUNS) * 100 },
  };
}
