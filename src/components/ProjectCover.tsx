// Drawn covers for projects without a screenshot, in the site's own palette.
const BARS = [[8, 30, 14], [26, 40, 26], [40, 34, 38], [58, 46, 50], [84, 30, 62], [98, 40, 74]];

const ART: Record<string, { bg: string; draw: React.ReactNode }> = {
  "isometric-bom-extractor": {
    bg: "#314E52",
    draw: <g fill="none" stroke="#F6F4EC" strokeWidth="2"><path d="M20 70 L55 50 L55 28 L92 49 L126 30" /><path d="M55 50 L92 71 L92 49" opacity=".5" /><g fill="#D9A441" stroke="none"><circle cx="55" cy="50" r="4" /><circle cx="92" cy="49" r="4" /></g><path d="M112 66h28M112 73h28M112 80h18" stroke="#D9A441" /></g>,
  },
  "p6-schedule-health-checker": {
    bg: "#267365",
    draw: <g><g fill="#F6F4EC">{BARS.map(([x, w, y], i) => <rect key={y} x={x + 12} y={y + 8} width={w} height="7" rx="2" opacity={i === 2 ? 0 : 0.85} />)}</g><rect x="52" y="46" width="34" height="7" rx="2" fill="#E9A48F" /><path d="M116 24l6 6 12-14" fill="none" stroke="#F6F4EC" strokeWidth="3" /></g>,
  },
  "p6-schedule-visualizer": {
    bg: "#5F6B4E",
    draw: <g fill="none" stroke="#F6F4EC" strokeWidth="2.5"><path d="M18 90 C55 88 62 30 142 24" /><path d="M18 90 C62 90 74 46 142 40" stroke="#D9A441" /><path d="M18 18v72h124" strokeWidth="1" opacity=".6" /></g>,
  },
  "p6-schedule-ai-automation": {
    bg: "#1D1C1A",
    draw: <g><g fill="#9AAA80">{BARS.slice(0, 4).map(([x, w, y]) => <rect key={y} x={x * 0.5 + 14} y={y + 14} width={w * 0.8} height="7" rx="2" />)}</g><path d="M92 32h50M92 44h50M92 56h42M92 68h50M92 80h28" stroke="#F6F4EC" strokeWidth="2.5" opacity=".85" /></g>,
  },
  "evm-dashboard": {
    bg: "#A8553E",
    draw: <g><g fill="#F6F4EC" opacity=".85">{[26, 34, 45, 52, 60, 64].map((h, i) => <rect key={h} x={22 + i * 20} y={92 - h} width="12" height={h} rx="2" />)}</g><path d="M22 74 L48 62 L68 50 L88 40 L108 30 L134 24" fill="none" stroke="#1D1C1A" strokeWidth="2.5" /></g>,
  },
  "face-detection": {
    bg: "#267365",
    draw: <g fill="none" stroke="#F6F4EC" strokeWidth="2.5"><g stroke="#D9A441"><path d="M46 34V20h14M100 20h14v14M114 76v14h-14M60 90H46V76" /></g><path d="M80 32c-12 0-18 9-18 21 0 14 8 26 18 26s18-12 18-26c0-12-6-21-18-21Z" /><path d="M72 66c4 5 12 5 16 0" /><g fill="#F6F4EC" stroke="none"><circle cx="73" cy="52" r="2.5" /><circle cx="87" cy="52" r="2.5" /></g></g>,
  },
  minigpt: {
    bg: "#314E52",
    draw: <g stroke="#F6F4EC" strokeWidth="1">{[25, 55, 85].flatMap((a) => [20, 42, 64, 86].flatMap((b) => [[40, a, 80, b], [80, b, 120, a]])).map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} opacity=".35" />)}<g fill="#D9A441" stroke="none">{[25, 55, 85].flatMap((y) => [<circle key={y} cx="40" cy={y} r="5" />, <circle key={`o${y}`} cx="120" cy={y} r="5" />])}{[20, 42, 64, 86].map((y) => <circle key={y} cx="80" cy={y} r="5" fill="#F6F4EC" />)}</g></g>,
  },
};

const PLAIN = { bg: "#5F6B4E", draw: <g fill="none" stroke="#F6F4EC" strokeWidth="2.5"><path d="M18 18v72h124" strokeWidth="1" opacity=".6" /><path d="M24 80 L52 58 L82 66 L136 28" /><circle cx="136" cy="28" r="4" fill="#D9A441" stroke="none" /></g> };

export default function ProjectCover({ id }: { id: string }) {
  const art = ART[id] ?? PLAIN;
  return (
    <svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" className="w-full h-full transition-transform duration-700 group-hover:scale-105" style={{ background: art.bg }} aria-hidden="true">
      {art.draw}
    </svg>
  );
}
