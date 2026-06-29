// Single source of truth for status metadata -- order here is left-to-right
// column order on the board. Mirrors backend/app/models.py KANBAN_COLUMN_ORDER.
export const STATUSES = [
  { key: "Applied", label: "Applied", color: "var(--status-applied)" },
  { key: "Screening", label: "Screening", color: "var(--status-screening)" },
  { key: "Interview", label: "Interview", color: "var(--status-interview)" },
  { key: "Offer", label: "Offer", color: "var(--status-offer)" },
  { key: "Rejected", label: "Rejected", color: "var(--status-rejected)" },
  { key: "Withdrawn", label: "Withdrawn", color: "var(--status-withdrawn)" },
];

export function statusColor(status) {
  return STATUSES.find((s) => s.key === status)?.color || "var(--text-muted)";
}

export function daysSince(dateString) {
  const ms = Date.now() - new Date(dateString).getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}
