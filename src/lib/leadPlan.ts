export type LeadPriority = "hot" | "warm" | "cold";
export type FollowUpFilter = "all" | "overdue" | "today" | "upcoming" | "none";

export const priorityOptions: { value: LeadPriority; label: string }[] = [
  { value: "hot", label: "Hot" },
  { value: "warm", label: "Warm" },
  { value: "cold", label: "Cold" },
];

export const followUpFilterOptions: { value: FollowUpFilter; label: string }[] = [
  { value: "all", label: "All follow-ups" },
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "none", label: "No follow-up" },
];

export const priorityConfig: Record<LeadPriority, { label: string; style: string; dot: string }> = {
  hot: { label: "Hot", style: "bg-rose-50 text-rose-700 ring-rose-100", dot: "bg-rose-500" },
  warm: { label: "Warm", style: "bg-amber-50 text-amber-700 ring-amber-100", dot: "bg-amber-500" },
  cold: { label: "Cold", style: "bg-sky-50 text-sky-700 ring-sky-100", dot: "bg-sky-500" },
};

export const followUpDayBounds = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const next = new Date(start);
  next.setDate(next.getDate() + 1);
  return { start, next };
};

export const getFollowUpBadge = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const { start, next } = followUpDayBounds();
  const day = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

  if (date < start) {
    return { label: `Overdue · ${day}`, style: "bg-rose-50 text-rose-700 ring-rose-100" };
  }
  if (date < next) {
    return { label: "Due today", style: "bg-amber-50 text-amber-700 ring-amber-100" };
  }
  return { label: `Follow-up · ${day}`, style: "bg-indigo-50 text-indigo-700 ring-indigo-100" };
};

export const toDateInputValue = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
