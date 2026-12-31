/**
 * Browser port of github.com/akhilkarthik/p6-schedule-health-checker.
 * Same ten checks, thresholds and scoring as the Python CLI. Two changes for
 * real exports: hours per day come from the activity calendar when the file
 * has one, and WBS summaries and milestones are left out where they don't apply.
 */
export type Row = Record<string, string>;
export type Tables = Record<string, Row[]>;
export type Status = "pass" | "warn" | "fail" | "info";

export interface CheckResult {
  name: string;
  why: string;
  target: string;
  count: number;
  pct: number;
  status: Status;
  items: string[];
}

export interface HealthReport {
  project: string;
  activities: number;
  relationships: number;
  score: number;
  checks: CheckResult[];
}

export function parseXer(text: string): Tables {
  const tables: Tables = {};
  let rows: Row[] | null = null;
  let fields: string[] | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split("\t");
    if (parts[0] === "%T") {
      rows = tables[parts[1].trim()] = [];
      fields = null;
    } else if (parts[0] === "%F") {
      fields = parts.slice(1);
    } else if (parts[0] === "%R" && rows && fields) {
      const row: Row = {};
      fields.forEach((f, i) => (row[f] = parts[i + 1] ?? ""));
      rows.push(row);
    } else if (parts[0] === "%E") break;
  }
  return tables;
}

const num = (v?: string) => {
  const n = parseFloat(v ?? "");
  return Number.isFinite(n) ? n : 0;
};

const HARD = new Set(["CS_MSO", "CS_MEO", "CS_MANDSTART", "CS_MANDFIN"]);
const SOFT = new Set(["CS_MSOA", "CS_MEOB", "CS_ALAP", "CS_MSOB", "CS_MEOA"]);
const REL: Record<string, string> = { PR_SS: "Start to start", PR_FF: "Finish to finish", PR_SF: "Start to finish" };

function result(
  name: string, why: string, total: number, limit: number, items: string[],
  opts: { info?: boolean; count?: number } = {},
): CheckResult {
  const count = opts.count ?? items.length;
  const pct = total ? (count / total) * 100 : 0;
  const status: Status = opts.info ? "info" : count === 0 || pct <= limit ? "pass" : pct <= limit * 2 ? "warn" : "fail";
  return { name, why, count, pct, status, items, target: opts.info ? "Review" : limit === 0 ? "0" : `${limit}% or less` };
}

export function checkSchedule(text: string): HealthReport {
  const t = parseXer(text);
  if (!t.TASK?.length) throw new Error("no-tasks");

  const tasks = t.TASK.filter((a) => a.task_type?.startsWith("TT_") && a.task_type !== "TT_WBS");
  const rels = t.TASKPRED ?? [];
  const byId = new Map(t.TASK.map((a) => [a.task_id, a]));
  const calendars = new Map((t.CALENDAR ?? []).map((c) => [c.clndr_id, num(c.day_hr_cnt)]));
  const days = (a: Row | undefined, hours?: string) => num(hours) / (calendars.get(a?.clndr_id ?? "") || 8);

  const hasPred = new Set(rels.map((r) => r.task_id));
  const hasSucc = new Set(rels.map((r) => r.pred_task_id));
  const resourced = new Set((t.TASKRSRC ?? []).map((r) => r.task_id));

  const label = (a: Row, extra?: string) => `${a.task_code}  ${a.task_name}${extra ? ` (${extra})` : ""}`;
  const code = (id: string) => byId.get(id)?.task_code ?? id;
  const link = (r: Row) => {
    const d = Math.round(days(byId.get(r.pred_task_id), r.lag_hr_cnt));
    return `${code(r.pred_task_id)} to ${code(r.task_id)} (${d > 0 ? "+" : ""}${d}d)`;
  };
  const float = (a: Row) => days(a, a.total_float_hr_cnt);
  const n = tasks.length;
  const isMilestone = (a: Row) => a.task_type === "TT_Mile" || a.task_type === "TT_FinMile";

  const nonFs = rels.filter((r) => r.pred_type && r.pred_type !== "PR_FS");
  const nonFsCounts = Object.keys(REL)
    .map((k) => [REL[k], nonFs.filter((r) => r.pred_type === k).length] as const)
    .filter(([, c]) => c > 0)
    .map(([k, c]) => `${k}: ${c}`);

  const checks: CheckResult[] = [
    result("Open ends", "Activities with no predecessor or no successor. Delays can't flow through them.", n, 5,
      tasks.filter((a) => !hasPred.has(a.task_id) || !hasSucc.has(a.task_id)).map((a) =>
        label(a, [!hasPred.has(a.task_id) && "no predecessor", !hasSucc.has(a.task_id) && "no successor"].filter(Boolean).join(", ")))),
    result("Leads", "Links with negative lag, which hide overlap that should be its own activity.", rels.length, 0,
      rels.filter((r) => num(r.lag_hr_cnt) < 0).map(link)),
    result("Lags", "Links with positive lag. Waiting time is easier to manage as an activity.", rels.length, 5,
      rels.filter((r) => num(r.lag_hr_cnt) > 0).map(link)),
    result("Links that aren't finish to start", "Too many of the other link types make the critical path hard to trust.", rels.length, 10,
      nonFsCounts, { count: nonFs.length }),
    result("Hard constraints", "Fixed dates that override the schedule logic.", n, 5,
      tasks.filter((a) => HARD.has(a.cstr_type)).map((a) => label(a))),
    result("Soft constraints", "Listed for review. They don't affect the score.", n, 100,
      tasks.filter((a) => SOFT.has(a.cstr_type)).map((a) => label(a)), { info: true }),
    result("Float over 44 days", "High float usually means a missing link.", n, 5,
      tasks.filter((a) => float(a) > 44).map((a) => label(a, `${Math.round(float(a))}d`))),
    result("Negative float", "The schedule can't meet a required date.", n, 0,
      tasks.filter((a) => float(a) < 0).map((a) => label(a, `${Math.round(float(a))}d`))),
    result("Duration over 44 days", "Long activities are hard to measure and should be broken down.", n, 5,
      tasks.filter((a) => days(a, a.target_drtn_hr_cnt) > 44).map((a) => label(a, `${Math.round(days(a, a.target_drtn_hr_cnt))}d`))),
    result("No resources", "Unfinished activities with no resource or cost assigned.", n, 5,
      tasks.filter((a) => !resourced.has(a.task_id) && !a.status_code?.endsWith("Complete") && !isMilestone(a)).map((a) => label(a))),
  ];

  const scored = checks.filter((c) => c.status !== "info");
  const points = scored.reduce((s, c) => s + (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);

  return {
    project: t.PROJECT?.[0]?.proj_short_name || "Schedule",
    activities: n,
    relationships: rels.length,
    score: Math.round((points / scored.length) * 100),
    checks,
  };
}

/** The question handed to Laura. Scores and counts only, never activity names. */
export const scheduleQuestion = (r: HealthReport) =>
  `My schedule scored ${r.score}/100 with ${r.activities} activities and ${r.relationships} links. ${r.checks.filter((c) => c.status === "fail" || c.status === "warn").map((c) => `${c.name}: ${c.count} (${c.status})`).join("; ")}. What should I fix first?`;
