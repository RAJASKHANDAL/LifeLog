"use client";

import { forwardRef, use, useEffect, useRef, type ReactNode, type ButtonHTMLAttributes } from "react";
import { browser } from "react-dom";
import Link from "next/link";
import clsx from "clsx";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { X } from "lucide-react";

gsap.registerPlugin(useGSAP);

export function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Days are grouped in the visitor's own timezone, which only the browser knows."));
  return <>{children}</>;
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={clsx("group inline-flex items-center gap-2.5", className)}>
      <span className="relative grid h-7 w-7 place-items-center rounded-full border border-paper/25">
        <span className="absolute inset-[5px] rounded-full border border-dashed border-paper/30 transition-transform duration-700 group-hover:rotate-180" />
        <span className="h-1.5 w-1.5 rounded-full bg-ember" />
      </span>
      <span className="font-mono text-[13px] tracking-[0.28em]">LIFELOG</span>
    </Link>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md";
};

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = "primary", size = "md", className, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      {...props}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.98]",
        size === "sm" ? "h-8 px-3.5 text-[13px]" : "h-10 px-5 text-sm",
        variant === "primary" && "bg-paper text-ink hover:bg-white",
        variant === "outline" && "border border-line-2 text-paper hover:border-paper/40 hover:bg-white/[0.03]",
        variant === "ghost" && "text-muted hover:bg-white/[0.05] hover:text-paper",
        variant === "danger" && "border border-[#c2453f]/40 text-[#ff8a84] hover:bg-[#c2453f]/10",
        className
      )}
    />
  );
});

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  width?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useGSAP(
    () => {
      if (!open) return;
      gsap.fromTo("[data-backdrop]", { opacity: 0 }, { opacity: 1, duration: 0.25 });
      gsap.fromTo(
        "[data-panel]",
        { y: 24, opacity: 0, scale: 0.98 },
        { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "expo.out" }
      );
    },
    { scope: ref, dependencies: [open] }
  );
  if (!open) return null;
  return (
    <div ref={ref} className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div data-backdrop className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        data-panel
        className={clsx(
          "relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-line-2 bg-ink-2 p-6 shadow-2xl scroll-thin sm:rounded-3xl sm:p-8",
          width
        )}
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
            <h2 className="serif text-3xl leading-none">{title}</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-white/5 hover:text-paper" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] text-muted">
        <span>{label}</span>
        {hint && <span className="text-[12px] text-faint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header data-reveal className="mb-12 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="eyebrow mb-3">{eyebrow}</div>
        <h1 className="serif text-4xl leading-[0.95] md:text-[3.5rem]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 md:max-w-[55%] md:justify-end">{children}</div>}
    </header>
  );
}

export function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div data-reveal className={clsx("card relative overflow-hidden p-6", accent && "border-ember/30")}>
      {accent && <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-ember/20 blur-3xl" />}
      <div className="eyebrow mb-5">{label}</div>
      <div className="serif text-4xl leading-none tracking-tight">{value}</div>
      {sub && <div className="mt-2 text-[13px] text-muted">{sub}</div>}
    </div>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  /** Kept for callers; not shown, so each card carries a single heading. */
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section data-reveal className={clsx("card p-6 md:p-7", className)}>
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-base font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="hatch grid place-items-center rounded-2xl border border-dashed border-line-2 px-6 py-12 text-center">
      <div>
        <div className="serif text-2xl">{title}</div>
        {children && <div className="mt-2 text-sm text-muted">{children}</div>}
      </div>
    </div>
  );
}

/** Staggered entrance for anything marked data-reveal inside the scope. */
export function Reveal({ children, deps = [] }: { children: ReactNode; deps?: unknown[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.from("[data-reveal]", {
        y: 26,
        opacity: 0,
        duration: 0.8,
        ease: "expo.out",
        stagger: 0.05,
        clearProps: "transform,opacity",
      });
    },
    { scope: ref, dependencies: deps }
  );
  return <div ref={ref}>{children}</div>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-line-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={clsx(
            "rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
            value === o.value ? "bg-paper text-ink" : "text-muted hover:text-paper"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
