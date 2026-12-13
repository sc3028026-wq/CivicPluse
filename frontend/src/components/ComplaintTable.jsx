import { Eye, UserPlus, RefreshCw } from "lucide-react";
import { StatusBadge, PriorityBadge } from "./StatusBadge";
import { formatDate } from "../constants/civicData";
import EmptyState from "./EmptyState";

const ComplaintTable = ({
  complaints = [],
  userRole = "citizen",
  onView,
  onAssign,
  onUpdateStatus,
  compact = false,
}) => {
  if (complaints.length === 0) {
    return (
      <EmptyState
        title="No Complaints Match Filters"
        description="Try adjusting your search query, status, ward, or category filters to view complaints."
      />
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Complaint ID</th>
              <th>Citizen</th>
              <th>Category</th>
              <th>Ward &amp; Area</th>
              <th>Date</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Department</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {complaints.map((c) => {
              const isTerminal = ["Resolved", "Rejected"].includes(c.status);
              const cellPad = compact ? { padding: "9px 12px" } : undefined;
              return (
                <tr key={c._id}>
                  <td style={cellPad}>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontWeight: 700,
                        color: "var(--primary)",
                        background: "var(--primary-50)",
                        padding: "2px 7px",
                        borderRadius: 5,
                        fontSize: "0.79rem",
                      }}
                    >
                      {c.complaintId}
                    </span>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "var(--text-secondary)",
                        maxWidth: 220,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        marginTop: 4,
                        fontWeight: 500,
                      }}
                      title={c.title}
                    >
                      {c.title}
                    </div>
                  </td>
                  <td style={cellPad}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                      {c.citizenName}
                    </div>
                    {c.contactNumber && (
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        {c.contactNumber}
                      </div>
                    )}
                  </td>
                  <td style={cellPad}>
                    <span
                      style={{
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        color: "var(--secondary)",
                      }}
                    >
                      {c.category}
                    </span>
                  </td>
                  <td style={cellPad}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{c.ward}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {c.location}
                    </div>
                  </td>
                  <td style={{ ...cellPad, whiteSpace: "nowrap", color: "var(--text-muted)" }}>
                    {formatDate(c.createdAt)}
                  </td>
                  <td style={cellPad}>
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td style={cellPad}>
                    <StatusBadge status={c.status} />
                  </td>
                  <td style={cellPad}>
                    {c.department ? (
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.83rem", color: "var(--text-primary)" }}>
                          {c.department.name}
                        </div>
                        {c.assignedOfficer?.name && (
                          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)" }}>
                            {c.assignedOfficer.name}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: "#94a3b8", fontSize: "0.81rem" }}>
                        Unassigned
                      </span>
                    )}
                  </td>
                  <td style={{ ...cellPad, textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onView?.(c)}
                        title="View Complaint Details"
                      >
                        <Eye size={14} /> View
                      </button>

                      {userRole === "admin" && !isTerminal && onAssign && (
                        <button
                          type="button"
                          className="btn btn-indigo btn-sm"
                          onClick={() => onAssign(c)}
                          title="Assign Department & Officer"
                        >
                          <UserPlus size={14} /> Assign
                        </button>
                      )}

                      {(userRole === "admin" || userRole === "officer") &&
                        !isTerminal &&
                        onUpdateStatus && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onUpdateStatus(c)}
                            title="Update Complaint Status"
                          >
                            <RefreshCw size={14} /> Update
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ComplaintTable;
