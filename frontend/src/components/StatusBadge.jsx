import {
  Clock,
  CheckCircle2,
  Wrench,
  UserCheck,
  XCircle,
  Send,
} from "lucide-react";

export const StatusBadge = ({ status }) => {
  const map = {
    Submitted: { cls: "badge-submitted", icon: Send },
    "Under Review": { cls: "badge-under-review", icon: Clock },
    Assigned: { cls: "badge-assigned", icon: UserCheck },
    "In Progress": { cls: "badge-in-progress", icon: Wrench },
    Resolved: { cls: "badge-resolved", icon: CheckCircle2 },
    Rejected: { cls: "badge-rejected", icon: XCircle },
  };

  const entry = map[status] || map.Submitted;
  const Icon = entry.icon;

  return (
    <span className={`badge ${entry.cls}`}>
      <Icon size={12} />
      <span>{status}</span>
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const map = {
    Low: "badge-priority-low",
    Medium: "badge-priority-medium",
    High: "badge-priority-high",
    Urgent: "badge-priority-urgent",
  };

  return (
    <span className={`badge ${map[priority] || "badge-priority-medium"}`}>
      {priority}
    </span>
  );
};

export default StatusBadge;
