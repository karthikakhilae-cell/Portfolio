import { motion } from "framer-motion";
import { Suspense, lazy } from "react";
import { ArrowRight, CalendarRange } from "lucide-react";
import { Link } from "react-router-dom";
import { SKILLS, PROFILE_PIC } from "../constants";

const NeuralBackground = lazy(() => import("../components/3d/NeuralBackground"));

const PLANNING = {
  name: "Planning & Project Controls",
  icon: <CalendarRange className="w-4 h-4" />,
  items: ["Primavera P6 (EPPM & Professional)", "Critical Path & Baselines", "Earned Value (EVM)", "Delay Analysis & EOT", "Procurement to Handover"],
};

export default function About() {
  return (
    // Fixed dark literal, not the theme-reversible `bg-ink` token — this page
    // is always-dark regardless of the light/dark toggle, so a token that
    // flips to near-white in dark mode would break it.
    <main className="pt-24 md:pt-32 pb-20 px-4 sm:px-8 md:px-12 lg:px-24 min-h-screen bg-[#141310] text-white relative overflow-hidden">
      <Suspense fallback={null}>
        <NeuralBackground />
      </Suspense>
      <div className="grid lg:grid-cols-2 gap-12 md:gap-24 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="text-[10px] uppercase tracking-[0.3em] font-semibold opacity-50 mb-4 md:mb-6 block">
            The Person Behind The Lens
          </span>
          <h1 className="text-4xl sm:text-6xl md:text-8xl leading-[0.9] mb-8 md:mb-12 font-display">
            I believe in the beauty of <span className="text-accent">subtraction.</span>
          </h1>
          <div className="space-y-6 md:space-y-8 opacity-70 leading-relaxed text-base md:text-lg font-light">
            <p>
              I'm a planning engineer at ALEC in Abu Dhabi, working on a large data centre project from procurement to testing, commissioning and handover. Before that, at NSH on the Borouge 4 petrochemical expansion, I maintained Primavera P6 master schedules for an AED 6 billion programme with more than 15,000 activities, and cut the weekly progress report from three days to four hours.
            </p>
            <p>
              As an AI ML Data Science curator and designer with experience, I approach every project with the rigor of an archivist and the soul of an artist. My work is defined by a commitment to silence in a world of digital noise.
            </p>
            <p>
              I specialize in creating high-end Data science experiences for firms, luxury brands, and independent artists. My background in fine arts and engineering allows me to bridge the gap between technical complexity and aesthetic purity.
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 md:gap-12 mt-12 md:mt-16">
            {[PLANNING, ...SKILLS].map(skill => (
              <div key={skill.name} className="space-y-3 md:space-y-4">
                <div className="flex items-center gap-2 text-accent">
                  {skill.icon}
                  <span className="text-[9px] md:text-[10px] uppercase tracking-widest font-bold">{skill.name}</span>
                </div>
                <ul className="space-y-1 md:space-y-2">
                  {skill.items.map(item => (
                    <li key={item} className="text-xs md:text-sm opacity-50">{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <Link
            to="/planning"
            className="mt-12 md:mt-16 inline-flex items-center gap-4 rounded-full bg-[#F2F0E8] px-8 py-4 text-xs font-bold uppercase tracking-widest text-[#141310] hover:bg-accent hover:text-white transition-all duration-500"
          >
            See my planning work <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="relative mt-12 lg:mt-0"
        >
          <img
            src={PROFILE_PIC}
            alt="Portrait"
            className="w-full aspect-[3/4] object-cover rounded-2xl md:rounded-3xl"
            referrerPolicy="no-referrer"
          />
          <div className="absolute -top-6 -right-4 sm:top-12 sm:-left-12 sm:right-auto bg-accent p-6 sm:p-12 rounded-2xl sm:rounded-3xl shadow-2xl">
            <div className="text-2xl sm:text-4xl font-display mb-2 sm:mb-4">5+</div>
            <div className="text-[8px] sm:text-[10px] uppercase tracking-widest font-bold opacity-70">Years of Experience</div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
