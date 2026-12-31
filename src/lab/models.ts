/** The maths behind the data page. No drawing here. */
import raw from "./data.json";
import grid from "./risk-grid.json";

export type Song = { name: string | null; artist: string | null; streams: number; features: number[] };
export const SONGS: Song[] = (raw.songs as (string | number | null)[][]).map(([name, artist, streams, ...features]) => ({
  name: name as string | null, artist: artist as string | null, streams: streams as number, features: features as number[],
}));
/** x, y, speed, throttle, brake, gear, g at 20 samples a second */
export const LAP = raw.lap as number[][];
export const CORNERS = raw.corners as [string, number, number][];
export const LAP_TIME = raw.lapTime;
export type Launch = { flight: number; payload: number; landed: number; date: string; orbit: string };
export const LAUNCHES: Launch[] = (raw.launches as (string | number)[][]).map(([flight, payload, landed, date, orbit]) => ({ flight, payload, landed, date, orbit }) as Launch);

// ── Songs: standardise, find the three directions that vary most, then group ──
const WORDS: [string, string][] = [["danceable", "hard to dance to"], ["happy", "sad"], ["energetic", "calm"], ["acoustic", "electronic"], ["live-sounding", "studio-made"], ["wordy", "melodic"], ["fast", "slow"]];
const F = WORDS.length;
const mean = Array.from({ length: F }, (_, k) => SONGS.reduce((s, x) => s + x.features[k], 0) / SONGS.length);
const sd = mean.map((m, k) => Math.sqrt(SONGS.reduce((s, x) => s + (x.features[k] - m) ** 2, 0) / SONGS.length));
const Z = SONGS.map((s) => s.features.map((v, k) => (v - mean[k]) / sd[k]));

export function songPositions() {
  const rows = Z.map((r) => [...r]);
  const axes: number[][] = [];
  for (let a = 0; a < 3; a++) {
    let v = Array.from({ length: F }, (_, k) => Math.sin(k * 2.1 + a + 1));
    for (let it = 0; it < 80; it++) {
      const next = new Array(F).fill(0);
      for (const r of rows) { const d = r.reduce((s, x, k) => s + x * v[k], 0); r.forEach((x, k) => (next[k] += d * x)); }
      const n = Math.hypot(...next);
      v = next.map((x) => x / n);
    }
    axes.push(v);
    for (const r of rows) { const d = r.reduce((s, x, k) => s + x * v[k], 0); r.forEach((_, k) => (r[k] -= d * v[k])); }
  }
  return Z.map((r) => axes.map((v) => r.reduce((s, x, k) => s + x * v[k], 0)));
}

const dist = (a: number[], b: number[]) => a.reduce((s, x, k) => s + (x - b[k]) ** 2, 0);

/** k-means, one round at a time so it can be watched. */
export class Groups {
  centres: number[][];
  of = new Array(SONGS.length).fill(0);
  constructor(public k: number) {
    // Start from songs that are far apart, so the same k always gives the same groups
    this.centres = [Z[0]];
    while (this.centres.length < k) this.centres.push(Z.reduce((best, r) => (Math.min(...this.centres.map((c) => dist(c, r))) > Math.min(...this.centres.map((c) => dist(c, best))) ? r : best)));
    this.centres = this.centres.map((c) => [...c]);
    this.assign();
  }
  private assign() {
    let moved = 0;
    Z.forEach((r, i) => {
      let g = 0;
      this.centres.forEach((c, j) => { if (dist(c, r) < dist(this.centres[g], r)) g = j; });
      if (g !== this.of[i]) { this.of[i] = g; moved++; }
    });
    return moved;
  }
  /** Returns how many songs changed group. */
  step() {
    this.centres = this.centres.map((c, j) => {
      const mine = Z.filter((_, i) => this.of[i] === j);
      return mine.length ? c.map((_, f) => mine.reduce((s, r) => s + r[f], 0) / mine.length) : c;
    });
    return this.assign();
  }
  names() {
    return this.centres.map((c, j) => {
      const top = c.map((z, f) => [z, f]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 2);
      return { count: this.of.filter((g) => g === j).length, words: top.map(([z, f]) => WORDS[f][z > 0 ? 0 : 1]).join(", ") };
    });
  }
}

// ── Launches: logistic regression, trained in front of the visitor ──
const scale = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return { m, s: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) }; };
const fs = scale(LAUNCHES.map((l) => l.flight));
const ps = scale(LAUNCHES.map((l) => l.payload));
const inputs = (flight: number, payload: number) => {
  const f = (flight - fs.m) / fs.s, p = (payload - ps.m) / ps.s;
  return [1, f, p, f * p, f * f, p * p];
};
const X = LAUNCHES.map((l) => inputs(l.flight, l.payload));

export class LandingModel {
  w = [0, 0, 0, 0, 0, 0];
  rounds = 0;
  predict(flight: number, payload: number) {
    return 1 / (1 + Math.exp(-inputs(flight, payload).reduce((s, x, k) => s + x * this.w[k], 0)));
  }
  train(rounds: number) {
    for (let r = 0; r < rounds; r++) {
      const g = this.w.map((w, k) => (k ? 0.01 * w : 0));
      X.forEach((x, i) => {
        const e = 1 / (1 + Math.exp(-x.reduce((s, v, k) => s + v * this.w[k], 0))) - LAUNCHES[i].landed;
        x.forEach((v, k) => (g[k] += (e * v) / X.length));
      });
      this.w = this.w.map((w, k) => w - 0.3 * g[k]);
      this.rounds++;
    }
  }
  correct() { return LAUNCHES.filter((l) => (this.predict(l.flight, l.payload) > 0.5 ? 1 : 0) === l.landed).length; }
}

// ── Delay risk: 80% confidence finish, from the simulator on the planning page ──
export const SUPPLY = [5, 80] as const;
export const SITE = [5, 60] as const;
export function finishDays(supply: number, site: number) {
  const a = Math.min(Math.max((supply - 5) / 5, 0), 15), b = Math.min(Math.max((site - 5) / 5, 0), 11);
  const i = Math.min(Math.floor(a), 14), j = Math.min(Math.floor(b), 10), u = a - i, v = b - j;
  return (grid[i][j] * (1 - v) + grid[i][j + 1] * v) * (1 - u) + (grid[i + 1][j] * (1 - v) + grid[i + 1][j + 1] * v) * u;
}
