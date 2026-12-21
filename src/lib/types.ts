export type GoalStatus = "active" | "paused" | "completed" | "abandoned";

/** A record of what the user actually did. Timestamps are stored as UTC ISO strings. */
export interface Activity {
  id: string;
  title: string;
  start: string;
  end: string;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  /** yyyy-MM-dd, local calendar date */
  startDate: string;
  /** yyyy-MM-dd, local calendar date (automatically calculated) */
  endDate: string;
  durationLabel: string;
  status: GoalStatus;
  createdAt: string;
  completedAt: string | null;
  milestones: Milestone[];
  /** Optional: activity names (as the user writes them) that count towards this goal. */
  linkedNames: string[];
  /** User-controlled progress assessment, 0–100. Time spent ≠ achievement. */
  progress: number;
}

export interface Profile {
  name: string;
  email: string;
  createdAt: string;
}

export interface Prefs {
  weekStartsOn: 0 | 1;
  timeFormat: "24h" | "12h";
}
