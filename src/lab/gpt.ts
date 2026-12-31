/**
 * MiniGPT, the same network as github.com/akhilkarthik/MiniGPT (model.py), run in the browser.
 * Decoder-only transformer: pre-norm blocks, causal self-attention, GELU, tied output weights.
 */
import url from "./minigpt.bin?url";

const LAYERS = 4, HEADS = 4, D = 128, HD = D / HEADS, BLOCK = 64;
export const CHARS = "\n !$&',-.3:;?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const V = CHARS.length;

type Mat = Float32Array;
interface Block { ln1: Mat; ln1b: Mat; attn: Mat; proj: Mat; ln2: Mat; ln2b: Mat; up: Mat; upb: Mat; down: Mat; downb: Mat }
export interface Weights { wte: Mat; wpe: Mat; blocks: Block[]; lnf: Mat; lnfb: Mat }

/** Matrices are stored as 8-bit rows with one scale each, vectors as 32-bit floats. */
export function unpack(buffer: ArrayBuffer): Weights {
  const mats: [number, number][] = [[V, D], [BLOCK, D]];
  for (let i = 0; i < LAYERS; i++) mats.push([3 * D, D], [D, D], [4 * D, D], [D, 4 * D]);
  const vecs = [...Array.from({ length: LAYERS }, () => [D, D, D, D, 4 * D, D]).flat(), D, D];
  const floats = mats.reduce((n, [r]) => n + r, 0) + vecs.reduce((a, b) => a + b, 0);
  const f = new Float32Array(buffer, 0, floats);
  const q = new Int8Array(buffer, floats * 4);
  let fi = 0, qi = 0;
  const m = mats.map(([r, c]) => {
    const out = new Float32Array(r * c);
    for (let i = 0; i < r; i++) for (let j = 0, s = f[fi + i]; j < c; j++) out[i * c + j] = q[qi++] * s;
    fi += r;
    return out;
  });
  const v = vecs.map((n) => f.slice(fi, (fi += n)));
  return {
    wte: m[0], wpe: m[1], lnf: v[LAYERS * 6], lnfb: v[LAYERS * 6 + 1],
    blocks: Array.from({ length: LAYERS }, (_, i) => {
      const [attn, proj, up, down] = m.slice(2 + i * 4);
      const [ln1, ln1b, ln2, ln2b, upb, downb] = v.slice(i * 6);
      return { attn, proj, up, down, ln1, ln1b, ln2, ln2b, upb, downb };
    }),
  };
}

export const loadWeights = () => fetch(url).then((r) => { if (!r.ok) throw new Error("weights"); return r.arrayBuffer(); }).then(unpack);

function norm(x: Mat, g: Mat, b: Mat) {
  let mean = 0, sq = 0;
  for (let i = 0; i < D; i++) mean += x[i] / D;
  for (let i = 0; i < D; i++) sq += (x[i] - mean) ** 2 / D;
  const s = 1 / Math.sqrt(sq + 1e-5), out = new Float32Array(D);
  for (let i = 0; i < D; i++) out[i] = (x[i] - mean) * s * g[i] + b[i];
  return out;
}
function mul(w: Mat, x: Mat, rows: number, bias?: Mat) {
  const c = x.length, out = new Float32Array(rows);
  for (let i = 0; i < rows; i++) {
    let s = bias ? bias[i] : 0;
    for (let j = 0, k = i * c; j < c; j++) s += w[k + j] * x[j];
    out[i] = s;
  }
  return out;
}
function gelu(x: number) {
  const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return x * 0.5 * (1 + Math.sign(x) * erf);
}

export interface Step {
  char: string;
  /** For each layer, how much this letter looked at each earlier one, averaged over the heads. */
  attention: Float32Array[];
}

export class MiniGPT {
  text: string[] = [];
  steps: Step[] = [];
  probs = new Float32Array(V);
  private keys: Mat[][] = [];
  private values: Mat[][] = [];
  private length = 0;
  constructor(private w: Weights) { this.reset(); }

  reset() {
    this.text = []; this.steps = []; this.length = 0;
    this.keys = Array.from({ length: LAYERS }, () => []);
    this.values = Array.from({ length: LAYERS }, () => []);
  }

  /** Reads one letter and works out what might come next. */
  read(char: string) {
    const id = CHARS.indexOf(char);
    if (id < 0) return;
    if (this.length === BLOCK) {
      // The window is full: keep the most recent half and read it again
      const tail = this.text.slice(-BLOCK / 2), before = this.text.slice(0, -BLOCK / 2), steps = this.steps.slice(0, -BLOCK / 2);
      this.reset();
      this.text = before; this.steps = steps;
      for (const c of tail) this.read(c);
    }
    const { wte, wpe, blocks, lnf, lnfb } = this.w;
    let x: Mat = new Float32Array(D);
    for (let i = 0; i < D; i++) x[i] = wte[id * D + i] + wpe[this.length * D + i];
    const attention = blocks.map((b, l) => {
      const qkv = mul(b.attn, norm(x, b.ln1, b.ln1b), 3 * D);
      this.keys[l].push(qkv.slice(D, 2 * D));
      this.values[l].push(qkv.slice(2 * D));
      const T = this.keys[l].length, mix = new Float32Array(D), seen = new Float32Array(T);
      for (let h = 0; h < HEADS; h++) {
        const a = new Float32Array(T);
        let max = -Infinity, sum = 0;
        for (let t = 0; t < T; t++) {
          let s = 0;
          for (let i = h * HD; i < (h + 1) * HD; i++) s += qkv[i] * this.keys[l][t][i];
          a[t] = s / Math.sqrt(HD);
          if (a[t] > max) max = a[t];
        }
        for (let t = 0; t < T; t++) sum += a[t] = Math.exp(a[t] - max);
        for (let t = 0; t < T; t++) {
          const p = a[t] / sum;
          seen[t] += p / HEADS;
          for (let i = h * HD; i < (h + 1) * HD; i++) mix[i] += p * this.values[l][t][i];
        }
      }
      const out = mul(b.proj, mix, D);
      x = x.map((v, i) => v + out[i]);
      const hidden = mul(b.up, norm(x, b.ln2, b.ln2b), 4 * D, b.upb).map(gelu);
      const ff = mul(b.down, hidden, D, b.downb);
      x = x.map((v, i) => v + ff[i]);
      return seen;
    });
    this.length++;
    this.text.push(char);
    this.steps.push({ char, attention });
    this.probs = mul(wte, norm(x, lnf, lnfb), V);
  }

  /** Letters the model expects next, most likely first. `temperature` as in generate.py. */
  next(temperature = 0.8) {
    const z = Array.from(this.probs, (p) => p / temperature), max = Math.max(...z);
    const e = z.map((v) => Math.exp(v - max)), sum = e.reduce((a, b) => a + b, 0);
    return e.map((v, i) => ({ char: CHARS[i], p: v / sum })).sort((a, b) => b.p - a.p);
  }

  /** Picks the next letter at random, weighted by those odds, and reads it. */
  write(temperature: number) {
    let u = Math.random();
    const options = this.next(temperature);
    const pick = options.find((o) => (u -= o.p) <= 0) ?? options[0];
    this.read(pick.char);
    return pick.char;
  }
}
