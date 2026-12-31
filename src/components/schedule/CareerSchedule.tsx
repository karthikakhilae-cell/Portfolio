import { useEffect, useState } from "react";
import { useInView } from "../../lib/useInView";
import { Link } from "react-router-dom";
import { CAREER, ScheduleRow } from "../../lib/career";

type Scale = "all" | "recent";

const DAY = 86_400_000;
const at = (d: string) => new Date(`${d}T00:00:00Z`).getTime();
const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

function windowFor(scale: Scale, now: number) {
  if (scale === "recent") return { from: at("2026-05-01"), to: Math.max(at("2027-03-01"), now + 60 * DAY) };
  return { from: at("2015-07-01"), to: Math.max(at("2027-07-01"), now + 200 * DAY) };
}

function ticksFor(scale: Scale, from: number, to: number) {
  const ticks: { t: number; label: string }[] = [];
  const d = new Date(from);
  if (scale === "all") {
    for (let y = d.getUTCFullYear() + 1; at(`${y}-01-01`) < to; y++) ticks.push({ t: at(`${y}-01-01`), label: String(y) });
  } else {
    d.setUTCDate(1);
    while (d.getTime() < to) {
      if (d.getTime() >= from) ticks.push({ t: d.getTime(), label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
  }
  // a label this close to the edge would be cut off
  return ticks.filter((k) => (k.t - from) / (to - from) < 0.95);
}

/** The career history laid out the way a planner would see it in P6. */
export default function CareerSchedule() {
  // starts at the build date so the prerendered page matches, then moves to today
  const [now, setNow] = useState<number>(__BUILD_TIME__);
  useEffect(() => setNow(Date.now()), []);
  const [scale, setScale] = useState<Scale>("all");
  const [open, setOpen] = useState<string | null>("nsh");
  const [ref, drawn] = useInView<HTMLElement>();

  const { from, to } = windowFor(scale, now);
  const pos = (t: number) => ((Math.min(Math.max(t, from), to) - from) / (to - from)) * 100;
  const ticks = ticksFor(scale, from, to);
  const bands = CAREER.map((b) => ({
    ...b,
    rows: b.rows.filter((r) => (r.finish ? at(r.finish) : now) > from),
  })).filter((b) => b.rows.length > 0);

  const bar = (r: ScheduleRow) => {
    const s = pos(at(r.start));
    if (r.milestone) return <span className="g-diamond" style={{ left: `${s}%` }} />;
    const e = pos(r.finish ? at(r.finish) : now);
    return (
      <>
        <span className="g-bar g-actual" style={{ left: `${s}%`, width: `${e - s}%` }} />
        {!r.finish && <span className="g-bar g-remaining" style={{ left: `${e}%`, width: `${100 - e}%` }} />}
      </>
    );
  };

  return (
    <section className={`gantt ${drawn ? "is-drawn" : ""}`} aria-label="Career schedule" ref={ref}>
      <div className="g-tools">
        <div className="seg" role="group" aria-label="Time scale">
          <button aria-pressed={scale === "all"} onClick={() => setScale("all")}>Full career</button>
          <button aria-pressed={scale === "recent"} onClick={() => setScale("recent")}>Recent</button>
        </div>
        <ul className="g-legend">
          <li><i className="k-actual" />Done</li>
          <li><i className="k-remaining" />Ongoing</li>
          <li><i className="k-diamond" />Milestone</li>
        </ul>
      </div>

      <div className="g-sheet">
        <div className="g-row g-head" aria-hidden="true">
          <span className="g-name">Activity</span>
          <span className="g-date">Start</span>
          <span className="g-date">Finish</span>
          <span className="g-track">
            {ticks.map((k) => (
              <span key={k.t} className="g-tick" style={{ left: `${pos(k.t)}%` }}>{k.label}</span>
            ))}
          </span>
        </div>

        {bands.map((b) => (
          <div key={b.name}>
            <h3 className="g-band">{b.name}</h3>
            {b.rows.map((r) => {
              const cells = (
                <>
                  <span className="g-name">{r.name}</span>
                  <span className="g-date">{fmt(r.start)}</span>
                  <span className="g-date">{r.milestone ? "" : r.finish ? fmt(r.finish) : "Ongoing"}</span>
                  <span className="g-track">
                    {ticks.map((k) => <i key={k.t} className="g-line" style={{ left: `${pos(k.t)}%` }} />)}
                    {bar(r)}
                    <i className="g-now" style={{ left: `${pos(now)}%` }} />
                  </span>
                </>
              );
              if (r.to) return <Link key={r.id} to={r.to} className="g-row">{cells}</Link>;
              return (
                <div key={r.id}>
                  <button className="g-row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                    {cells}
                  </button>
                  {open === r.id && <p className="g-detail">{r.detail}</p>}
                </div>
              );
            })}
          </div>
        ))}
        <div className="g-row g-foot" aria-hidden="true">
          <span className="g-name" /><span className="g-date" /><span className="g-date" />
          <span className="g-track">
            <span className="g-nowlabel" style={{ right: `${100 - pos(now)}%` }}>
              Data date {new Date(now).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
