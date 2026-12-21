"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Empty, PageHeader, Reveal, Segmented } from "@/components/ui";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalModal } from "@/components/goals/GoalModal";
import { goalView, type GoalView } from "@/lib/goals";
import { useIndex, useNow } from "@/hooks/useLifelogData";
import { useLifelog } from "@/store/lifelog";

type Tab = "active" | "upcoming" | "paused" | "previous";

export default function GoalsPage() {
  const now = useNow();
  const index = useIndex();
  const goals = useLifelog((s) => s.goals);
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("active");
  const [open, setOpen] = useState(false);

  const match = (v: GoalView) => (tab === "previous" ? v === "completed" || v === "abandoned" : v === tab);
  const list = goals.filter((g) => match(goalView(g, now))).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const count = (t: Tab) => goals.filter((g) => {
    const v = goalView(g, now);
    return t === "previous" ? v === "completed" || v === "abandoned" : v === t;
  }).length;

  return (
    <Reveal deps={[tab]}>
      <PageHeader
        eyebrow="Goal management"
        title={
          <>
            What do you <em className="text-ember">want to achieve?</em>
          </>
        }
      >
        <Button onClick={() => setOpen(true)}>
          <Plus size={16} /> Create goal
        </Button>
      </PageHeader>

      <div data-reveal className="mb-6">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: `Active · ${count("active")}` },
            { value: "upcoming", label: `Upcoming · ${count("upcoming")}` },
            { value: "paused", label: `Paused · ${count("paused")}` },
            { value: "previous", label: `Previous · ${count("previous")}` },
          ]}
        />
      </div>

      {list.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => (
            <GoalCard key={g.id} goal={g} index={index} now={now} />
          ))}
        </div>
      ) : (
        <div data-reveal>
          <Empty title={tab === "active" ? "No active goals yet" : `No ${tab} goals`}>
            {tab === "active" && (
              <>
                LIFELOG never suggests goals. Write the one that matters to you.
                <div className="mt-5">
                  <Button onClick={() => setOpen(true)}>
                    <Plus size={16} /> Create your first goal
                  </Button>
                </div>
              </>
            )}
          </Empty>
        </div>
      )}
      <GoalModal open={open} onClose={() => setOpen(false)} onSaved={(id) => router.push(`/dashboard/goals/${id}`)} />
    </Reveal>
  );
}
