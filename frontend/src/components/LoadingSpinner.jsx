import { Loader2 } from "lucide-react";

export const LoadingSpinner = ({ label = "Loading data...", fullPage = false }) => {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: fullPage ? "96px 20px" : "46px 20px",
        color: "var(--text-secondary)",
      }}
    >
      <Loader2 size={32} className="spin" color="#2563eb" />
      <span style={{ fontSize: "0.92rem", fontWeight: 500 }}>{label}</span>
    </div>
  );
};

export const CardSkeleton = ({ count = 3 }) => (
  <div className="grid-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="card card-padded">
        <div className="skeleton" style={{ height: 18, width: "45%", marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 28, width: "65%", marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 14, width: "85%", marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 14, width: "60%" }} />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 5 }) => (
  <div className="card card-padded" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
    <div className="skeleton" style={{ height: 20, width: "30%" }} />
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="skeleton" style={{ height: 42, width: "100%" }} />
    ))}
  </div>
);

export default LoadingSpinner;
