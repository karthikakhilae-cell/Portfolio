import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PageHead, { SECTION } from "../components/PageHead";
import Model from "../components/hall/Model";
import { SYSTEMS } from "../lib/systems";

const TINTS = ["bg-white", "bg-[#314E52]/10", "bg-[#267365]/10", "bg-[#C06C54]/12", "bg-accent/10"];

export default function Systems() {
  const [focus, setFocus] = useState("all");
  return (
    <main className="pt-24 md:pt-32 pb-20 min-h-screen bg-bg">
      <PageHead label="Explained in 3D" title={<>How a data centre <span className="text-accent">works.</span></>}>
        Five systems have to be ready on the same day. Point at one to find it in the model, or open it to see how it works and how to plan it.
      </PageHead>
      <div className="stage noir"><Model focus={focus} /></div>
      <section className={SECTION}>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 md:gap-6" onMouseLeave={() => setFocus("all")}>
          {SYSTEMS.map((s, i) => (
            <li key={s.id} className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"} onMouseEnter={() => setFocus(s.id)} onFocus={() => setFocus(s.id)} onBlur={() => setFocus("all")}>
              <Link to={`/data-centre/${s.id}`} className={`group h-full p-8 md:p-10 ${TINTS[i]} rounded-[2rem] md:rounded-[2.5rem] border border-line/5 hover:border-accent/20 hover:shadow-2xl hover:shadow-accent/5 transition-all duration-700 flex flex-col justify-between min-h-[240px]`}>
                <div>
                  <h2 className="text-2xl md:text-3xl mb-3 font-display group-hover:text-accent transition-colors">{s.name}</h2>
                  <p className="text-muted leading-relaxed">{s.summary}</p>
                </div>
                <div className="flex justify-end mt-8">
                  <div className="w-12 h-12 rounded-full border border-line flex items-center justify-center group-hover:bg-accent group-hover:text-white transition-all duration-500"><ArrowRight className="w-5 h-5" /></div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-sm text-muted">A simplified teaching model drawn from public sources. It isn't a real facility or a design to build from.</p>
      </section>
    </main>
  );
}
