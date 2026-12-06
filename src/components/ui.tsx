import { type ReactNode, useEffect } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import type { CEFR } from "@/types";

export function PageHeader({ number, eyebrow, title, subtitle, actions }: { number?: string; eyebrow: string; title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-10 fade-up">
      <div className="flex items-center gap-3">
        {number && <span className="font-serif text-sm italic text-wine">N° {number}</span>}
        <span className="eyebrow">{eyebrow}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display">{title}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {subtitle && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-2">{subtitle}</p>}
      <div className="rule mt-6" />
    </header>
  );
}

export function Section({ title, eyebrow, children, actions, className = "" }: { title?: string; eyebrow?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`mb-12 ${className}`}>
      {(title || eyebrow) && (
        <div className="mb-4 flex items-end justify-between gap-4 border-b border-line pb-2">
          <div>
            {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
            {title && <h2 className="h2">{title}</h2>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function LevelTag({ level }: { level: CEFR | string }) {
  return <span className="tag-level">{level}</span>;
}

export function Progress({ value, tone = "olive", className = "" }: { value: number; tone?: "olive" | "wine" | "ink"; className?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const color = tone === "olive" ? "bg-olive" : tone === "wine" ? "bg-wine" : "bg-ink";
  return (
    <div className={`h-[3px] w-full bg-paper-3 ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="mt-1 font-serif text-3xl font-light tabular-nums text-ink">{value}</div>
      {note && <div className="mt-0.5 text-xs text-ink-3">{note}</div>}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-2">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      {label}
    </span>
  );
}

export function Notice({ tone = "info", children, onClose }: { tone?: "info" | "error" | "success"; children: ReactNode; onClose?: () => void }) {
  const styles = tone === "error" ? "border-wine/40 bg-wine-soft text-ink" : tone === "success" ? "border-olive/40 bg-olive-soft text-ink" : "border-line bg-paper-2 text-ink-2";
  return (
    <div className={`flex items-start gap-3 rounded-sm border px-4 py-3 text-sm ${styles}`} role={tone === "error" ? "alert" : "status"}>
      {tone === "error" && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-wine" aria-hidden />}
      <div className="flex-1 leading-relaxed">{children}</div>
      {onClose && (
        <button onClick={onClose} className="text-ink-3 hover:text-ink" aria-label="Dismiss">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-line px-6 py-10 text-center">
      <p className="font-serif text-lg italic text-ink-2">{title}</p>
      {children && <div className="mt-3 text-sm text-ink-3">{children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fade-up max-h-[90vh] w-full overflow-y-auto border border-line bg-paper p-6 shadow-xl ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-line pb-3">
          <h2 className="h2">{title}</h2>
          <button onClick={onClose} className="text-ink-3 hover:text-ink" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-line" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`-mb-px border-b-2 pb-2 text-sm transition-colors ${value === o.value ? "border-wine font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-2">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

export function pct(x: number | null | undefined): string {
  return x == null ? "—" : `${Math.round(x * 100)}%`;
}

/** Minimal, safe Markdown subset for tutor replies: paragraphs, bullet lists, **bold**, *italic*. */
export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className={`space-y-3 leading-relaxed ${className}`}>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          const ordered = /^\s*\d+\./.test(lines[0]);
          const items = lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>);
          return ordered ? (
            <ol key={i} className="list-decimal space-y-1 pl-5">
              {items}
            </ol>
          ) : (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {items}
            </ul>
          );
        }
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l.replace(/^#+\s*/, ""))}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function inline(s: string): ReactNode[] {
  const parts = s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i} className="font-serif italic">{p.slice(1, -1)}</em>;
    return <span key={i}>{p}</span>;
  });
}
