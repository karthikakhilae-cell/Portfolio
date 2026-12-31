import * as THREE from "three";
import { finishDays, Groups, LandingModel, LAP, LAUNCHES, SITE, SONGS, songPositions, SUPPLY } from "./models";
import type { MiniGPT } from "./gpt";

export type Stage = "songs" | "groups" | "lap" | "gpt" | "launches" | "risk";
export interface Hover { x: number; y: number; title: string; text: string }

/** Every stage is drawn with the same particles, so one dataset flies apart and becomes the next. */
const N = 6600;
const WINDOW = 24; // letters of context shown
const LINKS = 4; // strongest links per letter
const BEADS = 13; // particles along each link
const GRID = 80;
const SHEET = 70;
const FALL = 18; // particles in each launch's error line

const C = (hex: string) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return [c.r, c.g, c.b] as const; };
type RGB = readonly [number, number, number];
export const PALETTE = ["#E0A83E", "#5FB8A4", "#E07F63", "#9DB4E0", "#B7C98F", "#C99BC4"];
const GROUP = PALETTE.map(C);
const COLD = C("#E07F63"), MID = C("#E0A83E"), WARM = C("#5FB8A4"), SAGE = C("#9AAA80"), CREAM = C("#F2F0E8");
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ramp = (t: number): RGB => (t < 0.5 ? mix(COLD, MID, t * 2) : mix(MID, WARM, t * 2 - 1));
const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
const noise = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// half: how far each shape reaches sideways, so the camera can back off until it fits
const VIEWS: Record<Stage, { yaw: number; pitch: number; half: number; y: number; spin: number }> = {
  songs: { yaw: 0.4, pitch: 0.25, half: 4.4, y: 0, spin: 0.05 },
  groups: { yaw: 0.9, pitch: 0.3, half: 4.9, y: 0, spin: 0.035 },
  lap: { yaw: -0.35, pitch: 0.62, half: 7.6, y: 0, spin: 0 },
  gpt: { yaw: 0, pitch: 0.3, half: 5.7, y: 0.3, spin: 0 },
  launches: { yaw: -0.5, pitch: 0.36, half: 6.7, y: -0.2, spin: 0 },
  risk: { yaw: -0.62, pitch: 0.42, half: 6.5, y: 0, spin: 0 },
};

// Lap: metres to scene units, long side across
const xs = LAP.map((f) => f[0]), ys = LAP.map((f) => f[1]);
const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
const LAP_SCALE = 11.5 / (Math.max(...ys) - Math.min(...ys));
const lapAt = (i: number) => { const f = LAP[i]; return [(f[1] - cy) * LAP_SCALE, (f[2] - 60) / 130 - 0.9, (f[0] - cx) * LAP_SCALE] as const; };

const launchX = (flight: number) => ((flight - 50) / 45) * 4.8;
const launchZ = (payload: number) => 3.2 - (payload / 16000) * 6.4;
const chanceY = (p: number) => (p - 0.5) * 4;
const riskAt = (u: number, v: number) => {
  const days = finishDays(SUPPLY[0] + u * (SUPPLY[1] - SUPPLY[0]), SITE[0] + v * (SITE[1] - SITE[0]));
  return { days, x: (u - 0.5) * 9, y: ((days - 307) / 66) * 5.4 - 2.6, z: (0.5 - v) * 7, t: (days - 312) / 60 };
};

const VERT = `
attribute vec3 tint; attribute float size; uniform float scale; varying vec3 vTint;
void main() {
  vTint = tint;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(size * scale / -p.z, 1.5, 90.0);
  gl_Position = projectionMatrix * p;
}`;
const FRAG = `
varying vec3 vTint;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float glow = exp(-d * d * 14.0) + 0.22 * pow(1.0 - d, 2.0);
  gl_FragColor = vec4(vTint * glow, 1.0);
}`;

function cloud(count: number) {
  const g = new THREE.BufferGeometry();
  const make = (n: number) => { const a = new THREE.BufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  g.setAttribute("position", make(3)); g.setAttribute("tint", make(3)); g.setAttribute("size", make(1));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { scale: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  return points;
}

class Label {
  sprite: THREE.Sprite;
  private text = "";
  private canvas = document.createElement("canvas");
  constructor(private height: number, private color = "#F2F0E8", private wide = false) {
    this.canvas.width = wide ? 768 : 96; this.canvas.height = 96;
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
    this.scale(1);
  }
  scale(k: number) { this.sprite.scale.set(this.height * k * (this.canvas.width / 96), this.height * k, 1); }
  set(text: string) {
    if (text === this.text) return this;
    this.text = text;
    const c = this.canvas.getContext("2d")!;
    c.clearRect(0, 0, this.canvas.width, 96);
    c.font = `500 ${this.wide ? 46 : 66}px Outfit, Inter, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = this.color;
    c.fillText(text, this.canvas.width / 2, 50);
    this.sprite.material.map!.needsUpdate = true;
    return this;
  }
}

export class LabScene {
  stage: Stage = "songs";
  groups = new Groups(4);
  landing = new LandingModel();
  onHover: (h: Hover | null) => void = () => {};
  onLap: (frame: number[]) => void = () => {};
  onTrain: (m: LandingModel) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  private points = cloud(N);
  private dust = cloud(900);
  private spark = cloud(60);
  private pos = this.points.geometry.attributes.position.array as Float32Array;
  private tint = this.points.geometry.attributes.tint.array as Float32Array;
  private size = this.points.geometry.attributes.size.array as Float32Array;
  private to = new Float32Array(N * 3);
  private toTint = new Float32Array(N * 3);
  private toSize = new Float32Array(N);
  private rate = Float32Array.from({ length: N }, (_, i) => 1.6 + noise(i, 1) * 3.2);
  private songs = songPositions();
  private view = { ...VIEWS.songs };
  private drag = { yaw: 0, pitch: 0 };
  private spun = 0;
  private since = 0; // seconds in this stage
  private time = 0;
  private lapTime = 0;
  private training = false;
  private grouped = 0;
  private gpt: MiniGPT | null = null;
  private letters = Array.from({ length: WINDOW }, () => new Label(0.62));
  private guesses = Array.from({ length: 5 }, () => new Label(1, "#E0A83E"));
  private letterGroup = new THREE.Group();
  private axes: Record<"launches" | "risk", THREE.Group>;
  private riskPin: [number, number] = [35, 25];
  private launchPin = 6000;
  private frame = 0;
  private last = 0;
  private running = false;
  private shift: [number, number] = [0, 0];
  private free = 1;
  private pointer: { x: number; y: number; id: number } | null = null;
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private calm: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.setClearColor("#100F0C");
    this.scene.add(this.dust, this.points, this.spark, this.letterGroup);
    this.letterGroup.add(...this.letters.map((l) => l.sprite), ...this.guesses.map((l) => l.sprite));
    this.axes = {
      launches: this.captions([["Landed", [-6, 2.1, 3.2]], ["Not recovered", [-6, -2.1, 3.2]], ["Early launches to later ones", [0, -2.6, 4.1]], ["Heavier payload", [6.2, -2.4, -1.5]]]),
      risk: this.captions([["Later equipment", [0.5, -3.1, 4.6]], ["Slower site work", [6.6, -1.9, 1.2]]]),
    };
    const d = this.dust.geometry.attributes;
    for (let i = 0; i < 900; i++) {
      const a = noise(i, 2) * Math.PI * 2, r = 9 + noise(i, 3) * 16, y = (noise(i, 4) - 0.5) * 20;
      d.position.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      const b = 0.12 + noise(i, 5) * 0.25;
      d.tint.setXYZ(i, b, b * 0.97, b * 0.88);
      d.size.setX(i, 0.05 + noise(i, 6) * 0.08);
    }
    for (let i = 0; i < N; i++) {
      const a = noise(i, 7) * Math.PI * 2, r = 5 + noise(i, 8) * 12;
      this.pos.set([Math.cos(a) * r, (noise(i, 9) - 0.5) * 14, Math.sin(a) * r], i * 3);
    }
    for (let i = 0; i < 60; i++) if (this.groups.step() === 0) break;
    this.listen();
    this.resize();
    this.go("songs");
  }

  private captions(items: [string, [number, number, number]][]) {
    const g = new THREE.Group();
    for (const [text, at] of items) { const l = new Label(0.52, "#B5B2A6", true).set(text); l.sprite.position.set(...at); g.add(l.sprite); }
    this.scene.add(g);
    return g;
  }

  // ── Stages ──
  go(stage: Stage) {
    if (stage === "launches" && this.stage !== stage) this.untrain(false);
    this.stage = stage;
    this.since = 0;
    this.drag = { yaw: 0, pitch: 0 };
    this.fill();
    if (this.calm) { this.pos.set(this.to); this.tint.set(this.toTint); this.size.set(this.toSize); this.view = { ...VIEWS[stage] }; }
    this.wake();
  }

  private put(i: number, x: number, y: number, z: number, c: RGB, light: number, size: number) {
    this.to[i * 3] = x; this.to[i * 3 + 1] = y; this.to[i * 3 + 2] = z;
    this.toTint[i * 3] = c[0] * light; this.toTint[i * 3 + 1] = c[1] * light; this.toTint[i * 3 + 2] = c[2] * light;
    this.toSize[i] = size;
  }

  private fill() {
    if (this.stage === "songs" || this.stage === "groups") this.fillSongs();
    if (this.stage === "lap") this.fillLap();
    if (this.stage === "gpt") this.fillGpt();
    if (this.stage === "launches") this.fillLaunches();
    if (this.stage === "risk") this.fillRisk();
  }

  private songAt(i: number): [number, number, number] {
    const p = this.songs[i].map((v) => v * 1.5);
    if (this.stage === "songs") return [p[0], p[1] * 0.85, p[2]];
    const c = this.centres[this.groups.of[i]];
    return [0, 1, 2].map((a) => c[a] * 1.55 + (p[a] - c[a]) * 0.62) as [number, number, number];
  }
  private centres: number[][] = [];

  private fillSongs() {
    this.centres = this.groups.centres.map((_, j) => {
      const mine = this.songs.filter((_, i) => this.groups.of[i] === j);
      return [0, 1, 2].map((a) => mine.reduce((s, p) => s + p[a] * 1.5, 0) / Math.max(mine.length, 1));
    });
    const each = Math.floor(N / SONGS.length);
    for (let i = 0; i < N; i++) {
      const s = i % SONGS.length, layer = Math.floor(i / SONGS.length);
      if (layer >= each) { this.put(i, 0, 0, 0, CREAM, 0, 0.01); continue; }
      const [x, y, z] = this.songAt(s);
      const big = Math.sqrt(SONGS[s].streams / 3700);
      const c = this.stage === "groups" ? GROUP[this.groups.of[s]] : mix(ramp(clamp(0.5 + this.songs[s][0] * 0.18)), CREAM, 0.25);
      if (layer === 0) this.put(i, x, y, z, c, 0.75 + big * 0.5, 0.16 + big * 0.62);
      else {
        // a little glitter around each song
        const r = (0.1 + big * 0.5) * (0.4 + noise(i, 11));
        const a = noise(i, 12) * 6.283, b = Math.acos(2 * noise(i, 13) - 1);
        this.put(i, x + r * Math.sin(b) * Math.cos(a), y + r * Math.cos(b), z + r * Math.sin(b) * Math.sin(a), c, 0.16 + big * 0.25, 0.05);
      }
    }
  }

  private fillLap() {
    const layers = 4;
    for (let i = 0; i < N; i++) {
      const f = i % LAP.length, layer = Math.floor(i / LAP.length);
      const [x, y, z] = lapAt(f);
      if (layer >= layers) { this.put(i, x, y, z, CREAM, 0, 0.01); continue; }
      const c = ramp(clamp((LAP[f][2] - 70) / 270));
      const floor = -1.1;
      this.put(i, x, layer === 0 ? y : floor + (y - floor) * (1 - layer / layers), z, c, layer === 0 ? 0.85 : 0.2 - layer * 0.04, layer === 0 ? 0.16 : 0.1);
    }
  }

  private fillLaunches() {
    for (let i = 0; i < N; i++) {
      if (i < SHEET * SHEET) {
        const u = (i % SHEET) / (SHEET - 1), v = Math.floor(i / SHEET) / (SHEET - 1);
        const p = this.landing.predict(5 + u * 90, v * 16000);
        this.put(i, launchX(5 + u * 90), chanceY(p), launchZ(v * 16000), ramp(p), 0.7, 0.115);
        continue;
      }
      const k = i - SHEET * SHEET, l = LAUNCHES[Math.floor(k / FALL)], j = k % FALL;
      if (!l) { this.put(i, 0, 0, 0, CREAM, 0, 0.01); continue; }
      const p = this.landing.predict(l.flight, l.payload), end = chanceY(l.landed), t = j / (FALL - 1);
      const c = l.landed ? WARM : COLD;
      if (j === 0) this.put(i, launchX(l.flight), end, launchZ(l.payload), mix(c, CREAM, 0.35), 1.3, 0.34);
      else this.put(i, launchX(l.flight), end + (chanceY(p) - end) * t, launchZ(l.payload), c, 0.3 * (1 - t) + 0.08, 0.06);
    }
  }

  private fillRisk() {
    for (let i = 0; i < N; i++) {
      if (i >= GRID * GRID) { this.put(i, 0, 0, 0, CREAM, 0, 0.01); continue; }
      const u = (i % GRID) / (GRID - 1), v = Math.floor(i / GRID) / (GRID - 1);
      const r = riskAt(u, v);
      // a brighter line wherever the finish slips into a new week
      const line = Math.abs(((r.days / 7) % 1) - 0.5) > 0.44 ? 1.9 : 0.8;
      this.put(i, r.x, r.y, r.z, ramp(1 - clamp(r.t)), 0.8 * line, line > 1 ? 0.15 : 0.12);
    }
  }

  private fillGpt() {
    const g = this.gpt;
    const end = g ? g.steps.length : 0, start = Math.max(0, end - WINDOW);
    const at = (level: number, letter: number) => {
      const a = ((letter - start + (WINDOW - Math.min(end, WINDOW)) / 2) / (WINDOW - 1) - 0.5) * 3, r = 5 - level * 0.5;
      return [Math.sin(a) * r, -2.3 + level * 1.15, 1.6 - Math.cos(a) * r] as const;
    };
    let i = 0;
    for (let row = 0; row < WINDOW; row++) {
      const index = start + row, step = g?.steps[index];
      const fresh = clamp(1 - (end - 1 - index) / 7);
      for (let l = 0; l < 4; l++) {
        const c = GROUP[l];
        const seen = step?.attention[l], first = index - (seen ? seen.length - 1 : 0);
        const top = seen ? Array.from(seen, (w, t) => [w, first + t]).filter(([, t]) => t >= start).sort((a, b) => b[0] - a[0]).slice(0, LINKS) : [];
        for (let k = 0; k < LINKS; k++) {
          const link = top[k];
          for (let b = 0; b < BEADS; b++, i++) {
            if (!link) { this.put(i, 0, -4, 0, c, 0, 0.01); continue; }
            const [x0, y0, z0] = at(l, link[1]), [x1, y1, z1] = at(l + 1, index);
            const t = (b / BEADS + this.time * 0.35 + k * 0.13) % 1, bend = Math.sin(t * Math.PI) * 0.38;
            const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
            this.put(i, x * (1 - bend), y0 + (y1 - y0) * t, 1.6 + (z - 1.6) * (1 - bend), c, Math.sqrt(link[0]) * (0.38 + fresh * 1.9), 0.09 + link[0] * 0.12 + fresh * 0.12);
          }
        }
      }
      for (let l = 0; l <= 4; l++, i++) {
        const [x, y, z] = at(l, index);
        this.put(i, x, y, z, l === 0 ? CREAM : GROUP[l - 1], step ? 0.55 + fresh * 1.1 : 0, 0.2 + fresh * 0.3);
      }
      const label = this.letters[row], [x, y, z] = at(0, index);
      label.set(step ? show(step.char) : "").sprite.position.set(x * 1.06, y - 0.45, 1.6 + (z - 1.6) * 1.06);
      label.sprite.material.opacity = step ? 0.45 + fresh * 0.55 : 0;
    }
    for (; i < N; i++) this.put(i, 0, -4, 0, CREAM, 0, 0.01);
    const next = g?.steps.length ? g.next(0.8).slice(0, 5) : [];
    this.guesses.forEach((l, k) => {
      l.set(next[k] ? show(next[k].char) : "");
      l.sprite.position.set((k - 2) * 0.95, 3.1, 0.4);
      l.scale(next[k] ? 0.45 + Math.sqrt(next[k].p) * 0.9 : 0.01);
      l.sprite.material.opacity = next[k] ? 0.35 + next[k].p * 0.65 : 0;
    });
  }

  // ── Controls used by the page ──
  setGroups(k: number) {
    this.groups = new Groups(k);
    this.grouped = 0.01;
    if (this.stage === "groups") this.fill();
    if (this.calm) { while (this.groups.step()); this.fill(); }
    this.wake();
  }
  setGpt(g: MiniGPT) { this.gpt = g; this.wake(); }
  train() { this.landing = new LandingModel(); this.training = true; if (this.calm) this.landing.train(1500); this.wake(); }
  untrain(redraw = true) { this.landing = new LandingModel(); this.training = false; if (redraw) this.fill(); this.onTrain(this.landing); this.wake(); }
  setPayload(p: number) { this.launchPin = p; this.wake(); }
  setRisk(supply: number, site: number) { this.riskPin = [supply, site]; this.wake(); }
  onGroups: (g: Groups) => void = () => {};

  // ── Frame ──
  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const real = Math.min((now - this.last) / 1000, 0.5), dt = Math.min(real, 0.05);
    this.last = now;
    this.time += this.calm ? 0 : dt;
    this.since += dt;

    if (this.grouped > 0 && (this.grouped += dt) > 0.45) {
      this.grouped = this.groups.step() ? 0.01 : 0;
      if (this.stage === "groups") this.fill();
      this.onGroups(this.groups);
    }
    if (this.training) {
      this.landing.train(this.landing.rounds < 60 ? 1 : 6);
      if (this.landing.rounds > 1500) this.training = false;
      this.fill();
      this.onTrain(this.landing);
    }
    if (this.stage === "gpt") this.fillGpt();

    const live = this.stage === "gpt" && this.since > 2.2, busy = this.training || live;
    // Early on, particles curl around the centre on their way, which is what makes the change of shape swirl
    const curl = this.calm ? 0 : Math.max(0, 1 - this.since / 2.4) * 0.9;
    const { pos, to, tint, toTint, size, toSize, rate } = this;
    for (let i = 0; i < N; i++) {
      const k = this.calm ? 1 : 1 - Math.exp(-dt * (live ? 14 : busy ? 9 : rate[i])), a = i * 3;
      const dx = to[a] - pos[a], dy = to[a + 1] - pos[a + 1], dz = to[a + 2] - pos[a + 2];
      pos[a] += (dx + dz * curl) * k; pos[a + 1] += dy * k; pos[a + 2] += (dz - dx * curl) * k;
      tint[a] += (toTint[a] - tint[a]) * k; tint[a + 1] += (toTint[a + 1] - tint[a + 1]) * k; tint[a + 2] += (toTint[a + 2] - tint[a + 2]) * k;
      size[i] += (toSize[i] - size[i]) * k;
    }
    this.sparks(real);
    for (const p of [this.points, this.spark]) for (const n of ["position", "tint", "size"]) p.geometry.attributes[n].needsUpdate = true;

    this.fade(this.letterGroup, this.stage === "gpt", dt, true);
    this.fade(this.axes.launches, this.stage === "launches", dt);
    this.fade(this.axes.risk, this.stage === "risk", dt);
    this.look(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.calm && this.since > 0.3 && this.stage !== "lap" && !this.training && !this.grouped) this.sleep();
  };

  private fade(group: THREE.Group, on: boolean, dt: number, own = false) {
    const v = (group.userData.v = clamp((group.userData.v ?? 0) + (on ? dt : -dt * 2.5) * 1.2));
    group.visible = own ? on && this.since > 0.9 : v > 0;
    if (!own) for (const s of group.children) (s as THREE.Sprite).material.opacity = v;
  }

  /** The bright marker: the car, the next launch, or the chosen risk. */
  private sparks(real: number) {
    const a = this.spark.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const set = (i: number, p: readonly number[], c: RGB, light: number, size: number) => { a.position.setXYZ(i, p[0], p[1], p[2]); a.tint.setXYZ(i, c[0] * light, c[1] * light, c[2] * light); a.size.setX(i, size); };
    const ready = clamp((this.since - 1.2) / 0.8);
    for (let i = 0; i < 60; i++) set(i, [0, 0, 0], CREAM, 0, 0);
    if (this.stage === "lap") {
      this.lapTime = (this.lapTime + real) % (LAP.length / 20);
      const at = this.lapTime * 20, i = Math.floor(at), t = at - i;
      const p = lapAt(i), q = lapAt((i + 1) % LAP.length);
      set(0, [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * (i + 1 < LAP.length ? t : 0)), CREAM, 1.8 * ready, 1.15);
      for (let k = 1; k < 60; k++) { const j = i - k; if (j >= 0) set(k, lapAt(j), ramp(clamp((LAP[j][2] - 70) / 270)), (1 - k / 60) * 1.5 * ready, 0.5 * (1 - k / 70)); }
      this.onLap(LAP[i]);
    }
    const pillar = (x: number, y: number, z: number, c: RGB) => {
      set(0, [x, y, z], mix(c, CREAM, 0.5), 1.7 * ready, 0.95 + Math.sin(this.time * 3) * 0.12);
      for (let k = 1; k < 40; k++) set(k, [x, y + k * 0.07, z], c, (1 - k / 40) * 0.8 * ready, 0.13);
    };
    if (this.stage === "launches" && this.landing.rounds > 0) { const p = this.landing.predict(95, this.launchPin); pillar(launchX(95), chanceY(p), launchZ(this.launchPin), ramp(p)); }
    if (this.stage === "risk") { const r = riskAt((this.riskPin[0] - 5) / 75, (this.riskPin[1] - 5) / 55); pillar(r.x, r.y + 0.05, r.z, ramp(1 - clamp(r.t))); }
  }

  private look(dt: number) {
    const v = this.view, w = VIEWS[this.stage], k = this.calm ? 1 : 1 - Math.exp(-dt * 1.8);
    for (const key of ["yaw", "pitch", "half", "y"] as const) v[key] += (w[key] - v[key]) * k;
    if (!this.calm && !this.pointer) this.spun += dt * w.spin;
    if (!w.spin) this.spun += (Math.round(this.spun / 6.2832) * 6.2832 - this.spun) * k;
    const sway = this.calm || w.spin ? 0 : Math.sin(this.time * 0.22) * 0.12;
    const yaw = v.yaw + this.spun + sway + this.drag.yaw, pitch = Math.min(Math.max(v.pitch + this.drag.pitch, -0.2), 1.45);
    const r = Math.max(13, (v.half * (this.camera.aspect < 0.9 ? 0.85 : 1)) / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * this.free));
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * r, v.y + Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r);
    this.camera.lookAt(0, v.y, 0);
    this.dust.rotation.y = this.time * 0.01;
  }

  // ── Size, pointer, on and off ──
  /** Moves the picture away from the text. x and y are shares of the canvas, free is the share of its width left for the picture. */
  layout(x: number, y: number, free: number) { this.shift = [x, y]; this.free = free; this.resize(); }
  private resize = () => {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, -this.shift[0] * w, -this.shift[1] * h, w, h);
    this.camera.updateProjectionMatrix();
    const scale = (h * this.renderer.getPixelRatio()) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    for (const p of [this.points, this.dust, this.spark]) (p.material as THREE.ShaderMaterial).uniforms.scale.value = scale;
    this.wake();
  };

  private listen() {
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void) => { this.canvas.addEventListener(t, f); this.cleanup.push(() => this.canvas.removeEventListener(t, f)); };
    on("pointerdown", (e) => { this.pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.canvas.setPointerCapture(e.pointerId); this.pick(e); });
    on("pointermove", (e) => {
      if (this.pointer) {
        this.drag.yaw -= (e.clientX - this.pointer.x) * 0.006;
        if (e.pointerType === "mouse") this.drag.pitch += (e.clientY - this.pointer.y) * 0.005;
        this.drag.pitch = Math.min(Math.max(this.drag.pitch, -0.7), 1);
        this.pointer = { ...this.pointer, x: e.clientX, y: e.clientY };
        this.onHover(null);
        this.wake();
      } else this.pick(e);
    });
    const up = () => { this.pointer = null; };
    on("pointerup", up); on("pointercancel", up); on("pointerleave", () => { if (!this.pointer) this.onHover(null); });
    const ro = new ResizeObserver(this.resize);
    ro.observe(this.canvas);
    const hidden = () => (document.hidden ? this.sleep() : this.wake());
    document.addEventListener("visibilitychange", hidden);
    this.cleanup.push(() => ro.disconnect(), () => document.removeEventListener("visibilitychange", hidden));
  }

  private pick(e: PointerEvent) {
    const songs = this.stage === "songs" || this.stage === "groups";
    if (!songs && this.stage !== "launches") return this.onHover(null);
    const box = this.canvas.getBoundingClientRect(), v = new THREE.Vector3();
    const mx = e.clientX - box.left, my = e.clientY - box.top;
    let best = e.pointerType === "mouse" ? 16 : 30, hit = -1, hx = 0, hy = 0;
    for (let i = 0; i < (songs ? SONGS.length : LAUNCHES.length); i++) {
      const a = (songs ? i : SHEET * SHEET + i * FALL) * 3;
      v.set(this.pos[a], this.pos[a + 1], this.pos[a + 2]).project(this.camera);
      const x = ((v.x + 1) / 2) * box.width, y = ((1 - v.y) / 2) * box.height, d = Math.hypot(x - mx, y - my);
      if (d < best && v.z < 1) { best = d; hit = i; hx = x; hy = y; }
    }
    if (hit < 0) return this.onHover(null);
    if (songs) {
      const s = SONGS[hit];
      this.onHover({ x: hx, y: hy, title: s.name ?? "Title unreadable in the dataset", text: `${s.artist ? `${s.artist}, ` : ""}${s.streams.toLocaleString("en-GB")} million streams` });
    } else {
      const l = LAUNCHES[hit];
      this.onHover({ x: hx, y: hy, title: `${l.landed ? "Landed" : "Not recovered"}, ${new Date(l.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`, text: `${l.payload.toLocaleString("en-GB")} kg to ${l.orbit}` });
    }
  }

  wake() {
    if (this.calm && this.running) this.since = Math.min(this.since, 0.1);
    if (this.running || document.hidden) return;
    this.running = true;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }
  sleep() { this.running = false; cancelAnimationFrame(this.frame); }

  dispose() {
    this.sleep();
    this.cleanup.forEach((f) => f());
    this.scene.traverse((o) => {
      const m = o as THREE.Points | THREE.Sprite;
      if (m.geometry && !(o instanceof THREE.Sprite)) m.geometry.dispose();
      const mat = m.material as THREE.Material & { map?: THREE.Texture };
      mat?.map?.dispose(); mat?.dispose?.();
    });
    this.renderer.dispose();
  }
}

const show = (c: string) => (c === "\n" ? "↵" : c === " " ? "·" : c);
