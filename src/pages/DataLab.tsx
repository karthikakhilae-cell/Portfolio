import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { MiniGPT } from "../lab/gpt";
import type { Hover, LabScene, Stage } from "../lab/scene";
import { finishDays, Groups, LandingModel, LAP_TIME, LAUNCHES, SONGS } from "../lab/models";

const COLORS = ["#E0A83E", "#5FB8A4", "#E07F63", "#9DB4E0", "#B7C98F", "#C99BC4"];

function settled(k: number) {
  const g = new Groups(k);
  while (g.step());
  return g;
}

function Panel({ stage, label, title, text, children, more }: { stage: Stage; label: string; title: string; text: ReactNode; children: ReactNode; more: ReactNode }) {
  return (
    <section className="lab-step" data-stage={stage}>
      <div className="lab-card">
        <div>
          <span className="eyebrow">{label}</span>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div>
          {children}
          <p className="lab-more">{more}</p>
        </div>
      </div>
    </section>
  );
}

export default function DataLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<LabScene | null>(null);
  const gpt = useRef<MiniGPT | null>(null);
  const lapOut = useRef<HTMLDListElement>(null);
  const [stage, setStage] = useState<Stage>("songs");
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<Hover | null>(null);
  const [k, setK] = useState(4);
  const [groups, setGroups] = useState(() => settled(4).names());
  const [prompt, setPrompt] = useState("ROMEO:");
  const [heat, setHeat] = useState(0.7);
  const [text, setText] = useState("");
  const [writing, setWriting] = useState(false);
  const [gptState, setGptState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [model, setModel] = useState({ rounds: 0, correct: 0, chance: 0.5 });
  const [payload, setPayload] = useState(6000);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;
  const [supply, setSupply] = useState(35);
  const [site, setSite] = useState(25);

  // The 3D code and the data load after the page is readable
  useEffect(() => {
    let gone = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const place = () => {
      const wide = innerWidth >= 1024, text = wide ? (96 + 448) / innerWidth : 0;
      scene.current?.layout(text / 2, wide ? 0.03 : -0.2, 1 - text);
    };
    import("../lab/scene").then(({ LabScene }) => {
      if (gone || !canvas.current) return;
      const s = new LabScene(canvas.current, calm);
      scene.current = s;
      s.onHover = setHover;
      s.onGroups = (g) => setGroups(g.names());
      s.onTrain = (m: LandingModel) => setModel({ rounds: m.rounds, correct: m.rounds ? m.correct() : 0, chance: m.predict(95, payloadRef.current) });
      let shown = -1;
      s.onLap = ([, , speed, throttle, brake, gear]) => {
        if (speed === shown || !lapOut.current) return;
        shown = speed;
        const [a, b, c] = Array.from(lapOut.current.querySelectorAll("dd"));
        a.textContent = String(speed); b.textContent = String(gear); c.textContent = brake ? "Braking" : `${throttle}%`;
      };
      place();
      choose();
    }).catch(() => setFailed(true));

    const steps = Array.from(root.current!.querySelectorAll<HTMLElement>("[data-stage]"));
    let current: Stage | null = null;
    function choose() {
      const middle = innerHeight * (innerWidth >= 1024 ? 0.5 : 0.62);
      const near = steps.reduce((a, b) => (gap(b) < gap(a) ? b : a));
      function gap(e: HTMLElement) { const r = e.getBoundingClientRect(); return r.top <= middle && r.bottom >= middle ? 0 : Math.min(Math.abs(r.top - middle), Math.abs(r.bottom - middle)); }
      const next = near.dataset.stage as Stage;
      if (next === current || !scene.current) return;
      current = next;
      scene.current.go(next);
      setStage(next);
      setHover(null);
    }
    const watch = new IntersectionObserver(([e]) => (e.isIntersecting ? scene.current?.wake() : scene.current?.sleep()));
    watch.observe(canvas.current!);
    addEventListener("scroll", choose, { passive: true });
    addEventListener("resize", place);
    return () => {
      gone = true;
      watch.disconnect();
      removeEventListener("scroll", choose);
      removeEventListener("resize", place);
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  // MiniGPT downloads only when it's reached
  useEffect(() => {
    if (stage !== "gpt" || gptState !== "idle") return;
    setGptState("loading");
    import("../lab/gpt").then(async ({ MiniGPT, loadWeights }) => {
      const m = new MiniGPT(await loadWeights());
      gpt.current = m;
      setGptState("ready");
      begin(prompt);
    }).catch(() => setGptState("failed"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  function begin(from: string) {
    const m = gpt.current;
    if (!m) return;
    m.reset();
    for (const c of from.slice(0, 60) || "\n") m.read(c);
    if (!m.steps.length) m.read("\n");
    scene.current?.setGpt(m);
    setText(m.text.join(""));
    setWriting(true);
  }
  useEffect(() => {
    if (!writing || stage !== "gpt") return;
    const t = setInterval(() => {
      const m = gpt.current!;
      m.write(heat);
      scene.current?.setGpt(m);
      setText(m.text.join(""));
      if (m.text.length >= 260) setWriting(false);
    }, 190);
    return () => clearInterval(t);
  }, [writing, stage, heat]);

  const change = (n: number) => { setK(n); setGroups(settled(n).names()); scene.current?.setGroups(n); };
  const finish = Math.ceil(finishDays(supply, site) / 7);

  return (
    <main className="lab noir" ref={root}>
      <canvas ref={canvas} className="lab-canvas" role="img" aria-label="A field of light particles that rearranges into each dataset described in the text" />
      {hover && <div className="lab-tip" style={{ left: hover.x, top: hover.y }}><strong>{hover.title}</strong><span>{hover.text}</span></div>}

      <div className="lab-steps">
        <section className="lab-step lab-intro" data-stage="songs">
          <div>
            <span className="eyebrow">Data science</span>
            <h1>My data, in light.</h1>
            <p>Five projects of mine, drawn with the same 6,600 particles. Every shape is real data or real maths. Scroll, and one turns into the next.</p>
            <p className="lab-hint"><ArrowDown className="w-4 h-4" /> Scroll to start. Drag to turn it.</p>
            {failed && <p>This device can't show the 3D, but the text below still tells you what each one does.</p>}
          </div>
        </section>

        <Panel stage="groups" label="Clustering" title={`${SONGS.length} songs that found their own groups`}
          text={<>Every star is a hit song from 2023. Songs that sound alike sit close together, and bigger stars have more streams. Nobody labelled them. An algorithm called k-means found the groups.</>}
          more={<>From my <Link className="textlink" to="/work/spotify-analysis">Spotify Power BI project</Link>. Song names show when you point at one.</>}>
          <label className="lab-range"><span>How many groups? <output>{k}</output></span>
            <input type="range" min={2} max={6} value={k} onChange={(e) => change(+e.target.value)} /></label>
          <ul className="lab-key">{groups.map((g, i) => <li key={i}><i style={{ background: COLORS[i] }} /><span>{g.words}</span><b>{g.count}</b></li>)}</ul>
        </Panel>

        <Panel stage="lap" label="Telemetry" title="A real lap of Monza"
          text={<>This is a 2023 qualifying lap, {LAP_TIME.toFixed(1)} seconds long, playing at real speed. The track rises where the car is fast and drops into the corners.</>}
          more={<>From <Link className="textlink" to="/work/apex-f1-telemetry">Apex, my F1 telemetry project</Link>. Data from OpenF1.</>}>
          <dl className="lab-live" ref={lapOut}>
            <div><dt>km/h</dt><dd>314</dd></div>
            <div><dt>Gear</dt><dd>8</dd></div>
            <div><dt>Throttle</dt><dd>100%</dd></div>
          </dl>
        </Panel>

        <Panel stage="gpt" label="Language model" title="MiniGPT, thinking out loud"
          text={<>This is a real language model running on your device. Each beam shows which earlier letters it looks at before choosing the next one. Its best guesses float at the top.</>}
          more={<>The design is my <Link className="textlink" to="/work/minigpt">MiniGPT, written from scratch in PyTorch</Link>. This is a small version with 807,808 parameters, trained only on Shakespeare. It gets the rhythm right and the meaning wrong, which is normal at this size.</>}>
          <form className="lab-form" onSubmit={(e: FormEvent) => { e.preventDefault(); begin(prompt); }}>
            <input value={prompt} maxLength={60} onChange={(e) => setPrompt(e.target.value)} aria-label="Start of the text" />
            <button className="btn" disabled={gptState !== "ready"}>Write</button>
          </form>
          <label className="lab-range"><span>Boldness <output>{heat.toFixed(1)}</output></span>
            <input type="range" min={0.2} max={1.4} step={0.1} value={heat} onChange={(e) => setHeat(+e.target.value)} /></label>
          <p className="lab-text">{gptState === "failed" ? "The model couldn't be loaded. Reload the page to try again." : text || "Loading the model"}{writing && <i />}</p>
        </Panel>

        <Panel stage="launches" label="Machine learning" title="Teach a model to land a rocket"
          text={<>Each bright point is a real Falcon 9 launch: up if the booster landed, down if it didn't. The sheet is the model's guess, and the threads show how wrong it is. Press train and watch it bend.</>}
          more={<>From my <Link className="textlink" to="/work/spacex-landing">Falcon 9 landing project</Link>. 90 launches, 2010 to 2020.</>}>
          <p className="lab-actions">
            <button className="btn" onClick={() => scene.current?.train()}>{model.rounds ? "Train again" : "Train the model"}</button>
            {model.rounds > 0 && <button className="textlink" onClick={() => scene.current?.untrain()}>Forget everything</button>}
          </p>
          <p className="lab-say" aria-live="polite">{model.rounds
            ? `Gets ${model.correct} of ${LAUNCHES.length} right. Always guessing "landed" gets ${LAUNCHES.filter((l) => l.landed).length}.`
            : "It hasn't learned anything yet, so it says 50% for every launch."}</p>
          {model.rounds > 0 && (
            <label className="lab-range"><span>Next launch, {payload.toLocaleString("en-GB")} kg <output>{Math.round((scene.current?.landing.predict(95, payload) ?? model.chance) * 100)}% to land</output></span>
              <input type="range" min={500} max={15500} step={250} value={payload} onChange={(e) => { setPayload(+e.target.value); scene.current?.setPayload(+e.target.value); }} /></label>
          )}
        </Panel>

        <Panel stage="risk" label="Planning meets data science" title="The shape of a delay"
          text={<>I simulated a data centre programme 5,000 times for each of 192 combinations of late equipment and slow site work. Height is the finish date you could promise with 80% confidence. Each bright line is another week lost.</>}
          more={<>Example programme with made-up durations. See the same simulator on the <Link className="textlink" to="/planning">planning page</Link>.</>}>
          <label className="lab-range"><span>Late equipment <output>up to {supply}% longer</output></span>
            <input type="range" min={5} max={80} value={supply} onChange={(e) => { setSupply(+e.target.value); scene.current?.setRisk(+e.target.value, site); }} /></label>
          <label className="lab-range"><span>Slow site work <output>up to {site}% longer</output></span>
            <input type="range" min={5} max={60} value={site} onChange={(e) => { setSite(+e.target.value); scene.current?.setRisk(supply, +e.target.value); }} /></label>
          <p className="lab-say" aria-live="polite">Promise week {finish}. The plan says week 44.</p>
          <p className="lab-actions"><Link className="btn" to="/contact">Talk to me <ArrowRight className="w-4 h-4" /></Link></p>
        </Panel>
      </div>
    </main>
  );
}
