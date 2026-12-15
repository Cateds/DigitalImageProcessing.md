interface GlassPillListProps {
  items: string[];
  className?: string;
}

export default function GlassPillList({ items, className = "" }: GlassPillListProps) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {items.map((label) => (
        <span
          key={label}
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-mono tabular-nums bg-[var(--surface-card)] border border-[var(--hairline)] text-[var(--ink-secondary)]"
        >
          {label}
        </span>
      ))}
    </div>
  );
}
