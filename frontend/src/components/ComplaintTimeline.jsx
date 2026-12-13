import { Check, Clock, XCircle, FileCheck2, UserCheck, Wrench } from "lucide-react";
import { formatDateTime } from "../constants/civicData";

const TIMELINE_STEPS = [
  {
    key: "Submitted",
    label: "Submitted",
    description: "Complaint registered in the municipal portal with reference ID.",
    icon: FileCheck2,
  },
  {
    key: "Under Review",
    label: "Under Review",
    description: "Control room verification & priority triage.",
    icon: Clock,
  },
  {
    key: "Assigned",
    label: "Assigned",
    description: "Routed to responsible municipal department & field officer.",
    icon: UserCheck,
  },
  {
    key: "In Progress",
    label: "In Progress",
    description: "Field engineering or sanitation crew actively working on site.",
    icon: Wrench,
  },
  {
    key: "Resolved",
    label: "Resolved",
    description: "Issue closed with completion remarks & photo verification.",
    icon: Check,
  },
];

const ComplaintTimeline = ({ status, statusHistory = [], rejectionReason = "" }) => {
  const isRejected = status === "Rejected";
  const currentIndex = TIMELINE_STEPS.findIndex((s) => s.key === status);

  const historyByStatus = statusHistory.reduce((acc, entry) => {
    acc[entry.status] = entry;
    return acc;
  }, {});

  return (
    <div>
      {isRejected ? (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 14,
            padding: 18,
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <XCircle size={22} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 700, color: "#991b1b" }}>
              Complaint Rejected / Closed
            </div>
            <div style={{ fontSize: "0.88rem", color: "#7f1d1d", marginTop: 4 }}>
              {rejectionReason ||
                "This complaint was closed after municipal verification."}
            </div>
          </div>
        </div>
      ) : (
        <div className="v-timeline">
          {TIMELINE_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isCompleted = currentIndex > idx || status === "Resolved";
            const isCurrent = currentIndex === idx && status !== "Resolved";
            const cls = isCompleted
              ? "completed"
              : isCurrent
              ? "current"
              : "";
            const matchedEntry = historyByStatus[step.key];

            return (
              <div key={step.key} className={`v-timeline-item ${cls}`}>
                <div className="v-timeline-track">
                  <div className="v-timeline-dot">
                    <StepIcon size={17} />
                  </div>
                  {idx < TIMELINE_STEPS.length - 1 && (
                    <div className="v-timeline-line" />
                  )}
                </div>

                <div className="v-timeline-content">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <strong
                        style={{
                          fontSize: "0.94rem",
                          color:
                            isCompleted || isCurrent
                              ? "var(--text-primary)"
                              : "var(--text-muted)",
                        }}
                      >
                        {step.label}
                      </strong>
                      {isCurrent && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "var(--primary)",
                            color: "#ffffff",
                          }}
                        >
                          Current Stage
                        </span>
                      )}
                      {isCompleted && (
                        <span
                          style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "var(--success-50)",
                            color: "var(--success-600)",
                            border: "1px solid var(--success-border)",
                          }}
                        >
                          Completed
                        </span>
                      )}
                    </div>

                    {matchedEntry?.timestamp && (
                      <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                        {formatDateTime(matchedEntry.timestamp)}
                      </span>
                    )}
                  </div>

                  <p
                    style={{
                      fontSize: "0.83rem",
                      color: matchedEntry?.remark
                        ? "var(--text-secondary)"
                        : "var(--text-muted)",
                      marginTop: 5,
                    }}
                  >
                    {matchedEntry?.remark || step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {statusHistory.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4 style={{ fontSize: "0.94rem", marginBottom: 12, color: "var(--text-primary)" }}>
            Audit Log &amp; Action Trail ({statusHistory.length})
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[...statusHistory].reverse().map((entry, idx) => (
              <div
                key={idx}
                style={{
                  borderLeft: "3px solid var(--primary)",
                  background: "#f8fafc",
                  padding: "11px 14px",
                  borderRadius: "0 10px 10px 0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: "0.86rem", color: "var(--text-primary)" }}>
                    {entry.status}
                  </span>
                  <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                    {formatDateTime(entry.timestamp)}
                  </span>
                </div>
                {entry.remark && (
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 4 }}>
                    {entry.remark}
                  </p>
                )}
                <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: 4 }}>
                  Updated by: {entry.updatedByName || "System"} ({entry.updatedByRole || "system"})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintTimeline;
