import PageHead, { CARD, SECTION, SectionHead } from "../components/PageHead";
import ScheduleCheck from "../components/schedule/ScheduleCheck";
import { checkSchedule } from "../lib/xer";

// The names, targets and reasons come from the checker itself, so they can't drift apart.
const CHECKS = checkSchedule("%T\tTASK\n%F\ttask_id\ttask_type\n%R\t1\tTT_Task").checks;

export default function SchedulePage() {
  return (
    <main className="pt-24 md:pt-32 pb-20 min-h-screen bg-bg">
      <PageHead label="Free tool" title={<>P6 schedule <span className="text-accent">checker.</span></>}>
        Open a Primavera P6 export to see where its logic is weak. It runs ten checks from the DCMA 14-point method and scores the result out of 100. The sample has faults on purpose.
      </PageHead>
      <div className="px-4 sm:px-8 md:px-12 lg:px-24"><ScheduleCheck /></div>

      <section className={SECTION}>
        <SectionHead label="The ten checks" title="What it looks for." />
        <dl className="grid sm:grid-cols-2 gap-x-12">
          {CHECKS.map((c) => (
            <div key={c.name} className="py-5 border-t border-line">
              <dt className="text-lg font-display mb-1">{c.name}</dt>
              <dd className="text-muted leading-relaxed">{c.why}{c.status !== "info" && ` Target: ${c.target}.`}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="px-4 sm:px-8 md:px-12 lg:px-24 grid md:grid-cols-2 gap-4 md:gap-6">
        <div className={CARD}>
          <h2 className="text-2xl font-display mb-3">Export an XER file from P6</h2>
          <p className="text-muted leading-relaxed">In P6 Professional, open the project, choose File, then Export, and pick Primavera P6 (XER). Select the project, choose where to save it, and finish. Then open that file here.</p>
        </div>
        <div className={CARD}>
          <h2 className="text-2xl font-display mb-3">How the score works</h2>
          <p className="text-muted leading-relaxed">A pass counts as one, a warning as half and a fail as zero. The score is the average. It measures the logic only and doesn't replace a proper schedule review.</p>
          <p className="mt-4"><a className="textlink" href="https://github.com/akhilkarthik/p6-schedule-health-checker" target="_blank" rel="noopener noreferrer">Get the Python version with PDF reports</a></p>
        </div>
      </section>
    </main>
  );
}
