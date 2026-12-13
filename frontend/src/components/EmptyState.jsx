import { Inbox } from "lucide-react";

const EmptyState = ({
  icon: Icon = Inbox,
  title = "No records found",
  description = "There are no matching items to display right now.",
  action = null,
}) => {
  return (
    <div
      className="card"
      style={{
        padding: "50px 24px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
      }}
    >
      <div
        className="icon-box icon-box-indigo"
        style={{ width: 60, height: 60, borderRadius: "16px" }}
      >
        <Icon size={28} />
      </div>
      <h3 style={{ fontSize: "1.12rem", marginTop: 4 }}>{title}</h3>
      <p style={{ color: "var(--text-muted)", maxWidth: 460, fontSize: "0.91rem" }}>
        {description}
      </p>
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
};

export default EmptyState;
