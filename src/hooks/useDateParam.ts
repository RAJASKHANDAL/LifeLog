"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format, isValid, parse } from "date-fns";

/** The selected date lives in the URL (?date=yyyy-MM-dd) so every view is linkable. */
export function useDateParam(now: Date) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get("date");
  const parsed = raw ? parse(raw, "yyyy-MM-dd", now) : null;
  const date = parsed && isValid(parsed) ? parsed : now;
  const setDate = useCallback(
    (d: Date) => router.replace(`${pathname}?date=${format(d, "yyyy-MM-dd")}`, { scroll: false }),
    [router, pathname]
  );
  return [date, setDate] as const;
}
