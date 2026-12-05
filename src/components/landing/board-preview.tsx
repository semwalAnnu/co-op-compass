import { cn } from "@/lib/utils";

type Card = { role: string; company: string; meta: string; due?: string };
type Column = { name: string; dot: string; cards: Card[]; className?: string };

const COLUMNS: Column[] = [
  {
    name: "Saved",
    dot: "bg-saved",
    cards: [
      { role: "Software Developer Intern", company: "Shopify", meta: "Toronto", due: "Due in 3 days" },
      { role: "Data Analyst Co-op", company: "RBC", meta: "Toronto" },
    ],
  },
  {
    name: "Applied",
    dot: "bg-applied",
    cards: [
      { role: "Backend Engineering Intern", company: "Wealthsimple", meta: "Remote" },
      { role: "Product Design Intern", company: "Figma", meta: "Hybrid" },
    ],
  },
  {
    name: "Interview",
    dot: "bg-interview",
    className: "hidden sm:flex",
    cards: [{ role: "Platform Engineer Co-op", company: "Stripe", meta: "Remote" }],
  },
];

function PreviewCard({ card }: { card: Card }) {
  return (
    <div className="rounded-md border border-line bg-surface p-3 shadow-card">
      <div className="flex items-start gap-2.5">
        <span className="hidden size-7 shrink-0 min-[440px]:grid place-items-center rounded-sm bg-surface-sunken text-[11px] font-semibold text-ink-soft">
          {card.company[0]}
        </span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">{card.role}</p>
          <p className="truncate text-xs text-ink-muted">
            {card.company}
            <span className="hidden min-[440px]:inline">, {card.meta}</span>
          </p>
        </div>
      </div>
      {card.due && (
        <span className="mt-2.5 inline-flex rounded-xs bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium text-warning-text">
          {card.due}
        </span>
      )}
    </div>
  );
}

export function BoardPreview({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("overflow-hidden rounded-xl border border-line bg-surface-sunken shadow-lift", className)}
    >
      <div className="flex h-10 items-center gap-1.5 border-b border-line bg-surface px-4">
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="size-2.5 rounded-full bg-line-strong" />
        <span className="ml-3 text-xs font-medium text-ink-muted">Board</span>
      </div>
      <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:gap-4 sm:p-5 lg:grid-cols-[repeat(3,minmax(0,17.5rem))] lg:gap-5 lg:pb-8">
        {COLUMNS.map((col) => (
          <div key={col.name} className={cn("flex min-w-0 flex-col gap-2.5", col.className)}>
            <div className="flex items-center gap-2 px-1 text-xs font-medium text-ink-soft">
              <span className={cn("size-2 rounded-full", col.dot)} />
              {col.name}
              <span className="text-ink-faint tabular">{col.cards.length}</span>
            </div>
            {col.cards.map((card) => (
              <PreviewCard key={card.role} card={card} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
