import { Link } from "react-router-dom";
import { MapPin, Calendar, Building2, ArrowRight } from "lucide-react";
import { StatusBadge, PriorityBadge } from "./StatusBadge";
import { formatDate } from "../constants/civicData";

const ComplaintCard = ({ complaint }) => {
  return (
    <div
      className="card card-hover card-padded"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
      }}
    >
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <span
            style={{
              fontFamily: "monospace",
              fontWeight: 700,
              fontSize: "0.8rem",
              color: "var(--primary)",
              background: "var(--primary-50)",
              border: "1px solid var(--primary-100)",
              padding: "3px 9px",
              borderRadius: 6,
            }}
          >
            {complaint.complaintId}
          </span>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
          </div>
        </div>

        <h3 style={{ fontSize: "1.03rem", marginBottom: 6, lineHeight: 1.38 }}>
          {complaint.title}
        </h3>
        <div
          style={{
            display: "inline-block",
            fontSize: "0.78rem",
            fontWeight: 600,
            color: "var(--secondary)",
            background: "var(--secondary-50)",
            padding: "2px 9px",
            borderRadius: 999,
          }}
        >
          {complaint.category}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 7,
          fontSize: "0.82rem",
          color: "var(--text-secondary)",
          borderTop: "1px solid var(--border-color)",
          paddingTop: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <MapPin size={14} color="#64748b" />
          <span>
            {complaint.location} • {complaint.ward}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Building2 size={14} color="#64748b" />
          <span>
            {complaint.department?.name || "Awaiting Department Assignment"}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 4,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-muted)" }}>
            <Calendar size={14} color="#64748b" />
            {formatDate(complaint.createdAt)}
          </span>
          <Link
            to={`/track?id=${encodeURIComponent(complaint.complaintId)}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              color: "var(--primary)",
              fontWeight: 600,
            }}
          >
            Track <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ComplaintCard;
