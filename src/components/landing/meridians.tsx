export function Meridians({ className }: { className?: string }) {
  const arcs = [0.12, 0.3, 0.5, 0.7, 0.88];
  return (
    <svg viewBox="0 0 800 800" fill="none" aria-hidden className={className}>
      <circle cx="400" cy="400" r="380" className="stroke-line-strong" strokeWidth="1" />
      {arcs.map((k) => (
        <ellipse key={k} cx="400" cy="400" rx={380 * Math.abs(1 - 2 * k)} ry="380" className="stroke-line" strokeWidth="1" />
      ))}
      {[-0.6, -0.3, 0, 0.3, 0.6].map((t) => {
        const y = 400 + t * 380;
        const half = Math.sqrt(380 * 380 - (y - 400) ** 2);
        return <line key={t} x1={400 - half} x2={400 + half} y1={y} y2={y} className="stroke-line" strokeWidth="1" />;
      })}
      <ellipse cx="400" cy="400" rx={380 * 0.24} ry="380" className="stroke-meridian" strokeWidth="1.5" />
    </svg>
  );
}
