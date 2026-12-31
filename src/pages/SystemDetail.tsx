import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CARD, SECTION, SectionHead } from "../components/PageHead";
import Model from "../components/hall/Model";
import { SYSTEMS } from "../lib/systems";
import NotFound from "./NotFound";

export default function SystemDetail() {
  const { id } = useParams<{ id: string }>();
  const index = SYSTEMS.findIndex((s) => s.id === id);
  const [search] = useSearchParams();
  const part = search.get("part");
  const [step, setStep] = useState<number | null>(null);
  // ?part= opens the page with that part lit up
  useEffect(() => {
    const i = SYSTEMS[index]?.steps.findIndex((x) => x.part === part) ?? -1;
    setStep(i < 0 ? null : i);
  }, [index, part]);
  if (index < 0) return <NotFound />;
  const s = SYSTEMS[index];
  const next = SYSTEMS[(index + 1) % SYSTEMS.length];

  return (
    <main className="pt-24 md:pt-32 pb-20 min-h-screen bg-bg">
      <div className="px-4 sm:px-8 md:px-12 lg:px-24 mb-12 md:mb-16">
        <Link to="/data-centre" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-accent transition-colors mb-10">
          <ArrowLeft className="w-4 h-4" /> All systems
        </Link>
        <h1 className="text-4xl sm:text-5xl md:text-7xl font-display leading-[1] max-w-5xl">{s.title}</h1>
      </div>

      <section className="stage stage-split noir" aria-labelledby="steps">
        <Model focus={step === null ? s.id : s.steps[step].part} close={s.close} />
        <div className="steps">
          <h2 id="steps">{s.stepsTitle}</h2>
          <ol>
            {s.steps.map((x, i) => (
              <li key={x.name}>
                <button aria-pressed={step === i} onClick={() => setStep(step === i ? null : i)}>
                  <strong>{x.name}</strong>
                  <span>{x.text}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={SECTION}>
        <SectionHead label="Planning it" title="What I'd watch." />
        <div className="grid sm:grid-cols-2 gap-4 md:gap-6">
          {s.planner.map(([k, v]) => (
            <div key={k} className={CARD}><h3 className="text-2xl font-display mb-3">{k}</h3><p className="text-muted leading-relaxed">{v}</p></div>
          ))}
        </div>
      </section>

      <section className="px-4 sm:px-8 md:px-12 lg:px-24 grid lg:grid-cols-[1.25fr_1fr] gap-16">
        <div>
          <h2 className="text-3xl md:text-4xl font-display">How it's tested, level 1 to 5</h2>
          <ol className="levels">{s.tests.map(([k, v]) => <li key={k}><strong>{k}</strong><span>{v}</span></li>)}</ol>
        </div>
        <div>
          <h2 className="text-3xl md:text-4xl font-display">{s.choices.title}</h2>
          <dl className="choices">{s.choices.items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </section>

      <section className={SECTION}>
        <h2 className="text-3xl md:text-4xl font-display">Read more</h2>
        <ul className="sources">
          {s.sources.map(([k, u]) => <li key={u}><a className="textlink" href={u} target="_blank" rel="noopener noreferrer">{k}</a></li>)}
        </ul>
        <p className="mt-8 mb-10 text-sm text-muted">A simplified teaching model drawn from public sources. It isn't a real facility or a design to build from.</p>
        <Link className="btn" to={`/data-centre/${next.id}`}>Next: {next.name} <ArrowRight className="w-4 h-4" /></Link>
      </section>
    </main>
  );
}
