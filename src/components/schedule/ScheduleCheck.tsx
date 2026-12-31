import { DragEvent, useEffect, useRef, useState } from "react";
import { track } from "../../lib/analytics";
import { checkSchedule, scheduleQuestion, HealthReport, Status } from "../../lib/xer";

const STATUS: Record<Status, string> = { pass: "Pass", warn: "Warning", fail: "Fail", info: "Review" };
const SHOWN = 12;

const verdict = (s: number) => (s >= 80 ? "Healthy" : s >= 60 ? "Needs attention" : "High risk");

export default function ScheduleCheck() {
  const [report, setReport] = useState<HealthReport | null>(null);
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const run = (text: string, name: string) => {
    try {
      setReport(checkSchedule(text));
      setSource(name);
      setError("");
      setOpen(null);
    } catch {
      setError(`${name} has no activities in it. Export the project from P6 as an XER file and try that.`);
    }
  };

  const loadSample = () =>
    fetch("/sample_schedule.xer")
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((t) => run(t, "Sample schedule"))
      .catch(() => setError("The sample didn't load. You can still open your own XER file."));

  useEffect(() => {
    loadSample();
  }, []);

  const readFile = async (file?: File) => {
    if (!file) return;
    track("schedule_check");
    run(new TextDecoder("windows-1252").decode(await file.arrayBuffer()), file.name);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    readFile(e.dataTransfer.files[0]);
  };

  return (
    <div
      className={`check ${over ? "is-over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div className="check-side">
        {report && (
          <div aria-live="polite">
            <p className="check-source">{source}</p>
            <p className={`check-score s-${report.score >= 80 ? "pass" : report.score >= 60 ? "warn" : "fail"}`}>
              {report.score}<span>/100</span>
            </p>
            <p className="check-verdict">{verdict(report.score)}</p>
            <p className="check-counts">
              {report.activities.toLocaleString()} activities, {report.relationships.toLocaleString()} links
            </p>
          </div>
        )}
        <input ref={input} type="file" accept=".xer" className="sr-only" id="xer-file" tabIndex={-1} aria-label="XER file"
          onChange={(e) => { readFile(e.target.files?.[0]); e.target.value = ""; }} />
        <button className="btn" onClick={() => input.current?.click()}>Open an XER file</button>
        {source && source !== "Sample schedule" && (
          <button className="textlink" onClick={loadSample}>Back to the sample</button>
        )}
        {report && (
          <button className="textlink" onClick={() => window.dispatchEvent(new CustomEvent("laura:ask", { detail: scheduleQuestion(report) }))}>
            Ask Laura what to fix first
          </button>
        )}
        <p className="check-note">Or drop one here. The file is read in your browser and never uploaded. Asking Laura sends only the score and the counts.</p>
        {error && <p className="check-error" role="alert">{error}</p>}
      </div>

      <ul className="check-list">
        {report?.checks.map((c) => (
          <li key={c.name}>
            <button aria-expanded={open === c.name} onClick={() => setOpen(open === c.name ? null : c.name)}>
              <span className={`flag f-${c.status}`}>{STATUS[c.status]}</span>
              <span className="check-name">{c.name}</span>
              <span className="check-num">{c.count}</span>
              <span className="check-target">{c.status === "info" ? "For review" : `Target ${c.target}`}</span>
            </button>
            {open === c.name && (
              <div className="check-detail">
                <p>{c.why}</p>
                {c.items.length > 0 ? (
                  <ul>
                    {c.items.slice(0, SHOWN).map((i, k) => <li key={k}>{i}</li>)}
                    {c.items.length > SHOWN && <li>and {c.items.length - SHOWN} more</li>}
                  </ul>
                ) : <p>None found.</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
