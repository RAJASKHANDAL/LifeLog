"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui";

export function DateNav({
  label,
  sub,
  onPrev,
  onNext,
  onToday,
  nextDisabled,
  children,
}: {
  label: string;
  sub?: string;
  onPrev: () => void;
  onNext: () => void;
  onToday?: () => void;
  nextDisabled?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center rounded-full border border-line-2">
        <button onClick={onPrev} className="rounded-l-full p-2.5 text-muted hover:text-paper" aria-label="Previous">
          <ChevronLeft size={16} />
        </button>
        <div className="min-w-[150px] px-2 text-center">
          <div className="text-[13px] leading-tight">{label}</div>
          {sub && <div className="font-mono text-[10px] text-faint">{sub}</div>}
        </div>
        <button onClick={onNext} disabled={nextDisabled} className="rounded-r-full p-2.5 text-muted hover:text-paper disabled:opacity-30" aria-label="Next">
          <ChevronRight size={16} />
        </button>
      </div>
      {onToday && (
        <Button variant="outline" size="sm" onClick={onToday}>
          Today
        </Button>
      )}
      {children}
    </div>
  );
}
