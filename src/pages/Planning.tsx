import { ArrowRight, CalendarClock, FileCheck2, Layers, Timer } from "lucide-react";
import { Link } from "react-router-dom";
import PageHead, { CARD, SECTION, SectionHead } from "../components/PageHead";
import HallBuild from "../components/hall/HallBuild";
import CareerSchedule from "../components/schedule/CareerSchedule";
import RiskSimulator from "../components/schedule/RiskSimulator";

const RESULTS = [
  { icon: Layers, value: "AED 6B", label: "Programme planned in P6", color: "#267365" },
  { icon: CalendarClock, value: "15,000+", label: "Activities maintained", color: "#314E52" },
  { icon: FileCheck2, value: "120+", label: "Change requests assessed", color: "#C06C54" },
  { icon: Timer, value: "3d to 4h", label: "Weekly report time", color: "#A6790C" },
];

const OFFER = [
  { title: "A programme you can defend", text: "Integrated P6 schedules with sound logic, a clean baseline and a critical path that stands up to questions. When delays come, the analysis and EOT records are ready." },
  { title: "Numbers before the meeting starts", text: "Power BI connected straight to P6 through SQL Server. SPI, CPI and schedule health stay current without anyone rebuilding a spreadsheet." },
  { title: "Problems found while they're cheap", text: "My own schedule checker catches open ends, bad float and risky constraints before a baseline goes out, not after a claim comes in." },
  { title: "Less admin for the whole team", text: "If a task repeats every week, I automate it with Python, SQL or an AI agent, so engineers get their time back." },
];

export default function Planning() {
  return (
    <main className="pt-24 md:pt-32 pb-20 min-h-screen bg-bg">
      <PageHead label="Planning Engineer, ALEC" title={<>Planning, with <span className="text-accent">data</span> behind it.</>}>
        I plan data centre and petrochemical projects in Primavera P6, and use Python, Power BI and AI to find the problems before site does.
      </PageHead>

      <section className="py-16 px-4 sm:px-8 md:px-12 lg:px-24 bg-accent/6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-6 text-center">
          {RESULTS.map(({ icon: Icon, ...r }) => (
            <div key={r.label} className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center" style={{ borderColor: `${r.color}40`, color: r.color }}><Icon className="w-5 h-5" /></div>
              <div className="text-3xl md:text-4xl font-display text-ink">{r.value}</div>
              <div className="text-[11px] uppercase tracking-widest font-bold text-muted">{r.label}</div>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-muted">Results from my time at NSH on the Borouge 4 petrochemical expansion.</p>
      </section>

      <section className={SECTION}>
        <SectionHead label="Delay risk" title="Will it be ready on time?">
          A programme gives you one finish date. I treat it as a forecast: run it thousands of times with realistic delays, then see which date holds.
        </SectionHead>
        <div className={CARD}><RiskSimulator /></div>
        <p className="mt-6 text-sm text-muted">Example programme with made-up durations, not a real project.</p>
      </section>

      <HallBuild />

      <section className={SECTION}>
        <SectionHead label="What you get" title="Why hire me." />
        <div className="grid sm:grid-cols-2 gap-4 md:gap-6">
          {OFFER.map((o) => (
            <div key={o.title} className={CARD}>
              <h3 className="text-2xl font-display mb-3">{o.title}</h3>
              <p className="text-base text-muted leading-relaxed">{o.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 sm:px-8 md:px-12 lg:px-24 pb-16 md:pb-24">
        <SectionHead label="Career" title="My career, on schedule." />
        <CareerSchedule />
        <div className="mt-12 flex flex-wrap gap-4">
          <Link className="btn" to="/schedule-check">Test your schedule <ArrowRight className="w-4 h-4" /></Link>
          <Link className="btn" to="/data-centre">See how a data centre works <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </section>
    </main>
  );
}
