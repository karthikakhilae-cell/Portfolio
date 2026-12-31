import { motion } from "framer-motion";
import { ReactNode } from "react";

/** The opening block used across the site: small label, large title, short intro. */
export default function PageHead({ label, title, children }: { label: string; title: ReactNode; children?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 sm:px-8 md:px-12 lg:px-24 max-w-6xl mb-12 md:mb-20">
      <span className="text-[10px] uppercase tracking-[0.3em] font-semibold text-accent mb-4 md:mb-6 block">{label}</span>
      <h1 className="text-4xl sm:text-6xl md:text-8xl font-display leading-[0.95] mb-6 md:mb-8">{title}</h1>
      <div className="text-muted text-base md:text-lg leading-relaxed max-w-2xl font-light">{children}</div>
    </motion.div>
  );
}

export function SectionHead({ label, title, children }: { label: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-4xl mb-10 md:mb-14">
      <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-accent mb-4 block">{label}</span>
      <h2 className="text-3xl sm:text-4xl md:text-6xl font-display leading-tight">{title}</h2>
      {children && <p className="mt-4 text-base text-muted max-w-xl leading-relaxed font-light">{children}</p>}
    </div>
  );
}

export const SECTION = "px-4 sm:px-8 md:px-12 lg:px-24 py-16 md:py-24";
export const CARD = "bg-white p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] border border-line/5";
