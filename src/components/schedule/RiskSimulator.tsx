import { useDeferredValue, useMemo, useState } from "react";
import { RUNS, simulate } from "../../lib/risk";

const pct = (n: number) => (n > 0 && n < 1 ? "under 1%" : `${Math.round(n)}%`);

export default function RiskSimulator() {
  const [supply, setSupply] = useState(35);
  const [site, setSite] = useState(25);
  const s = useDeferredValue(supply);
  const t = useDeferredValue(site);
  const r = useMemo(() => simulate(s, t), [s, t]);
  const peak = Math.max(...r.bins.map((b) => b.share));
  const slip = r.p80Week - r.plannedWeek;

  return (
    <div className="risk">
      <div className="risk-controls">
        <label>
          <span>Late equipment <output>up to {supply}% longer</output></span>
          <input type="range" min={5} max={80} step={5} value={supply} onChange={(e) => setSupply(+e.target.value)} />
        </label>
        <label>
          <span>Slow site progress <output>up to {site}% longer</output></span>
          <input type="range" min={5} max={60} step={5} value={site} onChange={(e) => setSite(+e.target.value)} />
        </label>
        <dl>
          <div><dt>Planned finish</dt><dd>Week {r.plannedWeek}</dd></div>
          <div><dt>Chance of making it</dt><dd>{pct(r.onTime)}</dd></div>
          <div className="commit"><dt>Date I'd commit to</dt><dd>Week {r.p80Week}</dd></div>
        </dl>
      </div>

      <figure>
        <div className="hist" role="img"
          aria-label={`Finish week across ${RUNS} runs. Planned week ${r.plannedWeek}, half finish by week ${r.p50Week}, 80% finish by week ${r.p80Week}.`}>
          {r.bins.map((b) => (
            <div key={b.week} className={b.week <= r.plannedWeek ? "h-plan" : b.week <= r.p80Week ? "h-likely" : "h-tail"}>
              <i style={{ height: `calc((100% - 1.8rem) * ${(b.share / peak).toFixed(4)})` }} />
              <span>{b.week === r.plannedWeek || b.week === r.p80Week || (b.week % 4 === 0 && Math.abs(b.week - r.plannedWeek) > 1 && Math.abs(b.week - r.p80Week) > 1) ? b.week : ""}</span>
            </div>
          ))}
        </div>
        <figcaption>
          Finish week across {RUNS.toLocaleString("en-GB")} simulated runs. Solid bars reach 80% confidence.
        </figcaption>
        <p className="risk-say" aria-live="polite">
          {r.driver.name} adds the most delay and sits on the critical path in {pct(r.driver.critical)} of runs.
          {slip > 0 ? ` Protect it first, or tell the client week ${r.p80Week} now instead of week ${r.plannedWeek} later.` : " The plan holds with this much risk."}
        </p>
      </figure>
    </div>
  );
}
