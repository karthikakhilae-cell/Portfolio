import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PROGRAMME, schedule } from "../../lib/risk";
import Model from "./Model";

const PLANNED = schedule(PROGRAMME.map((a) => a.days));
const week = (days: number) => Math.ceil(days / 7);
const PLAY_SECONDS = 16;
const LAYERS: [string, string][] = [["all", "Everything"], ["cooling", "Cooling"], ["power", "Power"], ["it", "IT"]];

export default function HallBuild() {
  const [late, setLate] = useState(0);
  const [day, setDay] = useState(224);
  const [focus, setFocus] = useState("all");
  const [playing, setPlaying] = useState(false);

  // ?late=8 arrives from Laura: set the delay and bring the model into view
  const section = useRef<HTMLElement>(null);
  const location = useLocation();
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("late");
    if (value === null) return;
    setLate(Math.min(Math.max(Math.round(Number(value)) || 0, 0), 12));
    const t = setTimeout(() => section.current?.scrollIntoView(), 150);
    return () => clearTimeout(t);
  }, [location]);

  const plan = useMemo(() => schedule(PROGRAMME.map((a) => a.days + (a.id === "equipment" ? late * 7 : 0))), [late]);
  const now = Math.min(day, plan.total);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const step = ((t - last) / 1000) * (plan.total / PLAY_SECONDS);
      last = t;
      setDay((d) => Math.min(d + step, plan.total));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, plan.total]);

  useEffect(() => { if (playing && day >= plan.total) setPlaying(false); }, [playing, day, plan.total]);

  const progress = PROGRAMME.map((_, i) => Math.min(Math.max((now - plan.starts[i]) / (plan.finish[i] - plan.starts[i]), 0), 1));
  const byId = Object.fromEntries(PROGRAMME.map((a, i) => [a.id, progress[i]]));
  const done = (id: string) => progress[PROGRAMME.findIndex((a) => a.id === id)] >= 1;
  // Held up: at least one predecessor is finished, another isn't.
  const waiting = PROGRAMME.filter((a, i) => progress[i] === 0 && a.after.length > 1 && a.after.some(done) && !a.after.every(done));
  const slip = week(plan.total) - week(PLANNED.total);

  const play = () => {
    if (!playing && day >= plan.total) setDay(0);
    setPlaying(!playing);
  };

  return (
    <section className="hall noir" aria-labelledby="hall-title" ref={section}>
      <div className="wrap hall-head">
        <span className="eyebrow">4D model</span>
        <h2 id="hall-title">Watch the data centre get built.</h2>
        <p>The same programme in 4D: racks, power and cooling appear when their activity happens. Deliver the equipment late and see who ends up waiting. <Link className="textlink" to="/data-centre">See how each system works</Link></p>
      </div>

      <div className="hall-view">
        <Model progress={byId} focus={focus} />
        <div className="hall-layers wrap">
          <div className="seg" role="group" aria-label="Show systems">
            {LAYERS.map(([id, name]) => <button key={id} aria-pressed={focus === id} onClick={() => setFocus(id)}>{name}</button>)}
          </div>
        </div>
        <div className="hall-now wrap">
          <strong>Week {Math.max(week(now), 1)}</strong>
          <ul>
            {PROGRAMME.map((a, i) => progress[i] > 0 && progress[i] < 1 && (
              <li key={a.id}>{a.name}<i><b style={{ width: `${progress[i] * 100}%` }} /></i></li>
            ))}
            {waiting.map((a) => (
              <li key={a.id} className="held">{a.name}: waiting for {PROGRAMME.filter((p) => a.after.includes(p.id) && !done(p.id)).map((p) => p.name.toLowerCase()).join(" and ")}</li>
            ))}
            {now >= plan.total && <li>Handed over</li>}
          </ul>
        </div>
      </div>

      <div className="wrap hall-controls">
        <button className="btn" onClick={play}>{playing ? "Pause" : "Play the build"}</button>
        <label>
          <span>Week <output>{Math.max(week(now), 1)} of {week(plan.total)}</output></span>
          <input type="range" min={0} max={plan.total} value={now} onChange={(e) => { setPlaying(false); setDay(+e.target.value); }} />
        </label>
        <label>
          <span>Equipment delivery <output>{late ? `${late} ${late === 1 ? "week" : "weeks"} late` : "on time"}</output></span>
          <input type="range" min={0} max={12} value={late} onChange={(e) => setLate(+e.target.value)} />
        </label>
        <p aria-live="polite">
          {slip > 0
            ? `Handover moves from week ${week(PLANNED.total)} to week ${week(plan.total)}.`
            : late > 0 ? `Float absorbs it. Handover stays in week ${week(plan.total)}.` : `Handover is in week ${week(plan.total)}.`}
        </p>
      </div>
    </section>
  );
}
